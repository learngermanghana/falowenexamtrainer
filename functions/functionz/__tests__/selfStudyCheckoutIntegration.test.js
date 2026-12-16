const crypto = require("node:crypto");
const http = require("node:http");
const { practiceBlocked, blockedEnrollmentLevels } = require("../levelEnrollmentAccess");

const mockRows = new Map();
const mockWrites = [];
const uid="synthetic-paid-learner", studentId="synthetic-student", courseId="german-C1";
const path="students/"+studentId+"/levelEnrollments/"+courseId;
const learner={uid,email:"extension-test@example.invalid",status:"paid",program:"german",level:"C1",contractEnd:"2026-12-14",className:"Synthetic C1"};
const enrollment={studentId,program:"german",level:"C1",status:"completed",accessType:"paid",tuitionFee:3000,paid:3000,balanceDue:0,contractStart:"2026-05-15",contractEnd:"2026-12-14",className:"Synthetic C1"};
const now=Date.parse("2026-12-16T14:00:00.000Z");
const secret="sk_live_Q";
function mockDatabase(){
 const doc=path=>({path,id:path.split("/").pop(),collection:name=>collection(path+"/"+name),get:async()=>snap(path)});
 const snap=path=>({exists:mockRows.has(path),ref:doc(path),id:path.split("/").pop(),data:()=>mockRows.get(path)});
 const query=(folder,filter=()=>true,max=Infinity)=>({
  doc:id=>doc(folder+"/"+id),
  where:(field,op,value)=>{if(op!=="==")throw Error("Unexpected fixture query");return query(folder,row=>filter(row)&&row[field]===value,max);},
  limit:n=>query(folder,filter,n),
  get:async()=>{const prefix=folder+"/";const docs=[...mockRows.keys()].filter(k=>k.startsWith(prefix)&&!k.slice(prefix.length).includes("/")&&filter(mockRows.get(k))).slice(0,max).map(snap);return {size:docs.length,empty:!docs.length,docs};}
 });
 const collection=name=>query(name);
 return {collection,runTransaction:async run=>{
  const updates=[];
  const result=await run({get:ref=>ref.get(),create:(ref,value)=>{
   if(mockRows.has(ref.path))throw Error("Fixture duplicate");updates.push([ref.path,value]);
  },update:(ref,value)=>updates.push([ref.path,{...mockRows.get(ref.path),...value}])});
  for(const [key,value] of updates){mockRows.set(key,value);mockWrites.push(key);}
  return result;
 }};
}
jest.mock("firebase-admin",()=>({
 auth:()=>({verifyIdToken:async token=>{
  if(token==="learner")return {uid:"synthetic-paid-learner",email:"extension-test@example.invalid"};
  if(token==="other")return {uid:"another-learner",email:"another@example.invalid"};
  throw Error("Fixture invalid token");
 }}),
 firestore:Object.assign(()=>mockDatabase(),{FieldValue:{serverTimestamp:()=>"fixture-time"}}),
}));
jest.mock("../app",()=>(req,res)=>res.status(404).json({error:"legacy stub"}));
jest.mock("../studentsSheet",()=>({appendStudentToStudentsSheetSafely:jest.fn()}));
jest.mock("../scoresSheet",()=>({getScoresForStudent:jest.fn()}));
jest.mock("../routes/scoresSummaryCoursePlan",()=>({getCanonicalTutorAssignmentSet:jest.fn()}));

