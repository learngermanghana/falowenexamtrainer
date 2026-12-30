import fs from "fs";
import path from "path";

const readSource = (relativePath) =>
  fs.readFileSync(path.resolve(__dirname, "..", relativePath), "utf8");

describe("homepage and Exams Room student-facing cleanup", () => {
  const homeSource = readSource("components/GeneralHome.js");
  const swahiliStart = homeSource.indexOf("if (isSwahiliCampus) {");
  const germanStart = homeSource.indexOf('<div className="falowen-home-dashboard">', swahiliStart);
  const swahiliHome = homeSource.slice(swahiliStart, germanStart);
  const germanHome = homeSource.slice(germanStart);
  const classCardSource = readSource("components/ClassCalendarCardV2.js");
  const nextClassSource = readSource("components/NextLiveClassCard.js");
  const mockLibrarySource = readSource("components/MockExamLibraryPage.js");
  const examFileSource = readSource("components/MyExamFilePage.js");
  const writingSource = readSource("components/WritingPage.js");
  const footerSource = readSource("components/LegalFooter.js");

  test("normal homepage keeps class access and a compact footer", () => {
    expect(swahiliStart).toBeGreaterThan(0);
    expect(germanStart).toBeGreaterThan(swahiliStart);
    expect(homeSource).not.toContain("<HomepageHighlights");
    expect(germanHome).not.toContain("homepageCompact");
    expect(germanHome).not.toContain("<ClassCalendarCard");
    expect(swahiliHome).toContain('program="swahili" homepageCompact');
    expect(swahiliHome).toContain("!browseOnly && !examOnly && (preferredClassId || preferredClass)");
    expect(homeSource).not.toContain("AnnouncementSection");
    expect(homeSource).not.toContain("fetchAnnouncements");
    expect(homeSource).not.toContain("YouTubeSubscribeButton");

    const classCardIndex = homeSource.lastIndexOf("<ClassCalendarCard");
    const footerIndex = homeSource.lastIndexOf("<LegalFooter");
    expect(classCardIndex).toBeGreaterThan(0);
    expect(footerIndex).toBeGreaterThan(classCardIndex);
  });


  test("Course Book and Exams Room keep their routes in the new learning cards", () => {
    const quickAccessStart = homeSource.indexOf("const QuickMainAccess");
    const quickAccessEnd = homeSource.indexOf("const GeneralHome", quickAccessStart);
    const access = homeSource.slice(quickAccessStart, quickAccessEnd);
    expect(access).toContain('<button style={styles.primaryButton} onClick={openCampus}>');
    expect(access).toContain('<button type="button" style={styles.primaryButton} onClick={openExamsRoom}>');
    expect(access).not.toContain('<button style={styles.secondaryButton} onClick={openExamsRoom}>');
    expect(access).toContain('className="falowen-home-space-card"');
    expect(access).toContain('t("homeAccess.spaces")');
  });

  test("signed-in homepage omits duplicate course access and navigation guide", () => {
    expect(homeSource).not.toContain("CompactCourseGuide");
    expect(homeSource).not.toContain("NavigationGuide");
    expect(homeSource).not.toContain("Expand course guide, access and navigation help");
    expect(homeSource).not.toContain("Best flow: Course Book");
    expect(homeSource).not.toContain("formatContractStatus");
    expect(homeSource).toContain("<WelcomeHero");
    expect(homeSource).toContain("<QuickMainAccess");
    expect(homeSource).not.toContain("<FirstLessonGuide");
    expect(homeSource).not.toContain("<HomepageHighlights");
    expect(homeSource).not.toContain("<HomeMetrics");
    expect(homeSource).toContain("<ClassCalendarCard");
    expect(homeSource).toContain("onOpenAccount={openAccount}");
    expect(homeSource).toContain("onViewClassSchedule={openFullClassSchedule}");
    expect(homeSource).toContain("initialClassName={preferredClass}");
    expect(germanHome).not.toContain("homepageCompact");
  });

  test("signed-in Home keeps next class access while replacing bulky Zoom panel with book covers", () => {
    const canonicalStart = classCardSource.indexOf("{canonicalSummary ? (");
    const compactStart = classCardSource.indexOf("homepageCompact ? (", canonicalStart);
    const bookIndex = classCardSource.indexOf("<HomepageBooksCarousel", compactStart);
    const fullStart = classCardSource.indexOf("        ) : (\n        <>", bookIndex);
    const compactBranch = classCardSource.slice(compactStart, fullStart);

    expect(compactStart).toBeGreaterThan(canonicalStart);
    expect(bookIndex).toBeGreaterThan(compactStart);
    expect(fullStart).toBeGreaterThan(bookIndex);
    expect(compactBranch).toContain("<NextLiveClassCard");
    expect(compactBranch).toContain("simple");
    expect(compactBranch).toContain("<HomepageBooksCarousel");
    expect(compactBranch).not.toContain("<HomeZoomAccessCard");
    expect(compactBranch).not.toContain("Latest completed class");
    expect(compactBranch).not.toContain("<SessionsPreview");
    expect(compactBranch).not.toContain("Download class calendar");
    expect(compactBranch).not.toContain("Course progress");
    expect(homeSource).toContain("onJoinZoom={joinZoom}"); // Existing student Zoom action preserved.
    expect(classCardSource).toContain('aria-label="Open your live class Zoom room"');
    expect(classCardSource).toContain("fullCalendarLink={fullCalendarLink}");
  });

  test("simple next-class card hides timetable, duplicate Zoom action and after-this list", () => {
    expect(nextClassSource).toContain("simple = false");
    expect(nextClassSource).toContain("{!simple ? (");
    expect(nextClassSource).toContain("{!simple && afterThis.length ? (");
  });

  test("homepage footer has a clean Falowen brand and legal links", () => {
    expect(footerSource).toContain('aria-label="Falowen footer"');
    expect(footerSource).toContain("Learning by Learn Language Education Academy");
    expect(footerSource).toContain("Enrollment Agreement");
    expect(footerSource).toContain("Privacy");
    expect(footerSource).toContain("Terms");
  });

  test("Mock Exams does not expose implementation details", () => {
    [
      "question-set ID",
      "exam engine",
      "question set:",
      "reusable question set",
      "Open preview",
    ].forEach((phrase) => expect(mockLibrarySource).not.toContain(phrase));

    expect(mockLibrarySource).toContain("Choose a mock or practise one skill.");
    expect(mockLibrarySource).not.toContain("Full exam practice");
    expect(mockLibrarySource).not.toContain("Your free trial is active");
    expect(mockLibrarySource).not.toContain("Included in your free trial");
    expect(mockLibrarySource).not.toContain("Start or resume mock");
    expect(mockLibrarySource).toContain('? "Begin"');
    expect(mockLibrarySource).toContain("navigate(mock.route)");
    expect(mockLibrarySource).toContain("openLock(examLockInfo");
    expect(mockLibrarySource).toContain("Section practice does not generate a complete mock score.");
    expect(mockLibrarySource).toContain("Open practice section");
  });

  test("Exam File and writing feedback avoid source/backend wording", () => {
    expect(examFileSource).not.toContain("Schedule synced from Falowen Admin");
    expect(examFileSource).not.toContain("last saved schedule");
    expect(examFileSource).not.toContain("built-in schedule");
    expect(writingSource).not.toContain("Backend rubric");
  });

  test("legacy mock practice pages use student labels instead of preview/developer badges", () => {
    const mockFiles = [
      "components/A1GoetheReadingMockTeil1Preview.jsx",
      "components/A1GoetheReadingMockTeil2Preview.jsx",
      "components/A1GoetheReadingMockTeil3Preview.jsx",
      "components/A1GoetheListeningMockPreview.jsx",
      "components/A1GoetheWritingMockPreview.jsx",
      "components/A1GoetheSpeakingMockPreview.jsx",
      "components/A2GoetheReadingMockPreview.jsx",
      "components/A2GoetheListeningMockTeil1Preview.jsx",
      "components/A2GoetheListeningMockTeil2Preview.jsx",
      "components/A2GoetheListeningMockTeil3Preview.jsx",
      "components/A2GoetheListeningMockTeil4Preview.jsx",
      "components/A2GoetheWritingMockPreview.jsx",
      "components/A2GoetheSpeakingMockTeil1Preview.jsx",
      "components/A2GoetheSpeakingMockTeil2Preview.jsx",
      "components/A2GoetheSpeakingMockTeil3Preview.jsx",
    ];

    mockFiles.forEach((file) => {
      const source = readSource(file);
      expect(source).not.toContain("preview only");
      expect(source).not.toContain("not in Course Book");
      expect(source).not.toContain("R2 audio");
      expect(source).not.toContain("AI marked");
    });
  });

  test("final mocks use plain saved-progress wording", () => {
    const a1 = readSource("components/A1FinalMockExamPage.jsx");
    const a2 = readSource("components/A2FinalMockExamPage.jsx");
    expect(a1).not.toContain("answers autosaved");
    expect(a1).not.toContain("Your progress is autosaved");
    expect(a2).not.toContain("answers autosaved");
    expect(a2).not.toContain("Your progress is autosaved");
    expect(a2).not.toContain("Your answers are autosaved");
  });
});
