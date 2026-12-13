import lesson from "./selfLearningLessons/c1/day9KonsumUndWerbung";
import { C1_APPROVED_OPINION_ESSAY_TEMPLATE } from "./c1ApprovedOpinionEssayTemplate";
import { getStandardWritingConfig } from "./standardLessonJourney";

test("C1 Course Book opinion writing uses the English-guided introduction, four content points and conclusion", () => {
  const config = getStandardWritingConfig(lesson);
  expect(config.taskType).toMatch(/C1 opinion essay|Stellungnahme/i);
  expect(config.opinionTemplate).toBe(C1_APPROVED_OPINION_ESSAY_TEMPLATE);
  expect(config.opinionTemplate.split(/\n\n+/)).toHaveLength(6);
  ["Das Thema","In Anbetracht","Diese Entwicklung lässt sich anschaulich am Beispiel","Ungeachtet","Eine erfolgversprechende Möglichkeit zur"].forEach(phrase => expect(config.opinionTemplate).toContain(phrase));
  expect(config.opinionTemplate).not.toContain("Zunächst lässt sich anführen");
  expect(config.opinionTemplate).not.toContain("trotz der Einwände");
  expect(config.opinionTemplate).not.toContain("kulturelle Identität");
});
