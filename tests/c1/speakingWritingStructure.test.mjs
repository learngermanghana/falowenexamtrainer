import assert from "node:assert/strict";
import { getC1SpeakingPoints } from "../../web/src/data/c1SpeakingPoints.js";
import { alignC1LessonContent } from "../../web/src/data/c1ContentRefresh.js";
import { C1_DAY3_WRITING_CONTEXT, C1_DAY3_WRITING_POINTS, C1_DAY3_WRITING_TITLE } from "../../web/src/data/c1Day3WritingTask.js";

for (let day = 1; day <= 28; day += 1) {
  const points = getC1SpeakingPoints(day);
  assert.equal(points.length, 5, `C1 Day ${day} should have five speaking points`);
  for (const point of points) {
    assert.ok(point.title && point.starter && point.example, `C1 Day ${day}: incomplete point`);
    assert.ok(!point.example.includes("Ein starker C1-Punkt"), `C1 Day ${day}: instructional text is not an example`);
  }
}
const lesson = alignC1LessonContent({ day: 3, level: "C1", title: "Medien" });
assert.ok(lesson.writingTopic.includes(C1_DAY3_WRITING_TITLE));
assert.ok(lesson.writingTopic.includes(C1_DAY3_WRITING_CONTEXT));
assert.deepEqual(lesson.writingPromptBullets, C1_DAY3_WRITING_POINTS);
assert.deepEqual(lesson.writingBuilder.structure.slice(1, 5), C1_DAY3_WRITING_POINTS);
assert.equal(lesson.tasks.writing, lesson.writingTopic);
console.log("C1 Days 1–28 speaking points and Day 3 writing task verified.");
