import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import A1Day14ModalVerbsWorkbookPage from "./A1Day14ModalVerbsWorkbookPage";
import A1WorkbookMediaPanel, {
  getA1WorkbookMediaResources,
  shouldSuppressA1WorkbookAiVideo,
} from "./A1WorkbookMediaPanel";

describe("A1 workbook media regression policy", () => {
  test("Day 13 shows only the latest teacher lecture", () => {
    const resources = getA1WorkbookMediaResources({ day: 13, chapter: "3.5" });
    const teacherVideos = resources.filter((resource) => resource.kind === "teacher");

    expect(teacherVideos).toHaveLength(1);
    expect(teacherVideos[0].url).toBe("https://youtu.be/rutNqBIcxXA");
    expect(resources.map((resource) => resource.url)).not.toContain("https://youtu.be/0aprj_rMWw8");
    expect(resources.filter((resource) => resource.kind === "ai").map((resource) => resource.url))
      .toContain("https://youtu.be/_awD0Xbsj78");
    expect(resources.map((resource) => resource.url)).not.toContain("https://youtu.be/eqSc_5p5uyQ");
  });

  test("Day 14 Kapitel 3.6 never restores an AI video from legacy lesson media", () => {
    expect(shouldSuppressA1WorkbookAiVideo(14, "3.6")).toBe(true);

    const resources = getA1WorkbookMediaResources({ day: 14, chapter: "3.6" });
    expect(resources.filter((resource) => resource.kind === "ai")).toEqual([]);

    const { container } = render(
      <A1WorkbookMediaPanel
        day={14}
        chapter="3.6"
        teacherVideo={{
          url: "https://youtu.be/0zps4OYwShg",
          title: "Modal Verbs · Teacher lecture",
        }}
        aiVideo={{
          url: "https://youtu.be/Wkj1-TnNUxY",
          title: "Modal Verbs · AI video",
        }}
      />,
    );

    expect(screen.getAllByText(/Teacher lecture/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/AI revision/i)).not.toBeInTheDocument();
    expect(container.innerHTML).not.toContain("Wkj1-TnNUxY");
  });

  test("Day 14 page blocks the global A1 AI-video header from re-injecting the retired video", () => {
    const { container } = render(
      <MemoryRouter initialEntries={["/campus/course/modal-verbs-day-14-3-6?radio=done"]}>
        <A1Day14ModalVerbsWorkbookPage />
      </MemoryRouter>,
    );

    expect(container.querySelector('[data-a1-grammar-video="true"]')).toBeInTheDocument();
    expect(container.querySelector('[data-a1-day14-ai-video="suppressed"]')).toBeInTheDocument();
    expect(container.innerHTML).not.toContain("Wkj1-TnNUxY");
  });
});

test("Day 2 uses the current teacher and AI lectures, including the old chapter alias", () => {
  for (const chapter of ["0.2", "1.1", "0.2_1.1"]) {
    expect(getA1WorkbookMediaResources({ day: 2, chapter })).toEqual([
      expect.objectContaining({ kind: "teacher", url: "https://youtu.be/pe01wPE4w7g" }),
      expect.objectContaining({ kind: "ai", url: "https://youtu.be/mjI8Zvc6cFs" }),
    ]);
  }
  expect(getA1WorkbookMediaResources({ day: 2, chapter: "1.2" })).toEqual([]);
  const { container } = render(<A1WorkbookMediaPanel day={2} chapter="0.2" includeMusic={false}
    teacherVideo="https://youtu.be/uhFgKp4WVEc" aiVideo="https://youtu.be/pCQVdJGsvtk" />);
  expect(Array.from(container.querySelectorAll("iframe"), frame => frame.getAttribute("src"))).toEqual([
    "https://www.youtube-nocookie.com/embed/pe01wPE4w7g",
    "https://www.youtube-nocookie.com/embed/mjI8Zvc6cFs",
  ]);
  expect(container.innerHTML).not.toContain("uhFgKp4WVEc");
  expect(container.innerHTML).not.toContain("pCQVdJGsvtk");
});
