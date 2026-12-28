"use strict";
const crypto = require("node:crypto");
const { canBuySelfStudyExtension, SELF_STUDY_PRICE_GHS, SELF_STUDY_DURATION_MS } = require("./selfStudyExtensionPolicy");
const REF = /^FAL-SELF-[0-9a-f]{32}$/;
const ID = /^(german|swahili)-(A1|A2|B1|B2|C1|C2)$/;
const PURPOSE = "self_study_extension";
const AMOUNT = SELF_STUDY_PRICE_GHS * 100;
const isSelfStudyPayment = data => REF.test(String(data?.reference || "")) || data?.metadata?.purpose === PURPOSE;
const enabled = () => process.env.SELF_STUDY_EXTENSION_CHECKOUT_ENABLED === "true";
const orders = db => db.collection("selfStudyExtensionOrders");
const fail = (message, status = 409) => { throw Object.assign(new Error(message), { status }); };

const requireLiveSecret = () => {
  const secret = process.env.PAYSTACK_SECRET;
  if (!/^sk_live_[A-Za-z0-9]+$/.test(secret || "")) fail("Online extensions are not available yet. Contact Falowen.", 503);
  return secret;
};

function eligibleProfile(profile, uid) {
  return Boolean(uid && profile?.uid === uid && profile.accountType !== "exam_only" &&
    profile.courseType !== "professional_german" && !profile.isTutor && !profile.institutionId &&
    !["admin","staff","teacher","tutor"].includes(String(profile.role || "").toLowerCase()) &&
    !["archived","inactive","blocked","suspended","deleted","withdrawn","purged"].includes(String(profile.status || "").toLowerCase()));
}

async function owner(db, identity) {
  if (!identity?.uid || identity.examOnly === true) fail("Sign in to your student account.", 401);
  const matches = await db.collection("students").where("uid", "==", identity.uid).limit(2).get();
  if (matches.size !== 1 || !eligibleProfile(matches.docs[0].data(), identity.uid)) fail("Could not verify your student account.", 403);
  return matches.docs[0].ref;
}
async function accountMayPurchase(get,db,uid){
  const [policy,deletion,partner,signup]=await Promise.all([
    get(db.collection("courseAccountAccess").doc(uid)),get(db.collection("accountDeletionRequests").doc(uid)),
    get(db.collection("organisationPartnerMembers").doc(uid)),get(db.collection("pendingSignupApplications").doc(uid)),
  ]);
  return policy.data()?.examOnly!==true && !["pending","processing","completed"].includes(deletion.data()?.status) &&
    (!partner.exists||partner.data()?.courseAccessAllowed===true) && (!signup.exists||signup.data()?.status==="approved");
}
const authorizedCheckout = value => {
  try { const u = new URL(value); return u.protocol === "https:" && u.hostname === "checkout.paystack.com" && !u.username && !u.password ? u.toString() : ""; }
  catch { return ""; }
};
async function verifyProvider(reference, secret, fetchImpl) {
  const response = await fetchImpl("https://api.paystack.co/transaction/verify/" + encodeURIComponent(reference),
    {headers:{Authorization:"Bearer "+secret}});
  const result = await response.json().catch(()=>({}));
  if (!response.ok || result.status !== true || result.data?.reference !== reference || result.data?.domain !== "live") fail("Paystack could not confirm this payment yet.", 502);
  return result.data;
}

