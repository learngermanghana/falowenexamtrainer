const test = require("node:test");
const assert = require("node:assert/strict");
const {
  service,
  firestoreStore,
} = require("../../functions/functionz/live/service.cjs");
const {
  limits,
  lessonFor,
} = require("../../functions/functionz/live/access.cjs");
const { prompt } = require("../../functions/functionz/live/provider.cjs");
const lessons = require("../../functions/functionz/live/lessons.json");
const levels = ["A1", "A2", "B1", "B2", "C1", "C2"];
function start(level = "A1") {
  return {
    action: "start",
    level,
    day: 1,
    section: "grammar",
    nonce: crypto.randomUUID(),
    sdp: "v=0\r\nm=audio 9 RTP/AVP 0\r\n",
  };
}
function fixture(overrides = {}, env = {}) {
  const docs = new Map(),
    tasks = [],
    closed = [],
    calls = [];
  let time = 1000,
    lock = Promise.resolve();
  let offline = false;
  const db = {
    doc: (path) => ({
      create: async (row) => {
        if (docs.has(path)) throw Error("duplicate");
        docs.set(path, row);
      },
      path,
      collection: (name) => ({
        doc: (id) => ({ path: path + "/" + name + "/" + id }),
      }),
    }),
    runTransaction(work) {
      const job = lock.then(async () => {
        if (offline) throw Error("Firestore unavailable");
        const writes = [];
        const result = await work({
          get: async (ref) => ({
            data: () => structuredClone(docs.get(ref.path)),
          }),
          set: (ref, row) => writes.push([ref.path, row]),
        });
        for (const [path, row] of writes) docs.set(path, structuredClone(row));
        return result;
      });
      lock = job.catch(() => {});
      return job;
    },
  };
  const opts = {
    store: firestoreStore(db),
    verify: async (uid) => ({ uid }),
    access: async () => ({ mode: "full", levels }),
    config: limits({ LIVE_UIDS: "one,two", ...env }),
    now: () => time,
    connect: async () => ({
      start: async (...args) => {
        calls.push(args);
        return { id: "session" + calls.length, answer: "answer" };
      },
    }),
    hangup: async (id) => closed.push(id),
    schedule: async (data, when) => tasks.push({ data, when }),
    ...overrides,
  };
  return {
    instance: () => service(opts),
    db,
    setOffline: (value) => {
      offline = value;
    },
    docs,
    tasks,
    closed,
    calls,
    advance: (ms) => {
      time += ms;
    },
  };
}
test("six levels use canonical lessons and distinct language guidance", () => {
  assert.deepEqual([...new Set(lessons.map((x) => x.level))], levels);
  for (const entry of lessons) {
    const lesson = lessonFor(entry, { mode: "full", levels: [entry.level] });
    assert.equal(lesson.assignmentId, entry.assignmentId);
    const text = prompt(lesson, "grammar");
    assert.ok(text.includes(entry.level) && text.includes(entry.title));
    if (entry.assignmentId !== "A2-8.21")
      assert.doesNotMatch(text, /Zahnarztpraxis/);
  }
});
test("invalid identity, allowlist, cross-level and exam requests never open a session", async () => {
  const f = fixture({ access: async () => ({ mode: "full", levels: ["A1"] }) });
  for (const [token, body, status] of [
    ["", start(), 401],
    ["outsider", start(), 403],
    ["one", start("C2"), 403],
    ["one", { ...start(), day: 23 }, 403],
  ]) {
    await assert.rejects(f.instance().request(token, body), { status });
  }
  assert.equal(f.calls.length, 0);
  assert.equal(f.docs.size, 0);
});
test("concurrent workers share one slot across levels and count only once", async () => {
  const f = fixture({}, { LIVE_CALLS: 1 });
  const a = start(),
    b = start("C2");
  const attempts = await Promise.allSettled(
    [a, b].map((body) => f.instance().request("one", body)),
  );
  assert.equal(attempts.filter((x) => x.status === "fulfilled").length, 1);
  assert.equal(f.calls.length, 1);
  assert.deepEqual(f.docs.get("falowenLivePilot/german"), {
    seats: 1,
    seconds: 120,
  });
  assert.doesNotMatch(JSON.stringify([...f.docs]), /RTP|answer|grammar/);
  const chosen = attempts[0].status === "fulfilled" ? a : b;
  await f.instance().request("one", { action: "end", nonce: chosen.nonce });
  await assert.rejects(f.instance().request("one", chosen), { status: 409 });
  await assert.rejects(f.instance().request("one", start("B2")), {
    status: 429,
  });
});
test("independent deadline and heartbeat expiry, including stale shutdown tasks", async () => {
  const f = fixture();
  const a = start();
  await f.instance().request("one", a);
  const [cutoff, lease] = f.tasks;
  assert.equal(cutoff.when, 121000);
  f.advance(10000);
  await f.instance().request("one", { action: "beat", nonce: a.nonce });
  f.advance(5000);
  await f.instance().guard(lease.data);
  assert.equal(f.tasks.at(-1).when, 26000);
  assert.equal(f.closed.length, 0);
  f.advance(10000);
  await f.instance().guard(lease.data);
  assert.deepEqual(f.closed, ["session1"]);
  const next = start("B1");
  await f.instance().request("one", next);
  const deadline = f.tasks.at(-2);
  for (let i = 0; i < 11; i++) {
    f.advance(10000);
    await f.instance().request("one", { action: "beat", nonce: next.nonce });
  }
  await f.instance().guard(cutoff.data);
  assert.equal(f.closed.length, 1);
  f.advance(10000);
  await f.instance().guard(deadline.data);
  assert.deepEqual(f.closed, ["session1", "session2"]);
});
test("no paid start before cutoff scheduling, no SDP if lease scheduling fails", async () => {
  for (const failAt of [1, 2]) {
    let n = 0;
    const f = fixture({
      schedule: async () => {
        if (++n === failAt) throw Error("queue");
      },
    });
    await assert.rejects(f.instance().request("one", start()), /queue/);
    assert.equal(f.calls.length, failAt - 1);
    assert.equal(f.closed.length, failAt - 1);
  }
});
test("failed model discovery reserves nothing", async () => {
  const f = fixture({
    connect: async () => {
      throw Error("no access");
    },
  });
  await assert.rejects(f.instance().request("one", start()), /no access/);
  assert.equal(f.docs.size, 0);
});

