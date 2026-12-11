import fs from "fs";
import path from "path";
import {
  buildCompletedRadioHref,
  buildCompletedRadioSearch,
  hasPlayableRadioResource,
  isFalowenRadioResource,
  openCompletedWorkbook,
  resolveRadioFirstWorkbookResource,
  shouldShowRadioFirst,
} from "./RadioFirstWorkbookGate";

describe("RadioFirstWorkbookGate navigation", () => {
  it("preserves the requested workbook section and adds the completed radio flag", () => {
    expect(buildCompletedRadioSearch("?view=submit")).toBe("?view=submit&radio=done");
    expect(buildCompletedRadioSearch("?view=hoeren")).toBe("?view=hoeren&radio=done");
  });

  it("removes the explicit Radio view after the Radio step is completed", () => {
    expect(buildCompletedRadioSearch("?view=radio")).toBe("?radio=done");
  });

  it("builds the correct B1 section URL after Radio", () => {
    expect(
      buildCompletedRadioHref({
        pathname: "/campus/course/lesson/B1/15",
        search: "?view=schreiben",
        hash: "",
      })
    ).toBe("/campus/course/lesson/B1/15?view=schreiben&radio=done");
  });

  it("uses direct browser navigation so Continue always opens the workbook", () => {
    const assign = jest.fn();
    const opened = openCompletedWorkbook(
      {
        pathname: "/campus/course/lesson/B1/15",
        search: "?view=submit",
        hash: "",
      },
      { location: { assign } }
    );

    expect(opened).toBe(true);
    expect(assign).toHaveBeenCalledWith(
      "/campus/course/lesson/B1/15?view=submit&radio=done"
    );
  });
});

describe("A1 direct Radio destinations", () => {
  test.each([
    [2, "0.2", "A1-0.2_1.1", "/campus/course/a1-day-2-foundations-workbook"],
    [2, "1.1", "A1-0.2_1.1", "/campus/course/a1-day-2-foundations-workbook"],
    [3, "1.2", "A1-1.2", "/campus/course/a1-day-3-pronouns-introducing-yourself-workbook"],
    [9, "5", "A1-5", "/campus/course/a1-chapter-5-german-cases-workbook"],
    [16, "9", "A1-9", "/campus/course/a1-day-16-food-and-negation-food-and-daily-life-workbook"],
    [16, "10", "A1-10", "/campus/course/a1-day-16-food-and-negation-kapitel-10-workbook"],
    [20, "12.3", "A1-12.3", "/campus/course/letter-writing-intro-german-a1-day-12-3"],
  ])("opens Day %s chapter %s with canonical tutor assignment identity", (day, chapter, assignmentKey, path) => {
    const href = buildCompletedRadioHref({
      pathname: `/campus/course/lesson/A1/${day}`,
      search: `?chapter=${chapter}&hub=1`,
    });
    const url = new URL(href, "https://www.falowen.app");
    expect(url.pathname).toBe(path);
    expect(url.searchParams.get("assignmentKey")).toBe(assignmentKey);
    expect(url.searchParams.get("assignmentId")).toBe(assignmentKey);
    expect(url.searchParams.get("level")).toBe("A1");
    expect(url.searchParams.get("radio")).toBe("done");
    if (assignmentKey === "A1-12.3") {
      expect(url.searchParams.get("view")).toBe("workbook");
    }
  });

  test("chapter 12.2 opens its standalone Dative Prepositions resource, not a retired tutor assignment", () => {
    const href = buildCompletedRadioHref({
      pathname: "/campus/course/lesson/A1/18",
      search: "?chapter=12.2&hub=1",
    });
    const url = new URL(href, "https://www.falowen.app");
    expect(url.pathname).toBe("/campus/course/a1-12-2-dative-articles-mit-bei-zu");
    expect(url.searchParams.get("radio")).toBe("done");
    expect(url.searchParams.get("assignmentKey")).toBeNull();
    expect(url.searchParams.get("assignmentId")).toBeNull();
    expect(url.searchParams.get("view")).toBe("workbook");
  });

  test("returns an A1 grammar deep link to the grammar page after Radio", () => {
    const href = buildCompletedRadioHref({
      pathname: "/campus/course/lesson/A1/9",
      search: "?chapter=5&view=grammar",
    });
    expect(href).toBe("/campus/course/a1-day-9-nominative-and-accusative-cases?radio=done");
  });

  test("preserves an A1 Submit target through Radio", () => {
    const href = buildCompletedRadioHref({
      pathname: "/campus/course/lesson/A1/9",
      search: "?chapter=5&view=submit",
    });
    const url = new URL(href, "https://www.falowen.app");
    expect(url.pathname).toBe("/campus/course/a1-chapter-5-german-cases-workbook");
    expect(url.searchParams.get("view")).toBe("submit");
    expect(url.searchParams.get("radio")).toBe("done");
    expect(url.searchParams.get("assignmentKey")).toBe("A1-5");
  });

  test("keeps Day 3 chapter 1.1 self-practice separate from the Day 2 tutor assignment", () => {
    const href = buildCompletedRadioHref({
      pathname: "/campus/course/lesson/A1/3",
      search: "?chapter=1.1&hub=1",
    });
    expect(href).toBe(
      "/campus/course/a1-day-3-schreiben-sprechen-kapitel-1-1-workbook?radio=done"
    );
    expect(href).not.toContain("assignmentKey=A1-1.1");
  });
});


