const items = require("./osdA2ListeningKeys.json");
const shortAnswers = [
  /^(am )?samstag$/,
  /^(um )?(0?9([:.]00)?|neun)( uhr)?$/,
  /^(3|drei)( tickets?)?$/,
  /^(feste )?wanderschuhe$/,
  /^bergblick$/,
];

function score(answers) {
  if (!Array.isArray(answers) || answers.length !== items.length) return null;
  const correct = [];
  for (const [i, item] of items.entries()) {
    const value = answers[i];
    if (Array.isArray(item.answer)) {
      const size = i === 0 ? 8 : 5;
      if (!Array.isArray(value) || !value.length || value.length > size ||
          new Set(value).size !== value.length ||
          value.some(n => !Number.isInteger(n) || n < 0 || n >= size)) return null;
      correct.push(value.length === item.answer.length && item.answer.every(n => value.includes(n)));
    } else {
      if (typeof value !== "string" || !value.trim() || value.length > 100) return null;
      correct.push(shortAnswers[i-1].test(value.trim().toLowerCase().replace(/[.!]$/, "").replace(/\s+/g," ")));
    }
  }
  // Ten practice points per part. Multi-select questions require the exact set.
  const points = (correct[0] ? 10 : 0) + correct.slice(1,6).filter(Boolean).length * 2 +
    Math.round(correct.slice(6).filter(Boolean).length * 10 / 3);
  return {points, correct, items};
}
module.exports = {score};
