"use strict";
const {randomUUID}=require("crypto");
const {sendProfessionalWelcome}=require("./professionalWelcome");
const PRODUCT="professional_course";
const IDS=["healthcare-de","hospitality-de","it-de","engineering-de","business-de","logistics-de","ausbildung-de"];
const LIVE="healthcare-de";
const YEAR=365*86400000;
const STANDARD_PRICE_GHS=499;
const {courses}=require("./professionalContent.json");
const courseFor=id=>courses.find(c=>c.id===id);
const checkoutRef=(db,uid,id)=>db.collection("professionalCheckoutLocks").doc(uid).collection("courses").doc(id);
const orderRef=(db,ref)=>db.collection("professionalOrders").doc(ref);
const isReference=ref=>typeof ref==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(ref);
const ownerPreview=user=>user?.email_verified===true&&String(user.email||"").trim().toLowerCase()==="moxflex@gmail.com";
const enrolled=(db,uid,id)=>db.collection("professionalEnrollments").doc(uid).collection("courses").doc(id);
const validId=id=>IDS.includes(id);
// Written teaching material and assessable tasks determine readiness; lecture videos are optional.
// Explicit server-side false settings still permit pausing sales or withdrawing publication.
function releasePolicy(id,config={},course=courseFor(id)){
 const prepared=course?.chapters?.length||0;
 const complete=Boolean(course&&course.syllabus?.length>=2&&prepared===course.syllabus.length&&course.chapters.every((ch,index)=>ch.title===course.syllabus[index]&&ch.lecture?.notes?.length>0&&ch.grammar?.length>0&&ch.vocabulary?.length>0&&ch.tasks?.length===5&&ch.tasks.every(t=>t.grammar?.items?.length===3&&(t.type==="speaking"?Boolean(t.situation?.trim())&&t.speaking?.turns?.length===5&&t.speaking.turns.every(s=>s.prompt&&s.hint&&s.criterion):t.type==="form"?t.fields?.length>0:t.type==="text"?Boolean(t.model&&t.checklist?.length):t.type==="choice"?Number.isInteger(t.correct)&&t.correct>=0&&t.correct<t.options?.length:false))&&(index<2?Boolean(ch.tasks[0]?.type==="speaking"||ch.tasks[0]?.audioUrl):Boolean(ch.tasks[0]?.type==="speaking"||ch.tasks[0]?.audioUrl||(!ch.tasks[0]?.audio&&ch.tasks[0]?.situation&&ch.tasks[0]?.format))))&&course.finalAssessment?.sections?.length===5);
 // Healthcare retains its complete-course readiness checks. Other industries
 // sell access to the authored chapters as an explicitly developing course.
 const stagedReady=Boolean(course&&prepared>0&&course.chapters.every((ch,index)=>ch.title===course.syllabus[index]&&ch.lecture?.notes?.length>0&&ch.grammar?.length>0&&ch.vocabulary?.length>0&&ch.tasks?.length===5&&ch.tasks.every(t=>t.grammar?.items?.length===3&&(t.type==="speaking"?t.speaking?.turns?.length===5&&t.speaking.turns.every(s=>s.prompt&&s.hint&&s.criterion):t.type==="form"?t.fields?.length>0:t.type==="text"?Boolean(t.model&&t.checklist?.length):t.type==="choice"?Number.isInteger(t.correct)&&t.correct>=0&&t.correct<t.options?.length:false))));
 const published=validId(id)&&(id===LIVE?complete:stagedReady)&&config.contentReviewed!==false&&config.publicationEnabled!==false;
 const purchaseAvailable=published&&config.purchaseEnabled!==false;
 return {publishedChapters:published?prepared:0,preparedChapters:prepared,priceGhs:STANDARD_PRICE_GHS,purchaseAvailable};
}
async function policy(db,id){return releasePolicy(id,id===LIVE?(await db.collection("professionalCourseSettings").doc(id).get()).data()||{}:{}); }
function canReadCourse(data,uid,id,now=Date.now()){return data?.uid===uid&&data.courseId===id&&effectiveEnrollment(data,now)?.status==="paid";}
function effectiveEnrollment(data,now=Date.now()){if(!data)return null;const verified=validId(data.courseId)&&data.status==="paid"&&Number.isFinite(data.expiresAtMs)&&isReference(data.reference);const paid=verified&&data.expiresAtMs>now;return {status:paid?"paid":verified?"expired":"payment_required",expiresAtMs:verified?data.expiresAtMs:null};}
function owns(match,user){return match?.snap?.exists&&match.snap.data()?.uid===user.uid&&match.snap.data()?.role==="student"&&!["archived","deleted","inactive","withdrawn"].includes(String(match.snap.data()?.status||"").toLowerCase());}
function registerProfessionalRoutes(app,{admin,getAuthedUser,findStudentByCodeOrEmail}){
 const db=admin.firestore();
 const wrap=handler=>async(req,res)=>{res.set("Cache-Control","private, no-store");try{const user=await getAuthedUser(req);if(!user||!user.email)return res.status(401).json({error:"Sign in first."});return await handler(req,res,user);}catch(e){console.error("Professional route failed",e?.code||e?.name);return res.status(500).json({error:"Professional registration or access could not be verified."});}};
 const profile=async(user)=>findStudentByCodeOrEmail({uid:user.uid,email:user.email});
 app.post("/professional/register",wrap(async(req,res,user)=>{
  const name=String(req.body?.name||"").trim();
  const id=req.body?.courseId;
  if(!validId(id)||name.length<3||name.length>150)return res.status(400).json({error:"Choose a professional course and enter your full name."});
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
  batch.create(enrolled(db,user.uid,id),{uid:user.uid,courseId:id,status:"payment_required",createdAt:stamp});
  await batch.commit();
  await admin.auth().setCustomUserClaims(user.uid,{...claims,examOnly:true}).catch(()=>{});
  return res.status(201).json({ok:true});
 }));
 app.get("/professional/owner-preview",wrap(async(req,res,user)=>{
  if(!ownerPreview(user))return res.status(403).json({error:"Owner testing access only."});
  const capacity=await require("./professionalSpeech").speechCapacity(db).catch(()=>null);
  return res.json({courses,capacity});
 }));
 app.get("/professional/content/:courseId",wrap(async(req,res,user)=>{
  const id=req.params.courseId;
  if(!validId(id)||!owns(await profile(user),user))return res.status(403).json({error:"Course access unavailable."});
  const grant=(await enrolled(db,user.uid,id).get()).data(),p=await policy(db,id);
  if(!p.publishedChapters||!canReadCourse(grant,user.uid,id))return res.status(403).json({error:"Verified active payment required."});
  const course=courseFor(id);
  return res.json({course:{...course,chapters:course.chapters.slice(0,p.publishedChapters)},expiresAtMs:grant.expiresAtMs});
 }));
 app.get("/professional/status",wrap(async(req,res,user)=>{
  if(!owns(await profile(user),user))return res.status(403).json({error:"Finish Falowen registration first."});
  const pairs=await Promise.all(IDS.map(async id=>[id,await policy(db,id),effectiveEnrollment((await enrolled(db,user.uid,id).get()).data())]));
  return res.json({courses:Object.fromEntries(pairs.map(([id,p])=>[id,p])),enrollments:Object.fromEntries(pairs.filter(x=>x[2]).map(([id,,e])=>[id,e]))});
 }));
 require("./professionalAdmin").registerProfessionalAdminRoutes(app,{admin,wrap,courseFor,IDS,effectiveEnrollment,sendProfessionalWelcome});
 const authorizeProfessional=async(user,id)=>validId(id)&&owns(await profile(user),user)&&(await policy(db,id)).publishedChapters>0&&canReadCourse((await enrolled(db,user.uid,id).get()).data(),user.uid,id);
 require("./professionalMarking").registerProfessionalMarking(app,{db,wrap,courseFor,enrolled,canReadCourse,chat:(...args)=>require("./openaiClient").createChatCompletion(...args),authorize:authorizeProfessional,authorizePreview:ownerPreview});
 require("./professionalSpeech").registerProfessionalSpeech(app,{db,wrap,courseFor,authorize:async(user,id)=>ownerPreview(user)||await authorizeProfessional(user,id)});
 app.post("/professional/enroll",wrap(async(req,res,user)=>{
  const id=req.body?.courseId;
  if(!validId(id))return res.status(400).json({error:"Unknown course."});
  if(!owns(await profile(user),user))return res.status(403).json({error:"Finish Falowen registration first."});
  await db.runTransaction(async tx=>{const ref=enrolled(db,user.uid,id);if(!(await tx.get(ref)).exists)tx.create(ref,{uid:user.uid,courseId:id,status:"payment_required",createdAt:admin.firestore.FieldValue.serverTimestamp()});});
  return res.json({ok:true});
 }));
 app.post("/professional/checkout",wrap(async(req,res,user)=>{
  const id=req.body?.courseId;
  if(!validId(id)||!owns(await profile(user),user))return res.status(403).json({error:"Professional access unavailable."});
  const p=await policy(db,id);
  if(!p.purchaseAvailable)return res.status(409).json({error:"Paid access is not available yet."});
  if(!process.env.PAYSTACK_SECRET)return res.status(503).json({error:"Payments unavailable."});
  const lock=checkoutRef(db,user.uid,id),reference=randomUUID(),email=user.email.toLowerCase(),amount=p.priceGhs*100;
  const result=await db.runTransaction(async tx=>{
   const grant=(await tx.get(enrolled(db,user.uid,id))).data(),prior=(await tx.get(lock)).data();
   if(canReadCourse(grant,user.uid,id))return {paid:true};
   if(prior?.reference){
    const old=(await tx.get(orderRef(db,prior.reference))).data();
    if(old&&old.status!=="paid"&&old.status!=="closed")return {order:old,existing:true};
   }
   const order={reference,uid:user.uid,courseId:id,email,amount,currency:"GHS",status:"initializing",createdAt:admin.firestore.FieldValue.serverTimestamp()};
   tx.create(orderRef(db,reference),order);tx.set(lock,{reference});
   if(!grant)tx.create(enrolled(db,user.uid,id),{uid:user.uid,courseId:id,status:"payment_required",createdAt:admin.firestore.FieldValue.serverTimestamp()});
   return {order};
  });
  if(result.paid)return res.status(409).json({error:"You already have access."});
  const order=result.order;
  if(result.existing){
   if(order.status==="duplicate_charge_review")return res.status(409).json({error:"A second payment requires reconciliation. Contact Falowen support before paying again."});
   if(order.uid!==user.uid||order.courseId!==id)return res.status(409).json({error:"Checkout record needs reconciliation."});
   if(order.authorizationUrl){const url=new URL(order.authorizationUrl);if(url.origin==="https://checkout.paystack.com")return res.json({authorizationUrl:url.href,reference:order.reference});}
   return res.status(409).json({error:"A checkout is already being prepared. Use Check payment status or contact support if it cannot be recovered."});
  }
  const response=await fetch("https://api.paystack.co/transaction/initialize",{method:"POST",headers:{Authorization:"Bearer "+process.env.PAYSTACK_SECRET,"Content-Type":"application/json"},body:JSON.stringify({email,currency:"GHS",amount,reference,callback_url:"https://www.falowen.app/campus/professional/checkout?paymentReturn=1&courseId="+encodeURIComponent(id),metadata:{productType:PRODUCT,uid:user.uid,courseId:id}})});
  const payload=await response.json().catch(()=>({}));
  if(!response.ok||!payload.status||payload.data?.reference!==reference||!payload.data?.authorization_url)return res.status(502).json({error:"Could not confirm checkout creation. Check payment status before retrying."});
  const url=new URL(payload.data.authorization_url);
  if(url.origin!=="https://checkout.paystack.com")return res.status(502).json({error:"Invalid checkout URL."});
  await db.runTransaction(async tx=>{const ref=orderRef(db,reference),latest=(await tx.get(ref)).data();if(latest?.status==="initializing")tx.update(ref,{status:"pending",authorizationUrl:url.href});});
  return res.json({authorizationUrl:url.href,reference});
 }));
 app.post("/professional/verify",wrap(async(req,res,user)=>{
  const id=req.body?.courseId;
  if(!validId(id)||!owns(await profile(user),user))return res.status(403).json({error:"Professional access unavailable."});
  const lock=(await checkoutRef(db,user.uid,id).get()).data();
  const reference=req.body?.reference||lock?.reference;
  if(!isReference(reference))return res.json({status:"not_started"});
  const order=(await orderRef(db,reference).get()).data();
  if(!order||order.uid!==user.uid||order.courseId!==id)return res.status(403).json({error:"Payment reference does not belong to this enrollment."});
  if(order.status==="duplicate_charge_review")return res.json({status:"review_required"});
  if(order.status==="paid"){const grant=(await enrolled(db,user.uid,id).get()).data();const active=canReadCourse(grant,user.uid,id);if(active&&order.welcomeStatus==="pending")await sendProfessionalWelcome({admin,reference,courseFor}).catch(()=>{});return res.json({status:active?"paid":"expired"});}
  if(!process.env.PAYSTACK_SECRET)return res.status(503).json({error:"Payment verification temporarily unavailable."});
  const response=await fetch("https://api.paystack.co/transaction/verify/"+encodeURIComponent(reference),{headers:{Authorization:"Bearer "+process.env.PAYSTACK_SECRET}});
  const payload=await response.json().catch(()=>({}));
  if(!response.ok||!payload.status||payload.data?.reference!==reference)return res.json({status:"pending"});
  if(payload.data.status!=="success")return res.json({status:"pending"});
  const result=await processProfessionalWebhook({admin,data:payload.data});
  if(result.status==="synced"||result.status==="duplicate")await sendProfessionalWelcome({admin,reference,courseFor}).catch(()=>{});
  return res.json({status:["synced","duplicate"].includes(result.status)?"paid":result.status==="duplicate_charge_review"?"review_required":"pending"});
 }));

}
async function processProfessionalWebhook({admin,data}){
 const ref=String(data.reference||"");if(!isReference(ref))return {status:"rejected"};
 const db=admin.firestore();
 return db.runTransaction(async tx=>{
  const orderRef=db.collection("professionalOrders").doc(ref),order=(await tx.get(orderRef)).data();
  if(!order||!validId(order.courseId)||order.amount!==STANDARD_PRICE_GHS*100||!["initializing","pending","paid","duplicate_charge_review"].includes(order.status)||data.metadata?.productType!==PRODUCT||order.uid!==data.metadata?.uid||order.courseId!==data.metadata?.courseId||order.amount!==Number(data.amount)||order.currency!=="GHS"||data.currency!=="GHS"||data.status!=="success"||order.email!==String(data.customer?.email||"").toLowerCase())return {status:"rejected"};
  if(order.status==="paid")return {status:"duplicate"};
  if(order.status==="duplicate_charge_review")return {status:"duplicate_charge_review"};
  const paidAt=Date.parse(data.paid_at||data.paidAt||"");if(!Number.isFinite(paidAt))return {status:"rejected"};
  const e=enrolled(db,order.uid,order.courseId),old=(await tx.get(e)).data();
  const deletion=(await tx.get(db.collection("accountDeletionRequests").doc(order.uid))).data();
  if(["pending","processing","completed"].includes(deletion?.status))return {status:"rejected"};
  // Do not silently turn a second charge during an active term into a renewal.
  // Record it for reconciliation, without changing the original grant.
  if(canReadCourse(old,order.uid,order.courseId,paidAt)&&old.reference!==ref){tx.update(orderRef,{status:"duplicate_charge_review",paidAtMs:paidAt});return {status:"duplicate_charge_review"};}
  const expiresAtMs=paidAt+YEAR;
  tx.set(e,{uid:order.uid,courseId:order.courseId,status:"paid",expiresAtMs,reference:ref,updatedAt:admin.firestore.FieldValue.serverTimestamp()},{merge:true});
  tx.update(orderRef,{status:"paid",paidAtMs:paidAt,expiresAtMs,welcomeStatus:"pending"});
  return {status:"synced"};
 });
}
module.exports={registerProfessionalRoutes,processProfessionalWebhook,releasePolicy,effectiveEnrollment,canReadCourse,ownerPreview};