async function settleSelfStudyExtension({admin,data,now=Date.now()}) {
  const reference=String(data?.reference || "");
  if (!REF.test(reference) || data?.domain !== "live") return {status:400,body:{status:"rejected"}};
  const db=admin.firestore(),orderRef=orders(db).doc(reference);
  return db.runTransaction(async tx=>{
    const order=await tx.get(orderRef),p=order.data();
    if(!p||p.reference!==reference||p.purpose!==PURPOSE||!ID.test(p.enrollmentId||"")||typeof p.studentId!=="string"||!p.studentId||p.studentId.includes("/")||
       p.amountMinor!==AMOUNT||Number(data.amount)!==AMOUNT||data.currency!=="GHS"||data.status!=="success")return {status:400,body:{status:"rejected"}};
    if(["paid","paid_needs_review"].includes(p.status))return {status:200,body:{status:p.status}};
    const parent=db.collection("students").doc(p.studentId),ref=parent.collection("levelEnrollments").doc(p.enrollmentId);
    const [profile,enrollment,allowed]=await Promise.all([tx.get(parent),tx.get(ref),accountMayPurchase(r=>tx.get(r),db,p.uid)]);
    const ends=Date.parse(data.paid_at || data.paidAt || ""),row=enrollment.data();
    const stamp=admin.firestore.FieldValue.serverTimestamp();
    if(!eligibleProfile(profile.data(),p.uid)||!allowed||
       !row||row.program+"-"+row.level!==p.enrollmentId||row.selfStudyCheckoutReference!==reference||
       !Number.isFinite(ends)||ends>now+60_000||ends<p.createdAtMs-60_000||ends+SELF_STUDY_DURATION_MS<=now||!canBuySelfStudyExtension(row,ends)){
      tx.update(orderRef,{status:"paid_needs_review",confirmedAt:stamp,paystackTransactionId:data.id||null});
      return {status:200,body:{status:"paid_needs_review"}};
    }
    // Never alter the original contract, tuition, enrollment state or class assignment.
    const expiresAtMs=ends+SELF_STUDY_DURATION_MS;
    tx.update(ref,{selfStudyExtension:{reference,startsAtMs:ends,expiresAtMs}});
    tx.update(orderRef,{status:"paid",confirmedAt:stamp,expiresAtMs,paystackTransactionId:data.id||null});
    return {status:200,body:{status:"paid",expiresAtMs}};
  });
}

