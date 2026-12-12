const {getUnit,prepare,mark}=require("./professionalMarking");
const {createHash}=require("crypto");
const course=require("./professionalContent.json").courses[0];
function answer(unit){const answers={},grammarAnswers={};for(const s of unit.sections){if(s.task){const t=s.task;answers[s.id]=t.type==="speaking"?{turns:t.speaking.turns.map((turn,i)=>({receipt:String(i+1).repeat(64),transcript:turn.hint}))}:t.type==="form"?Object.fromEntries([...t.fields.map(f=>[f.id,f.accepted[0]]),...(t.extra?[["extra",t.extra.model]]:[])]):t.type==="choice"?t.correct:t.model;}if(s.grammar){const g=Object.fromEntries(s.grammar.items.map((q,i)=>[i,q.accepted[0]]));if(unit.final)answers[s.id]=g;else grammarAnswers[s.id]=g;}}return {answers,grammarAnswers};}
test("every chapter uses a single request for all writing and correct models sum to 100",async()=>{for(const c of course.chapters){const unit=getUnit(course,c.id),prepared=prepare(unit,answer(unit));const chat=jest.fn(async()=>JSON.stringify({items:prepared.written.map(w=>({id:w.id,content:5,language:3,register:2,feedback:"Good",example:w.model}))}));const result=await mark(prepared,chat);expect(chat).toHaveBeenCalledTimes(1);expect(result.score).toBe(100);expect(result.passed).toBe(true);expect(result.parts).toHaveLength(5);}});
test("final uses the same one-call workflow",async()=>{const unit=getUnit(course,course.finalAssessment.id),p=prepare(unit,answer(unit));const chat=jest.fn(async()=>JSON.stringify({items:p.written.map(w=>({id:w.id,content:5,language:3,register:2,feedback:"Good",example:w.model}))}));expect((await mark(p,chat)).score).toBe(100);expect(chat).toHaveBeenCalledTimes(1);});
test("reject missing answers and malformed AI marks",async()=>{const unit=getUnit(course,course.chapters[0].id);expect(()=>prepare(unit,{})).toThrow();const p=prepare(unit,answer(unit));await expect(mark(p,async()=>JSON.stringify({items:[]}))).rejects.toThrow();});

