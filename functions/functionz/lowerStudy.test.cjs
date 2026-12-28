const test=require("node:test");
const assert=require("node:assert/strict");
const {quote,expiry,registerLowerStudy}=require("./lowerStudy");
const {enrollmentDecision,practiceBlocked,enrolledCourseMediaAccess}=require("./levelEnrollmentAccess");
const {canBuySelfStudyExtension,SELF_STUDY_PRICE_GHS}=require("./selfStudyExtensionPolicy");
const day=86400000;
const row=(level,extra={})=>({program:"german",level,status:"active",contractStart:"2026-01-01",
  contractEnd:"2026-06-30",tuitionFee:3000,paid:3000,balanceDue:0,...extra});
const now=Date.parse("2026-02-01T12:00Z");
const old=row("B1",{status:"expired",contractStart:"2025-01-01",contractEnd:"2025-08-01"});
const active=row("B2");
test("missing, paid, ended, cancelled and overdue are distinct",()=>{
  const rows=[active,old,row("A2",{status:"cancelled"})];
  const current=enrollmentDecision(rows,"german",now);
  assert.deepEqual(current.offer.levels,["A1"]);
  assert.deepEqual(current.revisionLevels,["B1"]);
  assert.deepEqual(current.blocked.sort(),["A1","A2"]);
  assert.equal(quote(rows,"B1",now),null);
  assert.equal(quote(rows,"all",now).amountMinor,35000);
  assert.equal(quote([active],"all",now).amountMinor,70000);
  assert.equal(quote([active,row("A1",{paid:1000,balanceDue:2000,paymentDeadline:"2026-01-15"})],"A1",now),null);
  assert.equal(quote([active],"C1",now),null);
  assert.equal(quote([old],"A1",now),null);
  assert.equal(quote([row("B2",{program:"swahili"})],"A1",now),null);
  assert.equal(quote([],"A1",now),null);
  assert.equal(canBuySelfStudyExtension(old,now),true);
  assert.equal(SELF_STUDY_PRICE_GHS,350);
});
test("late purchase survives contract end only for its individual level",async()=>{
  const paid=Date.parse("2026-06-29T11:00Z"),expiresAtMs=expiry(active.contractEnd,paid);
  assert.equal(expiresAtMs,paid+30*day);
  assert.equal(expiry(active.contractEnd,now),Date.parse("2026-07-01"));
  const sponsor={...active,lowerStudyPasses:{A2:{reference:"FAL-LOWER-"+"a".repeat(32),startsAtMs:paid,expiresAtMs}}};
  const req=level=>({path:"/writing",body:{level}});
  assert.equal(practiceBlocked(req("A1"),{},[sponsor],paid),true);
  assert.equal(practiceBlocked(req("A2"),{},[sponsor],paid+4*day),false);
  assert.equal(practiceBlocked(req("B1"),{},[sponsor],paid+4*day),true);
  assert.deepEqual(enrollmentDecision([sponsor],"german",expiresAtMs,{selfStudy:true}).granted,[]);
  const access=(level,at=paid)=>enrolledCourseMediaAccess({level,authedUser:{uid:"s"},profileMatch:{data:{uid:"s"},snap:{id:"s"}},
    existingEnrollment:{profileId:"s",rows:[sponsor]},activeStatuses:new Set(),now:at,legacyBlockReason:"denied"});
  assert.equal(await access("A1"),"level_enrollment_blocked");
  assert.equal(await access("A2"),"");
  assert.equal(await access("A2",paid+4*day),"");
  assert.equal(await access("A2",expiresAtMs),"denied");
});
test("checkout, retry and settlement use the stored amount and never change tuition",async()=>{
  const course=row("B2",{contractStart:"2020-01-01",contractEnd:"2099-01-31"});
  const original={...course},records=new Map([["students/s",{uid:"u",email:"test@example.invalid"}],["students/s/levelEnrollments/german-B2",course]]);
  const db={collection:path=>({path,doc:id=>doc(path+"/"+id)}),runTransaction:async f=>f(tx)};
  function doc(path){return {path,id:path.split("/").pop(),collection:n=>db.collection(path+"/"+n),get:()=>tx.get({path})};}
  const tx={get:async r=>r.path.endsWith("levelEnrollments")?{docs:[{data:()=>course}]}:{data:()=>records.get(r.path)},
    create:(ref,v)=>records.set(ref.path,v),update:(ref,patch)=>{
      const target=records.get(ref.path);
      for(const [key,value] of Object.entries(patch)){
        if(key.startsWith("lowerStudyPasses."))(target.lowerStudyPasses??={})[key.split(".")[1]]=value;
        else target[key]=value;
      }
    }};
  const routes={},admin={firestore:Object.assign(()=>db,{FieldValue:{serverTimestamp:()=>1}})};
  let calls=0;
  const settle=registerLowerStudy({post:(p,handler)=>routes[p]=handler},{
    admin,owner:async()=>doc("students/s"),getAuthedUser:async()=>({uid:"u"}),eligibleProfile:()=>true,accountMayPurchase:async()=>true,
    requireLiveSecret:()=>"fixture",authorizedCheckout:x=>x,fail:m=>{throw Object.assign(Error(m),{status:409});},
    fetchImpl:async(_,opts)=>{calls++;const order=JSON.parse(opts.body);assert.equal(order.amount,70000);
      return {ok:true,json:async()=>({status:true,data:{reference:order.reference,authorization_url:"https://checkout.paystack.com/test"}})};}
  });
  const buy=body=>routes["/billing/lower-study/checkout"]({body},{set(){},status(n){this.code=n;return this;},json(v){return {...v,code:this.code};}});
  const body={...quote([course],"all",Date.now()),choice:"all",confirm:true};
  assert.equal((await buy({...body,amountMinor:1})).code,409);
  const {reference}=await buy(body);
  assert.match(reference,/^FAL-LOWER-/);
  assert.equal((await buy(body)).reference,reference);
  assert.equal(calls,1);
  const data={domain:"live",status:"success",amount:70000,currency:"GHS",reference,paid_at:new Date().toISOString()};
  assert.equal((await settle({...data,currency:"USD"})).status,"rejected");
  assert.equal((await settle({...data,amount:35000})).status,"rejected");
  assert.equal((await settle(data)).status,"paid");
  assert.equal((await settle(data)).status,"paid");
  const {lowerStudyReference,lowerStudyPasses,...rest}=course;
  assert.deepEqual(rest,original);
  assert.deepEqual(Object.keys(lowerStudyPasses),["A1","A2","B1"]);
  assert.equal(quote([course],"all",Date.now()),null);
});

