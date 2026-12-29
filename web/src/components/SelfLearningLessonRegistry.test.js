import { getSpeakingLesson } from "../data/advancedSpeakingLessons";
import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { getSelfLearningLessonComponent, shouldSkipSelfLearningRadio } from "./SelfLearningLessonRegistry";
import { normalizeLesson } from "../data/lessonModel";

jest.mock("react-router-dom", () => ({
  Link: ({ to, children }) => <a href={to}>{children}</a>,
  useNavigate: () => jest.fn(),
  useLocation: () => ({
    pathname: "/campus/course/lesson/B2/1",
    search: "",
    hash: "",
  }),
}));

jest.mock("../context/ToastContext", () => ({
  useToast: () => ({ showToast: jest.fn() }),
}));

jest.mock("../context/AuthContext", () => ({
  useAuth: () => ({ studentProfile: null, user: null }),
}));

const radio = {
  key: "test-radio",
  title: "Test Radio Episode",
  youtubeId: "testVideoId",
  instruction: "Listen only.",
};

const renderRegisteredLesson = (level, day, falowenRadio = null) => {
  const Component = getSelfLearningLessonComponent(level, day);
  return render(
    <Component
      canonicalLesson={{ level, day, topic: "Test lesson", resources: { falowenRadio } }}
    />,
  );
};

beforeEach(() => {
  window.scrollTo = jest.fn();
});

describe("self-learning lesson Falowen Radio integration", () => {
  test("direct C1 workbook navigation skips a repeated Radio entrance", () => {
    expect(shouldSkipSelfLearningRadio("C1", "?radio=done")).toBe(true);
    expect(shouldSkipSelfLearningRadio("C1", "?view=write&radio=done")).toBe(true);
    expect(shouldSkipSelfLearningRadio("C1", "?view=radio&radio=done")).toBe(false);
    expect(shouldSkipSelfLearningRadio("C1", "")).toBe(false);
    expect(shouldSkipSelfLearningRadio("B2", "?radio=done")).toBe(false);
  });

  test("B2 Day 1 plays its approved Radio before the redesigned lesson", () => {
    renderRegisteredLesson("B2", 1, radio);

    expect(screen.getByRole("heading", { name: "🎙️ Falowen Radio" })).toBeInTheDocument();
    expect(screen.queryByText("Test Radio Episode")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /continue to workbook/i })).toBeInTheDocument();
  });

  test.each(Array.from({ length: 28 }, (_, index) => index + 1))("C1 Day %s opens Learn directly without old Radio or AI video", (day) => {
    renderRegisteredLesson("C1", day, radio);
    expect(screen.queryByRole("heading", { name: /Falowen Radio/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "AI video" })).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Learn" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "My Notes" })).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: /Finish/i })).not.toBeInTheDocument();
  });

  test("B2 lesson without Radio opens the new rotating lesson UI directly", () => {
    renderRegisteredLesson("B2", 28);

    expect(screen.queryByRole("heading", { name: "🎙️ Falowen Radio" })).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Learn" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Write" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "My Notes" })).toBeInTheDocument();
  });

  test("C1 lesson without Radio opens the lesson UI directly", () => {
    renderRegisteredLesson("C1", 28);

    expect(screen.queryByRole("heading", { name: "🎙️ Falowen Radio" })).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Learn" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "My Notes" })).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: /Finish/i })).not.toBeInTheDocument();
  });


  test("C1 Day 8 keeps the grammar video in Learn but not the generated video in Write", () => {
    renderRegisteredLesson("C1", 8);
    expect(screen.getByTitle("C1 Day 8 · Wohnen und Stadtentwicklung · AI video")).toHaveAttribute(
      "src",
      "https://www.youtube-nocookie.com/embed/o9GFN2Ko4FM",
    );

    fireEvent.click(screen.getByRole("tab", { name: "Write" }));

    expect(screen.queryByText("Watch before writing · Essay Ideas")).not.toBeInTheDocument();
    expect(screen.queryByTitle("C1 Day 8 · Wohnen und Stadtentwicklung · Writing explanation")).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Schreiben Task" })).toBeVisible();
    expect(screen.getByRole("tab", { name: "Ideas" })).toBeVisible();
    expect(screen.getByRole("tab", { name: "Cheat Sheet" })).toBeVisible();
  });

  test("A1 remains outside the B2/C1 self-learning registry and without generic Radio capability", () => {
    expect(getSelfLearningLessonComponent("A1", 1)).toBeNull();
    expect(normalizeLesson({ day: 1 }, "A1").resources.falowenRadio).toBeNull();
  });

  test("A2 keeps its four-part workbook behaviour and does not use the self-learning registry", () => {
    const lesson = normalizeLesson({ day: 1 }, "A2");

    expect(lesson.lessonType).toBe("fourPartWorkbook");
    expect(lesson.capabilities.fourPartWorkbook).toBe(true);
    expect(getSelfLearningLessonComponent("A2", 1)).toBeNull();
  });

  test("B1 keeps its four-part tutor-marked workbook behind its Radio entrance", () => {
    const lesson = normalizeLesson({ day: 1 }, "B1");

    expect(lesson.lessonType).toBe("fourPartWorkbook");
    expect(lesson.capabilities.fourPartWorkbook).toBe(true);
    expect(typeof getSelfLearningLessonComponent("B1", 1)).toBe("function");
  });
});

