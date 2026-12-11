const assert = require("node:assert/strict");
const {
  MAX_RESUBMISSION_TRIES,
  MAX_TOTAL_SUBMISSION_ATTEMPTS,
  PASS_THRESHOLD_SCORE,
  evaluateResubmissionPolicy,
} = require("../resubmissionPolicy");

for (const level of ["A1", "A2", "B1"]) {
  assert.deepEqual(
    evaluateResubmissionPolicy({ score: 49, attempts: 1 }),
    { allowed: true, reason: "failed", nextAttempt: 2, remainingResubmissions: 2 },
    `${level} should allow the first resubmission after a score below 50`
  );
  assert.deepEqual(
    evaluateResubmissionPolicy({ score: 49, attempts: 2 }),
    { allowed: true, reason: "failed", nextAttempt: 3, remainingResubmissions: 1 },
    `${level} should allow the second resubmission after a score below 50`
  );
  assert.deepEqual(
    evaluateResubmissionPolicy({ score: 49, attempts: 3 }),
    { allowed: false, reason: "attempt_limit" },
    `${level} should block a fourth total submission`
  );
}

assert.equal(MAX_RESUBMISSION_TRIES, 2);
assert.equal(MAX_TOTAL_SUBMISSION_ATTEMPTS, 3);
assert.deepEqual(
  evaluateResubmissionPolicy({ score: null, attempts: 1 }),
  { allowed: false, reason: "awaiting_review" }
);
assert.deepEqual(
  evaluateResubmissionPolicy({ score: PASS_THRESHOLD_SCORE, attempts: 1 }),
  { allowed: false, reason: "passed" }
);

console.log("A1-B1 resubmission policy contract passed.");

const { isVoidedReassessment, isActiveScoreProjection, reconcileAttemptCounter } = require("../reassessmentPolicy");
const voided = {id:"old",reassessmentVoided:true,attempt:1,score:90,reassessmentGrantedAt:"2026-12-11T09:00:00Z"};
const second = {id:"second",attempt:2,submittedAt:"2026-12-11T08:00:00Z",score:45};
const third = {id:"third",attempt:3,submittedAt:"2026-12-11T08:30:00Z",score:50};
assert.equal(isVoidedReassessment(voided),true);
const restored = reconcileAttemptCounter({attemptDocuments:[second,third],voided:[voided],counter:{attempts:3,lastSubmissionId:"third"},historicalAttempts:3});
assert.equal(restored.attempts,2);
assert.equal(evaluateResubmissionPolicy({score:50,attempts:restored.attempts}).allowed,true);
assert.equal(evaluateResubmissionPolicy({score:50,attempts:restored.attempts}).nextAttempt,3);
assert.equal(reconcileAttemptCounter({attemptDocuments:[second],voided:[voided],counter:{attempts:3,passed:true,lastSubmissionId:"old"}}).useCounterReview,false);
assert.equal(reconcileAttemptCounter({attemptDocuments:[second],counter:{attempts:3},historicalAttempts:1}).attempts,3);
assert.equal(isActiveScoreProjection({submissionId:"old",score:90},[voided,second]),false);
assert.equal(isActiveScoreProjection({submissionPath:"submissions/old",score:90},[voided,second]),false);
assert.equal(isActiveScoreProjection({submissionId:"second",score:45},[voided,second]),true);
assert.equal(isActiveScoreProjection({score:90,date:"2026-12-11T08:15:00Z"},[voided,second]),false);
assert.equal(isActiveScoreProjection({score:90},[voided]),false);
const replacement = {id:"replacement",attempt:1,submittedAt:"2026-12-11T10:00:00Z"};
assert.equal(isActiveScoreProjection({score:65,date:"2026-12-11T10:30:00Z"},[voided,replacement]),true);
assert.equal(isActiveScoreProjection({score:90,reassessmentVoided:true},[]),false);
console.log("Voided reassessment counter and grade projection contracts passed.");

const { nextAttemptOrdinal, reviewMatchesAttempt } = require("../reassessmentPolicy");
assert.equal(nextAttemptOrdinal({attemptDocuments:[second,third],voided:[voided],counter:{attempts:3},attempts:2}),4);
assert.equal(nextAttemptOrdinal({attemptDocuments:[second],voided:[voided],counter:{attempts:2},attempts:1}),3);
assert.equal(nextAttemptOrdinal({attemptDocuments:[second],voided:[voided],counter:{attempts:1,lastAttemptNumber:7},attempts:1}),8);
const pending = {id:"pending",attemptNumber:3,submittedAt:"2026-12-11T10:00:00Z"};
const reused = {...pending,attemptNumber:2};
const oldReview = {submissionPath:"submissions/second",attemptNumber:2,score:45,date:"2026-12-11T10:30:00Z"};
assert.equal(reviewMatchesAttempt(oldReview,pending,[voided,second,pending]),false);
assert.equal(reviewMatchesAttempt(oldReview,reused,[voided,second,reused]),false);
assert.equal(reviewMatchesAttempt({attemptNumber:2,score:45,date:"2026-12-11T10:30:00Z"},reused,[voided,second,reused]),false);
assert.equal(reviewMatchesAttempt({submission_id:"pending",score:49},pending,[voided,second,pending]),true);
assert.equal(reviewMatchesAttempt({submission_path:"submissions/pending",score:49},pending,[voided,second,pending]),true);
assert.equal(reviewMatchesAttempt({attemptNumber:3,score:49,date:"2026-12-11T09:30:00Z"},pending,[voided,second,pending]),false);
console.log("Unique attempt ordinal and review provenance contracts passed.");
