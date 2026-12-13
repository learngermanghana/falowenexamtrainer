const readingKeys = require("./osdA1ReadingKeys.json");
const keys = require("./osdA1Review.json");

// Practice feedback only. Never write official grades or certificates.
function review(index, section, answers) {
  const standalone = section === "reading-only";
  const bank = standalone ? readingKeys : keys;
  if (!Number.isInteger(index) || !bank[index] || !Array.isArray(answers))
    return null;
  const key = bank[index];
  if (section === "lesen" || standalone) {
    const expected = [...key.ads, ...key.yn, ...key.signs];
    if (
      answers.length !== expected.length ||
      answers.some(
        (v, i) =>
          typeof v !== "string" ||
          !(
            i < 5
              ? /^[1-6]$/
              : i < 11
                ? /^(JA|NEIN)$/
                : standalone
                  ? /^[A-E]$/
                  : /^[A-F]$/
          ).test(v),
      )
    )
      return null;
    const correct = expected.map((v, i) => v === answers[i]);
    const count = (a, b) => correct.slice(a, b).filter(Boolean).length;
    const points =
      Math.round(
        10 * (2 * count(0, 5) + (10 * count(5, 11)) / 6 + 2 * count(11, 16)),
      ) / 10;
    return { expected, points };
  }
  if (section === "writing") return { form: key.form, example: key.example };
  if (section === "speaking") return { pic: key.pic, dialog: key.dialog };
  return null;
}

async function handler(req, res, evaluate = review) {
  res.setHeader("Cache-Control", "private, no-store");
  if (req.method !== "POST") return res.status(405).end();
  const token = req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1];
  if (!token) return res.status(401).end();
  try {
    await require("firebase-admin").auth().verifyIdToken(token);
  } catch {
    return res.status(401).end();
  }
  let payload = req.body;
  try {
    if (payload == null) {
      let raw = "";
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 2048) return res.status(413).end();
      }
      payload = raw;
    }
    if (typeof payload === "string" || Buffer.isBuffer(payload))
      payload = JSON.parse(String(payload));
  } catch {
    return res.status(400).end();
  }
  const result = evaluate(payload?.index, payload?.section, payload?.answers);
  if (!result) return res.status(400).end();
  return res.status(200).json(result);
}
module.exports = { handler, review };
