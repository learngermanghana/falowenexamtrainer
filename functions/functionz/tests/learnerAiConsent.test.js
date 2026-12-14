const api = require("../learnerAiConsent");
const fs = require("node:fs");
const assert = require("node:assert/strict");

test("all configured AI endpoints have permission checks", () => {
  const source = fs.readFileSync(require.resolve("../app"),"utf8");
  let route;
  for (const line of source.split("\n")) {
    const match = line.match(/app\.(get|post)\("([^"]+)"/);
    if (match) route = match[2];
    if (line.includes("if (!ensureOpenAIConfigured(res))")) expect(api.routes.has(route)).toBe(true);
  }
});

test("grant is bound to the caller and withdrawal applies on the next request", async () => {
  const records = new Map();
const db = {collection:()=>({doc:uid=>({get:async()=>({data:()=>records.get(uid)}),set:async data=>records.set(uid,data)})})};
let handler, guard;
api.register({get:(path,h)=>{handler=h},post:(path,h)=>{handler=h},use:h=>{guard=h}},async req=>({uid:req.uid}),()=>db,()=>42);
const response = ()=>({set(){},status(n){this.code=n;return this},json(x){this.body=x}});

 for(const choice of [undefined,false,true,false]){
   const res=response();
   await handler({uid:"alice",method: choice===undefined?"GET":"POST",body:{allowed:choice,version:1,uid:"bob"}},res);
   assert.equal(res.body.allowed,choice??null);
   for(const path of api.routes){
     for(const uid of ["alice","bob"]){
       let passed=false;
       await guard({uid,path},response(),()=>{passed=true});
       assert.equal(passed,uid==="alice"&&choice===true);
     }
   }
 }
 const bad=response();
 await handler({uid:"bob",method:"POST",body:{allowed:"true",version:1}},bad);
 assert.equal(bad.code,400);
 assert.equal(await api.allowed(db,"bob"),false);

});
