const {canBuySelfStudyExtension,activeSelfStudyExtension,SELF_STUDY_DURATION_MS}=require("../selfStudyExtensionPolicy");
const {enrollmentDecision,practiceBlocked,blockedEnrollmentLevels}=require("../levelEnrollmentAccess");
const {settleSelfStudyExtension,eligibleProfile,isSelfStudyPayment}=require("../selfStudyExtension");
const time=Date.parse("2026-12-16T14:00:00Z");
const ref="FAL-SELF-"+"a".repeat(32);
const end={program:"german",level:"C1",status:"completed",accessType:"paid",tuitionFee:3000,paid:3000,balanceDue:0,contractStart:"2026-05-15",contractEnd:"2026-12-14"};
test("only an expired fully paid course can buy an extension",()=>{
 expect(canBuySelfStudyExtension(end,time)).toBe(true);
 for(const change of [{status:"cancelled"},{accessType:"complimentary"},{paid:1500,balanceDue:1500},{contractEnd:"2026-12-16"},{contractEnd:"2026-11-31"}])
  expect(canBuySelfStudyExtension({...end,...change},time)).toBe(false);
 expect(eligibleProfile({uid:"test",status:"Archived"},"test")).toBe(false);
 expect(eligibleProfile({uid:"test",status:"paid",accountType:"exam_only"},"test")).toBe(false);
 expect(eligibleProfile({uid:"test",status:"paid"},"other")).toBe(false);
 expect(isSelfStudyPayment({reference:ref})).toBe(true);
 expect(isSelfStudyPayment({reference:"FAL-LEVEL-abc"})).toBe(false);
});
test("digital access grants only the purchased level; attendance decision never uses it",()=>{
 const r={...end,selfStudyExtension:{reference:ref,startsAtMs:time,expiresAtMs:time+SELF_STUDY_DURATION_MS}};
 expect(blockedEnrollmentLevels([r],"german",time)).toEqual(["C1"]);
 expect(enrollmentDecision([r],"german",time,{selfStudy:true}).granted).toEqual(["C1"]);
 expect(enrollmentDecision([r],"swahili",time,{selfStudy:true}).granted).toEqual([]);
 expect(practiceBlocked({path:"/exam-room/writing",body:{level:"C1"}},{level:"C1"},[r],time)).toBe(false);
 expect(practiceBlocked({path:"/exam-room/writing",body:{level:"B2"}},{level:"C1"},[r],time)).toBe(true);
 expect(practiceBlocked({path:"/exam-room/writing",body:{level:"B2"}},{level:"C1"},[r],time,["B2"])).toBe(false);
 expect(practiceBlocked({path:"/writing/analyze",body:{level:"B2"}},{level:"C1"},[r],time,["B2"])).toBe(true);
 expect(activeSelfStudyExtension(r,time+SELF_STUDY_DURATION_MS)).toBeNull();
 expect(canBuySelfStudyExtension(r,time)).toBe(false);
});
const profile={uid:"tester",status:"paid"};
const baseOrder={reference:ref,purpose:"self_study_extension",studentId:"s1",uid:"tester",enrollmentId:"german-C1",
 amountMinor:35000,createdAtMs:time-1000,status:"pending"};
const key="selfStudyExtensionOrders/"+ref, enrollment="students/s1/levelEnrollments/german-C1";
function fixture(overrides={}){
 const data=new Map([[key,{...baseOrder}],[enrollment,{...end,selfStudyCheckoutReference:ref}],["students/s1",profile],...Object.entries(overrides)]);
 const ops=[];
 const refFor=path=>({path,collection:name=>({doc:id=>refFor(path+"/"+name+"/"+id)})});
 const tx={get:async({path})=>({exists:data.has(path),data:()=>data.get(path)}),update:({path},patch)=>{ops.push([path,patch]);data.set(path,{...data.get(path),...patch});}};
 const db={collection:name=>({doc:id=>refFor(name+"/"+id)}),runTransaction:fn=>fn(tx)};
 const firestore=Object.assign(()=>db,{FieldValue:{serverTimestamp:()=>"stamp"}});
 return {admin:{firestore},ops,data};
}
test("a signed, amount-matched confirmation activates once without rewriting tuition or class",async()=>{
 const f=fixture(),event={domain:"live",reference:ref,status:"success",amount:35000,currency:"GHS",paid_at:new Date(time).toISOString()};
 expect((await settleSelfStudyExtension({admin:f.admin,data:event,now:time})).body.status).toBe("paid");
 expect(f.ops[0]).toEqual([enrollment,{selfStudyExtension:{reference:ref,startsAtMs:time,expiresAtMs:time+SELF_STUDY_DURATION_MS}}]);
 expect((await settleSelfStudyExtension({admin:f.admin,data:event,now:time+500})).body.status).toBe("paid");
 expect(f.ops).toHaveLength(2);
});
test("wrong amounts, ineligible source and cancelled identity never create access",async()=>{
 const event={domain:"live",reference:ref,status:"success",amount:35000,currency:"GHS",paid_at:new Date(time).toISOString()};
 const f=fixture();
 expect((await settleSelfStudyExtension({admin:f.admin,data:{...event,amount:35001},now:time})).status).toBe(400);
 expect(f.ops).toHaveLength(0);
 for(const x of [fixture({[enrollment]:{...end,paid:1500,balanceDue:1500,selfStudyCheckoutReference:ref}}),fixture({"accountDeletionRequests/tester":{status:"pending"}})]){
  expect((await settleSelfStudyExtension({admin:x.admin,data:event,now:time})).body.status).toBe("paid_needs_review");
  expect(x.ops.map(op=>op[0])).toEqual([key]);
 }
});
