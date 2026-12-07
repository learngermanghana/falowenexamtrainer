import { latestMarkedReferenceEntries, quickReferenceSections, initialRevision, nextRevision, referenceRequest, revisionStatus, revisionThemes, dailyRevisionEntries } from "./referenceBank";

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
  expect(sections.some(([heading]) => heading === "Typische Fehler")).toBe(false);
});

test("media arguments connect to multiple themes without AI", () => {
  expect(revisionThemes({topic:"Fake News",materials:{original:[{claim:"Medienkompetenz und Algorithmen"}],suggested:[]}})).toEqual(["Gesellschaft","Bildung","Technologie"]);
});
test("daily revision prioritizes at most three overdue lessons", () => {
  const entries = [4,2,1,3,5].map(day => ({day,revision:{step:0,dueAt:day}}));
  expect(dailyRevisionEntries(entries,4).map(x=>x.day)).toEqual([1,2,3]);
  expect(dailyRevisionEntries(entries,0)).toEqual([]);
});


test("latest marked C1 attempt wins per day regardless of score, order, or older full summary", () => {
  const old = { id: "old", level: "C1", day: 3, createdAt: "2026-12-01T10:00:00Z", score: 90, originalText: "Medienkompetenz sollte in Schulen gezielt gefördert werden." };
  const fresh = { ...old, id: "new", createdAt: "2026-12-07T10:00:00Z", score: 60, originalText: "Die Überprüfung der Quellen ist für die Gesellschaft besonders wichtig." };
  const otherDay = { ...old, day: 4, id: "other" };
  const results = latestMarkedReferenceEntries([old, otherDay, fresh, { ...fresh, day: 5, level: "B2" }]);
  expect(results.map(x => x.day).sort()).toEqual([3, 4]);
  expect(results.find(x => x.day === 3)).toMatchObject({ sourceAttemptId: "new", recovered: true });
  expect(results.find(x => x.day === 3).materials.original[0].claim).toContain("Überprüfung");
});

test("a newer marked attempt with no usable text does not promote an older attempt as latest", () => {
  const base = { level: "C1", day: 3, score: 70 };
  expect(latestMarkedReferenceEntries([
    { ...base, id: "old", createdAt: "2026-12-01T10:00:00Z", originalText: "Medienkompetenz sollte in Schulen gezielt gefördert werden." },
    { ...base, id: "new", createdAt: "2026-12-07T10:00:00Z", originalText: "Ja." }
  ])).toEqual([]);
});
