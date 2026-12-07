const { academicallyRevoke, publishCredential, getOwnedCredential, revokeCredential, registerCredentialRoutes } = require("../credentials");

function database() {
  const rows = new Map();
  const db = { collection: name => ({doc: id => ({ key: name + "/" + id, get: async () => ({data: () => rows.get(name + "/" + id)}) })}),
    runTransaction: async fn => fn({
      get: ref => ref.get(),
      create: (ref, data) => { if (rows.has(ref.key)) throw Error("already exists"); rows.set(ref.key,data); },
      set: (ref,data) => rows.set(ref.key,data),
      update: (ref,data) => rows.set(ref.key,{...rows.get(ref.key),...data}),
    }) };
  return db;
}
const course = {programmeId:"professional",courseId:"it-1",courseTitle:"Deutsch für IT-Berufe"};
test("consent is mandatory, course identity is generic and publication is idempotent", async () => {
  const db = database();
  await expect(publishCredential(db,"uid-a",course,{})).rejects.toThrow();
  const first = await publishCredential(db,"uid-a",course,{consent:true,studentName:"A"});
  const second = await publishCredential(db,"uid-a",course,{consent:true});
  expect(first).toEqual(second);
  expect(first).toMatchObject({courseTitle:course.courseTitle,verified:true,studentName:"A"});
  expect(first).not.toHaveProperty("ownerUid");
  expect(await getOwnedCredential(db,"uid-b",course.courseId)).toBeNull();
  expect(await revokeCredential(db,"uid-b",first.id)).toBe(false);
  expect(await revokeCredential(db,"uid-a",first.id)).toBe(true);
  expect(await getOwnedCredential(db,"uid-a",course.courseId)).toBeNull();
  expect((await publishCredential(db,"uid-a",course,{consent:true})).id).not.toBe(first.id);
});
test("public verification hides owner identity, escapes HTML and stops after withdrawal", async () => {
  const db=database();
  const record=await publishCredential(db,"secret-uid",{...course,courseTitle:"<script>test</script>"},{consent:true});
  const routes={};
  registerCredentialRoutes({get:(path,fn)=>routes[path]=fn,post:()=>{}},{getFirestoreSafe:()=>db,requireAuthenticatedUser:async()=>null});
  const response=()=>({code:200,set:()=>{},status(code){this.code=code;return this;},send(body){this.body=body;return this;}});
  const request={params:{id:record.id}};
  const res=response();
  await routes["/credentials/:id"](request,res);
  expect(res.body).toContain("&lt;script&gt;");
  expect(res.body).not.toContain("secret-uid");
  await revokeCredential(db,"secret-uid",record.id);
  const revoked=response();
  await routes["/credentials/:id"](request,revoked);
  expect(revoked.code).toBe(404);
});

test("academic revocation disables replacement credentials and future publication", async () => {
  const db=database();
  const first=await publishCredential(db,"uid-a",course,{consent:true});
  await revokeCredential(db,"uid-a",first.id);
  const replacement=await publishCredential(db,"uid-a",course,{consent:true});
  expect(await academicallyRevoke(db,first.id,"admin-uid")).toBe(true);
  expect(await getOwnedCredential(db,"uid-a",course.courseId)).toBeNull();
  await expect(publishCredential(db,"uid-a",course,{consent:true})).rejects.toThrow(/revoked/i);
  expect(replacement.id).not.toBe(first.id);
});
test("pending deletion blocks new publication and hides existing verification", async()=>{
  const db=database();
  const record=await publishCredential(db,"uid-a",course,{consent:true});
  await db.runTransaction(async tx=>tx.set(db.collection("accountDeletionRequests").doc("uid-a"),{status:"pending"}));
  await expect(publishCredential(db,"uid-a",course,{consent:true})).rejects.toThrow(/deletion/i);
  const routes={};
  registerCredentialRoutes({get:(path,fn)=>routes[path]=fn,post:()=>{}},{getFirestoreSafe:()=>db});
  const res={code:200,set:()=>{},status(code){this.code=code;return this;},send(body){this.body=body;return this;}};
  await routes["/credentials/:id"]({params:{id:record.id}},res);
  expect(res.code).toBe(404);
});
