const keys = require("./osdA1ListeningKeys.json");
const alternatives = [
  /^(am )?samstag$/,
  /^(14([:.]00)?|vierzehn)( uhr)?$/,
  /^(direkt )?vor dem haus$/,
  /^(den |meinen |ihren |einen )?personalausweis$/,
  /^0676554321$/,
];

function score(answers) {
  if (!Array.isArray(answers) || answers.length !== keys.length) return null;
  const correct = [];
  for (const [i,key] of keys.entries()) {
    const value = answers[i];
    if (typeof value !== "string" || !value.trim() || value.length > 100) return null;
    if (i >= 5 && i < 10) {
      let text = value.toLowerCase().trim().replace(/[.!]$/, "").replace(/\s+/g, " ");
      if (i === 9) text = text.replace(/[\s/()-]/g, "");
      correct.push(alternatives[i-5].test(text));
    } else {
      if (!/^[012]$/.test(value)) return null;
      correct.push(value === key.answer);
    }
  }
  return {points:correct.filter(Boolean).length*2,correct,items:keys};
}
module.exports={score};
