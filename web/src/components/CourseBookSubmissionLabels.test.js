import fs from "node:fs";
import path from "node:path";

const source = (file) => fs.readFileSync(path.join(__dirname, file), "utf8");

test("Course Book cards distinguish in-app exams, tutor assignments and self-practice", () => {
  const courseBook = source("CourseTab.js");
  expect(courseBook).toContain(
    '(isA1FinalMock || entry.sessionType === "app_assessment") ? "Complete in Falowen · No workbook submission" : entry.isTutorMarked ? "Submit in the workbook" : "Self-practice · No submission"',
  );
  expect(courseBook).toContain("open A1 Final Mock on Day 23");
  expect(courseBook).toContain("A1 Final Mock Exam · All 4 Skills");
  expect(courseBook).toContain("Required for A1 certificate");
  expect(source("A1FinalMockExamPage.jsx")).toContain("Your first verified full mock must score at least 60/100");
  expect(courseBook).toContain('isA1FinalMock ? "Open Final Mock" : "Open Lesson"');
  expect(courseBook).toContain('!entry.isTutorMarked && !isA1FinalMock');
  expect(source("A1FinalMockExamPage.jsx")).toContain("Teil 1, 2 and 3 are speaking tasks within this skill");
});

test("A1 Day 19 distinguishes the Grammar models from recordings to hand in", () => {
  const page = source("VerbotenErlaubtPage.js");
  expect(page).toContain("Use the Grammar models for self-practice; do not submit them.");
  expect(page).toContain("The Assignment is the three recordings your tutor will review.");
  expect(page).toContain("Review & Submit");
});
