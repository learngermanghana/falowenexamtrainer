"use strict";
const {createHash}=require("crypto");
const adminAllowed=user=>user?.admin===true||user?.role==="admin";
function registerProfessionalAdminRoutes(app,{admin,wrap,courseFor,IDS,effectiveEnrollment,sendProfessionalWelcome}){
 const db=admin.firestore();
 app.get("/professional/admin/enrolments",wrap(async(req,res,user)=>{
  if(!adminAllowed(user))return res.status(403).json({error:"Administrator access required."});
  let q=db.collectionGroup("courses").where("courseId","in",IDS).orderBy("uid").orderBy(admin.firestore.FieldPath.documentId()).limit(25);
  if(req.query?.cursor){
   let c;try{c=JSON.parse(Buffer.from(String(req.query.cursor),"base64url").toString());}catch{return res.status(400).json({error:"Invalid cursor."});}
   if(typeof c?.uid!=="string"||typeof c?.path!=="string"||c.path.split("/").length%2!==0||c.path.length>1000)return res.status(400).json({error:"Invalid cursor."});
   q=q.startAfter(c.uid,db.doc(c.path));
  }
  const page=await q.get();
  const rows=await Promise.all(page.docs.filter(d=>/^professionalEnrollments\/[^/]+\/courses\/[^/]+$/.test(d.ref.path)).map(async d=>{
   const grant=d.data(),uid=d.ref.parent.parent.id,id=d.id;
   if(grant.uid!==uid||grant.courseId!==id||!IDS.includes(id))return null;
   const [student,identity,marking,lock,deletion]=await Promise.all([db.collection("students").doc(uid).get(),admin.auth().getUser(uid).catch(()=>null),db.collection("professionalMarking").doc(createHash("sha256").update(JSON.stringify([uid,id])).digest("hex")).get(),db.collection("professionalCheckoutLocks").doc(uid).collection("courses").doc(id).get(),db.collection("accountDeletionRequests").doc(uid).get()]);
   if(!identity||["pending","processing","completed"].includes(deletion.data()?.status))return null;
   const reference=lock.data()?.reference||grant.reference;
   const order=reference?(await db.collection("professionalOrders").doc(reference).get()).data():null;
   const verifiedOrder=order?.uid===uid&&order?.courseId===id?order:null;
   const progress=marking.data()?.results||{},course=courseFor(id),effective=effectiveEnrollment(grant);
   return {uid,courseId:id,title:course.title,name:student.data()?.name||identity.displayName||"",email:identity.email||"",status:effective.status,expiresAtMs:effective.expiresAtMs,paymentStatus:verifiedOrder?.status||effective.status,reference:verifiedOrder?.reference||"",paidGhs:verifiedOrder?.status==="paid"?verifiedOrder.amount/100:null,welcomeStatus:verifiedOrder?.welcomeStatus||"not_recorded",passedChapters:course.chapters.filter(c=>progress[c.id]?.passed===true).length,totalChapters:course.chapters.length,finalPassed:course.finalAssessment?progress[course.finalAssessment.id]?.passed===true:null};
  }));
  const last=page.docs.at(-1);
  return res.json({rows:rows.filter(Boolean),nextCursor:page.size===25?Buffer.from(JSON.stringify({uid:last.data().uid,path:last.ref.path})).toString("base64url"):null});
 }));
 app.post("/professional/admin/welcome",wrap(async(req,res,user)=>{
  if(!adminAllowed(user))return res.status(403).json({error:"Administrator access required."});
  return res.json({status:await sendProfessionalWelcome({admin,reference:req.body?.reference,courseFor})});
 }));
}
module.exports={registerProfessionalAdminRoutes,adminAllowed};
