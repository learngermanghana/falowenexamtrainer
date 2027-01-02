const test = require("node:test");
const assert = require("node:assert/strict");
const { pilot, limits } = require("./pilot.cjs");
const { providerFor } = require("../../functions/functionz/live/provider.cjs");
const start = () => ({
  action: "start",
  level: "A2",
  day: 21,
  nonce: crypto.randomUUID(),
  sdp: "v=0 test",
});
function fixture(t, env = {}, overrides = {}) {
  let time = 0;
  const ended = [];
  const service = pilot({
    path: ":memory:",
    config: limits({ LIVE_UIDS: "a,b", ...env }),
    now: () => time,
    verify: async (uid) => ({ uid }),
    access: async () => ({ mode: "full", levels: ["A2"] }),
    provider: {
      mock: true,
      start: async () => ({ id: "session" }),
      end: async (id) => ended.push(id),
    },
    ...overrides,
  });
  t.after(service.close);
  return {
    ...service,
    ended,
    advance: async (ms) => {
      time += ms;
      await service.sweep();
    },
  };
}
test("signed out, unlisted and trial users blocked", async (t) => {
  const { request } = fixture(
    t,
    {},
    {
      access: async () => ({
        mode: "trial",
        levels: ["A2"],
        day1Keys: ["day1"],
      }),
    },
  );
  for (const [uid, status] of [
    ["", 401],
    ["outside", 403],
    ["a", 403],
  ])
    await assert.rejects(request(uid, start()), { status });
});
test("concurrent reservations, replay and duplicate ends consume one allowance", async (t) => {
  const { request, ended } = fixture(t);
  const first = start();
  const results = await Promise.allSettled([
    request("a", first),
    request("a", start()),
  ]);
  assert.deepEqual(
    results.map((r) => r.status),
    ["fulfilled", "rejected"],
  );
  const end = { ...first, action: "end" };
  await Promise.all([request("a", end), request("a", end)]);
  assert.deepEqual(ended, ["session"]);
  await assert.rejects(request("a", first), { status: 409 });
  for (let i = 1; i < 4; i++) {
    const s = start();
    await request("a", s);
    await request("a", { ...s, action: "end" });
  }
  await assert.rejects(request("a", start()), { status: 429 });
});
test("heartbeat cannot extend 120s and disconnect expires independently", async (t) => {
  const f = fixture(t);
  const s = start();
  await f.request("a", s);
  for (let i = 0; i < 11; i++) {
    await f.advance(10000);
    await f.request("a", { ...s, action: "beat" });
  }
  await f.advance(9999);
  assert.equal(f.ended.length, 0);
  await f.advance(1);
  assert.equal(f.ended.length, 1);
  await f.request("a", start());
  await f.advance(15000);
  assert.equal(f.ended.length, 2);
});
test("aggregate cap across users and hard configuration ceilings", async (t) => {
  const f = fixture(t, { LIVE_MINUTES: "2" });
  await f.request("a", start());
  await assert.rejects(f.request("b", start()), { status: 429 });
  for (const [key, n] of Object.entries({
    SEATS: 25,
    CALLS: 4,
    SECONDS: 120,
    MINUTES: 200,
  }))
    assert.throws(() => limits({ ["LIVE_" + key]: n + 1 }));
  assert.throws(() =>
    limits({ LIVE_UIDS: Array.from({ length: 26 }, (_, i) => i).join(",") }),
  );
});
test("failed hangup keeps lock, successful retry releases it", async (t) => {
  let failed = true;
  const f = fixture(
    t,
    {},
    {
      provider: {
        mock: true,
        start: async () => ({ id: "x" }),
        end: async () => {
          if (failed) throw Error();
        },
      },
    },
  );
  await f.request("a", start());
  await f.advance(15000);
  await assert.rejects(f.request("a", start()), { status: 409 });
  failed = false;
  await f.advance(1000);
  await f.request("a", start());
});
test("provider checks project before SDP, limits data channel and disables storage", async () => {
  const calls = [];
  await assert.rejects(
    providerFor("openai", "fixture", async () => ({ ok: false })),
  );
  const p = await providerFor("openai", "fixture", async (url, opts) => {
    calls.push([url, opts]);
    return {
      ok: true,
      json: async () => ({
        id: "gpt-live-1.2",
        session: { id: "live_test" },
        transport: { sdp: "answer" },
      }),
    };
  });
  const lesson = require("../../functions/functionz/live/lessons.json").find(
    (x) => x.assignmentId === "A2-8.21",
  );
  const result = await p.start("offer", "schreiben", lesson);
  await p.end(result.id);
  assert.equal(result.answer, "answer");
  assert.match(calls[0][0], /models\/gpt-live-1.2$/);
  const { session, transport } = JSON.parse(calls[1][1].body);
  assert.deepEqual(transport, { type: "webrtc", sdp: "offer" });
  assert.equal(session.store, false);
  assert.match(session.instructions, /SMS an Mia/);
  await p.start("offer", "secret unrelated page data", lesson);
  assert.doesNotMatch(calls[3][1].body, /secret unrelated/);
  assert.deepEqual(session.client.data_channel.allowed_client_events, [
    "session.close",
    "session.commentary.append",
  ]);
  assert.match(calls[2][0], /live_test\/hangup$/);
});
test("a cancelled in-flight exchange never delivers its answer", async (t) => {
  let resolve;
  const pending = new Promise((r) => {
    resolve = r;
  });
  const ended = [];
  const f = fixture(
    t,
    {},
    {
      provider: {
        mock: true,
        start: () => pending,
        end: async (id) => ended.push(id),
      },
    },
  );
  const s = start();
  const request = f.request("a", s);
  await new Promise((r) => setImmediate(r));
  await f.request("a", { ...s, action: "end" });
  resolve({ id: "late" });
  await assert.rejects(request, { status: 410 });
  assert.deepEqual(ended, ["late"]);
});
test("two database connections share a single active slot and restart preserves budget", async (t) => {
  const fs = require("node:fs"),
    path = require("node:path");
  const dir = fs.mkdtempSync(
    path.join(require("node:os").tmpdir(), "live-test-"),
  );
  const opts = { path: path.join(dir, "quota.sqlite") };
  const one = fixture(t, { LIVE_CALLS: 1 }, opts),
    two = fixture(t, { LIVE_CALLS: 1 }, opts);
  const result = await Promise.allSettled([
    one.request("a", start()),
    two.request("a", start()),
  ]);
  assert.equal(result.filter((x) => x.status === "fulfilled").length, 1);
  await two.sweep(true);
  await assert.rejects(one.request("a", start()), { status: 429 });
  t.after(() => fs.rmSync(dir, { recursive: true }));
});

test("video offers are rejected before a reservation", async (t) => {
  const f = fixture(t, { LIVE_CALLS: 1 });
  await assert.rejects(
    f.request("a", { ...start(), sdp: "v=0\r\nm=video 9" }),
    { status: 400 },
  );
  await f.request("a", start());
});

test("a local replacement closes only the call shown in the last check", async (t) => {
  const f = fixture(t);
  await f.request("a", start());
  const status = await f.request("a", { ...start(), action:"check" });
  await f.request("a", { ...start(), replace:status.replace });
  await assert.rejects(f.request("a", { ...start(), replace:status.replace }), {status:409});
  assert.deepEqual(f.ended, ["session"]);
});