test("a late cancelled call remains tracked until the guard confirms hangup", async () => {
  let started, resolveStart;
  const pending = new Promise((resolve) => {
    resolveStart = resolve;
  });
  const ready = new Promise((resolve) => {
    started = resolve;
  });
  const hangups = [];
  const f = fixture({
    connect: async () => ({
      start: async () => {
        started();
        return pending;
      },
    }),
    hangup: async (id) => {
      hangups.push(id);
      if (hangups.length === 1) throw Error("temporary hangup failure");
    },
  });
  const a = start();
  const call = f.instance().request("one", a);
  const failed = assert.rejects(call, /temporary hangup failure/);
  await ready;
  await f.instance().request("one", { action: "end", nonce: a.nonce });
  f.advance(120000);
  await f.instance().guard(f.tasks[0].data);
  resolveStart({ id: "late-session", answer: "answer" });
  await failed;
  assert.deepEqual(hangups, ["late-session"]);
  const retry = f.tasks.at(-1);
  assert.equal(retry.when, 121000);
  assert.deepEqual(retry.data, f.tasks[0].data);
  assert.equal(
    [...f.docs.values()].find((d) => d.cleanup)?.cleanup[a.nonce],
    "late-session",
  );
  await assert.rejects(f.instance().request("one", start()), { status: 409 });
  await f.instance().guard(retry.data);
  assert.deepEqual(hangups, ["late-session", "late-session"]);
  assert.equal(
    [...f.docs.values()].some((d) => d.cleanup),
    false,
  );
  await f.instance().guard(retry.data);
  assert.equal(hangups.length, 2);
});

for (const transientHangupFailure of [false, true]) {
  test(`late call shuts down with Firestore offline (hangup retry: ${transientHangupFailure})`, async () => {
    const hangups = [];
    const f = fixture({
      connect: async () => ({
        start: async () => {
          f.setOffline(true);
          return { id: "offline-session", answer: "answer" };
        },
      }),
      hangup: async (id) => {
        hangups.push(id);
        if (transientHangupFailure && hangups.length === 1) {
          throw Error("temporary hangup failure");
        }
      },
    });
    await assert.rejects(
      f.instance().request("one", start()),
      /Firestore unavailable/,
    );
    assert.deepEqual(hangups, ["offline-session"]);
    assert.equal(f.tasks.length, transientHangupFailure ? 2 : 1);
    if (transientHangupFailure) {
      const recovery = f.tasks.at(-1);
      assert.equal(recovery.data.shutdownId, "offline-session");
      assert.equal(recovery.when, 1000);
      // The private queue can retry even while the database is down.
      await f.instance().guard(recovery.data);
      assert.deepEqual(hangups, ["offline-session", "offline-session"]);
    }
    f.setOffline(false);
    f.advance(120000);
    await f.instance().guard(f.tasks[0].data);
    assert.ok([...f.docs.values()].every((row) => !row.active));
  });
}

