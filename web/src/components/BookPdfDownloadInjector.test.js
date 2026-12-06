import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { WorkbookTabNav } from "./StandardWorkbookComponents";
import BookPdfDownloadInjector, {
  getA2B1WorkbookExperienceContext,
  getA2B1WorkbookNavigationDestination,
  getPrintableBookKind,
  isPrintableBookRoute,
  needsInlineA1PdfAction,
  SCHOOL_PRINT_STAMP,
} from "./BookPdfDownloadInjector";

jest.mock("./WorkbookSubmissionCaptureRuntime", () => () => null);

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
    expect(screen.queryByTitle(/Teacher lecture video/i)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Teacher Lecture" }));
    const teacherVideo = screen.getByRole("link", { name: /Teacher lecture video.*Open video/i });
    expect(teacherVideo).toHaveAttribute("href", expect.stringContaining("peuEAMRsFKI"));
    fireEvent.click(screen.getByRole("button", { name: "AI Video" }));
    expect(screen.getByRole("link", { name: /AI grammar video.*Open video/i })).toHaveAttribute(
      "href",
      expect.stringContaining("qWy7yMgwmvQ")
    );
    expect(screen.getByRole("progressbar", { name: "Course progress" })).toHaveAttribute("aria-valuenow", "50");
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
    fireEvent.click(screen.getByRole("button", { name: "AI Video" }));
    expect(screen.getByRole("region", { name: "Learning resources" }).querySelector('a[href="https://youtu.be/vStrXxfGBEs"]')).not.toBeNull();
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
    fireEvent.click(screen.getByRole("button", { name: "AI Video" }));
    expect(document.querySelector('a[href*="HMEs3mEKdrk"]')).not.toBeNull();
    expect(document.querySelector('a[href*="AxSh8t71Jlo"]')).toBeNull();
  });

it("shows the configured A2 Day 4 AI grammar preview alongside the teacher preview", () => {
  render(
    <MemoryRouter initialEntries={["/campus/course/a2-day-4-wo-moechten-wir-uns-treffen-workbook?view=grammar"]}>
      <BookPdfDownloadInjector />
      
    </MemoryRouter>
  );
  expect(screen.getByRole("button", { name: "Teacher Lecture" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "AI Video" }));
  expect(document.querySelector('a[href="https://youtu.be/U14gkjld0ys"]')).not.toBeNull();
  expect(document.querySelector('iframe[src="https://www.youtube-nocookie.com/embed/U14gkjld0ys"]')).not.toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "AI Video" }));
  expect(document.querySelector("iframe")).toBeNull();
});

it.each([
  ["A2", 14, "/campus/course/a2-day-14-beruf-und-karriere-workbook", "Part 3.", "reading task."],
  ["B1", 1, "/campus/course/lesson/B1/1?view=workbook", "Parts 2, 3, and 4.", "writing, reading, and listening tasks."],
])("explains %s Day %s in plain English using the actual required parts", (level, day, path, parts, tasks) => {
  render(<MemoryRouter initialEntries={[path]}>
    <WorkbookTabNav activeTab="overview" onChange={() => {}} ariaLabel={`${level} Day ${day} workbook sections`} />
  </MemoryRouter>);
  const overview = screen.getByRole("region", { name: "Lesson overview" });
  expect(overview).toHaveTextContent("four tabs: Overview, Music, Assignment, and Game");
  expect(overview).toHaveTextContent("Music and Game are optional.");
  expect(overview).toHaveTextContent("Part 1 is group speaking practice.");
  expect(overview).toHaveTextContent(`Your main assignment is ${parts}`);
  expect(overview).toHaveTextContent(`Complete the ${tasks}`);
  expect(overview).toHaveTextContent("choose Submit inside the Assignment tab");
  expect(overview.querySelector("button")).toBeNull();
});

 it("places a single resource header before the existing four workbook tabs", () => {
  render(<MemoryRouter initialEntries={["/campus/course/a2-day-14-beruf-und-karriere-workbook"]}><BookPdfDownloadInjector /><WorkbookTabNav activeTab="overview" onChange={() => {}} ariaLabel="A2 Day 14 workbook sections" /></MemoryRouter>);
  const header = screen.getByRole("region", { name: "Learning resources" });
  const navigation = screen.getByRole("navigation", { name: "A2 Day 14 workbook sections" });
  expect(header.compareDocumentPosition(navigation) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  for (const name of ["Overview", "Music", "Assignment", "Game"]) expect(navigation.querySelector(`button[aria-label="${name}"]`) || [...navigation.querySelectorAll("button")].find(button => button.textContent.trim() === name)).toBeTruthy();
  expect(screen.getAllByRole("region", { name: "Learning resources" })).toHaveLength(1);
  expect(screen.getByRole("region", { name: "Lesson overview" })).not.toContainElement(header);
 });
