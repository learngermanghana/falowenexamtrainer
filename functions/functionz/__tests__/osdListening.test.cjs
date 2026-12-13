const test = require("node:test");
const assert = require("node:assert/strict");
const {signOsdA1Listening}=require("../r2CourseAudio");
const {score}=require("../osdA1Listening");
const keys=require("../osdA1ListeningKeys.json");
const parts=require("../../../web/src/data/osdA1Listening.json");
test("only the three released case-sensitive objects can be signed",()=>{
 const env={R2_ACCOUNT_ID:"example",R2_ACCESS_KEY_ID:"local",R2_SECRET_ACCESS_KEY:"test",R2_AUDIO_BUCKET:"example"};
 ["Teil-1.mp3","teil-2.mp3","teil-3.mp3"].forEach((file,i)=>{
  const track=signOsdA1Listening(i+1,env);
  assert.equal(new URL(track.url).pathname,"/osd/A1/mock-01/"+file);
 });
 for(const part of [0,4,"1",null,1.5]) assert.equal(signOsdA1Listening(part,env),null);
});
test("15 answers are scored without including keys in the public questions",()=>{
 assert.deepEqual(parts.map(p=>p.questions.length),[5,5,5]);
 assert.doesNotMatch(JSON.stringify(parts),/evidence|answer|correctIndex/);
 const answers=keys.map(k=>k.answer);
 assert.equal(score(answers).points,30);
 answers.splice(5,5,"am Samstag","14:00","direkt vor dem Haus","den Personalausweis","0676/554 321");
 assert.equal(score(answers).points,30);
 answers[6]="16 Uhr";
 assert.equal(score(answers).points,28);
 assert.equal(score(answers.slice(1)),null);
 answers[0]="4";
 assert.equal(score(answers),null);
});

test("A2 signs only the supplied lowercase filenames",()=>{
 const {signOsdA2Listening}=require("../r2CourseAudio");
 const env={R2_ACCOUNT_ID:"example",R2_ACCESS_KEY_ID:"local",R2_SECRET_ACCESS_KEY:"test",R2_AUDIO_BUCKET:"example"};
 for(const part of [1,2,3]) assert.equal(new URL(signOsdA2Listening(part,env).url).pathname,`/osd/A2/mock-01/teil-${part}.mp3`);
 for(const part of [0,4,"1",null,1.5]) assert.equal(signOsdA2Listening(part,env),null);
});

test("A2 scores unordered selections and equivalent short answers",()=>{
 const {score}=require("../osdA2Listening");
 const parts=require("../../../web/src/data/osdA2Listening.json");
 assert.deepEqual(parts.map(p=>p.questions.length),[1,5,3]);
 assert.doesNotMatch(JSON.stringify(parts),/evidence|answer|correctIndices/);
 const answers=[[4,3,1,0],"am Samstag","09:00","3","feste Wanderschuhe","Bergblick",[0,1,2,3],[0,1,2,4],[1,2,3]];
 assert.equal(score(answers).points,30);
 answers[0]=[0,1,3,4,5];
 assert.equal(score(answers).points,20);
 for(const invalid of [[],[1,1],[8],"0",null]) assert.equal(score([invalid,...answers.slice(1)]),null);
});
