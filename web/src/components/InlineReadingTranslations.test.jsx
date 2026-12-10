import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import InlineReadingTranslations from "./InlineReadingTranslations";
import { getReadingPhraseTranslations, segmentReadingPhrases } from "../data/readingPhraseTranslations";

describe("A2/B1 reading phrase support", () => {
  test("has saved lesson-specific meanings for every A2 and B1 day", () => {
    for (const level of ["A2", "B1"]) {
      for (let day = 1; day <= 28; day += 1) {
        expect(getReadingPhraseTranslations(level, day).length).toBeGreaterThanOrEqual(5);
      }
    }
    for (const level of ["B2", "C1", "C2"]) {
      expect(getReadingPhraseTranslations(level, 1).length).toBeGreaterThan(100);
    }
  });

  test("A1 workbook text displays contextual English on tap with no API", () => {
    expect(getReadingPhraseTranslations("A1", 1).length).toBeGreaterThan(200);
    render(<InlineReadingTranslations level="A1" day={1} text="Guten Morgen! Wie geht es dir? Mir geht es gut." />);
    const greeting = screen.getByRole("button", { name: "Show English meaning of Guten Morgen" });
    fireEvent.click(greeting);
    expect(screen.getByText("good morning")).toBeInTheDocument();
    fireEvent.click(greeting);
    expect(screen.queryByText("good morning")).not.toBeInTheDocument();
  });

  test("matches only complete phrases and preserves punctuation", () => {
    const entries = [{ de: "auf Plastik verzichten", en: "avoid plastic" }, { de: "Plastik", en: "plastic" }];
    const segments = segmentReadingPhrases("Wir wollen auf Plastik verzichten. Plastikmüll bleibt.", entries);
    expect(segments.filter((part) => part.en).map((part) => part.text)).toEqual(["auf Plastik verzichten"]);
    expect(segments.map((part) => part.text).join("")).toBe("Wir wollen auf Plastik verzichten. Plastikmüll bleibt.");
  });

  test("translates an underlined A2 reading word on tap and closes on another tap", () => {
    render(<InlineReadingTranslations level="A2" day={1} text="In der Mittagspause essen wir in der Kantine." />);
    const phrase = screen.getByRole("button", { name: "Show English meaning of Mittagspause" });
    expect(phrase).toHaveClass("reading-glossary-trigger");
    // Native button remains keyboard-focusable after resetting its visual appearance.
    phrase.focus();
    expect(phrase).toHaveFocus();
    expect(phrase).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("lunch break")).not.toBeInTheDocument();
    fireEvent.click(phrase);
    expect(phrase).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("lunch break")).toBeInTheDocument();
    fireEvent.click(phrase);
    expect(screen.queryByText("lunch break")).not.toBeInTheDocument();
  });

  test("provides context-sensitive B1 phrase meanings in matching situations", () => {
    render(<InlineReadingTranslations level="B1" day={26} text="Lukas möchte eine geführte, mehrtägige Wandertour machen." />);
    fireEvent.click(screen.getByRole("button", { name: "Show English meaning of mehrtägige" }));
    expect(screen.getByText("lasting several days")).toBeInTheDocument();
  });

  test("never shows previous lesson's selected meaning when the reading changes", () => {
    const { rerender } = render(
      <InlineReadingTranslations level="A2" day={1} text="In der Mittagspause." />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Show English meaning of Mittagspause" }));
    expect(screen.getByText("lunch break")).toBeInTheDocument();
    rerender(<InlineReadingTranslations level="A2" day={2} text="Sie ist zuverlässig." />);
    expect(screen.queryByText("lunch break")).not.toBeInTheDocument();
  });

  test("offers offline advanced reading phrases without exposing question answers", () => {
    for (const level of ["B2", "C1", "C2"]) {
      const { unmount } = render(<InlineReadingTranslations level={level} day={5} text="In der Praxis muss man die Rahmenbedingungen berücksichtigen." />);
      const phrase = screen.getByRole("button", { name: /Show English meaning of Rahmenbedingungen/i });
      fireEvent.click(phrase);
      expect(screen.getByText("framework conditions")).toBeInTheDocument();
      unmount();
    }
  });

  test("does not decorate words without a matching saved meaning", () => {
    const { rerender, container } = render(<InlineReadingTranslations level="A2" day={1} text="Ein ganz unbekanntes Wort." />);
    expect(container.querySelector("[data-reading-glossary-phrase]")).toBeNull();
    rerender(<InlineReadingTranslations level="B2" day={1} text="Mittagspause" />);
    expect(container.querySelector("[data-reading-glossary-phrase]")).toBeNull();
  });
});

test("C2 Day 5 prioritises the argument and reveals additional phrases on demand", () => {
  const { C2_READING_PRACTICE } = require("../data/c2ReadingPractice");
  const [opening, , rhetoric] = C2_READING_PRACTICE[5].text;
  const { rerender } = render(<InlineReadingTranslations level="C2" day={5} text={opening} />);
  const highlights = () => screen.getAllByRole("button", { name: /^Show English meaning/ });
  expect(highlights()).toHaveLength(3);
  fireEvent.click(screen.getByRole("button", { name: /meaning of unkritischer Gefolgschaft/ }));
  expect(screen.getByRole("status")).toHaveTextContent("unquestioning allegiance");
  fireEvent.click(screen.getByRole("button", { name: "More vocabulary" }));
  expect(highlights().length).toBeGreaterThan(3);
  fireEvent.click(screen.getByRole("button", { name: "Less vocabulary" }));
  expect(highlights()).toHaveLength(3);
  rerender(<InlineReadingTranslations level="C2" day={5} text={rhetoric} />);
  fireEvent.click(screen.getByRole("button", { name: /meaning of rhetorischen Schaufechten/ }));
  expect(screen.getByRole("status")).toHaveTextContent("staged verbal sparring");
});

