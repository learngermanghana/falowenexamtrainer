import { quickReferenceSections, initialRevision, nextRevision, referenceRequest, revisionStatus } from "./referenceBank";

const DAY = 86400000;

test("only authenticated German C1 course days request revision material", () => {
  const lesson = { user: { uid: "learner" }, level: "C1", day: 28, writingPrompt: "Aufgabe" };
  expect(referenceRequest(lesson)).toEqual({ day: 28, writingPrompt: "Aufgabe" });
  expect(referenceRequest({ ...lesson, level: "B2" })).toBeUndefined();
  expect(referenceRequest({ ...lesson, day: 29 })).toBeUndefined();
  expect(referenceRequest({ ...lesson, user: null })).toBeUndefined();
  expect(referenceRequest({ ...lesson, program: "Kiswahili" })).toBeUndefined();
});

test("four due recalls follow 1, 3, 7 and 14 days and then mark the entry mastered", () => {
  let now = 10000;
  let revision = initialRevision(now);
  for (const interval of [1, 3, 7, 14]) {
    expect(revision.dueAt).toBe(now + interval * DAY);
    expect(revisionStatus(revision, now)).toBe("Learning");
    expect(nextRevision(revision, true, now)).toBe(revision);
    now = revision.dueAt;
    expect(revisionStatus(revision, now)).toBe("Due for revision");
    revision = nextRevision(revision, true, now);
  }
  expect(revision).toEqual({ step: 4, dueAt: null });
  expect(revisionStatus(revision, now)).toBe("Mastered");
  expect(nextRevision(revision, false, now)).toEqual(initialRevision(now));
});

test("quick revision caps complete lines at 100 words including headings", () => {
  const claim = "Medienkompetenz durch gezielte Bildungsangebote nachhaltig stärken";
  const materials = {
    original: [{ claim, reason: "Not in quick view", example: "Not in quick view" }],
    suggested: Array.from({ length: 4 }, () => ({ claim })),
    vocabulary: Array.from({ length: 5 }, () => ({ term: "Glaubwürdigkeit", meaning: "credibility of information" })),
    phrases: Array(4).fill("Zusammenfassend lässt sich feststellen dass"),
    mistakes: Array.from({ length: 5 }, () => ({ wrong: "zu unterscheiden", correct: "unterscheiden" })),
  };
  const sections = quickReferenceSections(materials);
  expect(sections.flat(2).join(" ").split(/\s+/).length).toBeLessThanOrEqual(100);
  expect(sections.flat(2)).toContain(claim);
  expect(sections.flat(2).join(" ")).not.toContain("Not in quick view");
  expect(sections.find(([heading]) => heading === "Typische Fehler")[1].length).toBeLessThanOrEqual(2);
});
