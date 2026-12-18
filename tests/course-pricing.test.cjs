const { test } = require("node:test");
const assert = require("node:assert/strict");
const { buildPricing, presentPricing, DEFAULT_PRICING } = require("../functions/functionz/coursePricing");

const start = "2026-12-18T00:00:00Z";
const end = "2026-12-21T00:00:00Z";
const offer = { percent: 30, enabled: true, startsAt: start, endsAt: end };
const at = Date.parse(start);
const config = (pricing = {}) => buildPricing({ ...DEFAULT_PRICING, ...pricing });

test("existing rates remain unchanged before configuration", () => {
  const state = presentPricing(null, at);
  assert.equal(state.configured, false);
  assert.equal(state.courses["german:A1"].total, 3000);
  assert.equal(state.courses["swahili:A1"], undefined);
  assert.equal(state.nextChangeAt, null);
});

test("one offer prices 3000 at 2100 and expires at the boundary", () => {
  const state = config({ promotion: offer });
  assert.equal(presentPricing(state, at - 1).courses["german:A1"].total, 3000);
  assert.equal(presentPricing(state, at - 1).nextChangeAt, at);
  assert.deepEqual(presentPricing(state, at).courses["german:A1"], {
    original: 3000, total: 2100, percent: 30, endsAt: new Date(end).toISOString(),
  });
  assert.equal(presentPricing(state, Date.parse(end) - 1).courses["german:C1"].total, 2100);
  assert.equal(presentPricing(state, Date.parse(end)).courses["german:C1"].total, 3000);
  assert.equal(presentPricing(state, Date.parse(end)).nextChangeAt, null);
});

test("price overrides round discounts once and keep the other rates", () => {
  const state = config({ prices: { german: { B2: 2950.25 }, swahili: { A1: 2500 } }, promotion: offer });
  assert.equal(presentPricing(state, at).courses["german:B2"].total, 2065.18);
  assert.equal(presentPricing(state, at).courses["german:B1"].total, 2100);
  assert.equal(presentPricing(state, at).courses["swahili:A1"].total, 1750);
});

test("disabled promotion keeps all regular prices", () => {
  const state = config({ promotion: { ...offer, enabled: false } });
  assert.equal(presentPricing(state, at).courses["german:A1"].percent, 0);
  assert.equal(presentPricing(state, at).courses["german:A1"].total, 3000);
});

test("server rejects invalid amounts, percentages, course keys, and dates", () => {
  for (const input of [
    { prices: { german: { A1: "3000" } } }, { prices: { german: { B1: 3 } } },
    { prices: { german: { A1: 199.999 } } }, { prices: { swahili: { B1: 1500 } } },
    { prices: { german: { A1: 10 } }, promotion: offer },
    { promotion: { ...offer, percent: 100 } }, { promotion: { ...offer, percent: 29.5 } },
    { promotion: { ...offer, endsAt: start } },
    { promotion: { ...offer, startsAt: "2026-12-18T00:00" } },
    { promotion: { ...offer, enabled: "true" } },
  ]) assert.throws(() => config(input), { status: 400 });
});

test("fixed 2000 rate applies only to the two self-study choices, never 30% off", () => {
  const { selectRegistrationCoursePrice } = require("../functions/functionz/coursePricing");
  const active = presentPricing(config({ promotion: offer }), at);
  for (const [level, className] of [["B2", "B2 Munich Klasse"], ["C1", "C1 Self-learning"]]) {
    for (const pricing of [active, presentPricing(null, at)]) {
      const rate = selectRegistrationCoursePrice(pricing, "german", level, className);
      assert.deepEqual(rate, { className, original: 2000, total: 2000, percent: 0, endsAt: null });
    }
    assert.equal(selectRegistrationCoursePrice(active, "german", level, level + " Live Klasse").total, 2100);
    assert.equal(selectRegistrationCoursePrice(presentPricing(null, at), "german", level, level + " Live Klasse"), null);
    assert.equal(selectRegistrationCoursePrice(active, "swahili", level, className), undefined);
  }
});

test("10% target offer affects German A1 through B1 only, including at expiry", () => {
  const targets = ["german:A1", "german:A2", "german:B1"];
  const state = config({ prices: { german: {}, swahili: { A1: 2500 } },
    promotion: { ...offer, percent: 10, targets } });
  for (const key of targets) {
    assert.equal(state.entries[key].discounted, 2700);
    assert.equal(presentPricing(state, at).courses[key].percent, 10);
    assert.equal(presentPricing(state, Date.parse(end)).courses[key].total, 3000);
  }
  const rates = presentPricing(state, at);
  for (const [key, expected] of [["german:B2", 3000], ["german:C1", 3000], ["swahili:A1", 2500]]) {
    assert.deepEqual(rates.courses[key], { original: expected, total: expected, percent: 0, endsAt: null });
    assert.equal(state.entries[key].discounted, expected);
  }
  assert.equal(rates.selfStudyCourses["german:B2"].total, 2000);
  assert.equal(rates.selfStudyCourses["german:C1"].total, 2000);
});
test("invalid explicit targets cannot become an all-course promotion", () => {
  for (const targets of [null, [], ["german:C2"], ["german:A1", "german:A1"], ["swahili:A1"]]) {
    assert.throws(() => config({ promotion: { ...offer, targets } }), { status: 400 });
  }
});
