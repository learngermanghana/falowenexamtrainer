import { gradeProfessionalTask,professionalDraftKey,gradeProfessionalGrammar,speakingReady } from "./professionalHealthcare";
const {courses:[healthcareCourse]}=require("../../../functions/functionz/professionalContent.json");
const professionalGrammarByTask=Object.fromEntries(healthcareCourse.chapters.flatMap(ch=>ch.tasks.map(t=>[t.id,t.grammar])));
const tasks=healthcareCourse.chapters.flatMap(ch=>ch.tasks);
test("healthcare has 12 chapters, 60 slides, 240 vocabulary items and no prerecorded listening",()=>{expect(healthcareCourse.syllabus).toHaveLength(12);expect(healthcareCourse.chapters).toHaveLength(12);expect(tasks).toHaveLength(60);expect(new Set(tasks.map(t=>t.id)).size).toBe(60);for(const ch of healthcareCourse.chapters){expect(ch.vocabulary).toHaveLength(20);expect(ch.tasks).toHaveLength(5);expect(ch.tasks[0].audioUrl||ch.tasks[0].situation).toBeTruthy();if(ch.assessmentMode==="workplace"){expect(ch.tasks.map(t=>t.type)).toEqual(["speaking","text","text","text","text"]);}else{expect(ch.tasks[3].type).toBe("form");expect(ch.tasks[3].audio).toBe("");}}expect(tasks.every(t=>["form","text","choice","speaking"].includes(t.type))).toBe(true);});
test("all 180 grammar items have working model feedback",()=>{for(const task of tasks){const g=professionalGrammarByTask[task.id];expect(g.items).toHaveLength(3);expect(gradeProfessionalGrammar(g,{}).every(r=>!r.correct)).toBe(true);expect(gradeProfessionalGrammar(g,Object.fromEntries(g.items.map((item,i)=>[i,item.accepted[0]]))).every(r=>r.correct)).toBe(true);}});
test("forms and choices grade objective responses and writing does not fabricate scores",()=>{for(const t of tasks){if(t.type==="form"){expect(gradeProfessionalTask(t,{}).every(r=>!r.correct)).toBe(true);expect(gradeProfessionalTask(t,Object.fromEntries(t.fields.map(f=>[f.id," "+f.accepted[0].toUpperCase()+" "]))).every(r=>r.correct)).toBe(true);}else if(t.type==="choice"){expect(gradeProfessionalTask(t,t.correct)[0].correct).toBe(true);}else expect(gradeProfessionalTask(t,"response")).toBeNull();}});
test("drafts isolate accounts and chapters and revised version",()=>{expect(professionalDraftKey("a","healthcare","1")).not.toBe(professionalDraftKey("b","healthcare","1"));expect(professionalDraftKey("a","healthcare","1")).not.toBe(professionalDraftKey("a","healthcare","2"));expect(professionalDraftKey("a","healthcare","1")).toContain(":v2:");});
test("professional chapters have no podcast requirement or podcast payload",()=>{expect(healthcareCourse.chapters.every(c=>!("podcast" in c))).toBe(true);expect(healthcareCourse.chapters.slice(2).every(c=>!c.lecture.url)).toBe(true);});

test("chapter one has the supplied AI lecture",()=>{expect(healthcareCourse.chapters[0].lecture.youtubeId).toBe("XT8qJ61Jq_E");expect(healthcareCourse.chapters[0].lecture.url).toBe("https://youtu.be/XT8qJ61Jq_E");});

test("Healthcare chapter one replaces the old recording with scripted speaking",()=>{const task=healthcareCourse.chapters[0].tasks[0];expect(task.type).toBe("speaking");expect(task.speaking.turns).toHaveLength(5);expect(task.speaking.turns[1].prompt).toContain("Thomas Weber");expect(task).not.toHaveProperty("audioUrl");expect(task).not.toHaveProperty("audioYoutubeId");expect(task).not.toHaveProperty("audio");});

test("chapters 3–12 pair scripted speaking with written workplace tasks", () => {
  expect(healthcareCourse.chapters.map(chapter => chapter.title)).toEqual(healthcareCourse.syllabus);
  for (const chapter of healthcareCourse.chapters.slice(2)) {
    const task = chapter.tasks[0];
    expect(chapter.tasks.map(item => item.type)).toEqual(["speaking", "text", "choice", "form", "text"]);
    expect(chapter.lecture.dialogue).toHaveLength(4);
    expect(task.speaking.turns).toHaveLength(5);
    expect(new Set(task.speaking.turns.map(turn => turn.prompt)).size).toBe(5);
    expect(task.speaking.turns.every(turn => turn.prompt && turn.hint && turn.criterion)).toBe(true);
    expect(speakingReady(task, { f0: "Previously saved reading answer" })).toBe(false);
    const answer = { turns: task.speaking.turns.map(turn => ({ transcript: turn.criterion, receipt: "a".repeat(64) })) };
    expect(speakingReady(task, answer)).toBe(true);
  }
});

test("chapter two and final assessment have speaking and no Hören recording",()=>{const task=healthcareCourse.chapters[1].tasks[0],section=healthcareCourse.finalAssessment.sections[0];expect(task.type).toBe("speaking");expect(task.speaking.turns).toHaveLength(5);expect(section.label).toBe("Speaking");expect(section.task.type).toBe("speaking");for(const t of [...tasks,section.task]){expect(t.audioUrl||"").toBe("");expect(t.audio||"").toBe("");}});

test("chapter two and final assessment have speaking and no Hören recording",()=>{const task=healthcareCourse.chapters[1].tasks[0],section=healthcareCourse.finalAssessment.sections[0];expect(task.type).toBe("speaking");expect(task.speaking.turns).toHaveLength(5);expect(section.label).toBe("Speaking");expect(section.task.type).toBe("speaking");for(const t of [...tasks,section.task]){expect(t.audioUrl||"").toBe("");expect(t.audio||"").toBe("");}});
