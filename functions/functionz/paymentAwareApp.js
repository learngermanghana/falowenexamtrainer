const express = require("express");
const cors = require("cors");
const admin = require("firebase-admin");
const crypto = require("crypto");
const legacyApp = require("./app");
const { appendStudentToStudentsSheetSafely } = require("./studentsSheet");
const { calculateSharedPaystackFee } = require("./paystackFeePolicy");
const {registerSelfStudyExtensionRoutes,isSelfStudyPayment,settleSelfStudyExtension}=require("./selfStudyExtension");
const {legacyBalanceLevel,startLevelCheckout,registerLevelBillingRoutes,isLevelPayment,processLevelEnrollmentWebhook}=require("./levelBilling");
const { registerPublicFxRoutes } = require("./publicFxRates");
const { registerSignupDuplicateReviewRoutes } = require("./signupDuplicateReview");
const { registerCourseDiscountRoutes, recordDiscountPayment } = require("./courseDiscounts");
const { registerMockCommerceRoutes, processMockWebhook } = require("./mockCommerce");
const { PRODUCT: COURSE_TYPE_PRODUCT, accessRef, registerCourseTypeRoutes, processCourseTypeWebhook } = require("./courseType");
const { registerBookCommerceRoutes, processBookWebhook } = require("./bookCommerce");
const { registerLiveSpeakRoutes } = require("./liveSpeak");
const { registerStaffSpeakingReviewRoutes } = require("./staffSpeakingReview");
const { getScoresForStudent } = require("./scoresSheet");
const { makeRouter: makeChatGPTCompanionRouter, makeClaudeRouter, makeGeminiRouter } = require("./chatgptCompanion");
const { getCanonicalTutorAssignmentSet } = require("./routes/scoresSummaryCoursePlan");

const DEFAULT_TUITION_CURRENCY = "GHS";
const PAYSTACK_MAX_EVENT_AGE_MINUTES = 60 * 24 * 3;
const PAYSTACK_MIN_PAYMENT_FLOOR = 10;
const PAYSTACK_OVERPAY_TOLERANCE_RATE = 0.02;
const PAYSTACK_MIN_INSTALLMENT_GHS = 2000;

const app = express();
app.use(cors({ origin: true }));
registerPublicFxRoutes(app, { admin });
app.use(
  express.json({
    limit: "1mb",
    verify: (req, _res, buffer) => {
      req.rawBody = buffer;
    },
  })
);

// A bounded public check runs before Firebase Auth creates a new student account.
registerSignupDuplicateReviewRoutes(app, { admin });

// ChatGPT learning companion uses its own scoped, read-only OAuth flow.
app.use("/chatgpt", makeChatGPTCompanionRouter(admin));
app.use("/claude", makeClaudeRouter(admin));
app.use("/gemini", makeGeminiRouter(admin));

const roundMoney = (value) =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100;

const parseMoney = (value) => {
  if (typeof value === "number") return Number.isFinite(value) ? roundMoney(value) : null;
  if (typeof value !== "string") return null;
  const normalized = value.replace(/,/g, "").replace(/[^0-9.-]/g, "").trim();
  if (!normalized || normalized === "-" || normalized === ".") return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? roundMoney(parsed) : null;
};

const firstValidMoney = (...values) => {
  for (const value of values) {
    const parsed = parseMoney(value);
    if (parsed !== null) return Math.max(parsed, 0);
  }
  return null;
};

const TRUSTED_COMPLETION_LEVELS = new Set(["A1", "A2", "B1"]);

const normalizeTrustedAssignmentId = ({ row = {}, level = "", plannedSet = new Set() } = {}) => {
  const normalizedLevel = String(level || "").trim().toUpperCase();
  const direct = String(row.assignment_id || row.assignmentId || "").trim().toUpperCase();
  const explicitLevelMatch = direct.match(/^(A1|A2|B1|B2|C1|C2)-/);
  const assignmentText = String(row.assignment || "").trim().toUpperCase();
  const prefixedMatches = Array.from(
    assignmentText.matchAll(/\b(A1|A2|B1|B2|C1|C2)[\s-]+(\d+(?:\.\d+)?)\b/g)
  );

  // Any explicit evidence that the row belongs to another course wins over
  // unprefixed legacy IDs or numeric title fallbacks.
  if (explicitLevelMatch && explicitLevelMatch[1] !== normalizedLevel) return "";
  if (prefixedMatches.some((match) => match[1] !== normalizedLevel)) return "";

  const directCandidates = [
    direct,
    direct && !explicitLevelMatch ? `${normalizedLevel}-${direct}` : "",
  ].filter(Boolean);

  for (const candidate of directCandidates) {
    if (plannedSet.has(candidate)) return candidate;
  }

  for (let index = prefixedMatches.length - 1; index >= 0; index -= 1) {
    const [, rowLevel, identifier] = prefixedMatches[index];
    const candidate = `${rowLevel}-${identifier}`;
    if (plannedSet.has(candidate)) return candidate;
  }

  const unprefixedText = assignmentText.replace(
    /\b(A1|A2|B1|B2|C1|C2)[\s-]+\d+(?:\.\d+)?\b/g,
    " "
  );
  const identifiers = unprefixedText.match(/\d+(?:\.\d+)?/g) || [];
  for (let index = identifiers.length - 1; index >= 0; index -= 1) {
    const candidate = `${normalizedLevel}-${identifiers[index]}`;
    if (plannedSet.has(candidate)) return candidate;
  }

  return "";
};

