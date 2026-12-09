const {test}=require("node:test");
const assert=require("node:assert/strict");
const {normalizeWorkbook}=require("../swahiliSubmission");
const answers=prefix=>Object.fromEntries([1,2,3,4,5].map(n=>[prefix+n,"response"]));
const work={level:"A1",day:13,title:"Kutaja Saa na Shughuli za Kila Siku",writing:{response:"Ninaamka mapema."},listeningAnswers:answers("routine-listen-")};
test("Day 13 accepts each complete version and rejects mixed or incomplete reading IDs",()=>{
 for(const version of [3,4]){
  const readingAnswers=answers(version===4?"routine-v4-read-":"routine-read-");
  const input={...work,contentVersion:version,readingAnswers};
  assert.equal(normalizeWorkbook(input).data.contentVersion,version);
  assert.equal(normalizeWorkbook({...input,readingAnswers:answers(version===3?"routine-v4-read-":"routine-read-")}),null);
  const incomplete={...readingAnswers};delete incomplete[Object.keys(incomplete)[0]];
  assert.equal(normalizeWorkbook({...input,readingAnswers:incomplete}),null);
 }
});
