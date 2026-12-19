import { getBackendUrl } from "./backendUrl";

// Refresh only when a student writes course work. Reuse the short-lived
// grant during autosaves. Firestore independently checks the live profile.
const grants = new Map();
const pending = new Map();
export async function ensureCourseSubmissionAccess(user, { force = false, refreshToken = false } = {}) {
  if (!user?.uid || typeof user.getIdToken !== "function") throw new Error("Sign in again to submit your work.");
  const uid = user.uid;
  const cached = grants.get(uid);
  if (!force && cached && cached.expiresAtMs > Date.now() + 10000) return cached;
  if (pending.has(uid)) {
    const inFlight = pending.get(uid);
    if (!refreshToken) return inFlight;
    // A recovery attempt must not reuse a grant requested with the old token.
    await inFlight.catch(() => {});
    return ensureCourseSubmissionAccess(user, { force: true, refreshToken });
  }
  const work = (async () => {
    grants.delete(uid);
    const token = refreshToken ? await user.getIdToken(true) : await user.getIdToken();
    const response = await fetch(getBackendUrl() + "/course/submission-access", {
      method: "POST", headers: { Authorization: "Bearer " + token }, cache: "no-store",
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.ok !== true || !(Number(data.expiresAtMs) > Date.now())) {
      const error = new Error(data.error || "Could not verify your course access. Please retry.");
      if (response.status === 401) error.code = "unauthenticated";
      if (response.status === 403) error.code = "course-access-denied";
      throw error;
    }
    grants.clear();
    grants.set(uid, data);
    return data;
  })();
  pending.set(uid, work);
  try { return await work; }
  finally { pending.delete(uid); }
}

export const isAiSubmissionConsentRequired = (error) => error?.code === "assessment-consent-required";

// Firestore returns a generic permission denial for the A1 final batch. Only
// substitute a consent-specific error if the learner's current choice confirms it.
export async function explainA1FinalWriteFailure(error, user, assignmentKey) {
  if (
    ["A1-7", "A1-8"].includes(assignmentKey) ||
    !["permission-denied", "firestore/permission-denied"].includes(error?.code)
  ) return error;

  try {
    await requireAiSubmissionPermission(user);
  } catch (reason) {
    if (isAiSubmissionConsentRequired(reason)) return reason;
  }
  return error;
}

// Do not cache this check: a learner can withdraw permission on another device.
export async function requireAiSubmissionPermission(user) {
  if (!user?.uid || typeof user.getIdToken !== "function") throw new Error("Sign in again to submit your work.");
  const token = await user.getIdToken();
  const response = await fetch(getBackendUrl() + "/privacy/ai", {
    headers: { Authorization: "Bearer " + token }, cache: "no-store",
  });
  if (!response.ok) throw new Error("Could not verify AI assessment permission. Please retry.");
  const data = await response.json();
  if (data?.version !== 1 || ![null, false, true].includes(data.allowed)) {
    throw new Error("Could not verify AI assessment permission. Please retry.");
  }
  if (data.allowed !== true) {
    const error = new Error("Enable AI assessment in Account before submitting. Your work has not been submitted.");
    error.code = "assessment-consent-required";
    throw error;
  }
}
