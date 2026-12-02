import fs from "fs";
import path from "path";

const source = relativePath => fs.readFileSync(
  path.resolve(__dirname, "../", relativePath),
  "utf8",
);

const account = source("components/AccountSettings.js");
const tuitionCard = source("components/TuitionStatusCardLegacy.js");
const navigationMap = JSON.parse(source("../public/falowen-navigation.json"));

describe("Account navigation and balance-aware billing", () => {
  test("student navigation guide links directly to the authenticated Account page", () => {
    const entry = navigationMap.navigation.find(item => item.id === "account");
    expect(entry).toEqual(expect.objectContaining({
      label: "Account",
      route: "/campus/account",
      requiresLogin: true,
    }));
  });

  test("Billing keeps the summary and history but does not prompt already-paid or zero-balance students", () => {
    expect(account).toContain('const paymentCleared = normalizedPaymentStatus === "paid" || hasClearedBalance(balanceDue);');
    expect(account).toContain("shouldOfferTuitionPayment({ balanceDue, paymentCleared })");
    expect(account).toContain("{hasOutstandingTuition ? (");
    expect(account).toContain("data-account-billing-summary");
    expect(account).toContain("Transaction history");
    expect(tuitionCard).toContain("{maxPayable <= 0 ? null");
    expect(account).toContain('paymentPurpose="level_upgrade"');
  });
});
