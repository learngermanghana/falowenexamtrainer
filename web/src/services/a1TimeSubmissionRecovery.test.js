import { describeA1TimeSubmissionFailure, recoverA1TimeSubmission } from "./a1TimeSubmissionRecovery";
import { friendlySubmissionMessage } from "../studentSubmissionMessagesRuntime";

const fail = code => Object.assign(new Error(code), { code });
const setup = () => ({
  acquireAccess: jest.fn().mockResolvedValue({}),
  checkAssessmentConsent: jest.fn().mockResolvedValue(undefined),
  findExistingLock: jest.fn().mockResolvedValue(null),
  commit: jest.fn().mockResolvedValue(undefined),
});

test("success needs just the normal grant and one atomic commit", async () => {
  const f = setup();
  await expect(recoverA1TimeSubmission(f)).resolves.toEqual({ existingLock: null });
  expect(f.acquireAccess.mock.calls).toEqual([[false]]);
  expect(f.commit).toHaveBeenCalledTimes(1);
  expect(f.checkAssessmentConsent).not.toHaveBeenCalled();
});

test("recovers from an authorization rejection with fresh access, then retries once", async () => {
  const f = setup();
  f.commit.mockRejectedValueOnce(fail("permission-denied"));
  await recoverA1TimeSubmission(f);
  expect(f.acquireAccess.mock.calls).toEqual([[false], [true]]);
  expect(f.checkAssessmentConsent).toHaveBeenCalledTimes(1);
  expect(f.findExistingLock).toHaveBeenCalledTimes(1);
  expect(f.commit).toHaveBeenCalledTimes(2);
});

test("refreshes sign-in after a verified 401, not after a course entitlement denial", async () => {
  const f = setup();
  f.acquireAccess.mockRejectedValueOnce(fail("unauthenticated"));
  await recoverA1TimeSubmission(f);
  expect(f.acquireAccess.mock.calls).toEqual([[false], [true]]);
  expect(f.commit).toHaveBeenCalledTimes(1);
  const denied = setup();
  denied.acquireAccess.mockRejectedValueOnce(fail("course-access-denied"));
  await expect(recoverA1TimeSubmission(denied)).rejects.toMatchObject({ code: "course-access-denied" });
  expect(denied.acquireAccess.mock.calls).toEqual([[false]]);
  expect(denied.commit).not.toHaveBeenCalled();
});

test("a missing consent decision stops before the retry; an existing lock also stops it", async () => {
  const denied = setup();
  denied.commit.mockRejectedValueOnce(fail("permission-denied"));
  denied.checkAssessmentConsent.mockRejectedValueOnce(fail("assessment-consent-required"));
  await expect(recoverA1TimeSubmission(denied)).rejects.toMatchObject({ code: "assessment-consent-required" });
  expect(denied.commit).toHaveBeenCalledTimes(1);
  const locked = setup();
  const existingLock = { exists: () => true };
  locked.commit.mockRejectedValueOnce(fail("permission-denied"));
  locked.findExistingLock.mockResolvedValueOnce(existingLock);
  await expect(recoverA1TimeSubmission(locked)).resolves.toEqual({ existingLock });
  expect(locked.commit).toHaveBeenCalledTimes(1);
});

test("neither an ambiguous network failure nor a second denial causes another submit", async () => {
  const unavailable = setup();
  unavailable.commit.mockRejectedValueOnce(fail("unavailable"));
  await expect(recoverA1TimeSubmission(unavailable)).rejects.toMatchObject({ code: "unavailable" });
  expect(unavailable.commit).toHaveBeenCalledTimes(1);
  const denied = setup();
  denied.commit.mockRejectedValue(fail("permission-denied"));
  await expect(recoverA1TimeSubmission(denied)).rejects.toMatchObject({ code: "permission-denied" });
  expect(denied.commit).toHaveBeenCalledTimes(2);
});

test("permission errors are not reported as an expired sign-in", () => {
  const accessMessage = describeA1TimeSubmissionFailure(fail("permission-denied"));
  expect(accessMessage).toContain("check submission access for Day 11");
  expect(friendlySubmissionMessage(accessMessage)).toBe(accessMessage);
  expect(friendlySubmissionMessage("permission-denied: Missing or insufficient permissions.")).not.toMatch(/session|sign in/i);
  expect(friendlySubmissionMessage("unauthenticated")).toMatch(/session may have expired/i);
});
