const {releasePolicy,effectiveEnrollment,canReadCourse,ownerPreview}=require("./professionalCommerce");
test("unpaid, legacy previews, expired or unverified grants never unlock lessons",()=>{for(const record of [{status:"preview"},{status:"payment_required"},{status:"paid",expiresAtMs:20}]){expect(effectiveEnrollment({courseId:"healthcare-de",...record},11).status).toBe("payment_required");}expect(effectiveEnrollment({courseId:"healthcare-de",status:"paid",expiresAtMs:20,reference:"12345678-1234-1234-1234-123456789abc"},11).status).toBe("paid");expect(effectiveEnrollment({courseId:"it-de",status:"interest"},11).status).toBe("payment_required");expect(effectiveEnrollment({courseId:"healthcare-de",status:"paid",expiresAtMs:10,reference:"12345678-1234-1234-1234-123456789abc"},11).status).toBe("expired");});


test("paid lesson access requires matching uid, course and unexpired verified grant",()=>{const grant={uid:"u",courseId:"healthcare-de",status:"paid",expiresAtMs:20,reference:"12345678-1234-1234-1234-123456789abc"};expect(canReadCourse(grant,"u","healthcare-de",10)).toBe(true);expect(canReadCourse(grant,"other","healthcare-de",10)).toBe(false);expect(canReadCourse(grant,"u","it-de",10)).toBe(false);expect(canReadCourse(grant,"u","healthcare-de",20)).toBe(false);expect(canReadCourse({...grant,status:"payment_required"},"u","healthcare-de",10)).toBe(false);});
test("owner preview requires verified owner identity",()=>{expect(ownerPreview({email:"moxflex@gmail.com",email_verified:true})).toBe(true);expect(ownerPreview({email:"moxflex@gmail.com",email_verified:false})).toBe(false);expect(ownerPreview({email:"other@example.com",email_verified:true})).toBe(false);});

const {processProfessionalWebhook}=require("./professionalCommerce");
function commerceFixture(courseId="healthcare-de"){
 const ref="12345678-1234-1234-1234-123456789abc",uid="student";
 const orders="professionalOrders/"+ref,enrollment="professionalEnrollments/"+uid+"/courses/"+courseId;
 const records=new Map([[orders,{reference:ref,uid,courseId,email:"student@example.com",amount:49900,currency:"GHS",status:"pending"}]]);
 const document=path=>({path,collection:name=>collection(path+"/"+name)});
 const collection=path=>({doc:id=>document(path+"/"+id)});
 const db={collection,runTransaction:async fn=>{const writes=[];const result=await fn({get:async ref=>({data:()=>records.get(ref.path)}),set:(ref,data)=>writes.push(()=>records.set(ref.path,{...records.get(ref.path),...data})),update:(ref,data)=>writes.push(()=>records.set(ref.path,{...records.get(ref.path),...data}))});writes.forEach(write=>write());return result;}};
 const firestore=()=>db;firestore.FieldValue={serverTimestamp:()=>0};
 const data={reference:ref,amount:49900,currency:"GHS",status:"success",customer:{email:"student@example.com"},metadata:{productType:"professional_course",uid,courseId},paid_at:"2026-12-06T12:00:00Z"};
 return {admin:{firestore},data,records,orders,enrollment};
}
test("verified payment grants 365 days only once across webhook and return verification",async()=>{
 const {admin,data,records,orders,enrollment}=commerceFixture();
 expect(await processProfessionalWebhook({admin,data})).toEqual({status:"synced"});
 const expires=Date.parse(data.paid_at)+365*86400000;
 expect(records.get(enrollment)).toMatchObject({status:"paid",expiresAtMs:expires,uid:"student",reference:data.reference});
 expect(records.get(orders).status).toBe("paid");
 expect(await processProfessionalWebhook({admin,data})).toEqual({status:"duplicate"});
 expect(records.get(enrollment).expiresAtMs).toBe(expires);
});
test("wrong amount, currency, identity, product or unsuccessful payment cannot activate",async()=>{
 for(const patch of [{amount:1},{currency:"USD"},{status:"failed"},{customer:{email:"other@example.com"}},{metadata:{productType:"mock_package",uid:"student",courseId:"healthcare-de"}},{metadata:{productType:"professional_course",uid:"other",courseId:"healthcare-de"}}]){
  const {admin,data,records,enrollment}=commerceFixture();
  expect(await processProfessionalWebhook({admin,data:{...data,...patch}})).toEqual({status:"rejected"});
  expect(records.has(enrollment)).toBe(false);
 }
});
test("a deleted or deleting account cannot be reactivated by late payment",async()=>{
 const {admin,data,records,enrollment}=commerceFixture();records.set("accountDeletionRequests/student",{status:"pending"});
 expect(await processProfessionalWebhook({admin,data})).toEqual({status:"rejected"});
 expect(records.has(enrollment)).toBe(false);
});

