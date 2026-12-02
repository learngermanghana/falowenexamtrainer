import React, { useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import {
  A2_B1_WORKBOOK_TABS_WITH_GRAMMAR,
  AdvancedSelfLearningTabNav,
  STANDARD_WORKBOOK_TABS,
  WorkbookTabNav,
} from "./StandardWorkbookComponents";
import {
  mergeLessonSearchIntoRoute,
  normalizeA1SectionView,
  normalizeA2B1SectionView,
  normalizeAdvancedSectionView,
} from "../utils/lessonSectionDeepLinks";

jest.mock("./WorkbookSubmissionCaptureRuntime", () => () => null);

beforeAll(() => {
  HTMLElement.prototype.scrollIntoView = jest.fn();
});

afterAll(() => {
  delete HTMLElement.prototype.scrollIntoView;
});

const LocationProbe = () => {
  const location = useLocation();
  return <output data-testid="location-search">{location.search}</output>;
};

const StatefulWorkbookNav = ({ ariaLabel, tabs = A2_B1_WORKBOOK_TABS_WITH_GRAMMAR, initial = "sprechen" }) => {
  const [active, setActive] = useState(initial);
  return (
    <>
      <WorkbookTabNav
        activeTab={active}
        onChange={setActive}
        tabs={tabs}
        ariaLabel={ariaLabel}
        renderLegacyGrammarPanel={false}
      />
      <output data-testid="active-workbook-tab">{active}</output>
      <LocationProbe />
    </>
  );
};

const StatefulAdvancedNav = ({ day = 16, level = "C1" }) => {
  const [active, setActive] = useState("learn");
  return (
    <>
      <AdvancedSelfLearningTabNav level={level} day={day} activeTab={active} onChange={setActive} />
      <output data-testid="active-advanced-tab">{active}</output>
      <LocationProbe />
    </>
  );
};

describe("universal lesson section deep links", () => {
  test("keeps a section-specific PDF action beside the B1 shared navigation", () => {
    const printSpy = jest.spyOn(window, "print").mockImplementation(() => {});

    render(
      <MemoryRouter initialEntries={["/campus/course/b1-day-6-workbook"]}>
        <StatefulWorkbookNav ariaLabel="B1 Day 6 workbook sections" tabs={STANDARD_WORKBOOK_TABS} />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Save Teil 1 as PDF" }));
    expect(printSpy).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Teil 2 · Schreiben" }));
    expect(screen.getByRole("button", { name: "Save Teil 2 as PDF" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Submit · Send work" }));
    expect(screen.queryByRole("button", { name: /Save .* as PDF/ })).not.toBeInTheDocument();
    printSpy.mockRestore();
  });

  test("normalizes common learner wording into canonical section keys", () => {
    expect(normalizeA2B1SectionView("Hören")).toBe("hoeren");
    expect(normalizeA2B1SectionView("writing")).toBe("schreiben");
    expect(normalizeAdvancedSectionView("grammar")).toBe("learn");
    expect(normalizeAdvancedSectionView("speaking")).toBe("speak");
    expect(normalizeA1SectionView("Review & Submit")).toBe("submit");
  });

  test("merges a requested section into a configured workbook route without losing Radio state", () => {
    expect(
      mergeLessonSearchIntoRoute(
        "/campus/course/a2-day-6-moebel-und-raeume-workbook",
        "?chapter=3.6&view=hoeren&radio=done",
        { dropKeys: ["chapter"] },
      ),
    ).toBe("/campus/course/a2-day-6-moebel-und-raeume-workbook?view=hoeren&radio=done");
  });

  test("opens an A2 Hören deep link in Teil 4", async () => {
    render(
      <MemoryRouter initialEntries={["/campus/course/a2-day-6-moebel-und-raeume-workbook?view=hoeren&radio=done"]}>
        <StatefulWorkbookNav ariaLabel="A2 Day 6 workbook sections" />
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByTestId("active-workbook-tab")).toHaveTextContent("hoeren"));
    expect(screen.getByRole("button", { name: "Teil 4 · Hören" })).toHaveAttribute("aria-pressed", "true");
  });

  test("does not expose a Hören deep link on A2 Day 14", () => {
    render(
      <MemoryRouter initialEntries={["/campus/course/a2-day-14-beruf-und-karriere-workbook?view=hoeren&radio=done"]}>
        <StatefulWorkbookNav ariaLabel="A2 Day 14 workbook sections" tabs={STANDARD_WORKBOOK_TABS} />
      </MemoryRouter>,
    );

    expect(screen.queryByRole("button", { name: "Teil 4 · Hören" })).not.toBeInTheDocument();
  });

  test("gives B1 Music its own tab and preserves the Radio handoff", async () => {
    render(
      <MemoryRouter initialEntries={["/campus/course/b1-day-6-workbook?radio=done"]}>
        <StatefulWorkbookNav ariaLabel="B1 Day 6 workbook sections" initial="overview" />
      </MemoryRouter>,
    );

    expect(screen.getByRole("region", { name: "Lesson overview" })).toHaveTextContent("Teil 1 · Sprechen");
    expect(screen.getByRole("button", { name: "Go to Submit →" })).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: "Workbook" }));
    expect(screen.getByRole("button", { name: /Submit/ })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Music" }));
    expect(screen.getByTestId("active-workbook-tab")).toHaveTextContent("references");

    fireEvent.click(screen.getByRole("button", { name: "Game" }));
    expect(await screen.findByRole("heading", { name: "Stadt oder Land?" })).toBeVisible();
    expect(screen.getByTestId("location-search")).toHaveTextContent("view=game");
    expect(screen.getByTestId("location-search")).toHaveTextContent("radio=done");
  });

  test.each([["B2", 4, "Mehrweg-Verhandlung"], ["C1", 17, "Scham am Fluss"], ["C2", 1, "Reparaturpolitik"]])("opens %s daily Game tab within the workbook", async (level, day, title) => {
    render(<MemoryRouter initialEntries={[`/campus/course/lesson/${level}/${day}?radio=done`]}><StatefulAdvancedNav level={level} day={day}/></MemoryRouter>);
    fireEvent.click(screen.getByRole("tab", {name:"Game · Optional practice"}));
    expect(await screen.findByRole("heading",{name:title})).toBeVisible();
    expect(screen.getByRole("tab",{name:"Game · Optional practice"})).toHaveAttribute("aria-selected","true");
    expect(screen.getByTestId("location-search")).toHaveTextContent("radio=done");
    fireEvent.click(screen.getByRole("tab",{name:level==="C1"?"Learn · Input":"Grammar · Learn"}));
    expect(screen.queryByRole("heading",{name:title})).not.toBeInTheDocument();
  });
  test("opens C1 Game from a bookmarked lesson view",async()=>{
    render(<MemoryRouter initialEntries={["/campus/course/lesson/C1/3?view=game&radio=done"]}><StatefulAdvancedNav day={3}/></MemoryRouter>);
    expect(await screen.findByRole("heading",{name:"Die Schlagzeilenredaktion"})).toBeVisible();
    expect(screen.getByRole("tab",{name:"Game · Optional practice"})).toHaveAttribute("aria-selected","true");
  });

  test("opens C1 Write from view=write and keeps clicked tabs in the URL", async () => {
    render(
      <MemoryRouter initialEntries={["/campus/course/lesson/C1/16?view=write&radio=done"]}>
        <StatefulAdvancedNav day={16} />
      </MemoryRouter>,
    );

    await waitFor(() => expect(screen.getByTestId("active-advanced-tab")).toHaveTextContent("write"));
    expect(screen.getByRole("tab", { name: "Write · Practice" })).toHaveAttribute("aria-selected", "true");

    fireEvent.click(screen.getByRole("tab", { name: "Speak · Practice" }));

    await waitFor(() => {
      expect(screen.getByTestId("active-advanced-tab")).toHaveTextContent("speak");
      expect(screen.getByTestId("location-search")).toHaveTextContent("view=speak");
      expect(screen.getByTestId("location-search")).toHaveTextContent("radio=done");
    });
  });
});
