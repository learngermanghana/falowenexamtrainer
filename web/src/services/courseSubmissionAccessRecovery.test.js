import { ensureCourseSubmissionAccess, explainA1FinalWriteFailure, requireAiSubmissionPermission } from "./courseSubmissionAccess";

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

describe("A1 final submission consent recovery", () => {
  const user = { uid: "demo", getIdToken: async () => "token" };
  const denied = Object.assign(new Error("Missing or insufficient permissions"), { code: "permission-denied" });

  test.each([null, false])("recognizes permission off (%s) only after a denied final write", async (allowed) => {
    fetch.mockResolvedValue({ ok: true, json: async () => ({ version: 1, allowed }) });
    await expect(explainA1FinalWriteFailure(denied, user, "A1-12.1")).resolves.toMatchObject({
      code: "assessment-consent-required",
    });
    expect(fetch).toHaveBeenCalledWith("/api/privacy/ai", expect.objectContaining({ cache: "no-store" }));
  });

  test.each([{ version: 1, allowed: true }, {}, null])("leaves the original denial intact when consent is not confirmed missing (%j)", async (data) => {
    fetch.mockResolvedValue({ ok: true, json: async () => data });
    await expect(explainA1FinalWriteFailure(denied, user, "A1-12.1")).resolves.toBe(denied);
  });

  test("leaves the original denial intact when the AI account service is unavailable", async () => {
    fetch.mockResolvedValue({ ok: false, status: 503 });
    await expect(explainA1FinalWriteFailure(denied, user, "A1-12.1")).resolves.toBe(denied);
  });

  test.each(["A1-7", "A1-8"])("doesn't prompt the tutor-only path (%s)", async (assignmentKey) => {
    await expect(explainA1FinalWriteFailure(denied, user, assignmentKey)).resolves.toBe(denied);
    expect(fetch).not.toHaveBeenCalled();
  });

  test("doesn't interpret network failures as missing permission", async () => {
    const error = Object.assign(new Error("Offline"), { code: "unavailable" });
    await expect(explainA1FinalWriteFailure(error, user, "A1-12.1")).resolves.toBe(error);
    expect(fetch).not.toHaveBeenCalled();
  });

  test("an explicit acceptance is seen on retry without signing in again", async () => {
    fetch.mockResolvedValueOnce({ ok: true, json: async () => ({ version: 1, allowed: null }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ version: 1, allowed: true }) });
    await expect(requireAiSubmissionPermission(user)).rejects.toMatchObject({ code: "assessment-consent-required" });
    await expect(requireAiSubmissionPermission(user)).resolves.toBeUndefined();
    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