function routeFixture({passing=true,providerError=false,owner=false,chapterIndex=0}={}){
 const {registerProfessionalMarking}=require("./professionalMarking");
 const records=new Map(),routes=new Map();let time=1000000;
 const doc=path=>({path,collection:name=>collection(path+"/"+name),get:async()=>snapshot(path)});
 const snapshot=path=>({exists:records.has(path),data:()=>records.get(path)});
 const collection=path=>({doc:id=>doc(path+"/"+id)});
 function merge(old,value){const out={...old};for(const [key,v] of Object.entries(value)){out[key]=v&&typeof v==="object"&&!Array.isArray(v)&&out[key]&&typeof out[key]==="object"&&!Array.isArray(out[key])?merge(out[key],v):v;}return out;}
 const db={collection,runTransaction:async fn=>{const writes=[];const result=await fn({get:async ref=>snapshot(ref.path),set:(ref,value)=>writes.push(()=>records.set(ref.path,merge(records.get(ref.path)||{},value))),create:(ref,value)=>writes.push(()=>{if(records.has(ref.path))throw Error("duplicate");records.set(ref.path,value);})});writes.forEach(write=>write());return result;}};
 const app={get:(path,handler)=>routes.set(path,handler),post:(path,handler)=>routes.set(path,handler)};
 const unit=getUnit(course,course.chapters[chapterIndex].id),body={courseId:course.id,unitId:unit.id,...answer(unit)};
 if(!passing){for(const s of unit.sections){if(s.task.type==="form")for(const f of s.task.fields)body.answers[s.id][f.id]="wrong";if(s.task.type==="choice")body.answers[s.id]=(s.task.correct+1)%s.task.options.length;for(const i of Object.keys(body.grammarAnswers[s.id]||{}))body.grammarAnswers[s.id][i]="wrong";if(s.task.type==="text")body.answers[s.id]="Unvollständig";}}
 const root="professionalMarking/"+createHash("sha256").update(JSON.stringify(["u",course.id])).digest("hex");
 for(const s of unit.sections){if(s.task?.type==="speaking")body.answers[s.id].turns.forEach((t,i)=>records.set(root+"/speechReceipts/"+t.receipt,{uid:"u",taskId:s.task.id,turn:i,status:"complete",transcript:t.transcript}));}
 const chat=jest.fn(async(_,options)=>{if(providerError)throw Error("provider unavailable");return JSON.stringify({items:prepare(unit,body).written.map(v=>({id:v.id,content:passing?5:0,language:passing?3:0,register:passing?2:0,feedback:"Feedback",example:v.model}))});});
 registerProfessionalMarking(app,{db,wrap:h=>(req,res)=>h(req,res,{uid:"u"}),authorize:async()=>true,authorizePreview:()=>owner,courseFor:()=>course,enrolled:()=>doc("grant"),canReadCourse:()=>true,chat});
 const clock=jest.spyOn(Date,"now").mockImplementation(()=>time);
 async function submit(value=body,path="/professional/mark-chapter"){const res={statusCode:200,status(n){this.statusCode=n;return this;},json(value){this.value=value;return this;}};await routes.get(path)({body:value},res);return res;}
 return {body,chat,submit,records,advance:()=>{time+=31000;},restore:()=>clock.mockRestore(),enableProvider:()=>{providerError=false;}};
}
test("passed submissions cannot consume another AI call even with modified answers",async()=>{const f=routeFixture();try{const first=await f.submit();expect(first.value.result.score).toBe(100);f.body.answers[course.chapters[0].tasks[1].id]="different";f.advance();const second=await f.submit();expect(second.value.reused).toBe(true);expect(second.value.result.number).toBe(1);expect(f.chat).toHaveBeenCalledTimes(1);}finally{f.restore();}});
test("failed submissions reuse unchanged results and permit a corrected attempt",async()=>{const f=routeFixture({passing:false});try{const first=await f.submit();expect(first.value.result.passed).toBe(false);expect((await f.submit()).value.reused).toBe(true);f.advance();f.body.answers[course.chapters[0].tasks[1].id]="changed";const second=await f.submit();expect(second.value.result.number).toBe(2);expect(f.chat).toHaveBeenCalledTimes(2);}finally{f.restore();}});
test("technical error does not consume a graded attempt",async()=>{const f=routeFixture({providerError:true});try{expect((await f.submit()).statusCode).toBe(503);f.advance();f.enableProvider();expect((await f.submit()).value.result.number).toBe(1);}finally{f.restore();}});

test("speaking transcripts are scored in the same single request and never objective marked",async()=>{const unit=getUnit(course,course.chapters[0].id),p=prepare(unit,answer(unit));const speech=p.written.find(w=>w.kind==="speaking");expect(speech.dialogue).toHaveLength(5);expect(speech.max).toBe(20);const chat=jest.fn(async()=>JSON.stringify({items:p.written.map(w=>({id:w.id,content:5,language:3,register:2,feedback:"Good",example:w.model}))}));const result=await mark(p,chat);expect(chat).toHaveBeenCalledTimes(1);expect(result.parts[0].writing[0].kind).toBe("speaking");expect(result.score).toBe(100);});
test("edited or forged speaking receipt is rejected before grading",async()=>{const f=routeFixture();try{f.body.answers[course.chapters[0].tasks[0].id].turns[0].transcript="changed";expect((await f.submit()).statusCode).toBe(400);expect(f.chat).not.toHaveBeenCalled();}finally{f.restore();}});

 test("all seven final assessments have five distinct 20-point sections and a single combined marking call",async()=>{const courses=require("./professionalContent.json").courses;const ids=new Set(courses.flatMap(c=>c.chapters.flatMap(ch=>ch.tasks.map(t=>t.id))));const finalIds=new Set();for(const c of courses){const f=c.finalAssessment;expect(f).toBeDefined();expect(finalIds.has(f.id)).toBe(false);finalIds.add(f.id);expect(f.sections).toHaveLength(5);expect(new Set(f.sections.map(s=>s.id)).size).toBe(5);expect(f.sections[0].task.type).toBe("speaking");expect(f.sections[0].task.speaking.turns).toHaveLength(5);expect(f.sections[1].task.fields).toHaveLength(7);expect(f.sections[2].grammar.items).toHaveLength(10);expect(f.sections[3].task.type).toBe("choice");expect(f.sections[4].task.type).toBe("text");for(const s of f.sections){if(s.task){expect(ids.has(s.task.id)).toBe(false);ids.add(s.task.id);}}const unit=getUnit(c,f.id);expect(unit.sections.map(s=>s.taskMax+s.grammarMax)).toEqual([20,20,20,20,20]);const p=prepare(unit,answer(unit));expect(p.written).toHaveLength(2);const chat=jest.fn(async()=>JSON.stringify({items:p.written.map(w=>({id:w.id,content:5,language:3,register:2,feedback:"Good",example:w.model}))}));const result=await mark(p,chat);expect(result.score).toBe(100);expect(result.passed).toBe(true);expect(chat).toHaveBeenCalledTimes(1);}});

