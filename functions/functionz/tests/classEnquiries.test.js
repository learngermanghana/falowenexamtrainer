const {classEnquiry,allowedLanguages}=require("../../../server/classEnquiries.cjs");
const valid={name:"Example Learner",email:"EXAMPLE@example.com",phone:"+233201234567",consentToContact:true,language:"swahili",classSlug:"swahili-a1",className:"Kiswahili A1",level:"A1",requestId:"12345678-1234-1234-1234-123456789012"};
test("validates bilingual class leads and never accepts a non-consented submission",()=>{
 expect(classEnquiry(valid)).toMatchObject({name:"Example Learner",email:"example@example.com",number:"+233201234567",language:"swahili",source:"classes-brochure",status:"new_lead",consentToContact:true});
 expect(()=>classEnquiry({...valid,consentToContact:false})).toThrow();
 expect(()=>classEnquiry({...valid,phone:"0201234567"})).toThrow();
 expect(()=>classEnquiry({...valid,website:"spam"})).toThrow();
 expect(()=>classEnquiry({...valid,language:"other"})).toThrow();
});

test("staff lead permissions require a valid, non-revoked token and language scope", async()=>{
 const verify=jest.fn().mockResolvedValue({staff:true,staffPages:["leads"],staffLanguages:["swahili","other"]});
 const req={headers:{authorization:"Bearer test-token"}};
 await expect(allowedLanguages(req,verify)).resolves.toEqual(["swahili"]);
 expect(verify).toHaveBeenCalledWith("test-token",true);
 await expect(allowedLanguages({headers:{}},verify)).rejects.toMatchObject({status:401});
 await expect(allowedLanguages(req,async()=>{throw Error("revoked");})).rejects.toMatchObject({status:401});
 await expect(allowedLanguages(req,async()=>({staff:true,staffPages:[],staffLanguages:["german"]}))).rejects.toMatchObject({status:403});
 await expect(allowedLanguages(req,async()=>({admin:true}))).resolves.toEqual(["german","swahili"]);
});
