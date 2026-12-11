import React from "react";
import { act, renderHook } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import {
  getAllowedWorkbookTabs,
  sanitizeA1WorkbookSearch,
  useA1WorkbookTabState,
} from "./A1SharedAssignmentWorkbookLayout";
import { A1_TUTOR_MARKED_OVERVIEW_GUIDANCE } from "./A1TutorMarkedOverviewGuidance";

const sections = [
  { key: "teil-1", label: "Teil 1" },
  { key: "teil-2", label: "Teil 2" },
  { key: "teil-3", label: "Teil 3" },
];

const assignment = {
  assignmentKey: "A1-test",
  day: 1,
  chapter: "0.1",
  sections,
};

describe("A1 tutor-marked workbook navigation", () => {
  test("orders Overview before Grammar and the Teil sections", () => {
    expect(getAllowedWorkbookTabs(sections, true)).toEqual([
      "overview",
      "grammar",
      "teil-1",
      "teil-2",
      "teil-3",
      "submit",
    ]);
  });

  test("opens Overview by default even when Grammar is available", () => {
    const wrapper = ({ children }) => (
      <MemoryRouter initialEntries={["/campus/course/a1-test-workbook"]}>{children}</MemoryRouter>
    );

    const { result } = renderHook(
      () => useA1WorkbookTabState({ assignment, sections, hasGrammar: true }),
      { wrapper },
    );

    expect(result.current.fallbackTab).toBe("overview");
    expect(result.current.activeTab).toBe("overview");
  });

  test("keeps an explicitly requested Grammar tab available", () => {
    const wrapper = ({ children }) => (
      <MemoryRouter initialEntries={["/campus/course/a1-test-workbook?workbookTab=grammar"]}>
        {children}
      </MemoryRouter>
    );

    const { result } = renderHook(
      () => useA1WorkbookTabState({ assignment, sections, hasGrammar: true }),
      { wrapper },
    );

    expect(result.current.activeTab).toBe("grammar");
  });

  test("switches the visible tab immediately when a workbook button is clicked", () => {
    const wrapper = ({ children }) => (
      <MemoryRouter initialEntries={["/campus/course/a1-test-workbook?workbookTab=submit"]}>
        {children}
      </MemoryRouter>
    );

    const { result } = renderHook(
      () => useA1WorkbookTabState({ assignment, sections, hasGrammar: true }),
      { wrapper },
    );

    expect(result.current.activeTab).toBe("submit");

    act(() => result.current.openTab("grammar"));
    expect(result.current.activeTab).toBe("grammar");

    act(() => result.current.openTab("teil-1"));
    expect(result.current.activeTab).toBe("teil-1");
  });

  test("preserves Radio completion and canonical A1 submit context", () => {
    const cleaned = sanitizeA1WorkbookSearch(
      "?radio=done&assignmentKey=A1-0.2&assignmentId=A1-0.2&level=A1&workbookTab=submit",
    );

    expect(cleaned.get("radio")).toBe("done");
    expect(cleaned.get("assignmentKey")).toBe("A1-0.2");
    expect(cleaned.get("assignmentId")).toBe("A1-0.2");
    expect(cleaned.get("level")).toBe("A1");
    expect(cleaned.get("workbookTab")).toBe("submit");
  });

  test("Overview tells students to read Grammar and apply it to the assignment", () => {
    expect(A1_TUTOR_MARKED_OVERVIEW_GUIDANCE).toContain("Read the notes and examples in Grammar");
    expect(A1_TUTOR_MARKED_OVERVIEW_GUIDANCE).toContain("open Workbook and complete every required Teil");
    expect(A1_TUTOR_MARKED_OVERVIEW_GUIDANCE).toContain("Select your answers or type them in the answer fields");
    expect(A1_TUTOR_MARKED_OVERVIEW_GUIDANCE).toContain("check your answers and press Submit Assignment");
  });
});