const {
  checkout,
  settle,
  pack,
} = require("../../functions/functionz/live/prepaid.cjs");
async function purchase(f, uid = "one") {
  let event;
  const key = require("node:crypto")
    .createHash("sha256")
    .update(uid)
    .digest("hex");
  await checkout(
    f.db,
    key,
    "student@example.invalid",
    "test",
    async (url, opts) => {
      event = { ...JSON.parse(opts.body), status: "success" };
      return {
        ok: true,
        json: async () => ({
          status: true,
          data: {
            reference: event.reference,
            authorization_url: "https://checkout.paystack.com/test",
          },
        }),
      };
    },
  );
  return event;
}
const check = () => ({ ...start(), action: "check" });
test("prepaid checkout checks amount, currency, purpose, order and credits one wallet once", async () => {
  const f = fixture({ prepaid: true });
  const event = await purchase(f);
  assert.equal(event.amount, 6000);
  for (const patch of [
    { amount: 5999 },
    { status: "failed" },
    { currency: "USD" },
    { metadata: {} },
    { reference: "FAL-VOICE-" + crypto.randomUUID() },
  ]) {
    assert.equal(
      (await settle(f.db, { ...event, ...patch })).status,
      "rejected",
    );
  }
  const results = await Promise.all([settle(f.db, event), settle(f.db, event)]);
  assert.deepEqual(
    results.map((r) => r.status),
    ["credited", "duplicate"],
  );
  assert.equal((await f.instance().request("one", check())).balance, 3600);
  assert.equal((await f.instance().request("two", check())).balance, 0);
  assert.ok([...f.docs.keys()].every((k) => k.startsWith("falowenLive")));
});
test("unfunded, unconfirmed and parallel calls are blocked, only used time debited", async () => {
  const f = fixture({ prepaid: true });
  const a = { ...start(), useCredit: true };
  const api = f.instance();
  await assert.rejects(api.request("one", a), { status: 402 });
  await settle(f.db, await purchase(f));
  await assert.rejects(api.request("one", start()), { status: 402 });
  await api.request("one", a);
  await assert.rejects(
    f.instance().request("one", { ...start("B2"), useCredit: true }),
    { status: 409 },
  );
  for (let i = 0; i < 3; i++) {
    f.advance(10000);
    await api.request("one", { action: "beat", nonce: a.nonce });
  }
  await api.request("one", { action: "end", nonce: a.nonce });
  await api.request("one", { action: "end", nonce: a.nonce });
  assert.equal((await api.request("one", check())).balance, 3570);
  const b = { ...start("C2"), useCredit: true };
  await api.request("one", b);
  f.advance(1000);
  await api.request("one", { action: "end", nonce: b.nonce });
  assert.equal((await api.request("one", check())).balance, 3555);
  assert.equal(f.calls.length, 2);
});
test("provider failure restores paid balance, pilot cannot initiate checkout", async () => {
  const f = fixture({
    prepaid: true,
    connect: async () => ({
      start: async () => {
        throw Error("provider");
      },
    }),
  });
  await settle(f.db, await purchase(f));
  await assert.rejects(
    f.instance().request("one", { ...start(), useCredit: true }),
    /provider/,
  );
  assert.equal(
    (await f.instance().request("one", check())).balance,
    pack.seconds,
  );
  await assert.rejects(
    fixture()
      .instance()
      .request("one", { ...start(), action: "checkout" }),
    { status: 403 },
  );
});

test("checking a disconnected pilot recovers a missed guard without restoring spent calls", async () => {
  const f = fixture({}, { LIVE_CALLS: 1, LIVE_SECONDS: 30 });
  const api = f.instance();
  await api.request("one", start());
  f.advance(14000);
  assert.equal((await api.request("one", check())).busy, true);
  assert.deepEqual(f.closed, []);
  f.advance(1500);
  await api.request("two", check());
  assert.deepEqual(f.closed, []);
  const status = await api.request("one", check());
  assert.equal(status.busy, false);
  assert.equal(status.callsLeft, 0);
  assert.equal("retry" in status, false);
  await api.guard(f.tasks[0].data);
  assert.deepEqual(f.closed, ["session1"]);
  await assert.rejects(api.request("one", start()), { status: 429 });
});

test("a failed hangup stays busy and can be retried without opening another call", async () => {
  let tries = 0;
  const f = fixture({ hangup: async () => { if (++tries === 1) throw Error("offline"); } });
  const api = f.instance();
  await api.request("one", start());
  f.advance(31000);
  assert.equal((await api.request("one", check())).busy, true);
  await assert.rejects(api.request("one", start()), { status: 409 });
  assert.equal((await api.request("one", check())).busy, false);
  assert.equal(f.calls.length, 1);
  assert.equal(tries, 2);
});

