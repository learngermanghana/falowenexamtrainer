const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {signature,candidate,fields,listIndexes}=require("./deployFirestoreIndexes.cjs");
const cfg=JSON.parse(fs.readFileSync(path.resolve(__dirname,"../firestore.indexes.json"),"utf8"));
test("Both speaking review query index declarations are reconciled",()=>{
  const idx=cfg.indexes.filter(x=>x.collectionGroup==="liveSpeakExamResults");
  assert.ok(idx.some(x=>fields(x).map(f=>f[0]).join(",")==="uid,source,createdAt"));
  assert.ok(idx.some(x=>fields(x).map(f=>f[0]).join(",")==="uid,source,level,createdAt"));
  for(const x of idx){
    const body=candidate(x);
    assert.equal(body.queryScope,"COLLECTION");
    assert.equal(body.fields.at(-1).order,"DESCENDING");
    assert.deepEqual(JSON.parse(signature(x))[1],fields(x));
  }
});
test("Firestore-generated __name__ field does not create duplicate indexes",()=>{
  const index=cfg.indexes[0],sig=signature(index);
  const server={...index,fields:[...index.fields,{fieldPath:"__name__",order:"DESCENDING"}],state:"READY"};
  assert.equal(signature(server),sig);
});

test("Firestore list requests omit unsupported pageSize and follow returned tokens",async()=>{
 const url="https://firestore.googleapis.com/v1/projects/test/databases/(default)/collectionGroups/lessons/indexes";
 const calls=[];
 const client={request:async request=>{
  calls.push(request);
  assert.equal(request.method,"GET");
  assert.ok(!new URL(request.url).searchParams.has("pageSize"));
  assert.equal(request.params,undefined);
  return calls.length===1?{data:{indexes:[{name:"first"}],nextPageToken:"a+b /"}}:{data:{indexes:[{name:"second"}]}};
 }};
 assert.deepEqual(await listIndexes(client,url),[{name:"first"},{name:"second"}]);
 assert.deepEqual(calls,[{url,method:"GET"},{url:url+"?pageToken=a%2Bb%20%2F",method:"GET"}]);
});
test("Scoped index provisioners use the tested list helper",()=>{
 for(const file of ["deploySpeakingIndexes.cjs","deploySwahiliIndexes.cjs"]){
  const source=fs.readFileSync(path.join(__dirname,file),"utf8");
  assert.match(source,/await listIndexes\(auth,url\)/);
  assert.doesNotMatch(source,/pageSize\s*:/);
 }
});
