const keys = require("./osdA2Review.json");

function review(index, section, answers) {
  if (!Number.isInteger(index) || !keys[index] || !Array.isArray(answers)) return null;
  const { expected, form, example, dialog } = keys[index];
  if (section === "writing") return { form, example };
  if (section === "speaking") return { dialog };
  if (section !== "lesen" || answers.length !== 15) return null;
  let points = 0;
  for (const [i, answer] of answers.entries()) {
    const choices = i < 5 ? "123456" : i < 10 ? "abc" : "ABCDE";
    if (typeof answer !== "string" || answer.length !== 1 || !choices.includes(answer)) return null;
    if (answer === expected[i]) points += 2;
  }
  return { expected, points };
}

module.exports = { review };
