"use strict";
const { randomUUID } = require("node:crypto");
const { pricingRef, presentPricing, selectRegistrationCoursePrice } = require("./coursePricing");
const { reviewSignupNetwork, observedSignupIp, getSignupNetworkReviewRef } = require("./signupNetworkReview");

// Public registration review: compare private student records on the server.
// Never return matched names, emails, phone numbers, codes, or record counts.
const REVIEW_MESSAGE = "We need to verify these registration details before creating a new account. If you already study with Falowen, log in or recover your password. Otherwise, contact admissions at info@falowen.app. If your family shares a number, admissions can review it.";
const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = 30;
const attemptsByIp = new Map();

function digits(value) {
  return String(value || "").replace(/\D/g, "");
}

function canonicalPhone(value) {
  const raw = String(value || "").trim();
  if (!raw || !/^[+\d\s().-]+$/.test(raw)) return "";
  let number = digits(raw);
  if (number.startsWith("00") && number.length > 10) number = number.slice(2);
  // Ghanaian local/mobile and international representations should match.
  if (number.length === 10 && number.startsWith("0")) number = "233" + number.slice(1);
  else if (number.length === 9 && /^[235]/.test(number)) number = "233" + number;
  if (number.length < 7 || number.length > 15) return "";
  return number;
}

function canonicalEmail(value) {
  const email = String(value || "").trim().toLowerCase();
  const match = email.match(/^([^\s@]+)@([^\s@]+\.[^\s@]+)$/);
  if (!match) return "";
  const [, originalLocal, originalDomain] = match;
  if (!["gmail.com", "googlemail.com"].includes(originalDomain)) return email;
  // Gmail dots and plus labels are not distinct inboxes. Other domains differ.
  return originalLocal.split("+")[0].replace(/\./g, "") + "@gmail.com";
}

function canonicalName(value) {
  const words = String(value || "").toLowerCase().normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim().split(/\s+/).filter(Boolean);
  // The order of given and family names often varies between registrations.
  return words.length >= 2 ? words.sort().join(" ") : "";
}

function legacyPhoneVariants(value) {
  const id = canonicalPhone(value);
  if (!id) return [];
  const variants = [String(value || "").trim(), id, "+" + id];
  if (id.startsWith("233") && id.length === 12) {
    const local = "0" + id.slice(3);
    const national = id.slice(3);
    variants.push(
      local,
      national,
      // Older enrolment sheets often store grouped Ghana mobile numbers.
      local.slice(0, 3) + " " + local.slice(3, 6) + " " + local.slice(6),
      "+233 " + national.slice(0, 2) + " " + national.slice(2, 5) + " " + national.slice(5)
    );
  }
  return [...new Set(variants.filter(Boolean))].slice(0, 10);
}

function validatedApplication(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const name = String(raw.name || "").trim().slice(0, 180);
  const email = String(raw.email || "").trim().slice(0, 254);
  const phone = String(raw.phone || "").trim().slice(0, 50);
  const emergency = String(raw.emergencyContactPhone || "").trim().slice(0, 50);
  if (name.split(/\s+/).length < 2 || !canonicalEmail(email) || !canonicalPhone(phone)
      || !canonicalPhone(emergency) || canonicalPhone(phone) === canonicalPhone(emergency)) return null;
  return { name, email, phone, emergency };
}

function matchesExisting(application, student) {
  const existing = student || {};
  const email = canonicalEmail(application.email);
  const primary = canonicalPhone(application.phone);
  const studentEmail = canonicalEmail(existing.email || existing.authEmail || existing.emailIdentity);
  const studentPhone = canonicalPhone(existing.phone || existing.phoneNumber || existing.mobile || existing.phoneIdentity);
  return Boolean((email && studentEmail === email) || (primary && studentPhone === primary));
}

