import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { B2_COURSE_BOOK_SECTIONS } from "../src/data/b2CoreCurriculum.js";
import { applyB2WritingTaskToLesson, B2_WRITE_DAYS } from "../src/data/b2WritingTasks.js";
import { alignC1LessonContent } from "../src/data/c1ContentRefresh.js";
import { C1_PHASE2_LESSONS } from "../src/data/c1Phase2Lessons.js";

const layouts = [
  "B2UnifiedGuidedWorkbookPage.js",
  "C1Day12To14GuidedLessonPage.js",
  "C1Day15To17GuidedLessonPage.js",
  "C1Day18To20GuidedLessonPage.js",
  "C1Day1To6GuidedLessonPage.js",
  "C1Day21To25SelfTutoringPage.js",
  "C1Day24To26GuidedLessonPage.js",
  "C1Day27To28GuidedLessonPage.js",
  "C1Day8To10GuidedLessonPage.js",
  "CompactC1LessonPage.js"
];
for (const filename of layouts) {
  const source = readFileSync(new URL("../src/components/" + filename, import.meta.url), "utf8");
  assert.equal(source.match(/<WritingTaskPrompt\b/g)?.length, 1, filename);
  assert.equal(source.match(/<GuidedWritingWorkspace\b/g)?.length, 1, filename);
  assert.doesNotMatch(source, /<C1AcademicExamPractice\b[^>]*tab=["']write["']/, filename);
}

const days = Array.from({length: 28}, (_, i) => i + 1);
assert.deepEqual(B2_COURSE_BOOK_SECTIONS.flatMap(s => s.sourceDays).sort((a,b) => a-b), days);
const b2 = days.map(day => applyB2WritingTaskToLesson({day, writingTopic: "original-" + day}));
assert.equal(new Set(b2.map(l => l.writingTopic)).size, 28);
for (const l of b2) {
  if (B2_WRITE_DAYS.includes(l.day)) assert.equal(l.writingPromptBullets.length, 4);
  else assert.equal(l.writingTopic, "original-" + l.day);
}
const c1 = days.map(day => alignC1LessonContent({level: "C1",day}));
assert.equal(new Set(c1.map(l => l.writingTopic)).size, 28);
assert.match(c1[7].writingTopic, /Wohnen und Stadtentwicklung/);
assert.equal(c1[7].writingPromptBullets.length, 4);
assert.deepEqual(C1_PHASE2_LESSONS.filter(l => l.skill === "Schreiben").map(l => l.day), [4,8,12,16,20,24,28]);
console.log("Single writing task checks passed for B2 and C1.");
