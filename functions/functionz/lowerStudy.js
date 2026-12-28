"use strict";
const crypto = require("node:crypto");
const { enrollmentDecision } = require("./levelEnrollmentAccess");
const { SELF_STUDY_PRICE_GHS, SELF_STUDY_DURATION_MS } = require("./selfStudyExtensionPolicy");
const REF = /^FAL-LOWER-[a-f0-9]{32}$/;
const PURPOSE = "lower_level_study";
const orders = db => db.collection("selfStudyExtensionOrders");
const expiry = (date, paid) => Math.max(Date.parse(date+"T00:00:00Z")+86400000, paid+SELF_STUDY_DURATION_MS);
function quote(rows, choice, now) {
  const {offer} = enrollmentDecision(rows,"german",now);
  if (!offer || !(choice==="all" || offer.levels.includes(choice))) return null;
  const levels = choice==="all" ? offer.levels : [choice];
  const amountMinor = Math.min(2,levels.length)*SELF_STUDY_PRICE_GHS*100;
  return {anchor:offer.anchor,contractEnd:offer.contractEnd,levels,amountMinor};
}
const matches = (p,q) => q && p.anchor===q.anchor && p.contractEnd===q.contractEnd &&
  p.amountMinor===q.amountMinor && JSON.stringify(p.levels)===JSON.stringify(q.levels);

