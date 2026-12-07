const {makeState,readState,allowsStudentLogin}=require("../linkedinAuth");
const crypto=require("node:crypto");
const proof="a".repeat(64), hash=crypto.createHash("sha256").update(proof).digest("hex");
test("OAuth state is bound to the browser proof, mode and existing UID",()=>{
 const state=makeState("link","existing-uid",hash,"secret");
 expect(readState(state,proof,"secret")).toMatchObject({mode:"link",uidHash:crypto.createHash("sha256").update("existing-uid").digest("hex"),proofHash:hash});
 expect(()=>readState(state,"b".repeat(64),"secret")).toThrow();
 expect(()=>readState(state+"x",proof,"secret")).toThrow();
 expect(()=>readState(state,proof,"other")).toThrow();
});
test("expired OAuth state is rejected",()=>{
 const now=jest.spyOn(Date,"now").mockReturnValue(1000);
 try{const state=makeState("login",null,hash,"secret");now.mockReturnValue(601001);expect(()=>readState(state,proof,"secret")).toThrow();}finally{now.mockRestore();}
});

test("LinkedIn cannot bypass existing student status or legacy contract and payment restrictions",()=>{
 const now=Date.parse("2026-12-07T00:00:00Z");
 expect(allowsStudentLogin({status:"Expired"},true,now)).toBe(false);
 expect(allowsStudentLogin({status:"active",contractEnd:"2026-12-06"},false,now)).toBe(false);
 expect(allowsStudentLogin({status:"active",paymentStatus:"overdue"},false,now)).toBe(false);
 expect(allowsStudentLogin({status:"active",paymentStatus:"paid",contractEnd:"2027-01-01"},false,now)).toBe(true);
 expect(allowsStudentLogin({status:"active",contractEnd:"2026-12-06"},true,now)).toBe(true);
});
