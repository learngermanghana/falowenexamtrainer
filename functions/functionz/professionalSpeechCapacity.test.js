jest.mock("openai",()=>({toFile:async()=>({})}));
jest.mock("./openaiClient",()=>({getOpenAIClient:()=>({audio:{transcriptions:{create:async()=>{throw Error("provider offline");}}}})}));
const {registerProfessionalSpeech,speechCapacity}=require("./professionalSpeech");
const course=require("./professionalContent.json").courses[0];
test("a technical transcription failure releases both reservations and exhausted limits have reset messages",async()=>{
 const previous=process.env.PROFESSIONAL_SPEECH_MONTHLY_LIMIT;
 process.env.PROFESSIONAL_SPEECH_MONTHLY_LIMIT="300";
 try{
  let post;
  const store=new Map();
  const collection=name=>({doc:key=>{
   const path=name+"/"+key;
   return {path,collection:n=>collection(path+"/"+n),get:async()=>({exists:store.has(path),data:()=>store.get(path)})};
  }});
  const db={collection,runTransaction:fn=>fn({get:r=>r.get(),set:(r,d)=>store.set(r.path,{...store.get(r.path),...d})})};
  registerProfessionalSpeech({post:(_,fn)=>{post=fn;}},{db,wrap:x=>x,courseFor:()=>course,authorize:()=>true});
  const body={courseId:course.id,taskId:course.chapters[0].tasks[0].id,turn:0,mime:"audio/webm",audio:Buffer.alloc(200).toString("base64")};
  const send=async()=>post({body},{status(code){this.code=code;return this;},json(data){return {code:this.code,...data};}},{uid:"test"});
  expect(await send()).toMatchObject({code:503});
  const root=[...store.values()].find(r=>r.speechDay);
  expect(root.speechCount).toBe(0);
  expect(await speechCapacity(db)).toMatchObject({used:0,limit:300});
  root.speechCount=20;
  expect((await send()).error).toMatch(/00:00 UTC/);
  process.env.PROFESSIONAL_SPEECH_MONTHLY_LIMIT="0";
  expect((await send()).error).toMatch(/next month/);
 }finally{
  if(previous===undefined)delete process.env.PROFESSIONAL_SPEECH_MONTHLY_LIMIT;
  else process.env.PROFESSIONAL_SPEECH_MONTHLY_LIMIT=previous;
 }
});
