const { pack, release, trialLeft, releasable } = require("./prepaid.cjs");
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
      // A single owner can reserve the remaining round, then give back the
      // unused portion only after confirmed shutdown, including guard retries.
      const hold = row.active?.ownerHold;
      let budget = reserving
        ? (await tx.get(total)).data() || { seats: 0, seconds: 0 }
        : null;
      const result = change(row, budget);
      if (hold && !row.active) {
        budget ??= (await tx.get(total)).data();
        const refund = row.ownerRefund;
        if (!Number.isInteger(refund) || refund < 0 || refund > hold)
          throw Error("Invalid owner settlement");
        budget.ownerSeconds20270102 -= refund;
        budget.seconds -= refund;
        delete row.ownerRefund;
      }
      tx.set(ref, row);
      if (budget) tx.set(total, budget);
      return result;
    });
}

function replacementTag(nonce) {
  return createHash("sha256").update("replace:" + nonce).digest("hex");
}

function service({
  store,
  verify,
  access,
  config,
  prepaid = false,
  checkout,
  connect,
  hangup,
  schedule,
  now = Date.now,
}) {
  // The fixed owner round gets its own counters, never a fresh session lock.
  // Keep the original attempts for replay protection and lifetime accounting.
  const usedCalls = (row) => config.ownerRound
    ? (row.ownerCalls20270102 ?? 0)
    : row.attempts.length;

  async function stop(key, nonce) {
    const id = await store(key, false, (row) => {
      const active = row.active;
      if (row.cleanup?.[nonce]) return row.cleanup[nonce];
      if (active?.nonce !== nonce) return;
      active.endedAt ??= Math.min(now(), active.deadline, active.lease);
      active.lease = 0;
      if (!active.id && active.deadline <= now()) release(row, now());
      return active.id;
    });
    if (!id) return;
    await hangup(id);
    await store(key, false, (row) => {
      if (row.cleanup?.[nonce] === id) {
        delete row.cleanup[nonce];
        if (!Object.keys(row.cleanup).length) delete row.cleanup;
      }
      if (row.active?.nonce === nonce) release(row, now());
    });
  }
  async function guard({ key, nonce, shutdownId }) {
    // Only the private task queue supplies a recovery handle. This path
    // intentionally does not depend on Firestore being available.
    if (shutdownId) return hangup(shutdownId);
    const next = await store(key, false, (row) => {
      if (row.cleanup?.[nonce]) return 0;
      const a = row.active;
      if (a?.nonce !== nonce) return null;
      const due = Math.min(a.lease, a.deadline);
      // Fence out late heartbeats before starting shutdown.
      if (due <= now()) {
        a.endedAt ??= due;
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
      !["check", "checkout"].includes(action) &&
      (typeof nonce !== "string" || !/^[a-f0-9-]{36}$/.test(nonce))
    )
      deny(400);
    if (action === "end") {
      await stop(key, nonce);
      return {};
    }
    if (!(config.students && prepaid) && !config.users.has(identity.uid)) deny(403);
    if (action === "beat") {
      await store(key, false, (row) => {
        const a = row.active;
        if (a?.nonce !== nonce || Math.min(a.deadline, a.lease) <= now())
          deny(410);
        a.lease = now() + 15000;
      });
      return {};
    }
    if (!["check", "start", "checkout"].includes(action)) deny(400);
    const lesson = lessonFor(body, await access(identity));
    if (action === "checkout") {
      if (!prepaid || !checkout) deny(403);
      await connect();
      return checkout(key, identity.uid, lesson);
    }
    if (action === "check") {
      // A scheduled guard can be delayed. Recover only this learner's expired
      // session, and never return a nonce or provider handle to the browser.
      const readStatus = () => store(key, config.ownerRound, (row, total) => {
        const active = row.active;
        const pending = Object.keys(row.cleanup || {});
        const due = active && Math.min(active.lease, active.deadline) <= now();
        return {
          retry: pending[0] || (due ? active.nonce : undefined),
          busy: Boolean(active || pending.length),
          ...(active?.id && !due && !pending.length
            ? { replace: replacementTag(active.nonce) } : {}),
          ...(config.ownerRound && !active ? {
            seconds: Math.max(0, Math.min(config.seconds,
              config.budget - (total.ownerSeconds20270102 || 0))),
          } : {}),
          ...(prepaid
            ? { pack, balance: row.balance || 0,
                ...(config.students ? {
                  trialSeconds: trialLeft(row) + (active?.trial ? releasable(active, now()) : 0),
                } : {}),
                reclaimable: active?.trial ? 0 : releasable(active, now()) }
            : { callsLeft: Math.max(0, config.calls - usedCalls(row)) }),
        };
      });
      let snapshot = await readStatus();
      if (snapshot.retry) {
        try {
          await guard({ key, nonce: snapshot.retry });
        } catch {
          // Unconfirmed shutdown must keep the slot reserved.
        }
        snapshot = await readStatus();
      }
      const { retry, ...status } = snapshot;
      if (!status.busy && status.callsLeft !== 0) await connect();
      return {
        mock: false,
        title: lesson.title,
        seconds: config.seconds,
        ...status,
      };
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
    // Never fall back from a stale free request to spending paid seconds.
    const trial = body.useTrial === true;
    if (trial && (!prepaid || !config.students || body.useCredit === true)) deny(403);
    if (prepaid && !trial && body.useCredit !== true) deny(402);
    const provider = await connect();
    // Compare with the exact call shown by check. A stale tab or replay must
    // never hang up a newer session, even if two replacements race.
    if (body.replace) {
      const previous = await store(key, !prepaid, (row, total) => {
        if (row.attempts.includes(nonce) || row.paidAttempts?.includes(nonce) ||
            Object.keys(row.cleanup || {}).length) deny(409);
        if (!row.active) return null;
        if (!row.active.id || replacementTag(row.active.nonce) !== body.replace) deny(409);
        if (!prepaid && (usedCalls(row) >= config.calls ||
            (!config.ownerRound && total.seconds + config.seconds > config.budget))) deny(429);
        if (prepaid) {
          const refund = Boolean(row.active.trial) === trial ? releasable(row.active, now()) : 0;
          if (!(trial ? trialLeft(row) : row.balance) && !refund) deny(402);
        }
        return row.active.nonce;
      });
      if (previous) {
        try {
          await stop(key, previous);
        } catch {
          deny(409);
        }
      }
    }
    const deadline = await store(key, !prepaid, (row, total) => {
      if (
        row.active ||
        Object.keys(row.cleanup || {}).length ||
        row.attempts.includes(nonce)
      )
        deny(409);
      if (prepaid) {
        const available = trial ? trialLeft(row) : row.balance;
        if (!available) deny(402);
        if (row.paidAttempts?.includes(nonce)) deny(409);
        const held = Math.min(config.seconds, available);
        if (trial) row.trialSeconds = available - held;
        else row.balance -= held;
        row.paidAttempts = [...(row.paidAttempts || []).slice(-255), nonce];
        const deadline = now() + held * 1000;
        row.active = { nonce, deadline, lease: now() + 15000, held, trial };
        return deadline;
      }
      const usedSeconds = config.ownerRound ? (total.ownerSeconds20270102 ?? 0) : total.seconds;
      const duration = config.ownerRound
        ? Math.min(config.seconds, config.budget - usedSeconds)
        : config.seconds;
      if (
        duration <= 0 ||
        (!row.attempts.length && total.seats >= config.seats) ||
        usedCalls(row) >= config.calls ||
        usedSeconds + duration > config.budget
      )
        deny(429);
      if (!row.attempts.length) total.seats++;
      if (config.ownerRound) {
        row.ownerCalls20270102 = usedCalls(row) + 1;
        total.ownerSeconds20270102 = usedSeconds + duration;
      }
      total.seconds += duration;
      row.attempts.push(nonce);
      const deadline = now() + duration * 1000;
      row.active = { nonce, deadline, lease: now() + 15000 };
      if (config.ownerRound && config.seconds > 120) {
        row.active.ownerHold = duration;
        row.active.reservedAt = now();
      }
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
        if (a.held) a.startedAt = now();
        return a.deadline - now();
      });
      return { answer: result.answer, remaining };
    } catch (error) {
      if (attached) await stop(key, nonce);
      else {
        if (result?.id) {
          // Cancellation or the deadline may have removed the original slot.
          // Save the late handle independently so a guard can always retry it.
          try {
            await store(key, false, (row) => {
              row.cleanup ??= {};
              row.cleanup[nonce] = result.id;
              if (row.active?.nonce === nonce) row.active.lease = 0;
            });
          } catch (storageError) {
            try {
              await hangup(result.id);
            } catch {
              // Preserve a retry independently when neither the database
              // write nor the first provider shutdown could be confirmed.
              await schedule({ key, nonce, shutdownId: result.id }, now());
            }
            throw storageError;
          }
          try {
            await stop(key, nonce);
          } catch (shutdownError) {
            // The original cutoff may already have run before start resolved.
            await schedule({ key, nonce }, now());
            throw shutdownError;
          }
        } else {
          await store(key, false, (row) => {
            if (row.active?.nonce === nonce) release(row, now());
          });
        }
      }
      throw error;
    }
  }
  return { request, guard };
}
module.exports = { service, firestoreStore };
