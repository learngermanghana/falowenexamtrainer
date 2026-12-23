import {
  getA2WritingFormat,
  A2_NO_WRITING_DAYS,
  A2_REQUIRED_WRITING_DAYS,
  isA2WritingRequired,
} from "./a2WritingSchedule";

describe("A2 writing cadence", () => {
  test("keeps 19 required Schreiben days across the 28-day course", () => {
    expect(A2_REQUIRED_WRITING_DAYS).toEqual([
      1, 3, 4, 6, 7, 9, 10, 12, 13, 14, 15, 16, 18, 20, 21, 24, 26, 27, 28,
    ]);
    expect(A2_NO_WRITING_DAYS).toEqual([2, 5, 8, 11, 17, 19, 22, 23, 25]);
  });

  test("marks only the selected days as required writing", () => {
    expect(isA2WritingRequired(24)).toBe(true);
    expect(isA2WritingRequired(27)).toBe(true);
    expect(isA2WritingRequired(28)).toBe(true);
  });
});

test("assigns a single format to every graded writing day", () => {
  const days = (format) => A2_REQUIRED_WRITING_DAYS.filter(day => getA2WritingFormat(day) === format);
  expect(days("sms")).toEqual([4, 9, 15, 21, 26, 27]);
  expect(days("formal")).toEqual([7, 12, 13, 14, 18, 20]);
  expect(days("informal")).toEqual([1, 3, 6, 10, 16, 24, 28]);
  A2_NO_WRITING_DAYS.forEach(day => expect(getA2WritingFormat(day)).toBeNull());
});
