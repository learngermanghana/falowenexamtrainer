import {
  B2_CORE_CHAPTERS,
  B2_EXAM_PREPARATION,
  B2_COURSE_BOOK_SECTIONS,
  B2_EXAM_TRAINING_PLAN,
  getB2CourseBookSection,
  B2_REQUIRED_SOURCE_DAYS,
  getB2CoreNavigation,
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

test("core navigation skips optional practice while keeping original source routes", () => {
  expect(B2_REQUIRED_SOURCE_DAYS).toEqual([1,3,5,6,8,11,12,13,15,16,17,18,19,20,22,23,24,25,26,27]);
  expect(getB2CoreNavigation(1)).toEqual({previousDay:null,nextDay:3});
  expect(getB2CoreNavigation(2)).toEqual({previousDay:1,nextDay:3});
  expect(getB2CoreNavigation(21)).toEqual({previousDay:11,nextDay:12});
  expect(getB2CoreNavigation(20)).toEqual({previousDay:19,nextDay:22});
  expect(getB2CoreNavigation(27)).toEqual({previousDay:26,nextDay:null});
  expect(getB2CoreNavigation(28)).toEqual({previousDay:27,nextDay:null});
});
