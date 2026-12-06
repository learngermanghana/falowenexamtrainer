const {releasePolicy,effectiveEnrollment,canReadCourse,ownerPreview}=require("./professionalCommerce");
test("healthcare chapter is prepared but paid purchases closed by default",()=>{expect(releasePolicy("healthcare-de")).toEqual({publishedChapters:0,preparedChapters:12,priceGhs:499,purchaseAvailable:false});expect(releasePolicy("it-de",{purchaseEnabled:true,contentReviewed:true,publishedChapters:3,priceGhs:499}).purchaseAvailable).toBe(false);});
test("checkout stays closed until full syllabus, media, review and explicit release are ready",()=>{expect(releasePolicy("healthcare-de",{purchaseEnabled:true,priceGhs:499,publishedChapters:3}).purchaseAvailable).toBe(false);expect(releasePolicy("healthcare-de",{purchaseEnabled:true,contentReviewed:true,priceGhs:499,publishedChapters:2}).purchaseAvailable).toBe(false);expect(releasePolicy("healthcare-de",{purchaseEnabled:true,contentReviewed:true,publishedChapters:3}).purchaseAvailable).toBe(false);});
test("unpaid, legacy previews, expired or unverified grants never unlock lessons",()=>{for(const record of [{status:"preview"},{status:"payment_required"},{status:"paid",expiresAtMs:20}]){expect(effectiveEnrollment({courseId:"healthcare-de",...record},11).status).toBe("payment_required");}expect(effectiveEnrollment({courseId:"healthcare-de",status:"paid",expiresAtMs:20,reference:"12345678-1234-1234-1234-123456789abc"},11).status).toBe("paid");expect(effectiveEnrollment({courseId:"it-de",status:"interest"},11).status).toBe("interest");expect(effectiveEnrollment({courseId:"healthcare-de",status:"paid",expiresAtMs:10,reference:"12345678-1234-1234-1234-123456789abc"},11).status).toBe("expired");});

test("all seven industries use the approved fixed GHS amount; config cannot override it",()=>{for(const id of ["healthcare-de","hospitality-de","it-de","engineering-de","business-de","logistics-de","ausbildung-de"]){expect(releasePolicy(id,{priceGhs:1,purchaseEnabled:true}).priceGhs).toBe(499);expect(releasePolicy(id).purchaseAvailable).toBe(false);}});

test("paid lesson access requires matching uid, course and unexpired verified grant",()=>{const grant={uid:"u",courseId:"healthcare-de",status:"paid",expiresAtMs:20,reference:"12345678-1234-1234-1234-123456789abc"};expect(canReadCourse(grant,"u","healthcare-de",10)).toBe(true);expect(canReadCourse(grant,"other","healthcare-de",10)).toBe(false);expect(canReadCourse(grant,"u","it-de",10)).toBe(false);expect(canReadCourse(grant,"u","healthcare-de",20)).toBe(false);expect(canReadCourse({...grant,status:"payment_required"},"u","healthcare-de",10)).toBe(false);});
test("owner preview requires verified owner identity",()=>{expect(ownerPreview({email:"moxflex@gmail.com",email_verified:true})).toBe(true);expect(ownerPreview({email:"moxflex@gmail.com",email_verified:false})).toBe(false);expect(ownerPreview({email:"other@example.com",email_verified:true})).toBe(false);});

const {processProfessionalWebhook}=require("./professionalCommerce");
function commerceFixture(){
 const ref="12345678-1234-1234-1234-123456789abc",uid="student",courseId="healthcare-de";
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

test("pausing new sales preserves published course access for paying students",()=>{const complete={syllabus:["Chapter"],chapters:[{lecture:{url:"https://example.com/l"},tasks:[{audioUrl:"https://example.com/a"}]}]};expect(releasePolicy("healthcare-de",{contentReviewed:true,purchaseEnabled:false},complete)).toMatchObject({publishedChapters:1,purchaseAvailable:false});expect(releasePolicy("healthcare-de",{contentReviewed:true,purchaseEnabled:true},complete).purchaseAvailable).toBe(true);expect(releasePolicy("healthcare-de",{purchaseEnabled:true},complete).publishedChapters).toBe(0);});
test("a second confirmed charge during active access is recorded for review instead of silently extending access",async()=>{const {admin,data,records,orders,enrollment}=commerceFixture();const original={uid:"student",courseId:"healthcare-de",status:"paid",reference:"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",expiresAtMs:Date.parse(data.paid_at)+86400000};records.set(enrollment,original);expect(await processProfessionalWebhook({admin,data})).toEqual({status:"duplicate_charge_review"});expect(records.get(enrollment)).toEqual(original);expect(records.get(orders).status).toBe("duplicate_charge_review");expect(await processProfessionalWebhook({admin,data})).toEqual({status:"duplicate_charge_review"});});

test("professional release needs lecture and listening, never a podcast",()=>{const flags={contentReviewed:true,purchaseEnabled:true};const lesson={lecture:{url:"https://example.com/lecture"},tasks:[{audioUrl:"https://example.com/listening"}]};const course={syllabus:["Chapter"],chapters:[lesson]};expect(releasePolicy("healthcare-de",flags,course).purchaseAvailable).toBe(true);expect(releasePolicy("healthcare-de",flags,{...course,chapters:[{...lesson,lecture:{url:""}}]}).purchaseAvailable).toBe(false);expect(releasePolicy("healthcare-de",flags,{...course,chapters:[{...lesson,tasks:[{audioUrl:""}]}]}).purchaseAvailable).toBe(false);expect(releasePolicy("healthcare-de",{...flags,contentReviewed:false},course).purchaseAvailable).toBe(false);});