const getTrustedCourseCompletion = async ({ studentCode, level } = {}) => {
  const normalizedLevel = String(level || "").trim().toUpperCase();
  if (!TRUSTED_COMPLETION_LEVELS.has(normalizedLevel)) {
    return { required: false, complete: true, completed: 0, total: 0 };
  }

  const plannedSet = getCanonicalTutorAssignmentSet(normalizedLevel);
  const total = plannedSet.size;
  if (!total) {
    return { required: true, complete: false, completed: 0, total: 0 };
  }

  const rows = await getScoresForStudent(studentCode);
  const completedIds = new Set();

  rows.forEach((row) => {
    const rowLevel = String(row.level || "").trim().toUpperCase();
    if (rowLevel && rowLevel !== normalizedLevel) return;
    const assignmentId = normalizeTrustedAssignmentId({ row, level: normalizedLevel, plannedSet });
    if (assignmentId) completedIds.add(assignmentId);
  });

  return {
    required: true,
    complete: [...plannedSet].every((assignmentId) => completedIds.has(assignmentId)),
    completed: completedIds.size,
    total,
  };
};

const normalizeStudentBilling = (student = {}) => {
  const tuitionFee = firstValidMoney(student.tuitionFee) ?? 0;
  const paymentStatus = String(student.paymentStatus || "").trim().toLowerCase();
  const confirmedInitialPayment =
    !paymentStatus || ["paid", "partial"].includes(paymentStatus)
      ? student.initialPaymentAmount
      : null;
  const paidSoFar = firstValidMoney(
    student.paid,
    student.paidAmount,
    confirmedInitialPayment
  ) ?? 0;
  const explicitBalance = firstValidMoney(student.balanceDue, student.balance);
  const derivedBalance = Math.max(roundMoney(tuitionFee - paidSoFar), 0);
  const effectiveBalance = explicitBalance === null
    ? derivedBalance
    : Math.min(explicitBalance, derivedBalance);

  return {
    tuitionFee,
    paidSoFar,
    explicitBalance,
    derivedBalance,
    effectiveBalance: Math.max(roundMoney(effectiveBalance), 0),
  };
};

const safeEqualHex = (first, second) => {
  if (!first || !second) return false;
  const a = String(first);
  const b = String(second);
  if (a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
  } catch (_error) {
    return false;
  }
};

const addMonths = (date, months) => {
  const result = new Date(date);
  if (Number.isNaN(result.getTime())) return null;
  result.setMonth(result.getMonth() + Number(months || 0));
  return result;
};

const hasTrialHistory = (student = {}) => {
  const trialStatus = String(student.trialStatus || "").trim().toLowerCase();
  return Boolean(
    student.trialStartedAt ||
    student.trialUsedAt ||
    student.trialEndsAt ||
    student.trialPurgeAt ||
    student.trialConvertedAt ||
    ["active", "expired", "used", "ended", "converted"].includes(trialStatus)
  );
};

const buildTrialConversionUpdates = (student = {}, paidAtIso = "") => {
  if (!hasTrialHistory(student)) return {};
  const convertedAt = student.trialConvertedAt || paidAtIso || admin.firestore.FieldValue.serverTimestamp();
  return {
    trialStatus: "converted",
    trialRetentionStatus: "converted",
    trialConvertedAt: convertedAt,
    trialPurgeAt: admin.firestore.FieldValue.delete(),
    purgeStatus: admin.firestore.FieldValue.delete(),
    purgeError: admin.firestore.FieldValue.delete(),
    purgeFailedAt: admin.firestore.FieldValue.delete(),
  };
};

const getAuthedUser = async (req) => {
  const header = String(req.headers?.authorization || "");
  const match = header.match(/^Bearer (.+)$/i);
  if (!match) return null;
  try {
    const token = await admin.auth().verifyIdToken(match[1]);
    const deletion = await admin.firestore().collection("accountDeletionRequests").doc(token.uid).get();
    if (["pending", "processing", "completed"].includes(deletion.data()?.status)) return null;
    const policy = (await accessRef(admin.firestore(), token.uid).get()).data();
    return policy ? { ...token, examOnly: policy.examOnly === true } : token;
  } catch (_error) {
    return null;
  }
};

const findStudentByCodeOrEmail = async ({ studentCode = "", email = "", uid = "" } = {}) => {
  const db = admin.firestore();
  const students = db.collection("students");
  const code = String(studentCode || "").trim();
  const normalizedEmail = String(email || "").trim().toLowerCase();

  const ids = Array.from(new Set([code, code.toUpperCase(), code.toLowerCase(), uid].filter(Boolean)));
  for (const id of ids) {
    const snapshot = await students.doc(id).get();
    if (snapshot.exists) return { ref: snapshot.ref, snap: snapshot };
  }

  const queries = [];
  if (code) {
    for (const candidate of Array.from(new Set([code, code.toUpperCase(), code.toLowerCase()]))) {
      queries.push(students.where("studentCode", "==", candidate).limit(1));
      queries.push(students.where("studentcode", "==", candidate).limit(1));
    }
  }
  if (normalizedEmail) queries.push(students.where("email", "==", normalizedEmail).limit(1));
  if (uid) queries.push(students.where("uid", "==", uid).limit(1));

  for (const query of queries) {
    const snapshot = await query.get();
    if (!snapshot.empty) {
      const doc = snapshot.docs[0];
      return { ref: doc.ref, snap: doc };
    }
  }

  return null;
};

