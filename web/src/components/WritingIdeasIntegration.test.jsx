import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { getSelfLearningLessonComponent } from "./SelfLearningLessonRegistry";
import WritingCheatSheetTabs from "./WritingCheatSheetTabs";
import WritingTaskPrompt from "./WritingTaskPrompt";

jest.mock("react-router-dom", () => ({
  Link: ({ to, children }) => <a href={to}>{children}</a>,
  useNavigate: () => jest.fn(),
  useLocation: () => ({ pathname: "/campus/course", search: "?radio=done", hash: "" }),
}));
jest.mock("../context/ToastContext", () => ({
  useToast: () => ({ showToast: jest.fn() }),
}));
jest.mock("../context/AuthContext", () => ({
  useAuth: () => ({ studentProfile: null, user: null }),
}));

const lessons = ["B2", "C1"].flatMap(level =>
  Array.from({ length: 28 }, (_, i) => [level, i + 1])
);

beforeEach(() => {
  localStorage.clear();
  window.scrollTo = jest.fn();
});

test.each(lessons)("%s source Day %i offers compact ideas under its actual Write task", (level, day) => {
  const Lesson = getSelfLearningLessonComponent(level, day);
  render(<Lesson canonicalLesson={{ level, day, resources: {} }} />);
  const radio = screen.queryByRole("button", { name: /continue to workbook/i });
  if (radio) fireEvent.click(radio);
  fireEvent.click(screen.getByRole("tab", { name: "Write", exact: true }));
  const task = screen.getByRole("tabpanel", { name: "Schreiben Task" });
  const actualTaskPoints = Array.from(task.querySelectorAll(".workbook-writing-prompt ul > li, :scope > ul > li"), x => x.textContent);
  expect(actualTaskPoints.length).toBeGreaterThanOrEqual(4);
  expect(screen.getByRole("tab", { name: "Cheat Sheet" })).toBeVisible();
  fireEvent.click(screen.getByRole("tab", { name: "Ideas" }));
  const panel = screen.getByRole("tabpanel", { name: "Ideas" });
  const headings = within(panel).getAllByRole("heading", { level: 3 });
  const expectedPoints = level === "B2" && actualTaskPoints.length === 6 &&
    /^Einleitung:/i.test(actualTaskPoints[0]) && /^Schluss:/i.test(actualTaskPoints[5])
    ? actualTaskPoints.slice(1, -1) : actualTaskPoints;
  expect(headings.map(x => x.textContent.replace(/^\d+\. /, ""))).toEqual(expectedPoints);
  for (const list of within(panel).getAllByRole("list")) {
    const options = within(list).getAllByRole("listitem").map(x => x.textContent);
    expect(options.length).toBeGreaterThanOrEqual(3);
    expect(options.length).toBeLessThanOrEqual(4);
    expect(new Set(options).size).toBe(options.length);
    options.forEach(option => expect(option.split(/\s+/).length).toBeLessThanOrEqual(22));
  }
});

test("writing, cheat sheet and ideas are separate and switching preserves the draft", () => {
  const Lesson = getSelfLearningLessonComponent("C1", 8);
  render(<Lesson canonicalLesson={{ level: "C1", day: 8, resources: {} }} />);
  fireEvent.click(screen.getByRole("tab", { name: "Write", exact: true }));
  const editor = screen.getByLabelText(/^Your (formal letter|opinion essay|text|combined text)$/i);
  fireEvent.change(editor, { target: { value: "Mein eigener Entwurf" } });
  const taskTab = screen.getByRole("tab", { name: "Schreiben Task" });
  taskTab.focus();
  fireEvent.keyDown(taskTab, { key: "End" });
  expect(screen.getByRole("tab", { name: "Ideas" })).toHaveFocus();
  expect(screen.getByRole("heading", { name: /Erläutern Sie zentrale Ursachen/ })).toBeVisible();
  expect(editor).not.toBeVisible();
  fireEvent.click(screen.getByRole("tab", { name: "Cheat Sheet" }));
  expect(screen.queryByRole("tabpanel", { name: "Ideas" })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("tab", { name: "Schreiben Task" }));
  expect(editor).toBeVisible();
  expect(editor).toHaveValue("Mein eigener Entwurf");
});

test("ideas do not leak to another level or appear without the matching task", () => {
  const { rerender } = render(<WritingCheatSheetTabs level="A2" day={8}><div>Task</div></WritingCheatSheetTabs>);
  expect(screen.queryByRole("tab", { name: "Ideas" })).not.toBeInTheDocument();
  rerender(<WritingCheatSheetTabs level="C1" day={8}><WritingTaskPrompt lesson={{ writingPromptBullets: ["Other task"] }} /></WritingCheatSheetTabs>);
  expect(screen.queryByRole("tab", { name: "Ideas" })).not.toBeInTheDocument();
});
