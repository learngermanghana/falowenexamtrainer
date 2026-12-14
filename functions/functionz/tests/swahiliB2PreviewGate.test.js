jest.mock("../swahiliAccess", () => ({ readSwahiliAccess: jest.fn() }));
const { readSwahiliAccess } = require("../swahiliAccess");
const { registerSwahiliSubmissionRoute } = require("../swahiliSubmission");

test("B2 preview cannot submit official work before tutor validation", async () => {
  let handler;
  const app = { post: (_path, fn) => { handler = fn; } };
  const admin = { firestore: jest.fn(() => { throw new Error("must not access Firestore"); }) };
  registerSwahiliSubmissionRoute(app, { admin, getAuthedUser: async () => ({uid:"learner"}) });
  const req = { body: { level:"B2",day:1,title:"Mazingira",writing:{essay:Array(80).fill("neno").join(" ")},readingAnswers:{main:"a",detail:"b",stance:"c",inference:"d",evidence:"e"} } };
  const res = { set: jest.fn(), status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  await handler(req,res);
  expect(res.status).toHaveBeenCalledWith(403);
  expect(admin.firestore).not.toHaveBeenCalled();
});

test("only the authenticated submit route sets the marking contract and starts the attempt", async () => {
  let handler;
  const ref = { path: "users/learner/swahiliLessons/day-2" };
  const consentRef = { path: "learnerAiConsent/learner" };
  const transaction = { set: jest.fn(), get: jest.fn(async ref => {
    if (ref !== consentRef) throw new Error("Unexpected transaction read");
    return { data: () => ({version:1,allowed:true}) };
  }) };
  const db = {
    runTransaction: callback => callback(transaction),
    collection: name => ({ doc: uid => name === "learnerAiConsent" && uid === "learner" ? consentRef : ({ collection: () => ({ doc: () => ref }) }) }),
  };
  const firestore = Object.assign(() => db, { FieldValue: { serverTimestamp: () => "server-time" } });
  readSwahiliAccess.mockResolvedValueOnce({ allowed: true, profile: { name: "Learner" } });
  registerSwahiliSubmissionRoute({ post: (_path, fn) => { handler = fn; } }, {
    admin: { firestore }, getAuthedUser: async () => ({ uid: "learner" }),
  });
  const res = { set: jest.fn(), status: jest.fn().mockReturnThis(), json: jest.fn() };
  await handler({ body: {
    level: "A1", day: 2, title: "Salamu", writing: { response: "Habari!" }, readingAnswers: {},
    autoMarkingContract: "spoofed", markingStatus: "completed", finalScore: 100, studentId: "other",
  } }, res);
  expect(transaction.get).toHaveBeenCalledWith(consentRef);
  expect(transaction.set).toHaveBeenCalledWith(ref, expect.objectContaining({
    autoMarkingContract: "swahili-workbook-v1", markingStatus: "pending",
    studentId: "learner", submittedAt: "server-time",
  }));
  expect(transaction.set.mock.calls[0][1]).not.toHaveProperty("finalScore");
  expect(res.json).toHaveBeenCalledWith({ ok: true });
});
