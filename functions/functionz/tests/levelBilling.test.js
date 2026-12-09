const {ledgerBalance,checkoutCredit,isLevelPayment,eligiblePublicKiswahili,openKiswahiliClass}=require("../levelBilling");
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

test("public Kiswahili enrollment rejects private institutional, paid and blocked profiles",()=>{
 const student={program:"swahili",level:"A1",role:"student",trialStatus:"active",status:"pending",initialPaymentAmount:0,paymentStatus:"pending"};
 expect(eligiblePublicKiswahili(student)).toBe(true);
 for(const patch of [{institutionId:"hamburg"},{universityInvitationCode:"invite"},{accessType:"complimentary"},{paid:1000},{effectiveEnrollmentId:"swahili-A1"},{status:"blocked"},{program:"german"},{trialStatus:"pending"}])expect(eligiblePublicKiswahili({...student,...patch})).toBe(false);
});
test("public initial invoice accepts full tuition and approved installment only",()=>{
 const r={program:"swahili",level:"A1",status:"planned",accountingMode:"public_kiswahili_a1_v1",tuitionFee:3000,paid:0,balanceDue:3000};
 expect(checkoutCredit(r,3000)).toBe(3000);
 expect(checkoutCredit(r,2000)).toBe(2000);
 expect(()=>checkoutCredit(r,1000)).toThrow(/Minimum installment/);
});
test("only open published Kiswahili A1 classes are eligible for payment",()=>{
 const raw={language:"Swahili",level:"A1",name:"Kiswahili A1 Dar",startDate:"2099-01-01",publicVisible:true,registrationOpen:true,generationStatus:"complete"};
 const snap=data=>({exists:true,id:"dar",data:()=>data});
 expect(openKiswahiliClass(snap(raw),"2026-12-09").title).toBe("Kiswahili A1 Dar");
 for(const patch of [{institutionId:"hamburg"},{invitationOnly:true},{registrationOpen:false},{publicVisible:false},{generationStatus:"draft"},{status:"closed"},{language:"German"},{level:"B1"}])expect(openKiswahiliClass(snap({...raw,...patch}),"2026-12-09")).toBeNull();
});
