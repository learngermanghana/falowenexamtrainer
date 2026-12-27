import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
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
    expect(screen.getByRole("tab", { name: "My Feedback" })).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: /Finish/i })).not.toBeInTheDocument();
  });

  test("B2 lesson without Radio opens the new rotating lesson UI directly", () => {
    renderRegisteredLesson("B2", 28);

    expect(screen.queryByRole("heading", { name: "🎙️ Falowen Radio" })).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Learn" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Write" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "My Feedback" })).toBeInTheDocument();
  });

  test("C1 lesson without Radio opens the lesson UI directly", () => {
    renderRegisteredLesson("C1", 28);

    expect(screen.queryByRole("heading", { name: "🎙️ Falowen Radio" })).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Learn" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "My Feedback" })).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: /Finish/i })).not.toBeInTheDocument();
  });


  test("C1 Day 8 keeps the saved Schreiben video on the Write page", () => {
    renderRegisteredLesson("C1", 8);

    fireEvent.click(screen.getByRole("tab", { name: "Write" }));

    expect(screen.getByText("Watch before writing · Essay Ideas")).toBeInTheDocument();
    expect(screen.getByTitle("C1 Day 8 · Wohnen und Stadtentwicklung · Writing explanation")).toHaveAttribute(
      "src",
      "https://www.youtube.com/embed/VdczhJS9ClY",
    );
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
