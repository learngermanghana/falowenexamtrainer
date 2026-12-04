const {
  referenceContext, referenceInstruction, splitReferenceAppendix, normalizeReferenceAppendix,
} = require("../referenceBank");

const requestFor = (day, overrides = {}) => referenceContext({
  level: "C1", program: "german", uid: "fixture", request: { day }, ...overrides,
});
const marker = "<<<FALOWEN_REFERENCE_BANK_V1>>>";

test("all 28 C1 days resolve exactly one canonical key and unrelated marking stays opt-out", () => {
  const contexts = Array.from({ length: 28 }, (_, index) => requestFor(index + 1));
  expect(new Set(contexts.map(item => item.assignmentKey)).size).toBe(28);
  expect(contexts[2]).toMatchObject({ day: 3, topic: "Fake News und Algorithmen", assignmentKey: "C1-1.3" });
  expect(contexts[27].assignmentKey).toBe("C1-6.3");
  expect(requestFor(0)).toBeNull();
  expect(requestFor(29)).toBeNull();
  expect(requestFor("3")).toBeNull();
  expect(requestFor(3, { level: "B2" })).toBeNull();
  expect(requestFor(3, { level: "C2" })).toBeNull();
  expect(requestFor(3, { program: "swahili" })).toBeNull();
  expect(requestFor(3, { isGuest: true })).toBeNull();
  expect(requestFor(3, { request: undefined })).toBeNull();
});

test("a missing or truncated appendix leaves the assessment JSON intact", () => {
  const mark = '{"score":18,"corrections":[{"wrong":"ein Frage","correct":"eine Frage"}]}';
  expect(splitReferenceAppendix(mark)).toEqual({ feedback: mark, appendix: "" });
  const { feedback, appendix } = splitReferenceAppendix(`${mark}\r\n${marker}\r\n{"broken":`);
  expect(JSON.parse(feedback)).toEqual(JSON.parse(mark));
  expect(normalizeReferenceAppendix({ appendix, context: requestFor(3) })).toBeNull();
});

test("the Day 3 revision appendix separates grounded claims, suggestions and checked personal errors", () => {
  const context = requestFor(3);
  expect(referenceInstruction(context)).toContain("Fake News und Algorithmen");
  const original = { claim: "Quellen prüfen", reason: "Ein Vergleich macht Widersprüche sichtbar.", example: "Eine Meldung mit der Originalquelle vergleichen." };
  const draft = "Wir müssen Quellen sorgfältig prüfen. Das ist ein Frage der Medienkompetenz.";
  const appendix = JSON.stringify({
    original: [
      { ...original, evidence: "Wir müssen Quellen sorgfältig prüfen." },
      { ...original, claim: "Algorithmen verbieten", evidence: "Dieses Zitat stand nicht im Entwurf." },
    ],
    suggested: [
      { claim: "Meinungsfreiheit schützen", reason: "Pauschale Verbote erschweren legitime Kritik.", example: "Satire bleibt als solche gekennzeichnet." },
      { claim: "Medienkompetenz stärken", reason: "Kenntnisse erleichtern die Quellenprüfung.", example: "Schulen üben Faktenchecks anhand fiktiver Beiträge." },
    ],
    vocabulary: [{ term: "die Glaubwürdigkeit", meaning: "credibility" }],
    phrases: ["Vor diesem Hintergrund vertrete ich die Auffassung, dass …"],
  });
  const result = normalizeReferenceAppendix({
    appendix, context, draft, corrections: [
      { wrong: "ein Frage", correct: "eine Frage", reason: "Feminine noun." },
      { wrong: "ein Haus", correct: "das Haus" },
    ],
  });
  expect(result.materials.original).toEqual([original]);
  expect(result.materials.suggested.map(item => item.claim)).toEqual(["Meinungsfreiheit schützen", "Medienkompetenz stärken"]);
  expect(result.materials.mistakes).toEqual([{ wrong: "ein Frage", correct: "eine Frage", reason: "Feminine noun." }]);
  expect(JSON.stringify(result)).not.toContain(draft);
  expect(normalizeReferenceAppendix({ appendix: '{"phrases":1}', context, draft })).toBeNull();
});
