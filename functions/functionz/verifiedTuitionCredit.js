"use strict";
const cents = n => n != null && n !== "" && Number.isFinite(Number(n)) && Number(n) >= 0 ? Math.round(Number(n)*100) : null;
const norm = v => String(v||"").trim().toLowerCase();
function resolveTuitionCredit({intent,metadata,checkoutAmountPaid,reference,studentCode,email}){
 const gross=cents(checkoutAmountPaid);
 if(!gross)throw Error("Invalid gross payment");
 const m=metadata&&typeof metadata==="object"?metadata:{};
 let credit;
 if(intent){
  if(intent.reference!==reference || (intent.studentCode && norm(intent.studentCode)!==norm(studentCode)) || (intent.email && norm(intent.email)!==norm(email)))throw Error("Checkout intent identity mismatch");
  if(cents(intent.checkoutAmount)!==gross)throw Error("Checkout intent amount mismatch");
  credit=cents(intent.tuitionAmount);
  const declared=cents(m.tuitionAmount??m.amountRequested);
  if(declared!==null&&declared!==credit)throw Error("Checkout tuition mismatch");
 }else{
  credit=cents(m.tuitionAmount??m.amountRequested);
  if(cents(m.checkoutAmount)!==null&&cents(m.checkoutAmount)!==gross)throw Error("Checkout metadata amount mismatch");
  if(credit===null){
   if(m.feePolicy==="legacy_merchant_paid"&&!(cents(m.studentFeeContribution)>0))credit=gross;
   else throw Error("Missing verified tuition allocation; reconcile original payment");
  }
 }
 if(!credit||credit>gross)throw Error("Invalid tuition allocation");
 return credit/100;
}
module.exports={resolveTuitionCredit};
