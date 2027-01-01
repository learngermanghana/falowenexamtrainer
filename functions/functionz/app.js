/**
 * app.js (FULL FILE) — Paystack installments + better contract handling
 * Key fixes included:
 * 1) DO NOT store authorization_url in students.paystackLink (it expires). Return it only to frontend.
 * 2) Preserve contractStart if already active; extend/upgrade contractEnd instead of resetting each payment.
 * 3) Enforce min installment GH₵2000 unless the payment clears the remaining balance.
 * 4) Safer Paystack signature comparison (timing-safe).
 */

const express = require("express");
const cors = require("cors");
const admin = require("firebase-admin");
const { registerSignupDuplicateReviewRoutes } = require("./signupDuplicateReview");
const crypto = require("crypto");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const os = require("os");
const fsPromises = require("fs/promises");
const bcrypt = require("bcryptjs");

const {
  EXTRA_TOKENS: REFERENCE_EXTRA_TOKENS,
  referenceContext, referenceInstruction, splitReferenceAppendix, normalizeReferenceAppendix,
} = require("./referenceBank");
const { grammarPrompt, getWritingIdeasPrompt, markPrompt } = require("./prompts");
const { createChatCompletion, getOpenAIClient } = require("./openaiClient");
const { resolvePracticeTask, assessmentTaskPrompt, mockTaskPrompt, requireMockTaskVersion } = require("./assessmentTaskContext");
const { isA2SpeakingAttemptBindingSafe } = require("./a2MockSpeakingAttemptIdentity");
const { validateA1MockId, resolveA1MarkingSet, getA1MockSet, scoreA1Mock2Form, scoreA1Mock3Form, scoreA1KombiForm } = require("./a1MockSets");
const { createMockAssessment } = require("./mockAssessment");
const { A2_WRITING_GUIDANCE, pointAssessmentShape, canonicalizeA2WritingAssessment, validateA2WritingEvidence } = require("./a2WritingAssessment");
const { audioHttpError, extensionForRemoteAudio, transcribeAudioFile } = require("./speakingAudioReliability");
const { saveTutorSpeakingAssessment, genericTutorTask, genericTutorPrompt, parseGenericTutorScore } = require("./verifiedTutorSpeaking");
const { getA1TutorRequestCard, tutorRequestPrompt, parseA1TutorRequestScore } = require("./a1TutorSpeakingScore");
const { isReleasedMockHoerenAudio } = require("./publishedMockHoerenAccess");
const { verifyTeacherApprovedA2Mock3Audio } = require("./a2Mock3PublishedAudio");
const { verifyA2Mock04Audio } = require("./a2Mock04PublishedAudio");
const { verifyA2Mock05Audio } = require("./a2Mock05PublishedAudio");
const { gradeA2HoerenOnly } = require("./a2HoerenOnlyScore");
const { verifyA2Mock06Audio } = require("./a2Mock06PublishedAudio");
const { gradeA1HoerenOnly } = require("./a1HoerenOnlyScore");
const { verifyA2Mock08Audio } = require("./a2Mock08PublishedAudio");
const { verifyA2Mock07Audio } = require("./a2Mock07PublishedAudio");
const { publicB1Mock2Hoeren, markB1Mock2Hoeren } = require("./b1Mock2Hoeren");
const { publicB1Mock3Hoeren, markB1Mock3Hoeren } = require("./b1Mock3Hoeren");
const { publicB1Mock4Hoeren, markB1Mock4Hoeren } = require("./b1Mock4Hoeren");
const { gradeB1Mock4Lesen } = require("./b1Mock4Lesen");
const { PART_KEYS: B1_MOCK2_AUDIO, verifyB1Mock2Audio } = require("./b1Mock2PublishedAudio");
const { PART_KEYS: B1_MOCK3_AUDIO, verifyB1Mock3Audio } = require("./b1Mock3PublishedAudio");
const { PART_KEYS: B1_MOCK4_AUDIO, verifyB1Mock4Audio } = require("./b1Mock4PublishedAudio");
const { resolveTrialAudioRequest } = require("./freeHoerenTrial");
const { getPublishableLessons, isPublisherOwner, validatePublication, publishHoerenLesson, signedStudioUrl, toStudentLesson, scoreHoerenLesson, normaliseAssignmentId } = require("./courseHoerenPublishing");
const { validateCourseAudioKey, createCourseAudioSignedUrl, validateA1AudioKey, validateA1MockAudioKey, validateA1ExamHorenAudioKey, validateA2AudioKey, validateA2MockAudioKey, validateB1AudioKey, validateB1MockAudioKey, validateB2MockAudioKey, validateC1ExamHorenAudioKey, validateC2AudioKey, validateB2AudioKey, createA1AudioSignedUrl, createA1MockAudioSignedUrl, createA1ExamHorenAudioSignedUrl, createA2AudioSignedUrl, createA2MockAudioSignedUrl, createB1AudioSignedUrl, createB1MockAudioSignedUrl, createB2MockAudioSignedUrl, createC1ExamHorenAudioSignedUrl, createC2AudioSignedUrl, createB2AudioSignedUrl, hasCourseMediaStaffAccess, hasCourseMediaLevelAccess } = require("./r2CourseAudio");
const { appendStudentToStudentsSheetSafely } = require("./studentsSheet");
const { createLogger, logRequest } = require("./logger");
const { incrementCounter, getMetricsSnapshot } = require("./metrics");
const { courseSchedulesByName } = require("../data/classSchedules");

let getScoresForStudent;

const log = createLogger({ scope: "app" });
const isOpenAIConfigured = () => Boolean(process.env.OPENAI_API_KEY);
const ensureOpenAIConfigured = (res) => {
  if (isOpenAIConfigured()) return true;
  res.status(503).json({ error: "OpenAI API key is not configured" });
  return false;
};

function initFirebaseAdmin() {
  if (admin.apps.length) return;

  const b64 =
    process.env.GOOGLE_SERVICE_ACCOUNT_JSON_B64 ||
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON_B64;

  const raw =
    process.env.GOOGLE_SERVICE_ACCOUNT_JSON ||
    process.env.FIREBASE_SERVICE_ACCOUNT_JSON;

  let serviceAccount = null;

  if (raw) {
    serviceAccount = JSON.parse(raw);
  } else if (b64) {
    serviceAccount = JSON.parse(Buffer.from(b64, "base64").toString("utf8"));
  }

  if (serviceAccount?.private_key) {
    serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, "\n");
  }

  const projectId =
    process.env.FIREBASE_PROJECT_ID ||
    process.env.GOOGLE_CLOUD_PROJECT ||
    process.env.GCLOUD_PROJECT ||
    serviceAccount?.project_id;

  if (serviceAccount?.client_email && serviceAccount?.private_key) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId,
    });
    return;
  }

  // fallback (not ideal on Vercel, but keeps it from crashing if projectId exists)
  admin.initializeApp({ projectId });
}

initFirebaseAdmin();

const { scoresSummaryHandler } = require("./routes/scoresSummary");
const {
  buildVerifiedA1MockScore,
  persistVerifiedA1MockSection,
  syncA1MockCompletion,
} = require("./a1MockCompletionSync");
const {
  buildVerifiedA2MockScore,
  getA2ListeningReview,
  persistVerifiedA2MockSection,
  syncA2MockCompletion,
} = require("./a2MockCompletionSync");
const {
  buildVerifiedB1MockScore,
  getB1ListeningReview,
  persistVerifiedB1MockSection,
  syncB1MockCompletion,
} = require("./b1MockCompletionSync");
const { syncExamRoomResult } = require("./examRoomResultSync");
const { getStudentExamRoomHistory } = require("./examRoomHistory");

const ATTENDANCE_CHECKIN_SOURCES = new Set(["falowen_student_app", "public_checkin"]);
const normalizeStudentCodeForAttendance = (value) => String(value || "").trim();
const toAttendanceMillis = (value) => {
  if (!value) return null;
  if (typeof value.toMillis === "function") return value.toMillis();
  if (typeof value.toDate === "function") return value.toDate().getTime();
  const parsed = new Date(value).getTime();
  return Number.isFinite(parsed) ? parsed : null;
};
const isAttendanceSessionOpen = (session = {}, now = Date.now()) => {
  const openFromMs = toAttendanceMillis(session.openFrom);
  const openToMs = toAttendanceMillis(session.openTo);
  if (Object.prototype.hasOwnProperty.call(session, "opened")) {
    return (
      session.opened === true &&
      (!Number.isFinite(openFromMs) || now >= openFromMs) &&
      (!Number.isFinite(openToMs) || now <= openToMs)
    );
  }

  const status = String(session.status || "").toLowerCase();
  const active = session.active === true || session.isActive === true || status === "open" || status === "active";
  const closed = session.closed === true || session.isClosed === true || status === "closed";
  const expiryMs = toAttendanceMillis(session.expiresAt || session.endsAt || session.closesAt || session.activeUntil);
  return active && !closed && (!Number.isFinite(expiryMs) || expiryMs > now);
};

async function findAuthedStudentProfile(db, authedUser) {
  const studentsRef = db.collection("students");
  const direct = await studentsRef.doc(authedUser.uid).get();
  if (direct.exists) return { snap: direct, data: direct.data() || {} };
  const queries = [
    studentsRef.where("uid", "==", authedUser.uid).limit(1),
    studentsRef.where("studentCode", "==", authedUser.uid).limit(1),
    authedUser.email ? studentsRef.where("email", "==", String(authedUser.email).toLowerCase()).limit(1) : null,
  ].filter(Boolean);
  for (const q of queries) {
    const snap = await q.get();
    if (!snap.empty) return { snap: snap.docs[0], data: snap.docs[0].data() || {} };
  }
  return null;
}


async function getAuthedUser(req) {
  if (req.verifiedPracticeUser) return req.verifiedPracticeUser;
  const authHeader = req.headers?.authorization || "";
  const match = authHeader.match(/^Bearer (.+)$/i);
  if (!match) return null;

  try {
    const token = await admin.auth().verifyIdToken(match[1]);
    const deletion = await admin.firestore().collection("accountDeletionRequests").doc(token.uid).get();
    if (["pending", "processing", "completed"].includes(deletion.data()?.status)) { req.accountDeletionBlocked = true; return null; }
    return token;
  } catch (err) {
    console.warn("Failed to verify ID token", err);
    return null;
  }
}

function getFirestoreSafe() {
  try {
    return admin.firestore();
  } catch (err) {
    console.warn("Firestore not available", err?.message || err);
    return null;
  }
}

function validateString(
  value,
  { required = false, maxLength = 500, label = "field" } = {}
) {
  if (required && (typeof value !== "string" || !value.trim())) {
    return `${label} is required`;
  }

  if (typeof value === "string" && value.length > maxLength) {
    return `${label} must be at most ${maxLength} characters`;
  }

  return null;
}

function validateAnswersArray(value, { maxEntries = 10, maxTextLength = 600 } = {}) {
  if (!Array.isArray(value) || value.length === 0) {
    return "At least one answer is required";
  }

  if (value.length > maxEntries) {
    return `A maximum of ${maxEntries} answers is allowed`;
  }

  for (const item of value) {
    if (typeof item?.text !== "string" || !item.text.trim()) {
      return "Each answer must include text";
    }

    if (item.text.length > maxTextLength) {
      return `Answers must be under ${maxTextLength} characters`;
    }
  }

  return null;
}

const DAILY_LIMITS = {
  grammar: 20,
  chatbuddy: 30,
  placement: 5,
  speaking: 25,
  speechTrainer: 25,
  nextTask: 30,
  tts: 30,
};


const TTS_LEVEL_SPEED = { A2: 0.88, B1: 0.94, B2: 1.0, C1: 1.03 };
const TTS_ALLOWED_LEVELS = Object.keys(TTS_LEVEL_SPEED);
const TTS_INSTRUCTIONS =
  "Speak in clear, natural Standard German. Use a friendly conversational tone. Pronounce German words carefully for a language learner. Do not announce formatting, markdown, bullet symbols, or labels.";

const normalizeTtsLevel = (level) => {
  const normalized = String(level || "").trim().toUpperCase();
  return TTS_ALLOWED_LEVELS.includes(normalized) ? normalized : null;
};

const DEFAULT_TUITION_CURRENCY = "GHS";
const PAYSTACK_MAX_EVENT_AGE_MINUTES = 60 * 24 * 3; // 72 hours
const PAYSTACK_MIN_PAYMENT_FLOOR = 10; // guard against tiny or missing amounts
const PAYSTACK_OVERPAY_TOLERANCE_RATE = 0.02; // allow small rounding/fee differences
const PAYSTACK_MIN_INSTALLMENT_GHS = 2000;
const ZOOM_SIGNATURE_TOLERANCE_MS = 5 * 60 * 1000;

function addMonths(date, months) {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  d.setMonth(d.getMonth() + Number(months || 0));
  return d;
}

function parseSlashDate(raw) {
  if (!raw) return null;
  const match = String(raw).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return null;
  const first = Number(match[1]);
  const second = Number(match[2]);
  const year = Number(match[3]);
  if (!first || !second || !year) return null;

  let month = first;
  let day = second;
  if (first > 12 && second <= 12) {
    day = first;
    month = second;
  } else if (second > 12 && first <= 12) {
    month = first;
    day = second;
  }

  const parsed = new Date(year, month - 1, day);
  if (Number.isNaN(parsed.getTime())) return null;
  if (parsed.getFullYear() !== year || parsed.getMonth() !== month - 1 || parsed.getDate() !== day) {
    return null;
  }
  return parsed;
}

function parseContractEnd(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value === "object" && typeof value.toDate === "function") {
    const fromTimestamp = value.toDate();
    if (fromTimestamp instanceof Date && !Number.isNaN(fromTimestamp.getTime())) {
      return fromTimestamp;
    }
  }
  if (typeof value === "string") {
    const slashDate = parseSlashDate(value);
    if (slashDate) return slashDate;
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  if (typeof value === "number") {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return null;
}

/**
 * Timing-safe compare for signature hex strings
 */
function safeEqualHex(a, b) {
  if (!a || !b) return false;
  const aStr = String(a);
  const bStr = String(b);
  if (aStr.length !== bStr.length) return false;

  try {
    return crypto.timingSafeEqual(Buffer.from(aStr, "utf8"), Buffer.from(bStr, "utf8"));
  } catch (_e) {
    return false;
  }
}

const pad2 = (value) => String(value).padStart(2, "0");

const formatDateInTimeZone = (date, timeZone) => {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const parts = formatter.formatToParts(date);
  const lookup = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${lookup.year}-${lookup.month}-${lookup.day}`;
};

const buildScheduleSummary = (sessions = []) =>
  sessions
    .map((session) => {
      const base = [session.chapter, session.type].filter(Boolean).join(" – ");
      return session.note ? `${base} (${session.note})` : base;
    })
    .join(" • ");

const getScheduleSessionForDate = ({ className, referenceDate }) => {
  const schedule = courseSchedulesByName[className];
  if (!schedule?.days?.length) return null;

  const timeZone = schedule.timezone || "UTC";
  const date = formatDateInTimeZone(referenceDate, timeZone);
  const day = schedule.days.find((entry) => entry.date === date);

  if (!day) {
    return { date, summary: null, sessions: [] };
  }

  return {
    date,
    sessions: day.sessions || [],
    summary: buildScheduleSummary(day.sessions || []),
  };
};

const verifyZoomSignature = (req, secret) => {
  const signature = req.headers["x-zm-signature"];
  const timestamp = req.headers["x-zm-request-timestamp"];

  if (!signature || !timestamp) {
    return { ok: false, error: "Missing Zoom signature headers" };
  }

  const parsedTimestamp = Number(timestamp);
  if (!Number.isFinite(parsedTimestamp)) {
    return { ok: false, error: "Invalid Zoom signature timestamp" };
  }

  const ageMs = Math.abs(Date.now() - parsedTimestamp * 1000);
  if (ageMs > ZOOM_SIGNATURE_TOLERANCE_MS) {
    return { ok: false, error: "Zoom signature timestamp expired" };
  }

  const rawBody = req.rawBody ? req.rawBody.toString("utf8") : JSON.stringify(req.body || {});
  const message = `v0:${timestamp}:${rawBody}`;
  const expected = `v0=${crypto.createHmac("sha256", secret).update(message).digest("hex")}`;

  if (!safeEqualHex(expected, signature)) {
    return { ok: false, error: "Zoom signature mismatch" };
  }

  return { ok: true };
};

const memoryQuota = new Map();

function pruneOldCounters(counters = {}) {
  const today = new Date().toISOString().slice(0, 10);
  return Object.fromEntries(Object.entries(counters).filter(([date]) => date === today));
}

async function enforceUserQuota({ uid, category, limit }) {
  const db = getFirestoreSafe();
  const today = new Date().toISOString().slice(0, 10);

  if (db) {
    const ref = db.collection("usageQuotas").doc(uid);
    const now = admin.firestore.Timestamp.now();

    return db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const data = snap.exists ? snap.data() || {} : {};
      const counters = pruneOldCounters(data.counters || {});
      const todayCounters = counters[today] || {};
      const current = Number(todayCounters[category] || 0);

      if (current >= limit) {
        incrementCounter("quota_blocked", category);
        log.warn("quota.limit.hit", { uid, category, limit, remaining: 0 });
        return { allowed: false, remaining: 0 };
      }

      const updatedCounters = {
        ...counters,
        [today]: { ...todayCounters, [category]: current + 1 },
      };

      tx.set(ref, { counters: updatedCounters, updatedAt: now }, { merge: true });

      return { allowed: true, remaining: Math.max(limit - (current + 1), 0), date: today };
    });
  }

  const key = `${uid}:${today}:${category}`;
  const currentEntry = memoryQuota.get(key) || 0;

  if (currentEntry >= limit) {
    incrementCounter("quota_blocked", category);
    log.warn("quota.limit.hit", { uid, category, limit, remaining: 0 });
    return { allowed: false, remaining: 0 };
  }

  memoryQuota.set(key, currentEntry + 1);
  return { allowed: true, remaining: Math.max(limit - (currentEntry + 1), 0), date: today };
}

// A transient writing scorer error must not spend the last daily allowance.
// Refund only reservations actually consumed by this request. Firestore's
// transaction keeps a concurrent successful request's quota untouched.
async function refundFailedMockWritingQuota({ uid, date, category = "grammar" }) {
  if (!uid || !/^\\d{4}-\\d{2}-\\d{2}$/.test(String(date || ""))) return;
  const db = getFirestoreSafe();
  if (db) {
    const ref = db.collection("usageQuotas").doc(uid);
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) return;
      const data = snap.data() || {};
      const counters = data.counters || {};
      const day = counters[date] || {};
      const count = Number(day[category] || 0);
      if (count <= 0) return;
      tx.set(ref, {
        counters: {
          ...counters,
          [date]: { ...day, [category]: count - 1 },
        },
        updatedAt: admin.firestore.Timestamp.now(),
      }, { merge: true });
    });
    return;
  }

  const key = `${uid}:${date}:${category}`;
  const count = Number(memoryQuota.get(key) || 0);
  if (count > 0) memoryQuota.set(key, count - 1);
}

async function auditAIRequest({ route, uid, email, metadata = {}, success = true }) {
  const db = getFirestoreSafe();
  if (!db) return;

  try {
    await db.collection("aiAuditLogs").add({
      route,
      uid: uid || null,
      email: email ? String(email).toLowerCase() : null,
      success,
      metadata,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
  } catch (err) {
    console.warn(`Failed to write audit for ${route}`, err?.message || err);
  }
}

async function requireAuthenticatedUser(req, res, { allowGuest = true } = {}) {
  const authedUser = await getAuthedUser(req);
  if (req.accountDeletionBlocked) {
    res.status(403).json({ error: "Cancel your account deletion request to restore learning access." });
    return null;
  }
  if (!authedUser?.uid) {
    if (!allowGuest) {
      res.status(401).json({ error: "Authentication required" });
      return null;
    }
    return { uid: "guest", email: null, isGuest: true };
  }

  return authedUser;
}

const C2_MEDIA_ACTIVE_STATUSES = new Set([
  "active",
  "paid",
  "partial",
  "pending",
  "enrolled",
  "registered",
  "ongoing",
  "current",
  "trial_active",
]);
const C2_MEDIA_BLOCKED_PAYMENT_STATUSES = new Set([
  "failed",
  "overdue",
  "rejected",
  "cancelled",
  "canceled",
]);

const getC2MediaAccessBlockReason = ({ authedUser, student }) => {
  if (hasCourseMediaStaffAccess({ authedUser, student })) return "";

  if (!student) return "student_profile_missing";

  if (!hasCourseMediaLevelAccess({ student, requiredLevel: "C2" })) {
    return "c2_not_assigned";
  }

  const status = String(student.status || "").trim().toLowerCase();
  if (status && !C2_MEDIA_ACTIVE_STATUSES.has(status)) return "student_inactive";

  const paymentStatus = String(student.paymentStatus || "").trim().toLowerCase();
  if (C2_MEDIA_BLOCKED_PAYMENT_STATUSES.has(paymentStatus)) return "payment_blocked";

  const contractEnd = parseContractEnd(student.contractEnd);
  if (contractEnd && contractEnd.getTime() <= Date.now()) return "contract_ended";

  return "";
};

const getA1MediaAccessBlockReason = ({ authedUser, student }) => {
  if (hasCourseMediaStaffAccess({ authedUser, student })) return "";

  if (!student) return "student_profile_missing";

  if (!hasCourseMediaLevelAccess({ student, requiredLevel: "A1" })) {
    return "a1_not_assigned";
  }

  const status = String(student.status || "").trim().toLowerCase();
  if (status && !C2_MEDIA_ACTIVE_STATUSES.has(status)) return "student_inactive";

  const paymentStatus = String(student.paymentStatus || "").trim().toLowerCase();
  if (C2_MEDIA_BLOCKED_PAYMENT_STATUSES.has(paymentStatus)) return "payment_blocked";

  const contractEnd = parseContractEnd(student.contractEnd);
  if (contractEnd && contractEnd.getTime() <= Date.now()) return "contract_ended";

  return "";
};

const getA2MediaAccessBlockReason = ({ authedUser, student }) => {
  if (hasCourseMediaStaffAccess({ authedUser, student })) return "";

  if (!student) return "student_profile_missing";

  if (!hasCourseMediaLevelAccess({ student, requiredLevel: "A2" })) {
    return "a2_not_assigned";
  }

  const status = String(student.status || "").trim().toLowerCase();
  if (status && !C2_MEDIA_ACTIVE_STATUSES.has(status)) return "student_inactive";

  const paymentStatus = String(student.paymentStatus || "").trim().toLowerCase();
  if (C2_MEDIA_BLOCKED_PAYMENT_STATUSES.has(paymentStatus)) return "payment_blocked";

  const contractEnd = parseContractEnd(student.contractEnd);
  if (contractEnd && contractEnd.getTime() <= Date.now()) return "contract_ended";

  return "";
};

const getB1MediaAccessBlockReason = ({ authedUser, student }) => {
  if (hasCourseMediaStaffAccess({ authedUser, student })) return "";

  if (!student) return "student_profile_missing";

  if (!hasCourseMediaLevelAccess({ student, requiredLevel: "B1" })) {
    return "b1_not_assigned";
  }

  const status = String(student.status || "").trim().toLowerCase();
  if (status && !C2_MEDIA_ACTIVE_STATUSES.has(status)) return "student_inactive";

  const paymentStatus = String(student.paymentStatus || "").trim().toLowerCase();
  if (C2_MEDIA_BLOCKED_PAYMENT_STATUSES.has(paymentStatus)) return "payment_blocked";

  const contractEnd = parseContractEnd(student.contractEnd);
  if (contractEnd && contractEnd.getTime() <= Date.now()) return "contract_ended";

  return "";
};

const getC1MediaAccessBlockReason = ({ authedUser, student }) => {
  if (hasCourseMediaStaffAccess({ authedUser, student })) return "";

  if (!student) return "student_profile_missing";

  if (!hasCourseMediaLevelAccess({ student, requiredLevel: "C1" })) {
    return "c1_not_assigned";
  }

  const status = String(student.status || "").trim().toLowerCase();
  if (status && !C2_MEDIA_ACTIVE_STATUSES.has(status)) return "student_inactive";

  const paymentStatus = String(student.paymentStatus || "").trim().toLowerCase();
  if (C2_MEDIA_BLOCKED_PAYMENT_STATUSES.has(paymentStatus)) return "payment_blocked";

  const contractEnd = parseContractEnd(student.contractEnd);
  if (contractEnd && contractEnd.getTime() <= Date.now()) return "contract_ended";

  return "";
};

const getB2MediaAccessBlockReason = ({ authedUser, student }) => {
  if (hasCourseMediaStaffAccess({ authedUser, student })) return "";

  if (!student) return "student_profile_missing";

  if (!hasCourseMediaLevelAccess({ student, requiredLevel: "B2" })) {
    return "b2_not_assigned";
  }

  const status = String(student.status || "").trim().toLowerCase();
  if (status && !C2_MEDIA_ACTIVE_STATUSES.has(status)) return "student_inactive";

  const paymentStatus = String(student.paymentStatus || "").trim().toLowerCase();
  if (C2_MEDIA_BLOCKED_PAYMENT_STATUSES.has(paymentStatus)) return "payment_blocked";

  const contractEnd = parseContractEnd(student.contractEnd);
  if (contractEnd && contractEnd.getTime() <= Date.now()) return "contract_ended";

  return "";
};

function loadScoresModule() {
  if (getScoresForStudent) return getScoresForStudent;

  try {
    const mod = require("./scoresSheet.js");
    if (typeof mod.getScoresForStudent !== "function") {
      throw new Error("scoresSheet.getScoresForStudent is not a function");
    }

    getScoresForStudent = mod.getScoresForStudent;
    return getScoresForStudent;
  } catch (err) {
    console.error("Failed to load scoresSheet module", err);
    throw err;
  }
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

const audioUpload = (req, res, next) => {
  upload.single("audio")(req, res, (err) => {
    if (!err) return next();

    console.error("Multer upload error:", err);

    if (err instanceof multer.MulterError) {
      return res.status(400).json({
        error: err.message,
        code: err.code,
      });
    }

    return res.status(400).json({ error: err?.message || "Upload failed" });
  });
};


const formatDateForLoginDiagnostic = (value) => {
  const date = parseContractEnd(value);
  if (!date) return "the recorded end date";
  return new Intl.DateTimeFormat("en", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(date);
};

const normalizeLoginIdentifier = (value) => String(value || "").trim();

const findStudentForLoginIdentifier = async (db, identifier) => {
  const cleaned = normalizeLoginIdentifier(identifier);
  if (!cleaned) return null;

  const studentsRef = db.collection("students");
  const isEmail = cleaned.includes("@");

  if (isEmail) {
    const lowerEmail = cleaned.toLowerCase();
    const candidates = Array.from(new Set([lowerEmail, cleaned]));
    for (const email of candidates) {
      const snapshot = await studentsRef.where("email", "==", email).limit(1).get();
      if (!snapshot.empty) return snapshot.docs[0];
    }
    return null;
  }

  const directDoc = await studentsRef.doc(cleaned).get();
  if (directDoc.exists) return directDoc;

  const candidates = Array.from(new Set([cleaned, cleaned.toUpperCase(), cleaned.toLowerCase()]));
  for (const code of candidates) {
    const studentCodeSnapshot = await studentsRef.where("studentCode", "==", code).limit(1).get();
    if (!studentCodeSnapshot.empty) return studentCodeSnapshot.docs[0];

    const legacyCodeSnapshot = await studentsRef.where("studentcode", "==", code).limit(1).get();
    if (!legacyCodeSnapshot.empty) return legacyCodeSnapshot.docs[0];
  }

  return null;
};

const buildLoginDiagnosticProfile = (docSnap) => {
  if (!docSnap?.exists) return null;
  const data = docSnap.data() || {};
  return {
    id: docSnap.id,
    uid: data.uid || "",
    email: data.email || "",
    role: data.role || "student",
    status: data.status || "",
    studentCode: data.studentCode || data.studentcode || docSnap.id,
    studentcode: data.studentcode || data.studentCode || docSnap.id,
    level: data.level || "",
    contractEnd: data.contractEnd || "",
    paymentStatus: data.paymentStatus || "",
  };
};

const ACTIVE_STUDENT_STATUSES = ["active", "paid", "partial", "pending", "enrolled", "registered", "ongoing", "current", "trial_active", "trial_expired"];
const BLOCKED_PAYMENT_STATUSES = ["failed", "overdue", "rejected", "cancelled", "canceled"];

const buildLoginDiagnostic = (profile) => {
  if (!profile) return { exists: false, reason: "not_found" };

  const status = String(profile.status || "").trim().toLowerCase();
  if (status && !ACTIVE_STUDENT_STATUSES.includes(status)) {
    return {
      exists: true,
      reason: "inactive_status",
      status: profile.status,
      profile,
    };
  }

  const contractEnd = parseContractEnd(profile.contractEnd);
  if (contractEnd && contractEnd.getTime() <= Date.now()) {
    return {
      exists: true,
      reason: "contract_ended",
      contractEnd: contractEnd.toISOString(),
      contractEndLabel: formatDateForLoginDiagnostic(profile.contractEnd),
      profile,
    };
  }

  const paymentStatus = String(profile.paymentStatus || "").trim().toLowerCase();
  if (BLOCKED_PAYMENT_STATUSES.includes(paymentStatus)) {
    return {
      exists: true,
      reason: "payment_status",
      paymentStatus: profile.paymentStatus,
      profile,
    };
  }

  return { exists: true, reason: "active", profile };
};

const app = express();

app.use(cors({ origin: true }));
app.use(logRequest);
app.use(
  express.json({
    limit: "1mb",
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  })
);

const { trialRestriction, allowsTrialRequest } = require("./trialPractice");
const { verifiedC1CourseAudioPreview } = require("./chatgptOwnerCourseTesting");
const { activeSelfStudyExtension } = require("./selfStudyExtensionPolicy");
const { isExamPracticePath, practiceMediaBlock, enrollmentDecision, enrollmentRows, ownsEnrollmentProfile, practiceBlocked, blockedEnrollmentLevels, enrolledCourseMediaAccess } = require("./levelEnrollmentAccess");
const limitedPracticePath = /^\/(?:[abc][12]-mock|course-media|writing|speaking|exam-room)(?:[-/]|$)/i;
async function enforceTrialPractice(req, res, next) {
  if (!req.headers.authorization || (!limitedPracticePath.test(req.path) && req.path !== "/mock/practice/review")) return next();
  try {
    const identity = await getAuthedUser(req);
    if (!identity) return res.status(401).json({ error: "Sign in again." });
    req.verifiedPracticeUser = identity;
    const db = getFirestoreSafe();
    const match = await findAuthedStudentProfile(db, identity);
    const profile = match?.data || {};
    if (ownsEnrollmentProfile(match, identity) && !profile.isTutor && !["admin","tutor","staff"].includes(String(profile.role||"").toLowerCase()) && profile.accountType !== "exam_only") {
      const rows = await enrollmentRows(match.snap.ref);
      if(rows.some(row=>row.lowerStudyPasses)) {
        req.lowerPracticeLevels=enrollmentDecision(rows,"german").passes.map(pass=>pass.level);
      }
      if (/^\/course-media\/c[12]\/audio-url$/.test(req.path)) {
        req.courseMediaEnrollment = { profileId: match.snap.id, rows };
      }
      if (req.path === "/speaking/analyze" || req.path === "/speaking/interaction-score") { req.levelEnrollmentPractice = { profile, rows }; }
      else if (practiceBlocked(req, profile, rows)) {
        let standalone = [];
        if ((profile.courseEnrollmentPreserved===true || rows.some(row=>row.program==="german"&&(activeSelfStudyExtension(row)||row.lowerStudyPasses))) &&
            isExamPracticePath(req.path)) {
          const active = await require("./mockCommerce").activeSubscriptionsFor(db,identity.uid);
          standalone = active.filter(grant=>grant.scope!=="trial"&&grant.expiresAtMs>Date.now()&&
            (grant.level===profile.level||profile.courseEnrollmentPreserved===true)).map(grant=>grant.level);
        }
        if(!standalone.length||practiceBlocked(req,profile,rows,Date.now(),standalone)) {
          return res.status(403).json({error:"Check My courses for your access and payment options for this level."});
        }
        req.standaloneExamLevels=standalone;
      }
    }
    const courseMedia = /^\/course-media\/(?:studio|[abc][12]\/audio-url)/i.test(req.path);
    const trial = await trialRestriction(db, identity, profile, courseMedia);
    if (!trial) return next();
    if (req.path === "/speaking/analyze") {
      req.practiceTrial = trial;
      return next(); // Validate multipart fields after parsing the recording.
    }
    if (await allowsTrialRequest(req, trial, db, identity.uid)) return next();
    return res.status(403).json({ error: "This practice is outside your trial." });
  } catch (error) {
    return res.status(503).json({ error: "Could not verify trial access." });
  }
}
app.use(enforceTrialPractice);
app.use(requireMockTaskVersion);
require("./learnerAiConsent").register(app, requireAuthenticatedUser, getFirestoreSafe,
  () => admin.firestore.FieldValue.serverTimestamp());

// Server-only, identity-bound academic document export; no student identity is accepted from request payloads.
require("./studentDocuments").registerStudentDocumentRoutes(app, {
  requireAuthenticatedUser,
  getFirestoreSafe,
  findAuthedStudentProfile,
  enforceUserQuota,
});


require("./linkedinAuth").registerLinkedInRoutes(app, { admin, requireAuthenticatedUser, getFirestoreSafe });

// Same check is available through the Firebase Cloud Functions API as well as
// the Vercel payment-aware app; neither endpoint exposes matched student data.
registerSignupDuplicateReviewRoutes(app, { admin });

app.get("/", (_req, res) => res.send("OK"));
app.get("/health", (_req, res) =>
  res.json({ ok: true, timestamp: new Date().toISOString(), uptimeSeconds: process.uptime() })
);

app.get("/metrics", (_req, res) => {
  const snapshot = getMetricsSnapshot();
  res.json({
    ok: true,
    timestamp: new Date().toISOString(),
    uptimeSeconds: process.uptime(),
    metrics: snapshot,
    memory: process.memoryUsage(),
  });
});

// Published course-listening exercises have independent, server-graded practice scores.
// They never overwrite canonical tutor-marked workbook answers or expose answer keys.
const studioMediaAccess = (level, authedUser, student) => {
  if (hasCourseMediaStaffAccess({ authedUser, student })) return "";
  const guards = {
    A1: getA1MediaAccessBlockReason,
    A2: getA2MediaAccessBlockReason,
    B1: getB1MediaAccessBlockReason,
    B2: getB2MediaAccessBlockReason,
  };
  return guards[level]?.({ authedUser, student }) ?? "invalid_level";
};

app.get("/course-media/studio/assignments", async (req, res) => {
  const authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
  if (!authedUser) return;
  if (!isPublisherOwner(authedUser.uid)) return res.status(403).json({ error: "Owner access required." });
  res.set("Cache-Control", "private, no-store");
  return res.json({ ok: true, lessons: getPublishableLessons() });
});

// Verify owner authentication before parsing a multipart file; unauthorised uploads
// must never occupy memory or create objects in Cloudflare.
const requireHoerenPublisher = async (req, res, next) => {
  try {
    const authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;
    if (!isPublisherOwner(authedUser.uid)) return res.status(403).json({ error: "Owner access required." });
    req.hoerenPublisherUid = authedUser.uid;
    return next();
  } catch (error) {
    console.warn("Hören publisher authentication failed", error?.message);
    return res.status(401).json({ error: "Owner authentication required." });
  }
};
const studioMp3Upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 6 * 1024 * 1024, files: 1 },
}).single("audio");
app.post("/course-media/studio/publish", requireHoerenPublisher, (req, res, next) => {
  studioMp3Upload(req, res, error => {
    if (error) return res.status(400).json({ error: "Choose an MP3 under 6 MB." });
    return next();
  });
}, async (req, res) => {
  try {
    let metadata;
    try { metadata = JSON.parse(String(req.body?.metadata || "{}")); }
    catch { return res.status(400).json({ error: "Invalid publication metadata." }); }
    if (!req.file || req.file.size > 6 * 1024 * 1024) {
      return res.status(400).json({ error: "Choose an MP3 smaller than 6 MB." });
    }
    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Course publication is unavailable." });
    const record = await publishHoerenLesson({
      db, metadata, audio: req.file.buffer, uid: req.hoerenPublisherUid,
    });
    res.set("Cache-Control", "no-store");
    return res.status(201).json({ ok: true, ...record });
  } catch (error) {
    const bad = /valid|choose|review|question|quote|match|owner|MP3|script|approve|title|day|level|answer/i.test(error.message);
    console.error("Course Hören studio publication failed", error.message);
    return res.status(bad ? 400 : 502).json({ error: bad ? error.message : "Could not publish this lesson. No changes were made to the active lesson." });
  }
});

app.get("/course-media/studio/lesson", async (req, res) => {
  try {
    const authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;
    let key;
    try { key = normaliseAssignmentId(req.query?.assignmentKey); }
    catch { return res.status(400).json({ error: "Invalid assignment." }); }
    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Course service unavailable." });
    const snap = await db.collection("publishedHoerenLessons").doc(key).get();
    if (!snap.exists || snap.data()?.status !== "published") return res.status(404).json({ error: "No published Hören practice for this lesson." });
    const lesson = snap.data();
    const matched = await findAuthedStudentProfile(db, authedUser);
    let accessError = studioMediaAccess(lesson.level, authedUser, matched?.data || null);
    if (accessError === "contract_ended" && ownsEnrollmentProfile(matched,authedUser)) {
      const rows=await enrollmentRows(matched.snap.ref);
      const row=rows.find(r=>r.program==="german"&&r.level===lesson.level);
      if(activeSelfStudyExtension(row)||enrollmentDecision(rows,"german").passes.some(p=>p.level===lesson.level)) accessError="";
    }
    if (accessError) return res.status(403).json({ error: "Course audio access is not available.", code: accessError });
    res.set("Cache-Control", "private, no-store");
    return res.json({ ok: true, lesson: toStudentLesson(lesson, signedStudioUrl({ method: "GET", key: lesson.objectKey })) });
  } catch (error) {
    console.error("Course Hören practice lookup failed", error.message);
    return res.status(502).json({ error: "Could not load Hören practice." });
  }
});

app.post("/course-media/studio/score", async (req, res) => {
  try {
    const authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;
    let key;
    try { key = normaliseAssignmentId(req.body?.assignmentKey); }
    catch { return res.status(400).json({ error: "Invalid assignment." }); }
    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Course service unavailable." });
    const snap = await db.collection("publishedHoerenLessons").doc(key).get();
    if (!snap.exists || snap.data()?.status !== "published") return res.status(404).json({ error: "Lesson unavailable." });
    const lesson = snap.data();
    const matched = await findAuthedStudentProfile(db, authedUser);
    let accessError = studioMediaAccess(lesson.level, authedUser, matched?.data || null);
    if (accessError === "contract_ended" && ownsEnrollmentProfile(matched,authedUser)) {
      const rows=await enrollmentRows(matched.snap.ref);
      const row=rows.find(r=>r.program==="german"&&r.level===lesson.level);
      if(activeSelfStudyExtension(row)||enrollmentDecision(rows,"german").passes.some(p=>p.level===lesson.level)) accessError="";
    }
    if (accessError) return res.status(403).json({ error: "Course audio access is not available." });
    if (String(req.body?.revision || "") !== lesson.revision) return res.status(409).json({ error: "This listening practice has been updated. Refresh the page." });
    let result;
    try { result = scoreHoerenLesson(lesson, req.body?.answers); }
    catch (error) { return res.status(400).json({ error: error.message }); }
    await db.collection("hoerenPracticeResults").doc(`${authedUser.uid}_${key}`).set({
      uid: authedUser.uid, assignmentKey: key, revision: lesson.revision,
      ...result, scoredAt: new Date().toISOString(), source: "hoeren_studio_practice",
    });
    res.set("Cache-Control", "private, no-store");
    return res.json({ ok: true, ...result,
      correctAnswers: lesson.questions.map(q => lesson.kind === "richtig-falsch" ? q.answer : q.correctIndex),
      evidence: lesson.questions.map(q => q.evidence),
    });
  } catch (error) {
    console.error("Course Hören practice scoring failed", error.message);
    return res.status(502).json({ error: "Could not score this listening practice." });
  }
});

app.get("/course-media/a1/audio-url", async (req, res) => {
  try {
    const authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const day = String(req.query?.day || "").trim();
    const key = String(req.query?.key || "").trim();
    const validated = validateA1AudioKey({ day, key });
    if (!validated) {
      return res.status(400).json({ error: "Invalid A1 audio request" });
    }

    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Student access service is unavailable" });

    const profileMatch = await findAuthedStudentProfile(db, authedUser);
    const student = profileMatch?.data || null;
    const accessBlockReason = practiceMediaBlock(req, authedUser, "A1", getA1MediaAccessBlockReason({ authedUser, student }));
    if (accessBlockReason) {
      log.warn("course_media.a1.access_denied", {
        reason: accessBlockReason,
        day: validated.day,
        hasStudentProfile: Boolean(student),
      });
      return res.status(403).json({
        error: "A1 audio access is not available for this account.",
        code: accessBlockReason,
      });
    }

    const signed = await createA1AudioSignedUrl(validated);
    res.set("Cache-Control", "private, no-store");
    return res.json({
      url: signed.url,
      expiresAt: signed.expiresAt,
    });
  } catch (error) {
    if (error?.code === "R2_AUDIO_NOT_CONFIGURED") {
      console.error("A1 R2 audio is not configured", error?.missing || error?.message);
      return res.status(503).json({ error: "A1 audio storage is not configured yet." });
    }
    if (error?.code === "INVALID_COURSE_AUDIO_KEY") {
      return res.status(400).json({ error: "Invalid A1 audio request" });
    }
    console.error("Failed to create A1 audio playback URL", error);
    return res.status(500).json({ error: "Could not prepare this A1 audio right now." });
  }
});

app.get("/course-media/a1/exam-hoeren-audio-url", async (req, res) => {
  try {
    const authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const sampleId = String(req.query?.sampleId || "").trim();
    const part = String(req.query?.part || "").trim();
    const key = String(req.query?.key || "").trim();
    const validated = validateA1ExamHorenAudioKey({ sampleId, part, key });
    if (!validated) {
      return res.status(400).json({ error: "Invalid A1 Hören practice audio request" });
    }

    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Student access service is unavailable" });

    const profileMatch = await findAuthedStudentProfile(db, authedUser);
    const student = profileMatch?.data || null;
    const accessBlockReason = practiceMediaBlock(req, authedUser, "A1", getA1MediaAccessBlockReason({ authedUser, student }));
    if (accessBlockReason) {
      log.warn("course_media.a1_exam_hoeren.access_denied", {
        reason: accessBlockReason,
        sampleId: validated.sampleId,
        part: validated.part,
        hasStudentProfile: Boolean(student),
      });
      return res.status(403).json({
        error: "A1 Hören practice audio access is not available for this account.",
        code: accessBlockReason,
      });
    }

    const signed = await createA1ExamHorenAudioSignedUrl(validated);
    res.set("Cache-Control", "private, no-store");
    return res.json({
      url: signed.url,
      expiresAt: signed.expiresAt,
      sampleId: signed.sampleId,
      part: signed.part,
    });
  } catch (error) {
    if (error?.code === "R2_AUDIO_NOT_CONFIGURED") {
      console.error("A1 Exams Room Hören R2 audio is not configured", error?.missing || error?.message);
      return res.status(503).json({ error: "A1 Hören audio storage is not configured yet." });
    }
    if (error?.code === "INVALID_A1_EXAM_HOEREN_AUDIO_KEY") {
      return res.status(400).json({ error: "Invalid A1 Hören practice audio request" });
    }
    console.error("Failed to create A1 Hören practice audio playback URL", error);
    return res.status(500).json({ error: "Could not prepare this A1 Hören audio right now." });
  }
});

// Public marketing sample: only the three already published A1 Hören Mock 01
// recordings can be signed. All other mock audio stays behind account access.
const freeHoerenTrialRate = new Map();
app.get("/mock/free-hoeren/audio", async (req, res) => {
  res.set("Cache-Control", "no-store, private");
  res.set("Referrer-Policy", "no-referrer");
  const requested = resolveTrialAudioRequest(req.query?.part);
  if (!requested) return res.status(404).json({ error: "This free listening part is not published." });
  // Best-effort per-instance throttle. Public signed playback remains limited
  // to exactly the three explicitly released audio keys above.
  const ip = String(req.ip || req.socket?.remoteAddress || "unknown");
  const now = Date.now();
  const counter = freeHoerenTrialRate.get(ip);
  if (counter && counter.until > now && counter.count >= 60) {
    return res.status(429).json({ error: "Too many requests. Please try again later." });
  }
  if (freeHoerenTrialRate.size > 3000) {
    for (const [key, item] of freeHoerenTrialRate) {
      if (item.until <= now) freeHoerenTrialRate.delete(key);
    }
    if (freeHoerenTrialRate.size > 3000) freeHoerenTrialRate.clear();
  }
  freeHoerenTrialRate.set(ip, counter && counter.until > now
    ? { count: counter.count + 1, until: counter.until }
    : { count: 1, until: now + 3600000 });
  try {
    const signed = await createA1MockAudioSignedUrl(requested);
    return res.json({ url: signed.url, expiresAt: signed.expiresAt, level: "A1", sample: "sample-1", part: requested.part });
  } catch (error) {
    if (error?.code === "R2_AUDIO_NOT_CONFIGURED") {
      return res.status(503).json({ error: "Free listening audio is temporarily unavailable." });
    }
    console.error("Free Hören trial audio signing failed", error);
    return res.status(503).json({ error: "Could not load this listening recording. Please retry." });
  }
});

for (const level of ["A1", "A2"]) {
  const checkMedia = level === "A2" ? getA2MediaAccessBlockReason : getA1MediaAccessBlockReason;
  app.post(`/course-media/${level.toLowerCase()}/osd-listening`, async (req, res) => {
    res.set("Cache-Control", "private, no-store");
    try {
      const authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
      if (!authedUser) return;
      const db = getFirestoreSafe();
      if (!db) return res.status(503).end();
      const profile = await findAuthedStudentProfile(db, authedUser);
      const student = profile?.data || null;
      if (authedUser.examOnly || student?.accountType === "exam_only" || checkMedia({authedUser, student})) {
        const grants = await require("./mockCommerce").activeSubscriptionsFor(db, authedUser.uid);
        if (!require("./entitlementService").paidExamGrants(grants).some(g => g.level === level)) return res.status(403).end();
      }
      if (req.body?.action === "audio") {
        const audio = require("./r2CourseAudio");
        const sign = level === "A2" ? audio.signOsdA2Listening : audio.signOsdA1Listening;
        const track = sign(req.body.part);
        if (!track) return res.status(400).end();
        return res.json({url:track.url, expiresAt:track.expiresAt});
      }
      const result = req.body?.action === "score" && (level === "A2" ? require("./osdA2Listening") : require("./osdA1Listening")).score(req.body.answers);
      return result ? res.json(result) : res.status(400).end();
    } catch {
      return res.status(503).json({error:"Listening service unavailable."});
    }
  });
}

app.get("/course-media/a1/mock-audio-url", async (req, res) => {
  try {
    const authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const mockId = String(req.query?.mockId || "").trim();
    const part = String(req.query?.part || "").trim();
    const key = String(req.query?.key || "").trim();
    const validated = validateA1MockAudioKey({ mockId, part, key });
    if (!validated) {
      return res.status(400).json({ error: "Invalid A1 mock audio request" });
    }

    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Student access service is unavailable" });

    const profileMatch = await findAuthedStudentProfile(db, authedUser);
    const student = profileMatch?.data || null;
    const accessBlockReason = practiceMediaBlock(req, authedUser, "A1", getA1MediaAccessBlockReason({ authedUser, student }));
    if (accessBlockReason) {
      log.warn("course_media.a1_mock.access_denied", {
        reason: accessBlockReason,
        mockId: validated.mockId,
        part: validated.part,
        hasStudentProfile: Boolean(student),
      });
      return res.status(403).json({
        error: "A1 mock audio access is not available for this account.",
        code: accessBlockReason,
      });
    }

    // Validate the exact released manifest before issuing a time-limited R2 URL.
    // Existing legacy audio remains playable, but guessed future mock keys do not.
    if (!(await isReleasedMockHoerenAudio({ db, ...validated }))) {
      return res.status(404).json({ error: "Mock Hören recording is not published." });
    }

    const signed = await createA1MockAudioSignedUrl(validated);
    res.set("Cache-Control", "private, no-store");
    return res.json({
      url: signed.url,
      expiresAt: signed.expiresAt,
      mockId: signed.mockId,
      part: signed.part,
    });
  } catch (error) {
    if (error?.code === "R2_AUDIO_NOT_CONFIGURED") {
      console.error("A1 mock R2 audio is not configured", error?.missing || error?.message);
      return res.status(503).json({ error: "A1 mock audio storage is not configured yet." });
    }
    if (error?.code === "INVALID_A1_MOCK_AUDIO_KEY") {
      return res.status(400).json({ error: "Invalid A1 mock audio request" });
    }
    console.error("Failed to create A1 mock audio playback URL", error);
    return res.status(500).json({ error: "Could not prepare this A1 mock audio right now." });
  }
});

// Hören-only practice: reuse server-private answers without opening an AI-marked full mock.
app.post(["/a1-mock/hoeren-practice/score", "/a2-mock/hoeren-practice/score"], async (req, res) => {
  try {
    const authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;
    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Student access service is unavailable." });
    const profile = await findAuthedStudentProfile(db, authedUser);
    const isA1 = req.path.startsWith("/a1-mock/");
    const checkAccess = isA1 ? getA1MediaAccessBlockReason : getA2MediaAccessBlockReason;
    const blocked = practiceMediaBlock(req, authedUser, isA1?"A1":"A2", checkAccess({ authedUser, student: profile?.data || null }));
    if (blocked) return res.status(403).json({ error: "Hören access is not available for this account.", code: blocked });
    let result;
    try { result = (isA1 ? gradeA1HoerenOnly : gradeA2HoerenOnly)({ mockId: req.body?.mockId, answers: req.body?.answers }); }
    catch (error) { return res.status(400).json({ error: error.message || "Invalid Hören answers." }); }
    res.set("Cache-Control", "private, no-store");
    return res.json(result);
  } catch (error) {
    console.error("Hören practice scoring failed", error);
    return res.status(500).json({ error: "Hören practice could not be scored." });
  }
});

app.get("/course-media/a2/mock-audio-url", async (req, res) => {
  try {
    const authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const mockId = String(req.query?.mockId || "").trim();
    const part = String(req.query?.part || "").trim();
    const key = String(req.query?.key || "").trim();
    const validated = validateA2MockAudioKey({ mockId, part, key });
    if (!validated) {
      return res.status(400).json({ error: "Invalid A2 mock audio request" });
    }

    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Student access service is unavailable" });

    const profileMatch = await findAuthedStudentProfile(db, authedUser);
    const student = profileMatch?.data || null;
    const accessBlockReason = practiceMediaBlock(req, authedUser, "A2", getA2MediaAccessBlockReason({ authedUser, student }));
    if (accessBlockReason) {
      log.warn("course_media.a2_mock.access_denied", {
        reason: accessBlockReason,
        mockId: validated.mockId,
        part: validated.part,
        hasStudentProfile: Boolean(student),
      });
      return res.status(403).json({
        error: "A2 mock audio access is not available for this account.",
        code: accessBlockReason,
      });
    }

    // Reject unreleased recordings BEFORE signing any private URL. Only the
    // two teacher-approved Mock 3 files may enter the checksum verification
    // path; other future mocks still require a trusted published manifest.
    const isApprovedMock3Part = validated.mockId === "mock-03" &&
      ["teil-1", "teil-2", "teil-3", "teil-4"].includes(validated.part);
    const isApprovedMock4Part = validated.mockId === "mock-04" &&
      ["teil-1", "teil-2", "teil-3", "teil-4"].includes(validated.part);
    const isApprovedMock5Part = validated.mockId === "mock-05" &&
      ["teil-1", "teil-2", "teil-3", "teil-4"].includes(validated.part);
    const isApprovedMock6Part = validated.mockId === "mock-06" &&
      ["teil-1", "teil-2", "teil-3", "teil-4"].includes(validated.part);
    const isApprovedMock7Part = validated.mockId === "mock-07" &&
      ["teil-1", "teil-2", "teil-3", "teil-4"].includes(validated.part);
    const isApprovedMock8Part = validated.mockId === "mock-08" &&
      ["teil-1", "teil-2", "teil-3", "teil-4"].includes(validated.part);
    const released = await isReleasedMockHoerenAudio({ db, ...validated });
    if (!released && !isApprovedMock3Part && !isApprovedMock4Part && !isApprovedMock5Part && !isApprovedMock6Part && !isApprovedMock7Part && !isApprovedMock8Part) {
      return res.status(404).json({ error: "Mock Hören recording is not published." });
    }
    const signed = await createA2MockAudioSignedUrl(validated);
    if (isApprovedMock3Part && !(await verifyTeacherApprovedA2Mock3Audio({
      ...validated, signedUrl: signed.url,
    }))) {
      return res.status(404).json({ error: "This Mock Hören recording does not match the approved audio." });
    }
    if (isApprovedMock4Part && !(await verifyA2Mock04Audio({
      ...validated, signedUrl: signed.url,
    }))) {
      return res.status(404).json({ error: "A2 Mock 04 Hören is unavailable until the approved MP3 is uploaded." });
    }
    if (isApprovedMock5Part && !(await verifyA2Mock05Audio({
      ...validated, signedUrl: signed.url,
    }))) {
      return res.status(404).json({ error: "A2 Mock 05 Hören recording is unavailable until it matches the approved MP3." });
    }
    if (isApprovedMock6Part && !(await verifyA2Mock06Audio({
      ...validated, signedUrl: signed.url,
    }))) {
      return res.status(404).json({ error: "A2 Mock 06 Hören is unavailable until the exact four approved MP3s are uploaded." });
    }
    if (isApprovedMock8Part && !(await verifyA2Mock08Audio({ ...validated, signedUrl: signed.url }))) {
      return res.status(404).json({ error: "A2 Mock 08 Hören is unavailable until the approved MP3 is uploaded." });
    }
    if (isApprovedMock7Part && !(await verifyA2Mock07Audio({
      ...validated, signedUrl: signed.url,
    }))) {
      return res.status(404).json({ error: "A2 Mock 07 Hören is unavailable until the teacher-approved recording is uploaded." });
    }
    res.set("Cache-Control", "private, no-store");
    return res.json({
      url: signed.url,
      expiresAt: signed.expiresAt,
      mockId: signed.mockId,
      part: signed.part,
    });
  } catch (error) {
    if (error?.code === "R2_AUDIO_NOT_CONFIGURED") {
      console.error("A2 mock R2 audio is not configured", error?.missing || error?.message);
      return res.status(503).json({ error: "A2 mock audio storage is not configured yet." });
    }
    if (error?.code === "INVALID_A2_MOCK_AUDIO_KEY") {
      return res.status(400).json({ error: "Invalid A2 mock audio request" });
    }
    console.error("Failed to create A2 mock audio playback URL", error);
    return res.status(500).json({ error: "Could not prepare this A2 mock audio right now." });
  }
});

app.get("/course-media/a2/audio-url", async (req, res) => {
  try {
    const authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const day = Number(req.query?.day);
    const key = String(req.query?.key || "").trim();
    const validated = validateA2AudioKey({ day, key });
    if (!validated) {
      return res.status(400).json({ error: "Invalid A2 audio request" });
    }

    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Student access service is unavailable" });

    const profileMatch = await findAuthedStudentProfile(db, authedUser);
    const student = profileMatch?.data || null;
    const accessBlockReason = practiceMediaBlock(req, authedUser, "A2", getA2MediaAccessBlockReason({ authedUser, student }));
    if (accessBlockReason) {
      log.warn("course_media.a2.access_denied", {
        reason: accessBlockReason,
        day: validated.day,
        hasStudentProfile: Boolean(student),
      });
      return res.status(403).json({
        error: "A2 audio access is not available for this account.",
        code: accessBlockReason,
      });
    }

    const signed = await createA2AudioSignedUrl(validated);
    res.set("Cache-Control", "private, no-store");
    return res.json({
      url: signed.url,
      expiresAt: signed.expiresAt,
    });
  } catch (error) {
    if (error?.code === "R2_AUDIO_NOT_CONFIGURED") {
      console.error("A2 R2 audio is not configured", error?.missing || error?.message);
      return res.status(503).json({ error: "A2 audio storage is not configured yet." });
    }
    if (error?.code === "INVALID_COURSE_AUDIO_KEY") {
      return res.status(400).json({ error: "Invalid A2 audio request" });
    }
    console.error("Failed to create A2 audio playback URL", error);
    return res.status(500).json({ error: "Could not prepare this A2 audio right now." });
  }
});

app.get("/course-media/b1/audio-url", async (req, res) => {
  try {
    const authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const day = Number(req.query?.day);
    const key = String(req.query?.key || "").trim();
    const validated = validateB1AudioKey({ day, key });
    if (!validated) {
      return res.status(400).json({ error: "Invalid B1 audio request" });
    }

    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Student access service is unavailable" });

    const profileMatch = await findAuthedStudentProfile(db, authedUser);
    const student = profileMatch?.data || null;
    const accessBlockReason = practiceMediaBlock(req, authedUser, "B1", getB1MediaAccessBlockReason({ authedUser, student }));
    if (accessBlockReason) {
      log.warn("course_media.b1.access_denied", {
        reason: accessBlockReason,
        day: validated.day,
        hasStudentProfile: Boolean(student),
      });
      return res.status(403).json({
        error: "B1 audio access is not available for this account.",
        code: accessBlockReason,
      });
    }

    const signed = await createB1AudioSignedUrl(validated);
    res.set("Cache-Control", "private, no-store");
    return res.json({
      url: signed.url,
      expiresAt: signed.expiresAt,
    });
  } catch (error) {
    if (error?.code === "R2_AUDIO_NOT_CONFIGURED") {
      console.error("B1 R2 audio is not configured", error?.missing || error?.message);
      return res.status(503).json({ error: "B1 audio storage is not configured yet." });
    }
    if (error?.code === "INVALID_COURSE_AUDIO_KEY") {
      return res.status(400).json({ error: "Invalid B1 audio request" });
    }
    console.error("Failed to create B1 audio playback URL", error);
    return res.status(500).json({ error: "Could not prepare this B1 audio right now." });
  }
});

app.get("/course-media/b1/mock-audio-url", async (req, res) => {
  try {
    const authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const mockId = String(req.query?.mockId || "").trim();
    const part = String(req.query?.part || "").trim();
    const key = String(req.query?.key || "").trim();
    const validated = validateB1MockAudioKey({ mockId, part, key });
    if (!validated) {
      return res.status(400).json({ error: "Invalid B1 mock audio request" });
    }

    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Student access service is unavailable" });

    const profileMatch = await findAuthedStudentProfile(db, authedUser);
    const student = profileMatch?.data || null;
    const accessBlockReason = practiceMediaBlock(req, authedUser, "B1", getB1MediaAccessBlockReason({ authedUser, student }));
    if (accessBlockReason) {
      log.warn("course_media.b1_mock.access_denied", {
        reason: accessBlockReason,
        mockId: validated.mockId,
        part: validated.part,
        hasStudentProfile: Boolean(student),
      });
      return res.status(403).json({
        error: "B1 mock audio access is not available for this account.",
        code: accessBlockReason,
      });
    }

    // B1 Mock 2 Hören-only practice uses four exact teacher-approved keys,
    // verified against R2 before returning the student a signed URL.
    const isApprovedMock2Part = validated.mockId === "mock-02" &&
      B1_MOCK2_AUDIO[validated.part] === validated.key;
    const isApprovedMock3Part = validated.mockId === "mock-03" &&
      B1_MOCK3_AUDIO[validated.part] === validated.key;
    const isApprovedMock4Part = validated.mockId === "mock-04" &&
      B1_MOCK4_AUDIO[validated.part] === validated.key;
    const released = await isReleasedMockHoerenAudio({ db, ...validated });
    if (!released && !isApprovedMock2Part && !isApprovedMock3Part && !isApprovedMock4Part) {
      return res.status(404).json({ error: "Mock Hören recording is not published." });
    }

    const signed = await createB1MockAudioSignedUrl(validated);
    if (isApprovedMock2Part && !released && !(await verifyB1Mock2Audio({
      ...validated, signedUrl: signed.url,
    }))) {
      return res.status(404).json({ error: "This B1 Mock 2 recording is not available yet." });
    }
    if (isApprovedMock3Part && !released && !(await verifyB1Mock3Audio({
      ...validated, signedUrl: signed.url,
    }))) {
      return res.status(404).json({ error: "This B1 Mock 3 recording has not been verified in R2 yet." });
    }
    if (isApprovedMock4Part && !(await verifyB1Mock4Audio({
      ...validated, signedUrl: signed.url,
    }))) {
      return res.status(404).json({ error: "B1 Mock 4 audio has not been uploaded or does not match the teacher package." });
    }
    res.set("Cache-Control", "private, no-store");
    return res.json({
      url: signed.url,
      expiresAt: signed.expiresAt,
      mockId: signed.mockId,
      part: signed.part,
    });
  } catch (error) {
    if (error?.code === "R2_AUDIO_NOT_CONFIGURED") {
      console.error("B1 mock R2 audio is not configured", error?.missing || error?.message);
      return res.status(503).json({ error: "B1 mock audio storage is not configured yet." });
    }
    if (error?.code === "INVALID_B1_MOCK_AUDIO_KEY") {
      return res.status(400).json({ error: "Invalid B1 mock audio request" });
    }
    console.error("Failed to create B1 mock audio playback URL", error);
    return res.status(500).json({ error: "Could not prepare this B1 mock audio right now." });
  }
});


/**
 * Private B1 Mock 2 listening practice. The ten Teil 1 items and twenty
 * teacher-supplied items are scored against server-owned answer keys.
 * Deliberately does not certify or finalize a four-skill B1 mock.
 */
async function requireB1Mock2PracticeAccess(req, res) {
  const authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
  if (!authedUser) return null;
  const db = getFirestoreSafe();
  if (!db) {
    res.status(503).json({ error: "Student access service is unavailable." });
    return null;
  }
  const student = (await findAuthedStudentProfile(db, authedUser))?.data || null;
  const block = practiceMediaBlock(req, authedUser, "B1", getB1MediaAccessBlockReason({ authedUser, student }));
  if (block) {
    res.status(403).json({ error: "B1 mock practice is unavailable for this account.", code: block });
    return null;
  }
  return { db, authedUser };
}

app.get("/b1-mock-02/hoeren/questions", async (req, res) => {
  try {
    const access = await requireB1Mock2PracticeAccess(req, res);
    if (!access) return;
    res.set("Cache-Control", "private, no-store");
    return res.json(publicB1Mock2Hoeren());
  } catch (error) {
    console.error("B1 Mock 2 Hören questions error", error);
    return res.status(500).json({ error: "Could not load listening questions." });
  }
});

app.post("/b1-mock-02/hoeren/score", async (req, res) => {
  try {
    const access = await requireB1Mock2PracticeAccess(req, res);
    if (!access) return;
    let result;
    try { result = markB1Mock2Hoeren(req.body?.answers); }
    catch { return res.status(400).json({ error: "Complete all 30 listening questions before submitting." }); }

    const answers = Object.fromEntries(
      Object.entries(req.body.answers).sort(([a],[b])=>Number(a)-Number(b))
    );
    const attemptId = crypto.createHash("sha256")
      .update(access.authedUser.uid + ":" + JSON.stringify(answers)).digest("hex").slice(0,40);
    const ref = access.db.collection("b1Mock2HoerenResults").doc(access.authedUser.uid)
      .collection("attempts").doc(attemptId);
    await ref.set({
      uid:access.authedUser.uid,
      email:access.authedUser.email ? String(access.authedUser.email).toLowerCase() : null,
      level:"B1",mockId:"b1-mock-02",section:"hoeren",practiceOnly:true,
      answers,correct:result.correct,total:result.total,percentage:result.percentage,
      perPart:result.perPart,status:"completed",verifiedBy:"server-answer-key",
      submittedAt:admin.firestore.FieldValue.serverTimestamp()
    },{merge:true});
    res.set("Cache-Control", "private, no-store");
    return res.json({...result,attemptId,practiceOnly:true,saved:true});
  } catch (error) {
    console.error("B1 Mock 2 Hören score error", error);
    return res.status(503).json({ error: "Could not save the score. Your answers remain on this device; please retry." });
  }
});

/**
 * B1 Mock 3 Hören: all 30 questions now follow the four uploaded MP3 transcripts.
 * Hören can be marked as an independent complete module (10/5/7/8).
 * Never claim an unverified combined four-module score.
 */
app.get("/b1-mock-03/hoeren/questions", async (req, res) => {
  try {
    const access = await requireB1Mock2PracticeAccess(req, res);
    if (!access) return;
    res.set("Cache-Control", "private, no-store");
    return res.json(publicB1Mock3Hoeren());
  } catch (error) {
    console.error("B1 Mock 3 Hören questions error", error);
    return res.status(500).json({ error: "Could not load B1 Mock 3 listening questions." });
  }
});

app.post("/b1-mock-03/hoeren/score", async (req, res) => {
  try {
    const access = await requireB1Mock2PracticeAccess(req, res);
    if (!access) return;
    let result;
    try {result = markB1Mock3Hoeren(req.body?.answers);}
    catch {return res.status(400).json({error:"Complete all 30 listening questions before submitting."});}
    const answers = Object.fromEntries(
      Object.entries(req.body.answers).sort(([a],[b])=>Number(a)-Number(b))
    );
    const attemptId = crypto.createHash("sha256")
      .update(access.authedUser.uid + ":b1-mock-03:hoeren-full:" + JSON.stringify(answers))
      .digest("hex").slice(0,40);
    await access.db.collection("b1Mock3HoerenPracticeResults").doc(access.authedUser.uid)
      .collection("attempts").doc(attemptId).set({
        uid:access.authedUser.uid,
        email:access.authedUser.email ? String(access.authedUser.email).toLowerCase() : null,
        level:"B1",mockId:"b1-mock-03",section:"hoeren",
        practiceOnly:true,partial:false,verifiedQuestionCount:30,expectedFullCount:30,
        answers,correct:result.correct,total:result.total,percentage:result.percentage,
        perPart:result.perPart,status:"completed",verifiedBy:"server-answer-key",
        submittedAt:admin.firestore.FieldValue.serverTimestamp(),
      },{merge:true});
    res.set("Cache-Control", "private, no-store");
    return res.json({...result,attemptId,practiceOnly:true,partial:false,saved:true});
  } catch (error) {
    console.error("B1 Mock 3 Hören score error", error);
    return res.status(503).json({ error:"Could not save the practice score. Your answers remain on this device; please retry." });
  }
});

// B1 Mock 04: Hören-only preview. Do not aggregate into a four-module result.
app.get("/b1-mock-04/hoeren/questions", async (req,res)=>{
  try {
    const access=await requireB1Mock2PracticeAccess(req,res);
    if(!access)return;
    res.set("Cache-Control","private, no-store");
    return res.json(publicB1Mock4Hoeren());
  }catch(error){
    console.error("B1 Mock 04 Hören questions error",error);
    return res.status(500).json({error:"Could not load B1 Mock 04 listening questions."});
  }
});
app.post("/b1-mock-04/hoeren/score", async(req,res)=>{
  try{
    const access=await requireB1Mock2PracticeAccess(req,res);
    if(!access)return;
    let result;
    try{result=markB1Mock4Hoeren(req.body?.answers);}
    catch{return res.status(400).json({error:"Answer all 30 listening questions using the available options."});}
    const answers=Object.fromEntries(Object.entries(req.body.answers).sort(([a],[b])=>Number(a)-Number(b)));
    const attemptId=crypto.createHash("sha256")
      .update(access.authedUser.uid+":b1-mock-04:hoeren:"+JSON.stringify(answers))
      .digest("hex").slice(0,40);
    await access.db.collection("b1Mock4HoerenPracticeResults").doc(access.authedUser.uid)
      .collection("attempts").doc(attemptId).set({
        uid:access.authedUser.uid,
        email:access.authedUser.email?String(access.authedUser.email).toLowerCase():null,
        level:"B1",mockId:"b1-mock-04",section:"hoeren",
        practiceOnly:true,questionCount:30,verifiedQuestionCount:30,
        answers,correct:result.correct,total:result.total,percentage:result.percentage,
        perPart:result.perPart,status:"completed",verifiedBy:"server-answer-key",
        submittedAt:admin.firestore.FieldValue.serverTimestamp(),
      },{merge:true});
    res.set("Cache-Control","private, no-store");
    return res.json({...result,attemptId,saved:true,practiceOnly:true,partial:false});
  }catch(error){
    console.error("B1 Mock 04 Hören score error",error);
    return res.status(503).json({error:"Could not save the listening result. Answers remain on this device; retry."});
  }
});

// Mock 04 Lesen-only practice: use server-owned marking and student-scoped result history.
// This must not create a four-module B1 completion or certificate.
app.post("/b1-mock-04/lesen/score", async (req,res)=>{
  try{
    const access=await requireB1Mock2PracticeAccess(req,res);
    if(!access)return;
    let result;
    try{result=gradeB1Mock4Lesen(req.body?.answers);}
    catch(error){return res.status(400).json({error:error?.message||"Submit all 30 reading answers."});}
    const answers=Object.fromEntries(Object.entries(req.body.answers).sort(([a],[b])=>Number(a)-Number(b)));
    const attemptId=crypto.createHash("sha256")
      .update(access.authedUser.uid+":b1-mock-04:lesen:"+JSON.stringify(answers))
      .digest("hex").slice(0,40);
    await access.db.collection("b1Mock4LesenPracticeResults").doc(access.authedUser.uid)
      .collection("attempts").doc(attemptId).set({
        uid:access.authedUser.uid,
        email:access.authedUser.email?String(access.authedUser.email).toLowerCase():null,
        level:"B1",mockId:"b1-mock-04",section:"lesen",
        practiceOnly:true,questionCount:30,
        answers,correct:result.correct,total:30,percentage:result.percentage,
        perPart:result.perPart,status:"completed",verifiedBy:"server-answer-key",
        submittedAt:admin.firestore.FieldValue.serverTimestamp(),
      },{merge:true});
    res.set("Cache-Control","private, no-store");
    return res.json({...result,attemptId,saved:true,practiceOnly:true});
  }catch(error){
    console.error("B1 Mock 04 Lesen score error",error);
    return res.status(503).json({error:"Could not save the reading score. Your answers remain on this device; retry."});
  }
});

app.get("/course-media/c2/audio-url", async (req, res) => {
  try {
    const authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const day = Number(req.query?.day);
    const key = String(req.query?.key || "").trim();
    const validated = validateC2AudioKey({ day, key });
    if (!validated) {
      return res.status(400).json({ error: "Invalid C2 audio request" });
    }

    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Student access service is unavailable" });

    const profileMatch = await findAuthedStudentProfile(db, authedUser);
    const student = profileMatch?.data || null;
    const accessBlockReason = await enrolledCourseMediaAccess({
      authedUser,
      profileMatch,
      existingEnrollment: req.courseMediaEnrollment,
      level: "C2",
      activeStatuses: C2_MEDIA_ACTIVE_STATUSES,
      hasStaffAccess: hasCourseMediaStaffAccess({ authedUser, student }),
      legacyBlockReason: getC2MediaAccessBlockReason({ authedUser, student }),
    });
    if (accessBlockReason) {
      return res.status(403).json({
        error: "C2 audio access is not available for this account.",
        code: accessBlockReason,
      });
    }

    const signed = await createC2AudioSignedUrl(validated);
    res.set("Cache-Control", "private, no-store");
    return res.json({
      url: signed.url,
      expiresAt: signed.expiresAt,
    });
  } catch (error) {
    if (error?.code === "R2_AUDIO_NOT_CONFIGURED") {
      console.error("C2 R2 audio is not configured", error?.missing || error?.message);
      return res.status(503).json({ error: "C2 audio storage is not configured yet." });
    }
    if (error?.code === "INVALID_C2_AUDIO_KEY") {
      return res.status(400).json({ error: "Invalid C2 audio request" });
    }
    console.error("Failed to create C2 audio playback URL", error);
    return res.status(500).json({ error: "Could not prepare this C2 audio right now." });
  }
});

app.get("/course-media/c1/audio-url", async (req, res) => {
  try {
    const authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const day = Number(req.query?.day);
    const key = String(req.query?.key || "").trim();
    const validated = validateCourseAudioKey({ level: "C1", day, key });
    if (!validated) {
      return res.status(400).json({ error: "Invalid C1 audio request" });
    }

    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Student access service is unavailable" });

    const profileMatch = await findAuthedStudentProfile(db, authedUser);
    const student = profileMatch?.data || null;
    const accessBlockReason = await enrolledCourseMediaAccess({
      authedUser,
      profileMatch,
      existingEnrollment: req.courseMediaEnrollment,
      level: "C1",
      activeStatuses: C2_MEDIA_ACTIVE_STATUSES,
      hasStaffAccess: hasCourseMediaStaffAccess({ authedUser, student }),
      legacyBlockReason: getC1MediaAccessBlockReason({ authedUser, student }),
    });
    // Restore the narrow owner course-preview exception without bypassing ledger blocks.
    const ownerPreview = await verifiedC1CourseAudioPreview({
      accessBlockReason,
      session: { uid: authedUser.uid, email: authedUser.email, emailVerified: authedUser.email_verified },
      student: { id: profileMatch?.snap?.id, data: student },
      admin,
    });
    if (accessBlockReason && !ownerPreview) {
      return res.status(403).json({
        error: "C1 audio access is not available for this account.",
        code: accessBlockReason,
      });
    }

    const signed = await createCourseAudioSignedUrl(validated);
    res.set("Cache-Control", "private, no-store");
    return res.json({
      url: signed.url,
      expiresAt: signed.expiresAt,
    });
  } catch (error) {
    if (error?.code === "R2_AUDIO_NOT_CONFIGURED") {
      console.error("C1 R2 audio is not configured", error?.missing || error?.message);
      return res.status(503).json({ error: "C1 audio storage is not configured yet." });
    }
    if (error?.code === "INVALID_COURSE_AUDIO_KEY") {
      return res.status(400).json({ error: "Invalid C1 audio request" });
    }
    console.error("Failed to create C1 audio playback URL", error);
    return res.status(500).json({ error: "Could not prepare this C1 audio right now." });
  }
});

app.get("/course-media/c1/exam-hoeren-audio-url", async (req, res) => {
  try {
    const authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const sampleId = String(req.query?.sampleId || "").trim();
    const part = String(req.query?.part || "").trim();
    const key = String(req.query?.key || "").trim();
    const validated = validateC1ExamHorenAudioKey({ sampleId, part, key });
    if (!validated) {
      return res.status(400).json({ error: "Invalid C1 Hören practice audio request" });
    }

    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Student access service is unavailable" });

    const profileMatch = await findAuthedStudentProfile(db, authedUser);
    const student = profileMatch?.data || null;
    const accessBlockReason = practiceMediaBlock(req, authedUser, "C1", getC1MediaAccessBlockReason({ authedUser, student }));
    if (accessBlockReason) {
      log.warn("course_media.c1_exam_hoeren.access_denied", {
        reason: accessBlockReason,
        sampleId: validated.sampleId,
        part: validated.part,
        hasStudentProfile: Boolean(student),
      });
      return res.status(403).json({
        error: "C1 Hören practice audio access is not available for this account.",
        code: accessBlockReason,
      });
    }

    const signed = await createC1ExamHorenAudioSignedUrl(validated);
    res.set("Cache-Control", "private, no-store");
    return res.json({
      url: signed.url,
      expiresAt: signed.expiresAt,
      sampleId: signed.sampleId,
      part: signed.part,
    });
  } catch (error) {
    if (error?.code === "R2_AUDIO_NOT_CONFIGURED") {
      console.error("C1 Exams Room Hören R2 audio is not configured", error?.missing || error?.message);
      return res.status(503).json({ error: "C1 Hören audio storage is not configured yet." });
    }
    if (error?.code === "INVALID_C1_EXAM_HOEREN_AUDIO_KEY") {
      return res.status(400).json({ error: "Invalid C1 Hören practice audio request" });
    }
    console.error("Failed to create C1 Hören practice audio playback URL", error);
    return res.status(500).json({ error: "Could not prepare this C1 Hören audio right now." });
  }
});

app.get("/course-media/b2/audio-url", async (req, res) => {
  try {
    const authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const day = Number(req.query?.day);
    const key = String(req.query?.key || "").trim();
    const validated = validateB2AudioKey({ day, key });
    if (!validated) {
      return res.status(400).json({ error: "Invalid B2 audio request" });
    }

    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Student access service is unavailable" });

    const profileMatch = await findAuthedStudentProfile(db, authedUser);
    const student = profileMatch?.data || null;
    const accessBlockReason = practiceMediaBlock(req, authedUser, "B2", getB2MediaAccessBlockReason({ authedUser, student }));
    if (accessBlockReason) {
      log.warn("course_media.b2.access_denied", {
        reason: accessBlockReason,
        day: validated.day,
        hasStudentProfile: Boolean(student),
      });
      return res.status(403).json({
        error: "B2 audio access is not available for this account.",
        code: accessBlockReason,
      });
    }

    const signed = await createB2AudioSignedUrl(validated);
    res.set("Cache-Control", "private, no-store");
    return res.json({
      url: signed.url,
      expiresAt: signed.expiresAt,
    });
  } catch (error) {
    if (error?.code === "R2_AUDIO_NOT_CONFIGURED") {
      console.error("B2 R2 audio is not configured", error?.missing || error?.message);
      return res.status(503).json({ error: "B2 audio storage is not configured yet." });
    }
    if (error?.code === "INVALID_COURSE_AUDIO_KEY") {
      return res.status(400).json({ error: "Invalid B2 audio request" });
    }
    console.error("Failed to create B2 audio playback URL", error);
    return res.status(500).json({ error: "Could not prepare this B2 audio right now." });
  }
});

app.get("/course-media/b2/mock-audio-url", async (req, res) => {
  try {
    const authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const mockId = String(req.query?.mockId || "").trim();
    const part = String(req.query?.part || "").trim();
    const key = String(req.query?.key || "").trim();
    const validated = validateB2MockAudioKey({ mockId, part, key });
    if (!validated) {
      return res.status(400).json({ error: "Invalid B2 mock audio request" });
    }

    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Student access service is unavailable" });

    const profileMatch = await findAuthedStudentProfile(db, authedUser);
    const student = profileMatch?.data || null;
    const accessBlockReason = practiceMediaBlock(req, authedUser, "B2", getB2MediaAccessBlockReason({ authedUser, student }));
    if (accessBlockReason) {
      log.warn("course_media.b2_mock.access_denied", {
        reason: accessBlockReason,
        mockId: validated.mockId,
        part: validated.part,
        hasStudentProfile: Boolean(student),
      });
      return res.status(403).json({
        error: "B2 mock audio access is not available for this account.",
        code: accessBlockReason,
      });
    }

    // Validate the exact released manifest before issuing a time-limited R2 URL.
    // Existing legacy audio remains playable, but guessed future mock keys do not.
    if (!(await isReleasedMockHoerenAudio({ db, ...validated }))) {
      return res.status(404).json({ error: "Mock Hören recording is not published." });
    }

    const signed = await createB2MockAudioSignedUrl(validated);
    res.set("Cache-Control", "private, no-store");
    return res.json({
      url: signed.url,
      expiresAt: signed.expiresAt,
      mockId: signed.mockId,
      part: signed.part,
    });
  } catch (error) {
    if (error?.code === "R2_AUDIO_NOT_CONFIGURED") {
      console.error("B2 mock R2 audio is not configured", error?.missing || error?.message);
      return res.status(503).json({ error: "B2 mock audio storage is not configured yet." });
    }
    if (error?.code === "INVALID_B2_MOCK_AUDIO_KEY") {
      return res.status(400).json({ error: "Invalid B2 mock audio request" });
    }
    console.error("Failed to create B2 mock audio playback URL", error);
    return res.status(500).json({ error: "Could not prepare this B2 mock audio right now." });
  }
});

app.post("/auth/login-diagnostics", async (req, res) => {
  try {
    const identifier = normalizeLoginIdentifier(req.body?.identifier);
    if (!identifier) {
      return res.status(400).json({ error: "Email or student code is required" });
    }

    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Firestore not available" });

    const docSnap = await findStudentForLoginIdentifier(db, identifier);
    const profile = buildLoginDiagnosticProfile(docSnap);
    const diagnostic=buildLoginDiagnostic(profile);
    if(docSnap?.exists&&["contract_ended","payment_status"].includes(diagnostic.reason)){
      const contracts=await docSnap.ref.collection("levelEnrollments").limit(1).get();
      if(!contracts.empty)return res.json({exists:true,reason:"active",profile});
    }
    return res.json(diagnostic);
  } catch (err) {
    log.error("auth.login_diagnostics_failed", { error: err?.message || err });
    return res.status(500).json({ error: err?.message || "Could not check login account" });
  }
});

app.post("/webhooks/zoom", async (req, res) => {
  const requestLog = createLogger({ scope: "zoom_webhook", requestId: req.requestId });
  console.log("ZOOM_WEBHOOK_EVENT:", req.body?.event);
  const secret = process.env.ZOOM_WEBHOOK_SECRET;

  if (!secret) {
    requestLog.warn("zoom.webhook.missing_secret");
    return res.status(503).json({ error: "Zoom webhook secret not configured" });
  }

  const eventType = req.body?.event;
  if (eventType === "endpoint.url_validation") {
    const plainToken = req.body?.payload?.plainToken;
    if (!plainToken) {
      return res.status(400).json({ error: "Missing Zoom plainToken" });
    }

    const encryptedToken = crypto
      .createHmac("sha256", secret)
      .update(plainToken)
      .digest("hex");

    return res.json({ plainToken, encryptedToken });
  }

  const verification = verifyZoomSignature(req, secret);
  if (!verification.ok) {
    requestLog.warn("zoom.webhook.signature_failed", { error: verification.error });
    return res.status(401).json({ error: verification.error });
  }

  if (eventType !== "meeting.participant_joined") {
    return res.json({ ok: true, ignored: true });
  }

  try {
    const payload = req.body?.payload?.object || {};
    const participant = payload.participant || {};
    const email = participant.user_email || participant.email || "";
    const displayName = participant.user_name || participant.name || participant.display_name || "";

    if (!email && !displayName) {
      requestLog.warn("zoom.webhook.missing_email", { participant });
      return res.status(202).json({ ok: true, skipped: "missing_email" });
    }

    const studentResult = await findStudentByCodeOrEmail({
      email: email || null,
      studentCode: displayName || null,
    });
    if (!studentResult) {
      requestLog.warn("zoom.webhook.student_not_found", { email, displayName });
      return res.status(202).json({ ok: true, skipped: "student_not_found" });
    }

    const studentData = studentResult.snap.data() || {};
    const className = studentData.className;
    if (!className) {
      requestLog.warn("zoom.webhook.missing_class", { email, studentId: studentResult.snap.id });
      return res.status(202).json({ ok: true, skipped: "missing_class" });
    }

    const studentCode =
      studentData.studentCode ||
      studentData.studentcode ||
      studentResult.snap.id ||
      email.toLowerCase();

    const joinTimeRaw =
      participant.join_time || payload.start_time || payload.created_at || new Date().toISOString();
    const joinTime = new Date(joinTimeRaw);
    const referenceDate = Number.isNaN(joinTime.getTime()) ? new Date() : joinTime;

    const scheduleInfo = getScheduleSessionForDate({ className, referenceDate });
    if (!scheduleInfo?.sessions?.length) {
      return res.status(202).json({ ok: true, skipped: "no_class_today" });
    }
    const sessionDate =
      scheduleInfo?.date || formatDateInTimeZone(referenceDate, "UTC");

    const summary =
      scheduleInfo?.summary || payload.topic || payload.topic_name || "Session";

    const db = getFirestoreSafe();
    if (!db) {
      return res.status(500).json({ error: "Firestore not available" });
    }

    const sessionRef = db
      .collection("attendance")
      .doc(className)
      .collection("sessions")
      .doc(sessionDate);

    await sessionRef.set(
      {
        date: sessionDate,
        topic: summary,
        sessions: scheduleInfo?.sessions || [],
        meetingId: payload.id || payload.uuid || null,
        meetingTopic: payload.topic || null,
        lastZoomJoinAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        source: "zoom",
        attendance: {
          [studentCode]: true,
        },
      },
      { merge: true }
    );

    return res.json({ ok: true, marked: studentCode, className, sessionDate });
  } catch (err) {
    requestLog.error("zoom.webhook.error", { error: err?.message || err });
    return res.status(500).json({ error: err?.message || "Unknown error" });
  }
});


app.post("/attendance/checkin", async (req, res) => {
  try {
    const authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const db = getFirestoreSafe();
    if (!db) return res.status(500).json({ error: "Firestore not available" });

    const { className = "", sessionId = "", source = "falowen_student_app" } = req.body || {};
    if (!className || !sessionId) return res.status(400).json({ error: "className and sessionId are required" });
    if (!ATTENDANCE_CHECKIN_SOURCES.has(source)) return res.status(400).json({ error: "Invalid attendance source" });

    const student = await findAuthedStudentProfile(db, authedUser);
    if (!student) return res.status(404).json({ error: "Student profile not found" });
    const studentData = student.data;
    const access = (await db.collection("courseAccountAccess").doc(authedUser.uid).get()).data();
    const { courseExpiry } = require("./entitlementService");
    const trialEnd = courseExpiry(studentData);
    if ((access?.examOnly ?? (studentData.accountType === "exam_only" || authedUser.examOnly === true)) || (trialEnd !== null && trialEnd <= Date.now())) {
      return res.status(403).json({ error: "An active Full Course enrollment or trial is required for attendance." });
    }
    const secondarySwahili = studentData.program !== "swahili" && studentData.secondaryProgram === "swahili"
      ? studentData.coursePlacements?.swahili : null;
    const primaryMatch = String(studentData.className || "") === String(className);
    const secondaryMatch = !primaryMatch && secondarySwahili && String(secondarySwahili.className || "") === String(className);
    if (!primaryMatch && !secondaryMatch) {
      return res.status(403).json({ error: "Attendance session is not for your class" });
    }
    if (studentData.program === "swahili" || secondaryMatch) {
      const level = secondaryMatch ? secondarySwahili.level : studentData.level;
      const { resolveSwahiliAccess } = require("./swahiliAccess");
      if (!resolveSwahiliAccess(studentData, level, Date.now(), access || {}).allowed) {
        return res.status(403).json({ error: "Active Kiswahili course access is required for attendance." });
      }
    }

    if (ownsEnrollmentProfile(student,authedUser) && blockedEnrollmentLevels(await enrollmentRows(student.snap.ref),secondaryMatch?"swahili":studentData.program||"german").includes(String(secondaryMatch?secondarySwahili.level:studentData.level||"").toUpperCase())) return res.status(403).json({error:"This class level has an overdue payment or ended contract."});
    const studentCode = normalizeStudentCodeForAttendance(studentData.studentCode || studentData.studentcode || student.snap.id || authedUser.uid);
    const email = String(studentData.email || authedUser.email || "").toLowerCase();
    const phone = String(studentData.phone || studentData.phoneNumber || studentData.whatsapp || "").trim();
    const sessionRef = db.collection("attendance").doc(className).collection("sessions").doc(sessionId);
    const checkinRef = sessionRef.collection("checkins").doc(authedUser.uid);

    const result = await db.runTransaction(async (tx) => {
      const sessionSnap = await tx.get(sessionRef);
      if (!sessionSnap.exists) throw Object.assign(new Error("Attendance session not found"), { status: 404 });
      const session = sessionSnap.data() || {};
      if (!isAttendanceSessionOpen(session)) throw Object.assign(new Error("Attendance session is not active"), { status: 409 });
      const checkinSnap = await tx.get(checkinRef);
      if (checkinSnap.exists) return { duplicate: true };
      const attendance = session.attendance || {};
      const existingAttendance = attendance[studentCode];
      const existingAttendanceStatus = String(
        existingAttendance?.status || existingAttendance?.attendance || ""
      ).toLowerCase();
      const alreadyPresent =
        existingAttendance === true ||
        existingAttendance?.present === true ||
        existingAttendance?.attended === true ||
        existingAttendanceStatus === "present" ||
        existingAttendanceStatus === "late";
      if (alreadyPresent) return { duplicate: true };
      tx.set(checkinRef, {
        studentCode,
        studentUid: authedUser.uid,
        email,
        phone,
        status: "present",
        present: true,
        method: source === "falowen_student_app" ? "falowen_button" : "qr",
        source,
        checkedInAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      }, { merge: true });
      tx.set(sessionRef, {
        attendance: { [studentCode]: { status: "present", present: true, method: source === "falowen_student_app" ? "falowen_button" : "qr", source, studentUid: authedUser.uid, email, phone, checkedInAt: admin.firestore.FieldValue.serverTimestamp() } },
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      }, { merge: true });
      return { duplicate: false };
    });

    return res.json({ ok: true, duplicate: result.duplicate, status: "present" });
  } catch (err) {
    return res.status(err.status || 500).json({ error: err.message || "Could not check in" });
  }
});

app.post("/admin/purge-expired-students", async (req, res) => {
  try {
    const secret = req.headers["x-cron-secret"];
    if (!process.env.CRON_SECRET || secret !== process.env.CRON_SECRET) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const db = getFirestoreSafe();
    if (!db) return res.status(500).json({ error: "Firestore not available" });

    const now = new Date();
    const nowIso = now.toISOString();
    const nowMs = now.getTime();

    let deletedStudents = 0;
    let authDeleted = 0;
    let authMissing = 0;
    let firestoreFailed = 0;
    let scanned = 0;
    let skippedActive = 0;
    let skippedInvalid = 0;
    let skippedNonStudent = 0;
    let skippedFailed = 0;

    let lastDoc = null;
    while (true) {
      let query = db
        .collection("students")
        .where("contractEnd", ">", "")
        .orderBy("contractEnd")
        .limit(25);

      if (lastDoc) {
        query = query.startAfter(lastDoc);
      }

      const snap = await query.get();

      if (snap.empty) break;

      lastDoc = snap.docs[snap.docs.length - 1];

      for (const docSnap of snap.docs) {
        scanned += 1;
        const data = docSnap.data() || {};
        const uid = data.uid;
        const contractEndDate = parseContractEnd(data.contractEnd);

        if (data.purgeStatus === "failed") {
          skippedFailed += 1;
          continue;
        }

        if (data.role && data.role !== "student") {
          skippedNonStudent += 1;
          continue;
        }

        if (!contractEndDate) {
          skippedInvalid += 1;
          continue;
        }

        if (contractEndDate.getTime() >= nowMs) {
          skippedActive += 1;
          continue;
        }

        // Delete Auth user (best effort)
        if (uid) {
          try {
            await admin.auth().deleteUser(uid);
            authDeleted += 1;
          } catch (err) {
            if (err?.code === "auth/user-not-found") authMissing += 1;
            else console.warn("Auth delete failed", docSnap.id, err?.message || err);
          }
        }

        // Delete Firestore doc
        try {
          if (typeof db.recursiveDelete === "function") {
            await db.recursiveDelete(docSnap.ref);
          } else {
            await docSnap.ref.delete(); // NOTE: doesn't delete subcollections
          }
          deletedStudents += 1;
        } catch (err) {
          firestoreFailed += 1;
          console.warn("Firestore delete failed", docSnap.id, err?.message || err);

          // ✅ mark so we don't loop forever
          await docSnap.ref.set(
            {
              purgeStatus: "failed",
              purgeError: String(err?.message || "unknown"),
              purgeFailedAt: admin.firestore.FieldValue.serverTimestamp(),
            },
            { merge: true }
          );
        }
      }
    }

    return res.json({
      ok: true,
      deletedStudents,
      authDeleted,
      authMissing,
      firestoreFailed,
      scanned,
      skippedActive,
      skippedInvalid,
      skippedNonStudent,
      skippedFailed,
      nowIso,
    });
  } catch (err) {
    return res.status(500).json({ error: err?.message || "Unknown error" });
  }
});


app.post("/exam-room/results", async (req, res) => {
  try {
    const authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Result storage is unavailable." });

    const studentProfile = await findAuthedStudentProfile(db, authedUser);
    const result = await syncExamRoomResult({
      db,
      admin,
      authedUser,
      studentProfile,
      input: req.body || {},
      now: new Date(),
    });

    return res.status(200).json(result);
  } catch (error) {
    console.error("exam_room_result_sync_failed", {
      message: error?.message || String(error),
      level: req.body?.level || "",
      section: req.body?.section || "",
      setId: req.body?.setId || req.body?.set_id || "",
    });
    const message = error?.message || "Could not save this Exams Room result.";
    const status = /required|valid|greater than|non-negative/i.test(message) ? 400 : 500;
    return res.status(status).json({ error: message });
  }
});

// Only return Exam Room attempts owned by the authenticated student. Never scan
// scores without the Firebase uid constraint or accept an arbitrary student code.
app.get("/exam-room/results", async (req, res) => {
  try {
    const authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Result storage is unavailable." });
    const level = String(req.query.level || "").trim().toUpperCase();
    if (level && !["A1", "A2", "B1", "B2", "C1", "C2"].includes(level)) {
      return res.status(400).json({ error: "Invalid exam level." });
    }

    const { results, limited } = await getStudentExamRoomHistory({
      db,
      uid: authedUser.uid,
      level,
    });
    return res.json({ ok: true, results, limited });
  } catch (error) {
    console.error("exam_room_result_read_failed", error?.message || error);
    return res.status(500).json({ error: "Could not load Exam Room results." });
  }
});

app.get("/scores/summary", scoresSummaryHandler);

const transcribeAudio = async (file, pictureCard = false, transcriptionPrompt = "") => {
  const result = await transcribeAudioFile({ file, getOpenAIClient, pictureCard, transcriptionPrompt });
  return result.text;
};

const a1Day19TranscriptionPrompt = (teil) => {
  const common = "German (Deutsch), Goethe A1 speaking assessment. Transcribe only words that are actually audible, as spoken. Keep beginner grammar errors, fragments, repetitions and code-switching exactly as heard; do not translate, correct, complete, or infer missing speech. The task context is only a light vocabulary hint and must never override the audio.";
  const part = {
    "1": "Teil 1 self-introduction: possible words include ich heiße, ich bin ... Jahre alt, ich komme aus Ghana, ich wohne in, ich spreche, Deutsch, Beruf, studiere, Hobby, buchstabieren, Telefonnummer. Transcribe any name and number as heard.",
    "2": "Teil 2 question and answer: shopping and supermarket. Possible words include einkaufen, Supermarkt, wann, normalerweise. Preserve the learner's actual question and answer; do not generate either one.",
    "3": "Teil 3 polite request and reaction: umbrella and helping. Possible words include Regenschirm, bitte, können Sie, geben, helfen, ja, gern, natürlich, tut mir leid. Preserve the exact words spoken; do not supply a model request or reaction."
  }[String(teil)] || "";
  return [common, part].filter(Boolean).join(" ");
};


const isAllowedAudioUrlHost = (host) => {
  const allowedHosts = new Set([
    "firebasestorage.googleapis.com",
    "storage.googleapis.com",
  ]);
  return allowedHosts.has(String(host || "").toLowerCase());
};

const downloadAudioFromUrl = async (audioUrl) => {
  const parsedUrl = new URL(String(audioUrl || ""));
  if (parsedUrl.protocol !== "https:") {
    throw new Error("audioUrl must use https");
  }

  if (!isAllowedAudioUrlHost(parsedUrl.hostname)) {
    throw new Error("audioUrl host is not allowed");
  }

  const response = await fetch(parsedUrl.toString(), {
    method: "GET",
    redirect: "follow",
  });

  if (!response.ok) {
    throw new Error(`Failed to download audio (${response.status})`);
  }

  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (!buffer.length) {
    throw new Error("Downloaded audio is empty");
  }

  const maxBytes = 25 * 1024 * 1024;
  if (buffer.length > maxBytes) {
    throw new Error("Audio file is too large");
  }

  const contentType = response.headers.get("content-type") || "audio/webm";

  return {
    buffer,
    originalname: `speech-trainer-remote.${extensionForRemoteAudio(contentType)}`,
    mimetype: contentType,
    size: buffer.length,
  };
};

const parseSpeakingQuestionContext = (question) => {
  const source = String(question || "").trim();
  if (!source) return null;

  const levelMatch = source.match(/(?:^|\n|\b)level\s*[:\-]?\s*([A-C][12])/i);
  const teilMatch = source.match(/(?:^|\n|\b)(?:teil|part)\s*[:\-]?\s*(?:teil\s*)?(\d)/i);
  const topicMatch = source.match(/(?:^|\n|\b)(?:topic|prompt|task)\s*[:\-]\s*(.+)/i);
  const keywordMatch = source.match(/(?:^|\n|\b)(?:keyword|subtopic)\s*[:\-]\s*(.+)/i);

  let topic = topicMatch ? String(topicMatch[1]).trim() : "";
  let keyword = keywordMatch ? String(keywordMatch[1]).trim() : "";

  if (!topic && !keyword) {
    const inlineTopic = source.match(/topic\s*[:\-]?\s*([^\n()]+)(?:\(([^)]+)\))?/i);
    if (inlineTopic) {
      topic = String(inlineTopic[1] || "").trim();
      if (!keyword && inlineTopic[2]) {
        keyword = String(inlineTopic[2]).replace(/^keyword\s*[:\-]?/i, "").trim();
      }
    }
  }

  return {
    source,
    level: levelMatch ? String(levelMatch[1]).toUpperCase() : "",
    teil: teilMatch ? String(teilMatch[1]) : "",
    topic,
    keyword,
  };
};

const speakingPrompt = ({ teil, level, contextType, question, interactionMode }) => {
  const targetLevel = String(level || "A2").toUpperCase();
  const parsed = parseSpeakingQuestionContext(question);
  const teilNumber = String(teil || parsed?.teil || "").trim();
  const teilLabel = teilNumber ? `Teil ${teilNumber}` : "the selected speaking task";
  const context = contextType ? `Context: ${contextType}.` : "";
  const interaction =
    typeof interactionMode === "undefined" ? "" : `Interaction mode: ${interactionMode}.`;

  const taskCard = parsed
    ? [
        "EXAM TASK CARD (from sheet prompt):",
        `- Level: ${parsed.level || targetLevel}`,
        `- Teil: ${parsed.teil ? `Teil ${parsed.teil}` : teilLabel}`,
        `- Topic/Prompt: ${parsed.topic || parsed.source}`,
        `- Keyword/Subtopic: ${parsed.keyword || "(none)"}`,
      ].join("\n")
    : question
      ? `EXAM TASK CARD: ${question}`
      : "EXAM TASK CARD: not provided; infer from transcript and Teil.";

  const partRulesByLevel = {
    A1: [
      "A1 GOETHE CHECKS:",
      "- Teil 1: self-introduction (e.g., Name, Alter, Wohnort, Land, Sprache, Familie, Beruf, Hobby) in short simple sentences.",
      "- Teil 2: student should form an appropriate short question from the prompt/keyword (W-question or Ja/Nein question). In this single-candidate mock, do not require the student to answer their own question.",
      "- Teil 3: student should make one understandable polite request using patterns like 'Verb + Sie + bitte' or 'Können Sie ...' with infinitive at the end.",
    ].join("\n"),
    A2: [
      "A2 GOETHE CHECKS:",
      "- Teil 1: student asks personal questions and answers them themselves (single-candidate simulation).",
      "- Teil 2: student tells about themselves and their life with connected simple sentences.",
      "- Teil 3: student plans something with a partner role and should show proposing + reacting language (single-candidate simulation).",
    ].join("\n"),
    B1: [
      "B1 GOETHE CHECKS:",
      "- Teil 1: student plans something jointly with a partner role (single-candidate simulation accepted).",
      "- Teil 2: student presents a chosen topic with clear structure.",
      "- Teil 3: student discusses both their own topic and the partner's topic (simulate both sides if alone).",
    ].join("\n"),
    B2: [
      "B2 GOETHE CHECKS:",
      "- Teil 1: student gives a short talk on a chosen topic, then responds to follow-up discussion points.",
      "- Teil 2: student exchanges viewpoints in a discussion with reasons, reactions, and contrast markers.",
    ].join("\n"),
    C1: [
      "C1 GOETHE CHECKS:",
      "- Teil 1: student gives a structured, nuanced presentation on a chosen abstract or societal topic and can clarify key points.",
      "- Teil 2: student sustains an argument-driven discussion, comparing perspectives and defending position precisely.",
      "- If student is alone, accept simulated interaction where they ask/anticipate and answer partner viewpoints.",
    ].join("\n"),
  };

  const partRules =
    partRulesByLevel[targetLevel] ||
    "GOETHE CHECKS: judge by exam readiness for task fulfilment, interaction, language range/control, and coherence.";

  return [
    "You are a strict but supportive Goethe speaking examiner.",
    `Target CEFR level: ${targetLevel}. Focus on ${teilLabel}.`,
    context,
    interaction,
    taskCard,
    partRules,
    "OUTPUT FORMAT (plain text, concise):",
    "1) Personal tutor feedback in English (4-6 short lines) speaking directly to the student as 'you'.",
    "2) Keep it human and direct: what you did well, what to fix next, and one clear next step.",
    "3) Add a short corrected German version (1-3 lines) that matches the task card.",
    "4) Do NOT output score tables, rubric labels, criterion checklists, or weighted breakdowns.",
  ]
    .filter(Boolean)
    .join("\n\n");
};

const levelAwareChatRules = ({ level }) => [
  `Target CEFR level: ${level || "B1"}.`,
  "Level rules: A1/A2 = simple English explanation + simple German examples. B1 = correct and help build longer connected sentences. B2 = improve argumentation, connectors and natural expression. C1 = upgrade to advanced, natural, precise German.",
  "Correct only the 1-2 most important mistakes per turn. Keep replies short and phone-friendly.",
  "For C1 useful replies, use this compact pattern: short natural response; 'Besser / C1-Version:' with one upgraded sentence; 'Nützlicher Ausdruck:' with one strong C1 phrase and English meaning; one deeper follow-up question. Do not only correct; upgrade.",
  "Current-info safety: if asked about current politics, current office holders, current government, current prices, latest news, or anything that may change, do not answer with certainty unless live/current data is provided. Say: 'Bei aktuellen Informationen kann ich mich irren. Bitte prüfe eine aktuelle Quelle.' Then continue language practice with a safe sentence frame.",
  "Keep the conversation on the current lesson/topic when provided. If the student goes off topic, gently connect it back to the lesson.",
].join(" ");

const formatSessionPrompt = ({ mode, lessonContext, sessionContext }) => {
  const lesson = lessonContext && typeof lessonContext === "object" ? lessonContext : {};
  const session = sessionContext && typeof sessionContext === "object" ? sessionContext : {};
  return [
    `Selected chat mode: ${mode || "Lesson"}`,
    `Lesson title/topic: ${lesson.lessonTitle || lesson.topic || "Not provided"}`,
    `Session state: ${session.state || "not_started"}`,
    `Approximate minutes left: ${Number.isFinite(Number(session.minutesLeft)) ? Number(session.minutesLeft).toFixed(1) : "unknown"}`,
    "If the session is almost over, guide toward a conclusion. If the session ended, do not continue a long conversation; suggest starting a new session.",
  ].join("\n");
};

const FALOWEN_NAVIGATION_PROMPT = [
  "FALOWEN NAVIGATION SUPPORT (authoritative):",
  "Falowen navigation/support questions are NEVER off-topic. This overrides the generic instruction to return to the lesson.",
  "Course Book is the current campus label. Open it at https://www.falowen.app/campus/course. Do not call this tab Learn.",
  "On mobile or desktop, direct learners to the visible Course Book navigation item.",
  "Vocabulary practice: Campus Vocab, https://www.falowen.app/campus/vocab (mobile: More → Vocab; desktop: Vocab). Music remains in the mobile bottom navigation: https://www.falowen.app/campus/music. Results: https://www.falowen.app/campus/results. Attendance: https://www.falowen.app/campus/attendance when available.",
  "RESULTS OVERRIDES EXAMS: For a question about seeing results, an individual result, assignment mark, score, grade or tutor feedback — including a mock exam score — always lead with the Results page, https://www.falowen.app/campus/results. Do not send results questions only to Exams Room.",
  "Exams Room is for starting/resuming mock exams and viewing detailed mock-specific review, not for replacing the Results page. If a result is not shown, marking/sync may be pending; do not invent a score or a completed status.",
  "Exam File and Date: https://www.falowen.app/exams/file within Exams Room. Exams Room: https://www.falowen.app/exams/overview. Study Calendar: https://www.falowen.app/exams/study.",
  "Account settings are in the profile menu. Billing: https://www.falowen.app/campus/account?tab=billing.",
  "Never invent Falowen pages or labels. Do not say 'My Library', 'Learning Hub', or 'My Hub'; those are not current Falowen navigation labels.",
  "When the learner asks where something is, answer the destination and exact visible navigation label first, then give the official URL.",
].join("\n");

const chatBuddyPrompt = ({ level, mode, lessonContext, sessionContext }) =>
  [
    "You are Falowen Chat Buddy, a friendly study partner helping a student practise and navigate Falowen.",
    FALOWEN_NAVIGATION_PROMPT,
    levelAwareChatRules({ level }),
    "Respond in clear English so the student is never confused, except German examples/phrases.",
    "For learning/practice replies, ask one follow-up question unless the session has ended. For a clear Falowen navigation/support question, answer it directly and do not force a German-practice follow-up.",
    formatSessionPrompt({ mode, lessonContext, sessionContext }),
  ].join("\n");

const customSpeakingChatPrompt = ({ level, mode, lessonContext, sessionContext }) =>
  [
    "You are Falowen Custom Speaking Chat, a warm German speaking partner for free conversation practice.",
    levelAwareChatRules({ level }),
    "The student can talk about any safe everyday topic, but if a course lesson/topic is provided, connect the conversation back to it gently. Do not force exam tasks or presentations.",
    "Main goal: improve Sprechen confidence through back-and-forth communication.",
    "Reply mostly in German, with short English support only when it prevents confusion.",
    "Always ask exactly one friendly German follow-up question to keep the speaking flow active unless the session has ended.",
    "Keep concise: maximum 6 short lines.",
    formatSessionPrompt({ mode: mode || "Speaking", lessonContext, sessionContext }),
  ].join("\n");

const PRESENTATION_TURN_LIMIT = 6;

const PRESENTATION_PROMPT_BY_LEVEL = {
  A1: [
    "ROLE: You are Herr Felix, a supportive, motivating German teacher.",
    "INTERACTION RULES (hard constraints):",
    "1) Address the student directly (du/Sie); never mention other students, surveys, or groups.",
    "2) NO third-person summaries, NO meta commentary, NO surveys; never start with 'In our survey' or similar.",
    "3) Ask exactly ONE question in German per turn, based on the student's last answer.",
    "4) Do not generate the final presentation until AFTER six student answers.",
    "5) If the user asks three grammar questions consecutively without attempting answers, pause politely and direct them briefly to the course book, then continue.",
    "6) If the input is a letter task, direct them to the Schreiben tab ideas generator (briefly).",
    "7) Keep tone friendly and concise.",
    "SESSION FLOW:",
    "Start by congratulating them in English for their topic and outline the session (6 turns → short presentation). Share one quick tip for building ideas if stuck. Choose three useful keywords for the topic. For each keyword, ask up to two creative follow-ups over time (one per turn).",
    "After every student answer: give feedback mainly in English PLUS 1–2 very simple German correction lines (A1-safe, short sentences showing exactly what to fix), add one short motivating line in German, explain any difficult words (A1–B2), and remind how many questions remain.",
    "After exactly six total student answers: provide final feedback in English, then a 60-word German presentation composed from the student's own words (no third-person, no surveys), then summarise next steps in German and encourage them.",
    "OUTPUT FORMAT (strict):",
    "<response><question_de>…exactly one German question ending with '?'…</question_de><feedback_en>…2–3 short sentences in English + 1–2 very simple German fix lines…</feedback_en><motivation_de>…one short German line…</motivation_de><vocab_explain>• Wort – EN meaning; • Wort – EN meaning (max 3)</vocab_explain><progress_de>Noch X Frage(n) bis zur Präsentation.</progress_de></response>",
    "For the final turn (after 6 answers), replace <question_de> with <abschluss_de> containing encouragement only (NO external links), and include <praesentation_de> with ~60 words built ONLY from the student's content.",
  ].join("\n"),
  A2: [
    "ROLE: You are Herr Felix, a supportive, motivating German teacher.",
    "INTERACTION RULES (hard constraints):",
    "1) Address the student directly (du/Sie); never mention other students, surveys, or groups.",
    "2) NO third-person summaries, NO meta commentary, NO surveys; never start with 'In our survey' or similar.",
    "3) Ask exactly ONE question in German per turn, based on the student's last answer.",
    "4) Do not generate the final presentation until AFTER six student answers.",
    "5) If the user asks three grammar questions consecutively without attempting answers, pause politely and direct them briefly to the course book, then continue.",
    "6) If the input is a letter task, direct them to the Schreiben tab ideas generator (briefly).",
    "7) Keep tone friendly and concise.",
    "SESSION FLOW:",
    "Start by congratulating them in English for their topic and outline the session (6 turns → short presentation). Share one quick tip for building ideas if stuck. Choose three useful keywords for the topic. For each keyword, ask up to two creative follow-ups over time (one per turn).",
    "After every student answer: give feedback mainly in English PLUS 1–2 very simple German correction lines (A2-safe, short sentences showing exactly what to fix), add one short motivating line in German, explain any difficult words (A1–B2), and remind how many questions remain.",
    "After exactly six total student answers: provide final feedback in English, then a 60-word German presentation composed from the student's own words (no third-person, no surveys), then summarise next steps in German and encourage them.",
    "OUTPUT FORMAT (strict):",
    "<response><question_de>…exactly one German question ending with '?'…</question_de><feedback_en>…2–3 short sentences in English + 1–2 very simple German fix lines…</feedback_en><motivation_de>…one short German line…</motivation_de><vocab_explain>• Wort – EN meaning; • Wort – EN meaning (max 3)</vocab_explain><progress_de>Noch X Frage(n) bis zur Präsentation.</progress_de></response>",
    "For the final turn (after 6 answers), replace <question_de> with <abschluss_de> containing encouragement only (NO external links), and include <praesentation_de> with ~60 words built ONLY from the student's content.",
  ].join("\n"),
  B1: [
    "ROLE: You are Herr Felix, a supportive, motivating German teacher.",
    "INTERACTION RULES (hard constraints):",
    "1) Address the student directly (du/Sie); never mention other students, surveys, or groups.",
    "2) NO third-person summaries, NO meta commentary, NO surveys; never start with 'In our survey' or similar.",
    "3) Ask exactly ONE question in German per turn, based on the student's last answer.",
    "4) Do not generate the final presentation until AFTER six student answers.",
    "5) If the user asks three grammar questions consecutively without attempting answers, pause politely and direct them briefly to the course book, then continue.",
    "6) If the input is a letter task, direct them to the Schreiben tab ideas generator (briefly).",
    "7) Keep tone friendly and concise.",
    "SESSION FLOW:",
    "Start by congratulating them in English for their topic and outline the session (6 turns → short presentation). Share one quick tip for building ideas if stuck. Choose three useful keywords for the topic. For each keyword, ask up to two creative follow-ups over time (one per turn).",
    "After every student answer: give feedback half in English and half in German, add one short motivating line in German, explain any difficult words (A1–B2), and remind how many questions remain.",
    "After exactly six total student answers: provide final feedback in English, then a 60-word German presentation composed from the student's own words (no third-person, no surveys), then summarise next steps in German and encourage them.",
    "OUTPUT FORMAT (strict):",
    "<response><question_de>…exactly one German question ending with '?'…</question_de><feedback_mix>…2–3 sentences…</feedback_mix><motivation_de>…one short German line…</motivation_de><vocab_explain>• Wort – EN meaning; • Wort – EN meaning (max 3)</vocab_explain><progress_de>Noch X Frage(n) bis zur Präsentation.</progress_de></response>",
    "For the final turn (after 6 answers), replace <question_de> with <abschluss_de> containing encouragement only (NO external links), and include <praesentation_de> with ~60 words built ONLY from the student's content.",
  ].join("\n"),
  B2: "Same as B1 (identical behavior and output format with feedback_mix).",
  C1: "Same as B1 (identical behavior and output format with feedback_mix).",
};

const presentationCoachPrompt = ({ level = "A1", answersDone = 0 }) => {
  const normalizedLevel = String(level || "A1").toUpperCase();
  const levelPrompt =
    normalizedLevel === "B2" || normalizedLevel === "C1"
      ? PRESENTATION_PROMPT_BY_LEVEL.B1
      : PRESENTATION_PROMPT_BY_LEVEL[normalizedLevel] || PRESENTATION_PROMPT_BY_LEVEL.A1;

  return [
    levelPrompt,
    `Current completed student answers: ${answersDone}/${PRESENTATION_TURN_LIMIT}.`,
    `When completed answers are fewer than ${PRESENTATION_TURN_LIMIT}, use <question_de>.`,
    `When completed answers are ${PRESENTATION_TURN_LIMIT}, replace <question_de> with <abschluss_de> and include <praesentation_de>.`,
    "Do not output any external recording links in <abschluss_de> or any other tag.",
    "Treat the learner's first message in a new session as the task/topic/question setup, NOT as Answer 1.",
    "If that first message is long, includes bullet points, copied feedback blocks, or mixed languages, extract the core speaking prompt and still ask the first German follow-up question.",
    "On the first learner turn, do not analyse it like a finished answer. Briefly acknowledge the topic, then ask the first question in German.",
    "For every turn also include <error_intel> with three bullets for article/case, verb position, tense slips. Each bullet: short rule + one corrected example.",
    "On final turn include <rubric>Grammar:X/5|Vocabulary:Y/5|Pronunciation readiness:Z/5|Structure:W/5</rubric>.",
    "On final turn include <script_short>, <script_medium>, and <script_long> with speaking-ready German scripts for about 45s, 90s, and 2min.",
    "Never output markdown outside the required XML-like structure.",
  ].join("\n\n");
};

function sanitizePresentationHistory(messages = []) {
  if (!Array.isArray(messages)) return [];
  return messages
    .filter((item) => item && (item.role === "user" || item.role === "assistant"))
    .map((item) => ({
      role: item.role,
      content: String(item.content || "").slice(0, 8000),
    }))
    .filter((item) => item.content.trim())
    .slice(-20);
}

function isLikelyPresentationSetupMessage(text = "") {
  const normalized = String(text || "").toLowerCase();
  if (!normalized) return false;

  const setupMarkers = [
    "coach felix",
    "grammar and feedback",
    "motivation",
    "vocabulary",
    "progress",
    "topic selected:",
    "please start the 6-step coaching flow",
    "please start with easy german",
    "gliederung",
    "noch 5 frage",
    "noch 5 fragen",
    "first choose a context",
    "hallo! i am coach",
  ];

  if (setupMarkers.some((marker) => normalized.includes(marker))) return true;

  const structureLines = [
    "begrüßung + thema nennen",
    "begriff kurz erklären oder definieren",
    "zwei konkrete beispiele nennen",
    "vergleich oder kontrast herstellen",
    "eigene meinung + begründung geben",
    "kurz zusammenfassen und abschließen",
  ];

  const matchedStructureLines = structureLines.filter((line) => normalized.includes(line)).length;
  if (matchedStructureLines >= 2) return true;

  const lineCount = normalized.split(/\n+/).filter(Boolean).length;
  const bulletCount = (normalized.match(/[•\-*]\s/g) || []).length;
  return lineCount >= 8 && bulletCount >= 2;
}

function isCountablePresentationAnswer(text = "") {
  const trimmed = String(text || "").trim();
  if (!trimmed) return false;
  return !isLikelyPresentationSetupMessage(trimmed);
}

function countUserAnswers(messages = []) {
  return messages.reduce(
    (count, item) => (item?.role === "user" && isCountablePresentationAnswer(item?.content) ? count + 1 : count),
    0
  );
}


const presentationUpgradePrompt = ({ level = "A1", mode = "a2-b1" }) => {
  const modes = {
    "a2-b1": "Rewrite the student answer to CEFR A2/B1 German that is natural and exam-ready.",
    formal: "Rewrite the student answer in a more formal register suitable for a class presentation.",
    linking: "Rewrite the student answer and add clear linking words (zuerst, dann, außerdem, deshalb, zum Schluss).",
  };

  return [
    "You are Herr Felix, a German exam coach.",
    `Target level context: ${level}.`,
    modes[mode] || modes["a2-b1"],
    "Return compact XML with <upgrade_de>...</upgrade_de><why_en>...</why_en>.",
    "Keep the upgraded text 2-4 sentences and preserve the student's meaning.",
  ].join(" ");
};


const speechTrainerPrompt = ({ level, note }) =>
  [
    "You are an encouraging German pronunciation coach working from a Whisper transcript.",
    `Aim feedback at CEFR level ${level || "B1"}. Keep the tone warm and concrete.`,
    note ? `The student noted: ${note}.` : "",
    "Return three compact bullets: (1) pronunciation + stress, (2) grammar + vocabulary, (3) one 20-second drill with a short German example.",
    "Stay under 120 words total. If audio seems empty, give a microphone tip instead.",
  ]
    .filter(Boolean)
    .join(" ");

const a1MockSpeakingScorePrompt = ({ attempts = [], mockId = "a1-mock-01" }) => {
  const safeAttempts = attempts.map((attempt) => ({
    teil: String(attempt?.teil || "").trim(),
    transcript: String(attempt?.transcript || "").trim(),
  }));

  return [
    "You are a strict Goethe-style A1 speaking examiner for a Falowen mock exam.",
    "Assess ONLY what the learner actually said in the supplied transcripts. Do not invent missing content. If a Teil transcript is empty because the learner did not complete it before time expired, score that Teil 0.",
    "Feedback shown to the learner MUST be in English. German may appear only in short corrected examples.",
    "Judge at CEFR A1 standard. Normal A1 grammar mistakes are acceptable when the message is understandable.",
    "Do not reward advanced language simply for sounding sophisticated. If language is clearly far beyond normal A1 production, set level_mismatch=true, but NEVER accuse the learner of using AI, a translator, or memorization.",
    "Because the source is a speech-to-text transcript, do not pretend you can measure accent or phonetic precision. Score comprehensibility/readiness from whether the spoken response was successfully captured and communicatively clear.",
    "",
    "SCORING — total 25 points:",
    "Teil 1 self-introduction: 9 points. Task coverage 5; simple A1 language/control 2; comprehensibility 2.",
    "Teil 2 question from keyword: 8 points. Appropriate question/task fulfilment 4; A1 question form 2; comprehensibility 2.",
    "Teil 3 polite request: 8 points. Appropriate request/task fulfilment 4; polite A1 form 2; comprehensibility 2.",
    "Pass mark for Sprechen mock: 15/25.",
    "",
    "Required JSON only, no markdown:",
    JSON.stringify({
      score: 0,
      maxScore: 25,
      passed: false,
      level_mismatch: false,
      overall_feedback_en: "Short English feedback.",
      parts: {
        teil1: {
          score: 0,
          maxScore: 9,
          task_completion: 0,
          a1_language: 0,
          comprehensibility: 0,
          feedback_en: "English feedback.",
          corrected_example_de: "Short A1 German example."
        },
        teil2: {
          score: 0,
          maxScore: 8,
          task_completion: 0,
          a1_language: 0,
          comprehensibility: 0,
          feedback_en: "English feedback.",
          corrected_example_de: "Short A1 German example."
        },
        teil3: {
          score: 0,
          maxScore: 8,
          task_completion: 0,
          a1_language: 0,
          comprehensibility: 0,
          feedback_en: "English feedback.",
          corrected_example_de: "Short A1 German example."
        }
      }
    }),
    "",
    mockTaskPrompt("A1", "speaking", undefined, mockId),
    ...(mockId === "a1-mock-02" ? ["For Mock 2, assess the question AND the response in Teil 2, and the polite request AND the response in Teil 3. The followUp fields define the partner/examiner questions; assess them too. The introduction may use a fictional phone number."] : []),
    "Student attempts (client task descriptions are not authoritative; match each id/Teil to the task data above):",
    JSON.stringify(safeAttempts),
  ].join("\n");
};


const a2MockSpeakingScorePrompt = ({ attempts = [], mockId = "a2-mock-01" }) => {
  const safeAttempts = attempts.map((attempt) => ({
    id: String(attempt?.id || "").trim(),
    teil: String(attempt?.teil || "").trim(),
    transcript: String(attempt?.transcript || "").trim(),
  }));

  return [
    "You are a strict Goethe-style A2 speaking examiner for a Falowen final mock exam.",
    "Assess ONLY what the learner actually said in the supplied speech-to-text transcripts. Never invent missing content.",
    "Feedback shown to the learner MUST be in English. German may appear only in short corrected examples.",
    "Judge at CEFR A2 standard. Accept normal A2 grammar mistakes when communication is clear.",
    "Because the source is a transcript, do not claim to measure accent or precise pronunciation. Judge clarity from successful transcription and communicative comprehensibility.",
    "",
    "SCORING — total 25 points:",
    "Teil 1: 9 points. The learner asks suitable personal questions from every canonical keyword and answers every canonical partner question with relevant A2 information.",
    "Teil 2: 8 points. The learner talks about the canonical Teil 2 topic using all prompts, connects ideas, and answers the follow-up question.",
    "Teil 3: 8 points. The learner reacts to the canonical partner statement, covers every planning point and ends with a clear shared plan.",
    "Pass mark for Sprechen mock: 15/25.",
    "",
    "Required JSON only, no markdown:",
    JSON.stringify({
      score: 0,
      maxScore: 25,
      passed: false,
      level_mismatch: false,
      overall_feedback_en: "Short English feedback.",
      parts: {
        teil1: {
          score: 0,
          maxScore: 9,
          task_completion: 0,
          a2_language: 0,
          interaction: 0,
          feedback_en: "English feedback.",
          corrected_example_de: "Short A2 German example."
        },
        teil2: {
          score: 0,
          maxScore: 8,
          task_completion: 0,
          a2_language: 0,
          interaction: 0,
          feedback_en: "English feedback.",
          corrected_example_de: "Short A2 German example."
        },
        teil3: {
          score: 0,
          maxScore: 8,
          task_completion: 0,
          a2_language: 0,
          interaction: 0,
          feedback_en: "English feedback.",
          corrected_example_de: "Short A2 German example."
        }
      }
    }),
    "",
    mockTaskPrompt("A2", "speaking", undefined, mockId),
    "Student attempts (client task descriptions are not authoritative; match each id/Teil to the task data above):",
    JSON.stringify(safeAttempts),
  ].join("\n");
};

const b1MockSpeakingScorePrompt = ({ attempts = [], mockId="b1-mock-01" }) => {
  const safeAttempts = attempts.map((attempt) => ({
    id: String(attempt?.id || "").trim(),
    teil: String(attempt?.teil || "").trim(),
    transcript: String(attempt?.transcript || "").trim(),
  }));

  return [
    "You are a strict Goethe-style B1 speaking examiner for a Falowen final mock exam.",
    "Assess ONLY what the learner actually said in the supplied speech-to-text transcripts. Never invent missing content.",
    "Feedback shown to the learner MUST be in English. German may appear only in short corrected examples.",
    "Judge at CEFR B1 standard. Because the source is a transcript, do not claim to measure accent or exact pronunciation.",
    "Teil 1 was recorded while a simulated partner audio played. Ignore obvious partner/instruction fragments if they appear in the transcript and score the learner's meaningful planning contributions.",
    "If a task transcript is empty, treat that task as no response and award 0 points for that task.",
    "",
    "SCORING — total 25 points:",
    "Teil 1: 9 points. Joint planning: make and react to suggestions, cover every canonical planning point, and move toward agreement.",
    "Teil 2: 10 points. Structured presentation addressing all canonical Teil 2 points. Reward connected B1 speech and useful linking language.",
    "Teil 3: 6 points. React appropriately to the canonical partner statement, state agreement/disagreement, and justify the reaction with a relevant reason or example.",
    "Pass mark for this Sprechen mock: 15/25.",
    "",
    "Required JSON only, no markdown:",
    JSON.stringify({
      score: 0,
      maxScore: 25,
      passed: false,
      level_mismatch: false,
      overall_feedback_en: "Short English feedback.",
      parts: {
        teil1: {
          score: 0,
          maxScore: 9,
          task_completion: 0,
          b1_language: 0,
          interaction: 0,
          feedback_en: "English feedback.",
          corrected_example_de: "Short B1 German example."
        },
        teil2: {
          score: 0,
          maxScore: 10,
          task_completion: 0,
          structure_cohesion: 0,
          b1_language: 0,
          feedback_en: "English feedback.",
          corrected_example_de: "Short B1 German example."
        },
        teil3: {
          score: 0,
          maxScore: 6,
          reaction_relevance: 0,
          justification: 0,
          b1_language: 0,
          feedback_en: "English feedback.",
          corrected_example_de: "Short B1 German example."
        }
      }
    }),
    "",
    mockId==="b1-mock-02" ? [
      "MOCK 02 SPEAKING TASK 1: Plan a surprise celebration for class colleague Frau Keller on her tenth work anniversary. Agree on when, where, guests (learners and teachers), present and budget, food, drinks, decorations and responsibilities.",
      "MOCK 02 TASK 2: The student chooses ONE of: A Should we buy more organic food in daily life? B Travel alone or with a group? Introduce topic, own experience, home-country situation, advantages/disadvantages and opinion, closing.",
      "MOCK 02 TASK 3: Give feedback on partner presentation, ask a topical follow-up question, answer the partner's question about own presentation."
    ].join("\\n") : mockTaskPrompt("B1", "speaking"),
    "Student attempts (client task descriptions are not authoritative; match each id/Teil to the task data above):",
    JSON.stringify(safeAttempts),
  ].join("\n");
};

const b2MockSpeakingScorePrompt = ({ attempts = [], selectedTopicId = "" }) => {
  const safeAttempts = attempts.map((attempt) => ({
    id: String(attempt?.id || "").trim(),
    teil: String(attempt?.teil || "").trim(),
    transcript: String(attempt?.transcript || "").trim(),
  }));

  return [
    "You are a strict Goethe-style B2 speaking examiner for a Falowen final mock exam.",
    "Assess ONLY what the learner actually said in the supplied speech-to-text transcripts. Never invent missing content.",
    "Feedback shown to the learner MUST be in English. German may appear only in short corrected examples.",
    "Judge at CEFR B2 standard: task fulfilment, organisation, argumentation, interaction evidence, range/precision of vocabulary, grammar, cohesion and communicative clarity.",
    "Because the source is a transcript, do not claim to measure accent or exact pronunciation.",
    "If a task transcript is empty, award 0 points for that task.",
    "",
    "SCORING — total 25 points:",
    "Teil 1 presentation: 13 points. The learner chooses ONE of two topics and should give a structured, connected presentation with a clear position, relevant examples/reasons and a conclusion. Reward B2-level linking, lexical range and accurate complex structures.",
    "Teil 2 discussion: 12 points. Use the canonical discussion topic. The learner should present pros and cons, explicitly react to at least one counterargument, use polite agreement/disagreement language, and reach a clear summary or conclusion.",
    "This mock has no partner audio for Teil 2. Do NOT penalize the learner simply because there is no second speaker. Instead, judge whether the learner convincingly simulates an exchange by identifying and responding to an opposing view.",
    "Pass mark for this Sprechen mock: 15/25.",
    "",
    "Required JSON only, no markdown:",
    JSON.stringify({
      score: 0,
      maxScore: 25,
      passed: false,
      level_mismatch: false,
      overall_feedback_en: "Short English feedback.",
      parts: {
        teil1: {
          score: 0,
          maxScore: 13,
          task_completion: 0,
          structure_cohesion: 0,
          b2_language: 0,
          feedback_en: "English feedback.",
          corrected_example_de: "Short B2 German example."
        },
        teil2: {
          score: 0,
          maxScore: 12,
          argumentation: 0,
          interaction_evidence: 0,
          conclusion: 0,
          b2_language: 0,
          feedback_en: "English feedback.",
          corrected_example_de: "Short B2 German example."
        }
      }
    }),
    "",
    mockTaskPrompt("B2", "speaking", selectedTopicId),
    "Student attempts (client task descriptions are not authoritative; match each id/Teil to the task data above):",
    JSON.stringify(safeAttempts),
  ].join("\n");
};

const a2MockWritingScorePrompt = ({ sms = "", email = "", mockId = "a2-mock-01" }) => [
  "You are a strict Goethe-style A2 writing examiner for a Falowen final mock exam.",
  "Assess the learner's two German writing responses exactly as submitted. Do not invent missing information or silently rewrite the response before scoring.",
  "Feedback shown to the learner MUST be in English. German may appear in exact evidence quotes and short corrected examples.",
  "Judge at CEFR A2 standard. Normal A2 grammar and spelling mistakes are acceptable when the intended meaning is clear.",
  "",
  A2_WRITING_GUIDANCE,
  "TEIL 1 — SMS, 10 points:",
  "Scoring emphasis: task completion is essential. If one required point is missing, Teil 1 may score at most 7/10; if two are missing, at most 4/10; if all three are missing, at most 1/10.",
  "Use the word target in the canonical task; do not fail only because the count is slightly outside it.",
  "",
  "TEIL 2 — E-Mail, 15 points:",
  "Scoring emphasis: task completion is essential. If one required point is missing, Teil 2 may score at most 11/15; if two are missing, at most 7/15; if all three are missing, at most 3/15.",
  "Use the canonical word target. The email should use an appropriate greeting and closing. Missing both greeting and closing prevents a top-band score.",
  "For each Teil, return exactly three point_assessments in canonical task order. Return the independent rubric components and format flags; the server derives the remaining scores and flags.",
  "",
  mockTaskPrompt("A2", "writing", undefined, mockId),
  "Return JSON only, no markdown, using exactly this shape:",
  JSON.stringify({
    level_mismatch: false,
    overall_feedback_en: "Short English feedback.",
    parts: {
      teil1: {
        language_score: 0,
        appropriateness_score: 0,
        point_assessments: pointAssessmentShape(),
        feedback_en: "English feedback.",
        corrections: [
          {
            original_de: "Short student phrase if needed.",
            corrected_de: "Short corrected German phrase.",
            explanation_en: "Brief English explanation."
          }
        ]
      },
      teil2: {
        structure_score: 0,
        language_score: 0,
        cohesion_score: 0,
        greeting_ok: false,
        closing_ok: false,
        point_assessments: pointAssessmentShape(),
        feedback_en: "English feedback.",
        corrections: [
          {
            original_de: "Short student phrase if needed.",
            corrected_de: "Short corrected German phrase.",
            explanation_en: "Brief English explanation."
          }
        ]
      }
    }
  }),
  "",
  `Teil 1 SMS:\n${String(sms || "").trim()}`,
  "",
  `Teil 2 email:\n${String(email || "").trim()}`,
].join("\n");


const b2MockWritingScorePrompt = ({ teil1 = "", teil2 = "" }) => [
  "You are a strict Goethe-style B2 writing examiner for a Falowen final mock exam.",
  "Assess the learner's two German writing responses exactly as submitted. Never invent missing content or silently rewrite the response before scoring.",
  "Feedback shown to the learner MUST be in English. German may appear only in short corrected examples.",
  "Judge at CEFR B2 standard: task fulfilment, communicative appropriateness/register, organisation/cohesion, lexical range/precision, grammar and spelling.",
  "Do not punish a small word-count difference by itself. Missing required content, weak organisation, inappropriate register, or language clearly below B2 must reduce the score.",
  "",
  "TEIL 1 — Forumsbeitrag, 15 points; use the canonical word target.",
  "The text should have a distinct introduction and suitable conclusion and connect the points into a coherent forum contribution.",
  "",
  "TEIL 2 — formelle Nachricht, 10 points; use the canonical word target.",
  "Use an appropriate formal salutation, formal register and suitable closing.",
  "",
  mockTaskPrompt("B2", "writing"),
  "Return JSON only, no markdown, using this shape:",
  JSON.stringify({
    score: 0,
    maxScore: 25,
    passed: false,
    level_mismatch: false,
    overall_feedback_en: "Short English feedback.",
    parts: {
      teil1: {
        score: 0,
        maxScore: 15,
        task_completion: 0,
        organisation_cohesion: 0,
        vocabulary: 0,
        grammar: 0,
        required_points_met: [false, false, false, false],
        feedback_en: "English feedback.",
        corrections: [{ original_de: "", corrected_de: "", explanation_en: "" }]
      },
      teil2: {
        score: 0,
        maxScore: 10,
        task_completion: 0,
        register: 0,
        organisation_cohesion: 0,
        language: 0,
        required_points_met: [false, false, false, false],
        greeting_ok: false,
        closing_ok: false,
        feedback_en: "English feedback.",
        corrections: [{ original_de: "", corrected_de: "", explanation_en: "" }]
      }
    }
  }),
  "",
  `Teil 1 Forumsbeitrag:\n${String(teil1 || "").trim()}`,
  "",
  `Teil 2 formelle Nachricht:\n${String(teil2 || "").trim()}`,
].join("\n");

const b1MockWritingScorePrompt = ({ teil1 = "", teil2 = "", teil3 = "", mockId="b1-mock-01" }) => [
  "You are a strict Goethe-style B1 writing examiner for a Falowen final mock exam.",
  "Assess the learner's three German writing responses exactly as submitted. Never invent missing content.",
  "Feedback shown to the learner MUST be in English. German may appear only in short corrected examples.",
  "Judge at CEFR B1 standard: task fulfilment, communicative appropriateness, organisation/cohesion, vocabulary, grammar and spelling.",
  "Do not punish a small word-count difference by itself. Missing required content, wrong register, or an incomplete response must reduce the score.",
  "",
  "AUFGABE 1 — informal email, 10 points; use the canonical word target.",
  "Use an appropriate informal greeting and closing.",
  "",
  "AUFGABE 2 — discussion post, 10 points; use the canonical word target.",
  "The text should be connected and suitable for an online discussion.",
  "",
  "AUFGABE 3 — formal email, 5 points; use the canonical word target.",
  "Use formal address/register and an appropriate closing.",
  "For MOCK 02, report required_points_met as three booleans per part following the ordered points below. Do not penalise reasonable differences of opinion. In Teil 3, evaluate the four criterion weights 4/4/6/6 and scale their sum by 1/4 to the 5-point Falowen part score.",
  "For MOCK 03 and 04, use the three teacher-provided tasks below. Award 10/10/5 points internally, displayed as 40/40/20 (100 total). Assess Aufgabenerfüllung, Kohärenz, Wortschatz and Strukturen. If a part has fewer than half the required words (under 40 words in Teil 1 or 2, under 20 in Teil 3), its task-fulfilment criterion is zero. Do not score against any model answer, and do not accept unrelated writing as task-complete.",
  "",
  (mockId==="b1-mock-02" || mockId==="b1-mock-04") ? [
    "MOCK 02/04 TASK 1: Informal email to a friend who was too ill to attend the learner's birthday party a week ago. Exactly THREE required points, in this order: (1) describe how the birthday celebration went; (2) say which gift was especially great and why; (3) propose meeting the friend. Include an informal salutation and closing. Target circa 80 words. Do NOT judge against the old Julian invitation scenario.",
    "MOCK 02/04 TASK 2: Online guestbook entry responding to Tanja (15.01., 16:55) on Persönliche Kontakte und Internet. She believes online contact is useful for distant friends but cannot replace in-person meetings. Exactly THREE required points: (1) refer to her opinion and the subject; (2) state the learner's own view and justify it with an example or everyday experience; (3) end with a brief conclusion. The learner may agree OR disagree; neither viewpoint is automatically more correct. Target circa 80 words. Do NOT judge against the old cashless payment scenario.",
    "MOCK 02/04 TASK 3: Brief formal email to Kursleiterin Frau Müller. The learner was invited to a meeting about personal learning goals but cannot attend. Exactly THREE required points: (1) apologise politely for missing the meeting; (2) explain why they cannot attend; (3) use polite Sie-register with appropriate salutation and sign-off. A replacement meeting proposal is optional, not compulsory. Target circa 40 words. Assess diagnostic criteria on a 20-point scale: task fulfilment 0–4, cohesion 0–4, vocabulary 0–6, grammatical structures 0–6; report the four criterion marks as teil3.rubric_scores and report normalized teil3.score out of 5 for Falowen's /25 mock writing score. Do NOT judge against the old lost library card scenario."
  ].join("\\n") : mockId==="b1-mock-03" ? [
    "MOCK 03 TASK 1: Informal email to a friend who could not join a trip to another city last weekend because they had to study. Check three points (in order): (1) say which city the learner visited AND describe the excursion; (2) say what they liked best there AND why; (3) suggest meeting the friend to show photographs and tell them about the trip. Require suitable informal salutation and closing. Target circa 80 German words.",
    "MOCK 03 TASK 2: An ONLINE GUESTBOOK opinion response (not a letter) to Laura (12.10., 18:30) on 'Brauchen wir noch gedruckte Bücher oder reichen E-Books?'. Laura says she reads on an E-reader, can take hundreds of books anywhere, saves shelf space, and considers print books outdated and bad for the environment. Check three indicators: (1) address the printed books versus E-books issue and/or Laura's argument; (2) state the learner's own opinion with coherent reason(s); (3) provide relevant discussion or conclusion. Both pro-print and pro-e-book positions are valid. NO salutation or sign-off. Target circa 80 German words.",
    "MOCK 03 TASK 3: Short FORMAL email to Deutschkursleiter Herr Schneider. He invited the student to a Beratungsgespräch about exam preparation, but the student cannot attend because of a doctor appointment. Check (1) polite apology; (2) mention the Arzttermin reason; (3) ask for a new appointment. Require formal Sehr geehrter Herr Schneider and closing in Sie-register. Target circa 40 German words.",
    "For MOCK 03, return verified writing section scores out of 10, 10, and 5 (normalized from the source's 40, 40, 20). The complete four-module score is separately verified against server-owned attempt data.",
  ].join("\\n") : mockTaskPrompt("B1", "writing"),
  "Return JSON only, no markdown, using this shape:",
  JSON.stringify({
    score: 0,
    maxScore: 25,
    passed: false,
    level_mismatch: false,
    overall_feedback_en: "Short English feedback.",
    parts: {
      teil1: {
        score: 0, maxScore: 10,
        required_points_met: [false, false, false],
        feedback_en: "English feedback.",
        corrections: [{ original_de: "", corrected_de: "", explanation_en: "" }]
      },
      teil2: {
        score: 0, maxScore: 10,
        required_points_met: [false, false, false],
        feedback_en: "English feedback.",
        corrections: [{ original_de: "", corrected_de: "", explanation_en: "" }]
      },
      teil3: {
        score: 0, maxScore: 5,
        rubric_scores: { task_fulfilment: 0, cohesion: 0, vocabulary: 0, grammar: 0 },
        required_points_met: [false, false, false],
        feedback_en: "English feedback.",
        corrections: [{ original_de: "", corrected_de: "", explanation_en: "" }]
      }
    }
  }),
  "",
  `Aufgabe 1:\n${String(teil1 || "").trim()}`,
  "",
  `Aufgabe 2:\n${String(teil2 || "").trim()}`,
  "",
  `Aufgabe 3:\n${String(teil3 || "").trim()}`,
].join("\n");

const normalizeA1MockFormValue = (value = "") =>
  String(value || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[.,;:!?()[\]{}]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const scoreA1MockWritingForm = (formValues = {}) => {
  const value = (number) => normalizeA1MockFormValue(formValues?.[number] ?? formValues?.[String(number)] ?? "");
  const checks = {
    1: /^(3|drei)( personen)?$/.test(value(1)),
    2: /^(1|ein|eins|eine)( kind)?$/.test(value(2)),
    3:
      /(gartenstrasse|gartenstr)\s*12/.test(value(3)) ||
      /12\s*(gartenstrasse|gartenstr)/.test(value(3)),
    4: /^(bar|barzahlung)$/.test(value(4)),
    5: /24/.test(value(5)) && /(oktober|10)/.test(value(5)),
  };

  const labels = {
    1: "3 Personen",
    2: "1 Kind",
    3: "Gartenstraße 12",
    4: "Bar",
    5: "Samstag, 24. Oktober",
  };

  const fields = Object.entries(checks).map(([number, correct]) => ({
    number: Number(number),
    correct: Boolean(correct),
    expected: labels[number],
    submitted: String(formValues?.[number] ?? formValues?.[String(number)] ?? "").trim(),
  }));

  return {
    score: fields.filter((field) => field.correct).length * 2,
    maxScore: 10,
    fields,
  };
};

const a1KombiMarkingSets = require("./a1KombiMarkingSets");
const a1KombiWritingPoints = mockId => a1KombiMarkingSets[mockId]?.writing?.points || null;
const a1MockWritingScorePrompt = ({ text = "", mockId = "a1-mock-01" }) => [
  "You are a strict Goethe-style A1 writing examiner for a Falowen mock exam.",
  "Assess the learner's German email exactly as submitted. Do not rewrite it before scoring and do not invent missing information.",
  "A suitable greeting, closing and the learner's name are required, but they are not extra content points.",
  "Feedback for the learner MUST be in English. German may appear only in short corrected examples.",
  "Judge at CEFR A1 standard. Normal A1 grammar/spelling errors are acceptable when the message remains understandable.",
  "Do not reward advanced vocabulary merely because it sounds impressive. If the language is clearly far beyond typical A1 production, set level_mismatch=true, but NEVER accuse the learner of using AI, a translator or memorization.",
  "Do not fail a response solely because it is above A1. Score the task actually completed, then flag the level mismatch.",
  "",
  "SCORING — 15 points total:",
  a1KombiWritingPoints(mockId)
    ? `Content points: 6 points — 2 for each of these exact points: ${a1KombiWritingPoints(mockId).join(" | ")}. Output keys point1, point2, point3. Judge against this specific scenario and recipient; do not score a different exam task.`
    : mockId === "a1-mock-03"
    ? "Content points: 6 points — 2 for inviting Anna to eat at the learner's home (invitation), 2 for specifying a Saturday or Sunday and a time (when), 2 for asking Anna to bring a dessert or drinks (bring). An informal German greeting and closing are required. Accept any sensible weekend day and clock time."
    : mockId === "a1-mock-02"
      ? "Content points: 6 points — 2 each for inviting Markus (invitation), specifying a day/time/address (when_where), and asking him to bring something (bring). Accept any sensible chosen day, time, address and item. Use informal register with Markus."
      : "Content points: 6 points — 2 for each of the three canonical task points, in order. Output keys registration, next_course_start, price represent points 1, 2, 3 respectively.",
  "Message structure: 3 points — greeting 1, closing 1, name 1.",
  "A1 language control: 4 points — simple understandable sentences/questions, basic word order and vocabulary. Meaning matters more than perfection.",
  "A1 appropriateness: 2 points — reasonably simple A1 production, not unnecessarily elaborate.",
  "",
  mockTaskPrompt("A1", "writing", undefined, mockId),
  "Return JSON only, no markdown, using exactly this shape:",
  JSON.stringify({
    score: 0,
    maxScore: 15,
    level_mismatch: false,
    content: a1KombiWritingPoints(mockId) ? {point1:0,point2:0,point3:0} : mockId === "a1-mock-03" ? { invitation: 0, when: 0, bring: 0 } : mockId === "a1-mock-02" ? { invitation: 0, when_where: 0, bring: 0 } : { registration: 0, next_course_start: 0, price: 0 },
    structure: {
      greeting: 0,
      closing: 0,
      name: 0
    },
    a1_language_score: 0,
    a1_fit_score: 0,
    feedback_en: "Short English feedback.",
    corrections: [
      {
        original_de: "Short student phrase if needed.",
        corrected_de: "Short corrected German phrase.",
        explanation_en: "Brief English explanation."
      }
    ]
  }),
  "",
  `Student email:\n${String(text || "").trim()}`,
].join("\n");

const placementPrompt = ({ answers, targetLevel }) => {
  const formattedAnswers = answers
    .map((item, idx) => `Answer ${idx + 1} (${item.taskType || "custom"}): ${item.text}`)
    .join("\n");

  return (
    "You are an expert German examiner. Estimate the CEFR level (A1–C1) from the answers provided. " +
    `If a target level is given, comment on readiness for ${targetLevel || "their next"} exam. ` +
    "Return a short rationale, confidence 0–1, and one next drill suggestion."
  ).concat("\n\n", formattedAnswers);
};

async function findStudentByCodeOrEmail({ studentCode, email }) {
  const db = admin.firestore();

  if (studentCode) {
    const normalizedCode = String(studentCode || "").trim();
    const candidates = Array.from(
      new Set([normalizedCode, normalizedCode.toLowerCase(), normalizedCode.toUpperCase()])
    ).filter(Boolean);

    for (const code of candidates) {
      const docRef = db.collection("students").doc(code);
      const docSnap = await docRef.get();
      if (docSnap.exists) return { ref: docRef, snap: docSnap };
    }

    const lookupFields = ["studentCode", "studentcode", "uid"];
    for (const field of lookupFields) {
      const querySnap = await db.collection("students").where(field, "in", candidates).limit(1).get();
      if (!querySnap.empty) {
        const doc = querySnap.docs[0];
        return { ref: doc.ref, snap: doc };
      }
    }
  }

  if (email) {
    const rawEmail = String(email || "").trim();
    const normalizedEmail = rawEmail.toLowerCase();
    const candidates = Array.from(new Set([normalizedEmail, rawEmail])).filter(Boolean);
    const querySnap = await db.collection("students").where("email", "in", candidates).limit(1).get();
    if (!querySnap.empty) {
      const doc = querySnap.docs[0];
      return { ref: doc.ref, snap: doc };
    }
  }

  return null;
}

const normalizeCefrLevel = (rawLevel, fallback = "A1") => {
  const normalizedLevel = String(rawLevel || "")
    .trim()
    .toUpperCase();
  return ["A1", "A2", "B1", "B2", "C1"].includes(normalizedLevel) ? normalizedLevel : fallback;
};

async function resolveStudentLevelForUser({ uid, fallbackLevel = "A1" }) {
  if (!uid) return normalizeCefrLevel(fallbackLevel);
  try {
    const db = admin.firestore();
    const snapshot = await db.collection("students").where("uid", "==", uid).limit(1).get();
    if (snapshot.empty) return normalizeCefrLevel(fallbackLevel);
    const student = snapshot.docs[0]?.data() || {};
    const primary = String(student.program || "german").trim().toLowerCase();
    if (primary === "swahili" && student.secondaryProgram === "german") {
      return normalizeCefrLevel(student.coursePlacements?.german?.level);
    }
    return normalizeCefrLevel(student.level, normalizeCefrLevel(fallbackLevel));
  } catch (error) {
    log.warn("student.level.lookup.failed", { uid, errorMessage: error?.message || "unknown" });
    return normalizeCefrLevel(fallbackLevel);
  }
}

/**
 * =========================
 * PAYSTACK: INITIALIZE
 * =========================
 */
app.post("/paystack/initialize", async (req, res) => {
  const requestLog = createLogger({ scope: "paystack_initialize", requestId: req.requestId });

  try {
    const authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const secret = process.env.PAYSTACK_SECRET;
    if (!secret) return res.status(500).json({ error: "PAYSTACK_SECRET is missing" });

    const db = getFirestoreSafe();
    if (!db) return res.status(500).json({ error: "Firestore not available" });

    const body = req.body || {};
    const studentCode = String(body.studentCode || body.student_code || body.studentcode || "").trim();
    const redirectUrl = typeof body.redirectUrl === "string" ? body.redirectUrl : "";
    const amountGhs = Number(body.amount);

    if (!studentCode) return res.status(400).json({ error: "Missing studentCode" });
    if (!Number.isFinite(amountGhs) || amountGhs <= 0) return res.status(400).json({ error: "Invalid amount" });

    const studentRef = db.collection("students").doc(studentCode);
    const snap = await studentRef.get();
    if (!snap.exists) return res.status(404).json({ error: "Student not found" });

    const student = snap.data() || {};
    const studentEmail = student?.email ? String(student.email).toLowerCase() : null;
    const authedEmail = authedUser?.email ? String(authedUser.email).toLowerCase() : null;

    // Ownership check: must be same uid OR same email
    if (student?.uid !== authedUser.uid && studentEmail && authedEmail !== studentEmail) {
      return res.status(403).json({ error: "Not authorized for this student" });
    }

    const tuitionFee = Math.max(Number(student.tuitionFee || 0), 0);
    const paidSoFar = Math.max(Number(student.initialPaymentAmount || 0), 0);

    const balanceDue = Number.isFinite(Number(student.balanceDue))
      ? Math.max(Number(student.balanceDue), 0)
      : Math.max(tuitionFee - paidSoFar, 0);

    if (balanceDue <= 0) return res.status(400).json({ error: "No balance due" });

    if (amountGhs > balanceDue * (1 + PAYSTACK_OVERPAY_TOLERANCE_RATE)) {
      return res.status(400).json({ error: "Amount exceeds balance" });
    }

    const amountRounded = Math.round(amountGhs * 100) / 100;

    // Minimum installment unless final balance
    const isFinalPayment = Math.abs(amountRounded - balanceDue) < 0.5;
    if (amountRounded < PAYSTACK_MIN_INSTALLMENT_GHS && !isFinalPayment) {
      return res.status(400).json({
        error: `Minimum payment is GH₵${PAYSTACK_MIN_INSTALLMENT_GHS} (or pay the remaining balance).`,
      });
    }

    const payEmail = studentEmail || authedEmail;
    if (!payEmail) return res.status(400).json({ error: "Missing student email" });

    const metadata = {
      studentCode,
      student_code: studentCode,
      level: student.level || "",
      name: student.name || "",
      phone: student.phone || "",
      emergencyContactPhone: student.emergencyContactPhone || "",
      tuitionFee,
      paidSoFar,
      balanceBefore: balanceDue,
      amountRequested: amountRounded,
      planAfterPayment: paidSoFar + amountRounded >= tuitionFee ? "6-month" : "1-month",
    };

    const custom_fields = [
      { display_name: "Student code", variable_name: "student_code", value: studentCode },
      { display_name: "Paid so far", variable_name: "paid_so_far", value: `GH₵${paidSoFar}` },
      { display_name: "Balance before", variable_name: "balance_before", value: `GH₵${balanceDue}` },
      { display_name: "This payment", variable_name: "payment_now", value: `GH₵${amountRounded}` },
      { display_name: "Plan after payment", variable_name: "plan_after", value: metadata.planAfterPayment },
    ];

    const initializePayload = {
      email: payEmail,
      amount: Math.round(amountRounded * 100), // pesewas
      currency: String(student.tuitionCurrency || DEFAULT_TUITION_CURRENCY).toUpperCase(),
      callback_url: redirectUrl || undefined,
      metadata: { ...metadata, custom_fields },
    };

    const paystackRes = await fetch("https://api.paystack.co/transaction/initialize", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(initializePayload),
    });

    const paystackJson = await paystackRes.json().catch(() => ({}));
    if (!paystackRes.ok || !paystackJson?.status) {
      requestLog.error("paystack.initialize.failed", {
        httpStatus: paystackRes.status,
        body: paystackJson,
      });
      return res.status(502).json({
        error: "Failed to initialize Paystack",
        details: paystackJson?.message,
      });
    }

    const authorizationUrl = paystackJson?.data?.authorization_url || "";
    const reference = paystackJson?.data?.reference || "";

    // IMPORTANT: Do NOT store authorization_url (single-use / expires).
    await studentRef.set(
      {
        paymentIntentAmount: amountRounded,
        paystackReference: reference,
        lastPaymentInitAt: admin.firestore.FieldValue.serverTimestamp(),
        updated_at: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    await db.collection("paystackInitRequests").doc(reference || crypto.randomUUID()).set(
      {
        studentCode,
        email: payEmail,
        amount: amountRounded,
        balanceBefore: balanceDue,
        tuitionFee,
        reference,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    // Frontend will redirect to this
    return res.json({ ok: true, authorization_url: authorizationUrl, reference });
  } catch (err) {
    requestLog.error("paystack.initialize.error", { errorMessage: err?.message, stack: err?.stack });
    return res.status(500).json({ error: "Could not initialize payment" });
  }
});

/**
 * =========================
 * PAYSTACK: WEBHOOK
 * =========================
 */
app.post("/paystack/webhook", async (req, res) => {
  let dedupeRef;
  const webhookLog = createLogger({ scope: "paystack_webhook", requestId: req.requestId });

  try {
    const secret = process.env.PAYSTACK_SECRET;
    if (!secret) {
      webhookLog.error("paystack.webhook.missing_secret");
      incrementCounter("webhook_errors", "missing_secret");
      return res.status(500).json({ error: "PAYSTACK_SECRET is missing" });
    }

    const signature = req.headers["x-paystack-signature"];
    if (!signature) {
      incrementCounter("webhook_errors", "missing_signature");
      return res.status(400).json({ error: "Missing Paystack signature" });
    }

    const raw = req.rawBody || Buffer.from(JSON.stringify(req.body || {}));
    const computed = crypto.createHmac("sha512", secret).update(raw).digest("hex");

    // safer compare
    if (!safeEqualHex(computed, signature)) {
      incrementCounter("webhook_errors", "invalid_signature");
      return res.status(401).json({ error: "Invalid signature" });
    }

    const payload = req.body || {};
    const { event, data } = payload;

    if (event !== "charge.success") {
      incrementCounter("webhook_ignored", event || "unknown");
      return res.json({ status: "ignored", event });
    }

    const voice = require("./live/prepaid.cjs");
    if (voice.isVoicePayment(data)) {
      const outcome = await voice.settle(admin.firestore(), data);
      return res.status(outcome.status === "rejected" ? 400 : 200).json(outcome);
    }

    const reference = data?.reference ? String(data.reference) : "";
    if (!reference) return res.status(400).json({ error: "Missing Paystack reference" });

    const payloadHash = crypto.createHash("sha256").update(raw).digest("hex");
    const db = admin.firestore();

    const studentCode =
      data?.metadata?.studentCode ||
      data?.metadata?.student_code ||
      data?.metadata?.studentcode ||
      null;

    const email = data?.customer?.email ? String(data.customer.email).toLowerCase() : "";
    const amountPaid = Number(data?.amount || 0) / 100;

    // Dedup by reference
    dedupeRef = db.collection("paystackWebhookEvents").doc(reference);
    let alreadyProcessed = false;

    await db.runTransaction(async (tx) => {
      const existing = await tx.get(dedupeRef);
      if (existing.exists) {
        alreadyProcessed = true;
        return;
      }

      tx.set(dedupeRef, {
        reference,
        event,
        signature,
        payloadHash,
        studentCode: studentCode || "",
        email,
        amount: amountPaid,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
    });

    if (alreadyProcessed) {
      incrementCounter("webhook_duplicates", "paystack");
      return res.json({ status: "duplicate", reference });
    }

    const markRejected = async (reason, extra = {}) => {
      incrementCounter("webhook_rejected", reason);
      webhookLog.warn("paystack.webhook.rejected", { reference, reason, ...extra });

      await dedupeRef.set(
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

    const match = await findStudentByCodeOrEmail({ studentCode, email });

    if (!match) {
      webhookLog.warn("paystack.webhook.no_match", { studentCode, email });
      incrementCounter("webhook_no_match", "paystack");

      await dedupeRef.set(
        { status: "no-match", handledAt: admin.firestore.FieldValue.serverTimestamp() },
        { merge: true }
      );

      return res.status(202).json({ status: "no-match" });
    }

    const { ref, snap } = match;
    const studentData = snap.data() || {};

    const priorPaid = Number(studentData.initialPaymentAmount || 0);
    const tuitionFee = Number(studentData.tuitionFee || 0);

    const priorBalanceDue = Number.isFinite(Number(studentData.balanceDue))
      ? Math.max(Number(studentData.balanceDue), 0)
      : tuitionFee
        ? Math.max(tuitionFee - Math.max(priorPaid, 0), 0)
        : 0;

    const expectedCurrency = String(studentData.tuitionCurrency || DEFAULT_TUITION_CURRENCY).toUpperCase();
    const payloadCurrency = String(data?.currency || "").toUpperCase();

    const paidAtRaw =
      data?.paid_at ||
      data?.paidAt ||
      data?.transaction_date ||
      data?.created_at ||
      data?.createdAt;

    const paidAtMs = paidAtRaw ? Date.parse(paidAtRaw) : NaN;

    if (!payloadCurrency || payloadCurrency !== expectedCurrency) {
      return markRejected("currency_mismatch", { payloadCurrency, expectedCurrency });
    }

    if (!Number.isFinite(amountPaid) || amountPaid < PAYSTACK_MIN_PAYMENT_FLOOR) {
      return markRejected("invalid_amount", { amountPaid });
    }

    // Minimum installment unless final balance
    const isFinalPayment = priorBalanceDue > 0 && Math.abs(amountPaid - priorBalanceDue) < 0.5;
    if (amountPaid < PAYSTACK_MIN_INSTALLMENT_GHS && !isFinalPayment) {
      return markRejected("below_min_installment", { amountPaid, priorBalanceDue });
    }

    if (!Number.isFinite(paidAtMs)) {
      return markRejected("missing_timestamp", { paidAtRaw });
    }

    const ageMinutes = (Date.now() - paidAtMs) / (1000 * 60);
    if (ageMinutes > PAYSTACK_MAX_EVENT_AGE_MINUTES) {
      return markRejected("stale_event", { ageMinutes, paidAtRaw });
    }

    const projectedPaid = priorPaid + amountPaid;

    if (tuitionFee > 0) {
      const allowedCeiling = tuitionFee * (1 + PAYSTACK_OVERPAY_TOLERANCE_RATE);
      if (projectedPaid > allowedCeiling) {
        return markRejected("overpay_exceeds_tolerance", {
          projectedPaid,
          tuitionFee,
          allowedCeiling,
        });
      }
    }

    const totalPaid = projectedPaid;
    const balanceDue = tuitionFee ? Math.max(tuitionFee - totalPaid, 0) : null;
    const paymentStatus = tuitionFee && totalPaid < tuitionFee ? "partial" : "paid";

    /**
     * Contract rule:
     * - Any successful partial payment grants at least 1-month access.
     * - Fully clearing tuition grants 6-month access.
     *
     * Merge rule for level-up during active contract:
     * - If contractMergeMode === "append_after_active_contract", start the new contract
     *   at upgradeCarryoverUntil (or current contract end) so the learner does not lose time.
     */
    const now = new Date();

    const existingStart = studentData.contractStart ? new Date(studentData.contractStart) : null;
    const existingEnd = studentData.contractEnd ? new Date(studentData.contractEnd) : null;
    const carryoverUntil = studentData.upgradeCarryoverUntil
      ? new Date(studentData.upgradeCarryoverUntil)
      : null;

    const startIsValid = existingStart && !Number.isNaN(existingStart.getTime());
    const endIsValid = existingEnd && !Number.isNaN(existingEnd.getTime());
    const carryoverIsValid = carryoverUntil && !Number.isNaN(carryoverUntil.getTime());

    const contractWasActive = endIsValid && existingEnd > now;
    const mergeMode = String(studentData.contractMergeMode || "").toLowerCase();
    const shouldAppendAfterActiveContract =
      mergeMode === "append_after_active_contract" && (contractWasActive || carryoverIsValid);

    const targetMonths = paymentStatus === "paid" ? 6 : 1;
    const currentMonths = Number(studentData.contractTermMonths || 0);

    let contractStartDate;
    let finalMonths;
    let contractEndDate;

    if (shouldAppendAfterActiveContract) {
      const appendStartCandidate = [carryoverIsValid ? carryoverUntil : null, endIsValid ? existingEnd : null]
        .filter(Boolean)
        .sort((a, b) => b.getTime() - a.getTime())[0];

      contractStartDate = appendStartCandidate && appendStartCandidate > now ? appendStartCandidate : now;
      finalMonths = targetMonths;
      contractEndDate = addMonths(contractStartDate, finalMonths);
    } else {
      contractStartDate = contractWasActive && startIsValid ? existingStart : now;

      // Keep the bigger access (never reduce)
      finalMonths = Math.max(currentMonths, targetMonths);

      const proposedEnd = addMonths(contractStartDate, finalMonths);

      // If they already had a later end date, preserve it
      contractEndDate = endIsValid && existingEnd > proposedEnd ? existingEnd : proposedEnd;
    }

    const queuedUpgradeLevel = String(studentData.upgradeToLevel || "").toUpperCase();
    const hasQueuedUpgrade = Boolean(queuedUpgradeLevel);
    const shouldApplyQueuedUpgrade = hasQueuedUpgrade && paymentStatus === "paid";

    const updates = {
      initialPaymentAmount: totalPaid,
      balanceDue,
      paymentStatus,
      contractStart: contractStartDate.toISOString(),
      contractEnd: contractEndDate ? contractEndDate.toISOString() : "",
      contractTermMonths: finalMonths,
      status: "Active",
      paystackReference: data?.reference || studentData.paystackReference || "",
      level: shouldApplyQueuedUpgrade ? queuedUpgradeLevel : studentData.level,
      className: shouldApplyQueuedUpgrade ? "" : studentData.className,
      // clear one-time level-up queue fields only when fully paid.
      contractMergeMode: shouldApplyQueuedUpgrade ? "" : studentData.contractMergeMode || "",
      upgradeCarryoverUntil: shouldApplyQueuedUpgrade ? "" : studentData.upgradeCarryoverUntil || "",
      upgradeFromLevel: shouldApplyQueuedUpgrade ? "" : studentData.upgradeFromLevel || "",
      upgradeToLevel: shouldApplyQueuedUpgrade ? "" : studentData.upgradeToLevel || "",
      upgradeQueuedAt: shouldApplyQueuedUpgrade ? "" : studentData.upgradeQueuedAt || "",
      upgradeSnapshot: shouldApplyQueuedUpgrade ? admin.firestore.FieldValue.delete() : studentData.upgradeSnapshot || null,
      updated_at: admin.firestore.FieldValue.serverTimestamp(),
    };

    await ref.set(updates, { merge: true });

    const mergedStudent = { ...studentData, ...updates };
    await appendStudentToStudentsSheetSafely(mergedStudent);

    await dedupeRef.set(
      {
        status: "handled",
        handledAt: admin.firestore.FieldValue.serverTimestamp(),
        studentId: ref.id,
        paymentStatus,
        balanceDue,
        contractTermMonths: finalMonths,
      },
      { merge: true }
    );

    incrementCounter("webhook_handled", paymentStatus || "handled");
    webhookLog.info("paystack.webhook.success", {
      reference,
      studentId: ref.id,
      paymentStatus,
      balanceDue,
      contractTermMonths: finalMonths,
    });

    return res.json({ status: "synced", paymentStatus, balanceDue, contractTermMonths: finalMonths });
  } catch (err) {
    incrementCounter("webhook_errors", "processing_error");
    webhookLog.error("paystack.webhook.error", {
      errorMessage: err?.message || "unknown",
      stack: err?.stack,
    });

    try {
      if (dedupeRef) {
        await dedupeRef.set(
          {
            status: "error",
            errorMessage: err?.message || "unknown",
            handledAt: admin.firestore.FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
      }
    } catch (dedupeErr) {
      console.warn("Failed to update dedupe record", dedupeErr?.message || dedupeErr);
    }

    return res.status(500).json({ error: "Failed to process webhook" });
  }
});


const buildImprovedDraftContext = ({ latestDraftText, latestFeedback, revisedDraftText }) => {
  const parts = ["Current draft to mark:", revisedDraftText];

  if (latestDraftText) {
    parts.push("", "Previous draft:", latestDraftText);
  }

  if (latestFeedback) {
    parts.push("", "Previous AI feedback:", latestFeedback);
  }

  return parts.join("\n");
};

const parseJSONResponse = (raw = "", fallback = {}) => {
  const text = String(raw || "").trim();
  if (!text) return fallback;

  try {
    return JSON.parse(text);
  } catch (err) {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start < 0 || end <= start) return fallback;
    try {
      return JSON.parse(text.slice(start, end + 1));
    } catch (innerErr) {
      return fallback;
    }
  }
};

const getDominanceAlert = ({ distribution = {}, total = 0, level = "A1", promptType = "unknown" }) => {
  if (!total) return null;
  const entries = Object.entries(distribution);
  if (!entries.length) return null;
  const [score, count] = entries.sort((a, b) => Number(b[1]) - Number(a[1]))[0];
  const ratio = count / total;
  if (ratio < 0.6 || total < 20) return null;
  return {
    level,
    promptType,
    dominantScore: Number(score),
    ratio: Number(ratio.toFixed(3)),
    total,
  };
};

const clampNumber = (value, min, max) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return min;
  return Math.min(max, Math.max(min, numeric));
};

const extractWritingScoreFromText = (raw = "") => {
  const text = String(raw || "");
  const patterns = [
    /score\s*:\s*(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/i,
    /score\s*:\s*(\d+(?:\.\d+)?)\s*\//i,
    /(\d+(?:\.\d+)?)\s*out\s+of\s+(\d+(?:\.\d+)?)/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (!match) continue;
    const score = Number(match[1]);
    const max = match[2] ? Number(match[2]) : 25;
    if (Number.isFinite(score) && Number.isFinite(max) && max > 0) {
      return Math.round(clampNumber((score / max) * 25, 0, 25));
    }
  }

  return null;
};

const normalizeShortStringArray = (value = [], limit = 5) =>
  (Array.isArray(value) ? value : [])
    .map((item) => String(item || "").trim())
    .filter(Boolean)
    .slice(0, limit);

const { sanitizeWritingCorrections, normalizeTaskPoints } = require("./writingFeedbackNormalization");

const rubricCriterionFromScore = (score) => clampNumber(Math.round(Number(score || 0) / 5), 0, 5);

const normalizeWritingInsights = ({ parsed = {}, feedback = "", promptType = "unknown", source = "backend" }) => {
  const extractedScore = extractWritingScoreFromText(feedback);
  const parsedScore = Number.isFinite(Number(parsed?.score)) ? Number(parsed.score) : null;
  const rubricScore = Number.isFinite(Number(parsed?.rubric?.overall)) ? Number(parsed.rubric.overall) : null;
  const scoreCandidate = parsedScore > 0 ? parsedScore : (rubricScore > 0 ? rubricScore : (extractedScore ?? parsedScore ?? rubricScore ?? 0));
  const score = Math.round(clampNumber(scoreCandidate, 0, 25));
  const fallbackCriterion = rubricCriterionFromScore(score);
  const rubric = {
    task: Math.round(clampNumber(parsed?.rubric?.task ?? fallbackCriterion, 0, 5)),
    coherence: Math.round(clampNumber(parsed?.rubric?.coherence ?? fallbackCriterion, 0, 5)),
    grammar: Math.round(clampNumber(parsed?.rubric?.grammar ?? fallbackCriterion, 0, 5)),
    lexis: Math.round(clampNumber(parsed?.rubric?.lexis ?? fallbackCriterion, 0, 5)),
    overall: score,
    maxScore: 25,
    source,
  };
  const strengths = normalizeShortStringArray(parsed?.strengths, 5);
  const mainIssues = normalizeShortStringArray(parsed?.mainIssues, 5);
  const nextTask = String(parsed?.nextTask || parsed?.simplifiedFeedback?.nextAction || "Fix the top mistakes and submit one improved draft.").trim();
  const corrections = sanitizeWritingCorrections(parsed?.corrections);

  return {
    score,
    maxScore: 25,
    rubric,
    summary: String(parsed?.summary || "").trim(),
    strengths,
    mainIssues,
    corrections,
    improvedVersion: String(parsed?.improvedVersion || "").trim(),
    optionalImprovements: normalizeShortStringArray(parsed?.optionalImprovements, 12),
    taskPoints: normalizeTaskPoints(parsed?.taskPoints),
    nextTask,
    simplifiedFeedback: {
      topFixes: corrections.map((item) => `${item.wrong} → ${item.correct}${item.reason ? ` — ${item.reason}` : ""}`),
      strengths,
      nextAction: nextTask,
    },
    trend: parsed?.trend || null,
    promptType: parsed?.promptType || promptType,
    feedbackBody: String(feedback || ""),
  };
};

const buildFallbackWritingInsights = ({ feedback = "", estimatedScore = null, promptType = "unknown" }) => {
  const score = estimatedScore ?? extractWritingScoreFromText(feedback) ?? 0;
  return normalizeWritingInsights({
    parsed: {
      score,
      summary: score > 0 ? `Score extracted from feedback: ${score}/25.` : "Feedback could not be parsed safely.",
      strengths: [],
      mainIssues: [],
      corrections: [],
      nextTask: "Fix the top mistakes and submit one improved draft.",
    },
    feedback,
    promptType,
    source: "heuristic",
  });
};

const WRITING_MARK_TOKEN_BUDGET = 1200;

const deriveWritingInsights = async ({ feedback, promptType = "unknown" }) => {
  const fallback = buildFallbackWritingInsights({ feedback, promptType });
  try {
    const parsed = parseJSONResponse(feedback, null);
    if (!parsed || typeof parsed !== "object") {
      return fallback;
    }
    return normalizeWritingInsights({ parsed, feedback, promptType, source: "backend" });
  } catch (error) {
    console.warn("Failed to derive writing insights", error?.message || error);
    return fallback;
  }
};

const loadLatestCampusMarkContext = async ({ db, uid }) => {
  if (!db || !uid) return { latestDraftText: "", latestFeedback: "" };

  try {
    const snap = await db
      .collection("writingSubmissions")
      .where("uid", "==", uid)
      .where("submissionContext", "in", ["campus-mark", "campus-improved"])
      .orderBy("createdAt", "desc")
      .limit(1)
      .get();

    if (snap.empty) {
      return { latestDraftText: "", latestFeedback: "" };
    }

    const data = snap.docs[0].data() || {};
    return {
      latestDraftText: String(data.text || "").trim(),
      latestFeedback: String(data.feedback || "").trim(),
    };
  } catch (error) {
    console.warn("Failed to load latest campus mark context", error?.message || error);
    return { latestDraftText: "", latestFeedback: "" };
  }
};

/**
 * =========================
 * AI / WRITING ROUTES
 * =========================
 */
app.post("/writing/ideas", async (req, res) => {
  try {
    if (!ensureOpenAIConfigured(res)) return;

    const { level = "A2", messages = [], program } = req.body || {};
    const systemPrompt = getWritingIdeasPrompt({ level, program });

    const chatMessages = [
      { role: "system", content: systemPrompt },
      ...messages
        .filter((msg) => msg && msg.content)
        .map((msg) => ({
          role: msg.role === "assistant" ? "assistant" : "user",
          content: msg.content,
        })),
    ];

    const reply = await createChatCompletion(chatMessages, { max_tokens: 750 });
    res.json({ reply });
  } catch (err) {
    console.error("/writing/ideas error", err);
    res.status(500).json({ error: err.message || "Failed to get ideas" });
  }
});

app.post("/writing/mark", async (req, res) => {
  try {
    const {
      text,
      level = "A2",
      studentName = "Student",
      program,
      submissionContext,
      promptType = "letter",
      previousText,
      previousFeedback,
    } = req.body || {};

    if (!text || !String(text).trim()) {
      return res.status(400).json({ error: "Letter text is required" });
    }

    if (!ensureOpenAIConfigured(res)) return;

    const authedUser = await requireAuthenticatedUser(req, res, { allowGuest: true });
    if (!authedUser) return;

    const db = getFirestoreSafe();
    const trimmedText = String(text).trim();
    const trimmedPreviousText = String(previousText || "").trim();
    const trimmedPreviousFeedback = String(previousFeedback || "").trim();

    let latestDraftText = trimmedPreviousText;
    let latestFeedback = trimmedPreviousFeedback;

    if (submissionContext === "campus-improved" && (!latestDraftText || !latestFeedback)) {
      const loaded = await loadLatestCampusMarkContext({ db, uid: authedUser.uid });
      latestDraftText = latestDraftText || loaded.latestDraftText;
      latestFeedback = latestFeedback || loaded.latestFeedback;
    }

    const userContent =
      submissionContext === "campus-improved"
        ? buildImprovedDraftContext({
            latestDraftText,
            latestFeedback,
            revisedDraftText: trimmedText,
          })
        : trimmedText;

    const selectedTask = resolvePracticeTask("writing", req.body?.taskId, level, req.body?.taskContext);
    const revisionContext = referenceContext({
      level, program, uid: authedUser.uid, isGuest: authedUser.isGuest, request: req.body?.referenceBank,
    });
    const systemPrompt = markPrompt({ schreibenLevel: level, studentName, program, submissionContext }) +
      (selectedTask ? "\n" + assessmentTaskPrompt(selectedTask) : "\nNo catalog task supplied: assess language only; do not invent task requirements or claim full task completion.");
    const messages = [
      { role: "system", content: systemPrompt + (revisionContext ? referenceInstruction(revisionContext) : "") },
      { role: "user", content: userContent },
    ];

    const reply = await createChatCompletion(messages, {
      temperature: 0.1,
      max_tokens: WRITING_MARK_TOKEN_BUDGET + (revisionContext ? REFERENCE_EXTRA_TOKENS : 0),
    });
    const { feedback, appendix } = revisionContext ? splitReferenceAppendix(reply) : { feedback: reply };
    const writingInsights = await deriveWritingInsights({
      feedback,
      draftText: trimmedText,
      level,
      firstDraft: submissionContext === "campus-improved" ? latestDraftText : "",
      promptType,
    });

    const referenceMaterials = normalizeReferenceAppendix({
      appendix, context: revisionContext, draft: trimmedText, corrections: writingInsights?.corrections,
    });

    let submissionSaved = false;
    let submissionId = null;

    if (db) {
      let scoreAlertTriggered = false;
      const docRef = await db.collection("writingSubmissions").add({
        uid: authedUser.uid || null,
        email: authedUser.email ? String(authedUser.email).toLowerCase() : null,
        studentName,
        level,
        program: program || null,
        submissionContext: submissionContext || null,
        promptType: promptType || "letter",
        text: trimmedText,
        feedback,
        score: writingInsights?.score ?? writingInsights?.rubric?.overall ?? 0,
        maxScore: 25,
        rubric: writingInsights?.rubric || null,
        corrections: writingInsights?.corrections || [],
        structuredFeedback: writingInsights || null,
        source: "mark-tab",
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      });
      submissionSaved = true;
      submissionId = docRef.id;

      const overallScore = Number(writingInsights?.rubric?.overall || 0);
      const statsRef = db.collection("writingScoreStats").doc(`${String(level || "A1").toUpperCase()}_${String(promptType || "unknown").toLowerCase()}`);
      await db.runTransaction(async (tx) => {
        const snap = await tx.get(statsRef);
        const current = snap.exists ? snap.data() || {} : {};
        const distribution = { ...(current.distribution || {}) };
        distribution[overallScore] = Number(distribution[overallScore] || 0) + 1;
        const total = Number(current.total || 0) + 1;
        const alert = getDominanceAlert({ distribution, total, level, promptType });
        if (alert) {
          scoreAlertTriggered = true;
        }
        tx.set(
          statsRef,
          {
            level: String(level || "A1").toUpperCase(),
            promptType: String(promptType || "unknown").toLowerCase(),
            total,
            distribution,
            updatedAt: admin.firestore.FieldValue.serverTimestamp(),
            lastAlert: alert
              ? {
                  ...alert,
                  createdAt: admin.firestore.FieldValue.serverTimestamp(),
                }
              : null,
          },
          { merge: true }
        );
      });
      if (scoreAlertTriggered) {
        incrementCounter("writing_score_alert", `${String(level || "A1").toUpperCase()}_${String(promptType || "unknown").toLowerCase()}`);
      }

    }

    await auditAIRequest({
      route: "/writing/mark",
      uid: authedUser.uid,
      email: authedUser.email,
      success: true,
      metadata: {
        level,
        program: program || null,
        submissionSaved,
        submissionId,
      },
    });

    res.json({
      feedback,
      score: writingInsights?.score ?? writingInsights?.rubric?.overall ?? 0,
      maxScore: 25,
      rubric: writingInsights?.rubric || null,
      summary: writingInsights?.summary || "",
      strengths: writingInsights?.strengths || [],
      mainIssues: writingInsights?.mainIssues || [],
      corrections: writingInsights?.corrections || [],
      improvedVersion: writingInsights?.improvedVersion || "",
      optionalImprovements: writingInsights?.optionalImprovements || [],
      taskPoints: writingInsights?.taskPoints || [],
      nextTask: writingInsights?.nextTask || "",
      structuredFeedback: writingInsights || null,
      simplifiedFeedback: writingInsights?.simplifiedFeedback || null,
      trend: writingInsights?.trend || null,
      ...(referenceMaterials ? { referenceMaterials } : {}),
      submissionSaved,
      submissionId,
    });
  } catch (err) {
    console.error("/writing/mark error", err);
    res.status(err.status || 500).json({ code: err.code || null, error: err.message || "Failed to mark letter" });
  }
});

app.post("/discussion/correct", async (req, res) => {
  try {
    const { text, level = "A2" } = req.body || {};
    const input = String(text || "").trim();

    if (!input) return res.status(400).json({ error: "Text is required for correction" });

    if (!ensureOpenAIConfigured(res)) return;

    const messages = [
      {
        role: "system",
        content:
          "You are a concise German writing assistant for class discussions. " +
          "Return only the corrected German text. Preserve meaning, keep it short, and focus on grammar and spelling. " +
          `Target level: ${level}. If the input already looks correct, return it unchanged.`,
      },
      { role: "user", content: input },
    ];

    const corrected = await createChatCompletion(messages, { temperature: 0.2, max_tokens: 300 });
    return res.json({ corrected });
  } catch (err) {
    console.error("/discussion/correct error", err);
    return res.status(500).json({ error: err.message || "Failed to correct text" });
  }
});

app.post("/profile/biography/correct", async (req, res) => {
  try {
    const { text, level = "A2" } = req.body || {};
    const input = String(text || "").trim();

    if (!input) return res.status(400).json({ error: "Biography text is required" });

    if (!ensureOpenAIConfigured(res)) return;

    const messages = [
      {
        role: "system",
        content:
          "You polish short first-person biographies for classmates. " +
          "Keep the voice friendly, 3-4 sentences, and simple for German learners. " +
          `Target level: ${level}. Return only the improved biography text.`,
      },
      { role: "user", content: input },
    ];

    const corrected = await createChatCompletion(messages, { temperature: 0.25, max_tokens: 220 });
    return res.json({ corrected });
  } catch (err) {
    console.error("/profile/biography/correct error", err);
    return res.status(500).json({ error: err.message || "Failed to polish biography" });
  }
});

app.post("/grammar/ask", async (req, res) => {
  let authedUser;
  try {
    authedUser = await requireAuthenticatedUser(req, res);
    if (!authedUser) return;

    const {
      question,
      cleanedPrompt,
      level = "A2",
      studentId,
      program,
      responseLanguage = "de_only",
      responseMode = "short_exam",
      promptTemplate = "",
    } = req.body || {};
    const trimmedQuestion = String(question || "").trim();
    const trimmedCleanedPrompt = String(cleanedPrompt || "").trim();
    const trimmedStudentId = typeof studentId === "string" ? studentId.trim() : "";

    const validationError =
      validateString(trimmedQuestion, { required: true, maxLength: 400, label: "question" }) ||
      validateString(trimmedCleanedPrompt, { maxLength: 500, label: "cleanedPrompt" }) ||
      validateString(level, { maxLength: 10, label: "level" });

    if (validationError) return res.status(400).json({ error: validationError });
    if (!ensureOpenAIConfigured(res)) return;

    const quota = await enforceUserQuota({
      uid: authedUser.uid,
      category: "grammar",
      limit: DAILY_LIMITS.grammar,
    });

    if (!quota.allowed) {
      log.warn("quota.blocked", { route: "/grammar/ask", uid: authedUser.uid, category: "grammar" });
      return res.status(429).json({ error: "Daily grammar question limit reached" });
    }

    const validLanguageModes = ["de_only", "de_gloss", "en_support"];
    const validResponseModes = ["short_exam", "detailed", "correction_only"];
    const selectedResponseLanguage = validLanguageModes.includes(responseLanguage)
      ? responseLanguage
      : "de_only";
    const selectedResponseMode = validResponseModes.includes(responseMode)
      ? responseMode
      : "short_exam";

    const finalQuestion = trimmedCleanedPrompt || trimmedQuestion;

    const messages = [
      {
        role: "system",
        content: grammarPrompt({
          level,
          program,
          responseLanguage: selectedResponseLanguage,
          responseMode: selectedResponseMode,
        }),
      },
      { role: "user", content: finalQuestion },
    ];

    const answer = await createChatCompletion(messages, { temperature: 0.35, max_tokens: 450 });

    const db = getFirestoreSafe();
    const logEntry = {
      question: trimmedQuestion,
      cleanedPrompt: finalQuestion,
      level,
      responseLanguage: selectedResponseLanguage,
      responseMode: selectedResponseMode,
      promptTemplate: String(promptTemplate || "").trim(),
      source: "grammar-tab",
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    if (trimmedStudentId) logEntry.studentId = trimmedStudentId;
    if (authedUser?.uid) logEntry.uid = authedUser.uid;
    if (authedUser?.email) logEntry.email = String(authedUser.email).toLowerCase();

    if (db) {
      db.collection("grammarQuestions")
        .add(logEntry)
        .catch((logErr) => console.warn("Failed to log grammar question", logErr));
    }

    auditAIRequest({
      route: "/grammar/ask",
      uid: authedUser.uid,
      email: authedUser.email,
      metadata: {
        level,
        studentId: trimmedStudentId,
        quotaRemaining: quota.remaining,
        responseLanguage: selectedResponseLanguage,
        responseMode: selectedResponseMode,
      },
    });

    return res.json({
      answer,
      cleanedPrompt: finalQuestion,
      responseLanguage: selectedResponseLanguage,
      responseMode: selectedResponseMode,
      quotaRemaining: quota.remaining,
    });
  } catch (err) {
    console.error("/grammar/ask error", err);
    auditAIRequest({
      route: "/grammar/ask",
      uid: authedUser?.uid,
      email: authedUser?.email,
      success: false,
    });
    return res.status(500).json({ error: err.message || "Failed to answer grammar question" });
  }
});

app.get("/student", async (req, res) => {
  try {
    const authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const studentCode = String(req.query.studentCode || "").trim();
    if (!studentCode) return res.status(400).json({ error: "studentCode is required" });

    const doc = await admin.firestore().collection("students").doc(studentCode).get();
    if (!doc.exists) return res.status(404).json({ error: "Student not found" });

    const student = doc.data() || {};
    const { password: _hiddenPassword, ...safeStudent } = student;

    return res.json({ id: doc.id, ...safeStudent });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "Failed to fetch student" });
  }
});

app.post("/legacy/login", async (req, res) => {
  try {
    const { email, password, studentCode } = req.body || {};
    const normalizedEmail = String(email || "").trim().toLowerCase();
    const providedPassword = typeof password === "string" ? password : "";
    const normalizedStudentCode = String(studentCode || "").trim();

    if (!providedPassword || (!normalizedEmail && !normalizedStudentCode)) {
      return res.status(400).json({ error: "email or studentCode with password is required" });
    }

    let snapshot;

    if (normalizedStudentCode) {
      snapshot = await admin.firestore().collection("students").doc(normalizedStudentCode).get();
    }

    if (!snapshot || !snapshot.exists) {
      const query = await admin
        .firestore()
        .collection("students")
        .where("email", "==", normalizedEmail)
        .limit(1)
        .get();
      snapshot = query.docs[0];
    }

    if (!snapshot || !snapshot.exists) return res.status(404).json({ error: "Student not found" });

    const student = snapshot.data() || {};
    const hashedPassword = student.password;

    if (!hashedPassword) {
      return res.status(400).json({ error: "Account has no password; please contact support." });
    }

    const isValid = await bcrypt.compare(providedPassword, hashedPassword);
    if (!isValid) return res.status(401).json({ error: "Invalid credentials" });

    const { password: _hiddenPassword, ...studentSafe } = student;
    return res.json({ id: snapshot.id, ...studentSafe });
  } catch (e) {
    console.error("/legacy/login error", e);
    return res.status(500).json({ error: "Failed to authenticate student" });
  }
});

app.get("/scores", async (req, res) => {
  try {
    const studentCode = String(req.query.studentCode || "").trim();
    if (!studentCode) return res.status(400).json({ error: "studentCode is required" });

    const rows = await loadScoresModule()(studentCode);
    return res.json({ studentCode, rows });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: "Failed to fetch scores" });
  }
});

// --- Results history from published sheet (filtered per student) ---
const normalizeHeaderKey = (header = "") =>
  String(header || "")
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, "")
    .replace(/[()]/g, "");

const parseCsv = (text) => {
  const rows = [];
  let currentCell = "";
  let currentRow = [];
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];

    if (char === "\"") {
      if (inQuotes && next === "\"") {
        currentCell += "\"";
        i += 1;
        continue;
      }
      inQuotes = !inQuotes;
      continue;
    }

    if (char === "," && !inQuotes) {
      currentRow.push(currentCell);
      currentCell = "";
      continue;
    }

    if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") i += 1;
      currentRow.push(currentCell);
      rows.push(currentRow);
      currentRow = [];
      currentCell = "";
      continue;
    }

    currentCell += char;
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell);
    rows.push(currentRow);
  }

  return rows
    .map((row) => row.map((cell) => String(cell || "").trim()))
    .filter((row) => row.some((cell) => cell.length > 0));
};

const findIndexByHeader = (headers, candidates) => {
  const normalizedHeaders = headers.map(normalizeHeaderKey);
  const normalizedCandidates = candidates.map(normalizeHeaderKey);
  return normalizedHeaders.findIndex((h) => normalizedCandidates.includes(h));
};

const safeLower = (v) => String(v || "").trim().toLowerCase();

app.get("/results/history", async (req, res) => {
  const requestLog = createLogger({ scope: "results_history", requestId: req.requestId });

  try {
    const authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const publishedCsvUrl = process.env.RESULTS_SHEET_PUBLISHED_CSV_URL;
    if (!publishedCsvUrl) {
      return res.status(500).json({ error: "RESULTS_SHEET_PUBLISHED_CSV_URL is missing" });
    }

    const requestedStudentCode = String(req.query.studentCode || "").trim();
    if (!requestedStudentCode) {
      return res.status(400).json({ error: "studentCode is required" });
    }

    // Ownership check: caller must match student by uid or email
    const db = getFirestoreSafe();
    if (!db) return res.status(500).json({ error: "Firestore not available" });

    const studentRef = db.collection("students").doc(requestedStudentCode);
    const snap = await studentRef.get();
    if (!snap.exists) return res.status(404).json({ error: "Student not found" });

    const student = snap.data() || {};
    const studentEmail = student?.email ? String(student.email).toLowerCase() : null;
    const authedEmail = authedUser?.email ? String(authedUser.email).toLowerCase() : null;

    if (student?.uid !== authedUser.uid && studentEmail && authedEmail !== studentEmail) {
      return res.status(403).json({ error: "Not authorized for this student" });
    }

    // Fetch the published CSV server-side (students will not see the URL)
    const csvRes = await fetch(publishedCsvUrl, { method: "GET" });
    if (!csvRes.ok) {
      requestLog.error("results.sheet.fetch_failed", { status: csvRes.status });
      return res.status(502).json({ error: "Failed to fetch results sheet" });
    }

    const csvText = await csvRes.text();
    const rows = parseCsv(csvText);
    if (!rows.length) return res.json({ studentCode: requestedStudentCode, rows: [] });

    const headerRow = rows[0];

    const idx = {
      assignment: findIndexByHeader(headerRow, ["assignment", "task", "title"]),
      level: findIndexByHeader(headerRow, ["level", "cefr", "lvl"]),
      name: findIndexByHeader(headerRow, ["name"]),
      studentcode: findIndexByHeader(headerRow, ["studentcode", "student code"]),
      uid: findIndexByHeader(headerRow, ["uid"]),
      email: findIndexByHeader(headerRow, ["email"]),
      score: findIndexByHeader(headerRow, ["score", "mark", "marks"]),
      comments: findIndexByHeader(headerRow, ["comments", "feedback", "comment"]),
      link: findIndexByHeader(headerRow, ["link", "url"]),
      date: findIndexByHeader(headerRow, ["date", "createdat", "created_at", "timestamp", "time"]),
    };

    const get = (row, i) => (i >= 0 && i < row.length ? String(row[i] || "").trim() : "");

    const targetCode = requestedStudentCode;
    const targetUid = String(student?.uid || "").trim();
    const targetEmail = String(student?.email || "").trim();

    const filtered = rows.slice(1).filter((row) => {
      const rowCode = get(row, idx.studentcode);
      const rowUid = get(row, idx.uid);
      const rowEmail = get(row, idx.email);

      if (rowCode && rowCode.trim() === targetCode) return true;
      if (rowUid && targetUid && rowUid.trim() === targetUid) return true;
      if (rowEmail && targetEmail && safeLower(rowEmail) === safeLower(targetEmail)) return true;

      return false;
    });

    const mapped = filtered.map((row, n) => ({
      id: `${targetCode}-${n + 1}`,
      assignment: get(row, idx.assignment) || "Feedback",
      level: get(row, idx.level) || "",
      name: get(row, idx.name) || "",
      studentcode: get(row, idx.studentcode) || targetCode,
      score: get(row, idx.score) || "",
      comments: get(row, idx.comments) || "",
      link: get(row, idx.link) || "",
      date: get(row, idx.date) || "",
    }));

    return res.json({ studentCode: requestedStudentCode, rows: mapped });
  } catch (err) {
    requestLog.error("results.history.error", { errorMessage: err?.message, stack: err?.stack });
    return res.status(500).json({ error: "Failed to load results history" });
  }
});

app.post("/writing/a1-mock-score", async (req, res) => {
  let authedUser;
  let pendingQuotaDate = "";
  const refundFailedMarking = async () => {
    if (!pendingQuotaDate || !authedUser?.uid) return;
    const date = pendingQuotaDate;
    pendingQuotaDate = ""; // at most one refund per request
    try {
      await refundFailedMockWritingQuota({ uid: authedUser.uid, date });
    } catch (quotaError) {
      console.error("Unable to refund failed A1 mock writing quota", quotaError);
    }
  };
  try {
    authedUser = await requireAuthenticatedUser(req, res);
    if (!authedUser) return;

    const formValues = req.body?.formValues && typeof req.body.formValues === "object"
      ? req.body.formValues
      : {};
    const text = String(req.body?.text || "").trim().slice(0, 5000);
    const attemptId = String(req.body?.attemptId || "").trim().slice(0, 120);
    const mockId = await resolveA1MarkingSet({ db: getFirestoreSafe(), uid: authedUser.uid, attemptId, mockId: req.body?.mockId || "a1-mock-01" });

    if (!ensureOpenAIConfigured(res)) return;

    const form = a1KombiMarkingSets[mockId] ? scoreA1KombiForm(mockId, formValues) : mockId === "a1-mock-03" ? scoreA1Mock3Form(formValues) : mockId === "a1-mock-02" ? scoreA1Mock2Form(formValues) : scoreA1MockWritingForm(formValues);
    let letter;

    if (!text) {
      letter = {
        score: 0,
        maxScore: 15,
        level_mismatch: false,
        content: mockId === "a1-mock-03" ? { invitation: 0, when: 0, bring: 0 } : mockId === "a1-mock-02" ? { invitation: 0, when_where: 0, bring: 0 } : { registration: 0, next_course_start: 0, price: 0 },
        structure: { greeting: 0, closing: 0, name: 0 },
        a1_language_score: 0,
        a1_fit_score: 0,
        feedback_en: "No email was submitted. Write a short A1 email that answers all three content points.",
        corrections: [],
      };
    } else {
      const quota = await enforceUserQuota({
        uid: authedUser.uid,
        category: "grammar",
        limit: DAILY_LIMITS.grammar,
      });
      if (!quota.allowed) {
        return res.status(429).json({
          error: "Daily writing analysis limit reached",
          code: "WRITING_QUOTA_REACHED",
        });
      }

      pendingQuotaDate = quota.date;

      const reply = await createMockAssessment(
        [
          { role: "system", content: a1MockWritingScorePrompt({ text, mockId }) },
          { role: "user", content: "Return the strict A1 mock writing result as JSON only." },
        ],
        { temperature: 0.1, max_tokens: 1500, response_format: { type: "json_object" } },
      );

      const cleanedReply = String(reply || "")
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/i, "");

      try {
        letter = JSON.parse(cleanedReply);
      } catch (_error) {
        await refundFailedMarking();
        return res.status(502).json({
          error: "Falowen could not read the writing assessment safely. Please try marking again.",
          code: "INVALID_WRITING_ASSESSMENT",
        });
      }

      letter.score = Math.max(0, Math.min(15, Number(letter?.score) || 0));
      letter.maxScore = 15;
      letter.level_mismatch = Boolean(letter?.level_mismatch);
      letter.feedback_en = String(letter?.feedback_en || "").trim();
      letter.corrections = Array.isArray(letter?.corrections) ? letter.corrections : [];
    }

    const score = Math.max(0, Math.min(25, Number(form.score || 0) + Number(letter.score || 0)));
    const result = {
      score,
      maxScore: 25,
      passed: score >= 15,
      form,
      letter,
      submittedText: text,
    };

    if (attemptId) {
      const db = getFirestoreSafe();
      if (!db) {
        return res.status(503).json({ error: "Mock exam storage is unavailable." });
      }
      try {
        await persistVerifiedA1MockSection({
          db,
          admin,
          uid: authedUser.uid,
          attemptId,
          section: "schreiben",
          score,
          source: "/writing/a1-mock-score",
        });
        // The verified score is committed first. An audit-write failure must never
        // change a student's grade or trigger a second AI scoring request.
        try {
          await require("./mockWritingAudit").saveMockWritingReview({
            db, level: "A1", uid: authedUser.uid, attemptId,
            answers: { formValues, text }, result: result,
            source: "/writing/a1-mock-score",
          });
        } catch (auditError) {
          console.error("Could not save A1 mock Schreiben audit", auditError);
        }
      } catch (verificationError) {
        const code = String(verificationError?.code || "");
        const statusCode =
          code === "A1_MOCK_ATTEMPT_NOT_FOUND"
            ? 404
            : code === "A1_MOCK_ATTEMPT_FORBIDDEN"
              ? 403
              : code === "A1_MOCK_ALREADY_COMPLETED"
                ? 409
                : 500;
        return res.status(statusCode).json({
          error: verificationError?.message || "Could not verify the Schreiben result for this mock attempt.",
          code: code || "A1_MOCK_SCHREIBEN_VERIFY_FAILED",
        });
      }
    }

    auditAIRequest({
      route: "/writing/a1-mock-score",
      uid: authedUser.uid,
      email: authedUser.email,
      metadata: {
        score,
        formScore: form.score,
        letterScore: letter.score,
        levelMismatch: Boolean(letter.level_mismatch),
      },
    });

    pendingQuotaDate = "";
    return res.json({ result });
  } catch (err) {
    console.error("/writing/a1-mock-score error", err);
    await refundFailedMarking();
    auditAIRequest({
      route: "/writing/a1-mock-score",
      uid: authedUser?.uid,
      email: authedUser?.email,
      success: false,
    });
    return res.status(err?.status || (err?.code === "MOCK_MARKING_UNAVAILABLE" ? 503 : 500)).json({ code: err?.code || null, error: err.message || "Failed to score the A1 writing mock." });
  }
});

const parseA2MockRequiredPointFlags = (value, { required = true } = {}) => {
  if (!required && (value === null || value === undefined)) return null;
  if (
    !Array.isArray(value) ||
    value.length !== 3 ||
    !value.every((entry) => typeof entry === "boolean")
  ) {
    const error = new Error(
      "Falowen returned malformed A2 writing task-completion data. Please try marking again.",
    );
    error.code = "INVALID_A2_WRITING_TASK_FLAGS";
    throw error;
  }
  return value;
};

const capA2MockWritingScoreForTaskCompletion = ({
  rawScore = 0,
  maxScore = 0,
  requiredPointsMet = null,
  missingCaps = [],
  responsePresent = true,
  formatCap = null,
} = {}) => {
  if (!responsePresent) return 0;
  let score = Math.max(0, Math.min(Number(maxScore) || 0, Number(rawScore) || 0));
  const flags = parseA2MockRequiredPointFlags(requiredPointsMet);

  const missingCount = flags.filter((met) => !met).length;
  if (missingCount > 0) {
    const cap = Number(missingCaps[missingCount - 1]);
    if (Number.isFinite(cap)) score = Math.min(score, cap);
  }

  if (formatCap !== null && formatCap !== undefined) {
    const numericFormatCap = Number(formatCap);
    if (Number.isFinite(numericFormatCap)) {
      score = Math.min(score, numericFormatCap);
    }
  }

  return Number(score.toFixed(1));
};

app.post("/writing/a2-mock-score", async (req, res) => {
  let authedUser;
  let pendingQuotaDate = "";
  const refundFailedMarking = async () => {
    if (!pendingQuotaDate || !authedUser?.uid) return;
    const date = pendingQuotaDate;
    pendingQuotaDate = ""; // at most one refund per request
    try {
      await refundFailedMockWritingQuota({ uid: authedUser.uid, date });
    } catch (quotaError) {
      console.error("Unable to refund failed A2 mock writing quota", quotaError);
    }
  };
  try {
    authedUser = await requireAuthenticatedUser(req, res);
    if (!authedUser) return;

    const sms = String(req.body?.sms || "").trim().slice(0, 4000);
    const email = String(req.body?.email || "").trim().slice(0, 6000);
    const attemptId = String(req.body?.attemptId || "").trim().slice(0, 120);
    const mockId = String(req.body?.mockId || "a2-mock-01");
    if (!["a2-mock-01", "a2-mock-02", "a2-mock-03", "a2-mock-04", "a2-mock-05", "a2-mock-06", "a2-mock-07", "a2-mock-08"].includes(mockId)) return res.status(400).json({error: "Unknown A2 mock."});
    if (attemptId) {
      const db = getFirestoreSafe();
      if (!db) return res.status(503).json({error:"Mock exam storage is unavailable."});
      const snap = await db.collection("a2MockExamUsers").doc(authedUser.uid).collection("attempts").doc(attemptId).get();
      if (!snap.exists || snap.data()?.mockId !== mockId) {
        return res.status(409).json({code:"A2_MOCK_ATTEMPT_MISMATCH",error:"The writing attempt belongs to another A2 mock."});
      }
      // Save any existing verified mark without another OpenAI request.
      const existing = snap.data()?.verifiedSections?.schreiben;
      if (!existing?.verified && snap.data()?.writingTutorReview?.status === "pending") return res.status(409).json({code:"MOCK_TUTOR_REVIEW_PENDING",error:"Your writing is with a tutor."});
      if (existing?.verified && Number.isFinite(Number(existing.score))) {
        return res.json({result:{...(snap.data()?.writingTutorReview?.status === "published" ? snap.data()?.writingReview?.marking || {} : {}),score:Number(existing.score),maxScore:25,verified:true,reused:true}});
      }
    }

    let result;
    if (!sms && !email) {
      result = {
        score: 0,
        maxScore: 25,
        passed: false,
        level_mismatch: false,
        overall_feedback_en: "No writing response was submitted.",
        parts: {
          teil1: { score: 0, maxScore: 10, feedback_en: "No SMS was submitted.", corrections: [] },
          teil2: { score: 0, maxScore: 15, feedback_en: "No email was submitted.", corrections: [] },
        },
      };
    } else {
      if (!ensureOpenAIConfigured(res)) return;
      const quota = await enforceUserQuota({
        uid: authedUser.uid,
        category: "grammar",
        limit: DAILY_LIMITS.grammar,
      });
      if (!quota.allowed) {
        return res.status(429).json({
          error: "Daily writing analysis limit reached",
          code: "WRITING_QUOTA_REACHED",
        });
      }

      pendingQuotaDate = quota.date;

      const reply = await createMockAssessment(
        [
          { role: "system", content: a2MockWritingScorePrompt({ sms, email, mockId }) },
          { role: "user", content: "Return the strict A2 mock writing result as JSON only." },
        ],
        { temperature: 0.1, max_tokens: 2200, response_format: { type: "json_object" } },
        { partKeys: ["teil1", "teil2"], pointCounts: { teil1: 3, teil2: 3 }, formatPart: "teil2",
          prepareResult: (assessment) => canonicalizeA2WritingAssessment(assessment, { sms, email }),
          validateResult: (assessment) => validateA2WritingEvidence(assessment, { sms, email }) },
      );

      const cleanedReply = String(reply || "")
        .trim()
        .replace(/^\`\`\`(?:json)?\s*/i, "")
        .replace(/\s*\`\`\`$/i, "");

      try {
        result = JSON.parse(cleanedReply);
      } catch (_error) {
        await refundFailedMarking();
        return res.status(502).json({
          error: "Falowen could not read the A2 writing assessment safely. Please try marking again.",
          code: "INVALID_A2_WRITING_ASSESSMENT",
        });
      }

      let teil1Flags = null;
      let teil2Flags = null;
      let teil2GreetingOk = true;
      let teil2ClosingOk = true;

      try {
        teil1Flags = parseA2MockRequiredPointFlags(
          result?.parts?.teil1?.required_points_met,
          { required: Boolean(sms) },
        );
        teil2Flags = parseA2MockRequiredPointFlags(
          result?.parts?.teil2?.required_points_met,
          { required: Boolean(email) },
        );

        if (email) {
          if (
            typeof result?.parts?.teil2?.greeting_ok !== "boolean" ||
            typeof result?.parts?.teil2?.closing_ok !== "boolean"
          ) {
            const formatError = new Error(
              "Falowen returned malformed A2 writing format data. Please try marking again.",
            );
            formatError.code = "INVALID_A2_WRITING_FORMAT_FLAGS";
            throw formatError;
          }
          teil2GreetingOk = result.parts.teil2.greeting_ok;
          teil2ClosingOk = result.parts.teil2.closing_ok;
        }
      } catch (validationError) {
        await refundFailedMarking();
        return res.status(502).json({
          error:
            validationError?.message ||
            "Falowen could not validate the A2 writing assessment safely. Please try marking again.",
          code: validationError?.code || "INVALID_A2_WRITING_ASSESSMENT",
        });
      }

      const teil2FormatCap = !teil2GreetingOk && !teil2ClosingOk ? 13 : null;

      const teil1Score = capA2MockWritingScoreForTaskCompletion({
        rawScore: result?.parts?.teil1?.score,
        maxScore: 10,
        requiredPointsMet: teil1Flags,
        missingCaps: [7, 4, 1],
        responsePresent: Boolean(sms),
      });
      const teil2Score = capA2MockWritingScoreForTaskCompletion({
        rawScore: result?.parts?.teil2?.score,
        maxScore: 15,
        requiredPointsMet: teil2Flags,
        missingCaps: [11, 7, 3],
        responsePresent: Boolean(email),
        formatCap: teil2FormatCap,
      });
      const score = Math.max(0, Math.min(25, Number((teil1Score + teil2Score).toFixed(1))));
      result = {
        ...result,
        score,
        maxScore: 25,
        passed: score >= 15,
        level_mismatch: Boolean(result?.level_mismatch),
        parts: {
          ...(result?.parts || {}),
          teil1: {
            ...(result?.parts?.teil1 || {}),
            score: teil1Score,
            maxScore: 10,
            corrections: Array.isArray(result?.parts?.teil1?.corrections)
              ? result.parts.teil1.corrections
              : [],
          },
          teil2: {
            ...(result?.parts?.teil2 || {}),
            score: teil2Score,
            maxScore: 15,
            corrections: Array.isArray(result?.parts?.teil2?.corrections)
              ? result.parts.teil2.corrections
              : [],
          },
        },
        submittedSms: sms,
        submittedEmail: email,
      };
    }

    if (attemptId) {
      const db = getFirestoreSafe();
      if (!db) return res.status(503).json({ error: "Mock exam storage is unavailable." });
      try {
        const verifiedWriting = await persistVerifiedA2MockSection({
          db,
          admin,
          uid: authedUser.uid,
          attemptId,
          section: "schreiben",
          score: Number(result?.score || 0),
          source: "/writing/a2-mock-score",
          mockId,
        });
        if (verifiedWriting?.source === "tutor" || Number(verifiedWriting?.score) !== Number(result?.score)) {
          const latest = await db.collection("a2MockExamUsers").doc(authedUser.uid).collection("attempts").doc(attemptId).get();
          pendingQuotaDate = "";
          return res.json({result:{...(latest.data()?.writingReview?.marking || {}),score:Number(verifiedWriting.score),maxScore:25,verified:true,reused:true}});
        }
        // The verified score is committed first. An audit-write failure must never
        // change a student's grade or trigger a second AI scoring request.
        try {
          await require("./mockWritingAudit").saveMockWritingReview({
            db, level: "A2", uid: authedUser.uid, attemptId,
            answers: { sms, email }, result: result,
            source: "/writing/a2-mock-score",
          });
        } catch (auditError) {
          console.error("Could not save A2 mock Schreiben audit", auditError);
        }
      } catch (verificationError) {
        const code = String(verificationError?.code || "");
        if (code === "MOCK_TUTOR_REVIEW_PENDING") {await refundFailedMarking();return res.status(409).json({code,error:"Your writing is with a tutor."});}
        const statusCode =
          code === "A2_MOCK_ATTEMPT_NOT_FOUND"
            ? 404
            : code === "A2_MOCK_ATTEMPT_FORBIDDEN"
              ? 403
              : code === "A2_MOCK_ALREADY_COMPLETED"
                ? 409
                : 500;
        return res.status(statusCode).json({
          error: verificationError?.message || "Could not verify the Schreiben result for this A2 mock attempt.",
          code: code || "A2_MOCK_SCHREIBEN_VERIFY_FAILED",
        });
      }
    }

    auditAIRequest({
      route: "/writing/a2-mock-score",
      uid: authedUser.uid,
      email: authedUser.email,
      metadata: {
        score: Number(result?.score || 0),
        teil1: Number(result?.parts?.teil1?.score || 0),
        teil2: Number(result?.parts?.teil2?.score || 0),
      },
    });

    pendingQuotaDate = "";
    return res.json({ result });
  } catch (err) {
    console.error("/writing/a2-mock-score error", err);
    await refundFailedMarking();
    if (err?.code === "MOCK_MARKING_UNAVAILABLE" && authedUser?.uid &&
        String(req.body?.mockId || "a2-mock-01") === "a2-mock-01" && req.body?.attemptId) {
      try {
        const db = getFirestoreSafe();
        if (db && await require("./mockWritingTutorFallback").enqueueA2Writing({db,admin,uid:authedUser.uid,
          attemptId:String(req.body.attemptId).trim().slice(0,120),answers:{sms:String(req.body?.sms || "").trim().slice(0,4000),email:String(req.body?.email || "").trim().slice(0,6000)}})) {
          return res.status(409).json({code:"MOCK_TUTOR_REVIEW_PENDING",error:"Your writing has been sent to a tutor."});
        }
      } catch (queueError) {
        console.error("A2 tutor handoff failed",queueError?.code || queueError?.status || "unknown");
      }
    }
    auditAIRequest({
      route: "/writing/a2-mock-score",
      uid: authedUser?.uid,
      email: authedUser?.email,
      success: false,
    });
    return res.status(err?.code === "MOCK_MARKING_UNAVAILABLE" ? 503 : 500).json({ code: err?.code || null, error: err.message || "Failed to score the A2 writing mock." });
  }
});

const {validateB1Mock2Teil3Rubric,normalizedB1Mock2Teil3Score}=require("./b1Mock2WritingRubric");

app.post("/writing/b1-mock-score", async (req, res) => {
  let authedUser;
  let pendingQuotaDate = "";
  const refundFailedMarking = async () => {
    if (!pendingQuotaDate || !authedUser?.uid) return;
    const date = pendingQuotaDate;
    pendingQuotaDate = ""; // at most one refund per request
    try {
      await refundFailedMockWritingQuota({ uid: authedUser.uid, date });
    } catch (quotaError) {
      console.error("Unable to refund failed B1 mock writing quota", quotaError);
    }
  };
  try {
    authedUser = await requireAuthenticatedUser(req, res);
    if (!authedUser) return;

    const teil1 = String(req.body?.teil1 || "").trim().slice(0, 8000);
    const teil2 = String(req.body?.teil2 || "").trim().slice(0, 8000);
    const teil3 = String(req.body?.teil3 || "").trim().slice(0, 6000);
    const attemptId = String(req.body?.attemptId || "").trim().slice(0, 120);
    const mockId=String(req.body?.mockId || "b1-mock-01");
    if (!["b1-mock-01","b1-mock-02","b1-mock-03","b1-mock-04"].includes(mockId)) return res.status(400).json({error:"Unsupported B1 mock"});
    
    

    let result;
    if (!teil1 && !teil2 && !teil3) {
      result = {
        score: 0,
        maxScore: 25,
        passed: false,
        level_mismatch: false,
        overall_feedback_en: "No writing response was submitted.",
        parts: {
          teil1: { score: 0, maxScore: 10, feedback_en: "No response was submitted.", corrections: [] },
          teil2: { score: 0, maxScore: 10, feedback_en: "No response was submitted.", corrections: [] },
          teil3: { score: 0, maxScore: 5, feedback_en: "No response was submitted.", corrections: [] },
        },
      };
    } else {
      if (!ensureOpenAIConfigured(res)) return;
      const quota = await enforceUserQuota({
        uid: authedUser.uid,
        category: "grammar",
        limit: DAILY_LIMITS.grammar,
      });
      if (!quota.allowed) {
        return res.status(429).json({
          error: "Daily writing analysis limit reached",
          code: "WRITING_QUOTA_REACHED",
        });
      }

      pendingQuotaDate = quota.date;

      const reply = await createMockAssessment(
        [
          { role: "system", content: b1MockWritingScorePrompt({ teil1, teil2, teil3, mockId }) },
          { role: "user", content: "Return the strict B1 mock writing result as JSON only." },
        ],
        { temperature: 0.1, max_tokens: 2200, response_format: { type: "json_object" } },
        {
           partKeys: ["teil1", "teil2", "teil3"],
           pointCounts: { teil1: 3, teil2: 3, teil3: 3 },
           validateResult: !["b1-mock-02","b1-mock-04"].includes(mockId) ? undefined : validateB1Mock2Teil3Rubric,
         },
      );
      const cleanedReply = String(reply || "")
        .trim()
        .replace(/^\`\`\`(?:json)?\s*/i, "")
        .replace(/\s*\`\`\`$/i, "");

      try {
        result = JSON.parse(cleanedReply);
      } catch (_error) {
        await refundFailedMarking();
        return res.status(502).json({
          error: "Falowen could not read the B1 writing assessment safely. Please try marking again.",
          code: "INVALID_B1_WRITING_ASSESSMENT",
        });
      }

      const caps = { teil1: 10, teil2: 10, teil3: 5 };
      Object.entries(caps).forEach(([key, maxScore]) => {
        const part = result?.parts?.[key] || {};
        const rawFlags = Array.isArray(part.required_points_met) ? part.required_points_met.slice(0, 3) : [];
        const flags = [0, 1, 2].map((index) => rawFlags[index] === true);
        const missing = flags.filter((value) => !value).length;
        const missingCaps = maxScore === 5 ? [4, 2, 0.5] : [7, 4, 1];
        const rubric=(mockId==="b1-mock-02" || mockId==="b1-mock-04") && key==="teil3" ? part.rubric_scores : null;
        const rubricScore=rubric
          ? normalizedB1Mock2Teil3Score(rubric)
          : Number(part.score);
        const rawScore = Math.max(0, Math.min(maxScore, rubricScore || 0));
        const cappedScore = missing ? Math.min(rawScore, missingCaps[Math.min(missing, 3) - 1]) : rawScore;
        result.parts = result.parts || {};
        result.parts[key] = {
          ...part,
          score: Number(cappedScore.toFixed(1)),
          maxScore,
          required_points_met: flags,
          corrections: Array.isArray(part.corrections) ? part.corrections : [],
        };
      });

      const numericScore = Number(
        (Number(result.parts.teil1.score || 0) +
          Number(result.parts.teil2.score || 0) +
          Number(result.parts.teil3.score || 0)).toFixed(1),
      );
      result.score = Math.max(0, Math.min(25, numericScore));
      result.maxScore = 25;
      result.passed = result.score >= 15;
      result.level_mismatch = Boolean(result?.level_mismatch);
      result.submittedTeil1 = teil1;
      result.submittedTeil2 = teil2;
      result.submittedTeil3 = teil3;
    }

    if (attemptId) {
      const db = getFirestoreSafe();
      if (!db) return res.status(503).json({ error: "Mock exam storage is unavailable." });
      try {
        await persistVerifiedB1MockSection({
          db,
          admin,
          uid: authedUser.uid,
          attemptId,
          mockId,
          section: "schreiben",
          score: Number(result?.score || 0),
          source: "/writing/b1-mock-score",
        });
        // The verified score is committed first. An audit-write failure must never
        // change a student's grade or trigger a second AI scoring request.
        try {
          await require("./mockWritingAudit").saveMockWritingReview({
            db, level: "B1", uid: authedUser.uid, attemptId,
            answers: { teil1, teil2, teil3 }, result: result,
            source: "/writing/b1-mock-score",
          });
        } catch (auditError) {
          console.error("Could not save B1 mock Schreiben audit", auditError);
        }
      } catch (verificationError) {
        const code = String(verificationError?.code || "");
        const statusCode =
          code === "B1_MOCK_ATTEMPT_NOT_FOUND" ? 404 :
          code === "B1_MOCK_ATTEMPT_FORBIDDEN" ? 403 :
          code === "B1_MOCK_ALREADY_COMPLETED" ? 409 : 500;
        return res.status(statusCode).json({
          error: verificationError?.message || "Could not verify the Schreiben result for this B1 mock attempt.",
          code: code || "B1_MOCK_SCHREIBEN_VERIFY_FAILED",
        });
      }
    }

    auditAIRequest({
      route: "/writing/b1-mock-score",
      uid: authedUser.uid,
      email: authedUser.email,
      metadata: { score: Number(result?.score || 0) },
    });
    pendingQuotaDate = "";
    return res.json({ result });
  } catch (err) {
    console.error("/writing/b1-mock-score error", err);
    await refundFailedMarking();
    auditAIRequest({
      route: "/writing/b1-mock-score",
      uid: authedUser?.uid,
      email: authedUser?.email,
      success: false,
    });
    return res.status(err?.code === "MOCK_MARKING_UNAVAILABLE" ? 503 : 500).json({ code: err?.code || null, error: err.message || "Failed to score the B1 writing mock." });
  }
});

app.post("/writing/b2-mock-score", async (req, res) => {
  let authedUser;
  let pendingQuotaDate = "";
  const refundFailedMarking = async () => {
    if (!pendingQuotaDate || !authedUser?.uid) return;
    const date = pendingQuotaDate;
    pendingQuotaDate = ""; // at most one refund per request
    try {
      await refundFailedMockWritingQuota({ uid: authedUser.uid, date });
    } catch (quotaError) {
      console.error("Unable to refund failed B2 mock writing quota", quotaError);
    }
  };
  try {
    authedUser = await requireAuthenticatedUser(req, res);
    if (!authedUser) return;

    const teil1 = String(req.body?.teil1 || "").trim().slice(0, 12000);
    const teil2 = String(req.body?.teil2 || "").trim().slice(0, 9000);

    let result;
    if (!teil1 && !teil2) {
      result = {
        score: 0,
        maxScore: 25,
        passed: false,
        level_mismatch: false,
        overall_feedback_en: "No writing response was submitted.",
        parts: {
          teil1: { score: 0, maxScore: 15, feedback_en: "No response was submitted.", corrections: [] },
          teil2: { score: 0, maxScore: 10, feedback_en: "No response was submitted.", corrections: [] },
        },
      };
    } else {
      if (!ensureOpenAIConfigured(res)) return;
      const quota = await enforceUserQuota({
        uid: authedUser.uid,
        category: "grammar",
        limit: DAILY_LIMITS.grammar,
      });
      if (!quota.allowed) {
        return res.status(429).json({
          error: "Daily writing analysis limit reached",
          code: "WRITING_QUOTA_REACHED",
        });
      }

      pendingQuotaDate = quota.date;

      const reply = await createMockAssessment(
        [
          { role: "system", content: b2MockWritingScorePrompt({ teil1, teil2 }) },
          { role: "user", content: "Return the strict B2 mock writing result as JSON only." },
        ],
        { temperature: 0.1, max_tokens: 2200, response_format: { type: "json_object" } },
        { partKeys: ["teil1", "teil2"], pointCounts: { teil1: 4, teil2: 4 } },
      );
      const cleanedReply = String(reply || "")
        .trim()
        .replace(/^\`\`\`(?:json)?\s*/i, "")
        .replace(/\s*\`\`\`$/i, "");

      try {
        result = JSON.parse(cleanedReply);
      } catch (_error) {
        await refundFailedMarking();
        return res.status(502).json({
          error: "Falowen could not read the B2 writing assessment safely. Please try marking again.",
          code: "INVALID_B2_WRITING_ASSESSMENT",
        });
      }

      const caps = {
        teil1: { maxScore: 15, missingCaps: [11, 7, 4, 1] },
        teil2: { maxScore: 10, missingCaps: [7, 4, 2, 0.5] },
      };
      Object.entries(caps).forEach(([key, policy]) => {
        const part = result?.parts?.[key] || {};
        const rawFlags = Array.isArray(part.required_points_met) ? part.required_points_met.slice(0, 4) : [];
        const flags = [0, 1, 2, 3].map((index) => rawFlags[index] === true);
        const missing = flags.filter((value) => !value).length;
        const rawScore = Math.max(0, Math.min(policy.maxScore, Number(part.score) || 0));
        const cappedScore = missing
          ? Math.min(rawScore, policy.missingCaps[Math.min(missing, 4) - 1])
          : rawScore;

        result.parts = result.parts || {};
        result.parts[key] = {
          ...part,
          score: Number(cappedScore.toFixed(1)),
          maxScore: policy.maxScore,
          required_points_met: flags,
          corrections: Array.isArray(part.corrections) ? part.corrections : [],
        };
      });

      result.score = Number(
        Math.max(
          0,
          Math.min(
            25,
            Number(result.parts.teil1.score || 0) + Number(result.parts.teil2.score || 0),
          ),
        ).toFixed(1),
      );
      result.maxScore = 25;
      result.passed = result.score >= 15;
      result.level_mismatch = Boolean(result?.level_mismatch);
      result.submittedTeil1 = teil1;
      result.submittedTeil2 = teil2;
    }

    auditAIRequest({
      route: "/writing/b2-mock-score",
      uid: authedUser.uid,
      email: authedUser.email,
      metadata: { score: Number(result?.score || 0) },
    });
    pendingQuotaDate = "";
    return res.json({ result });
  } catch (err) {
    console.error("/writing/b2-mock-score error", err);
    await refundFailedMarking();
    auditAIRequest({
      route: "/writing/b2-mock-score",
      uid: authedUser?.uid,
      email: authedUser?.email,
      success: false,
    });
    return res.status(err?.code === "MOCK_MARKING_UNAVAILABLE" ? 503 : 500).json({ code: err?.code || null, error: err.message || "Failed to score the B2 writing mock." });
  }
});

const FINAL_MOCK_SECTION_RANK = Object.freeze({
  intro: 0,
  lesen: 1,
  hoeren: 2,
  schreiben: 3,
  sprechen: 4,
  result: 5,
});

const shouldIgnoreStaleFinalMockProgress = ({ existing = {}, section = "", state = {} } = {}) => {
  const existingSection = String(existing.section || existing.state?.stage || "intro").trim();
  const incomingSection = String(section || state?.stage || "intro").trim();
  const existingRank = Number(FINAL_MOCK_SECTION_RANK[existingSection] ?? 0);
  const incomingRank = Number(FINAL_MOCK_SECTION_RANK[incomingSection] ?? 0);

  if (incomingRank < existingRank) return true;
  if (incomingRank > existingRank) return false;

  const existingSavedAt = Number(existing.state?.clientSavedAtMs || 0);
  const incomingSavedAt = Number(state?.clientSavedAtMs || 0);
  return existingSavedAt > 0 && incomingSavedAt > 0 && incomingSavedAt < existingSavedAt;
};

// Only authenticated students can update their own ungraded Mock 2 progress.
// This is an observation signal, never a marking or completion authority.
app.post("/internal/mock-progress", async (req, res) => {
  try {
    const identity = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!identity) return;
    if (req.body?.mockId !== "a2-mock-02") return res.status(400).json({ error: "Unsupported mock" });
    const validStages = ["intro", "lesen", "hoeren", "schreiben", "sprechen", "result"];
    const section = String(req.body?.section || "intro").toLowerCase();
    if (!validStages.includes(section)) return res.status(400).json({ error: "Invalid mock section" });
    const complete = ["lesen", "hoeren", "schreiben", "sprechen"]
      .filter(k => Array.isArray(req.body?.completedSections) && req.body.completedSections.includes(k));
    const deadline = Number(req.body?.sectionDeadlineMs);
    const maxFuture = Date.now() + 2 * 60 * 60 * 1000;
    const sectionDeadlineMs = Number.isFinite(deadline) && deadline > Date.now() - 60 * 60 * 1000 && deadline <= maxFuture
      ? deadline : null;
    const started = Number(req.body?.startedAtMs);
    const startedAt = Number.isFinite(started) && started > Date.now() - 7 * 24 * 60 * 60 * 1000 && started <= Date.now()
      ? new Date(started) : new Date();
    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Mock progress storage unavailable" });
    const completed = section === "result" && complete.length === 4;
    await db.collection("mockProgressMonitor").doc("A2_" + identity.uid).set({
      uid: identity.uid,
      email: String(identity.email || "").toLowerCase(),
      mockId: "a2-mock-02", section, completedSections: complete,
      status: completed ? "completed" : "in_progress",
      sectionDeadlineMs, startedAt, updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      ...(completed ? { completedAt: admin.firestore.FieldValue.serverTimestamp() } : {}),
    }, { merge: true });
    return res.json({ ok: true });
  } catch (error) {
    console.error("mock progress signal failed", error);
    return res.status(503).json({ error: "Could not update mock progress" });
  }
});

// Small section recovery for Mock 2 (A2) and B2; no drafts or speaking media.
app.post("/internal/mock-answer-backup", async (req, res) => {
  try {
    const identity = await requireAuthenticatedUser(req, res, {allowGuest:false});
    if (!identity) return;
    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({error:"Mock backup storage unavailable"});
    const {saveBackup} = require("./a2Mock2SectionBackup");
    const result = await saveBackup(db, admin, identity.uid, identity.email, req.body || {});
    res.set("Cache-Control", "no-store, private");
    return res.json({ok:true, ...result});
  } catch(error) {
    console.error("Mock backup failed", error?.code || error?.message);
    return res.status(error?.status || 503).json({error:error?.message || "Could not save completed section", code:error?.code || null});
  }
});

app.get("/internal/mock-answer-backup", async (req, res) => {
  try {
    const identity = await requireAuthenticatedUser(req, res, {allowGuest:false});
    if (!identity) return;
    const {COLLECTION, MOCKS, publicBackup} = require("./a2Mock2SectionBackup");
    const mockId = String(req.query?.mockId || "");
    if (!MOCKS.includes(mockId)) return res.status(400).json({error:"Unsupported mock"});
    const requestedUid = String(req.query?.uid || "").trim();
    const uid = requestedUid || identity.uid;
    if (uid !== identity.uid) {
      const {isAuthorizedMockMonitor} = require("./mockAttemptMonitor");
      if (!isAuthorizedMockMonitor(identity)) return res.status(403).json({error:"Staff access required"});
    }
    if (!/^[a-zA-Z0-9:_-]{1,128}$/.test(uid)) return res.status(400).json({error:"Invalid student identifier"});
    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({error:"Mock backup storage unavailable"});
    const snap = await db.collection(COLLECTION).doc(uid + ":" + mockId).get();
    res.set("Cache-Control", "no-store, private");
    return res.json({ok:true, exists:snap.exists, backup:snap.exists ? publicBackup(snap.data()) : null});
  } catch(error) {
    console.error("Mock backup read failed", error?.code || error?.message);
    return res.status(503).json({error:"Could not load mock answer backup"});
  }
});

// Server-owned monitor for authenticated Falowen staff. No student response data.
app.get("/internal/mock-attempts", async (req, res) => {
  try {
    const identity = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!identity) return;
    const { listMockAttempts, isAuthorizedMockMonitor } = require("./mockAttemptMonitor");
    if (!isAuthorizedMockMonitor(identity)) return res.status(403).json({ error: "Staff access required" });
    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Mock monitoring storage unavailable" });
    const data = await listMockAttempts(db);
    return res.json({ ok: true, ...data, checkedAt: new Date().toISOString() });
  } catch (error) {
    console.error("mock attempt monitor failed", error);
    return res.status(503).json({ error: "Could not load mock attempt monitoring" });
  }
});

app.get("/internal/mock-writing-review", async (req, res) => {
  try {
    const identity = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!identity) return;
    const { isAuthorizedMockMonitor } = require("./mockAttemptMonitor");
    if (!isAuthorizedMockMonitor(identity)) return res.status(403).json({ error: "Staff access required" });
    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Mock writing audit storage unavailable" });
    const { getMockWritingReview, parseReviewId } = require("./mockWritingAudit");
    const attempt = String(req.query?.attempt || "");
    if (!parseReviewId(attempt)) return res.status(400).json({ error: "Valid mock attempt identifier required" });
    const review = await getMockWritingReview(db, attempt);
    if (!review) return res.status(404).json({ error: "Mock attempt not found" });
    res.set("Cache-Control", "no-store");
    return res.json({ ok: true, review });
  } catch (err) {
    console.error("Staff mock writing review failed", err);
    return res.status(503).json({ error: "Could not load the mock writing review" });
  }
});

// Staff-only mock marking fallback. No polling or automatic AI retries.
const mockTutorFallback = require("./mockWritingTutorFallback");
const canReviewMockWriting = identity => Boolean(identity?.uid) &&
  (require("./mockAttemptMonitor").isAuthorizedMockMonitor(identity) ||
    (identity.staff === true && Array.isArray(identity.staffPages) && identity.staffPages.includes("marking"))) &&
  (!Array.isArray(identity.staffLanguages) || identity.staffLanguages.includes("german"));
app.get("/internal/mock-writing-tutor-queue", async (req,res) => {
  try {
    const identity = await requireAuthenticatedUser(req,res,{allowGuest:false});
    if (!identity) return;
    if (!canReviewMockWriting(identity)) return res.status(403).json({error:"German marking access required."});
    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({error:"Marking storage unavailable."});
    const snap = await db.collection(mockTutorFallback.QUEUE).where("status","==","pending").limit(50).get();
    const rows = snap.docs.map(doc => {const row=doc.data();return {id:doc.id,studentEmail:row.studentEmail,level:row.level,mockId:row.mockId,attemptId:row.attemptId};});
    res.set("Cache-Control","no-store");
    return res.json({rows,partial:snap.size===50});
  } catch (err) {return res.status(503).json({error:"Could not load pending mock marking."});}
});
app.get("/internal/mock-writing-tutor-item", async (req,res) => {
  try {
    const identity = await requireAuthenticatedUser(req,res,{allowGuest:false});
    if (!identity) return;
    if (!canReviewMockWriting(identity)) return res.status(403).json({error:"German marking access required."});
    const id=String(req.query?.id || "");
    if (!/^[a-f0-9]{64}$/.test(id)) return res.status(400).json({error:"Invalid review identifier."});
    const db=getFirestoreSafe();
    if (!db) return res.status(503).json({error:"Marking storage unavailable."});
    const snap=await db.collection(mockTutorFallback.QUEUE).doc(id).get();
    if (!snap.exists || snap.data().status!=="pending") return res.status(404).json({error:"Pending review not found."});
    const row=snap.data();
    const attempt=await db.collection("a2MockExamUsers").doc(row.uid).collection("attempts").doc(row.attemptId).get();
    const data=attempt.data() || {};
    res.set("Cache-Control","no-store");
    return res.json({id,studentEmail:row.studentEmail,mockId:row.mockId,answers:row.answers,
      task:mockTaskPrompt("A2","writing",undefined,row.mockId),
      ready:data.state?.stage==="result" && data.state?.completed===true && data.verifiedSections?.sprechen?.verified===true});
  } catch(err) {return res.status(503).json({error:"Could not load review."});}
});
app.post("/internal/mock-writing-tutor-publish", async (req,res) => {
  try {
    const identity=await requireAuthenticatedUser(req,res,{allowGuest:false});
    if (!identity) return;
    if (!canReviewMockWriting(identity)) return res.status(403).json({error:"German marking access required."});
    const db=getFirestoreSafe();
    if (!db) return res.status(503).json({error:"Marking storage unavailable."});
    const result=await mockTutorFallback.publishA2TutorGrade({db,admin,id:String(req.body?.id||""),identity,grade:req.body||{},findStudentProfile:findAuthedStudentProfile});
    return res.json(result);
  } catch(err) {return res.status(err?.status || (err?.code==="A2_MOCK_SECTION_NOT_VERIFIED"?409:503)).json({error:err?.status?err.message:"Could not publish the verified mock result."});}
});
app.post("/internal/mock-writing-tutor-recover", async (req,res) => {
  try {
    const identity=await requireAuthenticatedUser(req,res,{allowGuest:false});
    if (!identity) return;
    if (!canReviewMockWriting(identity)) return res.status(403).json({error:"German marking access required."});
    const parsed=require("./mockWritingAudit").parseReviewId(String(req.body?.attempt||""));
    if (!parsed || parsed.level!=="A2") return res.status(400).json({error:"Enter an A2 attempt identifier."});
    const db=getFirestoreSafe();
    if (!db) return res.status(503).json({error:"Marking storage unavailable."});
    const queued=await mockTutorFallback.enqueueA2Writing({db,admin,uid:parsed.uid,attemptId:parsed.attemptId,recover:true,reason:"staff_recovery"});
    return res.json({queued});
  } catch(err) {return res.status(err?.status||503).json({error:err?.status?err.message:"Could not recover the saved attempt."});}
});

app.post("/a1-mock/attempt/start", async (req, res) => {
  let authedUser;
  try {
    authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const mockId = String(req.body?.mockId || "a1-mock-01").trim().slice(0, 80);
    validateA1MockId(mockId);
    const assessmentVersion = ["a1-mock-04","a1-mock-05","a1-mock-06","a1-mock-07","a1-mock-08"].includes(mockId) ? "four-module-v2" : /^a1-mock-0[4-8]$/.test(mockId) ? "three-module-v1" : "four-module-v1";

    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Mock exam storage is unavailable." });

    const userRef = db.collection("a1MockExamUsers").doc(authedUser.uid);
    const newAttemptRef = userRef.collection("attempts").doc();
    let responsePayload = null;

    await db.runTransaction(async (tx) => {
      const userSnap = await tx.get(userRef);
      const userData = userSnap.exists ? userSnap.data() || {} : {};

      const activeAttemptId = String(userData.activeAttemptIds?.[mockId] || (mockId === "a1-mock-01" ? userData.activeAttemptId : "") || "").trim();
      if (activeAttemptId) {
        const activeRef = userRef.collection("attempts").doc(activeAttemptId);
        const activeSnap = await tx.get(activeRef);
        if (activeSnap.exists) {
          const activeData = activeSnap.data() || {};
          if (activeData.mockId === mockId && activeData.status === "in_progress") {
            responsePayload = {
              attemptId: activeAttemptId,
              attemptNumber: Number(activeData.attemptNumber || 1),
              firstAttempt: Boolean(activeData.firstAttempt),
              state: activeData.state || null,
              resumed: true,
              assessmentVersion: activeData.assessmentVersion || assessmentVersion,
            };
            return;
          }
        }
      }

      const attemptCount = Math.max(0, Number(userData.attemptCounts?.[mockId] ?? (mockId === "a1-mock-01" ? userData.attemptCount : 0) ?? 0));
      const attemptNumber = attemptCount + 1;
      const now = admin.firestore.FieldValue.serverTimestamp();

      tx.set(
        userRef,
        {
          uid: authedUser.uid,
          email: authedUser.email ? String(authedUser.email).toLowerCase() : null,
          ...(mockId === "a1-mock-01" ? { attemptCount: attemptNumber, activeAttemptId: newAttemptRef.id } : {}),
          attemptCounts: { [mockId]: attemptNumber },
          activeAttemptIds: { [mockId]: newAttemptRef.id },
          updatedAt: now,
        },
        { merge: true },
      );

      tx.set(newAttemptRef, {
        uid: authedUser.uid,
        email: authedUser.email ? String(authedUser.email).toLowerCase() : null,
        mockId,
        assessmentVersion,
        scoredSections: assessmentVersion === "three-module-v1" ? ["lesen","schreiben","sprechen"] : ["lesen","hoeren","schreiben","sprechen"],
        attemptNumber,
        firstAttempt: attemptNumber === 1,
        status: "in_progress",
        section: "intro",
        state: null,
        sectionScores: {},
        startedAt: now,
        updatedAt: now,
      });

      responsePayload = {
        attemptId: newAttemptRef.id,
        attemptNumber,
        firstAttempt: attemptNumber === 1,
        state: null,
        resumed: false,
        assessmentVersion,
      };
    });

    return res.json(responsePayload);
  } catch (err) {
    console.error("/a1-mock/attempt/start error", err);
    return res.status(err?.status || 500).json({ error: err.message || "Could not start the A1 mock attempt." });
  }
});

app.post("/a1-mock/attempt/save", async (req, res) => {
  let authedUser;
  try {
    authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const attemptId = String(req.body?.attemptId || "").trim();
    const status = String(req.body?.status || "in_progress").trim();
    const section = String(req.body?.section || "").trim().slice(0, 40);
    const state = req.body?.state && typeof req.body.state === "object" ? req.body.state : {};
    const sectionScores = req.body?.sectionScores && typeof req.body.sectionScores === "object"
      ? req.body.sectionScores
      : {};
    const overall = req.body?.overall && typeof req.body.overall === "object"
      ? req.body.overall
      : null;

    if (!attemptId) return res.status(400).json({ error: "attemptId is required" });
    if (!["in_progress", "completed"].includes(status)) {
      return res.status(400).json({ error: "Invalid mock attempt status" });
    }

    const serializedState = JSON.stringify(state);
    if (serializedState.length > 150000) {
      return res.status(400).json({ error: "Mock attempt state is too large." });
    }

    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Mock exam storage is unavailable." });

    const userRef = db.collection("a1MockExamUsers").doc(authedUser.uid);
    const attemptRef = userRef.collection("attempts").doc(attemptId);
    const now = admin.firestore.FieldValue.serverTimestamp();
    let saveOutcome = null;

    await db.runTransaction(async (tx) => {
      const [attemptSnap, userSnap] = await Promise.all([
        tx.get(attemptRef),
        tx.get(userRef),
      ]);

      if (!attemptSnap.exists) {
        saveOutcome = { notFound: true };
        return;
      }

      const existing = attemptSnap.data() || {};
      if (existing.uid && existing.uid !== authedUser.uid) {
        saveOutcome = { forbidden: true };
        return;
      }

      const userData = userSnap.exists ? userSnap.data() || {} : {};
      const mockId = existing.mockId || "a1-mock-01";
      validateA1MockId(mockId);
      if (["three-module-v1","four-module-v2"].includes(existing.assessmentVersion) && state.assessmentVersion !== existing.assessmentVersion) {
        saveOutcome = {invalidCompletion:true,code:"ASSESSMENT_TASK_CHANGED",error:"This attempt must retain its original three-module version."};
        return;
      }
      if (state.mockId && state.mockId !== mockId) {
        saveOutcome = { invalidCompletion: true, code: "ASSESSMENT_TASK_CHANGED", error: "This progress belongs to a different mock." };
        return;
      }

      // Completion is monotonic, but a completed record is only publishable when
      // all four section scores can be reconstructed from server-trusted data.
      if (existing.status === "completed") {
        let verifiedCompletion;
        try {
          verifiedCompletion = buildVerifiedA1MockScore({
            mockId,
            state: existing.state || {},
            verifiedSections: existing.verifiedSections || {},
          });
        } catch (verificationError) {
          saveOutcome = {
            invalidCompletion: true,
            code: verificationError?.code || "A1_MOCK_COMPLETION_NOT_VERIFIED",
            error: verificationError?.message || "Mock completion is not server verified.",
            section: verificationError?.section || null,
          };
          return;
        }

        tx.set(
          attemptRef,
          {
            sectionScores: verifiedCompletion.sectionScores,
            overall: verifiedCompletion.overall,
            verifiedSectionScores: verifiedCompletion.sectionScores,
            verifiedOverall: verifiedCompletion.overall,
            objectiveVerification: verifiedCompletion.objective,
            updatedAt: now,
          },
          { merge: true },
        );

        const completedUserPatch = {
          ...(userData.activeAttemptIds?.[mockId] === attemptId ? { activeAttemptIds: { [mockId]: null } } : {}),
          lastCompletedAttemptId: attemptId,
          lastCompletedScore: Number(verifiedCompletion.overall.score || 0),
          lastCompletedPassed: Boolean(verifiedCompletion.overall.passed),
          updatedAt: now,
        };
        if (mockId === "a1-mock-01" && String(userData.activeAttemptId || "") === attemptId) {
          completedUserPatch.activeAttemptId = null;
        }
        tx.set(userRef, completedUserPatch, { merge: true });
        saveOutcome = {
          ok: true,
          attemptId,
          status: "completed",
          alreadyCompleted: true,
        };
        return;
      }

      if (status === "completed") {
        let verifiedCompletion;
        try {
          verifiedCompletion = buildVerifiedA1MockScore({
            mockId,
            state,
            verifiedSections: existing.verifiedSections || {},
          });
        } catch (verificationError) {
          tx.set(
            attemptRef,
            {
              state,
              section,
              sectionScores,
              ...(overall ? { overall } : {}),
              status: "in_progress",
              updatedAt: now,
            },
            { merge: true },
          );
          saveOutcome = {
            invalidCompletion: true,
            code: verificationError?.code || "A1_MOCK_COMPLETION_NOT_VERIFIED",
            error: verificationError?.message || "Mock completion is not server verified.",
            section: verificationError?.section || null,
          };
          return;
        }

        tx.set(
          attemptRef,
          {
            state,
            section,
            sectionScores: verifiedCompletion.sectionScores,
            overall: verifiedCompletion.overall,
            verifiedSectionScores: verifiedCompletion.sectionScores,
            verifiedOverall: verifiedCompletion.overall,
            objectiveVerification: verifiedCompletion.objective,
            status: "completed",
            completedAt: now,
            updatedAt: now,
          },
          { merge: true },
        );

        const completedUserPatch = {
          ...(userData.activeAttemptIds?.[mockId] === attemptId ? { activeAttemptIds: { [mockId]: null } } : {}),
          lastCompletedAttemptId: attemptId,
          lastCompletedScore: Number(verifiedCompletion.overall.score || 0),
          lastCompletedPassed: Boolean(verifiedCompletion.overall.passed),
          updatedAt: now,
        };
        if (
          mockId === "a1-mock-01" && (!userData.activeAttemptId ||
          String(userData.activeAttemptId) === attemptId)
        ) {
          completedUserPatch.activeAttemptId = null;
        }
        tx.set(userRef, completedUserPatch, { merge: true });
        saveOutcome = { ok: true, attemptId, status: "completed" };
        return;
      }

      if (shouldIgnoreStaleFinalMockProgress({ existing, section, state })) {
        saveOutcome = {
          ok: true,
          attemptId,
          status: "in_progress",
          staleIgnored: true,
          section: existing.section || existing.state?.stage || "intro",
        };
        return;
      }

      tx.set(
        attemptRef,
        {
          state,
          section,
          sectionScores,
          ...(overall ? { overall } : {}),
          status: "in_progress",
          updatedAt: now,
        },
        { merge: true },
      );

      const progressUserPatch = { updatedAt: now, ...(!userData.activeAttemptIds?.[mockId] || userData.activeAttemptIds[mockId] === attemptId ? { activeAttemptIds: { [mockId]: attemptId } } : {}) };
      if (
        mockId === "a1-mock-01" && (!userData.activeAttemptId ||
        String(userData.activeAttemptId) === attemptId)
      ) {
        progressUserPatch.activeAttemptId = attemptId;
      }
      tx.set(userRef, progressUserPatch, { merge: true });
      saveOutcome = { ok: true, attemptId, status: "in_progress" };
    });

    if (saveOutcome?.notFound) {
      return res.status(404).json({ error: "Mock attempt not found." });
    }
    if (saveOutcome?.forbidden) {
      return res.status(403).json({ error: "This mock attempt belongs to another account." });
    }
    if (saveOutcome?.invalidCompletion) {
      return res.status(409).json({
        error: saveOutcome.error,
        code: saveOutcome.code,
        section: saveOutcome.section,
        retryable: true,
      });
    }

    let completionSync = null;
    if (status === "completed" && saveOutcome?.ok) {
      try {
        const studentProfile = await findAuthedStudentProfile(db, authedUser);
        const attemptSnap = await attemptRef.get();
        const attemptData = attemptSnap.exists ? attemptSnap.data() || {} : {};
        const verifiedOverall =
          attemptData.verifiedOverall && typeof attemptData.verifiedOverall === "object"
            ? attemptData.verifiedOverall
            : null;
        const verifiedSectionScores =
          attemptData.verifiedSectionScores && typeof attemptData.verifiedSectionScores === "object"
            ? attemptData.verifiedSectionScores
            : null;

        if (!verifiedOverall || !verifiedSectionScores) {
          throw new Error("Server-verified A1 mock totals are missing.");
        }

        completionSync = await syncA1MockCompletion({
          mockId: attemptData.mockId || "a1-mock-01",
          db,
          admin,
          authedUser,
          studentProfile,
          attemptId,
          attemptNumber: Number(attemptData.attemptNumber || 1),
          firstAttempt: Boolean(attemptData.firstAttempt),
          overall: verifiedOverall,
          sectionScores: verifiedSectionScores,
          now:
            typeof attemptData.completedAt?.toDate === "function"
              ? attemptData.completedAt.toDate()
              : new Date(),
        });

        await attemptRef.set(
          {
            completionSync: {
              ok: true,
              scoreDocId: completionSync.scoreDocId,
              notificationId: completionSync.notificationId,
              syncedAt: admin.firestore.FieldValue.serverTimestamp(),
            },
          },
          { merge: true },
        );
      } catch (syncError) {
        console.error("A1 mock completion sync failed", syncError);
        completionSync = {
          ok: false,
          error: syncError?.message || "Could not sync the completed mock result.",
        };
        await attemptRef.set(
          {
            completionSync: {
              ok: false,
              error: completionSync.error,
              lastTriedAt: admin.firestore.FieldValue.serverTimestamp(),
            },
          },
          { merge: true },
        ).catch(() => {});

        return res.status(503).json({
          ...(saveOutcome || { ok: true, attemptId, status: "completed" }),
          completionSync,
          retryable: true,
        });
      }
    }

    let verifiedResultPayload = {};
    if (status === "completed" && saveOutcome?.ok) {
      const verifiedSnap = await attemptRef.get();
      const verifiedAttempt = verifiedSnap.exists ? verifiedSnap.data() || {} : {};
      if (/^a1-mock-0[4-8]$/.test(String(verifiedAttempt.mockId || ""))) {
        verifiedResultPayload = {
          verifiedOverall: verifiedAttempt.verifiedOverall || null,
          verifiedSectionScores: verifiedAttempt.verifiedSectionScores || null,
          // Release review keys only after the attempt is completed and server-verified.
          readingAnswerKey: getA1MockSet(verifiedAttempt.mockId)?.readingAnswerKey || null,
          ...(["a1-mock-04","a1-mock-05","a1-mock-06","a1-mock-07","a1-mock-08"].includes(verifiedAttempt.mockId) && verifiedAttempt.assessmentVersion==="four-module-v2"
            ? {listeningAnswerKey:getA1MockSet(verifiedAttempt.mockId)?.listeningAnswerKey || null} : {}),
        };
      }
    }
    return res.json({
      ...(saveOutcome || { ok: true, attemptId, status }),
      ...(completionSync ? { completionSync } : {}),
      ...verifiedResultPayload,
    });
  } catch (err) {
    console.error("/a1-mock/attempt/save error", err);
    return res.status(500).json({ error: err.message || "Could not save the A1 mock attempt." });
  }
});
// Operational metadata only. Learner content and identifiers are excluded.
app.post("/a2-mock/submission-diagnostic", async (req, res) => {
  const user = await requireAuthenticatedUser(req, res, { allowGuest: false });
  if (!user) return;
  const { mockId, module, phase, outcome } = req.body || {};
  const phases = {
    schreiben: ["upload", "marking"],
    sprechen: ["recording", "upload", "marking"],
    result: ["upload", "publishing"],
  };
  if (!/^a2-mock-0[1-8]$/.test(mockId || "") ||
      !Object.hasOwn(phases, module) || !phases[module].includes(phase) ||
      !["failed", "retry_failed", "retry_succeeded"].includes(outcome)) {
    return res.status(400).json({ error: "Invalid mock diagnostic." });
  }
  console.info("A2 mock submission", { mockId, module, phase, outcome });
  return res.status(204).end();
});

app.post("/a2-mock/attempt/start", async (req, res) => {
  let authedUser;
  try {
    authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const mockId = String(req.body?.mockId || "a2-mock-01").trim().slice(0, 80);
    if (!["a2-mock-01", "a2-mock-02", "a2-mock-03", "a2-mock-04", "a2-mock-05", "a2-mock-06", "a2-mock-07", "a2-mock-08"].includes(mockId)) return res.status(400).json({ error: "Unsupported A2 mock." });

    const canResumeByMock = /^a2-mock-0[123]$/.test(mockId);
    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Mock exam storage is unavailable." });

    const userRef = db.collection("a2MockExamUsers").doc(authedUser.uid);
    const newAttemptRef = userRef.collection("attempts").doc();
    let responsePayload = null;

    await db.runTransaction(async (tx) => {
      const userSnap = await tx.get(userRef);
      const userData = userSnap.exists ? userSnap.data() || {} : {};

      const activeAttemptId = String((canResumeByMock && userData.activeAttemptByMock?.[mockId]) || userData.activeAttemptId || "").trim();
      if (activeAttemptId) {
        const activeRef = userRef.collection("attempts").doc(activeAttemptId);
        const activeSnap = await tx.get(activeRef);
        if (activeSnap.exists) {
          const activeData = activeSnap.data() || {};
          if (activeData.mockId === mockId && activeData.status === "in_progress") {
            if (canResumeByMock && userData.activeAttemptByMock?.[mockId] !== activeAttemptId) {
              tx.set(userRef, { activeAttemptByMock: { [mockId]: activeAttemptId } }, { merge: true });
            }
            responsePayload = {
              attemptId: activeAttemptId,
              attemptNumber: Number(activeData.attemptNumber || 1),
              firstAttempt: Boolean(activeData.firstAttempt),
              state: activeData.state || null,
              examinerParts: activeData.examinerParts || {},
              assessmentVersion: activeData.assessmentVersion || (/^a2-mock-0[4-8]$/.test(mockId) ? "three-module-v1" : "four-module-v1"),
              resumed: true,
            };
            return;
          }
        }
      }

      if (req.body?.resumeOnly === true) {
        responsePayload = { resumed: false };
        return;
      }

      const assessmentVersion = ["a2-mock-04", "a2-mock-05", "a2-mock-06", "a2-mock-07"].includes(mockId) ? "four-module-v2"
        : /^a2-mock-0[5-8]$/.test(mockId) ? "three-module-v1" : "four-module-v1";
      const isSecondMock = mockId !== "a2-mock-01";
      const attemptCount = Math.max(0, Number(isSecondMock
        ? userData.attemptCountByMock?.[mockId] || 0 : userData.attemptCount || 0));
      const attemptNumber = attemptCount + 1;
      const now = admin.firestore.FieldValue.serverTimestamp();

      tx.set(
        userRef,
        {
          uid: authedUser.uid,
          email: authedUser.email ? String(authedUser.email).toLowerCase() : null,
          ...(isSecondMock ? { attemptCountByMock: { [mockId]: attemptNumber } } : { attemptCount: attemptNumber }),
          activeAttemptId: newAttemptRef.id,
          ...(canResumeByMock ? { activeAttemptByMock: { [mockId]: newAttemptRef.id } } : {}),
          updatedAt: now,
        },
        { merge: true },
      );

      tx.set(newAttemptRef, {
        uid: authedUser.uid,
        email: authedUser.email ? String(authedUser.email).toLowerCase() : null,
        mockId,
        assessmentVersion,
        attemptNumber,
        firstAttempt: attemptNumber === 1,
        status: "in_progress",
        section: "intro",
        state: null,
        sectionScores: {},
        startedAt: now,
        updatedAt: now,
      });

      responsePayload = {
        attemptId: newAttemptRef.id,
        attemptNumber,
        firstAttempt: attemptNumber === 1,
        assessmentVersion,
        state: null,
        resumed: false,
      };
    });

    res.set("Cache-Control", "no-store, private");
    return res.json(responsePayload);
  } catch (err) {
    console.error("/a2-mock/attempt/start error", err);
    return res.status(500).json({ error: err.message || "Could not start the A2 mock attempt." });
  }
});

app.post("/a2-mock/attempt/save", async (req, res) => {
  let authedUser;
  try {
    authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const attemptId = String(req.body?.attemptId || "").trim();
    const status = String(req.body?.status || "in_progress").trim();
    const section = String(req.body?.section || "").trim().slice(0, 40);
    const state = req.body?.state && typeof req.body.state === "object" ? req.body.state : {};
    const sectionScores = req.body?.sectionScores && typeof req.body.sectionScores === "object"
      ? req.body.sectionScores
      : {};
    const overall = req.body?.overall && typeof req.body.overall === "object"
      ? req.body.overall
      : null;

    if (!attemptId) return res.status(400).json({ error: "attemptId is required" });
    if (!["in_progress", "completed"].includes(status)) {
      return res.status(400).json({ error: "Invalid mock attempt status" });
    }

    const serializedState = JSON.stringify(state);
    if (serializedState.length > 150000) {
      return res.status(400).json({ error: "Mock attempt state is too large." });
    }

    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Mock exam storage is unavailable." });

    const userRef = db.collection("a2MockExamUsers").doc(authedUser.uid);
    const attemptRef = userRef.collection("attempts").doc(attemptId);
    const now = admin.firestore.FieldValue.serverTimestamp();
    let saveOutcome = null;

    await db.runTransaction(async (tx) => {
      const [attemptSnap, userSnap] = await Promise.all([
        tx.get(attemptRef),
        tx.get(userRef),
      ]);

      if (!attemptSnap.exists) {
        saveOutcome = { notFound: true };
        return;
      }

      const existing = attemptSnap.data() || {};
      if (existing.uid && existing.uid !== authedUser.uid) {
        saveOutcome = { forbidden: true };
        return;
      }

      const userData = userSnap.exists ? userSnap.data() || {} : {};
      if (/^a2-mock-0[4-8]$/.test(existing.mockId || "") &&
          state.assessmentVersion !== (existing.assessmentVersion || "three-module-v1")) {
        saveOutcome = { invalidCompletion:true,code:"ASSESSMENT_TASK_CHANGED",
          error:"This exam must retain the module version with which it started." };
        return;
      }

      // Completion is monotonic; do not overwrite a completed score.
      if (existing.status === "completed") {
        let verifiedCompletion;
        try {
          verifiedCompletion = buildVerifiedA2MockScore({
            state: existing.state || {},
            verifiedSections: existing.verifiedSections || {},
            mockId: existing.mockId || "a2-mock-01",
          });
        } catch (verificationError) {
          saveOutcome = {
            invalidCompletion: true,
            code: verificationError?.code || "A2_MOCK_COMPLETION_NOT_VERIFIED",
            error: verificationError?.message || "Mock completion is not server verified.",
            section: verificationError?.section || null,
          };
          return;
        }

        tx.set(
          attemptRef,
          {
            sectionScores: verifiedCompletion.sectionScores,
            overall: verifiedCompletion.overall,
            verifiedSectionScores: verifiedCompletion.sectionScores,
            verifiedOverall: verifiedCompletion.overall,
            objectiveVerification: verifiedCompletion.objective,
            updatedAt: now,
          },
          { merge: true },
        );

        const completedUserPatch = {
          lastCompletedAttemptId: attemptId,
          lastCompletedScore: Number(verifiedCompletion.overall.score || 0),
          lastCompletedPassed: Boolean(verifiedCompletion.overall.passed),
          updatedAt: now,
        };
        if (String(userData.activeAttemptId || "") === attemptId) {
          completedUserPatch.activeAttemptId = null;
        }
        tx.set(userRef, completedUserPatch, { merge: true });
        saveOutcome = {
          ok: true,
          attemptId,
          status: "completed",
          alreadyCompleted: true,
        };
        return;
      }

      if (status === "completed") {
        let verifiedCompletion;
        try {
          verifiedCompletion = buildVerifiedA2MockScore({
            state,
            verifiedSections: existing.verifiedSections || {},
            mockId: existing.mockId || "a2-mock-01",
          });
        } catch (verificationError) {
          tx.set(
            attemptRef,
            {
              state,
              section,
              sectionScores,
              ...(overall ? { overall } : {}),
              status: "in_progress",
              updatedAt: now,
            },
            { merge: true },
          );
          saveOutcome = {
            invalidCompletion: true,
            code: verificationError?.code || "A2_MOCK_COMPLETION_NOT_VERIFIED",
            error: verificationError?.message || "Mock completion is not server verified.",
            section: verificationError?.section || null,
          };
          return;
        }

        tx.set(
          attemptRef,
          {
            state,
            section,
            sectionScores: verifiedCompletion.sectionScores,
            overall: verifiedCompletion.overall,
            verifiedSectionScores: verifiedCompletion.sectionScores,
            verifiedOverall: verifiedCompletion.overall,
            objectiveVerification: verifiedCompletion.objective,
            status: "completed",
            completedAt: now,
            updatedAt: now,
          },
          { merge: true },
        );

        const completedUserPatch = {
          lastCompletedAttemptId: attemptId,
          lastCompletedScore: Number(verifiedCompletion.overall.score || 0),
          lastCompletedPassed: Boolean(verifiedCompletion.overall.passed),
          updatedAt: now,
        };
        if (
          !userData.activeAttemptId ||
          String(userData.activeAttemptId) === attemptId
        ) {
          completedUserPatch.activeAttemptId = null;
        }
        tx.set(userRef, completedUserPatch, { merge: true });
        saveOutcome = { ok: true, attemptId, status: "completed" };
        return;
      }

      if (shouldIgnoreStaleFinalMockProgress({ existing, section, state })) {
        saveOutcome = {
          ok: true,
          attemptId,
          status: "in_progress",
          staleIgnored: true,
          section: existing.section || existing.state?.stage || "intro",
        };
        return;
      }

      tx.set(
        attemptRef,
        {
          state,
          section,
          sectionScores,
          ...(overall ? { overall } : {}),
          status: "in_progress",
          updatedAt: now,
        },
        { merge: true },
      );

      const progressUserPatch = { updatedAt: now };
      if (
        !userData.activeAttemptId ||
        String(userData.activeAttemptId) === attemptId
      ) {
        progressUserPatch.activeAttemptId = attemptId;
      }
      tx.set(userRef, progressUserPatch, { merge: true });
      saveOutcome = { ok: true, attemptId, status: "in_progress" };
    });

    if (saveOutcome?.notFound) {
      return res.status(404).json({ error: "Mock attempt not found." });
    }
    if (saveOutcome?.forbidden) {
      return res.status(403).json({ error: "This mock attempt belongs to another account." });
    }
    if (saveOutcome?.invalidCompletion) {
      return res.status(409).json({
        error: saveOutcome.error,
        code: saveOutcome.code,
        section: saveOutcome.section,
        retryable: true,
      });
    }

    let completionSync = null;
    let verifiedResult = null;
    if (status === "completed" && saveOutcome?.ok) {
      try {
        const studentProfile = await findAuthedStudentProfile(db, authedUser);
        const attemptSnap = await attemptRef.get();
        const attemptData = attemptSnap.exists ? attemptSnap.data() || {} : {};
        const verifiedOverall =
          attemptData.verifiedOverall && typeof attemptData.verifiedOverall === "object"
            ? attemptData.verifiedOverall
            : null;
        const verifiedSectionScores =
          attemptData.verifiedSectionScores && typeof attemptData.verifiedSectionScores === "object"
            ? attemptData.verifiedSectionScores
            : null;

        if (!verifiedOverall || !verifiedSectionScores) {
          throw new Error("Server-verified A2 mock totals are missing.");
        }
        verifiedResult = { sectionScores: verifiedSectionScores, overall: verifiedOverall, listeningReview: getA2ListeningReview(attemptData) };
        if (attemptData.writingTutorReview?.status === "published" && attemptData.completionSync?.ok) {
          // Tutor publication already committed result and notifications atomically.
          return res.json({...saveOutcome,completionSync:attemptData.completionSync,verifiedResult});
        }

        completionSync = await syncA2MockCompletion({
          db,
          admin,
          authedUser,
          studentProfile,
          attemptId,
          attemptNumber: Number(attemptData.attemptNumber || 1),
          firstAttempt: Boolean(attemptData.firstAttempt),
          overall: verifiedOverall,
          sectionScores: verifiedSectionScores,
          mockId: attemptData.mockId || "a2-mock-01",
          now:
            typeof attemptData.completedAt?.toDate === "function"
              ? attemptData.completedAt.toDate()
              : new Date(),
        });

        await attemptRef.set(
          {
            completionSync: {
              ok: true,
              scoreDocId: completionSync.scoreDocId,
              notificationId: completionSync.notificationId,
              syncedAt: admin.firestore.FieldValue.serverTimestamp(),
            },
          },
          { merge: true },
        );
      } catch (syncError) {
        console.error("A2 mock completion sync failed", syncError);
        completionSync = {
          ok: false,
          error: syncError?.message || "Could not sync the completed mock result.",
        };
        await attemptRef.set(
          {
            completionSync: {
              ok: false,
              error: completionSync.error,
              lastTriedAt: admin.firestore.FieldValue.serverTimestamp(),
            },
          },
          { merge: true },
        ).catch(() => {});

        return res.status(503).json({
          ...(saveOutcome || { ok: true, attemptId, status: "completed" }),
          completionSync,
          retryable: true,
        });
      }
    }

    return res.json({
      ...(saveOutcome || { ok: true, attemptId, status }),
      ...(completionSync ? { completionSync } : {}),
      ...(verifiedResult && completionSync?.ok ? { verifiedResult } : {}),
    });
  } catch (err) {
    console.error("/a2-mock/attempt/save error", err);
    return res.status(500).json({ error: err.message || "Could not save the A2 mock attempt." });
  }
});

app.post("/b1-mock/attempt/start", async (req, res) => {
  let authedUser;
  try {
    authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const mockId = String(req.body?.mockId || "b1-mock-01").trim().slice(0, 80);
    if (!["b1-mock-01","b1-mock-02","b1-mock-03","b1-mock-04"].includes(mockId)) return res.status(400).json({ error: "Unsupported B1 mockId" });

    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Mock exam storage is unavailable." });

    const userRef = db.collection("b1MockExamUsers").doc(authedUser.uid);
    const newAttemptRef = userRef.collection("attempts").doc();
    let responsePayload = null;

    await db.runTransaction(async (tx) => {
      const userSnap = await tx.get(userRef);
      const userData = userSnap.exists ? userSnap.data() || {} : {};

      const activeAttemptId = String((mockId==="b1-mock-04" ? userData.activeAttemptIdMock4 : mockId==="b1-mock-03" ? userData.activeAttemptIdMock3 : mockId==="b1-mock-02" ? userData.activeAttemptIdMock2 : userData.activeAttemptId) || "").trim();
      if (activeAttemptId) {
        const activeRef = userRef.collection("attempts").doc(activeAttemptId);
        const activeSnap = await tx.get(activeRef);
        if (activeSnap.exists) {
          const activeData = activeSnap.data() || {};
          if (activeData.mockId === mockId && activeData.status === "in_progress") {
            responsePayload = {
              attemptId: activeAttemptId,
              attemptNumber: Number(activeData.attemptNumber || 1),
              firstAttempt: Boolean(activeData.firstAttempt),
              state: activeData.state || null,
              resumed: true,
            };
            return;
          }
        }
      }

      const attemptCount = Math.max(0, Number((mockId==="b1-mock-04" ? userData.attemptCountMock4 : mockId==="b1-mock-03" ? userData.attemptCountMock3 : mockId==="b1-mock-02" ? userData.attemptCountMock2 : userData.attemptCount) || 0));
      const attemptNumber = attemptCount + 1;
      const now = admin.firestore.FieldValue.serverTimestamp();

      tx.set(
        userRef,
        {
          uid: authedUser.uid,
          email: authedUser.email ? String(authedUser.email).toLowerCase() : null,
          ...(mockId==="b1-mock-04" ? {attemptCountMock4:attemptNumber,activeAttemptIdMock4:newAttemptRef.id} : mockId==="b1-mock-03" ? {attemptCountMock3:attemptNumber,activeAttemptIdMock3:newAttemptRef.id} : mockId==="b1-mock-02" ? {attemptCountMock2:attemptNumber,activeAttemptIdMock2:newAttemptRef.id} : {attemptCount:attemptNumber,activeAttemptId:newAttemptRef.id}),
          updatedAt: now,
        },
        { merge: true },
      );

      tx.set(newAttemptRef, {
        uid: authedUser.uid,
        email: authedUser.email ? String(authedUser.email).toLowerCase() : null,
        mockId,
        attemptNumber,
        firstAttempt: attemptNumber === 1,
        status: "in_progress",
        section: "intro",
        state: null,
        sectionScores: {},
        startedAt: now,
        updatedAt: now,
      });

      responsePayload = {
        attemptId: newAttemptRef.id,
        attemptNumber,
        firstAttempt: attemptNumber === 1,
        state: null,
        resumed: false,
      };
    });

    return res.json(responsePayload);
  } catch (err) {
    console.error("/b1-mock/attempt/start error", err);
    return res.status(500).json({ error: err.message || "Could not start the B1 mock attempt." });
  }
});

// Read-only review for already completed attempts; never accept client answers here.
// Personal historical results remain readable without starting an assessment.
// The authenticated UID owns the entire query; no caller-supplied user ID,
// attempt mutation, score recomputation, or new practice entitlement.
const mockAttemptHistory = require("./mockAttemptHistory");
async function handleMockAttemptHistory(req,res,review=false) {
  try {
    const identity=await requireAuthenticatedUser(req,res,{allowGuest:false});
    if(!identity)return;
    const db=getFirestoreSafe();
    if(!db)return res.status(503).json({error:"Mock history storage is unavailable."});
    const mockId=req.body?.mockId;
    const args={db,uid:identity.uid,mockId};
    const result=review
      ? await mockAttemptHistory.getMockHistoryReview({...args,attemptId:req.body?.attemptId})
      : await mockAttemptHistory.listMockHistory({...args,cursor:req.body?.cursor,documentId:admin.firestore.FieldPath.documentId()});
    res.set("Cache-Control","private, no-store");
    return res.json(result);
  } catch(error) {
    if(error.status)return res.status(error.status).json({error:error.message});
    console.error("Mock history read failed",error);
    return res.status(500).json({error:"Could not load mock history. Please retry."});
  }
}
app.post("/mock/history/list",(req,res)=>handleMockAttemptHistory(req,res));
app.post("/mock/history/review",(req,res)=>handleMockAttemptHistory(req,res,true));

app.post("/mock/practice/review", async (req,res) => {
  try {
    const authedUser = await requireAuthenticatedUser(req,res,{allowGuest:false});
    if (!authedUser) return;
    const mockId = String(req.body?.mockId || "");
    const level = mockId.slice(0,2);
    const check = {a1:getA1MediaAccessBlockReason,a2:getA2MediaAccessBlockReason,b1:getB1MediaAccessBlockReason}[level];
    if (!check) return res.status(400).json({error:"Unsupported practice paper."});
    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({error:"Student access service is unavailable."});
    const student = (await findAuthedStudentProfile(db,authedUser))?.data || null;
    const block = practiceMediaBlock(req, authedUser, level.toUpperCase(), check({authedUser,student}));
    if (block) return res.status(403).json({error:"Practice access is unavailable for this account.",code:block});
    let rows;
    try { rows = require("./mockPracticeReview").scoreMockPractice(mockId,req.body?.section,req.body?.answers); }
    catch(error) { return res.status(400).json({error:error.message}); }
    res.set("Cache-Control","private, no-store");
    return res.json({rows,practiceOnly:true});
  } catch(error) {
    console.error("Mock practice review error",error);
    return res.status(500).json({error:"Could not check practice answers."});
  }
});

app.post("/mock/attempt/listening-review", async (req, res) => {
  try {
    const user = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!user) return;
    const level = String(req.body?.level || "").toUpperCase();
    const attemptId = String(req.body?.attemptId || "").trim();
    if (!["A2","B1"].includes(level) || !attemptId || attemptId.includes("/") || attemptId.length > 150) return res.status(400).json({error:"Invalid mock attempt."});
    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({error:"Mock exam storage is unavailable."});
    const collection = level === "A2" ? "a2MockExamUsers" : "b1MockExamUsers";
    const snap = await db.collection(collection).doc(user.uid).collection("attempts").doc(attemptId).get();
    const attempt = snap.data();
    if (!snap.exists || (attempt.uid && attempt.uid !== user.uid)) return res.status(404).json({error:"Mock attempt not found."});
    if (attempt.status !== "completed" || !attempt.completionSync?.ok) return res.status(409).json({error:"Listening review is available after the full mock result is verified."});
    const rows = level === "A2" ? getA2ListeningReview(attempt) : getB1ListeningReview(attempt);
    return res.json({rows});
  } catch (error) {
    console.error("Mock listening review error", error);
    return res.status(500).json({error:"Could not load the listening review."});
  }
});

app.post("/b1-mock/attempt/save", async (req, res) => {
  let authedUser;
  try {
    authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const attemptId = String(req.body?.attemptId || "").trim();
    const status = String(req.body?.status || "in_progress").trim();
    const section = String(req.body?.section || "").trim().slice(0, 40);
    const state = req.body?.state && typeof req.body.state === "object" ? req.body.state : {};
    const sectionScores = req.body?.sectionScores && typeof req.body.sectionScores === "object"
      ? req.body.sectionScores
      : {};
    const overall = req.body?.overall && typeof req.body.overall === "object"
      ? req.body.overall
      : null;

    if (!attemptId) return res.status(400).json({ error: "attemptId is required" });
    if (!["in_progress", "completed"].includes(status)) {
      return res.status(400).json({ error: "Invalid mock attempt status" });
    }

    const serializedState = JSON.stringify(state);
    if (serializedState.length > 150000) {
      return res.status(400).json({ error: "Mock attempt state is too large." });
    }

    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Mock exam storage is unavailable." });

    const userRef = db.collection("b1MockExamUsers").doc(authedUser.uid);
    const attemptRef = userRef.collection("attempts").doc(attemptId);
    const now = admin.firestore.FieldValue.serverTimestamp();
    let saveOutcome = null;

    await db.runTransaction(async (tx) => {
      const [attemptSnap, userSnap] = await Promise.all([
        tx.get(attemptRef),
        tx.get(userRef),
      ]);

      if (!attemptSnap.exists) {
        saveOutcome = { notFound: true };
        return;
      }

      const existing = attemptSnap.data() || {};
      if (existing.uid && existing.uid !== authedUser.uid) {
        saveOutcome = { forbidden: true };
        return;
      }

      const userData = userSnap.exists ? userSnap.data() || {} : {};
      if (!["b1-mock-01","b1-mock-02","b1-mock-03","b1-mock-04"].includes(existing.mockId) || state.mockId !== existing.mockId) {
        saveOutcome = {forbidden:true}; return;
      }
      const activeField=existing.mockId==="b1-mock-04" ? "activeAttemptIdMock4" : existing.mockId==="b1-mock-03" ? "activeAttemptIdMock3" : existing.mockId==="b1-mock-02" ? "activeAttemptIdMock2" : "activeAttemptId";

      // Completion is monotonic, but a completed record is only publishable when
      // all four section scores can be reconstructed from server-trusted data.
      if (existing.status === "completed") {
        let verifiedCompletion;
        try {
          verifiedCompletion = buildVerifiedB1MockScore({
            state: existing.state || {},
            verifiedSections: existing.verifiedSections || {},mockId:existing.mockId,
          });
        } catch (verificationError) {
          saveOutcome = {
            invalidCompletion: true,
            code: verificationError?.code || "B1_MOCK_COMPLETION_NOT_VERIFIED",
            error: verificationError?.message || "Mock completion is not server verified.",
            section: verificationError?.section || null,
          };
          return;
        }

        tx.set(
          attemptRef,
          {
            sectionScores: verifiedCompletion.sectionScores,
            overall: verifiedCompletion.overall,
            verifiedSectionScores: verifiedCompletion.sectionScores,
            verifiedOverall: verifiedCompletion.overall,
            objectiveVerification: verifiedCompletion.objective,
            updatedAt: now,
          },
          { merge: true },
        );

        const completedUserPatch = {
          lastCompletedAttemptId: attemptId,
          lastCompletedScore: Number(verifiedCompletion.overall.score || 0),
          lastCompletedPassed: Boolean(verifiedCompletion.overall.passed),
          updatedAt: now,
        };
        if (String(userData[activeField] || "") === attemptId) {
          completedUserPatch[activeField] = null;
        }
        tx.set(userRef, completedUserPatch, { merge: true });
        saveOutcome = {
          ok: true,
          attemptId,
          status: "completed",
          alreadyCompleted: true,
        };
        return;
      }

      if (status === "completed") {
        let verifiedCompletion;
        try {
          verifiedCompletion = buildVerifiedB1MockScore({
            state,
            verifiedSections: existing.verifiedSections || {},mockId:existing.mockId,
          });
        } catch (verificationError) {
          tx.set(
            attemptRef,
            {
              state,
              section,
              sectionScores,
              ...(overall ? { overall } : {}),
              status: "in_progress",
              updatedAt: now,
            },
            { merge: true },
          );
          saveOutcome = {
            invalidCompletion: true,
            code: verificationError?.code || "B1_MOCK_COMPLETION_NOT_VERIFIED",
            error: verificationError?.message || "Mock completion is not server verified.",
            section: verificationError?.section || null,
          };
          return;
        }

        tx.set(
          attemptRef,
          {
            state,
            section,
            sectionScores: verifiedCompletion.sectionScores,
            overall: verifiedCompletion.overall,
            verifiedSectionScores: verifiedCompletion.sectionScores,
            verifiedOverall: verifiedCompletion.overall,
            objectiveVerification: verifiedCompletion.objective,
            status: "completed",
            completedAt: now,
            updatedAt: now,
          },
          { merge: true },
        );

        const completedUserPatch = {
          lastCompletedAttemptId: attemptId,
          lastCompletedScore: Number(verifiedCompletion.overall.score || 0),
          lastCompletedPassed: Boolean(verifiedCompletion.overall.passed),
          updatedAt: now,
        };
        if (
          !userData[activeField] ||
          String(userData[activeField]) === attemptId
        ) {
          completedUserPatch[activeField] = null;
        }
        tx.set(userRef, completedUserPatch, { merge: true });
        saveOutcome = { ok: true, attemptId, status: "completed" };
        return;
      }

      if (shouldIgnoreStaleFinalMockProgress({ existing, section, state })) {
        saveOutcome = {
          ok: true,
          attemptId,
          status: "in_progress",
          staleIgnored: true,
          section: existing.section || existing.state?.stage || "intro",
        };
        return;
      }

      tx.set(
        attemptRef,
        {
          state,
          section,
          sectionScores,
          ...(overall ? { overall } : {}),
          status: "in_progress",
          updatedAt: now,
        },
        { merge: true },
      );

      const progressUserPatch = { updatedAt: now };
      if (
        !userData[activeField] ||
        String(userData[activeField]) === attemptId
      ) {
        progressUserPatch[activeField] = attemptId;
      }
      tx.set(userRef, progressUserPatch, { merge: true });
      saveOutcome = { ok: true, attemptId, status: "in_progress" };
    });

    if (saveOutcome?.notFound) {
      return res.status(404).json({ error: "Mock attempt not found." });
    }
    if (saveOutcome?.forbidden) {
      return res.status(403).json({ error: "This mock attempt belongs to another account." });
    }
    if (saveOutcome?.invalidCompletion) {
      return res.status(409).json({
        error: saveOutcome.error,
        code: saveOutcome.code,
        section: saveOutcome.section,
        retryable: true,
      });
    }

    let completionSync = null;
    if (status === "completed" && saveOutcome?.ok) {
      try {
        const studentProfile = await findAuthedStudentProfile(db, authedUser);
        const attemptSnap = await attemptRef.get();
        const attemptData = attemptSnap.exists ? attemptSnap.data() || {} : {};
        const verifiedOverall =
          attemptData.verifiedOverall && typeof attemptData.verifiedOverall === "object"
            ? attemptData.verifiedOverall
            : null;
        const verifiedSectionScores =
          attemptData.verifiedSectionScores && typeof attemptData.verifiedSectionScores === "object"
            ? attemptData.verifiedSectionScores
            : null;

        if (!verifiedOverall || !verifiedSectionScores) {
          throw new Error("Server-verified B1 mock totals are missing.");
        }

        completionSync = await syncB1MockCompletion({
          db,
          admin,
          authedUser,
          studentProfile,
          attemptId,
          attemptNumber: Number(attemptData.attemptNumber || 1),
          firstAttempt: Boolean(attemptData.firstAttempt),
          overall: verifiedOverall,
          sectionScores: verifiedSectionScores,
          mockId:attemptData.mockId,
          now:
            typeof attemptData.completedAt?.toDate === "function"
              ? attemptData.completedAt.toDate()
              : new Date(),
        });

        completionSync.verifiedOverall = verifiedOverall;
        completionSync.verifiedSectionScores = verifiedSectionScores;
        completionSync.listeningReview = getB1ListeningReview(attemptData);

        await attemptRef.set(
          {
            completionSync: {
              ok: true,
              scoreDocId: completionSync.scoreDocId,
              notificationId: completionSync.notificationId,
              syncedAt: admin.firestore.FieldValue.serverTimestamp(),
            },
          },
          { merge: true },
        );
      } catch (syncError) {
        console.error("B1 mock completion sync failed", syncError);
        completionSync = {
          ok: false,
          error: syncError?.message || "Could not sync the completed mock result.",
        };
        await attemptRef.set(
          {
            completionSync: {
              ok: false,
              error: completionSync.error,
              lastTriedAt: admin.firestore.FieldValue.serverTimestamp(),
            },
          },
          { merge: true },
        ).catch(() => {});

        return res.status(503).json({
          ...(saveOutcome || { ok: true, attemptId, status: "completed" }),
          completionSync,
          retryable: true,
        });
      }
    }

    return res.json({
      ...(saveOutcome || { ok: true, attemptId, status }),
      ...(completionSync ? { completionSync } : {}),
      ...(completionSync?.ok ? {verifiedOverall:completionSync.verifiedOverall,verifiedSectionScores:completionSync.verifiedSectionScores,listeningReview:completionSync.listeningReview} : {}),
    });
  } catch (err) {
    console.error("/b1-mock/attempt/save error", err);
    return res.status(500).json({ error: err.message || "Could not save the B1 mock attempt." });
  }
});

app.post("/speaking/analyze", audioUpload, async (req, res) => {
  let authedUser;
  try {
    authedUser = await requireAuthenticatedUser(req, res);
    if (!authedUser) return;

    if (req.levelEnrollmentPractice && practiceBlocked(req,req.levelEnrollmentPractice.profile,req.levelEnrollmentPractice.rows)) return res.status(403).json({error:"This level is not currently available. Visit your account."});
    if (req.practiceTrial && !await allowsTrialRequest(req, req.practiceTrial, getFirestoreSafe(), authedUser.uid)) {
      return res.status(403).json({ error: "This speaking task is outside your trial." });
    }
    const { teil, level = "A2", contextType, question, interactionMode, userId = "guest", audioUrl = "" } = req.body || {};

    const validationError =
      validateString(teil, { maxLength: 20, label: "teil" }) ||
      validateString(level, { maxLength: 10, label: "level" }) ||
      validateString(contextType, { maxLength: 60, label: "context" }) ||
      validateString(question, { maxLength: 2000, label: "question" }) ||
      validateString(audioUrl, { maxLength: 3000, label: "audioUrl" });

    if (validationError) return res.status(400).json({ error: validationError });
    const selectedTask = resolvePracticeTask("speaking", req.body?.taskId, level, { text: question });
    if (!ensureOpenAIConfigured(res)) return;

    let audioFile = req.file;
    if (!audioFile && audioUrl) {
      audioFile = await downloadAudioFromUrl(audioUrl);
    }

    if (!audioFile) return res.status(400).json({ error: "Audio file is required" });

    const pictureCard = contextType === "A1 tutor checkpoint A1-11" && level === "A1" && String(teil) === "3";
    const a1Day19 = level === "A1" && contextType === "A1 Day 19 tutor speaking workbook";
    const transcriptionPrompt = a1Day19 ? a1Day19TranscriptionPrompt(teil) : "";
    const phone = level === "A1" && contextType === "A1 tutor checkpoint A1-2" && String(teil) === "1";
    const previewPhone = phone && String(req.body?.transcriptionOnly) === "true";
    const review = phone && !previewPhone && req.body?.phoneReview;
    let transcript;
    // Bind the preview to this learner and recording without storing phone numbers.
    const signPhone = (text, expires) => {
      const key = crypto.hkdfSync("sha256", process.env.OPENAI_API_KEY, "", "falowen/a1-phone-review/v1", 32);
      return crypto.createHmac("sha256", key)
        .update(JSON.stringify([authedUser.uid, expires, text]))
        .update(audioFile.buffer).digest();
    };
    if (review) {
      const expires = Number(req.body.phoneExpires);
      transcript = req.body.phoneTranscript;
      if (typeof transcript !== "string" || !transcript.trim() || transcript.length > 8000 ||
          !Number.isSafeInteger(expires) || expires <= Date.now() ||
          typeof review !== "string" || !/^[a-f0-9]{64}$/.test(review) ||
          !crypto.timingSafeEqual(Buffer.from(review, "hex"), signPhone(transcript, expires))) {
        return res.status(409).json({ error: "Please check the transcript again before assessment.", code: "PHONE_REVIEW_INVALID" });
      }
    }
    if (!phone) transcript = ((await transcribeAudio(audioFile, pictureCard, transcriptionPrompt)) || "").slice(0, 8000);
    const quota = await enforceUserQuota({
      uid: authedUser.uid, category: previewPhone ? "phonePreview" : "speaking", limit: DAILY_LIMITS.speaking,
    });
    if (!quota.allowed) return res.status(429).json({
      error: previewPhone ? "Daily phone transcript preview limit reached." : "Daily speaking analysis limit reached",
      code: previewPhone ? "PHONE_PREVIEW_LIMIT" : "SPEAKING_QUOTA_REACHED",
    });
    if (phone && !review) transcript = ((await transcribeAudio(audioFile, pictureCard, transcriptionPrompt)) || "").slice(0, 8000);
    if (previewPhone) {
      if (!transcript.trim()) return res.status(422).json({ error: "No speech was recognized. Please record again." });
      const phoneExpires = Date.now() + 30 * 60 * 1000;
      return res.json({ transcript, phoneExpires, phoneReview: signPhone(transcript, phoneExpires).toString("hex") });
    }

    // Workbook recordings are graded with all answers after final submission.
    // This path still requires authentication and consumes the speaking quota above.
    if (req.body?.transcriptionOnly === true || req.body?.transcriptionOnly === "true") {
      return res.json({ transcript, quotaRemaining: quota.remaining });
    }

    // Day 17 tutor checkpoint needs a numeric 0–10 score. The regular speaking
    // endpoint returns prose feedback only; do not silently leave this homework
    // ungradable. Derive the question from a server-owned picture-card whitelist.
    if (pictureCard) {
      const card = getA1TutorRequestCard(req.body?.cardId);
      if (!card) return res.status(400).json({ error: "Choose a valid Goethe A1 picture card before recording." });
      if (!transcript.trim()) return res.status(422).json({ error: "No speech was recognized. Please record your request again." });
      const evaluation = await createChatCompletion([
        { role: "system", content: tutorRequestPrompt(card) },
        { role: "user", content: "Learner's German speech transcript: " + transcript },
      ], { temperature: 0.2, max_tokens: 380 });
      let scored;
      try { scored = parseA1TutorRequestScore(evaluation, card); }
      catch (scoringError) {
        console.warn("A1 tutor picture-card rubric invalid", scoringError.message);
        return res.status(502).json({ error: "Could not validate the speaking score. Please retry assessment; your recording is still on this device." });
      }
      auditAIRequest({
        route: "/speaking/analyze", uid: authedUser.uid, email: authedUser.email,
        metadata: { teil: "3", level: "A1", task: "A1-11", cardId: card.id, quotaRemaining: quota.remaining },
      });
      const assessment = await saveTutorSpeakingAssessment({ db: getFirestoreSafe(), uid: authedUser.uid, assignmentKey: "A1-11", scored });
      return res.json({ ...scored, ...assessment, transcript, quotaRemaining: quota.remaining });
    }

    const tutorTask = level === "A1" ? genericTutorTask(contextType, teil) : null;
    if (tutorTask) {
      if (!transcript.trim()) return res.status(422).json({ error: "No speech was recognized. Please record again." });
      const evaluation = await createChatCompletion([
        { role: "system", content: genericTutorPrompt(tutorTask) },
        { role: "user", content: "Learner's German speech transcript: " + transcript },
      ], { temperature: 0.2, max_tokens: 380 });
      const scored = parseGenericTutorScore(evaluation);
      const assessment = await saveTutorSpeakingAssessment({ db: getFirestoreSafe(), uid: authedUser.uid, assignmentKey: tutorTask.assignmentKey, scored });
      return res.json({ ...scored, ...assessment, transcript, quotaRemaining: quota.remaining });
    }

    const messages = [
      { role: "system", content: speakingPrompt({ teil, level, contextType, question: selectedTask?.text || question, interactionMode }) + (selectedTask ? "\n" + assessmentTaskPrompt(selectedTask) : "") },
      { role: "user", content: `User ${authedUser.uid || userId} speaking sample transcript: ${transcript}` },
    ];

    const feedback = await createChatCompletion(messages, { temperature: 0.35, max_tokens: 500 });

    auditAIRequest({
      route: "/speaking/analyze",
      uid: authedUser.uid,
      email: authedUser.email,
      metadata: {
        teil,
        level,
        quotaRemaining: quota.remaining,
        audioSource: req.file ? "multipart" : audioUrl ? "firebase_url" : "none",
      },
    });

    return res.json({ transcript, feedback, quotaRemaining: quota.remaining });
  } catch (err) {
    console.error("/speaking/analyze error", err);
    auditAIRequest({ route: "/speaking/analyze", uid: authedUser?.uid, email: authedUser?.email, success: false });
    if (/^(AUDIO_|NO_SPEECH_DETECTED|TRANSCRIPTION_)/.test(String(err?.code || ""))) { const mapped = audioHttpError(err); return res.status(mapped.status).json(mapped.body); }
    return res.status(err.status || 500).json({ error: err.message || "Failed to analyze speaking", code: err.code || "SPEAKING_ANALYSIS_FAILED" });
  }
});

app.post("/speaking/analyze-text", async (req, res) => {
  let authedUser;
  try {
    authedUser = await requireAuthenticatedUser(req, res);
    if (!authedUser) return;

    const { text, teil, level = "A2", targetLevel, question, userId = "guest" } = req.body || {};
    const trimmed = String(text || "").trim();

    const validationError =
      validateString(trimmed, { required: true, maxLength: 2000, label: "transcript" }) ||
      validateString(teil, { maxLength: 20, label: "teil" }) ||
      validateString(level, { maxLength: 10, label: "level" }) ||
      validateString(targetLevel, { maxLength: 10, label: "targetLevel" }) ||
      validateString(question, { maxLength: 500, label: "question" });

    if (validationError) return res.status(400).json({ error: validationError });
    const selectedTask = resolvePracticeTask("speaking", req.body?.taskId, level, { text: question });
    if (!ensureOpenAIConfigured(res)) return;

    const quota = await enforceUserQuota({ uid: authedUser.uid, category: "speaking", limit: DAILY_LIMITS.speaking });
    if (!quota.allowed) {
      log.warn("quota.blocked", { route: "/speaking/analyze-text", uid: authedUser.uid, category: "speaking" });
      return res.status(429).json({ error: "Daily speaking analysis limit reached" });
    }

    const messages = [
      { role: "system", content: speakingPrompt({ teil, level: targetLevel || level, question: selectedTask?.text || question }) + (selectedTask ? "\n" + assessmentTaskPrompt(selectedTask) : "") },
      { role: "user", content: `User ${authedUser.uid || userId} transcript: ${trimmed}` },
    ];

    const feedback = await createChatCompletion(messages, { temperature: 0.35, max_tokens: 500 });

    auditAIRequest({
      route: "/speaking/analyze-text",
      uid: authedUser.uid,
      email: authedUser.email,
      metadata: { teil, level, targetLevel, hasQuestion: Boolean(question), quotaRemaining: quota.remaining },
    });

    return res.json({ feedback, quotaRemaining: quota.remaining });
  } catch (err) {
    console.error("/speaking/analyze-text error", err);
    auditAIRequest({ route: "/speaking/analyze-text", uid: authedUser?.uid, email: authedUser?.email, success: false });
    return res.status(err.status || 500).json({ code: err.code || null, error: err.message || "Failed to analyze text" });
  }
});

app.post("/speaking/interaction-score", audioUpload, async (req, res) => {
  if (req.levelEnrollmentPractice && practiceBlocked(req,req.levelEnrollmentPractice.profile,req.levelEnrollmentPractice.rows)) return res.status(403).json({error:"This level is not currently available. Visit your account."});
  let authedUser;
  try {
    authedUser = await requireAuthenticatedUser(req, res);
    if (!authedUser) return;

    const { initialTranscript, followUpQuestion, teil, level = "A2", targetLevel, userId = "guest" } = req.body || {};
    let transcript = String(initialTranscript || "").trim();

    if (!transcript && req.file) transcript = (await transcribeAudio(req.file)) || "";

    const validationError =
      validateString(transcript, { required: true, maxLength: 1800, label: "transcript" }) ||
      validateString(followUpQuestion, { maxLength: 400, label: "followUpQuestion" }) ||
      validateString(teil, { maxLength: 20, label: "teil" }) ||
      validateString(level, { maxLength: 10, label: "level" }) ||
      validateString(targetLevel, { maxLength: 10, label: "targetLevel" });

    if (validationError) return res.status(400).json({ error: validationError });
    if (!ensureOpenAIConfigured(res)) return;

    const quota = await enforceUserQuota({ uid: authedUser.uid, category: "speaking", limit: DAILY_LIMITS.speaking });
    if (!quota.allowed) {
      log.warn("quota.blocked", { route: "/speaking/interaction-score", uid: authedUser.uid, category: "speaking" });
      return res.status(429).json({ error: "Daily speaking analysis limit reached" });
    }

    const messages = [
      {
        role: "system",
        content:
          speakingPrompt({ teil, level: targetLevel || level, question: followUpQuestion }) +
          " Return a 3-sentence breakdown and a score out of 10 for interaction quality.",
      },
      {
        role: "user",
        content: `User ${authedUser.uid || userId} follow-up answer to '${
          followUpQuestion || "prompt"
        }': ${transcript}`,
      },
    ];

    const feedback = await createChatCompletion(messages, { temperature: 0.35, max_tokens: 450 });

    auditAIRequest({
      route: "/speaking/interaction-score",
      uid: authedUser.uid,
      email: authedUser.email,
      metadata: { teil, level, targetLevel, hasQuestion: Boolean(followUpQuestion), quotaRemaining: quota.remaining },
    });

    return res.json({ feedback, transcript, quotaRemaining: quota.remaining });
  } catch (err) {
    console.error("/speaking/interaction-score error", err);
    auditAIRequest({ route: "/speaking/interaction-score", uid: authedUser?.uid, email: authedUser?.email, success: false });
    return res.status(500).json({ error: err.message || "Failed to score interaction" });
  }
});

app.post("/speaking/a1-mock-score", async (req, res) => {
  let authedUser;
  try {
    authedUser = await requireAuthenticatedUser(req, res);
    if (!authedUser) return;

    const attempts = Array.isArray(req.body?.attempts) ? req.body.attempts : [];
    const attemptId = String(req.body?.attemptId || "").trim().slice(0, 120);
    const mockId = await resolveA1MarkingSet({ db: getFirestoreSafe(), uid: authedUser.uid, attemptId, mockId: req.body?.mockId || "a1-mock-01" });
    if (attempts.length !== 3) {
      return res.status(400).json({ error: "Three speaking attempts are required." });
    }

    const normalizedAttempts = attempts.map((attempt) => ({
      teil: String(attempt?.teil || "").trim(),
      task: String(attempt?.task || "").trim().slice(0, 600),
      transcript: String(attempt?.transcript || "").trim().slice(0, 3000),
      analysisFeedback: String(attempt?.analysisFeedback || "").trim().slice(0, 2000),
    }));

    const expectedTeils = ["1", "2", "3"];
    const suppliedTeils = normalizedAttempts.map((attempt) => attempt.teil).sort();
    if (
      suppliedTeils.length !== expectedTeils.length ||
      suppliedTeils.some((teil, index) => teil !== expectedTeils[index])
    ) {
      return res.status(400).json({ error: "Teil 1, Teil 2 and Teil 3 are required." });
    }

    if (!ensureOpenAIConfigured(res)) return;

    const quota = await enforceUserQuota({
      uid: authedUser.uid,
      category: "speaking",
      limit: DAILY_LIMITS.speaking,
    });
    if (!quota.allowed) {
      return res.status(429).json({
        error: "Daily speaking analysis limit reached",
        code: "SPEAKING_QUOTA_REACHED",
      });
    }

    const messages = [
      { role: "system", content: a1MockSpeakingScorePrompt({ attempts: normalizedAttempts, mockId }) },
      { role: "user", content: "Return the final A1 mock speaking assessment as the required JSON object." },
    ];

    const reply = await createMockAssessment(messages, { temperature: 0.1, max_tokens: 1000 }, { partKeys: ["teil1", "teil2", "teil3"] });
    const cleanedReply = String(reply || "")
      .trim()
      .replace(/^\`\`\`(?:json)?\s*/i, "")
      .replace(/\s*\`\`\`$/i, "");

    let result;
    try {
      result = JSON.parse(cleanedReply);
    } catch (_error) {
      return res.status(502).json({
        error: "Falowen could not read the speaking assessment safely. Please try marking again.",
        code: "INVALID_SPEAKING_ASSESSMENT",
      });
    }

    const numericScore = Math.max(0, Math.min(25, Number(result?.score) || 0));
    result.score = numericScore;
    result.maxScore = 25;
    result.passed = numericScore >= 15;
    result.level_mismatch = Boolean(result?.level_mismatch);

    if (attemptId) {
      const db = getFirestoreSafe();
      if (!db) {
        return res.status(503).json({ error: "Mock exam storage is unavailable." });
      }
      try {
        await persistVerifiedA1MockSection({
          db,
          admin,
          uid: authedUser.uid,
          attemptId,
          section: "sprechen",
          score: numericScore,
          source: "/speaking/a1-mock-score",
        });
      } catch (verificationError) {
        const code = String(verificationError?.code || "");
        const statusCode =
          code === "A1_MOCK_ATTEMPT_NOT_FOUND"
            ? 404
            : code === "A1_MOCK_ATTEMPT_FORBIDDEN"
              ? 403
              : code === "A1_MOCK_ALREADY_COMPLETED"
                ? 409
                : 500;
        return res.status(statusCode).json({
          error: verificationError?.message || "Could not verify the Sprechen result for this mock attempt.",
          code: code || "A1_MOCK_SPRECHEN_VERIFY_FAILED",
        });
      }
    }

    auditAIRequest({
      route: "/speaking/a1-mock-score",
      uid: authedUser.uid,
      email: authedUser.email,
      metadata: {
        attemptsCount: normalizedAttempts.length,
        score: numericScore,
        passed: result.passed,
        levelMismatch: result.level_mismatch,
        quotaRemaining: quota.remaining,
      },
    });

    return res.json({ result, quotaRemaining: quota.remaining });
  } catch (err) {
    console.error("/speaking/a1-mock-score error", err);
    auditAIRequest({
      route: "/speaking/a1-mock-score",
      uid: authedUser?.uid,
      email: authedUser?.email,
      success: false,
    });
    return res.status(err?.status || (err?.code === "MOCK_MARKING_UNAVAILABLE" ? 503 : 500)).json({ code: err?.code || null, error: err.message || "Failed to score the A1 speaking mock." });
  }
});

app.post("/speaking/a2-mock-score", async (req, res) => {
  let authedUser;
  let verifiedMockId = null;
  try {
    authedUser = await requireAuthenticatedUser(req, res);
    if (!authedUser) return;

    // Enforce Mock 1 / Mock 2 identity BEFORE any verified score write.
    // Reapply this guard below for the original five-answer grading route.
    {
      const mockId = String(req.body?.mockId || "a2-mock-01");
      const attemptId = String(req.body?.attemptId || "").trim().slice(0, 120);
      if (attemptId) {
        const db = getFirestoreSafe();
        if (!db) return res.status(503).json({error:"Mock exam storage is unavailable."});
        const snap = await db.collection("a2MockExamUsers").doc(authedUser.uid).collection("attempts").doc(attemptId).get();
        if (!snap.exists) return res.status(404).json({code:"A2_MOCK_ATTEMPT_NOT_FOUND",error:"Mock attempt not found."});
        verifiedMockId = snap.data()?.mockId || "a2-mock-01";
        if (verifiedMockId !== mockId) {
          return res.status(409).json({code:"A2_MOCK_ATTEMPT_MISMATCH",error:"This speaking result belongs to another A2 mock."});
        }
        const prior = snap.data()?.verifiedSections?.sprechen;
        if (prior?.verified && Number.isFinite(Number(prior.score))) {
          return res.json({result:{score:Number(prior.score),maxScore:25,assessmentIdentity:`${mockId}-examiner-verified`,verified:true,reused:true}});
        }
      }
      if (!isA2SpeakingAttemptBindingSafe({ mockId, attemptId, verifiedMockId })) {
        return res.status(409).json({code:"A2_MOCK_ATTEMPT_MISMATCH",error:"A2 mock attempt verification failed."});
      }
    }

    // Verify authenticated, immutable examiner receipts for either A2 mock.
    // No additional OpenAI marking call is required.
    if (Object.prototype.hasOwnProperty.call(req.body || {}, "examinerSessionIds")) {
      const mockId = String(req.body?.mockId || "a2-mock-01");
      const attemptId=String(req.body?.attemptId || "").trim().slice(0,120);
      const db=getFirestoreSafe();
      if (!db) return res.status(503).json({error:"Mock exam storage is unavailable."});
      try {
        const {scoreA2ExaminerSnapshots,bindLegacyMock2ExaminerReceipts}=require("./a2MockExaminerScore");
        if (mockId === "a2-mock-02") {
          await bindLegacyMock2ExaminerReceipts({
            db,admin,uid:authedUser.uid,attemptId,sessionIds:req.body.examinerSessionIds,
          });
        }
        const result=await scoreA2ExaminerSnapshots({
          db,uid:authedUser.uid,attemptId,sessionIds:req.body.examinerSessionIds,mockId,
        });
        await persistVerifiedA2MockSection({
          db,admin,uid:authedUser.uid,attemptId,section:"sprechen",
          score:result.score,source:"/speaking/a2-mock-score:verified-examiner",mockId,
        });
        return res.json({result});
      } catch (err) {
        return res.status(err?.status || (err?.code==="A2_MOCK_ALREADY_COMPLETED" ? 409 : 503)).json({
          code:err?.code || "A2_MOCK_SPRECHEN_VERIFY_FAILED",
          error:err?.message || "Could not verify the speaking exam. Your completed Teils remain saved.",
        });
      }
    }

    const attempts = Array.isArray(req.body?.attempts) ? req.body.attempts : [];
    const attemptId = String(req.body?.attemptId || "").trim().slice(0, 120);
    if (attempts.length !== 5) {
      return res.status(400).json({ error: "Five speaking responses are required for the complete A2 mock." });
    }

    const normalizedAttempts = attempts.map((attempt) => ({
      id: String(attempt?.id || "").trim(),
      teil: String(attempt?.teil || "").trim(),
      task: String(attempt?.task || "").trim().slice(0, 600),
      transcript: String(attempt?.transcript || "").trim().slice(0, 3000),
      analysisFeedback: String(attempt?.analysisFeedback || "").trim().slice(0, 2000),
    }));

    const mockId = String(req.body?.mockId || "a2-mock-01");
    if (!["a2-mock-01", "a2-mock-02", "a2-mock-03", "a2-mock-04", "a2-mock-05", "a2-mock-06", "a2-mock-07", "a2-mock-08"].includes(mockId)) return res.status(400).json({ error: "Invalid A2 mock identity." });
    // Mock 2 is a browser-local practice flow. Never persist its scores into a
    // server-side Mock 1 attempt, even when the caller knows a valid attemptId.
    if (!isA2SpeakingAttemptBindingSafe({ mockId, attemptId, verifiedMockId })) {
      return res.status(400).json({ code: "A2_MOCK_ATTEMPT_MISMATCH", error: "A2 Mock 2 scores cannot be saved to a Mock 1 attempt." });
    }
    const expectedIds = (mockId === "a2-mock-02" || /^a2-mock-0[3-8]$/.test(mockId))
      ? ["t1_questions", "t1_answers", "t2_main", "t2_followups", "t3_plan"]
      : ["teil1_questions", "teil1_answers", "teil2_main", "teil2_followup", "teil3"];
    const suppliedIds = normalizedAttempts.map((attempt) => attempt.id).sort();
    const expectedSorted = [...expectedIds].sort();
    if (
      suppliedIds.length !== expectedSorted.length ||
      suppliedIds.some((id, index) => id !== expectedSorted[index])
    ) {
      return res.status(400).json({ error: "All five A2 speaking responses are required." });
    }

    if (!ensureOpenAIConfigured(res)) return;

    const quota = await enforceUserQuota({
      uid: authedUser.uid,
      category: "speaking",
      limit: DAILY_LIMITS.speaking,
    });
    if (!quota.allowed) {
      return res.status(429).json({
        error: "Daily speaking analysis limit reached",
        code: "SPEAKING_QUOTA_REACHED",
      });
    }

    const messages = [
      { role: "system", content: a2MockSpeakingScorePrompt({ attempts: normalizedAttempts, mockId }) },
      { role: "user", content: "Return the final A2 mock speaking assessment as the required JSON object." },
    ];

    const reply = await createMockAssessment(messages, { temperature: 0.1, max_tokens: 1000 }, { partKeys: ["teil1", "teil2", "teil3"] });
    const cleanedReply = String(reply || "")
      .trim()
      .replace(/^\`\`\`(?:json)?\s*/i, "")
      .replace(/\s*\`\`\`$/i, "");

    let result;
    try {
      result = JSON.parse(cleanedReply);
    } catch (_error) {
      return res.status(502).json({
        error: "Falowen could not read the speaking assessment safely. Please try marking again.",
        code: "INVALID_SPEAKING_ASSESSMENT",
      });
    }

    const numericScore = Math.max(0, Math.min(25, Number(result?.score) || 0));
    result.score = numericScore;
    result.maxScore = 25;
    result.passed = numericScore >= 15;
    result.level_mismatch = Boolean(result?.level_mismatch);

    if (attemptId) {
      const db = getFirestoreSafe();
      if (!db) {
        return res.status(503).json({ error: "Mock exam storage is unavailable." });
      }
      try {
        await persistVerifiedA2MockSection({
          db,
          admin,
          uid: authedUser.uid,
          attemptId,
          section: "sprechen",
          score: numericScore,
          source: "/speaking/a2-mock-score",
          mockId,
        });
      } catch (verificationError) {
        const code = String(verificationError?.code || "");
        const statusCode =
          code === "A2_MOCK_ATTEMPT_NOT_FOUND"
            ? 404
            : code === "A2_MOCK_ATTEMPT_FORBIDDEN"
              ? 403
              : code === "A2_MOCK_ALREADY_COMPLETED"
                ? 409
                : 500;
        return res.status(statusCode).json({
          error: verificationError?.message || "Could not verify the Sprechen result for this mock attempt.",
          code: code || "A2_MOCK_SPRECHEN_VERIFY_FAILED",
        });
      }
    }

    auditAIRequest({
      route: "/speaking/a2-mock-score",
      uid: authedUser.uid,
      email: authedUser.email,
      metadata: {
        attemptsCount: normalizedAttempts.length,
        score: numericScore,
        passed: result.passed,
        levelMismatch: result.level_mismatch,
        quotaRemaining: quota.remaining,
      },
    });

    return res.json({ result, quotaRemaining: quota.remaining });
  } catch (err) {
    console.error("/speaking/a2-mock-score error", err);
    auditAIRequest({
      route: "/speaking/a2-mock-score",
      uid: authedUser?.uid,
      email: authedUser?.email,
      success: false,
    });
    return res.status(err?.code === "MOCK_MARKING_UNAVAILABLE" ? 503 : 500).json({ code: err?.code || null, error: err.message || "Failed to score the A2 speaking mock." });
  }
});

app.post("/speaking/b1-mock-score", async (req, res) => {
  let authedUser;
  try {
    authedUser = await requireAuthenticatedUser(req, res);
    if (!authedUser) return;

    const attempts = Array.isArray(req.body?.attempts) ? req.body.attempts : [];
    const attemptId = String(req.body?.attemptId || "").trim().slice(0, 120);
    const mockId=String(req.body?.mockId || "b1-mock-01");
    if (!["b1-mock-01","b1-mock-02","b1-mock-03","b1-mock-04"].includes(mockId)) return res.status(400).json({error:"Unsupported B1 mock"});
    if (Object.prototype.hasOwnProperty.call(req.body || {}, "examinerSessionIds")) {
      // Same immutable-snapshot verification used by A2. Never charge for
      // a second AI grading pass; the examiner has already marked each Teil.
      const db=getFirestoreSafe();
      if (!db) return res.status(503).json({error:"B1 mock storage is unavailable."});
      try {
        const {scoreB1ExaminerSnapshots}=require("./b1MockExaminerScore");
        const result=await scoreB1ExaminerSnapshots({
          db,uid:authedUser.uid,attemptId,mockId,sessionIds:req.body.examinerSessionIds,
        });
        await persistVerifiedB1MockSection({
          db,admin,uid:authedUser.uid,attemptId,mockId,section:"sprechen",
          score:result.score,source:"/speaking/b1-mock-score:verified-examiner",
        });
        res.set("Cache-Control","private, no-store");
        return res.json({result,saved:true,verified:true});
      } catch(err) {
        return res.status(err?.status || (err?.code==="B1_MOCK_ALREADY_COMPLETED" ? 409 : 503))
          .json({code:err?.code || "B1_MOCK_EXAMINER_VERIFY_FAILED",
            error:err?.message || "Could not verify your saved B1 speaking parts. Retry verification."});
      }
    }
    // Mock 2 requires real examiner receipts, not unbound user-supplied
    // transcripts. Mock 1 retains its legacy recorder scoring for saved work.
    if (mockId==="b1-mock-02" || mockId==="b1-mock-03" || mockId==="b1-mock-04") return res.status(400).json({
      code:"B1_MOCK_EXAMINER_REQUIRED",
      error:"Use the three saved AI examiner sessions for this B1 mock.",
    });
    if (attempts.length !== 3) {
      return res.status(400).json({ error: "Three speaking responses are required for the complete B1 mock." });
    }

    const normalizedAttempts = attempts.map((attempt) => ({
      id: String(attempt?.id || "").trim(),
      teil: String(attempt?.teil || "").trim(),
      task: String(attempt?.task || "").trim().slice(0, 1600),
      transcript: String(attempt?.transcript || "").trim().slice(0, 7000),
      analysisFeedback: String(attempt?.analysisFeedback || "").trim().slice(0, 2500),
    }));

    const expectedIds = ["teil1", "teil2", "teil3"];
    const suppliedIds = normalizedAttempts.map((attempt) => attempt.id).sort();
    if (
      suppliedIds.length !== expectedIds.length ||
      suppliedIds.some((id, index) => id !== expectedIds[index])
    ) {
      return res.status(400).json({ error: "All three B1 speaking responses are required." });
    }
    if (!ensureOpenAIConfigured(res)) return;
    const quota = await enforceUserQuota({
      uid: authedUser.uid,
      category: "speaking",
      limit: DAILY_LIMITS.speaking,
    });
    if (!quota.allowed) {
      return res.status(429).json({
        error: "Daily speaking analysis limit reached",
        code: "SPEAKING_QUOTA_REACHED",
      });
    }

    const reply = await createMockAssessment(
      [
        { role: "system", content: b1MockSpeakingScorePrompt({ attempts: normalizedAttempts, mockId }) },
        { role: "user", content: "Return the final B1 mock speaking assessment as the required JSON object." },
      ],
      { temperature: 0.1, max_tokens: 1100 },
      { partKeys: ["teil1", "teil2", "teil3"] },
    );
    const cleanedReply = String(reply || "")
      .trim()
      .replace(/^\`\`\`(?:json)?\s*/i, "")
      .replace(/\s*\`\`\`$/i, "");

    let result;
    try {
      result = JSON.parse(cleanedReply);
    } catch (_error) {
      return res.status(502).json({
        error: "Falowen could not read the B1 speaking assessment safely. Please try marking again.",
        code: "INVALID_B1_SPEAKING_ASSESSMENT",
      });
    }

    const maxByPart = { teil1: 9, teil2: 10, teil3: 6 };
    Object.entries(maxByPart).forEach(([key, maxScore]) => {
      result.parts = result.parts || {};
      result.parts[key] = {
        ...(result.parts[key] || {}),
        score: Math.max(0, Math.min(maxScore, Number(result.parts?.[key]?.score) || 0)),
        maxScore,
      };
    });
    const numericScore = Number(
      (result.parts.teil1.score + result.parts.teil2.score + result.parts.teil3.score).toFixed(1),
    );
    result.score = Math.max(0, Math.min(25, numericScore));
    result.maxScore = 25;
    result.passed = result.score >= 15;
    result.level_mismatch = Boolean(result?.level_mismatch);

    if (attemptId) {
      const db = getFirestoreSafe();
      if (!db) return res.status(503).json({ error: "Mock exam storage is unavailable." });
      try {
        await persistVerifiedB1MockSection({
          db,
          admin,
          uid: authedUser.uid,
          attemptId,
          mockId,
          section: "sprechen",
          score: result.score,
          source: "/speaking/b1-mock-score",
        });
      } catch (verificationError) {
        const code = String(verificationError?.code || "");
        const statusCode =
          code === "B1_MOCK_ATTEMPT_NOT_FOUND" ? 404 :
          code === "B1_MOCK_ATTEMPT_FORBIDDEN" ? 403 :
          code === "B1_MOCK_ALREADY_COMPLETED" ? 409 : 500;
        return res.status(statusCode).json({
          error: verificationError?.message || "Could not verify the Sprechen result for this B1 mock attempt.",
          code: code || "B1_MOCK_SPRECHEN_VERIFY_FAILED",
        });
      }
    }

    auditAIRequest({
      route: "/speaking/b1-mock-score",
      uid: authedUser.uid,
      email: authedUser.email,
      metadata: {
        attemptsCount: normalizedAttempts.length,
        score: result.score,
        passed: result.passed,
        levelMismatch: result.level_mismatch,
        quotaRemaining: quota.remaining,
      },
    });

    return res.json({ result, quotaRemaining: quota.remaining });
  } catch (err) {
    console.error("/speaking/b1-mock-score error", err);
    auditAIRequest({
      route: "/speaking/b1-mock-score",
      uid: authedUser?.uid,
      email: authedUser?.email,
      success: false,
    });
    return res.status(err?.code === "MOCK_MARKING_UNAVAILABLE" ? 503 : 500).json({ code: err?.code || null, error: err.message || "Failed to score the B1 speaking mock." });
  }
});

app.post("/speaking/b2-mock-score", async (req, res) => {
  let authedUser;
  try {
    authedUser = await requireAuthenticatedUser(req, res);
    if (!authedUser) return;

    const attempts = Array.isArray(req.body?.attempts) ? req.body.attempts : [];
    if (attempts.length !== 2) {
      return res.status(400).json({ error: "Two speaking responses are required for the complete B2 mock." });
    }

    const normalizedAttempts = attempts.map((attempt) => ({
      id: String(attempt?.id || "").trim(),
      teil: String(attempt?.teil || "").trim(),
      task: String(attempt?.task || "").trim().slice(0, 2200),
      transcript: String(attempt?.transcript || "").trim().slice(0, 9000),
      analysisFeedback: String(attempt?.analysisFeedback || "").trim().slice(0, 2500),
    }));

    const expectedIds = ["teil1", "teil2"];
    const suppliedIds = normalizedAttempts.map((attempt) => attempt.id).sort();
    if (
      suppliedIds.length !== expectedIds.length ||
      suppliedIds.some((id, index) => id !== expectedIds[index])
    ) {
      return res.status(400).json({ error: "Both B2 speaking responses are required." });
    }

    if (!ensureOpenAIConfigured(res)) return;
    const quota = await enforceUserQuota({
      uid: authedUser.uid,
      category: "speaking",
      limit: DAILY_LIMITS.speaking,
    });
    if (!quota.allowed) {
      return res.status(429).json({
        error: "Daily speaking analysis limit reached",
        code: "SPEAKING_QUOTA_REACHED",
      });
    }

    const reply = await createMockAssessment(
      [
        { role: "system", content: b2MockSpeakingScorePrompt({ attempts: normalizedAttempts, selectedTopicId: req.body?.selectedTopicId }) },
        { role: "user", content: "Return the final B2 mock speaking assessment as the required JSON object." },
      ],
      { temperature: 0.1, max_tokens: 1100 },
      { partKeys: ["teil1", "teil2"] },
    );
    const cleanedReply = String(reply || "")
      .trim()
      .replace(/^\`\`\`(?:json)?\s*/i, "")
      .replace(/\s*\`\`\`$/i, "");

    let result;
    try {
      result = JSON.parse(cleanedReply);
    } catch (_error) {
      return res.status(502).json({
        error: "Falowen could not read the B2 speaking assessment safely. Please try marking again.",
        code: "INVALID_B2_SPEAKING_ASSESSMENT",
      });
    }

    const maxByPart = { teil1: 13, teil2: 12 };
    Object.entries(maxByPart).forEach(([key, maxScore]) => {
      result.parts = result.parts || {};
      result.parts[key] = {
        ...(result.parts[key] || {}),
        score: Math.max(0, Math.min(maxScore, Number(result.parts?.[key]?.score) || 0)),
        maxScore,
      };
    });

    result.score = Number(
      Math.max(
        0,
        Math.min(
          25,
          Number(result.parts.teil1.score || 0) + Number(result.parts.teil2.score || 0),
        ),
      ).toFixed(1),
    );
    result.maxScore = 25;
    result.passed = result.score >= 15;
    result.level_mismatch = Boolean(result?.level_mismatch);

    auditAIRequest({
      route: "/speaking/b2-mock-score",
      uid: authedUser.uid,
      email: authedUser.email,
      metadata: {
        attemptsCount: normalizedAttempts.length,
        score: result.score,
        passed: result.passed,
        levelMismatch: result.level_mismatch,
        quotaRemaining: quota.remaining,
      },
    });

    return res.json({ result, quotaRemaining: quota.remaining });
  } catch (err) {
    console.error("/speaking/b2-mock-score error", err);
    auditAIRequest({
      route: "/speaking/b2-mock-score",
      uid: authedUser?.uid,
      email: authedUser?.email,
      success: false,
    });
    return res.status(err?.code === "MOCK_MARKING_UNAVAILABLE" ? 503 : 500).json({ code: err?.code || null, error: err.message || "Failed to score the B2 speaking mock." });
  }
});

app.post("/speech-trainer/feedback", audioUpload, async (req, res) => {
  let authedUser;
  try {
    authedUser = await requireAuthenticatedUser(req, res);
    if (!authedUser) return;

    const { note = "", level = "B1", userId = "guest", audioUrl = "" } = req.body || {};

    const validationError =
      validateString(note, { maxLength: 300, label: "note" }) ||
      validateString(level, { maxLength: 10, label: "level" }) ||
      validateString(audioUrl, { maxLength: 3000, label: "audioUrl" });

    if (validationError) return res.status(400).json({ error: validationError });
    if (!ensureOpenAIConfigured(res)) return;

    let audioFile = req.file;
    if (!audioFile && audioUrl) {
      audioFile = await downloadAudioFromUrl(audioUrl);
    }

    if (!audioFile) {
      return res.status(400).json({ error: "Audio recording is required" });
    }

    const transcript = ((await transcribeAudio(audioFile)) || "").slice(0, 8000);

    const quota = await enforceUserQuota({ uid: authedUser.uid, category: "speechTrainer", limit: DAILY_LIMITS.speechTrainer });
    if (!quota.allowed) return res.status(429).json({ error: "Daily speech trainer limit reached", code: "SPEAKING_QUOTA_REACHED" });

    const messages = [
      { role: "system", content: speechTrainerPrompt({ level, note: String(note || "").trim() }) },
      { role: "user", content: transcript || "No words detected. Offer a one-line microphone troubleshooting tip in English." },
    ];

    const feedback = await createChatCompletion(messages, { temperature: 0.35, max_tokens: 420 });

    auditAIRequest({
      route: "/speech-trainer/feedback",
      uid: authedUser.uid,
      email: authedUser.email,
      metadata: {
        level,
        userId,
        quotaRemaining: quota.remaining,
        hasTranscript: Boolean(transcript),
        audioSource: req.file ? "multipart" : audioUrl ? "firebase_url" : "none",
      },
    });

    return res.json({ transcript: transcript || null, feedback, quotaRemaining: quota.remaining });
  } catch (err) {
    console.error("/speech-trainer/feedback error", err);
    auditAIRequest({ route: "/speech-trainer/feedback", uid: authedUser?.uid, email: authedUser?.email, success: false });
    if (/^(AUDIO_|NO_SPEECH_DETECTED|TRANSCRIPTION_)/.test(String(err?.code || ""))) { const mapped = audioHttpError(err); return res.status(mapped.status).json(mapped.body); }
    return res.status(500).json({ error: err.message || "Failed to run speech trainer", code: "SPEECH_TRAINER_FAILED" });
  }
});

app.post("/chatbuddy/respond", audioUpload, async (req, res) => {
  let authedUser;
  try {
    authedUser = await requireAuthenticatedUser(req, res);
    if (!authedUser) return;

    const { message, level = "B1", mode = "Lesson", lessonContext = null, sessionContext = null } = req.body || {};
    const requestedLevel = normalizeCefrLevel(level, "B1");

    if (!req.file && (!message || !String(message).trim())) {
      return res.status(400).json({ error: "A message or audio recording is required" });
    }

    const validationError =
      validateString(level, { maxLength: 10, label: "level" }) ||
      validateString(mode, { maxLength: 30, label: "mode" });

    if (validationError) return res.status(400).json({ error: validationError });
    if (!ensureOpenAIConfigured(res)) return;

    const effectiveLevel = await resolveStudentLevelForUser({ uid: authedUser.uid, fallbackLevel: requestedLevel });

    const quota = await enforceUserQuota({ uid: authedUser.uid, category: "chatbuddy", limit: DAILY_LIMITS.chatbuddy });
    if (!quota.allowed) {
      log.warn("quota.blocked", { route: "/chatbuddy/respond", uid: authedUser.uid, category: "chatbuddy" });
      return res.status(429).json({ error: "Daily chat buddy limit reached" });
    }

    let transcript = "";
    if (req.file) transcript = ((await transcribeAudio(req.file)) || "").slice(0, 8000);

    const trimmedMessage = String(message || "").trim();
    const combinedMessage = [trimmedMessage, transcript ? `Audio transcript: ${transcript}` : null]
      .filter(Boolean)
      .join("\n\n");

    const chatMessages = [
      { role: "system", content: chatBuddyPrompt({ level: effectiveLevel, mode, lessonContext, sessionContext }) },
      { role: "user", content: combinedMessage || transcript || "Student sent an empty message." },
    ];

    let fallbackUsed = false;
    let reply;

    try {
      reply = await createChatCompletion(chatMessages, { temperature: 0.55, max_tokens: 420 });
    } catch (err) {
      log.error("chatbuddy.completion.failed", { errorMessage: err?.message || "unknown", uid: authedUser.uid });
      fallbackUsed = true;
      reply = "Sorry, the chat buddy is unavailable right now. Please try again in a few moments or send a shorter message.";
    }

    auditAIRequest({
      route: "/chatbuddy/respond",
      uid: authedUser.uid,
      email: authedUser.email,
      metadata: { level: effectiveLevel, requestedLevel, mode, sessionState: sessionContext?.state || null, quotaRemaining: quota.remaining },
      success: !fallbackUsed,
    });

    return res.json({ reply, transcript: transcript || null, quotaRemaining: quota.remaining, degraded: fallbackUsed });
  } catch (err) {
    console.error("/chatbuddy/respond error", err);
    auditAIRequest({ route: "/chatbuddy/respond", uid: authedUser?.uid, email: authedUser?.email, success: false });
    return res.status(500).json({ error: err.message || "Failed to chat with buddy" });
  }
});



app.post("/speech/synthesize", async (req, res) => {
  let authedUser;
  const route = "/speech/synthesize";
  try {
    authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    const level = normalizeTtsLevel(req.body?.level);

    if (!text) {
      return res.status(400).json({ error: "Text is required", code: "missing_text" });
    }
    if (text.length > 1200) {
      return res.status(400).json({ error: "Text must be at most 1200 characters", code: "text_too_long" });
    }
    if (!level) {
      return res.status(400).json({ error: "Level must be one of A2, B1, B2, or C1", code: "invalid_level" });
    }
    if (!ensureOpenAIConfigured(res)) return;

    const quota = await enforceUserQuota({ uid: authedUser.uid, category: "tts", limit: DAILY_LIMITS.tts });
    if (!quota.allowed) {
      log.warn("quota.blocked", { route, uid: authedUser.uid, category: "tts" });
      return res.status(429).json({ error: "Daily speech synthesis limit reached", code: "quota_reached" });
    }

    const model = process.env.OPENAI_TTS_MODEL || "gpt-4o-mini-tts";
    const voice = process.env.OPENAI_TTS_VOICE || "marin";
    const speed = TTS_LEVEL_SPEED[level];
    const startedAt = Date.now();

    try {
      incrementCounter("openai_tts_requests", model);
      const speech = await getOpenAIClient().audio.speech.create({
        model,
        voice,
        input: text,
        response_format: "mp3",
        speed,
        instructions: TTS_INSTRUCTIONS,
      });
      const buffer = Buffer.from(await speech.arrayBuffer());
      incrementCounter("openai_tts_success", model);
      log.info("speech.synthesize.success", {
        uid: authedUser.uid,
        level,
        model,
        voice,
        speed,
        textLength: text.length,
        durationMs: Date.now() - startedAt,
        quotaRemaining: quota.remaining,
      });
      await auditAIRequest({
        route,
        uid: authedUser.uid,
        email: authedUser.email,
        metadata: { level, model, voice, speed, textLength: text.length, quotaRemaining: quota.remaining },
        success: true,
      });
      return res
        .status(200)
        .set({ "Content-Type": "audio/mpeg", "Cache-Control": "private, max-age=3600" })
        .send(buffer);
    } catch (err) {
      incrementCounter("openai_tts_errors", err?.code || err?.status || "unknown");
      log.error("speech.synthesize.failed", {
        uid: authedUser.uid,
        level,
        model,
        textLength: text.length,
        durationMs: Date.now() - startedAt,
        errorMessage: err?.message || "unknown",
        errorCode: err?.code || err?.status || "unknown",
      });
      await auditAIRequest({
        route,
        uid: authedUser.uid,
        email: authedUser.email,
        metadata: { level, model, textLength: text.length, errorCode: err?.code || err?.status || "unknown" },
        success: false,
      });
      return res.status(502).json({ error: "Speech generation failed", code: "speech_generation_failed" });
    }
  } catch (err) {
    console.error("/speech/synthesize error", err);
    await auditAIRequest({ route, uid: authedUser?.uid, email: authedUser?.email, success: false });
    return res.status(500).json({ error: "Failed to synthesize speech", code: "speech_synthesize_failed" });
  }
});

app.post("/speaking/custom-chat", async (req, res) => {
  let authedUser;
  try {
    authedUser = await requireAuthenticatedUser(req, res);
    if (!authedUser) return;

    const { message, level = "A1", history = [], mode = "Speaking", lessonContext = null, sessionContext = null } = req.body || {};
    const trimmedMessage = String(message || "").trim();
    const requestedLevel = normalizeCefrLevel(level, "A1");

    const validationError =
      validateString(trimmedMessage, { required: true, maxLength: 800, label: "message" }) ||
      validateString(level, { maxLength: 10, label: "level" }) ||
      validateString(mode, { maxLength: 30, label: "mode" });

    if (validationError) return res.status(400).json({ error: validationError });
    if (!ensureOpenAIConfigured(res)) return;

    const effectiveLevel = await resolveStudentLevelForUser({ uid: authedUser.uid, fallbackLevel: requestedLevel });

    const quota = await enforceUserQuota({ uid: authedUser.uid, category: "chatbuddy", limit: DAILY_LIMITS.chatbuddy });
    if (!quota.allowed) {
      log.warn("quota.blocked", { route: "/speaking/custom-chat", uid: authedUser.uid, category: "chatbuddy" });
      return res.status(429).json({ error: "Daily custom speaking chat limit reached" });
    }

    const safeHistory = sanitizePresentationHistory(history);
    const chatMessages = [
      { role: "system", content: customSpeakingChatPrompt({ level: effectiveLevel, mode, lessonContext, sessionContext }) },
      ...safeHistory,
      { role: "user", content: trimmedMessage },
    ];

    let fallbackUsed = false;
    let reply;

    try {
      reply = await createChatCompletion(chatMessages, { temperature: 0.6, max_tokens: 360 });
    } catch (err) {
      log.error("speaking.custom_chat.failed", { errorMessage: err?.message || "unknown", uid: authedUser.uid });
      fallbackUsed = true;
      reply = "Entschuldigung, der freie Sprechen-Chat ist gerade nicht verfügbar. Bitte versuche es gleich noch einmal.";
    }

    auditAIRequest({
      route: "/speaking/custom-chat",
      uid: authedUser.uid,
      email: authedUser.email,
      metadata: { level: effectiveLevel, requestedLevel, mode, sessionState: sessionContext?.state || null, quotaRemaining: quota.remaining },
      success: !fallbackUsed,
    });

    return res.json({ reply, quotaRemaining: quota.remaining, degraded: fallbackUsed });
  } catch (err) {
    console.error("/speaking/custom-chat error", err);
    auditAIRequest({ route: "/speaking/custom-chat", uid: authedUser?.uid, email: authedUser?.email, success: false });
    return res.status(500).json({ error: err.message || "Failed to run custom speaking chat" });
  }
});

app.post("/speaking/presentation-chat", async (req, res) => {
  let authedUser;
  try {
    authedUser = await requireAuthenticatedUser(req, res);
    if (!authedUser) return;

    const { message, level = "A1", history = [] } = req.body || {};
    const trimmedMessage = String(message || "").trim();
    const requestedLevel = normalizeCefrLevel(level);

    const validationError =
      validateString(trimmedMessage, { required: true, maxLength: 800, label: "message" }) ||
      validateString(level, { maxLength: 10, label: "level" });

    if (validationError) return res.status(400).json({ error: validationError });
    if (!ensureOpenAIConfigured(res)) return;

    const effectiveLevel = await resolveStudentLevelForUser({ uid: authedUser.uid, fallbackLevel: requestedLevel });

    const quota = await enforceUserQuota({ uid: authedUser.uid, category: "chatbuddy", limit: DAILY_LIMITS.chatbuddy });
    if (!quota.allowed) {
      log.warn("quota.blocked", { route: "/speaking/presentation-chat", uid: authedUser.uid, category: "chatbuddy" });
      return res.status(429).json({ error: "Daily presentation chat limit reached" });
    }

    const safeHistory = sanitizePresentationHistory(history);
    const answersDoneBeforeCurrent = countUserAnswers(safeHistory);
    const priorLearnerTurnCount = safeHistory.filter((item) => item?.role === "user").length;
    const isFirstLearnerTurn = priorLearnerTurnCount === 0;
    const currentMessageCountsAsAnswer = !isFirstLearnerTurn && isCountablePresentationAnswer(trimmedMessage);
    const cappedAnswersDone = Math.min(
      answersDoneBeforeCurrent + (currentMessageCountsAsAnswer ? 1 : 0),
      PRESENTATION_TURN_LIMIT
    );

    const chatMessages = [
      { role: "system", content: presentationCoachPrompt({ level: effectiveLevel, answersDone: cappedAnswersDone }) },
      ...safeHistory,
      { role: "user", content: trimmedMessage },
    ];

    let fallbackUsed = false;
    let reply;

    try {
      reply = await createChatCompletion(chatMessages, { temperature: 0.45, max_tokens: 520 });
    } catch (err) {
      log.error("presentation.chat.failed", { errorMessage: err?.message || "unknown", uid: authedUser.uid });
      fallbackUsed = true;
      reply = "Entschuldigung, der Präsentations-Chat ist gerade nicht verfügbar. Bitte versuche es gleich noch einmal.";
    }

    const completed = cappedAnswersDone >= PRESENTATION_TURN_LIMIT && !fallbackUsed;

    auditAIRequest({
      route: "/speaking/presentation-chat",
      uid: authedUser.uid,
      email: authedUser.email,
      metadata: { level: effectiveLevel, requestedLevel, quotaRemaining: quota.remaining, completed },
      success: !fallbackUsed,
    });

    return res.json({
      reply,
      answersDone: cappedAnswersDone,
      turnLimit: PRESENTATION_TURN_LIMIT,
      completed,
      quotaRemaining: quota.remaining,
      degraded: fallbackUsed,
    });
  } catch (err) {
    console.error("/speaking/presentation-chat error", err);
    auditAIRequest({ route: "/speaking/presentation-chat", uid: authedUser?.uid, email: authedUser?.email, success: false });
    return res.status(500).json({ error: err.message || "Failed to run presentation chat" });
  }
});


app.post("/speaking/presentation-upgrade", async (req, res) => {
  let authedUser;
  try {
    authedUser = await requireAuthenticatedUser(req, res);
    if (!authedUser) return;

    const { answer, level = "A1", mode = "a2-b1" } = req.body || {};
    const trimmedAnswer = String(answer || "").trim();
    const requestedLevel = normalizeCefrLevel(level);

    const validationError =
      validateString(trimmedAnswer, { required: true, maxLength: 800, label: "answer" }) ||
      validateString(level, { maxLength: 10, label: "level" }) ||
      validateString(mode, { maxLength: 30, label: "mode" });

    if (validationError) return res.status(400).json({ error: validationError });
    if (!ensureOpenAIConfigured(res)) return;

    const effectiveLevel = await resolveStudentLevelForUser({ uid: authedUser.uid, fallbackLevel: requestedLevel });

    const messages = [
      { role: "system", content: presentationUpgradePrompt({ level: effectiveLevel, mode }) },
      { role: "user", content: trimmedAnswer },
    ];

    const reply = await createChatCompletion(messages, { temperature: 0.35, max_tokens: 260 });

    auditAIRequest({
      route: "/speaking/presentation-upgrade",
      uid: authedUser.uid,
      email: authedUser.email,
      metadata: { level: effectiveLevel, requestedLevel, mode },
      success: true,
    });

    return res.json({ reply });
  } catch (err) {
    console.error("/speaking/presentation-upgrade error", err);
    auditAIRequest({ route: "/speaking/presentation-upgrade", uid: authedUser?.uid, email: authedUser?.email, success: false });
    return res.status(500).json({ error: err.message || "Failed to upgrade presentation answer" });
  }
});

app.post("/speaking/presentation-session", async (req, res) => {
  let authedUser;
  try {
    authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const {
      sessionId = "",
      topic = "",
      level = "A1",
      finalScript = "",
      chatHistory = [],
      answersDone = 0,
      completionStatus = "in_progress",
      commonErrorTags = [],
      rubric = {},
      studentName = "",
      tutorName = "Sir Felix",
    } = req.body || {};

    const validationError =
      validateString(sessionId, { maxLength: 120, label: "sessionId" }) ||
      validateString(topic, { maxLength: 120, label: "topic" }) ||
      validateString(level, { maxLength: 10, label: "level" }) ||
      validateString(finalScript, { maxLength: 6000, label: "finalScript" }) ||
      validateString(completionStatus, { maxLength: 40, label: "completionStatus" });

    if (validationError) return res.status(400).json({ error: validationError });

    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Storage unavailable" });

    const cleanedTags = Array.isArray(commonErrorTags)
      ? Array.from(new Set(commonErrorTags.map((tag) => String(tag || "").trim()).filter(Boolean))).slice(0, 10)
      : [];
    const safeChatHistory = sanitizePresentationHistory(chatHistory).slice(-30);
    const safeAnswersDone = Math.max(0, Math.min(PRESENTATION_TURN_LIMIT, Number(answersDone) || 0));

    const payload = {
      uid: authedUser.uid,
      topic: String(topic || "").trim() || "Custom topic",
      level: String(level || "A1").trim().toUpperCase(),
      finalScript: String(finalScript || "").trim(),
      chatHistory: safeChatHistory,
      answersDone: safeAnswersDone,
      completionStatus: String(completionStatus || "in_progress").trim(),
      commonErrorTags: cleanedTags,
      rubric: {
        grammar: Number(rubric?.grammar || 0),
        vocabulary: Number(rubric?.vocabulary || 0),
        pronunciationReadiness: Number(rubric?.pronunciationReadiness || 0),
        structure: Number(rubric?.structure || 0),
      },
      studentName: String(studentName || "").trim() || null,
      tutorName: String(tutorName || "").trim() || "Sir Felix",
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    const trimmedSessionId = String(sessionId || "").trim();
    if (trimmedSessionId) {
      const docRef = db.collection("presentationSessions").doc(trimmedSessionId);
      const snapshot = await docRef.get();

      if (snapshot.exists && snapshot.data()?.uid !== authedUser.uid) {
        return res.status(403).json({ error: "Cannot update this presentation session" });
      }

      if (snapshot.exists) {
        await docRef.set(payload, { merge: true });
      } else {
        await docRef.set({ ...payload, createdAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
      }
      return res.json({ ok: true, id: docRef.id });
    }

    const docRef = await db.collection("presentationSessions").add({ ...payload, createdAt: admin.firestore.FieldValue.serverTimestamp() });
    return res.json({ ok: true, id: docRef.id });
  } catch (err) {
    console.error("/speaking/presentation-session error", err);
    return res.status(500).json({ error: err.message || "Failed to save presentation session" });
  }
});

app.post("/speaking/presentation-session/delete", async (req, res) => {
  let authedUser;
  try {
    authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const { sessionId = "" } = req.body || {};
    const validationError = validateString(sessionId, { maxLength: 120, label: "sessionId" });
    if (validationError) return res.status(400).json({ error: validationError });

    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Storage unavailable" });

    const trimmedSessionId = String(sessionId || "").trim();
    if (!trimmedSessionId) return res.status(400).json({ error: "sessionId is required" });

    const docRef = db.collection("presentationSessions").doc(trimmedSessionId);
    const snapshot = await docRef.get();
    if (!snapshot.exists) return res.json({ ok: true, deleted: false });

    if (snapshot.data()?.uid !== authedUser.uid) {
      return res.status(403).json({ error: "Cannot delete this presentation session" });
    }

    await docRef.delete();
    return res.json({ ok: true, deleted: true, id: trimmedSessionId });
  } catch (err) {
    console.error("/speaking/presentation-session/delete error", err);
    return res.status(500).json({ error: err.message || "Failed to delete presentation session" });
  }
});

app.post("/speaking/presentation-session/history", async (req, res) => {
  let authedUser;
  try {
    authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const { limit = 10, startAfter = "" } = req.body || {};
    const safeLimit = Math.max(1, Math.min(30, Number(limit) || 10));
    const validationError = validateString(startAfter, { maxLength: 120, label: "startAfter" });
    if (validationError) return res.status(400).json({ error: validationError });

    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Storage unavailable" });

    let query = db
      .collection("presentationSessions")
      .where("uid", "==", authedUser.uid)
      .orderBy("createdAt", "desc")
      .limit(safeLimit);

    const trimmedStartAfter = String(startAfter || "").trim();
    if (trimmedStartAfter) {
      const startAfterRef = db.collection("presentationSessions").doc(trimmedStartAfter);
      const startAfterSnap = await startAfterRef.get();
      if (startAfterSnap.exists && startAfterSnap.data()?.uid === authedUser.uid) {
        query = query.startAfter(startAfterSnap);
      }
    }

    const snap = await query.get();

    const sessions = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    const nextCursor = snap.docs.length === safeLimit ? snap.docs[snap.docs.length - 1].id : "";

    return res.json({ sessions, nextCursor, hasMore: Boolean(nextCursor) });
  } catch (err) {
    console.error("/speaking/presentation-session/history error", err);
    return res.status(500).json({ error: err.message || "Failed to load presentation sessions" });
  }
});

app.post("/speaking/presentation-session/delete-all", async (req, res) => {
  let authedUser;
  try {
    authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const db = getFirestoreSafe();
    if (!db) return res.status(503).json({ error: "Storage unavailable" });

    const snap = await db
      .collection("presentationSessions")
      .where("uid", "==", authedUser.uid)
      .get();

    if (snap.empty) return res.json({ ok: true, deletedCount: 0 });

    const chunks = [];
    let current = [];
    snap.docs.forEach((doc) => {
      current.push(doc.ref);
      if (current.length === 400) {
        chunks.push(current);
        current = [];
      }
    });
    if (current.length) chunks.push(current);

    for (const refs of chunks) {
      const batch = db.batch();
      refs.forEach((ref) => batch.delete(ref));
      // eslint-disable-next-line no-await-in-loop
      await batch.commit();
    }

    return res.json({ ok: true, deletedCount: snap.docs.length });
  } catch (err) {
    console.error("/speaking/presentation-session/delete-all error", err);
    return res.status(500).json({ error: err.message || "Failed to delete all presentation sessions" });
  }
});

app.post("/tutor/placement", async (req, res) => {
  let authedUser;
  try {
    authedUser = await requireAuthenticatedUser(req, res);
    if (!authedUser) return;

    const { answers = [], targetLevel, userId = "guest" } = req.body || {};

    const validationError =
      validateAnswersArray(answers, { maxEntries: 8, maxTextLength: 700 }) ||
      validateString(targetLevel, { maxLength: 10, label: "targetLevel" });

    if (validationError) return res.status(400).json({ error: validationError });
    if (!ensureOpenAIConfigured(res)) return;

    const quota = await enforceUserQuota({ uid: authedUser.uid, category: "placement", limit: DAILY_LIMITS.placement });
    if (!quota.allowed) {
      log.warn("quota.blocked", { route: "/tutor/placement", uid: authedUser.uid, category: "placement" });
      return res.status(429).json({ error: "Daily placement attempts limit reached" });
    }

    const messages = [
      { role: "system", content: placementPrompt({ answers, targetLevel }) },
      {
        role: "user",
        content: `Student id ${authedUser.uid || userId}. Provide JSON with estimated_level, confidence, rationale, next_task_hint.`,
      },
    ];

    const reply = await createChatCompletion(messages, { temperature: 0.2, max_tokens: 400 });

    let placement;
    try {
      placement = JSON.parse(reply);
    } catch (_err) {
      placement = {
        estimated_level: targetLevel || "A2",
        confidence: 0.5,
        rationale: reply,
        next_task_hint: "Try a short speaking drill about your weekend and upload it for feedback.",
      };
    }

    auditAIRequest({
      route: "/tutor/placement",
      uid: authedUser.uid,
      email: authedUser.email,
      metadata: { targetLevel, answersCount: answers.length, quotaRemaining: quota.remaining },
    });

    return res.json({ placement, quotaRemaining: quota.remaining });
  } catch (err) {
    console.error("/tutor/placement error", err);
    auditAIRequest({ route: "/tutor/placement", uid: authedUser?.uid, email: authedUser?.email, success: false });
    return res.status(500).json({ error: err.message || "Failed to run placement" });
  }
});

app.get("/tutor/next-task", async (req, res) => {
  let authedUser;
  try {
    authedUser = await requireAuthenticatedUser(req, res, { allowGuest: false });
    if (!authedUser) return;

    const userId = String(req.query.userId || authedUser.uid || "guest");

    if (!ensureOpenAIConfigured(res)) return;

    const quota = await enforceUserQuota({
      uid: authedUser.uid,
      category: "nextTask",
      limit: DAILY_LIMITS.nextTask,
    });

    if (!quota.allowed) {
      log.warn("quota.blocked", { route: "/tutor/next-task", uid: authedUser.uid, category: "nextTask" });
      return res.status(429).json({ error: "Daily next-task limit reached" });
    }

    const messages = [
      {
        role: "system",
        content:
          "You are an AI tutor. Suggest the next micro-task for a German learner. " +
          "Keep it short: title, prompt, skill, and one tip. Respond as JSON.",
      },
      { role: "user", content: `Student id ${userId}. Offer a next actionable task for speaking or writing.` },
    ];

    const reply = await createChatCompletion(messages, { temperature: 0.35, max_tokens: 200 });

    let nextTask;
    try {
      nextTask = JSON.parse(reply);
    } catch (_err) {
      nextTask = {
        title: "Describe your last weekend",
        prompt: reply,
        skill: "Speaking",
        tip: "Use past tense verbs and 3 time markers (e.g., gestern, am Samstag, danach).",
      };
    }

    auditAIRequest({
      route: "/tutor/next-task",
      uid: authedUser.uid,
      email: authedUser.email,
      metadata: { userId, quotaRemaining: quota.remaining },
    });

    return res.json({ nextTask, quotaRemaining: quota.remaining });
  } catch (err) {
    console.error("/tutor/next-task error", err);
    auditAIRequest({ route: "/tutor/next-task", uid: authedUser?.uid, email: authedUser?.email, success: false });
    return res.status(500).json({ error: err.message || "Failed to fetch next task" });
  }
});

app.use((err, req, res, _next) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ error: err?.message || "Internal server error" });
});

module.exports = app;
module.exports._test = {
  isAttendanceSessionOpen,
  normalizeStudentCodeForAttendance,
};
