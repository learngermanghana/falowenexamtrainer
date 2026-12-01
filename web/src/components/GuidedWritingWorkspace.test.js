import {
  C1_OPINION_ESSAY_TEMPLATE,
  LEGACY_C1_OPINION_ESSAY_TEMPLATES,
  migrateC1OpinionTemplateDraft,
  migrateGuidedWritingState,
  usesSingleWritingAndAnalysisBox,
} from "./GuidedWritingWorkspace";
import b2 from "../data/writingQuestionBuilders/b2Day1PersoenlicheIdentitaet";
import c1 from "../data/writingQuestionBuilders/c1Day2KulturUndIdentitaet";

test("B2 and C1 guided routes use exactly five existing questions", () => {
  expect(b2.questions).toHaveLength(5);
  expect(c1.questions).toHaveLength(5);
});

test("B2 and C1 use one shared writing and analysis box", () => {
  expect(usesSingleWritingAndAnalysisBox({ level: "B2" })).toBe(true);
  expect(usesSingleWritingAndAnalysisBox({ level: "c1" })).toBe(true);
  expect(usesSingleWritingAndAnalysisBox({ level: "C2" })).toBe(true);
  expect(usesSingleWritingAndAnalysisBox({ level: "B1" })).toBe(false);
});

test("old final-view drafts migrate to protected manual combined text", () => {
  expect(migrateGuidedWritingState({ answers: { a: "one" }, finalEssay: "edited", view: "final", updatedAt: "date" })).toMatchObject({
    answers: { a: "one" },
    finalEssay: "edited",
    combinedDraftMode: "manual",
    updatedAt: "date",
  });
});

test("old question-only drafts remain automatic", () => {
  expect(migrateGuidedWritingState({ answers: { a: "one" }, view: "questions" }).combinedDraftMode).toBe("auto");
});

test("C1 opinion writing uses the same new scaffold in the fallback workspace", () => {
  expect(C1_OPINION_ESSAY_TEMPLATE.split(/\n\n+/)).toHaveLength(5);
  ["öffentlichen Diskurs","In Anbetracht","am Beispiel","Ungeachtet","Eine erfolgversprechende Möglichkeit"].forEach(phrase => expect(C1_OPINION_ESSAY_TEMPLATE).toContain(phrase));
  expect(C1_OPINION_ESSAY_TEMPLATE).not.toContain("Zunächst lässt sich anführen");
  expect(C1_OPINION_ESSAY_TEMPLATE).not.toContain("der globalen Medien");
});

test.each(LEGACY_C1_OPINION_ESSAY_TEMPLATES)(
  "an untouched saved legacy C1 opinion template upgrades automatically",
  (legacyTemplate) => {
    expect(
      migrateC1OpinionTemplateDraft({
        text: legacyTemplate,
        level: "C1",
        opinionMode: true,
      }),
    ).toBe(C1_OPINION_ESSAY_TEMPLATE);
  },
);

test("a learner-edited C1 draft is never overwritten by template migration", () => {
  const editedDraft = `${LEGACY_C1_OPINION_ESSAY_TEMPLATES[0]}\n\nMein eigener Satz.`;
  expect(
    migrateC1OpinionTemplateDraft({
      text: editedDraft,
      level: "C1",
      opinionMode: true,
    }),
  ).toBe(editedDraft);
});
