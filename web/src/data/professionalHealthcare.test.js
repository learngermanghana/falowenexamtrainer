import { healthcareCourse, gradeProfessionalTask, professionalDraftKey } from "./professionalHealthcare";
const tasks=healthcareCourse.chapters[0].tasks;
test("pilot has twelve planned chapters and five task slides",()=>{expect(healthcareCourse.syllabus).toHaveLength(12);expect(tasks).toHaveLength(5);});
test("objective form accepts normalized German answers but not missing fields",()=>{const result=gradeProfessionalTask(tasks[0],{name:" EVA SOMMER ",duration:"2 Tage"});expect(result.filter(r=>r.correct)).toHaveLength(2);});
test("choice checks exact option and open tasks do not fabricate a grade",()=>{expect(gradeProfessionalTask(tasks[2],1)[0].correct).toBe(true);expect(gradeProfessionalTask(tasks[2],0)[0].correct).toBe(false);expect(gradeProfessionalTask(tasks[1],"answer")).toBeNull();});
test("draft keys isolate accounts and chapters",()=>{expect(professionalDraftKey("a","healthcare","1")).not.toBe(professionalDraftKey("b","healthcare","1"));expect(professionalDraftKey("a","healthcare","1")).not.toBe(professionalDraftKey("a","healthcare","2"));});
