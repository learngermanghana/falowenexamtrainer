const {validateSpeechReceipts}=require("../professionalSpeech");
const {courses}=require("../professionalContent.json");
const uid="test-learner";
function fixture(course,version,storedVersion){
 const task=course.chapters[0].tasks[0],turns=task.speaking.turns.map((t,i)=>({receipt:String(i+1).repeat(64),transcript:"Guten Tag "+i}));
 const records=Object.fromEntries(turns.map((t,i)=>[t.receipt,{uid,taskId:task.id,turn:i,status:"complete",transcript:t.transcript,...(storedVersion===undefined?{}:{version:storedVersion})}]));
 const ref={collection:()=>ref,doc:id=>({...ref,get:async()=>({data:()=>records[id]})})};
 const body={answers:{[task.id]:{turns,...(version===undefined?{}:{version})}}};
 return validateSpeechReceipts(ref,uid,course.id,{sections:[{id:task.id,task}]},body);
}
test("existing version-one Healthcare receipts remain compatible",async()=>{
 await expect(fixture(courses.find(c=>c.id==="healthcare-de"))).resolves.toBeUndefined();
});
test("revised apprentice conversation requires matching version-two receipts",async()=>{
 const c=courses.find(c=>c.id==="ausbildung-de");
 await expect(fixture(c)).rejects.toThrow("revised");
 await expect(fixture(c,2,1)).rejects.toThrow("could not be verified");
 await expect(fixture(c,2,2)).resolves.toBeUndefined();
});