async function findProbableDuplicate(db, rawApplication, transaction = null) {
  const application = validatedApplication(rawApplication);
  if (!application) throw new Error("invalid_signup_identity");
  const students = db.collection("students");
  const phone = canonicalPhone(application.phone);
  const email = canonicalEmail(application.email);
  const variants = legacyPhoneVariants(application.phone);
  // Strong email and primary-phone matches can be checked with short indexed
  // lookups. Prefer these before touching shared emergency contact numbers.
  const directQueries = [
    students.where("phoneIdentity", "==", phone).limit(8),
    students.where("phone", "in", variants).limit(8),
    students.where("emailIdentity", "==", email).limit(8),
    students.where("email", "==", String(application.email).toLowerCase()).limit(8),
  ];
  const encountered = new Set();
  const checkSnapshot = (snapshot) => {
    for (const record of snapshot.docs || []) {
      if (encountered.has(record.id)) continue;
      encountered.add(record.id);
      if (matchesExisting(application, record.data())) return true;
    }
    return false;
  };
  for (const snapshot of await Promise.all(directQueries.map(query => transaction ? transaction.get(query) : query.get()))) {
    if (checkSnapshot(snapshot)) return true;
  }

  return false;
}

function allowedRequest(req) {
  const ip = observedSignupIp(req) || "unknown";
  const now = Date.now();
  if (attemptsByIp.size > 4096) attemptsByIp.clear();
  const previous = attemptsByIp.get(ip);
  const state = !previous || now - previous.startedAt > WINDOW_MS
    ? { startedAt: now, count: 0 } : previous;
  state.count += 1;
  attemptsByIp.set(ip, state);
  return state.count <= MAX_REQUESTS;
}

