import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import lesson from "./selfLearningLessons/c1/day2KulturUndIdentitaet";
import day5 from "./selfLearningLessons/c1/day5BeruflicheEntwicklung";
import { C1_APPROVED_OPINION_ESSAY_TEMPLATE } from "./c1ApprovedOpinionEssayTemplate";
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
  expect(screen.queryByText("Main writing task")).toBeNull();
  expect(screen.queryByText("Schreibe deine Stellungnahme auf Deutsch in das Textfeld unten.")).toBeNull();
  const draft = screen.getByRole("textbox", { name: "Your opinion essay" });
  expect(draft.value).toBe("");
  fireEvent.click(screen.getByRole("button", { name: "Insert template" }));
  expect(draft.value).toBe(C1_APPROVED_OPINION_ESSAY_TEMPLATE);
  fireEvent.change(draft, { target: { value: "" } });
  expect(draft.value).toBe("");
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

test("Day 2 speaking presents one question and five complete ideas without separate starters", () => {
  const aligned = alignC1LessonContent(lesson);
  render(<C1SpeakGrammarGuide lesson={aligned} branchesOverride={guide.speaking.branches} pointsOnly />);
  expect(screen.getByText(/Inwiefern entsteht kulturelle Identität/)).toBeTruthy();
  expect(screen.getAllByRole("listitem")).toHaveLength(5);
  expect(screen.queryByText("Die Sprache prägt die Identität, indem ...")).toBeNull();
  expect(screen.getByText("Sprache")).toBeTruthy();
  expect(screen.queryByText("Leitfrage:")).toBeNull();
});

test("Day 5 is a Stellungnahme rather than a formal email", () => {
  const aligned = alignC1LessonContent(day5);
  const config = getStandardWritingConfig(aligned);
  expect(aligned.writingTaskType).toMatch(/Stellungnahme/);
  expect(config.writingTaskType).toMatch(/Stellungnahme/);
  expect(config.writingPromptBullets).toHaveLength(4);
  render(<GuidedWritingWorkspace config={config} storageKey="test-c1-day5-opinion" />);
  expect(screen.queryByRole("textbox", { name: "Your formal letter" })).toBeNull();
  const draft = screen.getByRole("textbox", { name: "Your opinion essay" });
  fireEvent.click(screen.getByRole("button", { name: "Insert template" }));
  expect(draft.value).toBe(C1_APPROVED_OPINION_ESSAY_TEMPLATE);
});

test("B2 explicit formal task keeps the appropriate template and one editor", () => {
  render(<GuidedWritingWorkspace config={{ level: "B2", writingTaskType: "B2 formal message / Formelle Nachricht", starterTemplate: "Sehr geehrte Damen und Herren, ..." }} storageKey="test-b2-compact-formal" />);
  const draft = screen.getByRole("textbox", { name: "Your formal letter" });
  expect(draft.value).toBe("");
  expect(screen.queryByText("Main writing task")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Insert template" }));
  expect(draft.value).toContain("Sehr geehrte Damen und Herren");
});
