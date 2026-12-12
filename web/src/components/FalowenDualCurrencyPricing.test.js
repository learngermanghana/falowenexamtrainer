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
