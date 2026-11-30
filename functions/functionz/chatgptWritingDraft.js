"use strict";

const { createHash } = require("node:crypto");
const { enrollmentDecision, enrollmentRows } = require("./levelEnrollmentAccess");
const { revisionAccess } = require("./chatgptPersonalRevision");

const READ = "get_my_falowen_writing_draft";
const UPDATE = "update_my_falowen_writing_draft";
const SCOPE = "falowen:drafts:write";
const LEVELS = ["B2", "C1", "C2"];
const MAX_TEXT = 30000;
const hash = (value) => createHash("sha256").update(value).digest("hex");
const revisionOf = (text, version) => hash(JSON.stringify([text, version ?? null]));
const unavailable = (message, target = {}) => ({ ...target, available: false, message });
const targetProperties = {
  program: { type: "string", enum: ["german"] },
  level: { type: "string", enum: LEVELS },
  day: { type: "integer", minimum: 1, maximum: 28 },
  chapter: { type: "string", maxLength: 25 },
  taskId: { type: "string", maxLength: 60 },
};
const editProperties = {
  operation: { type: "string", enum: ["replace_selection", "append", "replace_full"] },
  selection: { type: "string", minLength: 1, maxLength: MAX_TEXT },
  text: { type: "string", maxLength: MAX_TEXT },
  revision: { type: "string", pattern: "^[a-f0-9]{64}$" },
  requestId: { type: "string", pattern: "^[A-Za-z0-9_-]{8,100}$" },
  confirmed: { type: "boolean", const: true },
};

const tools = [READ, UPDATE].map((name) => {
  const write = name === UPDATE;
  return {
    name,
    title: write ? "Save my Schreiben draft edit" : "Read my Schreiben draft",
    description: write
      ? "Save an explicitly confirmed edit to an existing untimed Course Book draft. Read the draft first, show the intended change and wait for consent. Use exact, unique selected text for a sentence or paragraph, append verbatim, or replace the whole draft only when explicitly requested. Reuse requestId on retries."
      : "Read the exact saved text and revision of your own untimed German Course Book Schreiben draft. Specify the programme, level and day. Use before proposing a draft edit.",
    annotations: { readOnlyHint: !write, destructiveHint: write, idempotentHint: true, openWorldHint: false },
    securitySchemes: [{ type: "oauth2", scopes: write ? ["falowen:read", SCOPE] : ["falowen:read"] }],
    inputSchema: {
      type: "object",
      properties: write ? { ...targetProperties, ...editProperties } : targetProperties,
      required: ["program", "level", "day", ...(write ? ["operation", "text", "revision", "requestId", "confirmed"] : [])],
      additionalProperties: false,
    },
  };
});

function resolveTarget(args, lesson) {
  const { program, level, day } = args;
  if (program !== "german" || !LEVELS.includes(level) || !Number.isInteger(day) ||
      day < 1 || day > 28 || !lesson?.chapter || !lesson.writing ||
      (level !== "C1" && lesson.skillFocus !== "write")) return null;
  const taskId = `german-${level.toLowerCase()}-day-${day}-schreiben`;
  if ((args.chapter !== undefined && args.chapter !== lesson.chapter) ||
      (args.taskId !== undefined && args.taskId !== taskId)) return null;
  return {
    program, level, day, taskId, chapter: lesson.chapter,
    campusUrl: `https://www.falowen.app/campus/course/lesson/${level}/${day}?chapter=${encodeURIComponent(lesson.chapter)}&radio=done&view=write`,
  };
}

function applyEdit(current, { operation, selection, text }) {
  if (operation === "replace_full") return text;
  if (operation === "append") return current + text;
  if (operation !== "replace_selection" || typeof selection !== "string" ||
      !selection.trim() || selection.length > MAX_TEXT) return null;
  const index = current.indexOf(selection);
  if (index < 0 || current.indexOf(selection, index + 1) !== -1) return null;
  return current.slice(0, index) + text + current.slice(index + selection.length);
}

function validEdit(args) {
  return args.confirmed === true && typeof args.text === "string" && args.text.length <= MAX_TEXT &&
    typeof args.revision === "string" && /^[a-f0-9]{64}$/.test(args.revision) &&
    typeof args.requestId === "string" && /^[A-Za-z0-9_-]{8,100}$/.test(args.requestId);
}

