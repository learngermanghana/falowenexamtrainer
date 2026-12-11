const { _protectedOnCall: onCall } = require("./accountDeletion");
const { HttpsError } = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const { createHash } = require("node:crypto");
const { validateFamilyRetry, verifyFamilyRecordingOwnership } = require("./familyResubmission");
const { FieldValue, Timestamp } = require("firebase-admin/firestore");
const {
  PASS_THRESHOLD_SCORE,
  MAX_RESUBMISSION_TRIES,
  MAX_TOTAL_SUBMISSION_ATTEMPTS,
  evaluateResubmissionPolicy,
} = require("./resubmissionPolicy");

const RESUBMISSION_COOLDOWN_MS = 10 * 60 * 1000;
const ATTEMPT_STATUSES = new Set([
  "submitted",
  "resubmitted",
  "pending_review",
  "pending",
  "awaiting_review",
  "passed",
  "failed",
]);
const PASS_STATUSES = new Set(["approved", "pass", "passed", "complete", "completed"]);
const EXPECTED_HTTPS_CODES = new Set([
  "unauthenticated",
  "invalid-argument",
  "failed-precondition",
  "resource-exhausted",
  "permission-denied",
  "not-found",
  "already-exists",
]);

const getAdmin = () => {
  if (!admin.apps.length) admin.initializeApp();
  return admin;
};

const cleanText = (value, maxLength = 12000) => {
  if (value === null || value === undefined || typeof value === "object") return "";
  return String(value).trim().slice(0, maxLength);
};

const normalize = (value) => cleanText(value, 1000).toLowerCase();
const compact = (value) => normalize(value).replace(/[^a-z0-9]+/g, "");
const normalizeTitle = (value) => normalize(value).replace(/\s+/g, " ");
const unique = (values = []) => [...new Set(values.map((value) => cleanText(value, 400)).filter(Boolean))];

const normalizePartId = (value = "") => {
  const match = String(value || "").toLowerCase().match(/(?:teil|part)[-_ ]?([1-4])/);
  if (match?.[1]) return `teil${Number(match[1])}`;
  if (/^[1-4]$/.test(String(value || "").trim())) return `teil${Number(value)}`;
  return "";
};

const sanitizePartList = (value = []) => {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map(normalizePartId).filter(Boolean))].slice(0, 4);
};

const readStructuredSectionText = (value) => {
  if (value === null || value === undefined) return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return cleanText(value, 12000);
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) return "";
  return cleanText(
    value.text ?? value.answer ?? value.submissionText ?? value.workContent ?? value.value ?? "",
    12000
  );
};

const sanitizeStructuredSections = (value = null) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const sections = {};
  Object.entries(value).forEach(([key, sectionValue]) => {
    const partId = normalizePartId(key);
    if (!partId || Object.prototype.hasOwnProperty.call(sections, partId)) return;
    sections[partId] = readStructuredSectionText(sectionValue);
  });
  return sections;
};

const normalizeSectionForDiff = (value = "") =>
  String(value || "")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .trim();

const compareStructuredSections = (previousSections = {}, currentSections = {}, sectionOrder = []) =>
  sanitizePartList(sectionOrder).filter(
    (partId) => normalizeSectionForDiff(previousSections?.[partId]) !== normalizeSectionForDiff(currentSections?.[partId])
  );

const toFiniteNumber = (value) => {
  if (value === null || value === undefined || cleanText(value) === "") return null;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  const match = String(value).match(/-?\d+(?:\.\d+)?/);
  if (!match) return null;
  const parsed = Number(match[0]);
  return Number.isFinite(parsed) ? parsed : null;
};

const toMillis = (value) => {
  if (!value) return 0;
  if (typeof value.toMillis === "function") {
    const millis = value.toMillis();
    return Number.isFinite(millis) ? millis : 0;
  }
  if (typeof value.toDate === "function") {
    const date = value.toDate();
    const millis = date instanceof Date ? date.getTime() : 0;
    return Number.isFinite(millis) ? millis : 0;
  }
  if (typeof value.seconds === "number") {
    return Number(value.seconds) * 1000 + Math.floor(Number(value.nanoseconds || 0) / 1000000);
  }
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.getTime() : 0;
  if (typeof value === "number") return value > 100000000000 ? value : value * 1000;
  const parsed = Date.parse(String(value));
  return Number.isFinite(parsed) ? parsed : 0;
};