test("Healthcare Day 1 assesses five workplace responses without requiring practice grammar",async()=>{
 const unit=getUnit(course,course.chapters[0].id),body=answer(unit);
 expect(unit.sections.map(s=>s.task.type)).toEqual(["speaking","text","text","text","text"]);
 expect(unit.sections.every(s=>s.taskMax===20&&!s.grammar)).toBe(true);
 expect(Object.keys(body.grammarAnswers)).toHaveLength(0);
 const p=prepare(unit,body);expect(p.written).toHaveLength(5);
 const chat=jest.fn(async()=>JSON.stringify({items:p.written.map(w=>({id:w.id,content:5,language:3,register:2,feedback:"Good",example:w.model}))}));
 expect((await mark(p,chat)).score).toBe(100);expect(chat).toHaveBeenCalledTimes(1);
});

test("owner preview returns real feedback but never writes official grades, and rejects non-owner access",async()=>{
 const regular=routeFixture();try{expect((await regular.submit(regular.body,"/professional/preview-mark-chapter")).statusCode).toBe(403);expect(regular.chat).not.toHaveBeenCalled();}finally{regular.restore();}
 const owner=routeFixture({owner:true});try{
  const first=await owner.submit(owner.body,"/professional/preview-mark-chapter");
  expect(first.value.result.preview).toBe(true);expect(first.value.result.score).toBe(100);
  expect(owner.chat).toHaveBeenCalledTimes(1);
  expect([...owner.records.keys()].some(k=>k.includes("/units/"))).toBe(false);
  expect([...owner.records.values()].some(v=>v.results)).toBe(false);
  expect((await owner.submit(owner.body,"/professional/preview-mark-chapter")).statusCode).toBe(429);
  expect(owner.chat).toHaveBeenCalledTimes(1);
 }finally{owner.restore();}
});

test("Healthcare Day 8 requires the new spoken handover and grades it with the existing chapter tasks", async () => {
 const fixture = routeFixture({chapterIndex: 7});
 try {
  const taskId = course.chapters[7].tasks[0].id;
  const oldDraft = {...fixture.body, answers: {...fixture.body.answers, [taskId]: {f0: "Herr Vogt"}}};
  expect((await fixture.submit(oldDraft)).statusCode).toBe(400);
  expect(fixture.chat).not.toHaveBeenCalled();
  const {value} = await fixture.submit();
  expect(value.result.score).toBe(100);
  expect(value.result.parts[0].writing[0].kind).toBe("speaking");
  expect(fixture.chat).toHaveBeenCalledTimes(1);
 } finally {
  fixture.restore();
 }
});

test("every chapter and final requires independent speaking and writing performance",async()=>{
 for(const c of require("./professionalContent.json").courses){
  for(const b of [...c.chapters,c.finalAssessment]){
   if(b.tasks){
    expect(b.assessmentMode).toBe("workplace");
    expect(b.tasks.map(t=>t.type)).toEqual(["speaking","text","text","text","text"]);
   }
   const unit=getUnit(c,b.id),p=prepare(unit,answer(unit));
   const simulate=weak=>mark(p,async()=>JSON.stringify({items:p.written.map(w=>{
    const zero=w.kind===weak;
    return {id:w.id,content:zero?0:5,language:zero?0:3,register:zero?0:2,feedback:"Feedback",example:"Beispiel"};
   })}));
   for(const kind of ["speaking","writing"]){
    expect(await simulate(kind)).toMatchObject({passed:false,minimums:[kind]});
   }
   expect(await simulate(null)).toMatchObject({passed:true,score:100});
  }
 }
});
