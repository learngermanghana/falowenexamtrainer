import data from "./b2GuidePreview.json";
import { SWAHILI_ASSIGNMENTS, SWAHILI_CURRICULUM } from "./curriculumRegistry";
test("all 20 guide chapters align with the register, 500 vocabulary items and 50 open questions",()=>{
 expect(data).toHaveLength(20);
 expect(data.reduce((sum,x)=>sum+x.vocab.length,0)).toBe(500);
 expect(data.reduce((sum,x)=>sum+x.questions.length,0)).toBe(50);
 for(const x of data){
   const lesson=SWAHILI_CURRICULUM.B2[x.day-1];
   expect([x.lessonId,x.title,x.chapter,x.skill]).toEqual([lesson.id,lesson.title,lesson.chapter,lesson.skill]);
   expect(x.vocabVerified).toBe(true);
   expect(x.vocab).toHaveLength(25);
   expect(new Set(x.vocab.map(v=>v.term)).size).toBe(25);
   expect(x.submissionEnabled).toBe(false);
   expect(x.publication).toBe("tutor-review");
   if(x.skill==="Kusikiliza"){expect(x.stimulus.approvedAssetId).toBeNull();expect(x.stimulus.text).toBeUndefined();expect(x.questions.map(q=>q.id)).toEqual(["L1","L2","L3","L4","L5"]);}
   else expect(x.stimulus.text.length).toBeGreaterThan(20);
 }
 expect(SWAHILI_ASSIGNMENTS.filter(x=>x.level==="B2")).toHaveLength(0);
 expect(data.filter(x=>x.checkpoint).map(x=>x.day)).toEqual([5,10,15,20]);
});