"use strict";

// Versioned blobs keep arbitrary learner answers out of Firestore field paths.
function registerDrafts(app,{db,route,allowed,courseRef,getUnit,enrolled,canReadCourse,fail}) {
 const path="/professional/draft/:courseId/:unitId";
 const resolve=async(req,user)=>{
  const {courseId,unitId}=req.params;
  const course=await allowed(user,courseId);
  if(!getUnit(course,unitId))fail("Unknown assignment.",404);
  const root=courseRef(db,user.uid,courseId);
  return {courseId,root,ref:root.collection("drafts").doc(unitId)};
 };
 app.get(path,route(async(req,res,user)=>{
  const {ref}=await resolve(req,user);
  const data=(await ref.get()).data();
  res.set?.("Cache-Control","no-store");
  return res.json({revision:data?.revision||0,draft:data?JSON.parse(data.payload):null});
 }));
 app.post(path,route(async(req,res,user)=>{
  const {root,ref,courseId}=await resolve(req,user);
  const {revision,draft}=req.body||{};
  if(!Number.isSafeInteger(revision)||revision<0||!draft||typeof draft!=="object"||Array.isArray(draft))
   fail("Invalid draft.",400);
  for(const [k,v] of Object.entries(draft)){
   if(!["answers","grammarAnswers","reviewed","grammarReviewed"].includes(k)||!v||typeof v!=="object"||Array.isArray(v))fail("Invalid answers.",400);
  }
  const payload=JSON.stringify(draft);
  if(Buffer.byteLength(payload)>128000)fail("Draft exceeds the account save limit.",413);
  const next=await db.runTransaction(async tx=>{
   const [old,grant,deletion]=await Promise.all([tx.get(ref),tx.get(enrolled(db,user.uid,courseId)),tx.get(db.collection("accountDeletionRequests").doc(user.uid))]);
   if(!canReadCourse(grant.data(),user.uid,courseId)||["pending","processing","completed"].includes(deletion.data()?.status))fail("Course access unavailable.",403);
   if((old.data()?.revision||0)!==revision)fail("This draft changed on another device.",409);
   tx.set(root,{uid:user.uid,courseId},{merge:true});
   tx.set(ref,{revision:revision+1,payload,updatedAt:Date.now()});
   return revision+1;
  });
  return res.json({revision:next});
 }));
}
module.exports={registerDrafts};