// iPhone beta is consumption-only. Do not block verification, history or existing access.
app.use(async (req, res, next) => {
  const path = req.path.toLowerCase().replace(/\/$/, "");
  if (req.method === "POST" && /FalowenIOS\//.test(req.headers["user-agent"] || "") &&
      (["/paystack/initialize","/mock/checkout","/books/checkout","/professional/checkout","/billing/level-checkout","/billing/lower-study/checkout","/billing/self-study-extension/checkout","/billing/self-study-extension/verify"].includes(path) ||
       (path === "/account/course-type" && req.body?.beginCheckout === true))) {
    return res.status(403).json({code:"IOS_ACCESS_ONLY",error:"Purchases are unavailable in this iPhone app."});
  }
  if (!["/professional/speech-transcribe", "/professional/mark-chapter"].includes(path) &&
      !/^\/live-speak\/(?:session\/(?:start|turn|confirm|exam-feedback)|course-mock\/(?:start|submit))$/.test(path)) return next();
  try {
    const user = await getAuthedUser(req);
    if (!user) return res.status(401).json({error:"Authentication required."});
    if (!await require("./learnerAiConsent").allowed(admin.firestore(),user.uid))
      return res.status(403).json({code:"AI_CONSENT_REQUIRED",error:"AI is off. Change your choice in Account."});
    return next();
  } catch { return res.status(503).json({error:"Unable to verify AI permission."}); }
});

// Exam-only purchases reuse the same Paystack credentials and authenticated backend.
registerCourseTypeRoutes(app, { admin, getAuthedUser, findStudentByCodeOrEmail, normalizeStudentBilling });
registerMockCommerceRoutes(app, { admin, getAuthedUser, findStudentByCodeOrEmail });
require("./professionalCommerce").registerProfessionalRoutes(app,{admin,getAuthedUser,findStudentByCodeOrEmail});
require("./swahiliSubmission").registerSwahiliSubmissionRoute(app, { admin, getAuthedUser });
require("./germanSubmissionAccess").registerGermanSubmissionAccessRoute(app, { admin, getAuthedUser });
registerBookCommerceRoutes(app, { admin });
registerCourseDiscountRoutes(app, { admin, getAuthedUser, findStudentByCodeOrEmail, normalizeStudentBilling });

// Voice-only test pilot. No payment routes or payment webhook integration.
registerLiveSpeakRoutes(app, { admin, getAuthedUser, findStudentByCodeOrEmail });

// Staff review is read-only and fetches saved speaking snapshots on demand.
registerStaffSpeakingReviewRoutes(app, { admin, getAuthedUser, findStudentByCodeOrEmail });

registerLevelBillingRoutes(app,{admin,getAuthedUser,getTrustedCourseCompletion});
const settleLowerStudy = registerSelfStudyExtensionRoutes(app,{admin,getAuthedUser});

