import test from "node:test";
import assert from "node:assert/strict";
import { A1_STUDY_SUPPORT } from "../web/src/data/swahili/a1StudySupport.js";

test("supplemental A1 study packs have level-appropriate complete practice structures",()=>{
 assert.deepEqual(Object.keys(A1_STUDY_SUPPORT).map(Number),[1,3,4,5,7,8,9,14,16,17,18,19,20]);
 for(const pack of Object.values(A1_STUDY_SUPPORT)){
  assert.ok(pack.grammar.length>=3);
  for(const {rule,examples,question,answer} of pack.grammar){
   assert.ok(rule&&question&&answer&&examples.length>=2);
   assert.ok(examples.every(e=>e.swahili&&e.english));
  }
  const sentences=pack.reading.paragraphs.flat();
  assert.ok(pack.reading.paragraphs.length>=2&&sentences.length>=6);
  assert.ok(sentences.every(([sw,en])=>sw&&en));
  assert.equal(pack.reading.questions.length,5);
  for(const {prompt,choices,answer,evidence} of pack.reading.questions){
   assert.ok(prompt && choices.length===3 && new Set(choices).size===3 && choices.includes(answer));
   assert.ok(sentences[evidence]);
  }
  assert.equal(pack.situations.length,3);
  assert.ok(pack.writing.length&&pack.starters.length>=3);
 }
});
