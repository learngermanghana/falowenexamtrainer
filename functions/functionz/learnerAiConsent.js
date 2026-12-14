// Both Firebase services use the same project. Client writes go through the authenticated API.
const VERSION = 1;
async function allowed(db, uid) {
  if (!db || typeof uid !== "string" || !uid || uid.includes("/") || uid === "guest") return false;
  const data = (await db.collection("learnerAiConsent").doc(uid).get()).data();
  return data?.version === VERSION && data.allowed === true;
}
async function requireConsent(db, uid) {
  if (!await allowed(db, uid)) {
    const error = new Error("AI permission not granted. Tutor review required.");
    error.code = "AI_CONSENT_REQUIRED";
    throw error;
  }
}
module.exports = { VERSION, allowed, requireConsent };

const routes = new Set([
  "/writing/ideas",
  "/writing/mark",
  "/discussion/correct",
  "/profile/biography/correct",
  "/grammar/ask",
  "/writing/a1-mock-score",
  "/writing/a2-mock-score",
  "/writing/b1-mock-score",
  "/writing/b2-mock-score",
  "/speaking/analyze",
  "/speaking/analyze-text",
  "/speaking/interaction-score",
  "/speaking/a1-mock-score",
  "/speaking/a2-mock-score",
  "/speaking/b1-mock-score",
  "/speaking/b2-mock-score",
  "/speech-trainer/feedback",
  "/chatbuddy/respond",
  "/speech/synthesize",
  "/speaking/custom-chat",
  "/speaking/presentation-chat",
  "/speaking/presentation-upgrade",
  "/tutor/placement",
  "/tutor/next-task"
]);
module.exports.routes = routes;
module.exports.register = function register(app, authenticate, getDb, serverTime) {
  async function preference(req,res) {
    res.set("Cache-Control","private, no-store");
    try {
      const user = await authenticate(req,res,{allowGuest:false});
      if (!user) return;
      const ref = getDb().collection("learnerAiConsent").doc(user.uid);
      if (req.method === "POST") {
        if (typeof req.body?.allowed !== "boolean" || req.body.version !== VERSION)
          return res.status(400).json({error:"Invalid AI preference."});
        await ref.set({version:VERSION, allowed:req.body.allowed, updatedAt:serverTime()});
        return res.json({allowed:req.body.allowed, version:VERSION});
      }
      const data = (await ref.get()).data();
      return res.json({version:VERSION, allowed:data?.version === VERSION && typeof data.allowed === "boolean" ? data.allowed : null});
    } catch { return res.status(503).json({error:"AI preferences unavailable."}); }
  }
  app.get("/privacy/ai", preference);
  app.post("/privacy/ai", preference);
  app.use(async (req,res,next) => {
    if (!routes.has(req.path.toLowerCase().replace(/\/$/,""))) return next();
    try {
      const user = await authenticate(req,res,{allowGuest:false});
      if (!user) return;
      if (!await allowed(getDb(),user.uid)) return res.status(403).json({
        code:"AI_CONSENT_REQUIRED", error:"AI is off. To use this feature, allow OpenAI processing in Account."
      });
      req.verifiedPracticeUser = user;
      return next();
    } catch { return res.status(503).json({error:"Could not verify AI permission. Please retry."}); }
  });
};
