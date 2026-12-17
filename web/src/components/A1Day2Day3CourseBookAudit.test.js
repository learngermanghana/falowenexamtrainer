import fs from "fs";
import path from "path";
import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import A1Day5IntroducingYourselfArticlesWorkbookPage from "./A1Day5IntroducingYourselfArticlesWorkbookPage";

jest.mock("./PersonalInformationContributionBox", () => ({
  __esModule: true,
  default: () => "Biography contribution box",
}));
import { getCanonicalA1TeacherVideoResource } from "../data/a1TeacherVideoResources";

const readComponent = (filename) =>
  fs.readFileSync(path.join(__dirname, filename), "utf8");

describe("A1 Course Book Day 2 through Day 12 audit guardrails", () => {
  test("Day 3 Kapitel 1.1 uses the canonical teacher lecture and teaches its declared focus", () => {
    const source = readComponent("A1Day3SchreibenSprechenKapitel11WorkbookPage.js");
    const teacher = getCanonicalA1TeacherVideoResource(3, "1.1");

    expect(teacher?.url).toBe("https://youtu.be/Ygbpt6yC_f4");
    expect(source).toContain("teacherVideo={A1_DAY3_KAPITEL_11_TEACHER_VIDEO}");
    expect(source).not.toContain("No teacher lecture is currently configured for this page");
    expect(source).toContain("Personal information");
    expect(source).toContain("Articles: der · die · das");
    expect(source).toContain("Simple adjectives");
    expect(source).toContain("W-questions");
  });

  test("Day 3 Kapitel 1.1 deliberately removes stale Day 1/Day 2 review blocks", () => {
    const source = readComponent("A1Day3SchreibenSprechenKapitel11WorkbookPage.js");

    expect(source).toContain('removeSectionByText(root, "h1, h2, h3, h4", "Spelling Practice")');
    expect(source).toContain('removeSectionByText(root, "h1, h2, h3, h4", "Basic Vocabulary for A1 German Class")');
  });

  test("Day 3 Kapitel 1.2 uses correct heißen spelling and the canonical workbook identity", () => {
    const source = readComponent("A1Day3PronounsIntroducingYourselfWorkbookPage.js");

    expect(source).toContain("Present-Tense Verb Conjugation Practice");
    expect(source).toContain("heißen");
    expect(source).not.toContain("heiBen");
  });

  test("Day 4 uses the current three-part numbers workbook and canonical identity", () => {
    const source = readComponent("A1Day4NumbersForBeginnersWorkbookPage.js");

    expect(source).toContain("A1 · Day 4 Workbook · Zahlen und Telefonnummern");
    expect(source).toContain("Teil 1 · Schreiben: Ein einfaches Formular");
    expect(source).toContain("Teil 2 · Zahlen lesen und schreiben");
    expect(source).toContain("Teil 3 · Sprechen: Meine Telefonnummer");
    expect(source).toContain('assignmentKey="A1-2" sectionKey="teil-3"');
  });

  test("Day 5 uses the canonical self-introduction identity and ends at Teil 4", () => {
    const source = readComponent("A1Day5IntroducingYourselfArticlesWorkbookPage.js");

    expect(source).toContain("Self-Introduction Practice with Articles");
    expect(Array.from(source.matchAll(/<SectionCard title="Teil (\d+) ·/g), ([, number]) => number)).toEqual(["1", "2", "3", "4"]);
    expect(source).toContain("Teil 4 · W-Fragen");
    expect(source).toContain("Wie heißt du?");
    expect(source).toContain("W-Words practice");
    expect(source).not.toContain("ScrambledSentencesContributionBox");
  });

  test("the Day 5 workbook renders its biography and ends with interactive W-Fragen", () => {
    const { container } = render(
      React.createElement(
        MemoryRouter,
        { initialEntries: ["/campus/course/a1-day-5-introducing-yourself-and-articles-workbook?radio=done"] },
        React.createElement(A1Day5IntroducingYourselfArticlesWorkbookPage)
      )
    );

    const parts = screen.getAllByRole("heading", { level: 2 });
    expect(parts.map(({ textContent }) => textContent.match(/^Teil (\d+)/)?.[1])).toEqual(["1", "2", "3", "4"]);
    expect(within(parts[2].closest("section")).getByText("Biography contribution box")).toBeInTheDocument();
    const lastPart = parts[3].closest("section");
    expect(lastPart).toBe(container.firstElementChild.lastElementChild);
    expect(within(lastPart).getByText("W-Words practice")).toBeInTheDocument();
    fireEvent.click(within(lastPart).getByRole("button", { name: "Show model dialogue" }));
    expect(within(lastPart).getByText("Wie heißt du?")).toBeInTheDocument();
    expect(screen.queryByText("Your corrected sentences")).not.toBeInTheDocument();
  });

  test("Day 7 explains its review sections and models gern naturally", () => {
    const workbook = readComponent("A1Chapter3AskingAboutPricesWorkbookPage.js");
    const grammar = readComponent("A1Day7PricesPreferencesGrammarPage.js");

    expect(workbook).toContain("Teil 2 and Teil 3 deliberately review family and hobbies");
    expect(workbook).toContain("Ich lese gern Bücher.");
    expect(workbook).toContain("Sie malt gern.");
    expect(workbook).not.toContain("Ich mag Bücher lesen.");
    expect(workbook).not.toContain("Sie genießt Malen.");
    expect(grammar).toContain("Plural short answer:</strong> Sie kosten 10 Euro.");
  });

  test("Day 8 title and grammar focus match the countries/languages/travel lesson", () => {
    const workbook = readComponent("A1Day8CountriesAndLanguagesWorkbookPage.js");
    const grammar = readComponent("FormingBasicStatementsPage.js");
    const schedule = fs.readFileSync(path.join(__dirname, "../data/courseSchedule.js"), "utf8");

    expect(workbook).toContain("Countries, Languages & Travel");
    expect(grammar).toContain("A1 Grammar – Day 8: Countries, Languages & Travel");
    expect(grammar).toContain("woher");
    expect(grammar).toContain("wohin");
    expect(schedule).toContain('topic: "Countries, Languages & Travel"');
    expect(schedule).not.toContain('goal: "Learn about schon mal, noch nie, irregular verbs, and man vs Mann"');
  });

  test("Day 9 labels the definite-article case practice accurately", () => {
    const source = readComponent("A1Chapter5GermanCasesWorkbookPage.js");

    expect(source).toContain("German Cases: Nominative and Accusative");
    expect(source).toContain("practises definite articles in the nominative and accusative");
    expect(source).not.toContain("Definite & Indefinite Articles");
  });

  test("Day 10 keeps the canonical identity while explaining the apartment-context assignment", () => {
    const source = readComponent("A1Day10ObjectsColorsPossessiveArticlesWorkbookPage.js");

    expect(source).toContain('title="A1 · Day 10 Workbook · Objects and Colors"');
    expect(source).toContain("applies object vocabulary through rooms, furniture and apartment descriptions");
    expect(source).not.toContain('title="A1 · Day 10 Workbook · Objects, Colors and Possessive Articles"');
  });

  test("Day 11 uses learner-facing submission wording", () => {
    const source = readComponent("A1Day11UnderstandingTimeWorkbookPage.js");

    expect(source).toContain("Complete both required Teile, then send your final Chapter 7 answers here once.");
    expect(source).not.toContain("This submission box is locked to A1-7");
  });

  test("Day 12 has three assessed Teile and a non-blocking vocabulary reminder", () => {
    const source = readComponent("A1Day12TwentyFourHourClockAndDatesWorkbookPage.js");
    const registry = fs.readFileSync(path.join(__dirname, "../data/a1AssignmentRegistry.js"), "utf8");

    expect(source).toContain("The assignment has three assessed parts");
    expect(source).toContain("<h2 style={sectionTitle}>Vocabulary reminder</h2>");
    expect(source).not.toContain("Teil 4: Vocabulary reminder");
    expect(registry).not.toContain('"Teil 4: Vocabulary reminder"');
  });
});
