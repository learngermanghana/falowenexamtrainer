import {
  B2_CORE_CHAPTERS,
  B2_EXAM_PREPARATION,
  B2_COURSE_BOOK_SECTIONS,
  B2_EXAM_TRAINING_PLAN,
  getB2CourseBookSection,
} from "../data/b2CoreCurriculum";

test("B2 has twenty core chapters and preserves all 28 original lesson days exactly once", () => {
  expect(B2_CORE_CHAPTERS).toHaveLength(20);
  expect(B2_CORE_CHAPTERS.map(chapter => chapter.number)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
  expect(B2_CORE_CHAPTERS[0].coreDay).toBe(1);
  const sourceDays = B2_COURSE_BOOK_SECTIONS.flatMap(section => section.sourceDays);
  expect(sourceDays.sort((a, b) => a - b)).toEqual(Array.from({ length: 28 }, (_, i) => i + 1));
  expect(B2_CORE_CHAPTERS.flatMap(chapter => chapter.supportingDays)).toHaveLength(7);
  expect(B2_EXAM_PREPARATION.sourceDays).toEqual([28]);
});

test("related original lessons map to a single chapter without changing their route identity", () => {
  expect(getB2CourseBookSection({ day: 1 })).toBe(getB2CourseBookSection({ day: 2 }));
  expect(getB2CourseBookSection({ day: "21" })).toBe(getB2CourseBookSection({ day: 11 }));
  expect(getB2CourseBookSection({ day: 10 })).toBe(getB2CourseBookSection({ day: 17 }));
  expect(getB2CourseBookSection({ day: 28 })).toBe(B2_EXAM_PREPARATION);
  expect(getB2CourseBookSection({ day: 0 })).toBeUndefined();
});

test("eight exam training sessions are a plan, not replacement lesson or assessment IDs", () => {
  expect(B2_EXAM_TRAINING_PLAN.map(item => item.session)).toEqual([21,22,23,24,25,26,27,28]);
});