describe("Radio link gating", () => {
  test("requires a real URL or YouTube ID before showing a Radio page", () => {
    expect(hasPlayableRadioResource(null)).toBe(false);
    expect(hasPlayableRadioResource({})).toBe(false);
    expect(hasPlayableRadioResource({ youtubeId: "   " })).toBe(false);
    expect(hasPlayableRadioResource({ youtubeId: "abc123" })).toBe(true);
    expect(hasPlayableRadioResource({ url: "https://youtu.be/abc123" })).toBe(true);
  });

  test("shows the approved B2 Day 1 Radio but does not invent links for other days", () => {
    expect(shouldShowRadioFirst("B2", 1)).toBe(true);
    expect(resolveRadioFirstWorkbookResource("B2", 1)).toEqual(expect.objectContaining({ youtubeId: "tkWdHUjBPxg" }));
    expect(shouldShowRadioFirst("B2", 2)).toBe(false);
    expect(shouldShowRadioFirst("B2", 28)).toBe(false);
  });

  test("keeps B1 Day 14 on the approved Falowen Radio resource and rejects teacher-video substitution", () => {
    const radio = resolveRadioFirstWorkbookResource("B1", 14);
    expect(radio).toEqual(expect.objectContaining({
      key: "b1-day14-traditionelles-digitales-lernen-falowen-radio",
      youtubeId: "NS58BIySjx8",
    }));

    expect(isFalowenRadioResource(radio)).toBe(true);
    expect(isFalowenRadioResource({
      key: "b1-day14-teacher-lecture-video",
      title: "Teacher lecture video",
      url: "https://youtu.be/exampleTeacher",
    })).toBe(false);
  });

  test("keeps the retired C1 Radio gate closed even on a formerly configured day", () => {
    expect(shouldShowRadioFirst("C1", 11)).toBe(false);
  });
});

 test("Radio gate never renders an AI lesson video; the workbook owns that resource", () => {
  const gate = fs.readFileSync(path.join(__dirname, "RadioFirstWorkbookGate.js"), "utf8");
  const media = fs.readFileSync(path.join(__dirname, "A1WorkbookMediaPanel.jsx"), "utf8");
  expect(gate).not.toContain("getA1Day2UnifiedAiVideo");
  expect(gate).not.toContain("AI lesson video");
  expect(media).toContain("getA1Day2UnifiedAiVideo");
});
