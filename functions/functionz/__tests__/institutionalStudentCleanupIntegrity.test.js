const fs = require("fs");
const path = require("path");

describe("institutional Kiswahili retention safety", () => {
  test("trial and unpaid registration paths skip the Hamburg university cohort", () => {
    const index = fs.readFileSync(path.resolve(__dirname, "../../index.js"), "utf8");
    expect(index).toContain('student.registrationSource === "university-invite"');
    expect(index).toContain('student.cohortId === "university-hamburg-kiswahili-a1"');
    expect(index).toContain('isInstitutionalKiswahiliStudent(student)) return { state: "not_trial" }');
    expect(index).toContain('isInstitutionalKiswahiliStudent(student) || hasStudentMadePayment(student)) return false');
  });
  test("legacy course expiry remains a deployed no-op for every account", () => {
    const index = fs.readFileSync(path.resolve(__dirname, "../../index.js"), "utf8");
    const handler = index.split("exports.cleanupExpiredStudentContracts = ")[1].split("exports.")[0];
    expect(handler).toMatch(/async \(\) => null/);
    expect(handler).not.toMatch(/deleteUser|recursiveDelete|firestore|\.delete\(/);
  });
});
