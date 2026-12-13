const keys = require("./osdB1Review.json");

function review(index, section, answers) {
  if (!Number.isInteger(index) || index < 0 || index >= keys.lesen.length || !Array.isArray(answers)) return null;
  if (section === "writing" || section === "speaking") {
    return answers.length === 0 ? { models: keys[section][index] } : null;
  }
  if (section !== "lesen") return null;
  const expected = keys.lesen[index];
  if (answers.length !== expected.length) return null;
  let correct = 0;
  for (const [i, value] of answers.entries()) {
    const allowed = i < 5 ? "ABCDE" : i < 11 ? "abc" : i < 18 ? "ABCDEFGH0" : i < 25 ? ["JA", "NEIN"] : "abc";
    if (![...allowed].includes(value)) return null;
    if (value === expected[i]) correct++;
  }
  return { expected, correct, points: Math.round(correct * 300 / expected.length) / 10 };
}
module.exports = { review };