app.post("/paystack/initialize", async (req, res) => {
  try {
    const authedUser = await getAuthedUser(req);
    if (!authedUser) return res.status(401).json({ error: "Please sign in again before paying." });

    const secret = process.env.PAYSTACK_SECRET;
    if (!secret) return res.status(500).json({ error: "PAYSTACK_SECRET is missing" });

    const body = req.body || {};
    const requestedStudentCode = String(
      body.studentCode || body.student_code || body.studentcode || ""
    ).trim();
    const redirectUrl = typeof body.redirectUrl === "string" ? body.redirectUrl : "";
    const tuitionAmount = roundMoney(Number(body.amount));

    if (!requestedStudentCode) return res.status(400).json({ error: "Missing studentCode" });
    if (!Number.isFinite(tuitionAmount) || tuitionAmount <= 0) {
      return res.status(400).json({ error: "Invalid amount" });
    }

    const match = await findStudentByCodeOrEmail({
      studentCode: requestedStudentCode,
      email: authedUser.email,
      uid: authedUser.uid,
    });
    if (!match) return res.status(404).json({ error: "Student not found" });

    const student = match.snap.data() || {};
    const studentCode = String(
      student.studentCode || student.studentcode || match.snap.id
    ).trim();
    const studentEmail = String(student.email || "").trim().toLowerCase();
    const authedEmail = String(authedUser.email || "").trim().toLowerCase();

    if (student.uid && student.uid !== authedUser.uid && studentEmail !== authedEmail) {
      return res.status(403).json({ error: "Not authorized for this student" });
    }

    const queuedUpgradeLevel = String(student.upgradeToLevel || "").trim().toUpperCase();
    if (queuedUpgradeLevel) {
      const currentLevel = String(student.upgradeFromLevel || student.level || "").trim().toUpperCase();
      const trustedCompletion = await getTrustedCourseCompletion({
        studentCode,
        level: currentLevel,
      });
      if (trustedCompletion.required && !trustedCompletion.complete) {
        return res.status(409).json({
          error: `Complete your ${currentLevel || "current"} Course Book before paying for ${queuedUpgradeLevel}.`,
          code: "course_completion_required",
          completed: trustedCompletion.completed,
          total: trustedCompletion.total,
        });
      }
    }

    const { tuitionFee, paidSoFar, effectiveBalance: balanceDue } = normalizeStudentBilling(student);

    if (balanceDue <= 0) return res.status(400).json({ error: "No balance due" });
    if (tuitionAmount > balanceDue * (1 + PAYSTACK_OVERPAY_TOLERANCE_RATE)) {
      return res.status(400).json({ error: "Amount exceeds balance" });
    }

    const isFinalPayment = Math.abs(tuitionAmount - balanceDue) < 0.5;
    if (tuitionAmount < PAYSTACK_MIN_INSTALLMENT_GHS && !isFinalPayment) {
      return res.status(400).json({
        error: `Minimum payment is GH₵${PAYSTACK_MIN_INSTALLMENT_GHS} (or pay the remaining balance).`,
      });
    }

    // A remaining installment on an imported level must use the same payment
    // intent and settlement path as the level-specific billing page.
    if (paidSoFar > 0 && !queuedUpgradeLevel) {
      let id;
      try {
        id = await legacyBalanceLevel(match, authedUser);
      } catch {
        return res.status(409).json({ error: "Unable to verify your level. Refresh Account > Billing before paying." });
      }
      if (id) return startLevelCheckout({
        admin, identity: authedUser, expectedStudentId: match.ref.id,
        id, expectedBalance: balanceDue, amountRequested: tuitionAmount, res,
      });
    }

    const payEmail = studentEmail || authedEmail;
    if (!payEmail) return res.status(400).json({ error: "Missing student email" });

    const fee = calculateSharedPaystackFee(tuitionAmount);
    const planAfterPayment =
      tuitionFee > 0 && paidSoFar + tuitionAmount >= tuitionFee ? "6-month" : "1-month";
    const metadata = {
      studentCode,
      student_code: studentCode,
      level: student.level || "",
      name: student.name || "",
      phone: student.phone || "",
      tuitionFee,
      paidSoFar,
      balanceBefore: balanceDue,
      amountRequested: tuitionAmount,
      tuitionAmount,
      checkoutAmount: fee.checkoutAmount,
      estimatedPaystackFee: fee.estimatedPaystackFee,
      studentFeeContribution: fee.studentFeeContribution,
      falowenFeeContribution: fee.falowenFeeContribution,
      paystackFeeRate: fee.feeRate,
      studentFeeShareRate: fee.studentShareRate,
      feePolicy: "shared_50_50",
      planAfterPayment,
    };

    const customFields = [
      { display_name: "Student code", variable_name: "student_code", value: studentCode },
      {
        display_name: "Tuition payment",
        variable_name: "tuition_payment",
        value: `GH₵${tuitionAmount.toFixed(2)}`,
      },
      {
        display_name: "Your 50% fee share",
        variable_name: "student_fee_share",
        value: `GH₵${fee.studentFeeContribution.toFixed(2)}`,
      },
      {
        display_name: "Total charged",
        variable_name: "checkout_total",
        value: `GH₵${fee.checkoutAmount.toFixed(2)}`,
      },
      { display_name: "Plan after payment", variable_name: "plan_after", value: planAfterPayment },
    ];

    // Serialize the first checkout against an offer being applied to the same account.
    if (student.uid === authedUser.uid && paidSoFar === 0 && !student.courseCheckoutStartedAt) {
      const canStart = await admin.firestore().runTransaction(async tx => {
        const current = (await tx.get(match.ref)).data();
        if (!current || current.courseDiscount?.id !== student.courseDiscount?.id ||
            normalizeStudentBilling(current).effectiveBalance !== balanceDue) return false;
        if (!current.courseCheckoutStartedAt) {
          tx.set(match.ref, { courseCheckoutStartedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
        }
        return true;
      });
      if (!canStart) return res.status(409).json({ error: "Your tuition changed. Refresh and review the new balance." });
    }

    const paystackResponse = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: payEmail,
        amount: Math.round(fee.checkoutAmount * 100),
        currency: String(student.tuitionCurrency || DEFAULT_TUITION_CURRENCY).toUpperCase(),
        callback_url: redirectUrl || undefined,
        metadata: { ...metadata, custom_fields: customFields },
      }),
    });

    const paystackJson = await paystackResponse.json().catch(() => ({}));
    if (!paystackResponse.ok || !paystackJson?.status) {
      return res.status(502).json({
        error: "Failed to initialize Paystack",
        details: paystackJson?.message,
      });
    }

    const authorizationUrl = paystackJson?.data?.authorization_url || "";
    const reference = paystackJson?.data?.reference || "";

    await match.ref.set(
      {
        paymentIntentAmount: tuitionAmount,
        paymentIntentCheckoutAmount: fee.checkoutAmount,
        paymentIntentStudentFeeContribution: fee.studentFeeContribution,
        paymentIntentFeePolicy: "shared_50_50",
        paystackReference: reference,
        lastPaymentInitAt: admin.firestore.FieldValue.serverTimestamp(),
        updated_at: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    await admin
      .firestore()
      .collection("paystackInitRequests")
      .doc(reference || crypto.randomUUID())
      .set({
        studentCode,
        email: payEmail,
        tuitionAmount,
        checkoutAmount: fee.checkoutAmount,
        estimatedPaystackFee: fee.estimatedPaystackFee,
        studentFeeContribution: fee.studentFeeContribution,
        falowenFeeContribution: fee.falowenFeeContribution,
        feePolicy: "shared_50_50",
        balanceBefore: balanceDue,
        tuitionFee,
        reference,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });

    return res.json({
      ok: true,
      authorization_url: authorizationUrl,
      reference,
      tuitionAmount,
      checkoutAmount: fee.checkoutAmount,
      studentFeeContribution: fee.studentFeeContribution,
      falowenFeeContribution: fee.falowenFeeContribution,
    });
  } catch (error) {
    console.error("Shared Paystack initialize error", error);
    return res.status(500).json({ error: "Could not initialize payment" });
  }
});

