const { getFunctions } = require("firebase-admin/functions");
const { verifyGermanSubmissionAccess } = require("../germanSubmissionAccess");
const { limits } = require("./access.cjs");
const { providerFor, hangup } = require("./provider.cjs");
const { service, firestoreStore } = require("./service.cjs");

function runtime(admin, config) {
  const auth = admin.auth(),
    db = admin.firestore();
  return service({
    config,
    prepaid: process.env.LIVE_PREPAID === "1",
    checkout: async (key, uid, lesson) => {
      const { email } = await auth.getUser(uid);
      return require("./prepaid.cjs").checkout(
        db,
        key,
        email,
        process.env.PAYSTACK_SECRET,
        fetch,
        lesson,
      );
    },
    store: firestoreStore(db),
    verify: (token) => auth.verifyIdToken(token, true),
    access: (id) => verifyGermanSubmissionAccess(db, auth, id),
    connect: () => providerFor("openai", process.env.OPENAI_API_KEY),
    hangup: (id) => hangup(process.env.OPENAI_API_KEY, id),
    schedule: (data, when) =>
      getFunctions()
        .taskQueue("locations/europe-west1/functions/falowenLiveGuard")
        .enqueue(data, { scheduleTime: new Date(when) }),
  });
}
async function practice(admin, req, res) {
  res.set("Cache-Control", "private, no-store");
  if (process.env.LIVE_ENABLED !== "1") return res.sendStatus(404);
  if (
    req.method !== "POST" ||
    !req.is("application/json") ||
    !req.body ||
    req.rawBody?.length > 65536
  )
    return res.sendStatus(400);
  try {
    const token = /^Bearer (.+)$/.exec(req.get("Authorization"))?.[1];
    return res.json(
      await runtime(admin, limits(process.env)).request(token, req.body),
    );
  } catch (error) {
    return res.sendStatus(
      [400, 401, 402, 403, 409, 410, 429].includes(error.status)
        ? error.status
        : 503,
    );
  }
}
// Outstanding shutdown tasks must continue even if new starts are disabled.
async function guard(admin, data) {
  try {
    await runtime(admin).guard(data);
  } catch {
    throw Error("Live shutdown task needs retry");
  }
}
module.exports = { practice, guard };
