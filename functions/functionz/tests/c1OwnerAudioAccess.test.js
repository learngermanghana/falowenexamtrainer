const { verifiedC1CourseAudioPreview, verifiedOwnerPreview } = require("../chatgptOwnerCourseTesting");
const { validateCourseAudioKey } = require("../r2CourseAudio");

function fixture(overrides = {}) {
  const ownerEmail = "moxflex@gmail.com";
  const uid = "owner-test";
  const session = { uid, email: ownerEmail, emailVerified: true, ...overrides.session };
  const student = { id: uid, data: { uid, level: "A2", ...overrides.student } };
  const user = { uid, email: ownerEmail, emailVerified: true, ...overrides.user };
  const getUser = jest.fn(async () => user);
  const getPolicy = jest.fn(async () => ({ data: () => overrides.policy || {} }));
  const admin = {
    auth: () => ({ getUser }),
    firestore: () => ({ collection: () => ({ doc: () => ({ get: getPolicy }) }) }),
  };
  return { session, student, admin, getUser, getPolicy };
}

test("verified lower-level owner can preview approved C1 course audio", async () => {
  const f = fixture();
  expect(await verifiedC1CourseAudioPreview({ ...f, accessBlockReason: "c1_not_assigned" })).toBe(true);
  expect(f.getUser).toHaveBeenCalledWith(f.session.uid);
  expect(f.getPolicy).toHaveBeenCalledTimes(1);
});
test.each(["", "level_enrollment_blocked", "student_inactive", "payment_blocked", "contract_ended", "student_profile_missing"])("does not override %s", async accessBlockReason => {
  const f = fixture();
  expect(await verifiedC1CourseAudioPreview({ ...f, accessBlockReason })).toBe(false);
  expect(f.getUser).not.toHaveBeenCalled();
});
test.each([
  { session: { email: "student@example.test" } },
  { session: { emailVerified: false } },
  { user: { disabled: true } },
  { user: { emailVerified: false } },
  { user: { uid: "wrong-uid" } },
  { user: { email: "other@example.test" } },
  { student: { uid: "different-student" } },
  { student: { accountType: "exam_only" } },
  { policy: { examOnly: true } },
])("rejects unqualified identity %#", async overrides => {
  expect(await verifiedC1CourseAudioPreview({ ...fixture(overrides), accessBlockReason: "c1_not_assigned" })).toBe(false);
});
test("fails closed on Firebase failure", async () => {
  const f = fixture();
  f.getUser.mockRejectedValueOnce(new Error("Unavailable"));
  expect(await verifiedC1CourseAudioPreview({ ...f, accessBlockReason: "c1_not_assigned" })).toBe(false);
});
test("existing companion preview stays limited to approved read-only tools", async () => {
  const f = fixture();
  expect(await verifiedOwnerPreview({ ...f, name: "get_my_falowen_lesson_content", args: { level: "C1", day: 2 } })).toBe(true);
  expect(await verifiedOwnerPreview({ ...f, name: "submit_assignment", args: { level: "C1", day: 2 } })).toBe(false);
});
test("C1 signer still validates only the registered recording", () => {
  const key = "c1/day-02/falowen-c1-hoeren-kultur-und-identitat.mp3";
  expect(validateCourseAudioKey({ level: "C1", day: 2, key })).toBeTruthy();
  expect(validateCourseAudioKey({ level: "C1", day: 2, key: "c1/day-02/other.mp3" })).toBeNull();
  expect(validateCourseAudioKey({ level: "C1", day: 3, key })).toBeNull();
});
