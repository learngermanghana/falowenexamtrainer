const {ledgerBalance,checkoutCredit,isLevelPayment}=require("../levelBilling");
const row={program:"german",level:"A2",status:"active",tuitionFee:3000,paid:2000,balanceDue:1000};
test("full remaining level balance can be paid below installment minimum",()=>{expect(ledgerBalance(row)).toBe(100000);expect(checkoutCredit(row,1000)).toBe(1000);});
test("inconsistent, cleared, overpaid, cancelled and unconfirmed invoices cannot start payment",()=>{for(const r of [{...row,balanceDue:0},{...row,tuitionFee:null},{...row,status:"cancelled"},{...row,status:"planned"}])expect(()=>checkoutCredit(r,1000)).toThrow();expect(()=>checkoutCredit(row,1001)).toThrow();expect(()=>checkoutCredit(row,1)).toThrow();});
test("level webhook is separated from legacy tuition",()=>{expect(isLevelPayment({reference:"FAL-LEVEL-123"})).toBe(true);expect(isLevelPayment({reference:"FAL-admin-123",metadata:{purpose:"level_enrollment"}})).toBe(true);expect(isLevelPayment({reference:"legacy",metadata:{purpose:"balance"}})).toBe(false);});

test("overlapping legacy upgrade cannot create a second enrollment checkout",()=>{for(const upgradeStatus of ["awaiting_payment","pending","expired"])expect(()=>checkoutCredit(row,1000,{program:"german",upgradeToLevel:"A2",upgradeStatus})).toThrow(/earlier upgrade/);expect(checkoutCredit(row,1000,{program:"german",upgradeToLevel:"B1",upgradeStatus:"pending"})).toBe(1000);expect(checkoutCredit(row,1000,{program:"swahili",upgradeToLevel:"A2",upgradeStatus:"pending"})).toBe(1000);});

test("A2 checkout uses the payment deadline for ordinary payments and upgrades", () => {
  const partial = {...row, status:"expired", contractStart:"2026-11-02", contractEnd:"2027-05-24", paymentDeadline:"2026-12-02"};
  const upgrade = {...partial, accountingMode:require("../levelUpgradeLifecycle").MODE};
  for (const enrollment of [partial, upgrade]) {
    expect(checkoutCredit(enrollment, 1000, {}, "2027-01-01")).toBe(1000);
    expect(() => checkoutCredit(enrollment, 1000, {}, "2027-01-02")).toThrow(/30-day/);
  }
});
