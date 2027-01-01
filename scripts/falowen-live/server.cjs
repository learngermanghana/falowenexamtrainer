// Deliberately separate from Vercel and deployed Functions. Run on the pilot host only.
const { createRequire } = require("node:module");
const { join } = require("node:path");
const { homedir } = require("node:os");
const deps = createRequire(join(__dirname, "../../functions/package.json"));
const {
  verifyGermanSubmissionAccess,
} = require("../../functions/functionz/germanSubmissionAccess");
const { pilot, limits } = require("./pilot.cjs");
const { providerFor } = require("../../functions/functionz/live/provider.cjs");

async function run(env) {
  if (env.LIVE_ENABLED !== "1") throw Error("Live disabled");
  process.umask(0o077);
  const config = limits(env);
  const mode = env.LIVE_PROVIDER || "mock";
  const provider = await providerFor(mode, env.OPENAI_API_KEY);
  const admin = deps("firebase-admin");
  admin.initializeApp();
  const service = pilot({
    path: join(homedir(), ".falowen-" + mode + ".sqlite"),
    config,
    provider,
    verify: (token) => admin.auth().verifyIdToken(token, true),
    access: (identity) =>
      verifyGermanSubmissionAccess(admin.firestore(), admin.auth(), identity),
  });
  // Fail closed across restarts. Never grant another slot until hangup succeeds.
  await service.sweep(true);
  const timer = setInterval(() => service.sweep(), 250);
  const express = deps("express");
  const app = express();
  app.use((req, res, next) => {
    if (req.get("Origin") !== "http://localhost:5173")
      return res.sendStatus(403);
    res.set({
      "Access-Control-Allow-Origin": "http://localhost:5173",
      "Access-Control-Allow-Headers": "Authorization, Content-Type",
      "Access-Control-Allow-Methods": "POST",
      "Cache-Control": "no-store",
    });
    if (req.method === "OPTIONS") return res.sendStatus(204);
    next();
  });
  app.post("/practice", express.json({ limit: "64kb" }), async (req, res) => {
    try {
      res.json(
        await service.request(
          /^Bearer (.+)$/.exec(req.get("Authorization"))?.[1],
          req.body,
        ),
      );
    } catch (e) {
      res.sendStatus(
        [401, 403, 409, 410, 429, 400].includes(e.status) ? e.status : 503,
      );
    }
  });
  app.use((err, req, res, next) => res.sendStatus(400));
  const server = app.listen(4179, "127.0.0.1");
  const shutdown = () =>
    server.close(async () => {
      clearInterval(timer);
      await service.sweep(true);
      service.close();
    });
  process.once("SIGTERM", shutdown);
  process.once("SIGINT", shutdown);
}
run(process.env).catch(() => {
  console.error(
    "Live disabled. Check pilot settings, credentials and model access.",
  );
  process.exit(1);
});
