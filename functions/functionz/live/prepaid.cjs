const { randomUUID } = require("node:crypto");
const { deny } = require("./access.cjs");
const pack = Object.freeze({ pesewas: 6000, seconds: 3600, minimum: 15 });
const prefix = "FAL-VOICE-";
const isVoicePayment = (data) =>
  String(data?.reference || "").startsWith(prefix) ||
  data?.metadata?.productType === "falowen_voice";

async function checkout(db, key, email, secret, send = fetch, lesson) {
  if (!secret || !email) deny(403);
  const callback = new URL("https://www.falowen.app/campus/course");
  if (lesson) {
    callback.pathname += "/lesson/" + lesson.level + "/" + lesson.day;
    callback.searchParams.set("chapter", lesson.chapter);
    callback.searchParams.set("studyBuddy", "open");
    callback.searchParams.set("live-pilot", "1");
  }
  const reference = prefix + randomUUID();
  const order = db.doc("falowenLiveOrders/" + reference);
  await order.create({
    key,
    amount: pack.pesewas,
    seconds: pack.seconds,
    state: "pending",
    createdAt: Date.now(),
  });
  const r = await send("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + secret,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: pack.pesewas,
      currency: "GHS",
      reference,
      email,
      metadata: { productType: "falowen_voice" },
      callback_url: callback.href,
    }),
    signal: AbortSignal.timeout(8000),
    redirect: "error",
  });
  const result = await r.json();
  const url = new URL(result.data?.authorization_url);
  if (
    !r.ok ||
    !result.status ||
    result.data.reference !== reference ||
    url.origin !== "https://checkout.paystack.com"
  )
    deny(503);
  return { url: url.href };
}

// Called only after signature verification in the Paystack webhook. The order,
// never the browser or payment metadata, identifies the wallet and credit.
async function settle(db, data) {
  if (
    !/^FAL-VOICE-[a-f0-9-]{36}$/.test(data?.reference) ||
    data.status !== "success" ||
    data.currency !== "GHS" ||
    data.metadata?.productType !== "falowen_voice"
  )
    return { status: "rejected" };
  const order = db.doc("falowenLiveOrders/" + data.reference);
  return db.runTransaction(async (tx) => {
    const purchase = (await tx.get(order)).data();
    if (!purchase || purchase.amount !== data.amount)
      return { status: "rejected" };
    if (purchase.state === "paid") return { status: "duplicate" };
    if (purchase.state !== "pending") return { status: "rejected" };
    const wallet = db.doc("falowenLivePilot/german/usage/" + purchase.key);
    const row = (await tx.get(wallet)).data() || { attempts: [] };
    row.balance = (row.balance || 0) + purchase.seconds;
    tx.set(wallet, row);
    tx.set(order, { ...purchase, state: "paid", paidAt: Date.now() });
    return { status: "credited" };
  });
}

// Missing means unused. A stored zero must never renew the account trial.
function trialLeft(row) {
  return row.trialSeconds ?? 60;
}

function releasable(active, now) {
  if (!active?.held) return 0;
  if (active.startedAt == null) return active.held;
  const elapsed = Math.ceil(((active.endedAt ?? now) - active.startedAt) / 1000);
  return Math.max(0, active.held - Math.max(active.trial ? 1 : pack.minimum, elapsed));
}

function release(row, now) {
  const a = row.active;
  if (a?.ownerHold) {
    const elapsed = Math.ceil(((a.endedAt ?? now) - a.reservedAt) / 1000);
    row.ownerRefund = Math.max(0, a.ownerHold - Math.max(1, elapsed));
  }
  if (a?.held) {
    const field = a.trial ? "trialSeconds" : "balance";
    row[field] += releasable(a, now);
  }
  delete row.active;
}
module.exports = { pack, checkout, isVoicePayment, settle, release, trialLeft, releasable };
