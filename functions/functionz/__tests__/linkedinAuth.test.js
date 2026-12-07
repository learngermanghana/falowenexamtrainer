const {makeState,readState}=require("../linkedinAuth");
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