test("owner renewal preserves the old call and lock, and grants exactly four fresh calls once", async () => {
  const f = fixture({}, { LIVE_UIDS: "one", LIVE_SEATS: 1, LIVE_CALLS: 1, LIVE_MINUTES: 1, LIVE_SECONDS: 30 });
  const first = start();
  await f.instance().request("one", first);
  const config = limits({ LIVE_UIDS: "one", LIVE_SEATS: 1, LIVE_CALLS: 4, LIVE_SECONDS: 120, LIVE_MINUTES: 8, LIVE_OWNER_ROUND: "owner-20270102" });
  const owner = () => service({
    store: firestoreStore(f.db), config, verify: async uid => ({ uid }),
    access: async () => ({ mode: "full", levels }), now: () => 2000,
    connect: async () => ({start: async () => ({ id: "test", answer: "answer" })}),
    schedule: async () => {}, hangup: async () => {},
  });
  await assert.rejects(owner().request("two", check()), {status:403});
  await assert.rejects(owner().request("one", start()), {status:409});
  await f.instance().request("one", { action:"end", nonce:first.nonce });
  await assert.rejects(owner().request("one", first), {status:409});
  for (let left=4; left>0; left--) {
    assert.equal((await owner().request("one", check())).callsLeft, left);
    const attempt = start();
    assert.equal((await owner().request("one", attempt)).remaining, 120000);
    await owner().request("one", { action:"end", nonce:attempt.nonce });
  }
  await assert.rejects(owner().request("one", start()), {status:429});
  assert.equal(f.docs.get("falowenLivePilot/german").seconds, 510);
  assert.equal(f.docs.get("falowenLivePilot/german").ownerSeconds20270102, 480);
  assert.throws(() => limits({LIVE_UIDS:"one,two",LIVE_OWNER_ROUND:"owner-20270102"}));
});

const extended = {
  LIVE_SEATS: 1, LIVE_UIDS: "one", LIVE_OWNER_ROUND: "owner-20270102",
  LIVE_CALLS: 4, LIVE_SECONDS: 600, LIVE_MINUTES: 8,
};

test("replacement closes the old session before the next start and returns unused owner time once", async () => {
  const order = [];
  const f = fixture({
    connect: async () => ({ start: async () => {
      order.push("start");
      return { id: "session" + order.length, answer: "answer" };
    }}),
    hangup: async id => order.push("end " + id),
  }, extended);
  const api = f.instance(), first = start();
  assert.equal((await api.request("one", first)).remaining, 480000);
  f.advance(10000);
  const { replace } = await api.request("one", check());
  assert.ok(replace && replace !== first.nonce);
  await assert.rejects(api.request("one", { ...first, replace }), { status:409 });
  await assert.rejects(api.request("two", { ...start(), replace }), { status:403 });
  assert.deepEqual(order, ["start"]);
  const second = { ...start("B1"), replace };
  assert.equal((await api.request("one", second)).remaining, 470000);
  assert.deepEqual(order, ["start", "end session1", "start"]);
  await assert.rejects(api.request("one", { ...start(), replace }), { status:409 });
  await assert.rejects(api.request("one", { action:"beat", nonce:first.nonce }), { status:410 });
  await api.request("one", { action:"end", nonce:first.nonce });
  await api.guard(f.tasks[0].data);
  assert.equal((await api.request("one", check())).busy, true);
  f.advance(3500);
  const end = { action:"end", nonce:second.nonce };
  await api.request("one", end);
  await api.request("one", end);
  const status = await api.request("one", check());
  assert.equal(status.callsLeft, 2);
  assert.equal(status.seconds, 466);
  assert.equal(f.docs.get("falowenLivePilot/german").seconds, 14);
});

test("unconfirmed hangup blocks a replacement, concurrent retries reserve only once", async () => {
  let offline = true;
  const f = fixture({hangup:async () => { if (offline) throw Error("offline"); }}, extended);
  const api = f.instance();
  await api.request("one", start());
  const { replace } = await api.request("one", check());
  const retry = () => api.request("one", { ...start(), replace });
  await assert.rejects(retry(), {status:409});
  assert.equal(f.calls.length, 1);
  offline = false;
  const requests = await Promise.allSettled([retry(), retry()]);
  assert.equal(requests.filter(x=>x.status==="fulfilled").length, 1);
  assert.equal(f.calls.length, 2);
});

