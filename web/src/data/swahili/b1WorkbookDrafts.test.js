import drafts from "./b1WorkbookDrafts.json";
import { SWAHILI_CURRICULUM, SWAHILI_ASSIGNMENTS } from "./curriculumRegistry";

test("all seventeen new Kiswahili B1 chapters have distinct instructional drafts",()=>{
  expect(Object.keys(drafts).map(Number)).toEqual(Array.from({length:17},(_,i)=>i+1));
  expect(new Set(Object.values(drafts).map(x=>x.reading)).size).toBe(17);
  for(const lesson of Object.values(drafts)){
    expect(lesson.status).toBe("tutor-review");
    expect(lesson.vocab).toHaveLength(15);
    expect(new Set(lesson.vocab.map(v=>v[0])).size).toBe(15);
    expect(lesson.vocab.every(v=>v.length===2&&v.every(Boolean))).toBe(true);
    expect(lesson.grammar.examples.length).toBeGreaterThanOrEqual(3);
    expect(lesson.grammar.practice).toBeTruthy();
    expect(lesson.reading.split(/\s+/).length).toBeGreaterThan(65);
    expect(lesson.readingQuestions).toHaveLength(5);
    expect(lesson.speaking.ideas).toHaveLength(5);
    expect(lesson.writing.prompt).toBeTruthy();
    expect(lesson.listening.status).toBe("not-recorded");
    expect(lesson.listening.script).toHaveLength(5);
    expect(lesson.listening.questions).toHaveLength(3);
    expect(lesson.listening.audioUrl).toBeUndefined();
    expect(SWAHILI_CURRICULUM.B1.find(x=>x.day===lesson.day).published).toBe(false);
  }
  expect(SWAHILI_ASSIGNMENTS.filter(x=>x.level==="B1").map(x=>x.lessonDoc)).toEqual(["b1-day-26","b1-day-27","b1-day-28"]);
});