const submissionMillis = (data = {}) =>
  Math.max(
    toMillis(data.resubmittedAt),
    toMillis(data.submittedAt),
    toMillis(data.createdAt),
    toMillis(data.updatedAt),
    toMillis(data.timestamp),
    toMillis(data.date)
  );

const resultMillis = (data = {}) =>
  Math.max(
    toMillis(data.markedAt),
    toMillis(data.scoredAt),
    toMillis(data.createdAt),
    toMillis(data.updatedAt),
    toMillis(data.timestamp),
    toMillis(data.date),
    toMillis(data.created_at)
  );

const assignmentAliases = (data = {}) =>
  unique([
    data.canonicalAssignmentKey,
    data.assignmentKey,
    data.assignmentId,
    data.assignment_id,
    data.explicitId,
  ]);

const assignmentMatches = (data = {}, context = {}) => {
  const requestedAliases = context.aliases || [];
  const requestedNormalized = new Set(requestedAliases.map(normalize));
  const requestedCompact = new Set(requestedAliases.map(compact).filter(Boolean));
  const existingAliases = assignmentAliases(data);

  if (
    existingAliases.some(
      (alias) => requestedNormalized.has(normalize(alias)) || requestedCompact.has(compact(alias))
    )
  ) {
    return true;
  }

  const existingLevel = normalize(data.level || data.courseLevel);
  const existingDay = toFiniteNumber(data.day || data.assignmentDay);
  const existingTitle = normalizeTitle(data.assignment || data.assignmentTitle || data.title || data.topic);
  const levelMatches = !context.level || !existingLevel || existingLevel === normalize(context.level);
  const dayMatches = !context.day || existingDay === null || existingDay === Number(context.day);
  const titleMatches = context.title && existingTitle && existingTitle === normalizeTitle(context.title);

  return Boolean(levelMatches && dayMatches && titleMatches);
};

const getSubmissionText = (data = {}) =>
  cleanText(data.submissionText || data.answer || data.workContent || data.text, 12000);

const { isVoidedReassessment, isActiveScoreProjection, reconcileAttemptCounter, nextAttemptOrdinal, reviewMatchesAttempt } = require("./reassessmentPolicy");

const isAttemptDocument = (data = {}) => {
  if (isVoidedReassessment(data)) return false;
  if (!getSubmissionText(data)) return false;
  const status = normalize(data.status || data.reviewStatus || data.result);
  const attempt = toFiniteNumber(data.attempt || data.attemptNumber);
  return (
    ATTEMPT_STATUSES.has(status) ||
    Boolean(data.isResubmission) ||
    (typeof attempt === "number" && attempt > 0) ||
    submissionMillis(data) > 0
  );
};

const getReviewedScore = (data = {}) =>
  toFiniteNumber(data.score ?? data.finalScore ?? data.percentage ?? data.mark ?? data.grade);

const isPassed = (data = {}) => {
  const score = getReviewedScore(data);
  if (typeof score === "number") return score >= PASS_THRESHOLD_SCORE;
  return PASS_STATUSES.has(normalize(data.reviewStatus || data.result || data.status));
};

const appearsToContainFalowenUiText = (value) => {
  const normalized = normalize(value);
  const phrases = [
    "resubmission unlocked",
    "resubmissions left",
    "first submission is #1",
    "you can resubmit",
    "submitted preview",
    "review details",
  ];
  return phrases.filter((phrase) => normalized.includes(phrase)).length >= 2;
};

const buildAttemptCounterId = ({ studentId, canonicalAssignmentKey }) =>
  `${String(studentId || "").replace(/[^a-zA-Z0-9._-]/g, "_")}__${String(
    canonicalAssignmentKey || ""
  ).replace(/[^a-zA-Z0-9._-]/g, "_")}`.slice(0, 300);

