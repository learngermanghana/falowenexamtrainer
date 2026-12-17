const { before, after, test } = require("node:test");
const fs = require("node:fs");
const { initializeTestEnvironment, assertSucceeds, assertFails } = require("@firebase/rules-unit-testing");
const { doc, setDoc, updateDoc, getDoc } = require("firebase/firestore");
const { buildPricing } = require("../functions/functionz/coursePricing");
let env;
before(async () => {
  const [host, rawPort] = (process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080").split(":");
  env = await initializeTestEnvironment({ projectId: "demo-falowen-locks",
    firestore: { host, port: Number(rawPort), rules: fs.readFileSync("firestore.rules", "utf8") } });
});
after(async () => { await env?.cleanup(); });

const context = (uid, claims = {}) => env.authenticatedContext(uid, { email: uid + "@example.test", ...claims }).firestore();
const profile = (uid, price, extra = {}) => ({
  uid, program:"german", level:"A1", studentCode:uid, email:uid+"@example.test",
  paymentStatus:"pending", tuitionFee:price, balanceDue:price, ...extra,
});
const config = (start, end) => buildPricing({
  prices: { german:{ A1:3000 }, swahili:{ A1:2500 } },
  promotion:{ percent:30, enabled:true, startsAt:new Date(start).toISOString(), endsAt:new Date(end).toISOString() },
});
const seed = value => env.withSecurityRulesDisabled(db => setDoc(doc(db.firestore(),"coursePricing","current"),value));
const create = (uid, price, extra) => setDoc(doc(context(uid),"students",uid),profile(uid,price,extra));

test("pricing remains private and checkout amounts cannot be written by clients", async () => {
  const now = Date.now();
  await seed(config(now-60000,now+60000));
  await assertFails(getDoc(doc(context("visitor"),"coursePricing","current")));
  await assertFails(setDoc(doc(context("staff",{admin:true}),"coursePricing","current"),{}));
  await assertFails(create("invented",200,{signupPriceType:"promotion"}));
  await assertFails(create("wrong-balance",2100,{signupPriceType:"promotion",balanceDue:200}));
  await assertFails(create("foreign-currency",2100,{signupPriceType:"promotion",tuitionCurrency:"USD"}));
  await assertSucceeds(create("valid-promo",2100,{signupPriceType:"promotion"}));
  await assertSucceeds(create("regular-link-signup",3000));
  await assertSucceeds(create("kiswahili",1750,{signupPriceType:"promotion",program:"swahili"}));
  await assertFails(updateDoc(doc(context("valid-promo"),"students","valid-promo"),{signupPriceType:""}));
  await assertFails(updateDoc(doc(context("valid-promo"),"students","valid-promo"),{balanceDue:20,tuitionFee:20}));
});

test("an expired offer cannot reprice an existing signup or a new registration", async () => {
  const now = Date.now();
  await seed(config(now-60000,now-1000));
  await assertFails(create("expired-promo",2100,{signupPriceType:"promotion"}));
  await assertSucceeds(create("expired-regular",3000));
  const saved = await assertSucceeds(getDoc(doc(context("valid-promo"),"students","valid-promo")));
  if (saved.data().tuitionFee !== 2100 || saved.data().balanceDue !== 2100) throw new Error("Existing amount unexpectedly changed");
});

test("B2 and C1 self-study lock at 2000 without a promotion and do not reprice live cohorts", async () => {
  const now = Date.now();
  await seed(config(now-60000,now+60000));
  for (const [level, className] of [["B2", "B2 Munich Klasse"], ["C1", "C1 Self-learning"]]) {
    const selfStudy = { level, className };
    await assertSucceeds(create(level + "-self-regular", 2000, selfStudy));
    await assertFails(create(level + "-self-previous-price", 3000, selfStudy));
    await assertFails(create(level + "-self-offer", 1400, { ...selfStudy, signupPriceType: "promotion" }));
    await assertFails(create(level + "-self-wrong-balance", 2000, { ...selfStudy, balanceDue: 1 }));
    await assertFails(create(level + "-self-wrong-cohort", 2000, { ...selfStudy, classId: "live" }));
    await assertSucceeds(create(level + "-live-offer", 2100, { level, className: level + " Live Klasse", signupPriceType: "promotion" }));
    await assertFails(create(level + "-live-incorrect", 2000, { level, className: level + " Live Klasse" }));
  }
});
