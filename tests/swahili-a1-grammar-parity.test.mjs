import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { A1_GRAMMAR_NOTES } from "../web/src/data/swahili/a1GrammarNotes.js";
import { MGAHAWANI_GRAMMAR } from "../web/src/data/swahili/mgahawaniGrammarAndSong.js";
const read = path => readFileSync(new URL(path,import.meta.url),"utf8");
test("all twenty shared grammar packs have complete rules, models, translations and check answers", ()=>{
 assert.deepEqual(Object.keys(A1_GRAMMAR_NOTES).map(Number),Array.from({length:20},(_,i)=>i+1));
 for(const notes of Object.values(A1_GRAMMAR_NOTES)){
  assert.ok(notes.length>=3);
  assert.equal(new Set(notes.map(n=>n.title)).size,notes.length);
  assert.ok(notes.every(n=>n.title&&n.rule&&n.body&&n.english&&n.question&&n.answer));
 }
 assert.deepEqual(A1_GRAMMAR_NOTES[6].map(n=>n.reference), MGAHAWANI_GRAMMAR.chapters);
});
test("generic and special Campus workbook grammar routes use the shared grammar contract", ()=>{
 assert.match(read("../web/src/components/SwahiliA1PracticeWorkbook.jsx"),/<A1StudyGrammar day=\{lesson.day\}/);
 assert.match(read("../web/src/components/SwahiliCourseBook.jsx"),/<A1StudyGrammar day=\{1\}/);
 assert.match(read("../web/src/components/SwahiliDayFiveWorkbook.jsx"),/<A1StudyGrammar day=\{5\}/);
 assert.match(read("../web/src/components/SwahiliDaySixWorkbook.jsx"),/activeTab === "grammar"\) return <MgahawaniGrammar/);
 assert.match(read("../web/src/components/MgahawaniGrammar.jsx"),/A1_GRAMMAR_NOTES\[6\]/);
 assert.match(read("../web/src/components/SwahiliA1StudySupport.jsx"),/A1_GRAMMAR_NOTES\[day\]/);
});
