import fs from "fs";
import path from "path";
import { A1_ASSIGNMENT_ORDER, A1_ASSIGNMENT_REGISTRY } from "../data/a1AssignmentRegistry";
import { getA1CanonicalLesson, getA1CanonicalLessonForLegacyRoute } from "../data/a1CanonicalLessonCatalog";
import { getA1TutorDraftProfile } from "../data/a1TutorDraftProfiles";
import { buildA1WorkbookSubmissionText } from "../utils/a1WorkbookDraft";
import { validateA1CanonicalSubmissionCompleteness } from "./A1CanonicalSubmissionPanel";

describe("A1 Day 2 unified foundations assignment", () => {
  test("has one current assignment and keeps old identities readable", () => {
    expect(A1_ASSIGNMENT_ORDER.filter(id => ["A1-0.2", "A1-1.1", "A1-0.2_1.1"].includes(id))).toEqual(["A1-0.2_1.1"]);
    expect(A1_ASSIGNMENT_REGISTRY["A1-0.2"]).toBeDefined();
    expect(A1_ASSIGNMENT_REGISTRY["A1-1.1"]).toBeDefined();
    expect(getA1CanonicalLesson("0.2")?.assignmentKey).toBe("A1-0.2_1.1");
    expect(getA1CanonicalLessonForLegacyRoute({ day: 2, identity: "1.1" })?.assignmentKey).toBe("A1-0.2_1.1");
    expect(getA1CanonicalLessonForLegacyRoute({ day: 3, identity: "1.1" })?.kind).toBe("practice");
  });
  test("uses five aligned 20-mark sections and separate draft storage", () => {
    const assignment = A1_ASSIGNMENT_REGISTRY["A1-0.2_1.1"];
    expect(assignment.sections.map(s => s.key)).toEqual(["teil-1", "teil-2", "teil-3", "teil-4", "teil-5"]);
    const profile = getA1TutorDraftProfile(assignment.assignmentKey);
    expect(Object.keys(profile.sections)).toEqual(assignment.sections.map(s => s.key));
    expect(profile.sections["teil-5"].writing).toBe(true);
    expect(profile.sections["teil-1"].items[4]).toMatchObject({ number: 5, type: "short" });
    expect(profile.sections["teil-2"].items.every(item => item.type === "choice")).toBe(true);
    for (const key of ["teil-1", "teil-2", "teil-3", "teil-4"]) {
      expect(profile.sections[key].items).toHaveLength(5);
    }
    const source = fs.readFileSync(path.join(__dirname, "A1Day2UnifiedWorkbookPage.js"), "utf8");
    expect(source).toContain("100 marks");
    expect(source).toContain("Review & Submit");
    expect(source).toContain('fallbackAssignmentKey="A1-0.2_1.1"');
    expect(source).toContain("Phonetisches Wörter-Rätsel");
    expect(source).toContain("du oder Sie?");
    expect(source).toContain("kah – ah – tay – tset – ay");
    expect(source).not.toContain("DeE6LKXyLWs");
    expect(source).not.toContain("Teil 4 · Verbkonjugation");
    expect(source).toContain("Teil 4 · Buchstabieren");
    expect(profile.sections["teil-4"].items.every(item => item.type === "choice")).toBe(true);
  });
});

test("V3 tags new submissions and does not reuse V2 Teil 2, Teil 3 or Teil 4 drafts", () => {
  const assignment = A1_ASSIGNMENT_REGISTRY["A1-0.2_1.1"];
  const sections = { "teil-1": { answers: {1: "B"} }, "teil-2": { answers: {1: "C"} }, "teil-3": { answers: {1: "A"} }, "teil-4": { answers: {1: "lerne"} }, "teil-5": { text: "Ich heisse Anna." } };
  const old = buildA1WorkbookSubmissionText({ assignment, draft: { assignmentKey: assignment.assignmentKey, sections } });
  expect(old).toContain("A1-DAY2-ALPHABET-PRONOUNS-V3");
  expect(old).not.toContain("TEIL 2");
  expect(old).not.toContain("TEIL 3");
  expect(old).not.toContain("TEIL 4");
  expect(old).toContain("Ich heisse Anna.");
  const next = buildA1WorkbookSubmissionText({ assignment, draft: { assignmentKey: assignment.assignmentKey, readingRevision: "a1-day2-alphabet-pronouns-v3", sections: { ...sections, "teil-4": { answers: {1: "A"} } } } });
  expect(next).toContain("TEIL 4\n1. A");
  expect(validateA1CanonicalSubmissionCompleteness({ assignmentKey: assignment.assignmentKey, text: old.replace("A1-DAY2-ALPHABET-PRONOUNS-V3", "") }).ok).toBe(false);
});

describe("A1 Day 2 personal pronoun notes", () => {
  test("introduces singular subject pronouns and formal Sie without plural rows or conjugation lessons", () => {
    const source = fs.readFileSync(path.join(__dirname, "A1Day2UnifiedGrammarPage.js"), "utf8");
    expect(source).toContain("Personalpronomen · Personal Pronouns");
    const rows = [...source.matchAll(/^  \["([^"]+)",/gm)].map(match => match[1]);
    expect(rows).toEqual(["ich", "du", "er", "sie", "es", "Sie"]);
    expect(source).not.toContain("Das deutsche Alphabet");
    expect(source).not.toContain("Erste Verben im Präsens");
    expect(source).toContain("du oder Sie?");
  });
});

describe("A1 Day 2 personal pronoun notes", () => {
  test("introduces singular subject pronouns and formal Sie without plural rows or conjugation lessons", () => {
    const source = fs.readFileSync(path.join(__dirname, "A1Day2UnifiedGrammarPage.js"), "utf8");
    expect(source).toContain("Personalpronomen · Personal Pronouns");
    const rows = [...source.matchAll(/^  \["([^"]+)",/gm)].map(match => match[1]);
    expect(rows).toEqual(["ich", "du", "er", "sie", "es", "Sie"]);
    expect(source).not.toContain("Das deutsche Alphabet");
    expect(source).not.toContain("Erste Verben im Präsens");
    expect(source).toContain("du oder Sie?");
  });
});
