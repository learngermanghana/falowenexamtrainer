import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import fs from "fs";
import { MemoryRouter } from "react-router-dom";
import { ReadingStudentContext } from "../services/savedReadingPhrases";
import { getA1PracticeGame } from "../data/a1ChapterGames";
import path from "path";
import A1PracticeBookLayout, { selectPracticeBookVideos } from "./A1PracticeBookLayout";
import { applyA1WorkbookSectionTabs } from "./A1WorkbookSectionTabs";

jest.mock("./A1WorkbookMediaPanel", () => ({
  getA1WorkbookMediaResources: () => [
    { kind: "teacher", key: "teacher-a1", url: "https://youtu.be/teacher01" },
    { kind: "ai", key: "ai-a1", url: "https://youtu.be/ai01" },
    { kind: "ai", key: "ai-duplicate", url: "https://www.youtube.com/watch?v=ai01" },
  ],
  getYouTubeVideoId: (url) => url.includes("watch?v=")
    ? url.split("watch?v=")[1] : url.split("/").pop(),
}));

jest.mock("./WorkbookDayMusic", () => ({
  __esModule: true,
  default: ({ day }) => <div data-testid="existing-day-music">Published music for Day {day}</div>,
  normalizeWorkbookSong: (track, level, day) =>
    track?.coursebook && track?.level === level && track?.day === day
      && track?.approved && track?.objectKey?.startsWith("music/a1/day-")
      ? track : null,
}));

const day13Song = {
  id: "a1-day-13-test", level: "A1", day: 13, approved: true, coursebook: true,
  objectKey: "music/a1/day-13/revision.mp3",
};
const response = (value) => ({ ok: true, json: async () => value });

