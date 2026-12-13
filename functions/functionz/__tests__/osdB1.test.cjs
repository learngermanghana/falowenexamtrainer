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

test("eight B1 mocks have separate marking and complete review materials",()=>{
  const mocks=require("../../../web/src/data/osdB1Mocks.json");
  const reviewData=require("../osdB1MockReview.json");
  assert.equal(mocks.length,8);
  assert.doesNotMatch(JSON.stringify(mocks),/Musterlösung|Musterantwort|Dialog-Muster|->|\[[A-H]\]|Anfrage \d passend/);
  mocks.forEach((mock,index)=>{
    assert.deepEqual(mock.lesen.map(p=>p.questions.length),[5,6,7,7,4]);
    const answers=reviewData.lesen[index];
    const questions=mock.lesen.flatMap(p=>p.questions);
    questions.forEach(({prompt,options},i)=>{
      assert.ok(prompt.startsWith((i+1)+"."));
      assert.ok(options.some(o=>o.split(") ")[0]===answers[i]));
    });
    assert.equal(review(index,"mock-lesen",answers).points,30);
    assert.equal(review(index,"mock-lesen",answers.slice(1)),null);
    assert.notEqual(review(index,"lesen",answers).points,30);
    for(const section of ["writing","speaking"]){
      assert.equal(mock[section].length,3);
      const models=review(index,"mock-"+section,[]).models;
      assert.equal(models.length,3);
      assert.ok(models.every(m=>m.length>60 && !m.includes("...")));
    }
  });
});