function registerSelfStudyExtensionRoutes(app,{admin,getAuthedUser,fetchImpl=fetch}) {
  const route="/billing/self-study-extension";
  const sendError=(res,e)=>res.status(e.status||409).json({ok:false,error:e.message||"Could not verify the extension."});
  app.get(route+"/quote/:enrollmentId",async(req,res)=>{try{
    res.set("Cache-Control","private, no-store");
    if(!enabled())fail("Online extensions are not available yet. Contact Falowen.",503);
    requireLiveSecret();
    const id=String(req.params.enrollmentId||"");
    if(!ID.test(id))fail("Select a valid course.",400);
    const db=admin.firestore(),identity=await getAuthedUser(req),parent=await owner(db,identity);
    if(!await accountMayPurchase(r=>r.get(),db,identity.uid))fail("Account is not eligible.",403);
    const row=(await parent.collection("levelEnrollments").doc(id).get()).data();
    if(row?.program+"-"+row?.level!==id||!canBuySelfStudyExtension(row,Date.now()))fail("Only an ended, fully paid course can be extended.");
    return res.json({ok:true,amountGhs:SELF_STUDY_PRICE_GHS,durationDays:30});
  }catch(e){return sendError(res,e);}});
  app.post(route+"/checkout",async(req,res)=>{try{
    res.set("Cache-Control","private, no-store");
    if(!enabled())fail("Online extensions are not available yet. Contact Falowen.",503);
    const secret=requireLiveSecret();
    const id=String(req.body?.enrollmentId||"");
    if(!ID.test(id)||req.body?.confirm!==true)fail("Review the total before paying.",400);
    const identity=await getAuthedUser(req),db=admin.firestore(),parent=await owner(db,identity);
    const ref=parent.collection("levelEnrollments").doc(id),now=Date.now();
    const reference="FAL-SELF-"+crypto.randomBytes(16).toString("hex"),orderRef=orders(db).doc(reference);
    const intent=await db.runTransaction(async tx=>{
      const [profile,snapshot,allowed,ledger]=await Promise.all([tx.get(parent),tx.get(ref),accountMayPurchase(r=>tx.get(r),db,identity.uid),tx.get(parent.collection("levelEnrollments"))]);
      const row=snapshot.data();
      if(!eligibleProfile(profile.data(),identity.uid)||!allowed)fail("Account is not eligible.",403);
      if(row?.program+"-"+row?.level!==id||!canBuySelfStudyExtension(row,now))fail("Only an ended, fully paid course can be extended.");
      if(require("./levelEnrollmentAccess").enrollmentDecision(ledger.docs.map(doc=>doc.data()),row.program,now).granted.includes(row.level))
        fail("Your existing enrollment already provides access to this level.");
      if(row.selfStudyCheckoutReference){
        if(!REF.test(row.selfStudyCheckoutReference))fail("Contact Falowen to check the previous payment.");
        const pending=(await tx.get(orders(db).doc(row.selfStudyCheckoutReference))).data();
        if(pending?.uid===identity.uid&&pending.enrollmentId===id&&pending.status==="pending"&&authorizedCheckout(pending.authorizationUrl))return {existing:pending};
        if(!pending||pending.uid!==identity.uid||pending.enrollmentId!==id||!["paid","initialization_declined","failed","abandoned"].includes(pending.status))fail("An extension payment is already being checked. Contact Falowen before retrying.");
      }
      const email=String(profile.data().email||identity.email||"").trim();if(!email.includes("@"))fail("A valid email is needed for checkout.");
      tx.create(orderRef,{purpose:PURPOSE,reference,uid:identity.uid,studentId:parent.id,enrollmentId:id,amountMinor:AMOUNT,createdAtMs:now,status:"initializing"});
      tx.update(ref,{selfStudyCheckoutReference:reference});
      return {email};
    });
    if(intent.existing)return res.json({ok:true,authorizationUrl:intent.existing.authorizationUrl,reference:intent.existing.reference});
    const callback=new URL("https://www.falowen.app/campus/account?tab=courses");
    callback.searchParams.set("extensionRef",reference);
    const response=await fetchImpl("https://api.paystack.co/transaction/initialize",{method:"POST",headers:{Authorization:"Bearer "+secret,"Content-Type":"application/json"},body:JSON.stringify({
      email:intent.email,amount:AMOUNT,currency:"GHS",reference,callback_url:callback.toString(),metadata:{purpose:PURPOSE,enrollmentId:id}
    })});
    const body=await response.json().catch(()=>({}));
    const url=authorizedCheckout(body?.data?.authorization_url);
    if(!response.ok||body.status!==true||body.data?.reference!==reference||!url){
      if(response.status>=400&&response.status<500&&body.status===false)await db.runTransaction(async tx=>{const snap=await tx.get(orderRef);if(snap.data()?.status==="initializing")tx.update(orderRef,{status:"initialization_declined"});});
      fail("Could not open secure checkout. Contact Falowen if this continues.",502);
    }
    await db.runTransaction(async tx=>{const snap=await tx.get(orderRef);if(snap.data()?.status==="initializing")tx.update(orderRef,{status:"pending",authorizationUrl:url});});
    return res.json({ok:true,authorizationUrl:url,reference});
  }catch(e){return sendError(res,e);}});
  app.post(route+"/verify",async(req,res)=>{try{
    res.set("Cache-Control","private, no-store");
    const reference=String(req.body?.reference||"");if(!REF.test(reference))fail("Invalid payment reference.",400);
    const db=admin.firestore(),identity=await getAuthedUser(req),parent=await owner(db,identity),orderRef=orders(db).doc(reference);
    const p=(await orderRef.get()).data();if(p?.uid!==identity.uid||p?.studentId!==parent.id)fail("Extension payment not found.",404);
    if(["paid","paid_needs_review"].includes(p.status))return res.json({ok:true,status:p.status,expiresAtMs:p.expiresAtMs});
    const secret=requireLiveSecret();
    const data=await verifyProvider(reference,secret,fetchImpl);
    if(data.status==="success"){
      const result=await settleSelfStudyExtension({admin,data});
      if(result.status!==200)fail("Payment could not be matched. Contact Falowen.");
      return res.json({ok:true,...result.body});
    }
    if(["failed","abandoned"].includes(data.status))await db.runTransaction(async tx=>{const snap=await tx.get(orderRef);if(["pending","initializing"].includes(snap.data()?.status))tx.update(orderRef,{status:data.status});});
    return res.json({ok:true,status:data.status});
  }catch(e){return sendError(res,e);}});
  return require("./lowerStudy").registerLowerStudy(app,{
    admin,getAuthedUser,fetchImpl,owner,eligibleProfile,accountMayPurchase,
    requireLiveSecret,verifyProvider,authorizedCheckout,fail
  });
}

module.exports={isSelfStudyPayment,registerSelfStudyExtensionRoutes,settleSelfStudyExtension,eligibleProfile};
