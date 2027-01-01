const { createHash } = require("node:crypto");
const { deny, lessonFor } = require("./access.cjs");

// Keep the global count separate from each learner's heartbeat. Firestore retries
// transaction callbacks, so all provider and queue operations happen outside them.
function firestoreStore(db) {
  const total = db.doc("falowenLivePilot/german");
  return (key, reserving, change) =>
    db.runTransaction(async (tx) => {
      const ref = total.collection("usage").doc(key);
      const row = (await tx.get(ref)).data() || { attempts: [] };
      const budget = reserving
        ? (await tx.get(total)).data() || { seats: 0, seconds: 0 }
        : null;
      const result = change(row, budget);
      tx.set(ref, row);
      if (budget) tx.set(total, budget);
      return result;
    });
}

function service({
  store,
  verify,
  access,
  config,
  connect,
  hangup,
  schedule,
  now = Date.now,
}) {
  async function stop(key, nonce) {
    const id = await store(key, false, (row) => {
      const active = row.active;
      if (active?.nonce !== nonce) return;
      active.lease = 0;
      if (!active.id && active.deadline <= now()) delete row.active;
      return active.id;
    });
    if (!id) return;
    await hangup(id);
    await store(key, false, (row) => {
      if (row.active?.nonce === nonce) delete row.active;
    });
  }
  async function guard({ key, nonce }) {
    const next = await store(key, false, (row) => {
      const a = row.active;
      if (a?.nonce !== nonce) return null;
      const due = Math.min(a.lease, a.deadline);
      // Fence out late heartbeats before starting shutdown.
      if (due <= now()) {
        a.lease = 0;
        return 0;
      }
      return due;
    });
    if (next === null) return;
    if (next === 0) return stop(key, nonce);
    await schedule({ key, nonce }, next);
  }
  async function request(token, body) {
    if (!token) deny(401);
    const identity = await verify(token).catch(() => null);
    if (!identity?.uid) deny(401);
    const key = createHash("sha256").update(identity.uid).digest("hex");
    const { action, nonce, sdp, section } = body;
    if (
      action !== "check" &&
      (typeof nonce !== "string" || !/^[a-f0-9-]{36}$/.test(nonce))
    )
      deny(400);
    if (action === "end") {
      await stop(key, nonce);
      return {};
    }
    if (!config.users.has(identity.uid)) deny(403);
    if (action === "beat") {
      await store(key, false, (row) => {
        const a = row.active;
        if (a?.nonce !== nonce || Math.min(a.deadline, a.lease) <= now())
          deny(410);
        a.lease = now() + 15000;
      });
      return {};
    }
    if (!["check", "start"].includes(action)) deny(400);
    const lesson = lessonFor(body, await access(identity));
    if (action === "check") {
      await connect();
      return { mock: false, title: lesson.title, seconds: config.seconds };
    }
    if (
      typeof sdp !== "string" ||
      sdp.length > 60000 ||
      !sdp.startsWith("v=0\r\n") ||
      !/^m=audio /m.test(sdp) ||
      /^m=video/im.test(sdp) ||
      typeof section !== "string"
    )
      deny(400);
    const provider = await connect();
    const deadline = await store(key, true, (row, total) => {
      if (row.active || row.attempts.includes(nonce)) deny(409);
      if (
        (!row.attempts.length && total.seats >= config.seats) ||
        row.attempts.length >= config.calls ||
        total.seconds + config.seconds > config.budget
      )
        deny(429);
      if (!row.attempts.length) total.seats++;
      total.seconds += config.seconds;
      row.attempts.push(nonce);
      const deadline = now() + config.seconds * 1000;
      row.active = { nonce, deadline, lease: now() + 15000 };
      return deadline;
    });
    let result,
      attached = false;
    try {
      // Arm the absolute cutoff before creating a billable session.
      await schedule({ key, nonce }, deadline);
      if (now() >= deadline) deny(410);
      result = await provider.start(sdp, section, lesson);
      if (!result.id || !result.answer) deny(503);
      await store(key, false, (row) => {
        const a = row.active;
        if (a?.nonce !== nonce || Math.min(a.deadline, a.lease) <= now())
          deny(410);
        a.id = result.id;
      });
      attached = true;
      await schedule({ key, nonce }, now() + 15000);
      const remaining = await store(key, false, (row) => {
        const a = row.active;
        if (a?.nonce !== nonce || Math.min(a.deadline, a.lease) <= now())
          deny(410);
        return a.deadline - now();
      });
      return { answer: result.answer, remaining };
    } catch (error) {
      if (attached) await stop(key, nonce);
      else {
        if (result?.id) await hangup(result.id);
        await store(key, false, (row) => {
          if (row.active?.nonce === nonce) delete row.active;
        });
      }
      throw error;
    }
  }
  return { request, guard };
}
module.exports = { service, firestoreStore };
