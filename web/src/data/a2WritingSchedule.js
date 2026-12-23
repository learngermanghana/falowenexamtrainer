export const A2_REQUIRED_WRITING_DAYS = Object.freeze([
  1, 3,
  4, 6,
  7, 9,
  10, 12,
  13, 14, 15,
  16, 18,
  20, 21,
  24,
  26, 27, 28,
]);

const requiredWritingDays = new Set(A2_REQUIRED_WRITING_DAYS);

export const isA2WritingRequired = (day) => requiredWritingDays.has(Number(day));

export const A2_NO_WRITING_DAYS = Object.freeze(
  Array.from({ length: 28 }, (_, index) => index + 1)
    .filter((day) => !requiredWritingDays.has(day)),
);

export const A2_SMS_DAYS = Object.freeze([4, 9, 15, 21, 26, 27]);
const A2_FORMAL_DAYS = Object.freeze([7, 12, 13, 14, 18, 20]);

export function getA2WritingFormat(day) {
  if (!isA2WritingRequired(day)) return null;
  if (A2_SMS_DAYS.includes(Number(day))) return "sms";
  return A2_FORMAL_DAYS.includes(Number(day)) ? "formal" : "informal";
}

export default A2_REQUIRED_WRITING_DAYS;
