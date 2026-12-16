// Course expiry is checked on the same UTC calendar dates as the enrollment ledger.
const isoDay = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const levels = ["A1", "A2", "B1", "B2", "C1", "C2"];
export const RETAINED_CAMPUS_SECTIONS = Object.freeze({
  course: true, music: true, books: true, results: true, account: true, games: true, exams: true, home: false,
});
export const RETAINED_EXAMS_URL = "/exams/overview";
export const RETAINED_COURSES_URL = "/campus/account?tab=courses";
export const isRetainedCampusPath = path =>
  Object.keys(RETAINED_CAMPUS_SECTIONS).some(section => section !== "exams" && RETAINED_CAMPUS_SECTIONS[section] && path.replace(/\/+$/, "") === `/campus/${section}`);

export const isEndedPaidCourse = (row, today) => Boolean(row
  && ["german", "swahili"].includes(row.program) && levels.includes(row.level)
  && ["active", "completed", "expired"].includes(row.status)
  && row.accessType !== "complimentary"
  && row.terminationReason !== "partial_tuition_recovery_expired"
  && typeof row.tuitionFee === "number" && Number.isFinite(row.tuitionFee) && row.tuitionFee > 0
  && row.paid === row.tuitionFee && row.balanceDue === 0
  && isoDay(row.contractStart) && isoDay(row.contractEnd) && row.contractStart <= row.contractEnd
  && row.contractEnd < today);

// Explicit, dated complimentary ledger records are not unpaid, trials or
// historical rows with incomplete fees. This check grants no paid access.
function isEndedComplimentaryCourse(row, today) {
  return ["german", "swahili"].includes(row.program) && levels.includes(row.level) &&
    ["active", "completed", "expired"].includes(row.status) &&
    row.accessType === "complimentary" && row.tuitionFee === 0 && row.paid === 0 && row.balanceDue === 0 &&
    isoDay(row.contractStart) && isoDay(row.contractEnd) && row.contractStart <= row.contractEnd && row.contractEnd < today;
}

export function endedLegacyPaidCourse(profile, today = new Date().toISOString().slice(0, 10)) {
  if (!profile || ["exam_only", "professional_german"].includes(profile.accountType)
    || profile.courseType === "professional_german" || profile.institutionId || profile.isTutor
    || !["", "paid", "active", "enrolled", "current"].includes(String(profile.status || "").toLowerCase())
    || String(profile.paymentStatus || "").toLowerCase() !== "paid") return null;
  const row = { ...profile, program: profile.program || "german", status: "active" };
  return isEndedPaidCourse(row, today) ? row : null;
}

export function isRetainedCampus(profile, program, today = new Date().toISOString().slice(0, 10)) {
  if (!profile || profile.accountType === "exam_only" || profile.levelEnrollmentCheckPending
    || profile.levelEnrollmentCheckError || profile.grantedEnrollmentLevels?.length
    || ["archived", "inactive", "suspended", "blocked", "withdrawn", "deleted", "purged"].includes(String(profile.status || "").toLowerCase())) return false;
  const rows = (profile.levelBillingEnrollments || []).filter(row => row.program === program);
  if (!rows.length) return Boolean(endedLegacyPaidCourse(profile, today));
  const isInstitutional = Boolean(profile.institutionId || profile.institutionVerification ||
    profile.registrationSource === "university-invite");
  return rows.some(row => isEndedPaidCourse(row, today) || (!isInstitutional && isEndedComplimentaryCourse(row, today)));
}

export function renewalEmail(course) {
  const language = course.program === "swahili" ? "Kiswahili" : "German";
  return `mailto:info@falowen.app?subject=${encodeURIComponent(`Extend my Falowen ${language} ${course.level} course`)}&body=${encodeURIComponent("Hello Falowen,\n\nI would like to extend my course using my existing account. Please let me know the options.\n\nThank you.")}`;
}