test("selector and API agree across German levels and payment states",async()=>{
  const fs=require("node:fs"),path=require("node:path");
  const source=fs.readFileSync(path.join(__dirname,"../../web/src/utils/levelEnrollmentAccess.js"),"utf8");
  const client=await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"));
  const levels=["A1","A2","B1","B2","C1","C2"];
  for(const [index,level] of levels.entries()){
    for(const prior of [[],[old],[row("A1")],[row("A1",{status:"cancelled"})]]){
      const rows=[row(level),...prior.filter(r=>levels.indexOf(r.level)<index)];
      const ui=client.enrollmentDecision(rows,"german",now);
      const api=enrollmentDecision(rows,"german",now,{selfStudy:true});
      assert.deepEqual(ui.blocked,api.blocked);
      assert.deepEqual(ui.granted,api.granted);
      assert.deepEqual(ui.offer,api.offer);
      assert.ok(ui.granted.includes(level));
      for(const lower of levels.slice(0,index)){
        if(!rows.some(r=>r.level===lower))assert.ok(ui.blocked.includes(lower)&&ui.offer.levels.includes(lower));
      }
    }
  }
});

test("a standalone exam purchase never unlocks the course",()=>{
  const exam={path:"/exam-room/practice",body:{level:"A2"}};
  assert.equal(practiceBlocked(exam,{},[active],now),true);
  assert.equal(practiceBlocked(exam,{},[active],now,["A2"]),false);
  assert.equal(practiceBlocked({...exam,path:"/writing"},{},[active],now,["A2"]),true);
  assert.equal(practiceBlocked(exam,{},[active,row("A2",{status:"cancelled"})],now,["A2"]),true);
});

test("expired B2 with A1 self-study and a separate B1 exam keeps independent entitlements",async()=>{
  const fs=require("node:fs"),vm=require("node:vm");
  const source=fs.readFileSync(require.resolve("./app.js"),"utf8");
  const access=require("./levelEnrollmentAccess");
  const user={uid:"student"},profile={...user,level:"B2",courseEnrollmentPreserved:true};
  const timestamp=Date.now();
  const sponsor=row("B2",{status:"expired",contractEnd:"2024-01-01",contractStart:"2023-01-01",
    lowerStudyPasses:{A1:{reference:"FAL-LOWER-"+"a".repeat(32),startsAtMs:timestamp-day,expiresAtMs:timestamp+day}}});
  const grant={level:"B1",scope:"level",expiresAtMs:timestamp+day};
  const guard=vm.runInNewContext(source.slice(source.indexOf("const limitedPracticePath"),source.indexOf("app.use(enforceTrialPractice);"))+"\nenforceTrialPractice",{
    ...access,getAuthedUser:async()=>user,getFirestoreSafe:()=>({}),findAuthedStudentProfile:async()=>({data:profile,snap:{ref:{}}}),
    enrollmentRows:async()=>[sponsor],activeSelfStudyExtension:()=>false,trialRestriction:async()=>null,
    require:name=>{assert.equal(name,"./mockCommerce");return {activeSubscriptionsFor:async()=>[grant]};}
  });
  async function check(path,level){
    const req={headers:{authorization:"fixture"},path,body:{level}};
    return guard(req,{status:code=>({json:()=>code})},()=>access.practiceMediaBlock(req,user,level,"contract_ended")||200);
  }
  assert.equal(await check("/course-media/a1/audio-url","A1"),200);
  assert.equal(await check("/b1-mock-02/hoeren/questions","B1"),200);
  assert.equal(await check("/course-media/b1/mock-audio-url","B1"),200);
  assert.equal(await check("/mock/practice/review","B1"),200);
  assert.equal(await check("/course-media/b1/audio-url","B1"),403);
  assert.equal(await check("/writing","B1"),403);
  assert.equal(await check("/course-media/b2/audio-url","B2"),403);
  grant.expiresAtMs=timestamp-1;
  assert.equal(await check("/b1-mock-02/hoeren/questions","B1"),403);
});
