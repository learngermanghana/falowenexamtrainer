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
