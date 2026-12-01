import { SWAHILI_ASSIGNMENTS, SWAHILI_CURRICULUM, summarizeSwahiliLevel, reviewDocumentId, isSubmitted } from "./curriculumRegistry";
test("registry preserves publication boundaries and existing IDs", () => {
  expect(SWAHILI_ASSIGNMENTS.filter(x=>x.level==="A1")).toHaveLength(20);
  expect(SWAHILI_ASSIGNMENTS.filter(x=>x.level==="A2")).toHaveLength(0);
  expect(SWAHILI_ASSIGNMENTS.filter(x=>x.level==="B1").map(x=>x.day)).toEqual([18,19,20]);
  expect(SWAHILI_CURRICULUM.B2).toHaveLength(20);
  expect(SWAHILI_ASSIGNMENTS.filter(x=>x.level==="B2")).toHaveLength(0);
  expect(reviewDocumentId("learner", SWAHILI_CURRICULUM.B2[0])).toBe("learner_b2-day-1");
  expect(new Set(SWAHILI_ASSIGNMENTS.map(x=>x.id)).size).toBe(23);
  expect(reviewDocumentId("learner", SWAHILI_CURRICULUM.A1[0])).toBe("learner");
  expect(reviewDocumentId("learner", SWAHILI_ASSIGNMENTS.find(x=>x.level==="B1"))).toBe("learner_b1-day-26");
});
test("progress prioritizes revisions, separates levels, and does not count unpublished lessons", () => {
  const records=[{lessonDoc:"day-1",submitted:true,review:{score:100,status:"reviewed"}},{lessonDoc:"b1-day-27",submitted:true,review:{score:50,status:"needs_revision"}}];
  const b1=summarizeSwahiliLevel("B1",records);
  expect(b1.next.day).toBe(19);
  expect(b1.completed).toBe(1);
  expect(b1.percent).toBe(33);
  expect(b1.average).toBe(50);
  expect(summarizeSwahiliLevel("A2",records).next).toBeNull();
  expect(summarizeSwahiliLevel("A2",records).percent).toBeNull();
  expect(summarizeSwahiliLevel("A1",null).percent).toBeNull();
  expect(isSubmitted({status:"draft"})).toBe(false);
  expect(isSubmitted({submittedAt:{seconds:1}})).toBe(true);
});

test("B1 has exactly 20 numbered lessons; renumbering preserves submission identities and old data", () => {
  const lessons = SWAHILI_CURRICULUM.B1.filter(x => x.day > 0);
  expect(lessons.map(x => x.day)).toEqual(Array.from({length:20}, (_,i)=>i+1));
  expect(lessons.slice(17).map(x=>[x.route,x.lessonDoc])).toEqual([["/b1/day-18","b1-day-26"],["/b1/day-19","b1-day-27"],["/b1/day-20","b1-day-28"]]);
  expect(lessons.slice(17).map(x=>reviewDocumentId("learner",x))).toEqual(["learner_b1-day-26","learner_b1-day-27","learner_b1-day-28"]);
  expect(lessons.slice(0,17).every(x=>!x.published)).toBe(true);
});
