"use strict";
const crypto=require("crypto");
const {preparePlan,paymentLifecycle,payableStatus,isManagedUpgrade,dateOnly,addMonths}=require("./levelUpgradeLifecycle");
const {calculateSharedPaystackFee}=require("./paystackFeePolicy");
const LEVEL_ID=/^(german|swahili)-(A1|A2|B1|B2|C1|C2)$/;
const PRODUCT="falowen_level_enrollment";
const PURPOSE="level_enrollment";
function moneyCents(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || !Number.isSafeInteger(Math.round(value * 100)) || Math.abs(value * 100 - Math.round(value * 100)) > 0.000001) return null;
  return Math.round(value * 100);
}
function ledgerBalance(row) {
  const fee=moneyCents(row?.tuitionFee),paid=moneyCents(row?.paid),balance=moneyCents(row?.balanceDue);
  return fee!==null&&paid!==null&&balance!==null&&fee===paid+balance?balance:null;
}
function legacyUpgradeOverlap(student,row){
  return ["awaiting_payment","pending","expired"].includes(String(student?.upgradeStatus||"").toLowerCase()) &&
    String(student?.upgradeToLevel||"").toUpperCase()===row?.level &&
    (String(student?.program||student?.language||"german").toLowerCase().replace(/^kiswahili$/,"swahili")===row?.program);
}
function partialRecoveryEnded(row, date) {
  const deadline = row?.paymentDeadline;
  if (!dateOnly(deadline) || !dateOnly(date) || !dateOnly(row.contractStart) ||
      !dateOnly(row.contractEnd) || deadline < row.contractStart ||
      row.contractEnd < row.contractStart || !(row.paid > 0) ||
      !(ledgerBalance(row) > 0) || row.accessType === "complimentary") return false;
  const lastDay = new Date(Date.parse(deadline) + 30 * 86400000).toISOString().slice(0, 10);
  return date > lastDay;
}
function checkoutCredit(row,amount,student,date=new Date().toISOString().slice(0,10)) {
  if (legacyUpgradeOverlap(student,row)) throw new Error("An earlier upgrade exists for this level. Contact Falowen to verify your balance before paying again.");
  const balance=ledgerBalance(row),credit=moneyCents(amount);
  if (partialRecoveryEnded(row,date)) throw new Error("The 30-day period to pay has ended. Contact Falowen before paying.");
  if (!payableStatus(row)) throw new Error("Contact Falowen about this enrollment before paying.");
  if (balance===null||balance===0||credit===null||credit<=0||credit>balance) throw new Error("The level balance changed or is not verified. Refresh and review your tuition.");
  if (credit<200000&&credit!==balance) throw new Error("Minimum installment is GH₵2,000, or pay the full remaining balance.");
  return credit/100;
}

const validRow=(row,id)=>LEVEL_ID.test(id)&&id===row?.program+"-"+row?.level;
const isLevelPayment=data=>data?.metadata?.productType===PRODUCT||data?.metadata?.purpose===PURPOSE||String(data?.reference||"").startsWith("FAL-LEVEL-");
async function ownProfile(db,identity){
  if(!identity?.uid||identity.examOnly===true)return null;
  const result=await db.collection("students").where("uid","==",identity.uid).limit(2).get();
  if(result.size!==1)return null;
  const record=result.docs[0],student=record.data();
  if(student.uid!==identity.uid||student.accountType==="exam_only"||["deleted","archived","withdrawn","suspended","blocked"].includes(String(student.status||"").toLowerCase()))return null;
  return record;
}
// The older tuition card posts only a student code. Derive the exact enrollment
// from the authenticated profile and never accept a client-selected substitute.
async function legacyBalanceLevel(match, identity) {
  const student=match.snap.data();
  // Pre-enrollment accounts can have a verified balance without a level.
  if (!String(student.level || "").trim()) return null;
  const program=String(student.program || student.language || "german").trim().toLowerCase().replace(/^kiswahili$/, "swahili");
  const id=program+"-"+String(student.level || "").trim().toUpperCase();
  if (!LEVEL_ID.test(id)) throw new Error("Check your course in Account > Billing before paying.");
  const row=await match.ref.collection("levelEnrollments").doc(id).get();
  if (!row.exists) return null;
  if (!identity?.uid || student.uid!==identity.uid || !validRow(row.data(),id)) {
    throw new Error("Could not verify your level. Open Account > Billing.");
  }
  return id;
}