const buildCooldownError = ({ latestSubmissionMillis, nowMillis = Date.now() }) => {
  const nextAllowedMillis = latestSubmissionMillis + RESUBMISSION_COOLDOWN_MS;
  const remainingSeconds = Math.max(0, Math.ceil((nextAllowedMillis - nowMillis) / 1000));
  return new HttpsError("resource-exhausted", "Please wait before submitting again.", {
    success: false,
    code: "RESUBMISSION_COOLDOWN",
    message: "Please wait before submitting again.",
    nextAllowedAt: new Date(nextAllowedMillis).toISOString(),
    remainingSeconds,
  });
};

const loadScoreRows = async ({ db, studentCodes }) => {
  const codes = unique(
    studentCodes.flatMap((code) => [code, String(code).toLowerCase(), String(code).toUpperCase()])
  );
  if (!codes.length) return [];

  const requests = [];
  for (const code of codes) {
    requests.push(db.collection("scores").where("studentcode", "==", code).get());
    requests.push(db.collection("scores").where("studentCode", "==", code).get());
  }

  const settled = await Promise.allSettled(requests);
  const rows = new Map();
  settled.forEach((result) => {
    if (result.status !== "fulfilled") {
      console.warn("submitAssignmentResubmission score lookup failed", {
        code: result.reason?.code,
        message: result.reason?.message,
      });
      return;
    }
    result.value.docs.forEach((docSnap) => rows.set(docSnap.id, { id: docSnap.id, ...docSnap.data() }));
  });
  return [...rows.values()];
};