test("a second confirmed charge during active access is recorded for review instead of silently extending access",async()=>{const {admin,data,records,orders,enrollment}=commerceFixture();const original={uid:"student",courseId:"healthcare-de",status:"paid",reference:"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",expiresAtMs:Date.parse(data.paid_at)+86400000};records.set(enrollment,original);expect(await processProfessionalWebhook({admin,data})).toEqual({status:"duplicate_charge_review"});expect(records.get(enrollment)).toEqual(original);expect(records.get(orders).status).toBe("duplicate_charge_review");expect(await processProfessionalWebhook({admin,data})).toEqual({status:"duplicate_charge_review"});});


const healthcare=require("./professionalContent.json").courses.find(c=>c.id==="healthcare-de");
test("Healthcare can launch with two recorded lessons and complete written chapters",()=>{expect(releasePolicy("healthcare-de")).toEqual({publishedChapters:12,preparedChapters:12,priceGhs:499,purchaseAvailable:true});expect(releasePolicy("healthcare-de",{purchaseEnabled:false})).toMatchObject({publishedChapters:12,purchaseAvailable:false});expect(releasePolicy("healthcare-de",{contentReviewed:false}).publishedChapters).toBe(0);expect(releasePolicy("healthcare-de",{publicationEnabled:false}).publishedChapters).toBe(0);});
test("all seven industries retain fixed price and allow paid access",()=>{for(const id of ["healthcare-de","hospitality-de","it-de","engineering-de","business-de","logistics-de","ausbildung-de"]){expect(releasePolicy(id,{priceGhs:1,purchaseEnabled:true}).priceGhs).toBe(499);expect(releasePolicy(id,{purchaseEnabled:true,contentReviewed:true}).purchaseAvailable).toBe(true);}});
test("Healthcare launch blocks incomplete written content or assessment",()=>{for(const mutate of [c=>c.chapters.pop(),c=>{c.chapters[1].tasks[0].speaking.turns=[];},c=>{c.chapters[2].tasks[0].situation="";},c=>{c.chapters[3].lecture.notes=[];},c=>{c.chapters[5].tasks.pop();},c=>{delete c.finalAssessment;}]){const copy=JSON.parse(JSON.stringify(healthcare));mutate(copy);expect(releasePolicy("healthcare-de",{purchaseEnabled:true},copy).purchaseAvailable).toBe(false);}});
test("optional later videos do not change enrollment readiness",()=>{const copy=JSON.parse(JSON.stringify(healthcare));copy.chapters[2].lecture.url="https://example.com/lecture";expect(releasePolicy("healthcare-de",{},copy).purchaseAvailable).toBe(true);});

test.each(["healthcare-de","hospitality-de","it-de","engineering-de","business-de","logistics-de","ausbildung-de"])("payment for %s grants only that industry",async id=>{
 const {admin,data,records,enrollment}=commerceFixture(id);
 expect(await processProfessionalWebhook({admin,data:{...data,metadata:{...data.metadata,courseId:"unknown-de"}}})).toEqual({status:"rejected"});
 expect(await processProfessionalWebhook({admin,data})).toEqual({status:"synced"});
 const grant=records.get(enrollment);
 expect(canReadCourse(grant,"student",id,Date.parse(data.paid_at))).toBe(true);
 expect(canReadCourse(grant,"student",id==="it-de"?"hospitality-de":"it-de",Date.parse(data.paid_at))).toBe(false);
 expect(await processProfessionalWebhook({admin,data})).toEqual({status:"duplicate"});
 expect(releasePolicy(id,{purchaseEnabled:false}).purchaseAvailable).toBe(false);
});

test("videos are optional across all industries, including initial chapters",()=>{for(const course of require("./professionalContent.json").courses){const copy=JSON.parse(JSON.stringify(course));for(const ch of copy.chapters){ch.lecture.url="";delete ch.lecture.youtubeId;}expect(releasePolicy(copy.id,{},copy).purchaseAvailable).toBe(true);expect(releasePolicy(copy.id,{},copy).publishedChapters).toBe(copy.chapters.length);copy.chapters[0].lecture.notes=[];expect(releasePolicy(copy.id,{},copy).purchaseAvailable).toBe(false);}});
