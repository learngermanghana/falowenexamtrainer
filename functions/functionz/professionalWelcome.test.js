const {buildProfessionalWelcome,sendProfessionalWelcome}=require("./professionalWelcome");
const {adminAllowed}=require("./professionalAdmin");
test("welcome email links only the purchased course and states expiry",()=>{
 const mail=buildProfessionalWelcome({course:{id:"it-de",title:"Deutsch für IT-Berufe"},expiresAtMs:Date.UTC(2027,11,7)});
 expect(mail.text).toContain("/campus/professional/it/home");
 expect(mail.text).toContain("2027-12-07");
 expect(mail.text).toContain("Your payment is verified");
});
test("admin enrolment access requires verified admin claim",()=>{
 expect(adminAllowed({role:"student"})).toBe(false);
 expect(adminAllowed({role:"staff"})).toBe(false);
 expect(adminAllowed({role:"admin"})).toBe(true);
 expect(adminAllowed({admin:true})).toBe(true);
});
test("invalid reference never reads or sends",async()=>{
 const firestore=jest.fn(),fetchImpl=jest.fn();
 expect(await sendProfessionalWelcome({admin:{firestore},reference:"invalid",fetchImpl})).toBe("not_eligible");
 expect(firestore).not.toHaveBeenCalled();expect(fetchImpl).not.toHaveBeenCalled();
});

test("verified welcome uses the same id on retries and does not send when already delivered",async()=>{
 const reference="12345678-1234-1234-1234-123456789abc",uid="learner",courseId="it-de";
 const order={uid,courseId,email:"learner@example.com",status:"paid",welcomeStatus:"pending",currency:"GHS",amount:49900,paidAtMs:Date.now()-1000};
 const grant={uid,courseId,reference,status:"paid",expiresAtMs:Date.now()+86400000};
 const data={["professionalOrders/"+reference]:order,["professionalEnrollments/"+uid+"/courses/"+courseId]:grant};
 const doc=path=>({path,get:async()=>({data:()=>data[path]}),collection:name=>collection(path+"/"+name)});
 const collection=path=>({doc:id=>doc(path+"/"+id)});
 const firestore=()=>({collection,runTransaction:async fn=>fn({get:ref=>ref.get(),update:(ref,patch)=>Object.assign(data[ref.path],patch)})});
 firestore.FieldValue={serverTimestamp:()=>0};
 const admin={firestore,auth:()=>({getUser:async()=>({email:order.email})})};
 const courseFor=()=>({id:courseId,title:"Deutsch für IT-Berufe"});
 const fetchImpl=jest.fn().mockResolvedValueOnce({ok:false,json:async()=>({ok:false})}).mockResolvedValueOnce({ok:true,json:async()=>({ok:true,sent:true})});
 const env={LEVEL_ENROLLMENT_SYNC_URL:"https://script.google.com/macros/s/example/exec",LEVEL_ENROLLMENT_SYNC_SECRET:"test"};
 const args={admin,reference,courseFor,fetchImpl,env};
 expect(await sendProfessionalWelcome(args)).toBe("failed");
 expect(await sendProfessionalWelcome(args)).toBe("sent");
 expect(await sendProfessionalWelcome(args)).toBe("sent");
 expect(fetchImpl).toHaveBeenCalledTimes(2);
 expect(JSON.parse(fetchImpl.mock.calls[0][1].body).id).toBe(JSON.parse(fetchImpl.mock.calls[1][1].body).id);
 const payload=JSON.parse(fetchImpl.mock.calls[1][1].body);
 expect(payload.action).toBe("professionalWelcome");
 expect(payload.secret).toBe(env.LEVEL_ENROLLMENT_SYNC_SECRET);
 expect(payload).not.toHaveProperty("token");
 expect(fetchImpl.mock.calls[1][0]).toBe(env.LEVEL_ENROLLMENT_SYNC_URL);
 expect(payload.enrolment).toEqual({reference,uid,courseId,status:"paid",currency:"GHS",amountMinor:49900,paidAtMs:order.paidAtMs,expiresAtMs:grant.expiresAtMs});
});