app.post("/paystack/webhook", async (req, res) => {
  let eventRef = null;
  try {
    const secret = process.env.PAYSTACK_SECRET;
    if (!secret) return res.status(500).json({ error: "PAYSTACK_SECRET is missing" });

    const signature = req.headers["x-paystack-signature"];
    if (!signature) return res.status(400).json({ error: "Missing Paystack signature" });

    const rawBody = req.rawBody || Buffer.from(JSON.stringify(req.body || {}));
    const expectedSignature = crypto
      .createHmac("sha512", secret)
      .update(rawBody)
      .digest("hex");
    if (!safeEqualHex(expectedSignature, signature)) {
      return res.status(401).json({ error: "Invalid signature" });
    }

    const payload = req.body || {};
    const { event, data = {} } = payload;
    if (event !== "charge.success") return res.json({ status: "ignored", event });

    const voice = require("./live/prepaid.cjs");
    if (voice.isVoicePayment(data)) {
      const outcome = await voice.settle(admin.firestore(), data);
      return res.status(outcome.status === "rejected" ? 400 : 200).json(outcome);
    }

    if (String(data.reference || "").startsWith("FAL-LOWER-") || data.metadata?.purpose==="lower_level_study") {
      const outcome = await settleLowerStudy(data);
      return res.status(outcome.status==="rejected"?400:200).json(outcome);
    }
    if (isSelfStudyPayment(data)) {
      const result=await settleSelfStudyExtension({admin,data});
      return res.status(result.status).json(result.body);
    }
    // Independent tuition must never reach the old student-wide balance updater.
    if(isLevelPayment(data)){
      const result=await processLevelEnrollmentWebhook({admin,data});
      return res.status(result.status).json(result.body);
    }
    // Book payments are separated from tuition balances and exam entitlements.
    if (data?.metadata?.productType === "falowen_book") {
      const result = await processBookWebhook({ admin, data });
      return res.status(result.status).json(result.body);
    }

    if (data?.metadata?.productType === COURSE_TYPE_PRODUCT) {
      const result = await processCourseTypeWebhook({ admin, data, addMonths, normalizeStudentBilling });
      return res.status(result.status === "rejected" ? 202 : 200).json(result);
    }

    if(data?.metadata?.productType === "professional_course") {
      const result = await require("./professionalCommerce").processProfessionalWebhook({admin,data});
      if(result.status==="synced"||result.status==="duplicate")await require("./professionalWelcome").sendProfessionalWelcome({admin,reference:data.reference,courseFor:id=>require("./professionalContent.json").courses.find(c=>c.id===id)}).catch(()=>{});
      return res.status(result.status === "rejected" ? 202 : 200).json(result);
    }
    // Mock purchases NEVER flow through the tuition balance/contract updater.
    // Only a signed Paystack event with an existing server-issued mock order
    // can create an exam entitlement. Webhook retries are idempotent.
    if (data?.metadata?.productType === "mock_package") {
      const result = await processMockWebhook({ admin, data });
      return res.status(result.status).json(result.body);
    }

    const reference = String(data.reference || "");
    if (!reference) return res.status(400).json({ error: "Missing Paystack reference" });

    const db = admin.firestore();
    const payloadHash = crypto.createHash("sha256").update(rawBody).digest("hex");
    eventRef = db.collection("paystackWebhookEvents").doc(reference);
    let duplicate = false;

    await db.runTransaction(async (transaction) => {
      const existing = await transaction.get(eventRef);
      if (existing.exists) {
        duplicate = true;
        return;
      }
      transaction.set(eventRef, {
        reference,
        event,
        signature,
        payloadHash,
        status: "received",
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    });

    if (duplicate) return res.json({ status: "duplicate", reference });

    const reject = async (reason, extra = {}) => {
      await eventRef.set(
        {
          status: "rejected",
          reason,
          handledAt: admin.firestore.FieldValue.serverTimestamp(),
          ...extra,
        },
        { merge: true }
      );
      return res.status(202).json({ status: "rejected", reason });
    };

    const studentCode =
      data?.metadata?.studentCode ||
      data?.metadata?.student_code ||
      data?.metadata?.studentcode ||
      "";
    const email = String(data?.customer?.email || "").toLowerCase();
    const match = await findStudentByCodeOrEmail({ studentCode, email });
    if (!match) return reject("student_not_found", { studentCode, email });

    const student = match.snap.data() || {};
    if (student.accountType === "exam_only" && !(firstValidMoney(student.tuitionFee) > 0)) {
      return reject("no_course_enrollment");
    }
    const { tuitionFee, paidSoFar: priorPaid, effectiveBalance: priorBalanceDue } =
      normalizeStudentBilling(student);

    const checkoutAmountPaid = roundMoney(Number(data.amount || 0) / 100);
    const metadataTuitionAmount = Number(
      data?.metadata?.tuitionAmount ?? data?.metadata?.amountRequested
    );
    const tuitionAmountPaid =
      Number.isFinite(metadataTuitionAmount) && metadataTuitionAmount > 0
        ? roundMoney(metadataTuitionAmount)
        : checkoutAmountPaid;
    const expectedCheckoutAmount = Number(data?.metadata?.checkoutAmount || 0);
    const studentFeeContribution = roundMoney(
      Number(data?.metadata?.studentFeeContribution || 0)
    );
    const paystackFee = roundMoney(
      Number(data?.fees || 0) / 100 || Number(data?.metadata?.estimatedPaystackFee || 0)
    );

    const expectedCurrency = String(
      student.tuitionCurrency || DEFAULT_TUITION_CURRENCY
    ).toUpperCase();
    const payloadCurrency = String(data.currency || "").toUpperCase();
    if (!payloadCurrency || payloadCurrency !== expectedCurrency) {
      return reject("currency_mismatch", { payloadCurrency, expectedCurrency });
    }

    if (
      !Number.isFinite(checkoutAmountPaid) ||
      checkoutAmountPaid < PAYSTACK_MIN_PAYMENT_FLOOR ||
      !Number.isFinite(tuitionAmountPaid) ||
      tuitionAmountPaid <= 0
    ) {
      return reject("invalid_amount", { checkoutAmountPaid, tuitionAmountPaid });
    }

    if (checkoutAmountPaid + 0.01 < tuitionAmountPaid) {
      return reject("checkout_below_tuition", { checkoutAmountPaid, tuitionAmountPaid });
    }

    if (
      Number.isFinite(expectedCheckoutAmount) &&
      expectedCheckoutAmount > 0 &&
      Math.abs(checkoutAmountPaid - expectedCheckoutAmount) > 0.05
    ) {
      return reject("checkout_amount_mismatch", {
        checkoutAmountPaid,
        expectedCheckoutAmount,
      });
    }

    const isFinalPayment =
      priorBalanceDue > 0 && Math.abs(tuitionAmountPaid - priorBalanceDue) < 0.5;
    if (tuitionAmountPaid < PAYSTACK_MIN_INSTALLMENT_GHS && !isFinalPayment) {
      return reject("below_min_installment", { tuitionAmountPaid, priorBalanceDue });
    }

    const paidAtRaw =
      data.paid_at || data.paidAt || data.transaction_date || data.created_at || data.createdAt;
    const paidAtMs = paidAtRaw ? Date.parse(paidAtRaw) : Number.NaN;
    if (!Number.isFinite(paidAtMs)) return reject("missing_timestamp", { paidAtRaw });

    const ageMinutes = (Date.now() - paidAtMs) / (1000 * 60);
    if (ageMinutes > PAYSTACK_MAX_EVENT_AGE_MINUTES) {
      return reject("stale_event", { ageMinutes, paidAtRaw });
    }

    const projectedPaid = roundMoney(priorPaid + tuitionAmountPaid);
    if (tuitionFee > 0) {
      const allowedCeiling = tuitionFee * (1 + PAYSTACK_OVERPAY_TOLERANCE_RATE);
      if (projectedPaid > allowedCeiling) {
        return reject("overpay_exceeds_tolerance", {
          projectedPaid,
          tuitionFee,
          allowedCeiling,
        });
      }
    }

    const totalPaid = projectedPaid;
    const balanceDue = tuitionFee ? Math.max(roundMoney(tuitionFee - totalPaid), 0) : null;
    const paymentStatus = tuitionFee && totalPaid < tuitionFee ? "partial" : "paid";

    const now = new Date();
    const existingStart = student.contractStart ? new Date(student.contractStart) : null;
    const existingEnd = student.contractEnd ? new Date(student.contractEnd) : null;
    const carryoverUntil = student.upgradeCarryoverUntil
      ? new Date(student.upgradeCarryoverUntil)
      : null;
    const startValid = existingStart && !Number.isNaN(existingStart.getTime());
    const endValid = existingEnd && !Number.isNaN(existingEnd.getTime());
    const carryoverValid = carryoverUntil && !Number.isNaN(carryoverUntil.getTime());
    const contractActive = endValid && existingEnd > now;
    const appendAfterActive =
      String(student.contractMergeMode || "").toLowerCase() ===
        "append_after_active_contract" &&
      (contractActive || carryoverValid);
    const targetMonths = paymentStatus === "paid" ? 6 : 1;
    const currentMonths = Number(student.contractTermMonths || 0);

    let contractStartDate;
    let finalMonths;
    let contractEndDate;
    if (appendAfterActive) {
      const candidate = [carryoverValid ? carryoverUntil : null, endValid ? existingEnd : null]
        .filter(Boolean)
        .sort((a, b) => b.getTime() - a.getTime())[0];
      contractStartDate = candidate && candidate > now ? candidate : now;
      finalMonths = targetMonths;
      contractEndDate = addMonths(contractStartDate, finalMonths);
    } else {
      contractStartDate = contractActive && startValid ? existingStart : now;
      finalMonths = Math.max(currentMonths, targetMonths);
      const proposedEnd = addMonths(contractStartDate, finalMonths);
      contractEndDate = endValid && existingEnd > proposedEnd ? existingEnd : proposedEnd;
    }

    const queuedUpgradeLevel = String(student.upgradeToLevel || "").toUpperCase();
    const applyUpgrade = Boolean(queuedUpgradeLevel) && paymentStatus === "paid";
    const trialConversionUpdates = buildTrialConversionUpdates(
      student,
      Number.isFinite(paidAtMs) ? new Date(paidAtMs).toISOString() : now.toISOString()
    );
    const updates = {
      paid: totalPaid,
      initialPaymentAmount: totalPaid,
      balanceDue,
      paymentStatus,
      contractStart: contractStartDate.toISOString(),
      contractEnd: contractEndDate ? contractEndDate.toISOString() : "",
      contractTermMonths: finalMonths,
      status: "Active",
      paystackReference: reference,
      lastPaymentTuitionAmount: tuitionAmountPaid,
      lastPaymentCheckoutAmount: checkoutAmountPaid,
      lastPaymentStudentFeeContribution: studentFeeContribution,
      lastPaymentFalowenFeeContribution: roundMoney(
        Math.max(paystackFee - studentFeeContribution, 0)
      ),
      lastPaymentPaystackFee: paystackFee,
      lastPaymentFeePolicy: data?.metadata?.feePolicy || "legacy_merchant_paid",
      level: applyUpgrade ? queuedUpgradeLevel : student.level,
      className: applyUpgrade ? "" : student.className,
      contractMergeMode: applyUpgrade ? "" : student.contractMergeMode || "",
      upgradeCarryoverUntil: applyUpgrade ? "" : student.upgradeCarryoverUntil || "",
      upgradeFromLevel: applyUpgrade ? "" : student.upgradeFromLevel || "",
      upgradeToLevel: applyUpgrade ? "" : student.upgradeToLevel || "",
      upgradeQueuedAt: applyUpgrade ? "" : student.upgradeQueuedAt || "",
      upgradeSnapshot: applyUpgrade
        ? admin.firestore.FieldValue.delete()
        : student.upgradeSnapshot || null,
      ...trialConversionUpdates,
      updated_at: admin.firestore.FieldValue.serverTimestamp(),
    };

    const eventUpdates = {
        status: "handled",
        studentId: match.ref.id,
        studentCode,
        email,
        checkoutAmount: checkoutAmountPaid,
        tuitionAmount: tuitionAmountPaid,
        studentFeeContribution,
        falowenFeeContribution: roundMoney(
          Math.max(paystackFee - studentFeeContribution, 0)
        ),
        paystackFee,
        feePolicy: data?.metadata?.feePolicy || "legacy_merchant_paid",
        paymentStatus,
        balanceDue,
        contractTermMonths: finalMonths,
        handledAt: admin.firestore.FieldValue.serverTimestamp(),
      };
    const trackDiscountRedemption = student.courseDiscount && !student.courseDiscount.redeemedAt;
    if (trackDiscountRedemption) {
      await recordDiscountPayment({ db, studentRef: match.ref, student, eventRef, eventUpdates,
        updates, normalizeStudentBilling, timestamp: admin.firestore.FieldValue.serverTimestamp() });
    } else {
      await match.ref.set(updates, { merge: true });
    }
    const sheetStudent = {
      ...student,
      ...updates,
      ...(hasTrialHistory(student)
        ? {
            trialStatus: "converted",
            trialRetentionStatus: "converted",
            trialPurgeAt: "",
            trialConvertedAt:
              student.trialConvertedAt ||
              (Number.isFinite(paidAtMs) ? new Date(paidAtMs).toISOString() : now.toISOString()),
          }
        : {}),
    };
    await appendStudentToStudentsSheetSafely(sheetStudent).catch((error) => {
      console.warn("Payment succeeded but sheet sync failed", error?.message || error);
    });

    if (!trackDiscountRedemption) await eventRef.set(eventUpdates, { merge: true });

    return res.json({
      status: "synced",
      paymentStatus,
      balanceDue,
      tuitionAmount: tuitionAmountPaid,
      checkoutAmount: checkoutAmountPaid,
      contractTermMonths: finalMonths,
    });
  } catch (error) {
    console.error("Shared Paystack webhook error", error);
    if (eventRef) {
      await eventRef
        .set(
          {
            status: "error",
            errorMessage: String(error?.message || "unknown"),
            handledAt: admin.firestore.FieldValue.serverTimestamp(),
          },
          { merge: true }
        )
        .catch(() => undefined);
    }
    return res.status(500).json({ error: "Failed to process webhook" });
  }
});

// Versioned, staff-only coursebook/answer-key contract consumed by Falowen Admin.
// Never expose correct answers in a public student endpoint.
app.get("/internal/marking-manifest", async (req, res) => {
  res.set("Cache-Control", "private, no-store, max-age=0");
  res.set("Vary", "Authorization");
  const identity = await getAuthedUser(req);
  if (!identity) return res.status(401).json({ error: "Staff authentication required" });
  const isStaff = identity.admin === true || identity.role === "admin"
    || identity.role === "tutor" || identity.email === "moxflex@gmail.com";
  if (!isStaff) return res.status(403).json({ error: "Staff access required" });

  const assignmentId = String(req.query?.assignmentId || "").trim().toUpperCase();
  if (!/^(?:A1|A2|B1|B2|C1|C2)-[A-Z0-9.]+$/.test(assignmentId)) {
    return res.status(400).json({ error: "Valid assignmentId required" });
  }
  try {
    const source = require("../data/answerKeyManifest.json");
    const sourceRow = Object.entries(source).find(([, row]) =>
      String(row?.assignment_id || "").trim().toUpperCase() === assignmentId);
    const [label, key] = sourceRow || ["", null];
    let writingTask = null;
    if (assignmentId.startsWith("A2-")) {
      // Generated directly from the learner coursebook, but bundled inside
      // functions/ because Firebase uploads ONLY this source directory.
      const item = require("../data/a2GoetheWritingTasks.json")[assignmentId];
      if (item) {
        writingTask = {
          assignmentKey: assignmentId,
          title: item.title,
          taskSituationDe: item.situation,
          taskPointsDe: [...item.points],
          taskText: [item.situation, "Schreiben Sie zu allen drei Punkten:", ...item.points.map(p => "• " + p)].join(" "),
          source: "learner-coursebook",
        };
      }
    }
    if (assignmentId.startsWith("B1-")) {
      const item = require("../data/b1WritingTasks.json")[assignmentId];
      if (item) writingTask = {
        assignmentKey: assignmentId, title: item.title,
        taskSituationDe: item.situation, taskPointsDe: item.points,
        taskText: [item.situation, ...item.points, item.submissionNote].filter(Boolean).join("\n"),
        source: "learner-coursebook",
      };
    }
    if (assignmentId.startsWith("A1-")) {
      const item = require("../data/a1WritingTasks.json")[assignmentId];
      if (item) writingTask = {
        assignmentKey: assignmentId, title: item.title,
        taskSituationDe: item.situation, taskPointsDe: item.points, taskVersion: item.taskVersion,
        taskText: item.situation, source: "learner-coursebook",
      };
    }
    if (!key && !writingTask) return res.status(404).json({ error: "Assignment not found" });
    const contract = {
      schemaVersion: 1,
      assignmentId,
      sourceVersion: String(process.env.VERCEL_GIT_COMMIT_SHA || process.env.GITHUB_SHA || "unversioned"),
      writingTask,
      // This is returned ONLY after verifying a privileged Firebase ID token.
      answerKey: key ? { sourceTitle: label, answers: key.answers || {}, format: key.format || "", assignmentId } : null,
    };
    contract.checksum = crypto.createHash("sha256").update(JSON.stringify(contract)).digest("hex");
    return res.status(200).json(contract);
  } catch (error) {
    console.error("Staff marking contract unavailable", { assignmentId, message: error?.message });
    return res.status(503).json({ error: "Marking contract temporarily unavailable" });
  }
});

// Exam-only accounts cannot call course/tutor endpoints in the legacy API.
// This guard complements the UI router and protects billable exam API calls.
app.use(async (req, res, next) => {
  try {
    if (!req.headers.authorization) return next();
    const identity = await getAuthedUser(req);
    if (!identity) return res.status(401).json({ error: "Authentication required." });
    if (identity.examOnly !== true) return next();
    const path = req.path || "";
    if (path === "/privacy/ai") return next();
    // Read-only Day 1 preview is verified against the enrolled level in the legacy trial guard.
    if (req.method === "GET" && (/^\/course-media\/studio\/lesson$/.test(path) || /^\/course-media\/[abc][12]\/audio-url$/.test(path))) {
      const db = admin.firestore();
      const match = await findStudentByCodeOrEmail({ uid: identity.uid });
      const profile = match?.snap?.data();
      if (!profile || profile.uid !== identity.uid || profile.accountType !== "exam_only") return res.status(403).json({ error: "Verified student profile required." });
      const { trialRestriction, allowsTrialRequest } = require("./trialPractice");
      const restriction = await trialRestriction(db, identity, profile, true);
      if (!restriction || !await allowsTrialRequest(req, restriction, db, identity.uid)) return res.status(403).json({ error: "Only Day 1 preview material is included." });
      req.verifiedPracticeUser = identity;
      return next();
    }
    const allowed = [
      /^\/course-media\/(?:a1|a2)\/osd-listening$/,
      /^\/(?:a1|a2|b1|b2)-mock\/attempt\/(?:start|save)$/,
      /^\/(?:writing|speaking)\/(?:a1|a2|b1|b2)-mock-score$/,
      /^\/course-media\/(?:a1|a2|b1|b2)\/(?:mock-audio-url|exam-hoeren-audio-url)$/,
      /^\/exam-room\/results$/,
      /^\/writing\/(?:mark|ideas)$/,
      /^\/speaking\/(?:analyze|analyze-text|interaction-score)$/,
      /^\/(?:scores|results\/history|speech\/synthesize)$/
    ].some(pattern => pattern.test(path));
    if (!allowed) return res.status(403).json({ error: "Exam-only accounts cannot use course services." });
    const { activeSubscriptionsFor, READY_MOCKS } = require("./mockCommerce");
    const grants = await activeSubscriptionsFor(admin.firestore(), identity.uid);
    const active = require("./entitlementService").paidExamGrants(grants);
    if (!active.length && grants.length) return next(); // Trial requests are checked against the designated paper in the legacy handler.
    if (!active.length) return res.status(403).json({ error: "Activate a monthly exam subscription before using this service." });
    const requestedLevel = (path.match(/^\/(a1|a2|b1|b2)-mock\//i)?.[1]
      || path.match(/^\/(?:writing|speaking)\/(a1|a2|b1|b2)-mock-score$/i)?.[1]
      || path.match(/^\/course-media\/(a1|a2|b1|b2)\//i)?.[1] || "").toUpperCase();
    if (requestedLevel && !active.some(p => p.level === requestedLevel)) {
      return res.status(403).json({ error: "This exam level is not included in your package." });
    }
    const requestedBodyLevel = String(req.body?.level || req.body?.practiceLevel || "").trim().toUpperCase();
    if (requestedBodyLevel && !active.some(p => p.level === requestedBodyLevel)) {
      return res.status(403).json({ error: "Your subscription does not cover this requested level." });
    }
    // The monthly entitlement covers each published mock at the selected level.
    // Map existing exam engine IDs to catalogue IDs used by the storefront.
    const engineToCatalog = {
      "a1-mock-01": "a1-final-01", "a1-mock-02": "a1-final-02", "a1-mock-03": "a1-final-03",
      "a2-mock-01": "a2-final-01", "b1-mock-01": "b1-final-01", "b2-mock-01": "b2-final-01"
    };
    const ownsExam = (engineId) => active.some(p =>
      READY_MOCKS[p.level]?.includes(engineToCatalog[engineId]));
    if (/^\/(?:a1|a2|b1)-mock\/attempt\/(?:start|save)$/.test(path)) {
      const level = path.slice(1, 3).toUpperCase();
      const requestIsStart = path.endsWith("/start");
      let engineId = requestIsStart ? String(req.body?.mockId || level.toLowerCase() + "-mock-01") : "";
      if (!requestIsStart) {
        const attemptId = String(req.body?.attemptId || "");
        if (!attemptId || !/^[A-Za-z0-9_-]{1,130}$/.test(attemptId)) {
          return res.status(400).json({ error: "Invalid exam attempt." });
        }
        const snapshot = await admin.firestore().collection(level.toLowerCase() + "MockExamUsers")
          .doc(identity.uid).collection("attempts").doc(attemptId).get();
        engineId = snapshot.exists ? String(snapshot.data()?.mockId || level.toLowerCase() + "-mock-01") : "";
      }
      if (!ownsExam(engineId)) return res.status(403).json({ error: "This mock is not included in your purchase." });
    }
    if (/^\/(?:writing|speaking)\/a1-mock-score$/.test(path)) {
      const examId = String(req.body?.mockId || "a1-mock-01");
      if (!ownsExam(examId)) return res.status(403).json({ error: "This mock is not included in your purchase." });
    }
    return next();
  } catch (error) {
    console.error("Exam-only API gate failed", error);
    return res.status(503).json({ error: "Could not validate exam access." });
  }
});

app.use(legacyApp);

module.exports = app;
module.exports.parseMoney = parseMoney;
module.exports.normalizeStudentBilling = normalizeStudentBilling;
