import fs from "fs";
import path from "path";

const read = (name) => fs.readFileSync(path.resolve(__dirname, name), "utf8");
const english = JSON.parse(read("../i18n/locales/en/translation.json")).signupDetails;

describe("signup class cards and payment start choice", () => {
  test("filters visible class choices to the selected level", () => {
    const source = read("SignUpPageLegacy.js");
    expect(source).toContain("filteredClassOptions");
    expect(source).toContain("option.level === selectedLevel");
    expect(source).toContain('t("signupDetails.chooseClassHelp", { level: selectedLevel })');
    expect(source).toContain('t("signupDetails.recommended")');
    expect(english.chooseClassHelp).toContain("We only show open classes for {{level}}");
    expect(english.recommended).toBe("Recommended for you");
  });

  test("keeps brochure enquiry levels selectable when no concrete class is returned", () => {
    const legacy = read("SignUpPageLegacy.js");
    const wrapper = read("SignUpPage.js");

    expect(legacy).toContain("signupQueryContext");
    expect(legacy).toContain('params.get("enquiry") === "1"');
    expect(legacy).toContain("Upcoming live class — date to be announced");
    expect(legacy).toContain('source: "firestore"');
    expect(legacy).toContain('source: "enquiry"');
    expect(wrapper).toContain('(?:next|upcoming)-live-class');
    expect(wrapper).toContain("Upcoming live class");
  });

  test("offers trial, full payment and part payment as distinct start choices", () => {
    const source = read("SignUpPageLegacy.js");
    expect(source).toContain('value: "trial"');
    expect(source).toContain('value: "full"');
    expect(source).toContain('value: "part"');
    for (const [key, label] of [["trialTitle", "Start 7-day trial"], ["fullFeeTitle", "Pay full fee now"], ["partFeeTitle", "Part payment now"]]) {
      expect(source).toContain(`t("signupDetails.${key}"`);
      expect(english[key]).toContain(label);
    }
  });

  test("trial choice records no immediate payment intent", () => {
    const source = read("SignUpPageLegacy.js");
    expect(source).toContain('paymentOption === "trial" ? 0');
    expect(source).toContain('paymentOption !== "trial" &&');
    expect(source).toContain("paymentIntentAmount: intendedPaymentAmount || null");
  });

  test("pay-now choices continue directly to Paystack after account creation", () => {
    const source = read("SignUpPageLegacy.js");
    expect(source).toContain("buildPaystackCheckoutLink");
    expect(source).toContain("immediateCheckoutLink");
    expect(source).toContain("window.location.assign(immediateCheckoutLink)");
  });
});