async function startLevelCheckout({admin,identity,id,amountRequested,res,expectedStudentId,expectedBalance,fetchImpl=fetch}) {
  try {
    const db=admin.firestore(),owner=await ownProfile(db,identity);
    if(!owner || (expectedStudentId && owner.id!==expectedStudentId))return res.status(403).json({error:"Could not verify your student account."});
    const secret=process.env.PAYSTACK_SECRET;if(!secret)return res.status(503).json({error:"Online payment is temporarily unavailable."});
    const ref=owner.ref.collection("levelEnrollments").doc(id);
    const reference="FAL-LEVEL-"+crypto.randomBytes(16).toString("hex");
    const paymentRef=db.collection("payments").doc(reference);
    const payment=await db.runTransaction(async tx=>{
      const [profile,snapshot]=await Promise.all([tx.get(owner.ref),tx.get(ref)]);
      if(!profile.exists||profile.data().uid!==identity.uid||!snapshot.exists||!validRow(snapshot.data(),id))throw new Error("Enrollment not found.");
      const student=profile.data(),row=snapshot.data();
      if (expectedStudentId && (student.upgradeToLevel || ledgerBalance(row)!==moneyCents(expectedBalance))) {
        throw new Error("Your level balance changed. Refresh Account > Billing.");
      }
      const amount=checkoutCredit(row,amountRequested,student);
      const email=String(student.email||identity.email||"").trim();if(!email.includes("@"))throw new Error("Your account needs a valid email address.");
      const fee=calculateSharedPaystackFee(amount);
      const record={reference,studentId:owner.id,enrollmentId:id,purpose:PURPOSE,provider:"Paystack",currency:"GHS",email,tuitionCredit:amount,checkoutAmount:fee.checkoutAmount,status:"pending",createdBy:identity.uid};
      tx.create(paymentRef,{...record,createdAt:admin.firestore.FieldValue.serverTimestamp()});
      return record;
    });
    const metadata={productType:PRODUCT,purpose:PURPOSE,studentId:payment.studentId,enrollmentId:id,tuitionCredit:payment.tuitionCredit};
    const response=await fetchImpl("https://api.paystack.co/transaction/initialize",{method:"POST",headers:{Authorization:"Bearer "+secret,"Content-Type":"application/json"},body:JSON.stringify({email:payment.email,amount:moneyCents(payment.checkoutAmount),currency:"GHS",reference,callback_url:"https://www.falowen.app/campus/account?tab=billing&payment=return",metadata})});
    const data=await response.json().catch(()=>({}));
    let url;try{url=new URL(data?.data?.authorization_url);}catch{}
    if(!response.ok||data.status!==true||data?.data?.reference!==reference||url?.protocol!=="https:"||url?.hostname!=="checkout.paystack.com")return res.status(502).json({error:"Could not open secure checkout. Please try again."});
    await paymentRef.update({authorizationUrl:url.toString()});
    if (expectedStudentId) {
      return res.json({ok:true,authorization_url:url.toString(),reference,
        ...calculateSharedPaystackFee(payment.tuitionCredit)});
    }
    return res.json({ok:true,authorizationUrl:url.toString(),reference});
  } catch(error) {
    return res.status(409).json({error:String(error?.message||"Unable to start payment.").slice(0,200)});
  }
}

