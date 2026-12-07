const {courses}=require("../../../functions/functionz/professionalContent.json");
import { speakingReady } from "./professionalHealthcare";
test("all seven introductory chapters provide distinct teaching and workplace material",()=>{
 const docs=new Set();
 for(const c of courses){const ch=c.chapters[0];expect(ch.mission.scenario.length).toBeGreaterThan(70);expect(ch.lecture.workplaceDocument.rows.length).toBeGreaterThanOrEqual(5);docs.add(ch.lecture.workplaceDocument.kind);expect(ch.lecture.dialogue.length).toBeGreaterThanOrEqual(5);expect(ch.lecture.notes).not.toEqual(ch.objectives);expect(ch.lecture.notes.length).toBeGreaterThanOrEqual(4);expect(ch.grammar.every(g=>g.structure&&g.mistake&&g.correction&&g.practice)).toBe(true);expect(Object.keys(ch.vocabularyExamples)).toHaveLength(6);expect(Object.keys(ch.vocabularyExamples).every(word=>ch.vocabulary.some(v=>v[0]===word))).toBe(true);expect(ch.tasks.every(t=>t.format&&t.grammar.items.length===3)).toBe(true);}
 expect(docs.size).toBe(7);
});
test("revised apprentice speaking rejects old local responses without changing task identity",()=>{
 const t=courses.find(c=>c.id==="ausbildung-de").chapters[0].tasks[0];
 expect(t.id).toBe("ausbildung-ch01-task01");expect(t.speaking.learner).toContain("Auszubildende");expect(t.speaking.partner).toContain("Frau Hoffmann");
 const turns=Array.from({length:5},()=>({receipt:"a".repeat(64),transcript:"Guten Tag"}));
 expect(speakingReady(t,{turns})).toBe(false);expect(speakingReady(t,{version:2,turns})).toBe(true);
});
