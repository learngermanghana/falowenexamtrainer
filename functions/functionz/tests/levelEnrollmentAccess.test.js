const assert=require("node:assert/strict");const {enrollmentDecision,blockedEnrollmentLevels,practiceBlocked}=require("../levelEnrollmentAccess");
const a2={program:"german",level:"A2",status:"active",balanceDue:1000,paymentDeadline:"2026-12-02",contractEnd:"2027-05-24"};
const a1={program:"german",level:"A1",status:"active",balanceDue:0,contractEnd:"2027-01-20"};
const date=s=>Date.parse(s+"T00:00:00Z");
test("deadline inclusive, overdue only for its own level and language",()=>{assert.deepEqual(blockedEnrollmentLevels([a1,a2],"german",date("2026-12-02")),[]);assert.deepEqual(blockedEnrollmentLevels([a1,a2],"german",date("2026-12-03")),["A2"]);assert.deepEqual(blockedEnrollmentLevels([a1,a2],"swahili",date("2026-12-03")),[]);});
test("full payment and deadline extension unlock access without writes",()=>{assert.deepEqual(blockedEnrollmentLevels([{...a2,balanceDue:0}],"german",date("2026-12-03")),[]);assert.deepEqual(blockedEnrollmentLevels([{...a2,paymentDeadline:"2026-12-09"}],"german",date("2026-12-03")),[]);});
test("missing financial values and planned rows retain legacy behavior",()=>{for(const row of [{...a2,status:"planned"},{...a2,balanceDue:null},{...a2,paymentDeadline:""},{...a2,paymentDeadline:"2026-02-30"}])assert.deepEqual(blockedEnrollmentLevels([row],"german",date("2026-12-03")),[]);});
test("explicit previous contract ends independently and A2 requests are blocked",()=>{assert.deepEqual(blockedEnrollmentLevels([a1,a2],"german",date("2027-01-21")),["A1","A2"]);const profile={program:"german",level:"A2"};assert.equal(practiceBlocked({path:"/a2-mock/attempt/start",body:{level:"A1"}},profile,[a1,a2],date("2026-12-03")),true);assert.equal(practiceBlocked({path:"/a1-mock/attempt/start"},profile,[a1,a2],date("2026-12-03")),false);assert.equal(practiceBlocked({path:"/exam-room/results",method:"GET"},profile,[a1,a2],date("2026-12-03")),false);});

test("independent paid A1 remains available until its own date after A2 deadline",()=>{const old={...a1,tuitionFee:3000,paid:3000,balanceDue:0,contractStart:"2026-09-01",contractEnd:"2027-01-20",sheetVersion:2};const next={...a2,tuitionFee:3000,paid:2000,contractStart:"2026-11-02",sheetVersion:4};const d=enrollmentDecision([old,next],"german",date("2026-12-03"));assert.deepEqual(d.granted,["A1"]);assert.deepEqual(d.blocked,["A2"]);assert.deepEqual(d.versions,{A1:2,A2:4});assert.deepEqual(enrollmentDecision([{...next,status:"expired",balanceDue:0,paid:3000}],"german",date("2026-12-03")).blocked,["A2"]);assert.deepEqual(enrollmentDecision([{...next,status:"cancelled"}],"german",date("2026-12-03")).blocked,["A2"]);});

const oldPaid={"program":"german","level":"A1","status":"active","tuitionFee":3000,"paid":3000,"balanceDue":0,"contractStart":"2026-07-01","contractEnd":"2026-10-01","sheetVersion":2};
const higherActive={"program":"german","level":"A2","status":"active","tuitionFee":3000,"paid":2000,"balanceDue":1000,"contractStart":"2026-11-02","contractEnd":"2027-05-24","paymentDeadline":"2026-12-02","sheetVersion":3};
test("expired paid earlier level remains available for revision with a valid higher enrollment",()=>{for(const status of ["active","completed","expired"]){const d=enrollmentDecision([{...oldPaid,status},higherActive],"german",date("2026-11-25"));assert.deepEqual(d.blocked,[]);assert.ok(d.granted.includes("A1"));assert.ok(d.granted.includes("A2"));}const missing=enrollmentDecision([higherActive],"german",date("2026-11-25"));
  assert.deepEqual(missing.granted,["A2"]);
  assert.deepEqual(missing.blocked,["A1"]);
  assert.deepEqual(missing.offer.levels,["A1"]);});
