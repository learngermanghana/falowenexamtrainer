"use strict";
const {randomUUID}=require("crypto");
const PRODUCT="professional_course";
const IDS=["healthcare-de","hospitality-de","it-de","engineering-de","business-de","logistics-de","ausbildung-de"];
const LIVE="healthcare-de";
const YEAR=365*86400000;
const enrolled=(db,uid,id)=>db.collection("professionalEnrollments").doc(uid).collection("courses").doc(id);
const validId=id=>IDS.includes(id);
// All other courses remain interest-only until their publication workflow is implemented.
// No free access. Paid checkout stays closed until price, protected delivery and review are approved.
function releasePolicy(id,config={}){
 const live=id===LIVE;
 const publishedChapters=live?1:0;
 const priceGhs=Number.isInteger(config.priceGhs)&&config.priceGhs>0&&config.priceGhs<=100000?config.priceGhs:null;
 return {publishedChapters,priceGhs,purchaseAvailable:false};
}
async function policy(db,id){return releasePolicy(id,(await db.collection("professionalCourseSettings").doc(id).get()).data()||{});}
function effectiveEnrollment(data,now=Date.now()){if(!data)return null;const paid=data.courseId===LIVE&&data.status==="paid"&&Number.isFinite(data.expiresAtMs)&&data.expiresAtMs>now&&typeof data.reference==="string"&&data.reference.length>0;return {status:paid?"paid":data.courseId===LIVE?"payment_required":"interest",expiresAtMs:paid?data.expiresAtMs:null};}
function owns(match,user){return match?.snap?.exists&&match.snap.data()?.uid===user.uid&&match.snap.data()?.role==="student"&&!["archived","deleted","inactive","withdrawn"].includes(String(match.snap.data()?.status||"").toLowerCase());}
function registerProfessionalRoutes(app,{admin,getAuthedUser,findStudentByCodeOrEmail}){
 const db=admin.firestore();
 const wrap=handler=>async(req,res)=>{try{const user=await getAuthedUser(req);if(!user||!user.email)return res.status(401).json({error:"Sign in first."});return await handler(req,res,user);}catch(e){console.error("Professional route failed",e?.code||e?.name);return res.status(500).json({error:"Professional registration or access could not be verified."});}};
 const profile=async(user)=>findStudentByCodeOrEmail({uid:user.uid,email:user.email});
 app.post("/professional/register",wrap(async(req,res,user)=>{
  const name=String(req.body?.name||"").trim();
  if(req.body?.courseId!==LIVE||name.length<3||name.length>150)return res.status(400).json({error:"Choose the available Healthcare course and enter your full name."});
  if(user.admin||user.staff||["admin","staff","tutor"].includes(user.role))return res.status(403).json({error:"Use your existing Falowen account."});
  const existing=await profile(user);
  if(existing)return res.status(409).json({error:"Existing account found. Sign in instead."});
  const record=await admin.auth().getUser(user.uid);
  const claims=record.customClaims||{};
  if(claims.admin||claims.staff||["admin","staff","tutor"].includes(claims.role))return res.status(403).json({error:"Use your existing account."});
  const batch=db.batch(),stamp=admin.firestore.FieldValue.serverTimestamp();
  // Use the existing restricted account policy; no regular-course or exam trial is created.
  batch.create(db.collection("students").doc(user.uid),{uid:user.uid,studentCode:user.uid,name,fullName:name,email:user.email.toLowerCase(),authEmail:user.email.toLowerCase(),role:"student",accountType:"exam_only",courseType:"professional_german",level:"B1",program:"german",className:"",status:"registered",paymentStatus:"pending",trialStatus:"not_applicable",onboardingCompleted:true,createdAt:stamp,updated_at:stamp});
  batch.set(db.collection("courseAccountAccess").doc(user.uid),{examOnly:true,canRestoreCourse:false});
  batch.create(enrolled(db,user.uid,LIVE),{uid:user.uid,courseId:LIVE,status:"payment_required",createdAt:stamp});
  await batch.commit();
  await admin.auth().setCustomUserClaims(user.uid,{...claims,examOnly:true}).catch(()=>{});
  return res.status(201).json({ok:true});
 }));
 app.get("/professional/status",wrap(async(req,res,user)=>{
  if(!owns(await profile(user),user))return res.status(403).json({error:"Finish Falowen registration first."});
  const pairs=await Promise.all(IDS.map(async id=>[id,await policy(db,id),effectiveEnrollment((await enrolled(db,user.uid,id).get()).data())]));
  return res.json({courses:Object.fromEntries(pairs.map(([id,p])=>[id,p])),enrollments:Object.fromEntries(pairs.filter(x=>x[2]).map(([id,,e])=>[id,e]))});
 }));
 app.post("/professional/enroll",wrap(async(req,res,user)=>{
  const id=req.body?.courseId;
  if(!validId(id))return res.status(400).json({error:"Unknown course."});
  if(!owns(await profile(user),user))return res.status(403).json({error:"Finish Falowen registration first."});
  await db.runTransaction(async tx=>{const ref=enrolled(db,user.uid,id);if(!(await tx.get(ref)).exists)tx.create(ref,{uid:user.uid,courseId:id,status:id===LIVE?"payment_required":"interest",createdAt:admin.firestore.FieldValue.serverTimestamp()});});
  return res.json({ok:true});
 }));
 app.post("/professional/checkout",wrap(async(req,res,user)=>{
  const id=req.body?.courseId;
  if(!validId(id)||!owns(await profile(user),user))return res.status(403).json({error:"Professional access unavailable."});
  const p=await policy(db,id);
  if(!p.purchaseAvailable)return res.status(409).json({error:"Paid access is not available yet."});
  if(!process.env.PAYSTACK_SECRET)return res.status(503).json({error:"Payments unavailable."});
  const prior=effectiveEnrollment((await enrolled(db,user.uid,id).get()).data());
  if(prior?.status==="paid")return res.status(409).json({error:"You already have access."});
  const amount=p.priceGhs*100,reference=randomUUID(),email=user.email.toLowerCase();
  const response=await fetch("https://api.paystack.co/transaction/initialize",{method:"POST",headers:{Authorization:"Bearer "+process.env.PAYSTACK_SECRET,"Content-Type":"application/json"},body:JSON.stringify({email,currency:"GHS",amount,reference,callback_url:"https://www.falowen.app/campus/professional",metadata:{productType:PRODUCT,uid:user.uid,courseId:id}})});
  const result=await response.json().catch(()=>({}));
  if(!response.ok||!result.status||result.data?.reference!==reference||!result.data?.authorization_url)return res.status(502).json({error:"Could not start checkout."});
  const url=new URL(result.data.authorization_url);
  if(url.origin!=="https://checkout.paystack.com")return res.status(502).json({error:"Invalid checkout URL."});
  await db.collection("professionalOrders").doc(reference).create({reference,uid:user.uid,courseId:id,email,amount,currency:"GHS",status:"pending",createdAt:admin.firestore.FieldValue.serverTimestamp()});
  return res.json({authorizationUrl:url.href});
 }));
}
async function processProfessionalWebhook({admin,data}){
 const ref=String(data.reference||"");if(!/^[a-f0-9-]{36}$/i.test(ref))return {status:"rejected"};
 const db=admin.firestore();
 return db.runTransaction(async tx=>{
  const orderRef=db.collection("professionalOrders").doc(ref),order=(await tx.get(orderRef)).data();
  if(!order||!validId(order.courseId)||order.uid!==data.metadata?.uid||order.courseId!==data.metadata?.courseId||order.amount!==Number(data.amount)||data.currency!=="GHS"||data.status!=="success"||order.email!==String(data.customer?.email||"").toLowerCase())return {status:"rejected"};
  if(order.status==="paid")return {status:"duplicate"};
  const paidAt=Date.parse(data.paid_at||data.paidAt||"");if(!Number.isFinite(paidAt))return {status:"rejected"};
  const e=enrolled(db,order.uid,order.courseId),old=(await tx.get(e)).data();
  const expiresAtMs=Math.max(paidAt,Number(old?.expiresAtMs)||0)+YEAR;
  tx.set(e,{uid:order.uid,courseId:order.courseId,status:"paid",expiresAtMs,reference:ref,updatedAt:admin.firestore.FieldValue.serverTimestamp()},{merge:true});
  tx.update(orderRef,{status:"paid",paidAtMs:paidAt,expiresAtMs});
  return {status:"synced"};
 });
}
module.exports={registerProfessionalRoutes,processProfessionalWebhook,releasePolicy,effectiveEnrollment};
