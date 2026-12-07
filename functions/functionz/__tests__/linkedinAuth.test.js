const {makeState,readState,allowsStudentLogin,registerLinkedInRoutes}=require("../linkedinAuth");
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

test("existing LinkedIn credentials are sufficient without extra feature flags; missing credentials fail closed",async()=>{
 const keys=["LINKEDIN_CLIENT_ID","LINKEDIN_CLIENT_SECRET","LINKEDIN_REDIRECT_URI","LINKEDIN_LOGIN_ENABLED","REACT_APP_LINKEDIN_LOGIN_ENABLED"];
 const saved=Object.fromEntries(keys.map(key=>[key,process.env[key]]));
 try{
  for(const key of keys)delete process.env[key];
  const routes={};
  registerLinkedInRoutes({get:(path,fn)=>routes[path]=fn,post:(path,fn)=>routes[path]=fn},{});
  const makeRes=()=>({code:200,set:()=>{},status(code){this.code=code;return this;},json(value){this.body=value;return this;}});
  const request={body:{mode:"login",proofHash:hash}};
  const missing=makeRes();await routes["/auth/linkedin/start"](request,missing);
  expect(missing.code).toBe(503);
  process.env.LINKEDIN_CLIENT_ID="test-client";process.env.LINKEDIN_CLIENT_SECRET="test-secret";
  const ready=makeRes();await routes["/auth/linkedin/start"](request,ready);
  expect(ready.code).toBe(200);
  expect(new URL(ready.body.url).searchParams.get("redirect_uri")).toBe("https://falowen.app/api/auth/linkedin/callback");
  process.env.LINKEDIN_REDIRECT_URI="https://wrong.example/callback";
  const mismatch=makeRes();await routes["/auth/linkedin/start"](request,mismatch);
  expect(mismatch.code).toBe(503);
 }finally{for(const key of keys){if(saved[key]===undefined)delete process.env[key];else process.env[key]=saved[key];}}
});
