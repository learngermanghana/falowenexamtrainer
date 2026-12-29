import React from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { A2B1MobileWorkbookLayout } from "./A2B1MobileWorkbookLayout";
import { MemoryRouter } from "react-router-dom";
import { WorkbookTabNav } from "./StandardWorkbookComponents";
import { NotesOwner } from "./RevisionNotes";
import BookPdfDownloadInjector, {
  getA2B1WorkbookExperienceContext,
  getA2B1WorkbookNavigationDestination,
  getPrintableBookKind,
  isPrintableBookRoute,
  needsInlineA1PdfAction,
  SCHOOL_PRINT_STAMP,
} from "./BookPdfDownloadInjector";

jest.mock("./WorkbookSubmissionCaptureRuntime", () => () => null);
jest.mock("./revisionNoteStore", () => ({ watchNotes: jest.fn(() => () => {}) }));

describe("BookPdfDownloadInjector helpers", () => {
  it("treats the dedicated A1 Day 15 workbook as printable", () => {
    const pathname = "/campus/course/speaking-exams-intro-4-7";

    expect(getPrintableBookKind(pathname)).toBe("combined");
    expect(needsInlineA1PdfAction(pathname)).toBe(true);
  });

  it.each([
    "/campus/course/two-case-prepositions-wechselpraepositionen-day-18",
    "/campus/course/a1-12-2-dative-articles-mit-bei-zu",
    "/campus/course/letter-writing-intro-german-a1-day-12-3",
  ])("shows the PDF action on special A1 workbook route %s", (pathname) => {
    expect(getPrintableBookKind(pathname, "?view=workbook")).toBe("combined");
    expect(isPrintableBookRoute(pathname, "?view=workbook")).toBe(true);
    expect(needsInlineA1PdfAction(pathname)).toBe(true);
    expect(needsInlineA1PdfAction(`${pathname}/`)).toBe(true);
  });

  it("targets grammar notes and workbook pages only", () => {
    expect(isPrintableBookRoute("/campus/course/a2-day-9-urlaub-workbook")).toBe(true);
    expect(isPrintableBookRoute("/campus/course/a2-day-9-perfekt-grammar-notes")).toBe(true);
    expect(isPrintableBookRoute("/campus/course/german-alphabet-grammar-notes-day-2")).toBe(true);
    expect(isPrintableBookRoute("/campus/course/a2-day-9-urlaub-radio")).toBe(false);
  });

  it.each([
    ["A1", "combined", false],
    ["A2", "combined", false],
    ["B1", "workbook", false],
    ["B2", "combined", true],
    ["C1", "combined", true],
    ["C2", "combined", true],
  ])(
    "supports the printable %s lesson workbook route",
    (level, workbookKind, printsCompleteLesson) => {
      const pathname = `/campus/course/lesson/${level}/12`;
      expect(isPrintableBookRoute(pathname, "?view=workbook")).toBe(true);
      expect(getPrintableBookKind(pathname, "?view=workbook")).toBe(workbookKind);
      expect(getPrintableBookKind(pathname, "?view=grammar")).toBe("grammar");
      expect(isPrintableBookRoute(pathname)).toBe(printsCompleteLesson);
    }
  );

  it("resolves A2 Day 14 from the registered legacy workbook path", () => {
    expect(getA2B1WorkbookExperienceContext("/campus/course/a2-day-14-beruf-und-karriere-workbook")).toMatchObject({
      level: "A2",
      day: 14,
      chapter: "5.14",
    });
  });

  it("resolves canonical B1 workbook routes from the course schedule", () => {
    expect(getA2B1WorkbookExperienceContext("/campus/course/lesson/B1/8", "?view=workbook")).toMatchObject({
      level: "B1",
      day: 8,
    });
    expect(getA2B1WorkbookExperienceContext("/campus/course/lesson/B1/8", "?view=grammar")).toMatchObject({ level: "B1", day: 8 });
    expect(getA2B1WorkbookExperienceContext("/campus/course/lesson/B1/8", "?view=radio")).toBeNull();
  });

  it("opens adjacent A2 workbooks directly and skips the repeated Radio gate", () => {
    expect(getA2B1WorkbookNavigationDestination("A2", 5)).toBe(
      "/campus/course/a2-day-5-freizeit-workbook?radio=done",
    );
  });

  it("keeps B1 on its workbook route while skipping the repeated Radio gate", () => {
    expect(getA2B1WorkbookNavigationDestination("B1", 5)).toBe(
      "/campus/course/lesson/B1/5?view=workbook&radio=done",
    );
  });

  it("keeps A2 Day 14 teacher and AI videos plus navigation, without an individual PDF export", () => {

    render(
      <MemoryRouter initialEntries={["/campus/course/a2-day-14-beruf-und-karriere-workbook"]}>
        <BookPdfDownloadInjector />
      </MemoryRouter>
    );

    expect(screen.getByLabelText("A2 workbook tools")).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "How to use this lesson" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "← Course Book" })).toBeInTheDocument();
    const teacherVideo = screen.getByRole("link", { name: /Watch lesson.*Teacher lecture video/i });
    expect(teacherVideo).toHaveAttribute("href", expect.stringContaining("peuEAMRsFKI"));
    expect(screen.getByRole("link", { name: /Watch grammar explanation.*AI grammar video/i })).toHaveAttribute(
      "href",
      expect.stringContaining("EmIKYHMg_NI")
    );
    expect(screen.getByLabelText("Lesson position")).toHaveTextContent("Day 14 of 28");
    expect(screen.queryByRole("progressbar", { name: "Course progress" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "← Previous lesson" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Next lesson →" })).toBeEnabled();

    expect(screen.queryByRole("button", { name: "Download or print workbook PDF" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Buy book/ })).toHaveAttribute("href", "/books/deutsch-a2-course-workbook");
  });

  it("offers the B1 course book and only the current AI video on Day 1", () => {
    render(
      <MemoryRouter initialEntries={["/campus/course/lesson/B1/1?view=workbook"]}>
        <BookPdfDownloadInjector />
      </MemoryRouter>
    );
    expect(screen.getByLabelText("B1 workbook tools")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Buy book/ })).toHaveAttribute("href", "/books/deutsch-b1-course-workbook");
    expect(screen.queryByRole("button", { name: "Download or print workbook PDF" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Watch grammar explanation/ })).toHaveAttribute("href", "https://youtu.be/vStrXxfGBEs");
  });

  it("keeps printable lesson metadata without covering Study Buddy with a floating download", () => {
    render(
      <MemoryRouter initialEntries={["/campus/course/lesson/C1/12?view=workbook"]}>
        <BookPdfDownloadInjector />
      </MemoryRouter>
    );

    expect(screen.queryByRole("complementary", { name: "PDF download" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Download PDF" })).not.toBeInTheDocument();
    expect(screen.getByText(SCHOOL_PRINT_STAMP)).toBeInTheDocument();
  });

  it("removes the redundant top PDF action on legacy A1 workbook routes", () => {

    render(
      <MemoryRouter initialEntries={["/campus/course/a1-day-1-greetings-workbook"]}>
        <BookPdfDownloadInjector />
      </MemoryRouter>
    );

    expect(needsInlineA1PdfAction("/campus/course/a1-day-1-greetings-workbook")).toBe(true);
    expect(needsInlineA1PdfAction("/campus/course/a2-day-1-greetings-workbook")).toBe(false);

    expect(screen.queryByRole("button", { name: "Download or print PDF" })).not.toBeInTheDocument();
  });

  it("hides A2 per-section Save PDF actions and B1 per-section exports", () => {
    const a2 = render(
      <MemoryRouter initialEntries={["/campus/course/a2-day-14-beruf-und-karriere-workbook"]}>
        <WorkbookTabNav activeTab="sprechen" onChange={() => {}} ariaLabel="A2 Day 14 workbook sections" />
      </MemoryRouter>
    );
    expect(screen.getByRole("navigation", { name: "A2 Day 14 workbook sections" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Save .* as PDF/ })).not.toBeInTheDocument();
    a2.unmount();
    render(
      <MemoryRouter initialEntries={["/campus/course/lesson/B1/8?view=workbook"]}>
        <WorkbookTabNav activeTab="sprechen" onChange={() => {}} ariaLabel="B1 Day 8 workbook sections" />
      </MemoryRouter>
    );
    expect(screen.queryByRole("button", { name: /Save .* as PDF/ })).not.toBeInTheDocument();
  });

  it("exposes the school print stamp", () => {
    expect(SCHOOL_PRINT_STAMP).toBe("learn Language Education Academy");
  });
});

  it.each([
    "/campus/course/a2-day-1-small-talk-workbook",
    "/campus/course/a2-day-2-small-talk-workbook",
  ])("uses Day 1 Small Talk metadata and AI video on %s", pathname => {
    const search = "?radio=done&view=submit&level=A2&assignmentKey=A2-1.1&assignmentId=A2-1.1";
    expect(getA2B1WorkbookExperienceContext(pathname, search)).toMatchObject({ level: "A2", day: 1 });
    render(<MemoryRouter initialEntries={[pathname + search]}><BookPdfDownloadInjector /></MemoryRouter>);
    expect(document.querySelector('a[href*="HMEs3mEKdrk"]')).not.toBeNull();
    expect(document.querySelector('a[href*="AxSh8t71Jlo"]')).toBeNull();
  });

it("shows the configured A2 Day 4 AI grammar preview alongside the teacher preview", () => {
  render(
    <MemoryRouter initialEntries={["/campus/course/a2-day-4-wo-moechten-wir-uns-treffen-workbook?view=grammar"]}>
      <BookPdfDownloadInjector />
    </MemoryRouter>
  );
  const link = screen.getByRole("link", { name: /Watch grammar explanation/i });
  expect(link).toHaveAttribute("href", "https://youtu.be/U14gkjld0ys");
  expect(link.querySelector("img")).toHaveAttribute("src", "https://i.ytimg.com/vi/U14gkjld0ys/mqdefault.jpg");
  expect(screen.getByRole("link", { name: /Watch lesson/i })).toBeInTheDocument();
});

it.each([
  ["A2", 14, "/campus/course/a2-day-14-beruf-und-karriere-workbook", "Parts 2 and 3.", "writing and reading tasks."],
  ["B1", 1, "/campus/course/lesson/B1/1?view=workbook", "Parts 2, 3, and 4.", "writing, reading, and listening tasks."],
])("explains %s Day %s in plain English using the actual required parts", (level, day, path, parts, tasks) => {
  render(<MemoryRouter initialEntries={[path]}>
    <WorkbookTabNav activeTab="overview" onChange={() => {}} ariaLabel={`${level} Day ${day} workbook sections`} />
  </MemoryRouter>);
  const overview = screen.getByRole("region", { name: "Lesson overview" });
  expect(overview).toHaveTextContent("Use the lesson tabs: Overview, Music, Assignment, and Game");
  expect(overview).toHaveTextContent("Music and Game are optional.");
  expect(overview).toHaveTextContent("Part 1 is group speaking practice.");
  expect(overview).toHaveTextContent(`Your main assignment is ${parts}`);
  expect(overview).toHaveTextContent(`Complete the ${tasks}`);
  expect(overview).toHaveTextContent("choose Submit inside the Assignment tab");
  expect(overview.querySelector("button")).toBeNull();
});

it.each([
  ["A2", 14, "/campus/course/a2-day-14-beruf-und-karriere-workbook", "EmIKYHMg_NI"],
  ["B1", 1, "/campus/course/lesson/B1/1", "vStrXxfGBEs"],
])("groups %s Day %s book and videos above the tabs without duplicating Overview", (level, day, path, videoId) => {
  for (const view of ["overview", "sprechen", "lesen", "submit", "game", "references"]) {
    const { unmount } = render(<MemoryRouter initialEntries={[path + "?view=" + view + "&radio=done"]}>
      <BookPdfDownloadInjector />
      <WorkbookTabNav activeTab={view} onChange={() => {}} ariaLabel={`${level} Day ${day} workbook sections`} />
    </MemoryRouter>);
    const header = screen.getByRole("region", { name: `${level} workbook tools` });
    const group = within(header).getByRole("region", { name: "Learning resources" });
    expect(within(group).getByRole("link", { name: /Buy book/ })).toBeInTheDocument();
    expect(within(group).getByRole("link", { name: /Watch grammar explanation/ })).toHaveAttribute("href", expect.stringContaining(videoId));
    expect(screen.getAllByRole("region", { name: "Learning resources" })).toHaveLength(1);
    const nav = screen.getByRole("navigation", { name: `${level} Day ${day} workbook sections` });
    expect(header.compareDocumentPosition(nav) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    if (view === "overview") expect(within(screen.getByRole("region", { name: "Lesson overview" })).queryByRole("link", { name: /Watch grammar explanation/ })).not.toBeInTheDocument();
    unmount();
  }
});

it.each([["A2", 22], ["B1", 23]])("does not add study resources to the %s Day %s speaking mock", (level, day) => {
  render(<MemoryRouter initialEntries={[`/campus/course/lesson/${level}/${day}?view=workbook&radio=done`]}><BookPdfDownloadInjector /></MemoryRouter>);
  expect(screen.queryByRole("region", { name: "Learning resources" })).not.toBeInTheDocument();
});

it("uses the top resource group for every regular A2 and B1 canonical day", () => {
  for (const level of ["A2", "B1"]) for (let day = 1; day <= 28; day++) {
    if ((level === "A2" && day === 22) || (level === "B1" && day === 23)) continue;
    const { unmount } = render(<MemoryRouter initialEntries={[`/campus/course/lesson/${level}/${day}?view=overview&radio=done`]}><BookPdfDownloadInjector /></MemoryRouter>);
    const header = screen.getByRole("region", { name: `${level} workbook tools` });
    const group = within(header).getByRole("region", { name: "Learning resources" });
    expect(within(group).getByRole("link", { name: /Buy book/ })).toHaveAttribute("href", `/books/deutsch-${level.toLowerCase()}-course-workbook`);
    unmount();
  }
});

describe("A2/B1 phone lesson layout", () => {
  let originalMatchMedia;
  let phone;
  let notify;
  beforeEach(() => {
    originalMatchMedia = window.matchMedia;
    phone = true;
    window.matchMedia = jest.fn((media) => ({
      media,
      matches: phone,
      addEventListener: (_event, listener) => { if (media === "(max-width: 600px)") notify = listener; },
      removeEventListener: () => {},
    }));
  });
  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    notify = undefined;
  });

  it.each([
    ["A2", 14, "/campus/course/a2-day-14-beruf-und-karriere-workbook"],
    ["B1", 1, "/campus/course/lesson/B1/1"],
  ])("leads with the %s Day %s assignment on phones and restores desktop order", (level, day, path) => {
    const label = `${level} Day ${day} workbook sections`;
    function Lesson() {
      const [view, setView] = React.useState("overview");
      return <A2B1MobileWorkbookLayout>
        <BookPdfDownloadInjector />
        <WorkbookTabNav activeTab={view} onChange={setView} ariaLabel={label} />
      </A2B1MobileWorkbookLayout>;
    }

    render(<MemoryRouter initialEntries={[path + "?view=overview&radio=done"]}><Lesson /></MemoryRouter>);
    const nav = screen.getByRole("navigation", { name: label });
    const guidance = screen.getByRole("heading", { name: "What to do today" });
    const resources = screen.getByRole("region", { name: "Learning resources" });
    expect(nav.compareDocumentPosition(guidance) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(guidance.compareDocumentPosition(resources) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getAllByRole("region", { name: "Learning resources" })).toHaveLength(1);
    expect(within(resources).getByRole("link", { name: /Buy book/ })).toBeInTheDocument();
    expect(within(nav).getByRole("button", { name: "Overview" })).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(screen.getByRole("button", { name: "Open assignment" }));
    expect(within(nav).getByRole("button", { name: "Assignment" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("region", { name: "Learning resources" })).not.toBeInTheDocument();
    fireEvent.click(within(nav).getByRole("button", { name: "Overview" }));
    expect(screen.getByRole("region", { name: "Learning resources" })).toBeInTheDocument();

    act(() => { phone = false; notify?.(); });
    expect(screen.getByRole("heading", { name: "How to use this lesson" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Open assignment" })).not.toBeInTheDocument();
    const header = screen.getByRole("region", { name: `${level} workbook tools` });
    expect(within(header).getByRole("region", { name: "Learning resources" })).toBeInTheDocument();
  });
});

it("shows the new B1 Day 4 grammar video beside the updated teacher lecture", () => {
  render(
    <MemoryRouter initialEntries={["/campus/course/b1-day-4-wohnung-suchen-workbook?radio=done"]}>
      <BookPdfDownloadInjector />
    </MemoryRouter>
  );
  const group = screen.getByRole("region", { name: "Learning resources" });
  expect(within(group).getByRole("link", { name: /Watch grammar explanation/ })).toHaveAttribute("href", "https://youtu.be/i_p0a0Smp6k");
  expect(within(group).getByRole("link", { name: /Watch lesson/ })).toHaveAttribute("href", "https://youtu.be/_fCMtHApTaM");
});

it.each(["A2", "B1"])("puts one My Notes action in the %s workbook navigation, not the header", (level) => {
  render(
    <MemoryRouter initialEntries={[`/campus/course/lesson/${level}/1?view=workbook`]}>
      <NotesOwner.Provider value="test-learner">
        <BookPdfDownloadInjector />
        <WorkbookTabNav activeTab="overview" onChange={jest.fn()} ariaLabel={`${level} Day 1 workbook`} />
      </NotesOwner.Provider>
    </MemoryRouter>,
  );
  const nav = screen.getByRole("navigation", { name: `${level} Day 1 workbook` });
  expect(within(nav).getByRole("button", { name: /^My Notes/ })).toBeVisible();
  expect(screen.getAllByRole("button", { name: /^My Notes/ })).toHaveLength(1);
  expect(within(nav).queryByRole("button", { name: "Feedback sounds" })).not.toBeInTheDocument();
});
