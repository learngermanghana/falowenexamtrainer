import { ensureCourseSubmissionAccess, requireAiSubmissionPermission } from "./courseSubmissionAccess";

jest.mock("./backendUrl", () => ({ getBackendUrl: () => "/api" }));

beforeEach(() => { global.fetch = jest.fn(); });
const granted = () => ({ ok: true, json: async () => ({ ok: true, expiresAtMs: Date.now() + 50000 }) });

test("forced recovery asks Firebase for a fresh ID token and gets a new server grant", async () => {
  const user = { uid: "fresh-auth", getIdToken: jest.fn().mockResolvedValueOnce("old-token").mockResolvedValueOnce("fresh-token") };
  fetch.mockResolvedValue(granted());
  await ensureCourseSubmissionAccess(user);
  await ensureCourseSubmissionAccess(user, { force: true, refreshToken: true });
  expect(user.getIdToken.mock.calls).toEqual([[], [true]]);
  expect(fetch.mock.calls.map(([, options]) => options.headers.Authorization)).toEqual(["Bearer old-token", "Bearer fresh-token"]);
});

test("fresh recovery waits for an older in-flight grant but does not reuse it", async () => {
  const user = { uid: "in-flight-auth", getIdToken: jest.fn().mockResolvedValue("token") };
  let resolveOld;
  fetch.mockReturnValueOnce(new Promise(resolve => { resolveOld = resolve; })).mockResolvedValueOnce(granted());
  const normal = ensureCourseSubmissionAccess(user);
  const fresh = ensureCourseSubmissionAccess(user, { force: true, refreshToken: true });
  await Promise.resolve();
  resolveOld(granted());
  await Promise.all([normal, fresh]);
  expect(user.getIdToken.mock.calls).toEqual([[], [true]]);
  expect(fetch).toHaveBeenCalledTimes(2);
});

test("401 sign-in and 403 course eligibility are distinguishable from assessment consent", async () => {
  const user = { uid: "denied-auth", getIdToken: jest.fn().mockResolvedValue("token") };
  fetch.mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({ error: "Sign in again." }) })
    .mockResolvedValueOnce({ ok: false, status: 403, json: async () => ({ error: "Active Full Course access is required." }) })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ version: 1, allowed: false }) });
  await expect(ensureCourseSubmissionAccess(user)).rejects.toMatchObject({ code: "unauthenticated" });
  await expect(ensureCourseSubmissionAccess(user)).rejects.toMatchObject({ code: "course-access-denied" });
  await expect(requireAiSubmissionPermission(user)).rejects.toMatchObject({ code: "assessment-consent-required" });
});
