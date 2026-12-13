const test = require("node:test");
const assert = require("node:assert/strict");
const {review}=require("../osdA1.cjs");
const keys=require("../osdA1Review.json");
const sets=require("../../../web/src/data/osdA1.json");
test("complete A1 sets and matching keys",()=>{
 assert.equal(sets.length,8);
 sets.forEach((paper,i)=>{
  const k=keys[i];
  assert.deepEqual([paper.sit.length,paper.ads.length,paper.texts.length,paper.signs.length,paper.choices.length,paper.fields.length],[5,6,3,5,6,5]);
  assert.ok(paper.texts.every(t=>t.length===3 && t.every(Boolean)));
  assert.equal(new Set(k.signs).size,5);
  assert.equal(new Set(k.ads).size,5);
  assert.equal(review(i,"lesen",[...k.ads,...k.yn,...k.signs]).points,30);
  assert.equal(review(i,"writing",[]).form.length,5);
  assert.ok(review(i,"speaking",[]).dialog);
  assert.equal(review(i,"lesen",[]),null);
 });
});