test("new A2 and advanced entries match the authored reading passages", () => {
  const { contextualReadingVocabulary } = require("../data/contextualReadingVocabulary");
  const sources = {
    A2: require("../data/a2ReadingTasks").A2_READING_TASKS,
    B2: require("../data/b2ReadingPractice").B2_READING_PRACTICE,
    C1: require("../data/c1ReadingPractice").C1_READING_PRACTICE,
    C2: require("../data/c2ReadingPractice").C2_READING_PRACTICE,
  };
  const mismatches = [];
  for (const [level, days] of Object.entries(sources)) {
    for (const [day, passage] of Object.entries(days)) {
      const paragraphs = passage.text || passage.paragraphs;
      const text = Array.isArray(paragraphs) ? paragraphs.join("\n") : paragraphs;
      for (const [de, en] of contextualReadingVocabulary[level][day]) {
        if (!segmentReadingPhrases(text, [{ de, en }]).some(part => part.de?.toLocaleLowerCase("de") === de.toLocaleLowerCase("de"))) mismatches.push({ level, day, de });
      }
    }
  }
  expect(mismatches).toEqual([]);
});

test("B1 distinguishes relying on a friend from leaving a friend", () => {
  const entries = getReadingPhraseTranslations("B1", 2);
  const text = "Ein Freund, auf den man sich verlassen kann. Den Freund verlassen.";
  expect(segmentReadingPhrases(text, entries).filter(part => part.en).map(part => part.en))
    .toEqual(["whom you can rely on"]);
});

test("saving is explicit, scoped to the student, and retains the full sentence", () => {
  const { ReadingStudentContext, readSavedReadingPhrases } = require("../services/savedReadingPhrases");
  render(<ReadingStudentContext.Provider value="reader-a"><p>
    <strong>Heute</strong>{" "}
    <InlineReadingTranslations level="C2" day={5} text="diskutieren wir Ambiguitätstoleranz. Danach lesen wir weiter." />
  </p></ReadingStudentContext.Provider>);
  fireEvent.click(screen.getByRole("button", { name: /meaning of Ambiguitätstoleranz/ }));
  expect(screen.getByRole("status")).toHaveTextContent("Unsicherheit und verschiedene Deutungen");
  expect(readSavedReadingPhrases("reader-a")).toEqual([]);
  fireEvent.click(screen.getByRole("button", { name: "Save phrase" }));
  fireEvent.click(screen.getByRole("button", { name: "Save phrase" }));
  expect(readSavedReadingPhrases("reader-a")).toEqual([expect.objectContaining({
    de: "Ambiguitätstoleranz", level: "C2", day: 5, sentence: "Heute diskutieren wir Ambiguitätstoleranz.",
  })]);
  expect(readSavedReadingPhrases("reader-b")).toEqual([]);
});

test.each(["B2", "C1"])("%s grammar reveals an English meaning using the workbook glossary control", (level) => {
  render(<InlineReadingTranslations grammar level={level} day={5} text="sofern leitet einen Nebensatz ein." />);
  const phrase = screen.getByRole("button", { name: "Show English meaning of sofern" });
  expect(phrase).toHaveClass("reading-glossary-trigger");
  expect(screen.queryByText("provided that")).not.toBeInTheDocument();
  fireEvent.click(phrase);
  expect(screen.getByRole("status")).toHaveTextContent("provided that");
  fireEvent.keyDown(phrase, { key: "Escape" });
  expect(screen.queryByText("provided that")).not.toBeInTheDocument();
});

test("published B2 grammar and C1 rules have clickable vocabulary", () => {
  const { getB2GrammarLesson } = require("../data/b2GrammarLessons");
  const { getC1Phase2Lesson } = require("../data/c1Phase2Lessons");
  const { advancedGrammarGlossary } = require("../data/advancedGrammarGlossary");
  const missing = [];
  for (let day = 1; day <= 28; day += 1) {
    const b2 = getB2GrammarLesson(day);
    const b2Text = [b2.modelSentence, ...b2.focuses.flatMap(({ explanation, rules, examples }) =>
      [explanation, ...rules, ...examples])].join("\n");
    if (!segmentReadingPhrases(b2Text, advancedGrammarGlossary).some(({ en }) => en)) missing.push("B2 " + day);
    const c1 = getC1Phase2Lesson(day);
    if (!segmentReadingPhrases(c1.rule, advancedGrammarGlossary).some(({ en }) => en)) missing.push("C1 " + day);
  }
  expect(missing).toEqual([]);
});

test("C1 Day 5 course reading explains difficult phrases without annotating questions", () => {
  const C1AcademicExamPractice = require("./C1AcademicExamPractice").default;
  const { rerender } = render(<C1AcademicExamPractice day={5} tab="learn" />);
  const phrase = screen.getByRole("button", { name: "Show English meaning of kaum zielführend" });
  fireEvent.click(phrase);
  expect(screen.getByRole("status")).toHaveTextContent("unlikely to achieve the intended result");
  expect(screen.getAllByRole("group").every(group => !group.querySelector(".reading-glossary-trigger"))).toBe(true);
  rerender(<C1AcademicExamPractice day={5} tab="learn" showGlosses={false} />);
  expect(screen.queryByRole("button", { name: /Show English meaning/ })).not.toBeInTheDocument();
});