function registerLevelBillingRoutes(app,{admin,getAuthedUser,getTrustedCourseCompletion,fetchImpl=fetch}){
  app.post("/billing/prepare-level-upgrade",async(req,res)=>{
    res.set("Cache-Control","private, no-store");
    try{
      const identity=await getAuthedUser(req);if(!identity)return res.status(401).json({error:"Sign in again."});
      const db=admin.firestore(),owner=await ownProfile(db,identity);
      if(!owner)return res.status(403).json({error:"Account not verified."});
      const targetLevel=String(req.body?.targetLevel||"").toUpperCase();
      const collection=owner.ref.collection("levelEnrollments"),today=new Date().toISOString().slice(0,10);
      const initial=await collection.get();
      const plan=preparePlan({student:owner.data(),rows:initial.docs.map(d=>d.data()),targetLevel,today});
      if(typeof getTrustedCourseCompletion!=="function")throw Error("Course completion cannot be verified.");
      const studentCode=String(owner.data().studentCode||owner.data().studentcode||owner.id);
      const completion=await getTrustedCourseCompletion({studentCode,level:plan.source.level});
      if(completion.required&&!completion.complete)throw Error("Complete the current Course Book before upgrading.");
      const result=await db.runTransaction(async tx=>{
        const [parent,all]=await Promise.all([tx.get(owner.ref),tx.get(collection)]);
        if(!parent.exists||parent.data().uid!==identity.uid||["deleted","archived","withdrawn","suspended","blocked"].includes(String(parent.data().status||"").toLowerCase()))throw Error("Account not verified.");
        const fresh=preparePlan({student:parent.data(),rows:all.docs.map(d=>d.data()),targetLevel,today});
        if(fresh.source.level!==plan.source.level)throw Error("Your current course changed. Refresh and try again.");
        const id="german-"+targetLevel;
        if(!fresh.existing){
          const stamp=admin.firestore.FieldValue.serverTimestamp();
          tx.create(collection.doc(id),{...fresh.row,studentId:owner.id,studentCode,createdAt:stamp,createdBy:identity.uid});
          tx.set(db.collection("auditLogs").doc(),{type:"student.levelUpgradePrepared",studentId:owner.id,enrollmentId:id,createdAt:stamp});
        }
        return id;
      });
      return res.json({ok:true,enrollmentId:result});
    }catch(error){return res.status(409).json({error:String(error?.message||"Unable to prepare upgrade.").slice(0,200)});}
  });
  app.post("/billing/level-checkout",async(req,res)=>{
    res.set("Cache-Control","private, no-store");
    try{
      const identity=await getAuthedUser(req);if(!identity)return res.status(401).json({error:"Sign in again before paying."});
      const id=String(req.body?.enrollmentId||"");
      if(!LEVEL_ID.test(id))return res.status(400).json({error:"Select a valid level."});
      return startLevelCheckout({admin,identity,id,amountRequested:req.body?.amount,res,fetchImpl});
    }catch(error){return res.status(409).json({error:String(error?.message||"Unable to start payment.").slice(0,200)});}
  });
  app.get("/billing/level-history/:enrollmentId",async(req,res)=>{
    res.set("Cache-Control","private, no-store");
    try{
      const identity=await getAuthedUser(req);if(!identity)return res.status(401).json({error:"Sign in again."});
      const id=String(req.params.enrollmentId||"");
      if(!LEVEL_ID.test(id))return res.status(400).json({error:"Invalid level."});
      const owner=await ownProfile(admin.firestore(),identity);if(!owner)return res.status(403).json({error:"Account not verified."});
      const ref=owner.ref.collection("levelEnrollments").doc(id),snap=await ref.get();
      if(!snap.exists||!validRow(snap.data(),id))return res.status(404).json({error:"Enrollment not found."});
      const history=await ref.collection("payments").orderBy("receivedDate","desc").limit(100).get();
      return res.json({ok:true,payments:history.docs.map(doc=>{const p=doc.data();return {id:doc.id,amount:p.amount,receivedDate:p.receivedDate,method:p.method,reference:p.reference};})});
    }catch{return res.status(503).json({error:"Payment history is temporarily unavailable."});}
  });
}
// Both Campus and Admin webhooks use the same server-owned payment reference,
// status and allocation document, so delivery to either endpoint is idempotent.
async function processLevelEnrollmentWebhook({admin,data}){
  const reference=String(data?.reference||"");
  if(!reference.startsWith("FAL-")||reference.includes("/")||reference.length>150)return {status:400,body:{status:"rejected",reason:"invalid_reference"}};
  const db=admin.firestore(),paymentRef=db.collection("payments").doc(reference);
  return db.runTransaction(async tx=>{
    const snap=await tx.get(paymentRef);
    if(!snap.exists)return {status:404,body:{status:"rejected",reason:"unknown_order"}};
    const p=snap.data();
    const amount=moneyCents(p.tuitionCredit);
    if(p.purpose!==PURPOSE||p.reference!==reference||!LEVEL_ID.test(p.enrollmentId||"")||typeof p.studentId!=="string"||!p.studentId||p.studentId.includes("/")||amount===null||amount<=0||moneyCents(p.checkoutAmount)===null||Number(data.amount)!==moneyCents(p.checkoutAmount)||data.currency!=="GHS"||data.status!=="success")return {status:400,body:{status:"rejected",reason:"payment_mismatch"}};
    if(["paid","paid_unallocated"].includes(String(p.status).toLowerCase()))return {status:200,body:{status:"duplicate",reference}};
    const parent=db.collection("students").doc(p.studentId),ref=parent.collection("levelEnrollments").doc(p.enrollmentId);
    const key=crypto.createHash("sha256").update(reference.toLowerCase()).digest("hex"),unique=db.collection("levelPaymentReferences").doc(key);
    const [student,enrollment,allocated]=await Promise.all([tx.get(parent),tx.get(ref),tx.get(unique)]);
    if(allocated.exists)return {status:200,body:{status:"duplicate",reference}};
    const stamp=admin.firestore.FieldValue.serverTimestamp();
    const row=enrollment.data(),balance=ledgerBalance(row);
    const date=String(data.paid_at||data.paidAt||new Date().toISOString()).slice(0,10);
    const record={studentId:p.studentId,enrollmentId:p.enrollmentId,reference,amount:amount/100,receivedDate:date,method:"paystack",source:"enrollment_checkout",checkoutAmount:p.checkoutAmount,processingSurcharge:Math.round((p.checkoutAmount-amount/100)*100)/100,currency:"GHS"};
    // Preserve the confirmed money for staff review if the invoice changed mid-checkout.
    if(!student.exists||!enrollment.exists||!validRow(row,p.enrollmentId)||balance===null||amount>balance||row.status==="cancelled"){
      tx.update(paymentRef,{status:"paid_unallocated",allocationError:"Enrollment or balance changed before payment confirmation",paidAt:stamp,paystackTransactionId:data.id||null});
      tx.set(db.collection("auditLogs").doc(),{...record,type:"student.levelPaymentNeedsAllocation",createdAt:stamp});
      return {status:200,body:{status:"paid_unallocated",reference}};
    }
    const remaining=balance-amount;
    let lifecycle;
    try{
      if(legacyUpgradeOverlap(student.data(),row))throw Error("Overlapping upgrade");
      if(partialRecoveryEnded(row,date))throw Error("The 30-day period to pay has ended.");
      lifecycle=paymentLifecycle(row,remaining/100,date);
      if(!isManagedUpgrade(row)&&remaining===0&&row.paid>0&&dateOnly(row.contractStart)&&dateOnly(row.contractEnd)&&dateOnly(row.paymentDeadline)){
        lifecycle={status:"active",contractEnd:addMonths(row.contractStart,6),paymentDeadline:""};
      }
    }catch(error){
      tx.update(paymentRef,{status:"paid_unallocated",allocationError:error.message,paidAt:stamp,paystackTransactionId:data.id||null});
      tx.set(db.collection("auditLogs").doc(),{...record,type:"student.levelPaymentNeedsAllocation",reason:error.message,createdAt:stamp});
      return {status:200,body:{status:"paid_unallocated",reference}};
    }
    const patch={...lifecycle,paid:(moneyCents(row.paid)+amount)/100,balanceDue:remaining/100,paymentStatus:remaining?"Partially Paid":"Paid",sheetVersion:Number(row.sheetVersion||1)+1,sheetSyncStatus:"pending"};
    tx.set(unique,{...record,createdAt:stamp});
    tx.set(ref.collection("payments").doc(key),{...record,createdAt:stamp});
    tx.update(ref,{...patch,lastPaystackReference:reference,updatedAt:stamp});
    tx.update(paymentRef,{status:"paid",paidAt:stamp,levelEnrollmentAllocation:p.enrollmentId,paystackTransactionId:data.id||null});
    tx.set(db.collection("auditLogs").doc(),{...record,type:"student.levelPaymentRecorded",after:patch,createdAt:stamp});
    return {status:200,body:{status:"paid",reference}};
  });
}
module.exports={legacyBalanceLevel,startLevelCheckout,ledgerBalance,checkoutCredit,isLevelPayment,registerLevelBillingRoutes,processLevelEnrollmentWebhook};