async function writingDraft({ admin, session, student, name, args, lesson, canAccess, verifyOwner }) {
  if (process.env.CHATGPT_WRITING_DRAFTS_ENABLED !== "true") return unavailable("Draft editing is currently unavailable. Open Schreiben in Campus.");
  const write = name === UPDATE;
  if (write && !session.scope.split(/\s+/).includes(SCOPE)) {
    return unavailable("Reconnect Falowen in ChatGPT and grant optional draft-write permission.");
  }
  const properties = write ? { ...targetProperties, ...editProperties } : targetProperties;
  if (Object.keys(args).some((key) => !Object.hasOwn(properties, key)) || (write && !validEdit(args))) {
    return unavailable("Select a supported draft and explicitly confirm a valid edit.");
  }
  const target = resolveTarget(args, lesson);
  if (!target) return unavailable("This day, chapter or writing task has no supported Course Book draft.");

  const db = admin.firestore();
  const uid = session.uid;
  const auth = await admin.auth().getUser(uid);
  if (auth.uid !== uid || auth.disabled) return unavailable("Reconnect the active Falowen account.");
  const profileRef = db.collection("students").doc(student.id);
  const policyRef = db.collection("courseAccountAccess").doc(uid);
  const deletionRef = db.collection("accountDeletionRequests").doc(uid);
  return db.runTransaction(async (tx) => {
    const [profileDoc, policyDoc, deletionDoc] = await Promise.all([
      tx.get(profileRef), tx.get(policyRef), tx.get(deletionRef),
    ]);
    const profile = profileDoc.data();
    const policy = policyDoc.data() || {};
    const verifiedEmail = session.emailVerified && auth.emailVerified &&
      String(auth.email || "").toLowerCase() === String(session.email || "").toLowerCase();
    const linkedEmail = String(profile?.authEmail || profile?.loginEmail || profile?.email || "").trim().toLowerCase();
    const ownsProfile = profile?.uid ? profile.uid === uid : verifiedEmail && linkedEmail && linkedEmail === auth.email.toLowerCase();
    if (!ownsProfile || !canAccess(profile) || policy.examOnly === true ||
        ["pending", "processing", "completed"].includes(deletionDoc.data()?.status)) {
      return unavailable("Active Course Book access could not be verified.");
    }
    const rows = await enrollmentRows(profileRef, tx);
    const grant = revisionAccess(profile, rows, policy).german;
    const enrolled = grant?.current === target.level && grant.full.includes(target.level) &&
      !enrollmentDecision(rows.filter(row => row.level === target.level), "german").blocked.includes(target.level);
    const developerTesting = !enrolled && ["C1", "C2"].includes(target.level) &&
      verifyOwner({ session, student: { id: student.id, data: profile }, user: auth, policy });
    if (!enrolled && !developerTesting) return unavailable("An active enrolment for this level is required.");

    const idPart = (value) => String(value).trim().toLowerCase().replace(/[^a-z0-9._-]/g, "_").slice(0, 120);
    const code = profile.studentCode || profile.studentcode || student.id;
    const scopeKey = [uid, code, auth.email || ""].map(idPart).filter(Boolean).join("__");
    const chapterKey = idPart("chapter-" + target.chapter);
    const lock = db.collection("submissionLocks").doc([scopeKey, target.level.toLowerCase(), chapterKey].join("__"));
    const timed = db.collection("timedAssignmentAttempts").doc("timed__" + idPart(uid) + "__" + idPart(target.level + "-" + target.chapter));
    // A mock in a different course level cannot own this Course Book draft.
    // Keep the same-level active mock and exact task lock/timer protections.
    const mock = db.collection(target.level.toLowerCase() + "MockExamUsers")
      .doc(uid).collection("attempts").where("status", "==", "in_progress").limit(1);
    const [locked, timer, attempt] = await Promise.all([tx.get(lock), tx.get(timed), tx.get(mock)]);
    if (locked.exists || timer.exists || !attempt.empty) {
      return unavailable("Draft access is unavailable for timed, active mock or locked tutor work.", target);
    }

    const official = await tx.get(db.collection("submissions").where("studentId", "==", uid));
    const assignmentKey = target.level + "-" + target.chapter;
    if (official.docs.some(doc => {
      const value = doc.data();
      return [value.assignmentId, value.assignmentKey, value.canonicalAssignmentKey].includes(assignmentKey) ||
        (String(value.level || "").toUpperCase() === target.level &&
          (value.chapter === target.chapter || value.chapterKey === chapterKey || Number(value.day) === target.day));
    })) return unavailable("This writing task has an official submission.", target);

    const c2 = target.level === "C2";
    const owner = String(profile.studentCode || profile.studentcode || uid).trim().toLowerCase();
    if (!owner || owner.includes("/")) return unavailable("Your draft storage could not be verified.");
    const ref = c2
      ? db.collection("users").doc(uid).collection("c2Drafts").doc(`day-${target.day}`)
      : db.collection("writingProgress").doc(`${owner}__course`);
    const field = c2 ? "opinionDraft" : `standard${target.level}Day${target.day}GuidedWriting`;
    const draft = (await tx.get(ref)).data();
    if (!draft) return unavailable("No saved cloud draft. Open Schreiben in Campus and save any device-only work first.", target);
    if (c2 ? draft.ownerUid !== uid : draft.userId !== uid || draft.mode !== "course") {
      return unavailable("Your draft storage could not be verified.", target);
    }
    const entry = draft[field];
    if (draft.locked || draft.submitted || draft.timerRunning || entry?.locked || entry?.submitted || entry?.timerRunning) {
      return unavailable("This draft is unavailable while work is timed, submitted or locked.", target);
    }
    const current = c2 ? entry : entry?.finalEssay;
    if (typeof current !== "string" || !current.trim() || current.length > MAX_TEXT) {
      return unavailable("No supported cloud text. Open Schreiben in Campus and save any device-only work first.", target);
    }
    const version = c2 ? draft.opinionDraftEditVersion || draft.opinionDraftUpdatedAt : entry.editVersion || entry.updatedAt;
    const revision = revisionOf(current, version?.toMillis?.() ?? version);
    const canWrite = session.scope.split(/\s+/).includes(SCOPE);
    const result = { ...target, available: true, canWrite, developerTesting, text: current, revision };
    if (!write) return result;

    const receiptRef = db.collection("users").doc(uid).collection("chatgptDraftReceipts").doc(hash(`${uid}:${args.requestId}`));
    const digest = hash(JSON.stringify([target.taskId, args.revision, args.operation, args.selection, args.text]));
    const receipt = (await tx.get(receiptRef)).data();
    if (receipt) {
      if (receipt.digest !== digest) return unavailable("This request ID was used for a different edit.", target);
      return {
        ...result, saved: true, alreadyProcessed: true, receipt: args.requestId,
        savedRevision: receipt.revision, changedSinceSave: receipt.revision !== revision,
      };
    }
    if (args.revision !== revision) return unavailable("The cloud draft changed. Read it again and confirm the edit against the latest text.", target);
    const next = applyEdit(current, args);
    if (next === null) return unavailable("Select text that occurs exactly once in the saved draft.", target);
    if (!next.trim() || next.length > MAX_TEXT) return unavailable("The resulting draft must contain text and be at most 30,000 characters.", target);

    const stamp = new Date().toISOString();
    const editVersion = args.requestId;
    const savedRevision = revisionOf(next, editVersion);
    if (c2) {
      tx.update(ref, { opinionDraft: next, opinionDraftUpdatedAt: stamp, opinionDraftWriterId: "chatgpt", opinionDraftEditVersion: editVersion, writingFeedbackStale: Boolean(draft.writingFeedback) });
    } else {
      tx.update(ref, {
        [`${field}.finalEssay`]: next,
        [`${field}.combinedDraftMode`]: "manual",
        [`${field}.updatedAt`]: stamp,
        [`${field}.editVersion`]: editVersion,
        [`${field}.editedBy`]: "chatgpt",
        [`${field}.feedbackStale`]: Boolean(entry.analysisFeedback),
      });
    }
    tx.create(receiptRef, { digest, revision: savedRevision, createdAt: stamp });
    return { ...result, saved: true, text: next, revision: savedRevision, receipt: args.requestId };
  });
}

module.exports = { READ, UPDATE, SCOPE, tools, writingDraft, applyEdit, resolveTarget };