test.each(["B2", "C1"])("%s keeps new drafts separate and lets the learner restore work", level => {
  const confirm = jest.spyOn(window, "confirm").mockReturnValue(true);
  try {
    renderRegisteredLesson(level, 28);
    fireEvent.click(screen.getByRole("tab", { name: "Write" }));
    const editor = screen.getByLabelText(/^Your (formal letter|opinion essay|text|combined text)$/i);
    fireEvent.change(editor, { target: { value: "Mein Entwurf" } });
    fireEvent.click(screen.getByRole("button", { name: "Start new draft" }));
    expect(editor).toHaveValue("");
    fireEvent.click(screen.getByText(/Previous drafts on this device/));
    fireEvent.click(screen.getByRole("button", { name: "Restore draft" }));
    expect(editor).toHaveValue("Mein Entwurf");
  } finally {
    confirm.mockRestore();
    localStorage.clear();
  }
});

test.each(["B2", "C1"])("%s speaking supports recall, a timed attempt and manual completion", level => {
  jest.useFakeTimers();
  try {
    const { container } = renderRegisteredLesson(level, 28);
    fireEvent.click(screen.getByRole("tab", { name: "Speak" }));
    const points = () => container.querySelectorAll(".speak-points > li");
    expect(points()).toHaveLength(4);
    const model = points()[0].querySelector("p").textContent;
    fireEvent.click(screen.getByText(/Build an argument/));
    expect(container.querySelectorAll(".speak-lesson dd")).toHaveLength(level === "C1" ? 4 : 3);
    fireEvent.click(screen.getByRole("button", { name: "Memorise" }));
    expect(container).not.toHaveTextContent(model);
    fireEvent.click(points()[0].querySelector("button"));
    expect(points()[0]).toHaveTextContent(model);
    fireEvent.click(screen.getByRole("button", { name: "Practise" }));
    expect(container).not.toHaveTextContent(model);
    fireEvent.click(screen.getByRole("button", { name: "Start timer" }));
    act(() => jest.advanceTimersByTime(10000));
    expect(screen.getByRole("timer")).toHaveTextContent("02:50");
    fireEvent.click(screen.getByRole("button", { name: "Pause" }));
    act(() => jest.advanceTimersByTime(10000));
    expect(screen.getByRole("timer")).toHaveTextContent("02:50");
    fireEvent.click(screen.getByRole("button", { name: "Resume" }));
    act(() => jest.advanceTimersByTime(170000));
    expect(screen.getByRole("timer")).toHaveTextContent("00:00");
    expect(screen.getByRole("button", { name: "Practise with AI" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("checkbox", {name: /speaking practice|Sprechaufgabe/i})).not.toBeChecked();
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(screen.getByRole("timer")).toHaveTextContent("03:00");
  } finally {
    jest.useRealTimers();
  }
});

test.each(["B2", "C1"])("%s has a distinct worked speaking argument on every source day", level => {
  const questions = new Set();
  for (let day = 1; day <= 28; day++) {
    const { question, points, argument } = getSpeakingLesson(level, day);
    expect(question).toMatch(/\?$/);
    questions.add(question);
    expect(points).toHaveLength(4);
    expect(new Set(points.map(([cue]) => cue)).size).toBe(4);
    expect(points.every(row => row.length === 3 && row.every(Boolean))).toBe(true);
    expect(argument[0]).toBe(points[0][2]);
    expect(argument).toHaveLength(level === "B2" ? 3 : 4);
  }
  expect(questions.size).toBe(28);
});
