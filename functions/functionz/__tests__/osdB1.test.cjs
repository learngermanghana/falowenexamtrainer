const test = require("node:test");
const assert = require("node:assert/strict");
const {review} = require("../osdB1.cjs");
const keys = require("../osdB1Review.json");
const sets = require("../../../web/src/data/osdB1Lesen.json");
test("all 232 reading answers match available options and score on a 30 point scale",()=>{
  assert.equal(sets.length,8);
  sets.forEach(({parts},i)=>{
    assert.deepEqual(parts.map(p=>p.questions.length),[5,6,7,7,4]);
    const answers=keys.lesen[i];
    parts.flatMap(p=>p.questions).forEach((q,j)=>{
      assert.ok(q.prompt.startsWith((j+1)+"."));
      assert.ok(q.options.some(o=>o.split(") ")[0]===answers[j]));
    });
    assert.equal(review(i,"lesen",answers).points,30);
    assert.equal(review(i,"lesen",answers.slice(1)),null);
    assert.equal(review(i,"lesen",["X",...answers.slice(1)]),null);
    for(const skill of ["writing","speaking"]){
      const {models}=review(i,skill,[]);
      assert.equal(models.length,3);
      assert.ok(models.every(m=>m.length>50));
    }
  });
  assert.equal(review(0,"mocks",[]),null);
  assert.equal(review(8,"speaking",[]),null);
});
