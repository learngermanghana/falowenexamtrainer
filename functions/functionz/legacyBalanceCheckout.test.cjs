const test = require("node:test");
const assert = require("node:assert/strict");
const {legacyBalanceLevel, startLevelCheckout, processLevelEnrollmentWebhook} = require("./levelBilling");

function fixture() {
  const profile = {uid:"owner",email:"owner@example.invalid",level:"A1",program:"german"};
  const row = {program:"german",level:"A1",tuitionFee:3000,paid:2000,balanceDue:1000,status:"active",
    contractStart:"2026-01-01",contractEnd:"2026-07-01",paymentDeadline:"2026-02-01"};
  const ledger = "students/sample/levelEnrollments/german-A1";
  const records = new Map([["students/sample",profile],[ledger,row]]);
  const collection = path => ({
    where:()=>({limit:()=>({get:async()=>({size:1,docs:[match.snap]})})}),
    doc(id="audit"){
      const key=path+"/"+id;
      return {id,key,collection:n=>collection(key+"/"+n),
        get:async()=>({exists:records.has(key),data:()=>records.get(key),id,ref:this.doc(id)}),
        update:async patch=>Object.assign(records.get(key),patch)};
    }
  });
  const ref=collection("students").doc("sample");
  const match={ref,snap:{id:ref.id,ref,data:()=>profile}};
  const tx={get:r=>r.get(),set:(r,v)=>records.set(r.key,v),create:(r,v)=>records.set(r.key,v),
    update:(r,v)=>Object.assign(records.get(r.key),v)};
  const admin={firestore:()=>({collection,runTransaction:fn=>fn(tx)})};
  admin.firestore.FieldValue={serverTimestamp:()=>1};
  return {admin,records,match,row,ledger,identity:{uid:"owner"}};
}

test("resolve only the matching owned level, preserve legacy accounts",async()=>{
  const {match,identity,records,ledger}=fixture();
  assert.equal(await legacyBalanceLevel(match,identity),"german-A1");
  await assert.rejects(legacyBalanceLevel(match,{uid:"different"}));
  const profile = match.snap.data();
  delete profile.level;
  assert.equal(await legacyBalanceLevel(match,identity),null);
  profile.level="A1";
  records.delete(ledger);
  assert.equal(await legacyBalanceLevel(match,identity),null);
});

test("legacy final payment creates a recoverable level intent and settles tuition once",async t=>{
  const {admin,records,match,identity,row}=fixture();
  const id=await legacyBalanceLevel(match,identity);
  const old=process.env.PAYSTACK_SECRET;
  process.env.PAYSTACK_SECRET="fixture";
  t.after(()=>{if(old===undefined)delete process.env.PAYSTACK_SECRET;else process.env.PAYSTACK_SECRET=old;});
  const url="https://checkout.paystack.com/fixture";
  const res={status(n){this.code=n;return this;},json:x=>x};
  const fetchImpl=async(_,options)=>{
    const {reference,amount}=JSON.parse(options.body);
    assert.match(reference,/^FAL-LEVEL-/);
    assert.equal(amount,100985);
    assert.equal(records.get("payments/"+reference).tuitionCredit,1000);
    return {ok:true,json:async()=>({status:true,data:{reference,authorization_url:url}})};
  };
  const checkout={admin,identity,id,expectedBalance:1000,amountRequested:1000,res,expectedStudentId:"sample",fetchImpl};
  await startLevelCheckout({...checkout,expectedStudentId:"another"});
  assert.equal(res.code,403);
  await startLevelCheckout({...checkout,expectedBalance:1200});
  assert.equal(res.code,409);
  // Use a future deadline during initialization so the fixture does not expire.
  Object.assign(row,{contractStart:"2090-01-01",contractEnd:"2090-02-01",paymentDeadline:"2090-02-01"});
  const result=await startLevelCheckout(checkout);
  assert.equal(result.authorization_url,url,result.error);
  const data={reference:result.reference,currency:"GHS",amount:100985,status:"success",paid_at:"2090-01-20T00:00:00Z"};
  const run=async event=>(await processLevelEnrollmentWebhook({admin,data:event})).body.status;
  assert.equal(await run({...data,amount:100000}),"rejected");
  assert.equal(await run(data),"paid");
  assert.equal(await run(data),"duplicate");
  assert.equal(row.paid,3000);
  assert.equal(row.balanceDue,0);
  assert.equal(row.contractEnd,"2090-07-01");
  assert.equal(row.sheetSyncStatus,"pending");
  assert.equal(records.get("payments/"+data.reference).levelEnrollmentAllocation,id);
  await startLevelCheckout(checkout);
  assert.equal(res.code,409);
});