test("overdue upgrade does not renew expired lower access; valid lower access remains",()=>{const d=enrollmentDecision([oldPaid,higherActive],"german",date("2026-12-03"));assert.deepEqual(d.blocked,["A1","A2"]);const lower={...oldPaid,contractEnd:"2027-01-01"};const fallback=enrollmentDecision([lower,higherActive],"german",date("2026-12-03"));assert.deepEqual(fallback.blocked,["A2"]);assert.deepEqual(fallback.granted,["A1"]);const cleared=enrollmentDecision([oldPaid,{...higherActive,paid:3000,balanceDue:0}],"german",date("2026-12-03"));assert.ok(cleared.granted.includes("A1"));assert.ok(cleared.granted.includes("A2"));});
test("cancelled, overdue or prematurely suspended earlier levels are not restored",()=>{for(const row of [{...oldPaid,status:"cancelled"},{...oldPaid,paid:2000,balanceDue:1000,paymentDeadline:"2026-08-01"},{...oldPaid,status:"expired",contractEnd:"2027-01-01"}]){const d=enrollmentDecision([row,higherActive],"german",date("2026-11-25"));assert.ok(d.blocked.includes("A1"));assert.ok(!d.granted.includes("A1"));}assert.ok(enrollmentDecision([oldPaid],"german",date("2026-11-25")).blocked.includes("A1"));});

 test("payment-driven planned upgrades stay blocked while legacy planned rows do not restrict access",()=>{const row={...a2,status:"planned"};assert.deepEqual(blockedEnrollmentLevels([row],"german",date("2026-12-03")),[]);assert.deepEqual(blockedEnrollmentLevels([{...row,accountingMode:"payment_driven_upgrade_v1"}],"german",date("2026-12-03")),["A2"]);});

test("C1 and C2 course audio honor verified current enrollments and explicit blocks", async () => {
  const { enrolledCourseMediaAccess } = require("../levelEnrollmentAccess");
  const access = (level, rows, overrides = {}) => enrolledCourseMediaAccess({
    level,
    authedUser: { uid: "learner" },
    profileMatch: {
      data: { uid: "learner", status: "active", ...overrides.student },
      snap: { ref: { collection: () => ({ get: async () => ({ docs: rows.map(row => ({ data: () => row })) }) }) } },
    },
    activeStatuses: new Set(["active"]),
    legacyBlockReason: "contract_ended",
    now: date("2026-12-01"),
    ...overrides.options,
  });
  const c2 = {
    program: "german", level: "C2", status: "active",
    contractStart: "2026-11-01", contractEnd: "2027-02-01",
    tuitionFee: 100, paid: 100, balanceDue: 0,
  };
  assert.equal(await access("C1", [c2]), "level_enrollment_blocked");
  assert.equal(await access("C1", [c2, {...c2, level:"C1"}]), "");
  const pass={reference:"FAL-LOWER-"+"a".repeat(32),startsAtMs:date("2026-11-20"),expiresAtMs:date("2027-02-02")};
  assert.equal(await access("C1", [{...c2,lowerStudyPasses:{C1:pass}}]), "");
  assert.equal(await access("C2", [c2]), "");
  assert.equal(await access("C2", [{ ...c2, level: "C1" }]), "contract_ended");
  assert.equal(await access("C1", [c2, { ...c2, level: "C1", status: "cancelled" }]), "level_enrollment_blocked");
  assert.equal(await access("C2", [c2], { student: { status: "suspended" } }), "student_inactive");
  assert.equal(await access("C2", [c2], { options: { authedUser: { uid: "other" } } }), "contract_ended");
  assert.equal(await access("C2", []), "contract_ended");
});
