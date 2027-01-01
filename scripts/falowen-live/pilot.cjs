const { DatabaseSync } = require("node:sqlite");
const { createHash } = require("node:crypto");
const { getLessonsByLevel } = require("../../functions/data/lessonCatalog");
const {
  assignmentAllowed,
} = require("../../functions/functionz/germanSubmissionAccess");
const lesson = getLessonsByLevel("A2").find(
  (row) => row.day === 21 && row.assignmentId === "A2-8.21",
);

function deny(status) {
  throw Object.assign(new Error("Live unavailable"), { status });
}
function limits(env) {
  function bounded(key, max) {
    const n = Number(env["LIVE_" + key] ?? max);
    if (!Number.isInteger(n) || n < 1 || n > max) throw Error("Invalid " + key);
    return n;
  }
  const users = new Set(
    (env.LIVE_UIDS || "")
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean),
  );
  const seats = bounded("SEATS", 25);
  if (users.size > seats) throw Error("Too many pilot learners");
  return {
    users,
    seats,
    calls: bounded("CALLS", 4),
    seconds: bounded("SECONDS", 120),
    budget: bounded("MINUTES", 200) * 60,
  };
}

// One local pilot database. Keep only quota counters and transient shutdown handles.
function pilot({ path, config, verify, access, provider, now = Date.now }) {
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS quota (
      learner TEXT PRIMARY KEY, calls INTEGER, seconds INTEGER,
      active TEXT, session TEXT, deadline INTEGER, lease INTEGER);
    CREATE TABLE IF NOT EXISTS attempts (nonce TEXT PRIMARY KEY);`);
  const get = (learner) =>
    db.prepare("SELECT * FROM quota WHERE learner=?").get(learner);
  function reserve(learner, nonce) {
    db.exec("BEGIN IMMEDIATE");
    try {
      const row = get(learner);
      const total = db
        .prepare(
          "SELECT count(*) seats, coalesce(sum(seconds),0) seconds FROM quota",
        )
        .get();
      if (
        row?.active ||
        db.prepare("SELECT 1 FROM attempts WHERE nonce=?").get(nonce)
      )
        deny(409);
      if (
        (!row && total.seats >= config.seats) ||
        row?.calls >= config.calls ||
        total.seconds + config.seconds > config.budget
      )
        deny(429);
      const deadline = now() + config.seconds * 1000;
      db.prepare("INSERT INTO attempts VALUES (?)").run(nonce);
      db.prepare("INSERT OR REPLACE INTO quota VALUES (?,?,?,?,NULL,?,?)").run(
        learner,
        (row?.calls || 0) + 1,
        (row?.seconds || 0) + config.seconds,
        nonce,
        deadline,
        now() + 15000,
      );
      db.exec("COMMIT");
      return deadline;
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
  }

  const closing = new Map();
  const retryAt = new Map();
  async function stop(row) {
    if (!row?.active) return;
    if (retryAt.get(row.active) > now()) return;
    if (closing.has(row.active)) return closing.get(row.active);
    db.prepare("UPDATE quota SET lease=0 WHERE active=?").run(row.active);
    // A pending exchange checks the cancelled lease before delivering SDP.
    if (!row.session && now() < row.deadline) return;
    const task = (async () => {
      if (row.session) await provider.end(row.session);
      db.prepare(
        "UPDATE quota SET active=NULL, session=NULL, deadline=NULL, lease=NULL WHERE active=?",
      ).run(row.active);
    })();
    closing.set(row.active, task);
    try {
      await task;
      retryAt.delete(row.active);
    } catch (error) {
      retryAt.set(row.active, now() + 1000);
      throw error;
    } finally {
      closing.delete(row.active);
    }
  }
  function sweep(all = false) {
    const rows = db
      .prepare(
        "SELECT * FROM quota WHERE active IS NOT NULL AND (? OR min(deadline,lease)<=?)",
      )
      .all(+all, now());
    return Promise.allSettled(rows.map(stop));
  }
  async function request(token, { action, nonce, sdp, section }) {
    if (!token) deny(401);
    const identity = await verify(token).catch(() => null);
    if (!identity?.uid) deny(401);
    const learner = createHash("sha256").update(identity.uid).digest("hex");
    if (
      action !== "check" &&
      (typeof nonce !== "string" || !/^[a-f0-9-]{36}$/.test(nonce))
    )
      deny(400);
    if (action === "end" || action === "beat") {
      const row = get(learner);
      if (row?.active !== nonce) deny(410);
      if (action === "end") {
        await stop(row);
        return {};
      }
      if (
        !config.users.has(identity.uid) ||
        Math.min(row.deadline, row.lease) <= now()
      ) {
        await stop(row);
        deny(410);
      }
      db.prepare("UPDATE quota SET lease=? WHERE active=?").run(
        now() + 15000,
        nonce,
      );
      return {};
    }
    if (
      !config.users.has(identity.uid) ||
      !lesson ||
      !assignmentAllowed(
        await access(identity),
        lesson.level,
        lesson.assignmentId,
      )
    )
      deny(403);
    if (action === "check")
      return { mock: provider.mock, seconds: config.seconds };
    if (action !== "start" || typeof sdp !== "string" || !sdp.startsWith("v=0"))
      deny(400);
    // Reject a stale page if the server switched between mock and real mode.
    if (!provider.mock && !sdp.startsWith("v=0\r\n")) deny(400);
    if (
      /^m=video/im.test(sdp) ||
      (section !== undefined && typeof section !== "string")
    )
      deny(400);
    const deadline = reserve(learner, nonce);
    const response = await provider.start(sdp, section);
    const changed = db
      .prepare("UPDATE quota SET session=? WHERE active=?")
      .run(response.id, nonce).changes;
    if (!changed) {
      await provider.end(response.id);
      deny(410);
    }
    if (
      Math.min(deadline, get(learner).lease) <= now() ||
      (!provider.mock && !response.answer)
    ) {
      await stop(get(learner));
      deny(410);
    }
    return { answer: response.answer, remaining: deadline - now() };
  }
  return { request, sweep, close: () => db.close() };
}
module.exports = { pilot, limits };