// Explicit support requests only: independent budget so support cannot exhaust
// the registration duplicate-check allowance. No raw exceptions, contact values,
// IPs, credentials or free-text explanations are written to Firestore.
const supportAttempts = new Map();
let supportWindow = {startedAt:0,count:0};
function allowedSupportRequest(req) {
  const now=Date.now(), ip=observedSignupIp(req)||"unknown";
  if(now-supportWindow.startedAt>WINDOW_MS) supportWindow={startedAt:now,count:0};
  if(supportWindow.count>=120) return false;
  if(supportAttempts.size>4096) return false;
  for(const [key,state] of supportAttempts) if(now-state.startedAt>WINDOW_MS) supportAttempts.delete(key);
  const state=supportAttempts.get(ip)||{startedAt:now,count:0};
  if(state.count>=6)return false;
  state.count++;supportWindow.count++;supportAttempts.set(ip,state);return true;
}
const supportCodes=new Set(["REQUIRED_FIELDS","CLASS_REQUIRED","CLASS_LOAD_FAILED","CLASS_LOADING","NO_CLASSES","NETWORK_ERROR","PERMISSION_DENIED","DUPLICATE_ACCOUNT","VERIFICATION_UNAVAILABLE","PROFILE_INCOMPLETE","INVALID_FIELDS","REGISTRATION_PENDING","REGISTRATION_FAILED","PAYMENT_FAILED"]);
const supportFields=new Set(["firstName","middleName","lastName","name","nameConfirmed","email","password","confirmPassword","courseType","selectedLevel","selectedClass","initialPaymentAmount","phone","address","location","countryCode","emergencyContactPhone","consent"]);
const supportActions=new Set(["Continue","Create account","Load classes","Select class","Payment","Not recorded"]);
const supportTopics=new Set(["continue","class","payment","account","other"]);
const supportRef=/^REG-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const backendRef=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const supportLevel=v=>typeof v==="string"&&/^[ABC][12]$/.test(v)?v:"";
const supportProgram=v=>["german","swahili"].includes(v)?v:"unspecified";
const supportStep=v=>[1,2,3].includes(v)?v:0;
const supportClass=v=>typeof v==="string"&&v.length<=100&&/^[\p{L}\p{N} .()–-]*$/u.test(v)&&!/\d{7,}|[A-Za-z0-9_-]{24,}/.test(v)?v:"";
function cleanSupportEntry(value, now) {
  if(!value||typeof value!=="object"||!supportCodes.has(value.code))return null;
  return {code:value.code,fields:Array.isArray(value.fields)?[...new Set(value.fields.filter(f=>supportFields.has(f)))].slice(0,20):[],
    action:supportActions.has(value.action)?value.action:"Not recorded",step:supportStep(value.step),program:supportProgram(value.program),level:supportLevel(value.level),className:supportClass(value.className),
    at:typeof value.at==="number"&&Number.isFinite(value.at)&&value.at>=now-30*60*1000&&value.at<=now+60000?new Date(value.at):null,
    backendReference:typeof value.serverReference==="string"&&backendRef.test(value.serverReference)?value.serverReference:"",
    status:["open","resolved","superseded","outdated"].includes(value.status)?value.status:"open"};
}
function sanitizeSupportReport(body,now=Date.now()) {
  if(!body||typeof body.reference!=="string"||!supportRef.test(body.reference)||!supportTopics.has(body.topic)||!supportStep(body.step))return null;
  const entry=cleanSupportEntry(body.entry,now);
  const device=typeof body.device==="string"&&/^(Android|iOS|Windows|macOS|Linux|Unknown OS) \/ (Chrome|Edge|Firefox|Opera|Safari|Unknown browser)$/.test(body.device)?body.device:"Unknown";
  return {reference:body.reference,source:"applicant_support",topic:body.topic,stage:"signup_support",step:body.step,program:supportProgram(body.program),level:supportLevel(body.level),
    device,code:entry?.code||"APPLICANT_REPORTED",reason:entry?.code||"APPLICANT_REPORTED",lastAction:entry?.action||(supportActions.has(body.lastAction)?body.lastAction:"Not recorded"),className:entry?.className||supportClass(body.className),error:entry,
    history:Array.isArray(body.history)?body.history.slice(-10).map(e=>cleanSupportEntry(e,now)).filter(Boolean):[],status:"open",createdAt:new Date(now)};
}
function registerSignupDuplicateReviewRoutes(app, { admin }) {
  app.post("/auth/signup-support-report",async(req,res)=>{
    res.set("Cache-Control","no-store");
    if(!allowedSupportRequest(req))return res.status(429).json({error:"Support report limit reached."});
    const report=sanitizeSupportReport(req.body);
    if(!report)return res.status(400).json({error:"Invalid support report."});
    try{
      // Create-only: retries cannot overwrite existing diagnostics.
      await admin.firestore().collection("signupDiagnostics").doc(report.reference).create(report);
      return res.status(201).json({reference:report.reference});
    }catch(error){
      if(error?.code===6||error?.code==="already-exists")return res.status(200).json({reference:report.reference});
      console.warn("signup_support_report_store_failed");
      return res.status(503).json({error:"Report could not be saved."});
    }
  });
  app.post("/auth/pending-signup-review", async (req, res) => {
    res.set("Cache-Control", "no-store");
    let reviewer;
    try {
      reviewer = await admin.auth().verifyIdToken(String(req.headers.authorization || "").replace(/^Bearer /i, ""));
      if (!(reviewer.admin === true || reviewer.role === "admin" ||
          (reviewer.email_verified === true && reviewer.email === "moxflex@gmail.com"))) return res.status(403).json({error:"Admin access required."});
    } catch { return res.status(401).json({error:"Sign in as an administrator."}); }
    const uid = String(req.body?.uid || "");
    const decision = req.body?.decision;
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(uid) || !["approved","rejected"].includes(decision)) return res.status(422).json({error:"Invalid decision."});
    const db = admin.firestore();
    const ref = db.collection("pendingSignupApplications").doc(uid);
    try {
      const authUser = decision === "approved" ? await admin.auth().getUser(uid) : null;
      // Resolve the existing browser review outside the transaction. If it
      // cannot be checked, approval remains safely pending.
      const initial = (await ref.get()).data();
      const networkRef = initial?.profile && validatedApplication({...initial.profile,email:initial.email})
        ? await getSignupNetworkReviewRef(db,{email:initial.email,phoneIdentity:canonicalPhone(initial.profile.phone),program:initial.profile.program})
        : null;
      const outcome = await db.runTransaction(async tx => {
        const snapshot = await tx.get(ref);
        const row = snapshot.data();
        if (!row || row.status !== "pending") return {status:409,error:"This registration is no longer pending."};

        const network = networkRef ? await tx.get(networkRef) : null;
        if (decision === "rejected") {
          if (network?.data()?.status === "pending") tx.update(networkRef,{status:"rejected",reviewedAt:new Date(),reviewedBy:reviewer.uid});
          tx.set(ref,{uid,studentCode:row.studentCode,status:"rejected",reviewedAt:new Date(),reviewedBy:reviewer.uid});
          return {status:200};
        }
        if (network?.data()?.status === "rejected") return {status:409,error:"An earlier browser review rejected this registration. Contact admissions support."};
        const draft = row.profile || {};
        const email = String(row.email || "").toLowerCase();
        const input = {...draft,email};
        if (row.uid !== uid || authUser.disabled || authUser.email?.toLowerCase() !== email ||
            !validatedApplication(input) || !["german","swahili"].includes(draft.program) ||
            !["A1","A2","B1","B2","C1","C2"].includes(draft.level) ||
            !/^[a-zA-Z0-9_-]{1,180}$/.test(row.studentCode || "")) return {status:422,error:"Verify the applicant's account and course details."};
        const studentRef = db.collection("students").doc(row.studentCode);
        const existingCode = await tx.get(studentRef);
        const existingUid = await tx.get(db.collection("students").where("uid","==",uid).limit(1));
        if (existingCode.exists || !existingUid.empty || await findProbableDuplicate(db,input,tx)) return {status:409,error:"An existing student identity was found. Resolve the duplicate before approving."};
        // Copy only admissions fields; security, payment and trial state are server-owned.
        const text = (key,max=180) => String(draft[key] || "").trim().slice(0,max);

        const now = new Date();
        const end = new Date(now.getTime()+7*86400000);
        const purge = new Date(end.getTime()+30*86400000);
        const config = (await tx.get(pricingRef(db))).data();
        const price = selectRegistrationCoursePrice(presentPricing(config, now.getTime()), draft.program, draft.level, text("className"));
        const tuition = price?.total ?? (draft.program === "german" ? req.body?.tuitionFee : null);
        if (draft.program === "german" && (typeof tuition !== "number" || !Number.isFinite(tuition) || tuition <= 0 || tuition > 100000)) return {status:422,error:"Confirm the correct German tuition before approving."};
        const name = text("name");
        const phone = text("phone",50);
        const emergency = text("emergencyContactPhone",50);
        tx.create(studentRef,{
          uid,studentCode:row.studentCode,studentcode:row.studentCode,email,authEmail:email,
          name,fullName:name,firstName:text("firstName"),middleName:text("middleName"),lastName:text("lastName"),
          certificateNameConfirmed:draft.certificateNameConfirmed === true,
          emailIdentity:canonicalEmail(email),nameIdentity:canonicalName(name),phoneIdentity:canonicalPhone(phone),
          emergencyContactPhoneIdentity:canonicalPhone(emergency),phone,emergencyContactPhone:emergency,
          role:"student",courseType:"full_course",program:draft.program,level:draft.level,className:text("className"),
          address:text("address",500),location:text("location"),country:text("country"),countryCode:text("countryCode",4),
          additionalProgrammeInterest:["german","swahili"].includes(draft.additionalProgrammeInterest) && draft.additionalProgrammeInterest !== draft.program ? draft.additionalProgrammeInterest : "",
          preferredInterfaceLanguage:["en","de","fr","sw"].includes(draft.preferredInterfaceLanguage) ? draft.preferredInterfaceLanguage : "en",
          status:"pending",paymentStatus:"pending",initialPaymentAmount:0,tuitionFee:tuition,balanceDue:tuition,
          ...(price?.percent > 0 ? { signupPriceType: "promotion" } : {}),
          paystackLink:"",paymentIntentAmount:null,contractStart:"",contractEnd:"",contractTermMonths:0,
          trialStatus:"active",trialStartedAt:now,trialUsedAt:now,trialEndsAt:end,trialPurgeAt:purge,
          joined_at:now.toISOString(),updated_at:now,syncedToSheets:false,about:""
        });
        if (network?.data()?.status === "pending") tx.update(networkRef,{status:"approved",reviewedAt:now,reviewedBy:reviewer.uid});
        tx.set(ref,{uid,studentCode:row.studentCode,status:"approved",reviewedAt:now,reviewedBy:reviewer.uid});
        return {status:200};
      });
      return res.status(outcome.status).json(outcome.error ? {error:outcome.error} : {ok:true});
    } catch(error) {
      console.warn("pending_signup_review_failed", String(error?.code || "unknown"));
      return res.status(503).json({error:"Verification could not be completed. Registration remains pending."});
    }
  });
  app.post("/auth/signup-duplicate-check", async (req, res) => {
    res.set("Cache-Control", "no-store");
    const reference = randomUUID();
    let stage = "rate_limit";
    const fail = async (status, code, message, reason = code) => {
      const diagnostic = { reference, stage, status, code, reason };
      console.warn("signup_diagnostic", JSON.stringify(diagnostic));
      // Do not allow unlimited writes from rate-limited traffic. Logging is
      // still available for these requests. Store no applicant contact data.
      if (status !== 429) {
        try {
          await admin.firestore().collection("signupDiagnostics").doc(reference).set({
            ...diagnostic,
            program: ["german", "swahili"].includes(req.body?.program) ? req.body.program : "unspecified",
            createdAt: new Date(),
          });
        } catch {
          console.warn("signup_diagnostic_store_failed", reference);
        }
      }
      return res.status(status).json({ code, message, reference });
    };
    if (!allowedRequest(req)) {
      return fail(429, "RATE_LIMITED", "Too many checks. Try again later or contact admissions.");
    }
    stage = "validation";
    if (!validatedApplication(req.body)) {
      return fail(422, "INVALID_DETAILS", "Check your name, email and two different valid contact numbers.");
    }
    try {
      stage = "contact_lookup";
      const db = admin.firestore();
      const duplicate = await findProbableDuplicate(db, req.body);
      if (duplicate) return fail(409, "REVIEW_REQUIRED", REVIEW_MESSAGE, "CONTACT_MATCH");
      // Older clients and institution signup retain contact-only checks until
      // the staged trial-permit enforcement is enabled.
      if (!["german", "swahili"].includes(req.body.program)) {
        return res.status(200).json({ code: "CLEAR" });
      }
      stage = "network_review_and_permit";
      const network = await reviewSignupNetwork({
        db, application: validatedApplication(req.body), program: req.body.program,
        browserId: req.body.browserId, studentCode: req.body.studentCode,
        emailIdentity: canonicalEmail(req.body.email), phoneIdentity: canonicalPhone(req.body.phone),
        ip: observedSignupIp(req),
      });
      if (network.hold && network.status === "pending") return res.status(202).json({ code: "NETWORK_REVIEW_PENDING" });
      if (network.hold) return fail(409, "REVIEW_REQUIRED", REVIEW_MESSAGE, "NETWORK_REVIEW_HOLD");
      return res.status(200).json({ code: "CLEAR", permit: network.permit });
    } catch (error) {
      // Do not log applicant PII, database record details, or match reasons.
      const rawCode = error?.code;
      const reason = typeof rawCode === "number" || (typeof rawCode === "string" && /^(?:[a-z][a-z0-9_-]{0,60}|\d{1,3})$/i.test(rawCode)) ? String(rawCode) : "lookup_failed";
      return fail(503, "CHECK_UNAVAILABLE", "Registration verification is temporarily unavailable. Please try again shortly or contact admissions.", reason);
    }
  });
}

module.exports = {
  canonicalPhone, canonicalEmail, canonicalName, legacyPhoneVariants,
  validatedApplication, matchesExisting, findProbableDuplicate,
  registerSignupDuplicateReviewRoutes, sanitizeSupportReport,
};
