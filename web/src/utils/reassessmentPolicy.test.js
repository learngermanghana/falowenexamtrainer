import { reviewMatchesAttempt } from "./reassessmentPolicy";
const old = {id:"old",attemptNumber:1,reassessmentVoided:true,reassessmentGrantedAt:"2026-12-11T09:00:00Z"};
const second = {id:"second",attemptNumber:2,submittedAt:"2026-12-11T08:30:00Z"};
const pending = {id:"pending",attemptNumber:3,submittedAt:"2026-12-11T10:00:00Z"};
test("linked old review never matches a pending attempt even if the ordinal was reused", () => {
  const duplicate = {...pending,attemptNumber:2};
  const grade = {submissionPath:"submissions/second",attemptNumber:2,date:"2026-12-11T10:30:00Z",score:45};
  expect(reviewMatchesAttempt(grade,duplicate,[old,second,duplicate])).toBe(false);
  expect(reviewMatchesAttempt({...grade,submissionPath:undefined},duplicate,[old,second,duplicate])).toBe(false);
  expect(reviewMatchesAttempt(grade,pending,[old,second,pending])).toBe(false);
  expect(reviewMatchesAttempt({...grade,submissionPath:"submissions/pending"},pending,[old,second,pending])).toBe(true);
});
test("unlinked ordinal is not enough to unlock a reassessment", () => {
  const history = [old,second,pending];
  expect(reviewMatchesAttempt({attemptNumber:3,score:45},pending,history)).toBe(false);
  expect(reviewMatchesAttempt({attemptNumber:3,score:45,date:"2026-12-11T09:30:00Z"},pending,history)).toBe(false);
  expect(reviewMatchesAttempt({attemptNumber:3,score:45,date:"2026-12-11T10:30:00Z"},pending,history)).toBe(true);
});