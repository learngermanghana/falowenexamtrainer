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
