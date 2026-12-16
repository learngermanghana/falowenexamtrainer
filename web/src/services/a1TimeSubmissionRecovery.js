const codeOf = error => String(error?.code || "").split("/").pop();

// Only retry definite authorization failures. Never replay an uncertain
// commit or a post-commit verification failure. Both commit attempts use
// the same submission reference and deterministic lock.
export async function recoverA1TimeSubmission({ acquireAccess, checkAssessmentConsent, findExistingLock, commit }) {
  let refreshed = false;
  try {
    await acquireAccess(false);
  } catch (error) {
    if (codeOf(error) !== "unauthenticated") throw error;
    await acquireAccess(true);
    refreshed = true;
  }

  try {
    await commit();
  } catch (error) {
    if (!["permission-denied", "unauthenticated"].includes(codeOf(error))) throw error;
    if (!refreshed) await acquireAccess(true);
    await checkAssessmentConsent();
    const existingLock = await findExistingLock();
    if (existingLock?.exists()) return { existingLock };
    await commit();
  }
  return { existingLock: null };
}

export function describeA1TimeSubmissionFailure(error) {
  const keepAnswers = "Keep this page open so you can copy your answers if needed.";
  switch (codeOf(error)) {
    case "unauthenticated":
    case "user-token-expired":
    case "user-disabled":
      return `Falowen could not verify your sign-in. ${keepAnswers} Copy your answers before signing in again.`;
    case "assessment-consent-required":
      return `Falowen could not confirm current AI assessment permission for Day 11. ${keepAnswers} Check Account → AI permission, or ask your teacher for help.`;
    case "course-access-denied":
      return `Falowen could not verify course access for this submission. ${keepAnswers} Ask your teacher to check your A1 enrollment.`;
    case "permission-denied":
      return `Falowen could not verify permission to submit A1-7 after retrying. ${keepAnswers} Ask your teacher to check submission access for Day 11.`;
    case "unavailable":
    case "deadline-exceeded":
      return `Falowen could not confirm whether your work was submitted. ${keepAnswers} Check your submission status before trying again.`;
    default:
      return `Falowen could not verify your Day 11 submission. ${keepAnswers} Check the submission status or contact your teacher.`;
  }
}
