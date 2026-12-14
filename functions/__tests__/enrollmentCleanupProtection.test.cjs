const {test}=require("node:test");
const assert=require("node:assert/strict");
const {readCleanupCandidate,hasTrialHistory,hasConversion}=require("../enrollmentCleanupProtection");
function ref({rows=[],profiles=[{status:"trial_expired",uid:"student-auth"},{status:"trial_expired",uid:"student-auth"}],fail=false,examRows={},examFail=false}={}) {
 let i=0;
 const db={collection:name=>({where:(field,op,value)=>{
  assert.equal(op,"==");
  const query={limit:()=>query,get:async()=>{
   if(examFail)throw Error("exam unavailable");
   const matches=(examRows[name]||[]).filter(row=>row[field]===value);
   return {empty:!matches.length,docs:matches.map(row=>({data:()=>row}))};
  }};return query;
 }})};
 return {id:"student-doc",firestore:db,get:async()=>{const data=profiles[Math.min(i++,profiles.length-1)];return {exists:!!data,data:()=>data};},
 collection:name=>{assert.equal(name,"levelEnrollments");return {limit:n=>{assert.equal(n,1);return {get:async()=>{if(fail)throw Error("unavailable");return {empty:!rows.length};}};}};}};
}
const due=s=>s.status==="trial_expired"&&!hasConversion(s);
test("genuine unpaid trial remains eligible",async()=>assert.ok(await readCleanupCandidate(ref(),due)));
for(const row of [{status:"active",paid:2000},{status:"expired",paid:3000},{status:"planned"},{status:"cancelled"},{}]){
 test("protect ledger "+JSON.stringify(row),async()=>assert.equal(await readCleanupCandidate(ref({rows:[row]}),due),null));
}
test("payment conversion during eligibility check prevents deletion",async()=>assert.equal(await readCleanupCandidate(ref({profiles:[{status:"trial_expired"},{status:"trial_expired",trialConvertedAt:"2026-11-25"}]}),due),null));
test("failed ledger read fails closed",async()=>assert.rejects(readCleanupCandidate(ref({fail:true}),due),/unavailable/));
test("missing trial dates still protect marked trials from generic cleanup",()=>{assert.equal(hasTrialHistory({status:"trial_expired"}),true);assert.equal(hasTrialHistory({trialPurgeAt:"2026-12-01"}),true);assert.equal(hasTrialHistory({status:"active"}),false);});

test("expired course trial with independent paid A2 purchase is retained",async()=>assert.equal(await readCleanupCandidate(ref({examRows:{mockPurchases:[{uid:"student-auth",studentId:"student-doc",level:"A2",scope:"level",status:"active",reference:"synthetic-99"}]}}),due),null));
test("purchase linked by student document ID protects a missing or changed UID",async()=>assert.equal(await readCleanupCandidate(ref({examRows:{mockPurchases:[{uid:"old-uid",studentId:"student-doc",level:"A2"}]}}),due),null));
test("standalone paid subscription protects account even without purchase record",async()=>assert.equal(await readCleanupCandidate(ref({examRows:{mockSubscriptions:[{uid:"student-auth",scope:"level",level:"A2",status:"active"}]}}),due),null));
test("free exam trial does not indefinitely protect ordinary unpaid signup",async()=>assert.ok(await readCleanupCandidate(ref({examRows:{mockSubscriptions:[{uid:"student-auth",scope:"trial",status:"expired"}]}}),due)));
test("pending paid-exam checkout is retained for payment reconciliation",async()=>assert.equal(await readCleanupCandidate(ref({examRows:{mockOrders:[{studentId:"student-doc",status:"pending",level:"A2"}]}}),due),null));
test("rejected checkout is not a paid entitlement",async()=>assert.ok(await readCleanupCandidate(ref({examRows:{mockOrders:[{studentId:"student-doc",status:"rejected"}]}}),due)));
test("secondary complimentary placement protects account",async()=>assert.equal(await readCleanupCandidate(ref({profiles:[{status:"trial_expired",secondaryProgram:"swahili",coursePlacements:{swahili:{accessType:"complimentary",contractEnd:"2027-02-01"}}}]}),due),null));
test("exam ledger read failure prevents destructive cleanup",async()=>assert.rejects(readCleanupCandidate(ref({examFail:true}),due),/exam unavailable/));