let server,port,app,spy,previous,originalFetch;
function request(url,{method="POST",body={},auth="learner",signature}={}){
 const payload=method==="GET"?undefined:JSON.stringify(body);
 return new Promise((done,reject)=>{
  const req=http.request({hostname:"127.0.0.1",port,path:url,method,headers:{
   ...(auth?{authorization:"Bearer "+auth}:{}),
   ...(signature?{"x-paystack-signature":signature}:{}),
   ...(payload?{"content-type":"application/json","content-length":Buffer.byteLength(payload)}:{}),
  }},res=>{let raw="";res.setEncoding("utf8");res.on("data",part=>raw+=part);res.on("end",()=>done({status:res.statusCode,body:JSON.parse(raw)}));});
  req.on("error",reject);req.end(payload);
 });
}
const base="/billing/self-study-extension";
const payment=(reference,amount=35000)=>({event:"charge.success",data:{reference,amount,domain:"live",currency:"GHS",status:"success",paid_at:new Date(now).toISOString(),metadata:{purpose:"self_study_extension"}}});
const sign=body=>crypto.createHmac("sha512",secret).update(JSON.stringify(body)).digest("hex");

beforeEach(async()=>{
 mockRows.clear();mockWrites.length=0;
 mockRows.set("students/"+studentId,learner);mockRows.set(path,enrollment);
 mockRows.set("students/another",{uid:"another-learner",status:"paid"});
 previous={secret:process.env.PAYSTACK_SECRET,flag:process.env.SELF_STUDY_EXTENSION_CHECKOUT_ENABLED};originalFetch=global.fetch;
 process.env.PAYSTACK_SECRET=secret;process.env.SELF_STUDY_EXTENSION_CHECKOUT_ENABLED="true";
 jest.useFakeTimers({doNotFake:["setImmediate","clearImmediate","nextTick","setTimeout","clearTimeout"]});jest.setSystemTime(now);
 spy=jest.fn(async(url,args)=>{
  if(args.headers.Authorization!=="Bearer "+secret)throw Error("Unexpected fixture provider key");
  if(url.startsWith("https://api.paystack.co/transaction/verify/")) {
   const reference=url.split("/").pop();
   return {ok:true,status:200,json:async()=>({status:true,data:payment(reference).data})};
  }
  if(url!=="https://api.paystack.co/transaction/initialize")throw Error("Unexpected fixture provider request");
  const body=JSON.parse(args.body);
  expect(body.amount).toBe(35000);expect(body.currency).toBe("GHS");
  expect(body.metadata.purpose).toBe("self_study_extension");
  expect(body.callback_url).toContain("extensionRef="+body.reference);
  return {ok:true,status:200,json:async()=>({status:true,data:{reference:body.reference,authorization_url:"https://checkout.paystack.com/fixture-only"}})};
 });
 global.fetch=spy;
 jest.resetModules();
 app=require("../paymentAwareApp");
 server=http.createServer(app);
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 port=server.address().port;
});
afterEach(async()=>{
 if(server) await new Promise(resolve=>server.close(resolve));
 jest.useRealTimers();
 global.fetch=originalFetch;
 for(const [key,value] of [["PAYSTACK_SECRET",previous.secret],["SELF_STUDY_EXTENSION_CHECKOUT_ENABLED",previous.flag]]){
  if(value===undefined)delete process.env[key];else process.env[key]=value;
 }
});

