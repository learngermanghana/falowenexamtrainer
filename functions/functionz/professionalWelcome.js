"use strict";
const refPattern=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
function buildProfessionalWelcome({course,expiresAtMs}){
 const url="https://www.falowen.app/campus/professional/"+course.id.replace(/-de$/,"")+"/home";
 const expires=new Date(expiresAtMs).toISOString().slice(0,10);
 return {subject:"Welcome to Falowen Professional German — "+course.title,text:["Hello,","Your payment is verified. Welcome to "+course.title+".","Open your course: "+url,"Your access expires on "+expires+". No automatic renewal.","Start with Course Book, read the lecture notes, watch available videos and complete the grammar and workplace tasks. New released chapters are included while your access is active.","Language training only, not a professional qualification.","Need help? Reply to this email.","Falowen"].join("\n\n")};
}
async function sendProfessionalWelcome({admin,reference,courseFor,fetchImpl=fetch,env=process.env}){
 if(!refPattern.test(String(reference||"")))return "not_eligible";
 const db=admin.firestore(),ref=db.collection("professionalOrders").doc(reference),order=(await ref.get()).data();
 if(!order||order.status!=="paid"||!order.welcomeStatus||order.welcomeStatus==="sent")return order?.welcomeStatus||"not_eligible";
 const course=courseFor(order.courseId);
 if(!course)return "not_eligible";
 const grant=(await db.collection("professionalEnrollments").doc(order.uid).collection("courses").doc(order.courseId).get()).data();
 const deletion=(await db.collection("accountDeletionRequests").doc(order.uid).get()).data();
 if(!grant||grant.uid!==order.uid||grant.courseId!==order.courseId||grant.status!=="paid"||grant.reference!==reference||!Number.isFinite(grant.expiresAtMs)||grant.expiresAtMs<=Date.now()||["pending","processing","completed"].includes(deletion?.status))return "not_eligible";
 const url=String(env.LEVEL_ENROLLMENT_SYNC_URL||"").trim(),secret=String(env.LEVEL_ENROLLMENT_SYNC_SECRET||"");
 let status="not_configured";
 if(/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)&&secret){
  try{
   const user=await admin.auth().getUser(order.uid);
   if(user.disabled||String(user.email||"").toLowerCase()!==order.email)return "not_eligible";
   const response=await fetchImpl(url,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({secret,action:"professionalWelcome",id:"professional_"+reference,to:order.email,...buildProfessionalWelcome({course,expiresAtMs:grant.expiresAtMs}),enrolment:{reference,uid:order.uid,courseId:order.courseId,status:"paid",currency:order.currency,amountMinor:order.amount,paidAtMs:order.paidAtMs,expiresAtMs:grant.expiresAtMs}}),signal:AbortSignal.timeout(8000)});
   const result=await response.json();
   status=response.ok&&result.ok===true&&result.sent===true?"sent":"failed";
  }catch{status="failed";}
 }
 await db.runTransaction(async tx=>{const latest=(await tx.get(ref)).data();if(latest?.status==="paid"&&latest.welcomeStatus!=="sent")tx.update(ref,{welcomeStatus:status,welcomeAttemptAt:admin.firestore.FieldValue.serverTimestamp()});});
 return status;
}
module.exports={buildProfessionalWelcome,sendProfessionalWelcome};