const preserveExpectedError = (error) => {
  if (error instanceof HttpsError) return error;
  const rawCode = cleanText(error?.code, 80).replace(/^functions\//, "");
  if (EXPECTED_HTTPS_CODES.has(rawCode) && cleanText(error?.message)) {
    return new HttpsError(rawCode, cleanText(error.message, 1000), error?.details || undefined);
  }
  return null;
};

const validatePayload = (data = {}) => {
  const selectedAssignmentId = cleanText(data.assignmentId || data.assignment_id, 160);
  const canonicalAssignmentKey = cleanText(
    data.canonicalAssignmentKey || data.assignmentKey || selectedAssignmentId,
    160
  );
  const correctedText = cleanText(data.submissionText || data.answer || data.workContent, 12000);
  const improvementSummary = cleanText(data.improvementSummary, 2000);
  const previousScore = toFiniteNumber(data.previousScore);
  const day = toFiniteNumber(data.day);
  const level = cleanText(data.level, 20).toUpperCase();
  const structuredSections = sanitizeStructuredSections(data.structuredSections || data.submissionSections);
  const submissionSectionOrder = sanitizePartList(data.submissionSectionOrder || data.requiredSubmissionParts);
  const requiredSubmissionParts = sanitizePartList(data.requiredSubmissionParts || data.submissionSectionOrder);
  const previousStructuredSections = sanitizeStructuredSections(data.previousStructuredSections);
  const hasStructuredPayload = Object.keys(structuredSections).length > 0 && submissionSectionOrder.length > 0;

  if (!canonicalAssignmentKey || !selectedAssignmentId) {
    throw new HttpsError("invalid-argument", "Assignment details are missing. Please reopen the assignment and try again.");
  }
  if (!correctedText) throw new HttpsError("invalid-argument", "Corrected text is required.");
  if (appearsToContainFalowenUiText(correctedText)) {
    throw new HttpsError(
      "invalid-argument",
      "Corrected text appears to include page instructions. Submit only the corrected answer text."
    );
  }

  const isFamilyRetry = compact(canonicalAssignmentKey) === "a13";
  const familyRetry = isFamilyRetry ? validateFamilyRetry(correctedText, data.familyRetryRecording) : null;
  let changedSubmissionParts = [];
  if (hasStructuredPayload && !isFamilyRetry) {
    const requiredParts = requiredSubmissionParts.length ? requiredSubmissionParts : submissionSectionOrder;
    const missingParts = requiredParts.filter((partId) => !cleanText(structuredSections[partId], 12000));
    if (missingParts.length) {
      throw new HttpsError(
        "invalid-argument",
        `Every required Teil must contain an answer: ${missingParts.join(", ")}.`
      );
    }
    if (correctedText.length < 20) {
      throw new HttpsError("invalid-argument", "Corrected structured answers are too short.");
    }

    const previousHasAllParts = requiredParts.every(
      (partId) => cleanText(previousStructuredSections[partId], 12000).length > 0
    );
    if (previousHasAllParts) {
      changedSubmissionParts = compareStructuredSections(
        previousStructuredSections,
        structuredSections,
        submissionSectionOrder
      );
      if (!changedSubmissionParts.length) {
        throw new HttpsError(
          "failed-precondition",
          "Your answers are unchanged. Correct at least one Teil before resubmitting."
        );
      }
    } else {
      changedSubmissionParts = sanitizePartList(data.changedSubmissionParts).filter((partId) =>
        submissionSectionOrder.includes(partId)
      );
    }
  } else if (!isFamilyRetry && correctedText.length < 80) {
    throw new HttpsError("invalid-argument", "Corrected text is too short.");
  }

  if (improvementSummary.length < 25) {
    throw new HttpsError("invalid-argument", "Please explain what you improved in this resubmission.");
  }
  if (previousScore === null) {
    throw new HttpsError("failed-precondition", "A reviewed score is required before resubmitting.");
  }
  if (previousScore >= PASS_THRESHOLD_SCORE) {
    throw new HttpsError("failed-precondition", "This assignment is already passed, so resubmission is disabled.");
  }

  return {
    selectedAssignmentId,
    canonicalAssignmentKey,
    correctedText,
    improvementSummary,
    previousScore,
    day,
    level,
    title: cleanText(data.assignmentTitle || data.title, 500),
    chapter: cleanText(data.chapter, 80),
    chapterKey: cleanText(data.chapterKey, 160),
    className: cleanText(data.className, 200),
    familyRetry,
    structured: hasStructuredPayload && !isFamilyRetry
      ? {
          submissionStructureVersion: Math.max(1, Number(data.submissionStructureVersion || 1) || 1),
          structuredSections,
          submissionSectionOrder,
          requiredSubmissionParts: requiredSubmissionParts.length ? requiredSubmissionParts : submissionSectionOrder,
          previousStructuredSections,
          changedSubmissionParts,
          resubmissionStructureSource: cleanText(data.resubmissionStructureSource, 80) || "structured",
        }
      : null,
  };
};

exports.submitAssignmentResubmission = onCall({ region: "europe-west1" }, async (request) => {
  const authUid = request.auth?.uid || "";
  const data = request.data || {};

  try {
    if (!authUid) throw new HttpsError("unauthenticated", "Please sign in before resubmitting work.");

    const validated = validatePayload(data);
    const db = getAdmin().firestore();
    const submissionsRef = db.collection("submissions");

    // Use one indexed equality filter and match assignment aliases in memory. This
    // supports older submissions that predate canonicalAssignmentKey and avoids a
    // compound-query/index failure inside the transaction.
    const studentSubmissionsSnap = await submissionsRef.where("studentId", "==", authUid).get();
    const context = {
      aliases: unique([
        validated.canonicalAssignmentKey,
        validated.selectedAssignmentId,
        data.assignmentKey,
        data.assignment_id,
      ]),
      level: validated.level,
      day: validated.day,
      title: validated.title,
    };

    const matchingSubmissions = studentSubmissionsSnap.docs
      .map((docSnap) => ({ ...docSnap.data(), id: docSnap.id }))
      .filter((row) => assignmentMatches(row, context));
    const voided = matchingSubmissions.filter(isVoidedReassessment);
    const activeSubmissions = matchingSubmissions.filter(row => !isVoidedReassessment(row));
    const attemptDocuments = activeSubmissions.filter(isAttemptDocument);

    if (!attemptDocuments.length) {
      throw new HttpsError(
        "failed-precondition",
        "Submit and receive review for this assignment before resubmitting."
      );
    }

    const trustedStudentCodes = unique([
      ...matchingSubmissions.map((row) => row.studentCode || row.studentcode || row.student_code),
      data.studentCode,
    ]);
    const scoreRows = (await loadScoreRows({ db, studentCodes: trustedStudentCodes })).filter((row) =>
      assignmentMatches(row, context) && isActiveScoreProjection(row, matchingSubmissions)
    );

    const reviewedRows = [...activeSubmissions, ...scoreRows]
      .map((row) => ({ row, score: getReviewedScore(row), millis: resultMillis(row) }))
      .filter((entry) => typeof entry.score === "number")
      .sort((left, right) => right.millis - left.millis);

    const bestReviewedScore = reviewedRows.length
      ? Math.max(...reviewedRows.map((entry) => entry.score))
      : null;
    const matchingFailedScore = reviewedRows.some(
      (entry) => entry.score < PASS_THRESHOLD_SCORE && Math.abs(entry.score - validated.previousScore) < 0.01
    );
    if (voided.length) {
      const latest = attemptDocuments.slice().sort((a,b) => submissionMillis(b) - submissionMillis(a))[0];
      const latestReviews = [
        ...activeSubmissions.filter(row => row.id === latest.id),
        ...scoreRows.filter(row => reviewMatchesAttempt(row, latest, matchingSubmissions)),
      ].map(row => ({score:getReviewedScore(row), millis:resultMillis(row)}))
        .filter(row => typeof row.score === "number").sort((a,b)=>b.millis-a.millis);
      if (!latestReviews.length || Math.abs(latestReviews[0].score - validated.previousScore) >= 0.01 || latestReviews[0].score >= PASS_THRESHOLD_SCORE) {
        throw new HttpsError("failed-precondition", "Your latest submission is still awaiting a verified failed review. Refresh before resubmitting.");
      }
    }
    const hasPassed =
      activeSubmissions.some(isPassed) ||
      scoreRows.some(isPassed) ||
      (typeof bestReviewedScore === "number" && bestReviewedScore >= PASS_THRESHOLD_SCORE);

    if (hasPassed) {
      throw new HttpsError("failed-precondition", "This assignment is already passed, so resubmission is disabled.");
    }
    if (!matchingFailedScore) {
      throw new HttpsError(
        "failed-precondition",
        "The reviewed score could not be verified for this assignment. Refresh the page and try again."
      );
    }

    const explicitAttemptNumbers = attemptDocuments
      .map((row) => toFiniteNumber(row.attemptNumber || row.attempt))
      .filter((value) => typeof value === "number" && value > 0);
    const explicitAttemptMax = explicitAttemptNumbers.length ? Math.max(...explicitAttemptNumbers) : 0;
    const historicalAttempts = voided.length ? attemptDocuments.length : Math.max(1, explicitAttemptMax || attemptDocuments.length);
    const latestSubmissionMillis = Math.max(...attemptDocuments.map(submissionMillis), 0);
    const earliestSubmissionMillis = attemptDocuments.reduce((earliest, row) => {
      const millis = submissionMillis(row);
      if (!millis) return earliest;
      return !earliest || millis < earliest ? millis : earliest;
    }, 0);
    const latestAttempt = attemptDocuments
      .slice()
      .sort((left, right) => submissionMillis(right) - submissionMillis(left))[0];

    let incomingFingerprint = cleanText(data.submissionFingerprint, 400);
    let familyRetryAttachment = null;
    if(validated.familyRetry){
      if(latestAttempt?.id!==data.familyRetryAttemptId)throw new HttpsError("failed-precondition","Your last attempt changed. Refresh and save your recording again.");
      const prior=latestAttempt.recordings?.find(r=>r.sectionKey==="teil-2")||latestAttempt.workbookSections?.["teil-2"]?.recording;
      const recording=validated.familyRetry;
      const reused=prior?.audioUrl===recording.audioUrl&&String(prior?.transcript||"").trim()===recording.transcript;
      if(!reused){
        if(attemptDocuments.some(row=>row.recordings?.some(r=>r.audioUrl===recording.audioUrl)||row.workbookSections?.["teil-2"]?.recording?.audioUrl===recording.audioUrl))throw new HttpsError("failed-precondition","Please save a new recording or keep the latest saved answer.");
        await verifyFamilyRecordingOwnership(getAdmin(),authUid,recording.audioUrl);
      } else if(getSubmissionText(latestAttempt)===validated.correctedText){
        throw new HttpsError("failed-precondition","Correct an answer or record a new speaking response before resubmitting.");
      }
      familyRetryAttachment={recordings:[recording],workbookSections:{"teil-2":{text:recording.transcript,recording}},workbookRevision:"a1-3-recorded-family-grammar-v2"};
      incomingFingerprint="a1-3:"+createHash("sha256").update(validated.correctedText+"\n"+recording.audioUrl).digest("hex");
    }
    const duplicateInHistory = Boolean(
      incomingFingerprint &&
        activeSubmissions.some(
          (row) => cleanText(row.submissionFingerprint, 400) === incomingFingerprint
        )
    );
    if (duplicateInHistory) {
      throw new HttpsError(
        "failed-precondition",
        "This corrected text has already been submitted for this assignment."
      );
    }

    const counterRef = db
      .collection("submissionAttemptCounters")
      .doc(
        buildAttemptCounterId({
          studentId: authUid,
          canonicalAssignmentKey: validated.canonicalAssignmentKey,
        })
      );

    return await db.runTransaction(async (transaction) => {
      const counterSnap = await transaction.get(counterRef);
      const counter = counterSnap.data() || {};
      // Re-read the assignment's history inside the transaction when a void exists.
      // This prevents a stale client or concurrent retry from spending a restored
      // allowance twice. Ordinary histories retain their legacy counter behavior.
      if (voided.length) {
        const current = await transaction.get(submissionsRef.where("studentId", "==", authUid));
        const signature = rows => JSON.stringify(rows.map(row => [row.id, isVoidedReassessment(row), row.markingStatus || "", row.score ?? row.finalScore ?? null]).sort((a,b) => String(a[0]).localeCompare(String(b[0]))));
        const currentMatching = current.docs.map(snap => ({ ...snap.data(), id: snap.id })).filter(row => assignmentMatches(row, context));
        if (signature(currentMatching) !== signature(matchingSubmissions)) throw new HttpsError("failed-precondition", "Your assignment history changed. Refresh before resubmitting.");
      }
      const { attempts, useCounterReview } = reconcileAttemptCounter({ attemptDocuments, voided, counter, historicalAttempts });
      if(validated.familyRetry && attempts>historicalAttempts)throw new HttpsError("failed-precondition","Your latest attempt changed. Refresh before resubmitting.");
      const serverLatestSubmissionMillis = Math.max(
        latestSubmissionMillis,
        useCounterReview ? toMillis(counter.lastSubmittedAt) : 0,
        useCounterReview ? toMillis(counter.updatedAt) : 0
      );

      if (useCounterReview && counter.passed === true) {
        throw new HttpsError("failed-precondition", "This assignment is already passed, so resubmission is disabled.");
      }
      if (
        incomingFingerprint && useCounterReview &&
        cleanText(counter.lastSubmissionFingerprint, 400) === incomingFingerprint
      ) {
        throw new HttpsError(
          "failed-precondition",
          "This corrected text has already been submitted for this assignment."
        );
      }
      if (
        serverLatestSubmissionMillis > 0 &&
        Date.now() < serverLatestSubmissionMillis + RESUBMISSION_COOLDOWN_MS
      ) {
        throw buildCooldownError({ latestSubmissionMillis: serverLatestSubmissionMillis });
      }
      const attemptPolicy = evaluateResubmissionPolicy({
        score: validated.previousScore,
        attempts,
      });
      if (attemptPolicy.reason === "attempt_limit") {
        throw new HttpsError(
          "resource-exhausted",
          "You have used all resubmissions for this assignment."
        );
      }

      const attemptsUsed = attemptPolicy.nextAttempt;
      const nextAttempt = voided.length ? nextAttemptOrdinal({ attemptDocuments, voided, counter, attempts }) : Math.max(attemptsUsed, Number(counter.lastAttemptNumber || 0) + 1);
      const now = FieldValue.serverTimestamp();
      const submissionRef = submissionsRef.doc();
      const trustedStudentCode = cleanText(trustedStudentCodes[0] || data.studentCode, 120);

      transaction.set(submissionRef, {
        program: "german",
        title: validated.title,
        assignmentTitle: validated.title,
        assignmentKey: validated.canonicalAssignmentKey,
        canonicalAssignmentKey: validated.canonicalAssignmentKey,
        assignmentId: validated.selectedAssignmentId,
        assignment_id: validated.selectedAssignmentId,
        chapter: validated.chapter,
        chapterKey: validated.chapterKey,
        day: validated.day,
        level: validated.level,
        className: validated.className,
        studentId: authUid,
        studentEmail: cleanText(data.studentEmail, 320),
        studentCode: trustedStudentCode,
        studentScopeKey: cleanText(data.studentScopeKey, 300),
        studentName: cleanText(data.studentName, 200),
        submissionFingerprint: incomingFingerprint,
        submissionText: validated.correctedText,
        answer: validated.correctedText,
        workContent: validated.correctedText,
        ...(familyRetryAttachment||{}),
        improvementSummary: validated.improvementSummary,
        previousSubmissionText: cleanText(
          data.previousSubmissionText || getSubmissionText(latestAttempt),
          12000
        ),
        ...(validated.structured
          ? {
              submissionStructureVersion: validated.structured.submissionStructureVersion,
              structuredSections: validated.structured.structuredSections,
              submissionSectionOrder: validated.structured.submissionSectionOrder,
              requiredSubmissionParts: validated.structured.requiredSubmissionParts,
              previousStructuredSections: validated.structured.previousStructuredSections,
              changedSubmissionParts: validated.structured.changedSubmissionParts,
              resubmissionStructureSource: validated.structured.resubmissionStructureSource,
            }
          : {}),
        previousScore: validated.previousScore,
        originalSubmittedAt: earliestSubmissionMillis
          ? Timestamp.fromMillis(earliestSubmissionMillis)
          : null,
        originalSubmissionId: attemptDocuments
          .slice()
          .sort((left, right) => submissionMillis(left) - submissionMillis(right))[0]?.id || "",
        attempt: nextAttempt,
        attemptNumber: nextAttempt,
        isResubmission: true,
        reviewStatus: "pending_review",
        status: "resubmitted",
        createdAt: now,
        updatedAt: now,
        submittedAt: now,
        resubmittedAt: now,
      });

      transaction.set(
        counterRef,
        {
          studentId: authUid,
          canonicalAssignmentKey: validated.canonicalAssignmentKey,
          assignmentId: validated.selectedAssignmentId,
          level: validated.level,
          attempts: attemptsUsed,
          lastAttemptNumber: nextAttempt,
          passed: false,
          lastSubmissionId: submissionRef.id,
          lastSubmissionFingerprint: incomingFingerprint,
          lastSubmittedAt: now,
          updatedAt: now,
          createdAt: counterSnap.exists ? counter.createdAt || now : now,
        },
        { merge: true }
      );

      return {
        success: true,
        submissionId: submissionRef.id,
        attempt: nextAttempt,
        attemptsUsed,
        maxAttempts: MAX_TOTAL_SUBMISSION_ATTEMPTS,
      };
    });
  } catch (error) {
    console.error("submitAssignmentResubmission override error", {
      message: error?.message,
      code: error?.code,
      details: error?.details,
      stack: error?.stack,
      studentId: authUid,
      assignmentKey: data?.canonicalAssignmentKey || data?.assignmentKey,
    });

    const expectedError = preserveExpectedError(error);
    if (expectedError) throw expectedError;

    throw new HttpsError("internal", "Could not save your resubmission. Please try again.", {
      success: false,
      code: "RESUBMISSION_SAVE_FAILED",
    });
  }
});

exports._testing = {
  MAX_RESUBMISSION_TRIES,
  MAX_TOTAL_SUBMISSION_ATTEMPTS,
  PASS_THRESHOLD_SCORE,
  assignmentMatches,
  buildCooldownError,
  compareStructuredSections,
  evaluateResubmissionPolicy,
  getReviewedScore,
  isAttemptDocument,
  sanitizePartList,
  sanitizeStructuredSections,
  submissionMillis,
  toFiniteNumber,
  toMillis,
  validatePayload,
};
