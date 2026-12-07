import React from "react";
import { render, screen } from "@testing-library/react";
import lesson from "./selfLearningLessons/c1/day2KulturUndIdentitaet";
import { alignC1LessonContent } from "./c1ContentRefresh";
import { getStandardWritingConfig } from "./standardLessonJourney";
import { C1_DAY2_WRITING_CONTEXT, C1_DAY2_WRITING_POINTS, C1_DAY2_WRITING_TITLE } from "./c1Day2WritingTask";
import WritingTaskPrompt from "../components/WritingTaskPrompt";
import C1AcademicExamPractice from "../components/C1AcademicExamPractice";
import { getC1DirectWritingConfig, getC1DirectWritingTask } from "../components/C1DirectWriting";
import { getC1Phase2Lesson } from "./c1Phase2Lessons";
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

test("Day 2 speaking presents one question and five points with starters and examples", () => {
  const aligned = alignC1LessonContent(lesson);
  render(<C1SpeakGrammarGuide lesson={aligned} branchesOverride={guide.speaking.branches} pointsOnly />);
  expect(screen.getByText(/Inwiefern entsteht kulturelle Identität/)).toBeTruthy();
  expect(screen.getAllByRole("listitem")).toHaveLength(10);
  expect(screen.getByText("Sprache")).toBeTruthy();
  expect(screen.queryByText("Leitfrage:")).toBeNull();
});


test("Day 4 direct exam task has four points and one blank formal editor without duplicated guidance", () => {
  const task = getC1Phase2Lesson(4);
  const config = { level: "C1", day: 4, taskType: "Formelle E-Mail", title: task.title, topic: [task.instruction, ...task.prompts].join("\\n"), targetWords: 120, questions: [] };
  localStorage.removeItem("test-c1-day4-direct");
  render(<><C1AcademicExamPractice day={4} tab="write" directWriting /><GuidedWritingWorkspace compact config={config} storageKey="test-c1-day4-direct" /></>);
  expect(screen.getByText(task.title)).toBeTruthy();
  expect(screen.getByText(task.instruction)).toBeTruthy();
  task.prompts.forEach(point => expect(screen.getByText(point)).toBeTruthy());
  expect(screen.getAllByRole("textbox")).toHaveLength(1);
  expect(screen.getByRole("textbox", { name: "Your formal letter" }).value).toBe("");
  expect(screen.queryByText("Main writing task")).toBeNull();
  expect(screen.queryByText("Insert formal letter template")).toBeNull();
  expect(screen.queryByText(/Diese Zusatzaufgabe/)).toBeNull();
  expect(screen.getByText(/Target: about 120/)).toBeTruthy();
  expect(screen.getByRole("button", { name: "Analyse my text" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Muster und Selbstcheck anzeigen" })).toBeTruthy();
});


test("All seven C1 academic writing days use one task with the matching format and target", () => {
  const days = Array.from({ length: 28 }, (_, index) => index + 1);
  expect(days.filter(day => getC1DirectWritingTask(day))).toEqual([4, 8, 12, 16, 20, 24, 28]);
  days.filter(day => getC1DirectWritingTask(day)).forEach(day => {
    const task = getC1DirectWritingTask(day);
    const config = getC1DirectWritingConfig(day);
    expect(task.prompts).toHaveLength(4);
    expect(config.targetWords).toBe(task.part === 2 ? 120 : 230);
    expect(config.taskType).toBe(task.part === 2 ? "Formelle E-Mail" : "Forumsbeitrag / Stellungnahme");
    task.prompts.forEach(point => expect(config.topic).toContain(point));
  });
});
