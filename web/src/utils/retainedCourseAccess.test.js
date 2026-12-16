import { courseProfile } from "./courseEnrollment";
import {
  endedLegacyPaidCourse, isEndedPaidCourse, isRetainedCampus,
  isRetainedCampusPath, renewalEmail, RETAINED_CAMPUS_SECTIONS, RETAINED_EXAMS_URL,
} from "./retainedCourseAccess";

const today = "2026-12-16";
const paid = { program: "german", level: "A1", status: "completed", accessType: "paid",
  tuitionFee: 3000, paid: 3000, balanceDue: 0, contractStart: "2026-06-15", contractEnd: "2026-12-15" };

test("a verified ended paid course uses only the requested free Campus sections", () => {
  expect(isRetainedCampus({ levelBillingEnrollments: [paid] }, "german", today)).toBe(true);
  const open = Object.keys(RETAINED_CAMPUS_SECTIONS).filter(key => RETAINED_CAMPUS_SECTIONS[key]);
  expect(open.sort()).toEqual(["account","books","course","exams","games","music","results"]);
  expect(RETAINED_EXAMS_URL).toBe("/exams/overview");
  for (const section of open.filter(key => key !== "exams")) expect(isRetainedCampusPath("/campus/" + section)).toBe(true);
  for (const path of ["/campus/course/lesson/A1/1", "/campus/attendance", "/campus/live-speak", "/campus/submit"]) {
    expect(isRetainedCampusPath(path)).toBe(false);
  }
});

test("no expiration on the last day, no trial/partial/cancelled shortcut, no stale verification", () => {
  expect(isEndedPaidCourse(paid, paid.contractEnd)).toBe(false);
  for (const change of [{balanceDue: 3}, {paid: 0}, {status:"cancelled"}, {accessType: "complimentary"}, {contractEnd:"2026-11-31"}]) {
    expect(isEndedPaidCourse({...paid,...change}, today)).toBe(false);
  }
  expect(isRetainedCampus({levelBillingEnrollments:[paid], levelEnrollmentCheckError:true}, "german", today)).toBe(false);
  expect(isRetainedCampus({levelBillingEnrollments:[paid], grantedEnrollmentLevels:["A2"]}, "german", today)).toBe(false);
  expect(isRetainedCampus({levelBillingEnrollments:[paid], accountType:"exam_only"}, "german", today)).toBe(false);
});

test("the other language is not locked by an expired course", () => {
  const profile = {program:"swahili", secondaryProgram:"german", coursePlacements:{german:{level:"A1", contractEnd:paid.contractEnd}}};
  expect(isRetainedCampus({...profile,levelBillingEnrollments:[paid]}, "swahili", today)).toBe(false);
  const retained = courseProfile(profile,"german",["german"]);
  expect(retained.program).toBe("german");
  expect(retained.level).toBe("A1");
  expect(isRetainedCampus({...retained,levelBillingEnrollments:[paid]}, "german", today)).toBe(true);
});

test("legacy paid proof does not bypass inactive accounts or permit unconfirmed payments", () => {
  expect(endedLegacyPaidCourse({...paid,status:"paid",paymentStatus:"paid"},today)).not.toBeNull();
  expect(endedLegacyPaidCourse({...paid,status:"suspended",paymentStatus:"paid"},today)).toBeNull();
  expect(endedLegacyPaidCourse({...paid,status:"paid",paymentStatus:"overdue"},today)).toBeNull();
  expect(renewalEmail({...paid,studentCode:"sensitive"})).toMatch(/^mailto:info@falowen\.app/);
  expect(renewalEmail({...paid,studentCode:"sensitive"})).not.toContain("sensitive");
});

test("a saved expired C1 complimentary enrollment locks paid content without changing renewal eligibility", () => {
  const row = { ...paid, level: "C1", status: "expired", accessType: "complimentary",
    tuitionFee: 0, paid: 0, balanceDue: 0, contractStart: "2026-12-01", contractEnd: "2026-12-14" };
  const snapshot = { levelBillingEnrollments: [row] };
  expect(isRetainedCampus(snapshot, "german", today)).toBe(true);
  expect(isEndedPaidCourse(row, today)).toBe(false);
  expect(isRetainedCampus(snapshot, "german", row.contractEnd)).toBe(false);
  expect(isRetainedCampus(snapshot, "swahili", today)).toBe(false);
  expect(isRetainedCampus({...snapshot,grantedEnrollmentLevels:["C2"]}, "german", today)).toBe(false);
  expect(isRetainedCampus({...snapshot,institutionId:"university-hamburg"}, "german", today)).toBe(false);
  expect(isRetainedCampus({...snapshot,levelEnrollmentCheckError:true}, "german", today)).toBe(false);
  for (const bad of [{accessType:"paid"}, {status:"cancelled"}, {contractEnd:""}, {tuitionFee:null}]) {
    expect(isRetainedCampus({levelBillingEnrollments:[{...row,...bad}]}, "german", today)).toBe(false);
  }
});

describe("installment recovery access", () => {
  const { campusTuitionRecovery, tuitionRecovery } = require("./levelUpgradeBilling");
  const row = { ...paid, level: "A2", status: "active", paid: 1500, balanceDue: 1500,
    contractStart: "2026-11-05", paymentDeadline: "2026-12-05", contractEnd: "2027-05-05" };
  const profile = { level: "A2", levelBillingEnrollments: [row], blockedEnrollmentLevels: ["A2"] };
  test("deadline plus 30 days is payable through the last UTC day", () => {
    expect(tuitionRecovery(row,"2026-12-05")).toBeNull();
    expect(tuitionRecovery(row,"2026-12-06")).toEqual({phase:"open",lastDay:"2027-01-04"});
    expect(tuitionRecovery({...row,paid:2000,balanceDue:1000},"2027-01-04")).toEqual({phase:"open",lastDay:"2027-01-04"});
    expect(tuitionRecovery(row,"2027-01-05")).toEqual({phase:"ended",lastDay:"2027-01-04"});
  });
  test("only the selected paused program uses the limited Campus view", () => {
    expect(campusTuitionRecovery(profile,"german","2027-01-05")?.phase).toBe("ended");
    expect(campusTuitionRecovery(profile,"swahili","2027-01-05")).toBeNull();
    expect(campusTuitionRecovery({...profile,grantedEnrollmentLevels:["A1"]},"german","2027-01-05")).toBeNull();
    expect(campusTuitionRecovery({...profile,levelEnrollmentCheckError:true},"german","2027-01-05")).toBeNull();
    expect(campusTuitionRecovery({...profile,upgradeStatus:"pending",upgradeToLevel:"A2"},"german","2027-01-05")).toBeNull();
    expect(tuitionRecovery({...row,paymentDeadline:"2026-11-31"},"2027-01-05")).toBeNull();
  });
});
