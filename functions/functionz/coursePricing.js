const LEVELS = { german: ["A1", "A2", "B1", "B2", "C1"], swahili: ["A1"] };
const DEFAULT_GERMAN = 3000;
const PROMOTION_TARGETS = new Set(Object.entries(LEVELS).flatMap(([program, levels]) => levels.map(level => `${program}:${level}`)));
// Exact existing signup choices, not other live cohorts at the same level.
const SELF_STUDY_CLASS_NAMES = Object.freeze({ B2: "B2 Munich Klasse", C1: "C1 Self-learning" });
const SELF_STUDY_TUITION = 2000;
const selfStudyCourses = Object.fromEntries(Object.entries(SELF_STUDY_CLASS_NAMES).map(([level, className]) => [
  "german:" + level, { className, original: SELF_STUDY_TUITION, total: SELF_STUDY_TUITION, percent: 0, endsAt: null },
]));
function selectRegistrationCoursePrice(pricing, program, level, className) {
  const key = program + ":" + level;
  const selfStudy = pricing.selfStudyCourses?.[key];
  return (selfStudy && selfStudy.className === className) ? selfStudy :
    pricing.configured ? pricing.courses[key] : null;
}
const DEFAULT_PRICING = { prices: { german: {}, swahili: {} }, promotion: null };
const pricingRef = db => db.collection("coursePricing").doc("current");
const asMoney = cents => cents / 100;
const invalid = message => Object.assign(new Error(message), { status: 400 });
const record = value => value && typeof value === "object" && !Array.isArray(value);

function date(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/.test(value)) return NaN;
  return Date.parse(value);
}

function buildPricing(input) {
  if (!record(input) || !record(input.prices) ||
    Object.keys(input.prices).some(p => !Object.hasOwn(LEVELS, p))) throw invalid("Choose valid tuition settings.");
  const prices = { german: {}, swahili: {} };
  for (const [program, levels] of Object.entries(LEVELS)) {
    const source = input.prices[program] ?? {};
    if (!record(source)) throw invalid("Choose valid tuition settings.");
    for (const [level, value] of Object.entries(source)) {
      const cents = Math.round(value * 100);
      if (!levels.includes(level) || typeof value !== "number" || !Number.isSafeInteger(cents) ||
        cents < 1000 || cents > 10000000 || Math.abs(cents / 100 - value) > 0.000001) {
        throw invalid("Enter course fees between GH₵10 and GH₵100,000, with up to two decimal places.");
      }
      prices[program][level] = asMoney(cents);
    }
  }
  let promotion = null;
  let startsAtMs = 0;
  let endsAtMs = 0;
  if (input.promotion != null) {
    const { percent, startsAt, endsAt, enabled } = input.promotion;
    startsAtMs = date(startsAt);
    endsAtMs = date(endsAt);
    if (!record(input.promotion) || !Number.isInteger(percent) || percent < 1 || percent > 99 ||
      !Number.isFinite(startsAtMs) || !Number.isFinite(endsAtMs) || endsAtMs <= startsAtMs ||
      typeof enabled !== "boolean") throw invalid("Choose a whole percentage and an end after the start (Ghana time).");
    const { targets } = input.promotion;
    if (targets !== undefined && (!Array.isArray(targets) || targets.length === 0 ||
      targets.some(key => !PROMOTION_TARGETS.has(key)) || new Set(targets).size !== targets.length)) {
      throw invalid("Choose at least one valid course for the offer.");
    }
    if (enabled && targets?.includes("swahili:A1") && prices.swahili.A1 == null) {
      throw invalid("Set a standard price before including Kiswahili A1.");
    }
    promotion = { percent, startsAt: new Date(startsAtMs).toISOString(), endsAt: new Date(endsAtMs).toISOString(), enabled,
      ...(targets === undefined ? {} : { targets: [...targets].sort() }) };
  }

  const entries = {};
  for (const [program, levels] of Object.entries(LEVELS)) for (const level of levels) {
    const base = prices[program][level] ?? (program === "german" ? DEFAULT_GERMAN : null);
    if (base == null) continue;
    const cents = Math.round(base * 100);
    const included = promotion && (!promotion.targets || promotion.targets.includes(program + ":" + level));
    const discounted = included ? Math.round(cents * (100 - promotion.percent) / 100) : cents;
    if (promotion?.enabled && discounted < 1000) throw invalid("Each discounted tuition must be at least GH₵10.");
    entries[program + ":" + level] = { base, discounted: asMoney(discounted) };
  }
  return { pricing: { prices, promotion }, entries, startsAtMs, endsAtMs, enabled: promotion?.enabled === true };
}

const defaults = buildPricing(DEFAULT_PRICING);
async function readCoursePricing(db) {
  const snap = await pricingRef(db).get();
  return snap.exists ? snap.data() : null;
}

function presentPricing(config, now = Date.now()) {
  const active = config?.enabled && now >= config.startsAtMs && now < config.endsAtMs;
  const entries = config?.entries ?? defaults.entries;
  const courses = Object.fromEntries(Object.entries(entries).map(([key, price]) => {
    const applies = active && price.discounted < price.base;
    return [key, {
      original: price.base,
      total: applies ? price.discounted : price.base,
      percent: applies ? config.pricing.promotion.percent : 0,
      endsAt: applies ? config.pricing.promotion.endsAt : null,
    }];
  }));
  return {
    configured: config != null, courses, selfStudyCourses,
    nextChangeAt: config?.enabled
      ? (now < config.startsAtMs ? config.startsAtMs : now < config.endsAtMs ? config.endsAtMs : null)
      : null,
  };
}

module.exports = { buildPricing, readCoursePricing, presentPricing, pricingRef, DEFAULT_PRICING, selectRegistrationCoursePrice };