describe("A1 independent practice book presentation", () => {
  const originalFetch = global.fetch;
  beforeAll(() => {
    global.fetch = jest.fn((url) => Promise.resolve(response(
      url.includes("catalog.json") ? { tracks: [day13Song] } : { ok: true, tracks: [] },
    )));
  });
  afterAll(() => { global.fetch = originalFetch; });

  test("keeps one AI resource, all original exercises and a separate Music tab", async () => {
    const { container } = render(
      <A1PracticeBookLayout day={13} chapter="3.5" title="Revision" overview="Review numbers and time.">
        <label>Original exercise <input aria-label="Original exercise" /></label>
      </A1PracticeBookLayout>
    );

    // The canonical teacher + AI players appear above the practice book;
    // no duplicate video links or third embed belongs inside this layout.
    expect(container.querySelectorAll('[data-a1-practice-resources] a')).toHaveLength(0);
    expect(container.querySelectorAll('[data-a1-practice-book-layout] iframe')).toHaveLength(0);
    const practiceNavigation = container.querySelector('[data-a1-practice-tabs]');
    expect(practiceNavigation.style.border).toContain("2px solid");
    expect(practiceNavigation.style.background).toContain("linear-gradient");
    expect(screen.getByRole("button", { name: "Overview" })).toHaveStyle({
      fontWeight: "900",
      minHeight: "50px",
    });
    expect(screen.getByText("Review numbers and time.")).toBeTruthy();
    const musicSlot = practiceNavigation.querySelector("[data-a1-practice-music-slot]");
    const workbookTab = screen.getByRole("button", { name: "Workbook" });
    const siblingOrder = Array.from(practiceNavigation.children);
    expect(musicSlot).toHaveAttribute("data-a1-practice-music-slot", "loading");
    expect(musicSlot).toHaveStyle({ flex: "1 1 112px", minHeight: "50px" });
    expect(musicSlot).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("button", { name: /Music/ })).toBeNull();

    const musicTab = await screen.findByRole("button", { name: /Music/ });
    expect(musicTab.parentElement).toBe(musicSlot);
    expect(musicSlot).not.toHaveAttribute("aria-hidden");
    expect(musicSlot).toHaveStyle({ flex: "1 1 112px", minHeight: "50px" });
    expect(Array.from(practiceNavigation.children)).toEqual(siblingOrder);
    expect(screen.getByRole("button", { name: "Workbook" })).toBe(workbookTab);

    fireEvent.click(screen.getByRole("button", { name: "Workbook" }));
    const exercise = screen.getByRole("textbox", { name: "Original exercise" });
    fireEvent.change(exercise, { target: { value: "sechsundfünfzig" } });
    fireEvent.click(screen.getByRole("button", { name: "Overview" }));
    fireEvent.click(screen.getByRole("button", { name: "Workbook" }));
    expect(screen.getByRole("textbox", { name: "Original exercise" }).value).toBe("sechsundfünfzig");

    fireEvent.click(screen.getByRole("button", { name: /Music/ }));
    expect(screen.getByTestId("existing-day-music")).toHaveTextContent("Day 13");
    expect(container.querySelector('[data-a1-practice-panel="workbook"]')).toHaveAttribute("hidden");
    expect(container.querySelectorAll('[data-a1-practice-tabs]')).toHaveLength(1);
  });

  test("Day 13 opens the existing ticket game and keeps typed workbook answers", async () => {
    render(
      <MemoryRouter>
        <ReadingStudentContext.Provider value="practice-learner">
          <A1PracticeBookLayout day={13} chapter="3.5" title="Revision">
            <label>Number in German <input /></label>
          </A1PracticeBookLayout>
        </ReadingStudentContext.Provider>
      </MemoryRouter>
    );
    fireEvent.click(screen.getByRole("button", { name: "Workbook" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Number in German" }), {
      target: { value: "vierzehn" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Game" }));
    expect(await screen.findByRole("button", { name: "14 Euro" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Game" })).toHaveAttribute("aria-current", "page");
    expect(screen.queryByRole("textbox", { name: "Number in German" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Workbook" }));
    expect(screen.getByRole("textbox", { name: "Number in German" })).toHaveValue("vierzehn");
  });

  test.each([
    [3, "1.1", "A1-1.2"], [3, "1.2", "A1-1.2"], [5, "1.2", "A1-1.3"],
    [6, "2.3", "A1-2.3"], [13, "3.5", "A1-3.5"], [14, "3.6", "A1-3.6"],
    [15, "4.7", "A1-4.7"],
  ])("Day %i / chapter %s resolves to the correct published game", (day, chapter, id) => {
    expect(getA1PracticeGame(day, chapter)?.id).toBe(id);
  });

  test("does not guess a chapter game for orientation or ambiguous Day 16", () => {
    expect(getA1PracticeGame(0, "")).toBeNull();
    expect(getA1PracticeGame(16, "")).toBeNull();
    expect(getA1PracticeGame(16, "10")?.id).toBe("A1-10");
  });

  test("does not show a Music tab on a day without a published song", async () => {
    const { container } = render(
      <A1PracticeBookLayout day={6} chapter="2.3" title="Family">
        <p>Unchanged family vocabulary and questions</p>
      </A1PracticeBookLayout>
    );
    const slot = container.querySelector("[data-a1-practice-music-slot]");
    await waitFor(() => expect(slot).toHaveAttribute("data-a1-practice-music-slot", "ready"));
    expect(slot).toHaveStyle({ visibility: "hidden", minHeight: "50px" });
    expect(screen.queryByRole("button", { name: /Music/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Workbook" }));
    expect(screen.getByText("Unchanged family vocabulary and questions")).toBeTruthy();
  });

  test("does not allow the old Teil navigation to coexist with independent practice tabs", () => {
    const { container } = render(
      <A1PracticeBookLayout day={13} chapter="3.5" title="Revision">
        <p>All original practice exercises</p>
      </A1PracticeBookLayout>
    );
    const legacyNav = document.createElement("nav");
    legacyNav.setAttribute("data-a1-teil-navigation", "true");
    legacyNav.innerHTML = "<button>Overview</button><button>Teil 1</button>";
    container.appendChild(legacyNav);
    expect(applyA1WorkbookSectionTabs(document, {
      pathname: "/campus/course/a1-day-13-revision-numbers-time-and-prices-workbook",
      search: "?radio=done",
    })).toBe(false);
  });

  test("only independent A1 practice book routes are wrapped", () => {
    const app = fs.readFileSync(path.resolve(process.cwd(), "src/App.js"), "utf8");
    for (const day of [3, 5, 6, 13, 14]) {
      expect(app).toContain("withA1PracticeBook(" + day + ",");
    }
    expect(app).toMatch(/path="\/campus\/course\/a1-day-13-revision-numbers-time-and-prices-workbook"\s+element=\{withA1PracticeBook\(13, "3.5"/);
    expect(app).toMatch(/path="\/campus\/course\/a1-day-3-kapitel-1-2-workbook"\s+element=\{withA1PracticeBook\(3, "1.2"/);
    expect(app).toContain('element={<A1Day12TwentyFourHourClockAndDatesWorkbookPage />}');
    expect(app).toContain('element={<A1Day3PronounsIntroducingYourselfWorkbookPage />}');
    expect(app).toContain('element={<A1Day17InstructionsDirectionsKapitel11WorkbookPage />}');
    const day3 = fs.readFileSync(path.resolve(process.cwd(), "src/components/A1Day3SchreibenSprechenKapitel11WorkbookPage.js"), "utf8");
    expect(day3).toContain("hidePracticeMedia = false");
    expect(day3).toContain("<A1Day3SchreibenSprechenKapitel11WorkbookPageLegacy />");
    // The formerly page-specific Day 3 AI video is retained in the canonical
    // top video registry, so removing duplicate inline links does not lose it.
    const dictionary = fs.readFileSync(path.resolve(process.cwd(), "src/data/lessonVideoDictionary.js"), "utf8");
    expect(dictionary).toContain('key: "ai-lesson-video-1-1-self-practice"');
    expect(dictionary).toContain('chapter: "1.1"');
    expect(dictionary).toContain("https://youtu.be/LdCVsY-SFTg");
    expect(day3).toContain("https://youtu.be/LdCVsY-SFTg");
  });
});
