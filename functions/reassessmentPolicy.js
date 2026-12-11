// Reassessment markers are written by staff, not by learners.
const isVoidedReassessment = row => row?.reassessmentVoided === true ||
  String(row?.status || "").trim().toLowerCase() === "voided_reassessment";

const time = value => {
  if (!value) return 0;
  if (typeof value.toMillis === "function") return value.toMillis();
  if (typeof value.toDate === "function") return value.toDate().getTime();
  if (typeof value.seconds === "number") return value.seconds * 1000 + Math.floor((value.nanoseconds || 0) / 1000000);
  if (typeof value === "number") return value > 100000000000 ? value : value * 1000;
  return Date.parse(value) || 0;
};
const submissionId = row => String(row?.submissionId || row?.submission_id || row?.submissionPath || row?.submission_path || "").trim().split("/").pop() || "";
const workId = row => String(row?.id || row?.submissionId || row?.submission_id || row?.submissionPath || "").trim().split("/").pop() || "";
const submittedAt = row => time(row?.resubmittedAt || row?.submittedAt || row?.createdAt || row?.timestamp || row?.date);
const reviewedAt = row => time(row?.markedAt || row?.scoredAt || row?.date || row?.createdAt || row?.created_at || row?.timestamp || row?.updatedAt);

// Only pass submissions of the same student and canonical assignment here.
// Explicit provenance takes precedence. Unlinked legacy projections must have
// a review date after reassessment and a demonstrably active replacement.
const isActiveScoreProjection = (row, submissions = []) => {
  if (isVoidedReassessment(row)) return false;
  const voided = submissions.filter(isVoidedReassessment);
  if (!voided.length) return true;
  const id = submissionId(row);
  if (id) return !voided.some(work => workId(work) === id);
  const active = submissions.filter(work => !isVoidedReassessment(work));
  if (!active.length || voided.some(work => !time(work.reassessmentGrantedAt))) return false;
  const reviewTime = reviewedAt(row);
  const lastVoid = Math.max(...voided.map(work => time(work.reassessmentGrantedAt)));
  return reviewTime > lastVoid && active.some(work => submittedAt(work) > lastVoid && submittedAt(work) <= reviewTime);
};

const attemptOrdinal = row => Math.max(0, ...[row?.attemptNumber, row?.attempt, row?.attempt_number, row?.originalAttemptNumber, row?.reassessmentOriginalAttempt].map(value => Number.isSafeInteger(Number(value)) ? Number(value) : 0));
const reviewMatchesAttempt = (row, latest, history = []) => {
  if (!latest || !isActiveScoreProjection(row, history)) return false;
  const explicit = submissionId(row);
  if (explicit) return explicit === workId(latest);
  const ordinal = attemptOrdinal(row);
  const latestOrdinal = attemptOrdinal(latest);
  const voided = history.some(isVoidedReassessment);
  if (ordinal && (ordinal !== latestOrdinal || history.filter(work => attemptOrdinal(work) === ordinal).length !== 1)) return false;
  const reviewTime = reviewedAt(row);
  const submitTime = submittedAt(latest);
  // A reassessed assignment never uses an undated, unlinked review to unlock a retry.
  if (voided) return Boolean(submitTime && reviewTime >= submitTime);
  return ordinal ? true : latestOrdinal === 1 || Boolean(submitTime && reviewTime >= submitTime);
};

const nextAttemptOrdinal = ({ attemptDocuments = [], voided = [], counter = {}, attempts = 0 }) =>
  1 + Math.max(attempts, Number(counter.lastAttemptNumber || 0), Number(counter.attempts || 0), ...[...attemptDocuments, ...voided].map(attemptOrdinal));

const reconcileAttemptCounter = ({ attemptDocuments = [], voided = [], counter = {}, historicalAttempts = 0 }) => {
  if (!voided.length) return { attempts: Math.max(Number(counter.attempts || 0), historicalAttempts), useCounterReview: true };
  // Once a void exists, ordinal numbers and old counters are not a count of
  // valid attempts. The caller re-reads the matching documents transactionally.
  const activeIds = new Set(attemptDocuments.map(workId).filter(Boolean));
  return {
    attempts: attemptDocuments.length,
    useCounterReview: Boolean(counter.lastSubmissionId && activeIds.has(String(counter.lastSubmissionId))),
  };
};
module.exports = { isVoidedReassessment, isActiveScoreProjection, reconcileAttemptCounter, nextAttemptOrdinal, reviewMatchesAttempt };
