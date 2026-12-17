import { loadCoursePricing, signupCoursePrice } from "./coursePricing";

const pricing = {
  configured: true,
  courses: { "german:A1": { original: 3000, total: 2100, percent: 30, endsAt: "2026-12-20T18:00:00Z" } },
};

test("a normal signup receives the promotion; a discount link sees regular tuition", () => {
  expect(signupCoursePrice(pricing, "german", "A1")).toEqual(pricing.courses["german:A1"]);
  expect(signupCoursePrice(pricing, "german", "A1", true)).toEqual({ original: 3000, total: 3000, percent: 0, endsAt: null });
  expect(signupCoursePrice(pricing, "swahili", "A1")).toBeNull();
});

test("simultaneous callers share a request but submitting can refresh pricing", async () => {
  const previous = global.fetch;
  global.fetch = jest.fn(async () => ({ ok: true, json: async () => pricing }));
  try {
    expect(await Promise.all([loadCoursePricing(), loadCoursePricing()])).toEqual([pricing, pricing]);
    expect(global.fetch).toHaveBeenCalledTimes(1);
    await loadCoursePricing();
    expect(global.fetch).toHaveBeenCalledTimes(2);
  } finally { global.fetch = previous; }
});
