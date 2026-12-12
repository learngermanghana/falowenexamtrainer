"use strict";
const {createHash,randomUUID}=require("crypto");
const {toFile}=require("openai");
const hash=v=>createHash("sha256").update(v).digest("hex");
const rootRef=(db,uid,id)=>db.collection("professionalMarking").doc(hash(JSON.stringify([uid,id])));
const LIMIT_BYTES=350000,LEASE=90000;
const MIME={"audio/webm":"webm","audio/mp4":"m4a","audio/ogg":"ogg","audio/wav":"wav","audio/mpeg":"mp3"};
const fail=(message,status=400)=>{throw Object.assign(new Error(message),{status});};
function findTask(course,id){return course.chapters.flatMap(c=>c.tasks).concat((course.finalAssessment?.sections||[]).map(s=>s.task).filter(Boolean)).find(t=>t.id===id&&t.type==="speaking");}
function speechLimit(){const n=Number(process.env.PROFESSIONAL_SPEECH_MONTHLY_LIMIT||300);return Number.isSafeInteger(n)&&n>=0?Math.min(n,5000):300;}
async function validateSpeechReceipts(db,uid,courseId,unit,body){
 for(const section of unit.sections){
  if(section.task?.type!=="speaking")continue;
  const answer=body.answers?.[section.id],version=section.task.speaking.version||1,turns=answer?.turns;
  if(version>1&&answer?.version!==version)fail("This speaking exercise was revised. Record the new conversation.");
  if(!Array.isArray(turns)||turns.length!==section.task.speaking.turns.length)fail("Complete every speaking turn first.");
  const snapshots=await Promise.all(turns.map(t=>{if(!/^[a-f0-9]{64}$/.test(t?.receipt||""))fail("Invalid speaking receipt.");return rootRef(db,uid,courseId).collection("speechReceipts").doc(t.receipt).get();}));
  snapshots.forEach((s,i)=>{const r=s.data();if(!r||r.uid!==uid||r.taskId!==section.task.id||(version>1&&r.version!==version)||r.turn!==i||r.status!=="complete"||r.transcript!==turns[i].transcript)fail("Speaking answer could not be verified. Record the affected response again.");});
 }
}
function registerProfessionalSpeech(app,{db,wrap,courseFor,authorize}){
 app.post("/professional/speech-transcribe",wrap(async(req,res,user)=>{
  try{
   const {courseId,taskId,turn,mime,audio}=req.body||{},course=typeof courseId==="string"?courseFor(courseId):null;
   if(!course||!await authorize(user,courseId))fail("Verified course access required.",403);
   const task=findTask(course,taskId);
   if(!task||!Number.isInteger(turn)||turn<0||turn>=task.speaking.turns.length||!Object.hasOwn(MIME,mime)||typeof audio!=="string"||audio.length>Math.ceil(LIMIT_BYTES/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(audio))fail("Invalid speaking recording.");
   const version=task.speaking.version||1;
   if(version>1&&req.body.version!==version)fail("This speaking exercise was revised. Reload the chapter.");
   const bytes=Buffer.from(audio,"base64");
   if(bytes.length<100||bytes.length>LIMIT_BYTES)fail("Recording is empty or too large.");
   const root=rootRef(db,user.uid,courseId),id=hash(JSON.stringify(version>1?[taskId,version,turn,mime,hash(bytes)]:[taskId,turn,mime,hash(bytes)])),ref=root.collection("speechReceipts").doc(id),now=Date.now(),day=new Date(now).toISOString().slice(0,10),month=day.slice(0,7),budget=db.collection("professionalSpeechBudget").doc(month),deletion=db.collection("accountDeletionRequests").doc(user.uid),token=randomUUID();
   const reserved=await db.runTransaction(async tx=>{
    const [old,account,global,del]=await Promise.all([tx.get(ref),tx.get(root),tx.get(budget),tx.get(deletion)]);
    if(["pending","processing","completed"].includes(del.data()?.status))fail("Account access unavailable.",403);
    const prior=old.data();
    if(prior?.status==="complete")return {transcript:prior.transcript};
    if(prior?.status==="pending"&&prior.until>now)fail("Transcription is still processing. Retry this same recording shortly.",409);
    const daily=account.data()?.speechDay===day?Number(account.data()?.speechCount||0):0,total=Number(global.data()?.count||0);
    if(total>=speechLimit())fail("Shared speaking allowance reached. Resets on the first day of next month at 00:00 UTC. Your confirmed turns are saved.",429);
    if(daily>=20)fail("Course speaking allowance reached. Try again at 00:00 UTC. Confirmed turns are saved.",429);
    tx.set(root,{uid:user.uid,courseId,speechDay:day,speechCount:daily+1},{merge:true});
    tx.set(budget,{count:total+1},{merge:true});
    tx.set(ref,{uid:user.uid,taskId,version,turn,status:"pending",until:now+LEASE,token});
    return {};
   });
   if(reserved.transcript)return res.json({receipt:id,transcript:reserved.transcript,reused:true});
   try{
    const file=await toFile(bytes,"student."+MIME[mime],{type:mime});
    const model=process.env.LIVE_SPEAK_TRANSCRIBE_MODEL||"gpt-4o-transcribe";
    const result=await require("./openaiClient").getOpenAIClient().audio.transcriptions.create({file,model,language:"de",prompt:"Transcribe the learner's spoken German verbatim. Do not correct grammar or invent missing words.",response_format:"json"},{maxRetries:0,timeout:45000});
    const transcript=String(result?.text||"").trim().slice(0,1200);
    if(!transcript)throw Error("Empty transcription");
    await db.runTransaction(async tx=>{
     const [pending,account,del]=await Promise.all([tx.get(ref),tx.get(root),tx.get(deletion)]);
     if(pending.data()?.token!==token||!account.exists||["pending","processing","completed"].includes(del.data()?.status))fail("Recording could not be saved.",409);
     tx.set(ref,{uid:user.uid,taskId,version,turn,status:"complete",transcript,createdAt:Date.now()});
    });
    return res.json({receipt:id,transcript});
   }catch(e){
    await db.runTransaction(async tx=>{
     const [pending,account,usage]=await Promise.all([tx.get(ref),tx.get(root),tx.get(budget)]);
     if(pending.data()?.token!==token||pending.data()?.status!=="pending")return;
     tx.set(ref,{status:"failed",until:0},{merge:true});
     if(account.data()?.speechDay===day)tx.set(root,{speechCount:Math.max(0,(account.data().speechCount||0)-1)},{merge:true});
     if(usage.exists)tx.set(budget,{count:Math.max(0,(usage.data().count||0)-1)},{merge:true});
    }).catch(()=>{});
    return res.status(503).json({error:"Technical transcription error. Retry the same recording; no graded attempt was counted."});
   }
  }catch(e){if(e.status)return res.status(e.status).json({error:e.message});throw e;}
 }));
}
async function speechCapacity(db){
 const month=new Date().toISOString().slice(0,7);
 const snapshot=await db.collection("professionalSpeechBudget").doc(month).get();
 return {month,limit:speechLimit(),used:Number(snapshot.data()?.count||0)};
}
module.exports={speechCapacity,registerProfessionalSpeech,validateSpeechReceipts,findTask};