function registerLowerStudy(app, deps) {
  const {admin,getAuthedUser,fetchImpl,owner,eligibleProfile,accountMayPurchase,requireLiveSecret,
    verifyProvider,authorizedCheckout,fail} = deps;
  const dbOf = () => admin.firestore();
  const stamp = () => admin.firestore.FieldValue.serverTimestamp();
  const route = "/billing/lower-study";
  function post(path, action) {
    app.post(route+path,async(req,res)=>{
      res.set("Cache-Control","private, no-store");
      try {
        const db=dbOf(),identity=await getAuthedUser(req),parent=await owner(db,identity);
        const result=await action({db,parent,uid:identity.uid,body:req.body||{}});
        return res.json({ok:true,...result});
      } catch(e) {
        return res.status(e.status||503).json({error:e.status?e.message:"Unable to confirm access. Check My courses before paying again."});
      }
    });
  }
  async function ledger(tx,db,parent,uid) {
    const [student,rows,allowed]=await Promise.all([tx.get(parent),tx.get(parent.collection("levelEnrollments")),
      accountMayPurchase(r=>tx.get(r),db,uid)]);
    if(!allowed||!eligibleProfile(student.data(),uid))return null;
    return {rows:rows.docs.map(d=>d.data()),email:student.data().email};
  }
  post("/checkout",async({db,parent,uid,body})=>{
    const secret=requireLiveSecret();
    const reference="FAL-LOWER-"+crypto.randomBytes(16).toString("hex");
    const order=orders(db).doc(reference);
    const intent=await db.runTransaction(async tx=>{
      const state=await ledger(tx,db,parent,uid),now=Date.now();
      const q=state&&quote(state.rows,body.choice,now);
      if(!q||!matches(body,q)||body.confirm!==true)fail("Your course or price changed. Refresh My courses.");
      const email=String(state.email||"").trim();
      if(!email.includes("@"))fail("Confirm your account email first.");
      const anchor=parent.collection("levelEnrollments").doc("german-"+q.anchor);
      const row=state.rows.find(r=>r.program==="german"&&r.level===q.anchor);
      const previous=row.lowerStudyReference;
      if(previous){
        if(!REF.test(previous))fail("Contact Falowen about your previous order.");
        const p=(await tx.get(orders(db).doc(previous))).data();
        if(!p||p.uid!==uid||p.studentId!==parent.id)fail("Contact Falowen to check your payment.");
        if(p.status==="pending"&&matches(p,q)&&authorizedCheckout(p.authorizationUrl))
          return {existing:{authorizationUrl:p.authorizationUrl,reference:previous}};
        if(!["paid","failed","abandoned","initialization_declined"].includes(p.status))
          fail("Check your previous payment in My courses first.");
      }
      tx.create(order,{...q,choice:body.choice,uid,studentId:parent.id,reference,purpose:PURPOSE,
        createdAtMs:now,status:"initializing"});
      tx.update(anchor,{lowerStudyReference:reference});
      return {...q,email};
    });
    if(intent.existing)return intent.existing;
    const result=await fetchImpl("https://api.paystack.co/transaction/initialize",{method:"POST",
      headers:{Authorization:"Bearer "+secret,"Content-Type":"application/json"},
      body:JSON.stringify({reference,email:intent.email,amount:intent.amountMinor,currency:"GHS",
        callback_url:"https://www.falowen.app/campus/account?tab=courses&lowerRef="+reference,
        metadata:{purpose:PURPOSE,levels:intent.levels}})});
    const payload=await result.json().catch(()=>({}));
    const authorizationUrl=authorizedCheckout(payload.data?.authorization_url);
    const valid=result.ok&&payload.status===true&&payload.data?.reference===reference&&authorizationUrl;
    await db.runTransaction(async tx=>{
      if((await tx.get(order)).data()?.status!=="initializing")return;
      if(valid)tx.update(order,{authorizationUrl,status:"pending"});
      else if(result.status>=400&&result.status<500&&payload.status===false)tx.update(order,{status:"initialization_declined"});
    });
    if(!valid)fail("Could not open checkout. Check My courses before retrying.",502);
    return {authorizationUrl,reference};
  });

  async function settle(data) {
    const reference=String(data?.reference||"");
    if(!REF.test(reference)||data.domain!=="live"||data.status!=="success"||data.currency!=="GHS")
      return {status:"rejected"};
    const db=dbOf(),ref=orders(db).doc(reference);
    return db.runTransaction(async tx=>{
      const p=(await tx.get(ref)).data();
      if(!p||p.purpose!==PURPOSE||p.reference!==reference||Number(data.amount)!==p.amountMinor)return {status:"rejected"};
      if(["paid","paid_needs_review"].includes(p.status))return {status:p.status};
      const parent=db.collection("students").doc(p.studentId);
      const state=await ledger(tx,db,parent,p.uid);
      const paid=Date.parse(data.paid_at||data.paidAt||""),now=Date.now();
      const q=state&&Number.isFinite(paid)&&quote(state.rows,p.choice,paid);
      const row=state?.rows.find(r=>r.program==="german"&&r.level===p.anchor);
      const confirmed={confirmedAt:stamp(),paystackTransactionId:data.id||null};
      if(!matches(p,q)||row?.lowerStudyReference!==reference||paid<p.createdAtMs-60000||paid>now+60000||
         expiry(p.contractEnd,paid)<=now||!["pending","initializing"].includes(p.status)){
        tx.update(ref,{...confirmed,status:"paid_needs_review"});
        return {status:"paid_needs_review"};
      }
      const expiresAtMs=expiry(q.contractEnd,paid);
      const patch={};
      for(const level of q.levels)patch["lowerStudyPasses."+level]={reference,startsAtMs:paid,expiresAtMs};
      tx.update(parent.collection("levelEnrollments").doc("german-"+q.anchor),patch);
      tx.update(ref,{...confirmed,expiresAtMs,status:"paid"});
      return {status:"paid",expiresAtMs};
    });
  }
  post("/verify",async({db,parent,uid,body})=>{
    const reference=String(body.reference||"");
    if(!REF.test(reference))fail("Invalid order.",400);
    const ref=orders(db).doc(reference),p=(await ref.get()).data();
    if(p?.uid!==uid||p.studentId!==parent.id||p.purpose!==PURPOSE)fail("Order unavailable.",404);
    if(!["pending","initializing"].includes(p.status))return {status:p.status};
    const data=await verifyProvider(reference,requireLiveSecret(),fetchImpl);
    if(data.status==="success")return settle(data);
    if(["abandoned","failed"].includes(data.status))await db.runTransaction(async tx=>{
      if(["pending","initializing"].includes((await tx.get(ref)).data()?.status))tx.update(ref,{status:data.status});
    });
    return {status:data.status};
  });
  return settle;
}
module.exports={registerLowerStudy,quote,expiry,REF,PURPOSE};
