const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const src = fs.readFileSync(path.join(__dirname,"../functions/index.js"),"utf8");
const section = src.slice(src.indexOf("exports.onAttendanceCheckinWritten ="),src.indexOf("const REQUIRED_RESUBMISSION_STRING_FIELDS"));
function harness(){
  const calls={reads:0,writes:0};
  const session={assignmentId:"1.1",level:"A1",studentCode:"student"};
  const doc={collection:()=>doc,doc:()=>doc,get:async()=>{calls.reads++;return {exists:true,data:()=>session};},set:async()=>{calls.writes++;}};
  const context={exports:{},onDocumentWritten:(_,handler)=>handler,getFirestore:()=>doc,resolveAssignmentCanonicalKey:({level,assignmentId})=>level&&assignmentId?level+"-"+assignmentId:"",normalizeStudentCode:x=>String(x||"").toLowerCase(),FieldValue:{serverTimestamp:()=>0}};
  vm.runInNewContext(section,context);
  return {calls,handler:context.exports.onAttendanceCheckinWritten};
}
const snap=data=>({exists:!!data,data:()=>data});
const event=(before,after)=>({data:{before:snap(before),after:snap(after)},params:{classId:"c",sessionId:"s",checkinId:"u"}});
test("metadata-only changes skip all attendance database operations",async()=>{
  const {calls,handler}=harness();const data={assignmentId:"1.1",level:"A1",studentCode:"student"};
  await handler(event(data,{...data,updatedAt:123}));
  expect(calls).toEqual({reads:0,writes:0});
});
test("complete new check-in avoids session read; legacy check-in keeps fallback",async()=>{
  const {calls,handler}=harness();
  await handler(event(null,{assignmentId:"1.1",level:"A1",studentCode:"student"}));
  expect(calls).toEqual({reads:0,writes:1});
  await handler(event(null,{}));
  expect(calls).toEqual({reads:1,writes:2});
});
