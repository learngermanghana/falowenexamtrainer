import React from "react";
import { render, screen } from "@testing-library/react";
import lesson from "./selfLearningLessons/c1/day2KulturUndIdentitaet";
import { alignC1LessonContent } from "./c1ContentRefresh";
import { getStandardWritingConfig } from "./standardLessonJourney";
import { C1_DAY2_WRITING_CONTEXT, C1_DAY2_WRITING_POINTS, C1_DAY2_WRITING_TITLE } from "./c1Day2WritingTask";
import WritingTaskPrompt from "../components/WritingTaskPrompt";
import GuidedWritingWorkspace from "../components/GuidedWritingWorkspace";
import C1SpeakGrammarGuide from "../components/C1SpeakGrammarGuide";
import guide from "./selfLearningLessons/c1/day2LearningSpeakingGuide";

jest.mock("../context/AuthContext", () => ({ useAuth: () => ({}) }));
jest.mock("../context/ToastContext", () => ({ useToast: () => ({ showToast: jest.fn() }) }));

test("Day 2 renders the replacement Stellungnahme and aligns the guided builder", () => {
  const aligned = alignC1LessonContent(lesson);
  render(<WritingTaskPrompt lesson={aligned} />);
  expect(screen.getByText(C1_DAY2_WRITING_TITLE + ".")).toBeTruthy();
  expect(screen.getByText(new RegExp(C1_DAY2_WRITING_CONTEXT.slice(0, 45)))).toBeTruthy();
  C1_DAY2_WRITING_POINTS.forEach(point => expect(screen.getByText(point)).toBeTruthy());
  expect(aligned.writingTopic).not.toContain("Wie stark prägt Kultur die persönliche Identität");
  expect(aligned.tasks.writing).toBe(aligned.writingTopic);
  const config = getStandardWritingConfig(aligned);
  expect(config.writingPromptBullets).toEqual(C1_DAY2_WRITING_POINTS);
  C1_DAY2_WRITING_POINTS.forEach((point, index) => expect(config.questions[index + 1].question).toBe(point));
});

test("Day 2 writing offers one German draft field", () => {
  const config = getStandardWritingConfig(alignC1LessonContent(lesson));
  render(<GuidedWritingWorkspace config={config} storageKey="test-c1-day2" />);
  expect(screen.getAllByRole("textbox")).toHaveLength(1);
  expect(screen.queryByRole("textbox", { name: "My writing points" })).toBeNull();
  expect(screen.getByText("Schreibe deine Stellungnahme auf Deutsch in das Textfeld unten.")).toBeTruthy();
});

test.each([
  ["B2", "Stellungnahme", "Your opinion essay"],
  ["B2", "Formelle E-Mail", "Your formal letter"],
  ["C2", "Stellungnahme", "Your opinion essay"],
])("%s %s uses a single draft field", (level, taskType, fieldName) => {
  render(<GuidedWritingWorkspace config={{ level, taskType }} storageKey={`test-${level}-${taskType}`} />);
  expect(screen.getAllByRole("textbox")).toHaveLength(1);
  expect(screen.getByRole("textbox", { name: fieldName })).toBeTruthy();
  expect(screen.queryByText("Step 1 · My points first")).toBeNull();
});

test("Day 2 speaking presents the existing Leitfrage and a list of examples", () => {
  const aligned = alignC1LessonContent(lesson);
  render(<C1SpeakGrammarGuide lesson={aligned} branchesOverride={guide.speaking.branches} pointsOnly />);
  expect(screen.getByText(/Inwiefern entsteht kulturelle Identität/)).toBeTruthy();
  expect(screen.getAllByRole("listitem")).toHaveLength(guide.speaking.branches.length);
  guide.speaking.branches.forEach(({ example }) => expect(screen.getByText(example)).toBeTruthy());
  expect(screen.getAllByText("Leitfrage:")).toHaveLength(1);
});