test("quote, one checkout, signed webhook without browser return, exact access and replay",async()=>{
 const q=await request(base+"/quote/"+courseId,{method:"GET"});
 expect(q).toEqual({status:200,body:{ok:true,amountGhs:350,durationDays:30}});
 const params={body:{enrollmentId:courseId,confirm:true,amount:1}};
 const first=await request(base+"/checkout",params);
 expect(first.status).toBe(200);
 const ref=first.body.reference;
 expect((await request(base+"/checkout",params)).body.reference).toBe(ref);
 expect(spy).toHaveBeenCalledTimes(1);
 expect(mockRows.get(path).selfStudyExtension).toBeUndefined();
 const original=mockRows.get(path);
 const evt=payment(ref);
 expect((await request("/paystack/webhook",{body:evt,auth:null,signature:"bad"})).status).toBe(401);
 const testEvent=payment(ref);testEvent.data.domain="test";
 const noDomain=payment(ref);delete noDomain.data.domain;
 for(const wrongMode of [testEvent,noDomain]){
  expect((await request("/paystack/webhook",{body:wrongMode,auth:null,signature:sign(wrongMode)})).status).toBe(400);
 }
 const wrong=payment(ref,34999);
 expect((await request("/paystack/webhook",{body:wrong,auth:null,signature:sign(wrong)})).status).toBe(400);
 expect(mockRows.get(path)).toEqual(original);
 expect((await request("/paystack/webhook",{body:evt,auth:null,signature:sign(evt)})).body.status).toBe("paid");
 const granted=mockRows.get(path),term=granted.selfStudyExtension;
 expect(term.expiresAtMs-now).toBe(30*86400000);
 expect({...granted,selfStudyExtension:undefined}).toEqual({...original,selfStudyExtension:undefined});
 expect(mockRows.get("students/"+studentId)).toEqual(learner);
 expect(mockWrites.every(key=>key===path||key.startsWith("selfStudyExtensionOrders/"))).toBe(true);
 expect(practiceBlocked({path:"/exam-room/writing",body:{level:"C1"}},learner,[granted],now)).toBe(false);
 expect(practiceBlocked({path:"/exam-room/writing",body:{level:"B2"}},learner,[granted],now)).toBe(true);
 expect(blockedEnrollmentLevels([granted],"german",now)).toContain("C1");
 expect(practiceBlocked({path:"/exam-room/writing",body:{level:"C1"}},learner,[granted],term.expiresAtMs)).toBe(true);
 const count=mockWrites.length;
 await request("/paystack/webhook",{body:evt,auth:null,signature:sign(evt)});
 expect(mockWrites).toHaveLength(count);
 expect((await request(base+"/verify",{body:{reference:ref},auth:"other"})).status).toBe(404);
});

test("feature off and incorrect course eligibility never hit checkout",async()=>{
 delete process.env.SELF_STUDY_EXTENSION_CHECKOUT_ENABLED;
 expect((await request(base+"/checkout",{body:{enrollmentId:courseId,confirm:true}})).status).toBe(503);
 process.env.SELF_STUDY_EXTENSION_CHECKOUT_ENABLED="true";
 mockRows.set(path,{...enrollment,paid:1500,balanceDue:1500});
 expect((await request(base+"/checkout",{body:{enrollmentId:courseId,confirm:true}})).status).toBe(409);
 expect(spy).not.toHaveBeenCalled();
 expect(mockWrites).toHaveLength(0);
});

test("a test key cannot offer or initialize a checkout even when the feature is enabled",async()=>{
 process.env.PAYSTACK_SECRET="sk_test_Q";
 expect((await request(base+"/quote/"+courseId,{method:"GET"})).status).toBe(503);
 expect((await request(base+"/checkout",{body:{enrollmentId:courseId,confirm:true}})).status).toBe(503);
 expect(spy).not.toHaveBeenCalled();
 expect(mockWrites).toHaveLength(0);
});

test("verified return rejects a test transaction and settles a live payment even after new checkout is paused",async()=>{
 const checkout=await request(base+"/checkout",{body:{enrollmentId:courseId,confirm:true}});
 expect(checkout.status).toBe(200);
 const reference=checkout.body.reference;
 delete process.env.SELF_STUDY_EXTENSION_CHECKOUT_ENABLED;
 const bad=payment(reference).data;bad.domain="test";
 spy.mockResolvedValueOnce({ok:true,status:200,json:async()=>({status:true,data:bad})});
 expect((await request(base+"/verify",{body:{reference}})).status).toBe(502);
 expect(mockRows.get(path).selfStudyExtension).toBeUndefined();
 const r=await request(base+"/verify",{body:{reference}});
 expect(r).toEqual({status:200,body:{ok:true,status:"paid",expiresAtMs:now+30*86400000}});
 expect(mockRows.get(path).selfStudyExtension.reference).toBe(reference);
 await request(base+"/verify",{body:{reference}});
 expect(spy).toHaveBeenCalledTimes(3);
});
