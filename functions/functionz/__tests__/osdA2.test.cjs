const test = require("node:test");
const assert = require("node:assert/strict");
const {review}=require("../osdA2.cjs");
const sets=require("../../../web/src/data/osdA2.json");
const keys=require("../osdA2Review.json");
test("eight A2 papers include all three modules and validated answer sets",()=>{
 assert.equal(sets.length,8);
 sets.forEach((paper,i)=>{
  const key=keys[i];
  assert.deepEqual([paper.ads.length,paper.sit.length,paper.questions.length,paper.signs.length,paper.choices.length,paper.fields.length,paper.speaking.length],[6,5,5,5,5,5,3]);
  assert.ok(paper.questions.every(q=>q.length===4&&q.every(Boolean)));
  assert.ok(paper.speaking.every(task=>task.length===2&&task.every(Boolean)));
  assert.equal(key.expected.length,15);
  assert.equal(new Set(key.expected.slice(10)).size,5);
  assert.equal(review(i,"lesen",key.expected).points,30);
  assert.equal(review(i,"writing",[]).form.length,5);
  assert.ok(review(i,"writing",[]).example);
  assert.ok(review(i,"speaking",[]).dialog);
  assert.equal(review(i,"horen",[]),null);
 });
 const answers=keys[0].expected.slice();
 answers[0]="1";
 assert.equal(review(0,"lesen",answers).points,28);
 answers[5]="JA";
 assert.equal(review(0,"lesen",answers),null);
});

test("standalone reading keys, no-match option and speaking cards stay separate from mocks",()=>{
 const reading=require("../../../web/src/data/osdA2Reading.json");
 const speaking=require("../../../web/src/data/osdA2Speaking.json");
 const bank=require("../osdA2ReadingKeys.json");
 assert.deepEqual([reading.length,speaking.length,bank.length],[8,8,8]);
 reading.forEach((paper,i)=>{
  assert.deepEqual([paper.ads.length,paper.sit.length,paper.questions.length,paper.signs.length,paper.choices.length],[6,5,5,5,5]);
  assert.ok(paper.questions.every(q=>q.length===4&&q.every(Boolean)));
  assert.notEqual(paper.article,sets[i].article);
  assert.equal(review(i,"reading-only",bank[i]).points,30);
  const card=speaking[i];
  assert.deepEqual([card.intro.length,card.follow.length,card.questions.length,card.cues.length,card.dialog.length],[5,2,4,4,10]);
  assert.ok(card.speech && card.model && card.plan);
 });
 assert.equal(review(0,"lesen",bank[0]),null);
 assert.equal(review(1,"reading-only",bank[0]),null);
});
