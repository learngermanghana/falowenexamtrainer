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