const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");
const { loadTrialCleanupCandidates } = require("../trialCleanupCandidates");

function trialQueryFixture(rows, failField) {
  const calls = [];
  const snapshot = entries => ({
    empty: entries.length === 0,
    size: entries.length,
    docs: entries.map(([id, value]) => ({ id, data: () => value })),
  });
  const db = {
    collection: name => {
      assert.equal(name, "students");
      return {
        orderBy: field => ({ field }),
        get: async () => { calls.push("full-scan"); return snapshot(rows); },
      };
    },
    runTransaction: async (read, options) => {
      assert.deepEqual(options, { readOnly: true });
      return read({ get: async ({ field }) => {
        calls.push(field);
        if (field === failField) throw Object.assign(new Error("index not available"), { code: 9 });
        return snapshot(rows.filter(([, row]) => Object.hasOwn(row, field)));
      } });
    },
  };
  return { db, calls };
}

test("indexed trial candidates preserve legacy representations and lifecycle parity", async () => {
  const now = Date.parse("2026-12-14T06:00:00Z");
  const day = 86400000;
  const rows = [
    ["plain", { status: "Active" }],
    ["converted", { trialEndsAt: "2026-12-10", paymentStatus: "paid" }],
    ["expired", { trialEndsAt: now - day }],
    ["future", { trialEndsAt: { toMillis: () => now + day } }],
    ["started", { trialStartedAt: now - 50 * day, trialStatus: " ACTIVE " }],
    ["used", { trialUsedAt: "2026-12-10", trialStatus: "active" }],
    ["invalid-end", { trialEndsAt: "bad value", trialUsedAt: now - 50 * day, trialStatus: "active" }],
    ["indefinite", { trialStartedAt: now, trialStatus: "inactive" }],
    ["protected", { trialEndsAt: now - 70 * day, courseEnrollmentPreserved: true }],
    ["exam-only", { trialEndsAt: now - 70 * day, accountType: "exam_only" }],
    ["institution", { trialEndsAt: now - 70 * day, program: "swahili", registrationSource: "university-invite",
      institutionId: "university-hamburg", cohortId: "university-hamburg-kiswahili-a1" }],
    ["no-end", { trialPurgeAt: now - 10 * day, trialStatus: "active" }],
  ];
  const source = readFileSync(join(__dirname, "../index.js"), "utf8");
  const lifecycle = vm.runInNewContext(
    source.slice(source.indexOf("const getMillisFromTimestampLike ="), source.indexOf("const isStaleUnpaidSignup =")) +
      "\ngetTrialLifecycleState;",
    { normalizeValue: value => String(value || "").trim().toLowerCase(), hasConversion,
      TRIAL_DURATION_MS: 7 * day, TRIAL_RETENTION_MS: 30 * day },
  );
  const { db, calls } = trialQueryFixture(rows);
  const result = await loadTrialCleanupCandidates(db);
  const eligible = entries => Object.fromEntries(entries.map(([id, row]) => [id, lifecycle(row, now).state])
    .filter(([, state]) => state !== "not_trial"));
  const indexed = eligible(result.docs.map(doc => [doc.id, doc.data()]));
  assert.deepEqual(indexed, eligible(rows));
  assert.equal(indexed.started, "purge_due");
  assert.equal(indexed["invalid-end"], "purge_due");
  assert.equal(indexed.protected, "expired");
  assert.equal(indexed.converted, "converted");
  assert.equal(result.indexedDocsRead, result.size + 1);
  assert.equal(result.docs.some(doc => doc.id === "plain"), false);
  assert.deepEqual(calls, ["trialEndsAt", "trialStartedAt", "trialUsedAt"]);
});

test("failed indexed read falls back to the entire original set, not partial results", async () => {
  const { db, calls } = trialQueryFixture([["legacy", { trialUsedAt: "2026-10-01" }]], "trialStartedAt");
  const warnings = [];
  const result = await loadTrialCleanupCandidates(db, (...args) => warnings.push(args));
  assert.deepEqual(result.docs.map(doc => doc.id), ["legacy"]);
  assert.equal(result.mode, "fallback");
  assert.deepEqual(calls, ["trialEndsAt", "trialStartedAt", "full-scan"]);
  assert.equal(warnings.length, 1);
});
