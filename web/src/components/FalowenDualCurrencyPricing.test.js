import fs from "fs";
import path from "path";
import { approximateEur, indicativeCurrencyText } from "../lib/falowenFxRate";

const project = path.resolve(__dirname, "..", "..", "..");
const read = (relative) => fs.readFileSync(path.join(project, relative), "utf8");

describe("Falowen displays euros and dollars without changing cedi payment amounts", () => {
  it("calculates both estimates from a shared quote and omits unavailable rates", () => {
    const quote = { usdToGhs: 12, ghsToEur: 0.075 };
    expect(approximateEur(2000, quote)).toBe("€150.00");
    expect(indicativeCurrencyText(2000, quote)).toContain("€150.00 EUR");
    expect(indicativeCurrencyText(2000, quote)).toContain("USD");
    expect(indicativeCurrencyText(2000, { usdToGhs: 12 })).not.toContain("EUR");
    expect(indicativeCurrencyText(2000, null)).toBe("");
    expect(indicativeCurrencyText(null, quote)).toBe("");
  });
  it("serves one cached public rate, never a rate per visitor", () => {
    const source = read("functions/functionz/publicFxRates.js");
    expect(source).toContain('const DAY_MS = 24 * 60 * 60 * 1000');
    expect(source).toContain('const FX_DOC = "systemConfig/falowenPublicUsdGhs"');
    expect(source).toContain("runTransaction");
    expect(source).toContain("ghsToEur");
    expect(source).toContain('"/fx/usd-ghs"');
  });

  it("shows display-only EUR and USD on both public marketing and registration", () => {
    const brochure = read("web/public/classes/brochure.js");
    const signup = read("web/src/components/SignUpPageLegacy.js");
    const landing = read("web/public/exams-landing.html");
    const billing = read("web/src/components/AccountSettings.js");
    const tuition = read("web/src/components/TuitionStatusCardLegacy.js");
    expect(brochure).toContain("dualPriceMarkup(course.tuitionGhs)");
    expect(brochure).toContain("ghsToEur");
    expect(read("web/src/components/LevelBillingPanel.js")).toContain("withEstimate(fee.checkoutAmount)");
    expect(brochure).toContain('fetch("/api/fx/usd-ghs")');
    expect(brochure).toContain("All contractual fees and Paystack payments are in Ghana cedis (GHS)");
    expect(signup).toContain("indicativeCurrencyText(tuitionFeeForLevel, fxQuote)");
    expect(signup).toContain("indicativeCurrencyText(MIN_INITIAL_PAYMENT, fxQuote)");
    expect(landing).toContain("exam-usd-estimate");
    expect(landing).toContain("/api/fx/usd-ghs");
    expect(billing).toContain("usdBelow(billingSummary.tuitionFee)");
    expect(billing).toContain("usdBelow(balanceDue)");
    expect(tuition).toContain("usdUnderPrice(feeBreakdown.checkoutAmount)");
  });

  it("does not change GHS as the authoritative currency in either Paystack flow", () => {
    const tuition = read("functions/functionz/paymentAwareApp.js");
    const mock = read("functions/functionz/mockCommerce.js");
    const fees = read("web/src/data/levelFees.js");
    expect(tuition).toContain('const DEFAULT_TUITION_CURRENCY = "GHS"');
    expect(mock).toContain('priceGhs: 99');
    expect(mock).toContain('currency: "GHS"');
    expect(fees).toContain("A1: 3000");
    expect(fees).toContain("MIN_INSTALLMENT_GHS = 2000");
    expect(mock).not.toContain('currency: "USD"');
  });
});

describe("minimal Exams landing page", () => {
  const landing = read("web/public/exams-landing.html");

  it("routes visitors into exam registration or login without public practice CTAs", () => {
    expect(landing).toContain("Prepare. Practise.");
    expect(landing).toContain("Pass your German exam.");
    expect(landing).toContain("GH₵99");
    expect(landing).toContain("30 days of exam practice");
    expect(landing).toContain('href="/login/"');
    expect(landing).toContain("signup?program=german&amp;courseType=exam_preparation");
    expect(landing).not.toContain("/mock/free-hoeren");
    expect(landing).not.toContain("#practice-guides");
    expect(landing).not.toContain("#features");
    expect(read("web/src/components/SignUpPageLegacy.js")).toContain('requestedExamPreparation ? "exam_preparation"');
  });

  it("accurately advertises only the existing trial levels and duration", () => {
    const trials = JSON.parse(read("functions/functionz/trialExams.json"));
    expect(Object.keys(trials)).toEqual(["A1", "A2", "B1", "B2", "C1"]);
    expect(landing).toContain("7-day free trial available for A1–C1");
    expect(read("functions/functionz/mockCommerce.js")).toContain("Date.now() + 7 * 86400000");
  });

  async function runLandingFx(response) {
    const targets = Object.fromEntries(["exam-eur-estimate", "exam-usd-estimate", "exam-fx-note"].map(id => [id, { textContent: "" }]));
    const script = landing.match(/<script>([\s\S]*?)<\/script>/)[1];
    const fetchMock = jest.fn().mockResolvedValue(response);
    new Function("document", "fetch", script)({ getElementById: id => targets[id] }, fetchMock);
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(fetchMock).toHaveBeenCalledWith("/api/fx/usd-ghs");
    return targets;
  }

  it("converts both currencies from one shared quote", async () => {
    const targets = await runLandingFx({
      ok: true,
      json: async () => ({ usdToGhs: 12, ghsToEur: 0.075, fetchedAt: "2026-12-13T12:00:00Z" }),
    });
    expect(targets["exam-eur-estimate"].textContent).toBe("≈ €7.43 EUR");
    expect(targets["exam-usd-estimate"].textContent).toBe("≈ $8.25 USD");
    expect(targets["exam-fx-note"].textContent).toContain("payment in GHS");
  });

  it("does not invent amounts when the shared quote is unavailable", async () => {
    const targets = await runLandingFx({ ok: false });
    expect(targets["exam-eur-estimate"].textContent).toBe("");
    expect(targets["exam-usd-estimate"].textContent).toBe("");
    expect(targets["exam-fx-note"].textContent).toContain("temporarily unavailable");
  });
});

describe("exam checkout displays both currencies using its existing GHS amount", () => {
  it("uses the shared quote for the plan and final payable total, not in the checkout payload", () => {
    const checkout = read("web/src/components/MockExamCommerce.js");
    expect(checkout).toContain("indicativeCurrencyText(examPackage.priceGhs, fxQuote)");
    expect(checkout).toContain("indicativeCurrencyText(selectedPackage.priceGhs, fxQuote)");
    expect(checkout).toContain("indicativeCurrencyText(checkoutFees.checkoutAmount, fxQuote)");
    expect(checkout).toContain('body:{ level, packageId: "monthly" }');
    expect(checkout).toContain("Paystack charges in GHS.");
    expect(checkout).toContain('url.searchParams.set("courseType", "exam_preparation")');
  });
});