test("extended owner lease expires at disconnect and paid calls cap at ten minutes", async () => {
  const f = fixture({}, extended);
  await f.instance().request("one", start());
  f.advance(25000);
  await f.instance().guard(f.tasks[1].data);
  assert.equal((await f.instance().request("one",check())).seconds,465);
  const paid = { LIVE_PREPAID:"1", LIVE_SECONDS:600 };
  assert.throws(() => limits({...paid,LIVE_SECONDS:601}));
  const wallet = fixture({prepaid:true},paid);
  const api = wallet.instance();
  await api.request("one",check());
  const row = [...wallet.docs.values()].find(x=>x.attempts);
  row.balance = 600;
  const a = {...start(),useCredit:true};
  assert.equal((await api.request("one",a)).remaining,600000);
  wallet.advance(5000);
  const status = await api.request("one",check());
  assert.equal(status.reclaimable,585);
  const b = {...start(),useCredit:true,replace:status.replace};
  assert.equal((await api.request("one",b)).remaining,585000);
  await api.request("one",{action:"end",nonce:b.nonce});
  assert.equal((await api.request("one",check())).balance,570);
});

test("student wallets ignore pilot caps and settle independently across restarts", async () => {
  const env = { LIVE_AUDIENCE: "students", LIVE_UIDS: "", LIVE_PREPAID: "1",
    LIVE_SEATS: 1, LIVE_CALLS: 1, LIVE_MINUTES: 1, LIVE_SECONDS: 600 };
  const f = fixture({ prepaid: true, access: async () => ({ mode: "full", levels: ["A1"] }) }, env);
  const api = f.instance();
  const call = () => ({ ...start(), useCredit: true });
  await assert.rejects(api.request("", call()), { status: 401 });
  await assert.rejects(api.request("first", start("C2")), { status: 403 });
  await settle(f.db, await purchase(f, "first"));
  await assert.rejects(api.request("second", call()), { status: 402 });
  await settle(f.db, await purchase(f, "second"));
  for (const uid of ["first", "second", "first", "first", "first", "first"]) {
    const request = call();
    await api.request(uid, request);
    f.advance(1000);
    await api.request(uid, { action: "end", nonce: request.nonce });
  }
  assert.equal((await api.request("first", check())).balance, 3525);
  assert.equal((await api.request("second", check())).balance, 3585);
  assert.throws(() => limits({ ...env, LIVE_PREPAID: "0" }));
});

const studentTrial = { LIVE_AUDIENCE: "students", LIVE_PREPAID: "1", LIVE_UIDS: "" };
const freeCall = (level) => ({ ...start(level), useTrial: true });

test("one free minute across lessons and workers, then explicit payment only", async () => {
  const f = fixture({ prepaid: true }, studentTrial);
  const api = f.instance();
  const status = () => f.instance().request("one", check());
  assert.equal((await status()).trialSeconds, 60);
  const first = freeCall();
  assert.equal((await api.request("one", first)).remaining, 60000);
  await assert.rejects(f.instance().request("one", freeCall()), { status: 409 });
  f.advance(5000);
  await api.request("one", { action: "end", nonce: first.nonce });
  assert.equal((await status()).trialSeconds, 55);
  const next = freeCall("B2");
  assert.equal((await f.instance().request("one", next)).remaining, 55000);
  for (let i = 0; i < 5; i++) {
    f.advance(10000);
    await api.request("one", { action: "beat", nonce: next.nonce });
  }
  f.advance(5000);
  assert.equal((await status()).trialSeconds, 0);
  assert.equal((await api.request("two", check())).trialSeconds, 60);
  await assert.rejects(api.request("one", freeCall()), { status: 402 });
  await assert.rejects(api.request("one", { ...start(), useCredit: true }), { status: 402 });
  await settle(f.db, await purchase(f));
  await assert.rejects(api.request("one", freeCall()), { status: 402 });
  assert.equal((await status()).balance, 3600);
  await api.request("one", { ...start(), useCredit: true });
});

test("a failed free setup restores the minute and leaves paid credit intact", async () => {
  const f = fixture({ prepaid: true, connect: async () => ({ start: async () => { throw Error("offline"); } }) }, studentTrial);
  await settle(f.db, await purchase(f));
  const api = f.instance();
  await assert.rejects(api.request("one", freeCall()), /offline/);
  const status = await api.request("one", check());
  assert.equal(status.trialSeconds, 60);
  assert.equal(status.balance, 3600);
  await assert.rejects(api.request("one", { ...freeCall(), useCredit: true }), { status: 403 });
  await assert.rejects(fixture({ prepaid: true }).instance().request("one", freeCall()), { status: 403 });
});
