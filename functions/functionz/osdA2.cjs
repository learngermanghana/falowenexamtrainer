const readingKeys = require("./osdA2ReadingKeys.json");
const keys = require("./osdA2Review.json");

function review(index, section, answers) {
  if (!Number.isInteger(index) || !keys[index] || !Array.isArray(answers))
    return null;
  const standalone = section === "reading-only";
  const { form, example, dialog } = keys[index];
  const expected = standalone ? readingKeys[index] : keys[index].expected;
  if (section === "writing") return { form, example };
  if (section === "speaking") return { dialog };
  if ((!standalone && section !== "lesen") || answers.length !== 15)
    return null;
  let points = 0;
  for (const [i, answer] of answers.entries()) {
    const choices =
      i < 5
        ? standalone && index === 0
          ? "123456X"
          : "123456"
        : i < 10
          ? "abc"
          : "ABCDE";
    if (
      typeof answer !== "string" ||
      answer.length !== 1 ||
      !choices.includes(answer)
    )
      return null;
    if (answer === expected[i]) points += 2;
  }
  return { expected, points };
}

module.exports = { review };
