const key = require("./osdB2MockReview.json");

const allowedOptions = [
  ...Array(5).fill("ABCDE".split("")),
  ...Array(6).fill("abc".split("")),
  ...Array(6).fill("ABCDEF".split("")),
  ...Array(9).fill(["JA", "NEIN"]),
  ...Array(4).fill("abc".split("")),
];

// This source is a three-skill Falowen practice mock, not an official score.
function review(index, section, answers) {
  if (index !== 0 || !Array.isArray(answers)) return null;
  if (section === "mock-writing") return answers.length === 0 ? { models: key.writing } : null;
  if (section === "mock-speaking") return answers.length === 0 ? { models: key.speaking } : null;
  if (section !== "mock-lesen" || answers.length !== allowedOptions.length ||
      !allowedOptions.every((options, i) => options.includes(answers[i]))) return null;
  const correct = key.lesen.reduce((count, value, i) => count + Number(value === answers[i]), 0);
  return { expected: key.lesen, correct, points: correct };
}

module.exports = { review };
