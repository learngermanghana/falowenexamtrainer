import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import C1SpeakGrammarGuide from "./C1SpeakGrammarGuide";
import { getC1SpeakingPoints } from "../data/c1SpeakingPoints";
import { getSelfLearningLessonComponent, SELF_LEARNING_LESSONS } from "./SelfLearningLessonRegistry";
import { LESSON_RADIO_DICTIONARY } from "../data/lessonRadioDictionary";

test("uses the shared radio and materials journey for every B2 and C1 self-learning lesson", () => {
  SELF_LEARNING_LESSONS.B2.forEach((lesson) => {
    expect(typeof getSelfLearningLessonComponent("B2", lesson.day)).toBe("function");
  });
  SELF_LEARNING_LESSONS.C1.forEach((lesson) => {
    expect(typeof getSelfLearningLessonComponent("C1", lesson.day)).toBe("function");
  });
});

test("keeps B1 radio lessons on the original tutor-marked structure", () => {
  expect(typeof getSelfLearningLessonComponent("B1", 1)).toBe("function");
  expect(typeof getSelfLearningLessonComponent("B1", 28)).toBe("function");
});

test("uses the B1 radio entrance only when that B1 day has an episode", () => {
  const originalB1 = LESSON_RADIO_DICTIONARY.B1;
  LESSON_RADIO_DICTIONARY.B1 = {
    99: {
      key: "b1-day99-test-radio",
      title: "Test radio",
      youtubeId: "test-radio",
    },
  };

  expect(typeof getSelfLearningLessonComponent("B1", 99)).toBe("function");
  expect(getSelfLearningLessonComponent("B1", 1)).toBeNull();

  LESSON_RADIO_DICTIONARY.B1 = originalB1;
});

test("does not replace B1 Day 0 orientation", () => {
  expect(getSelfLearningLessonComponent("B1", 0)).toBeNull();
});

test.each(Array.from({ length: 28 }, (_, index) => index + 1))("C1 Day %i renders five topic-specific speaking points", (day) => {
  const lesson = SELF_LEARNING_LESSONS.C1.find((entry) => entry.day === day);
  const expected = getC1SpeakingPoints(day);
  render(<C1SpeakGrammarGuide lesson={lesson} />);

  const guide = within(screen.getByRole("region", { name: "Ideen für deine Antwort" }));
  const articles = guide.getAllByRole("article");
  expect(articles).toHaveLength(5);
  expect(new Set(expected.map(({ title }) => title)).size).toBe(5);
  articles.forEach((article, index) => {
    const point = expected[index];
    expect(within(article).getByText(point.title)).toBeVisible();
    expect(within(article).getAllByRole("listitem")).toHaveLength(1);
    expect(within(article).queryByText(point.starter)).not.toBeInTheDocument();
    expect(within(article).getByText(point.example)).toBeVisible();
  });
});

test("C1 Day 8 offers full housing ideas while preserving keyword and exam modes", () => {
  const lesson = SELF_LEARNING_LESSONS.C1.find(({ day }) => day === 8);
  render(<C1SpeakGrammarGuide lesson={lesson} />);
  expect(screen.getAllByText(/Sprechfrage:/i)).toHaveLength(1);
  expect(screen.getByText(/leer stehende Bürogebäude zu Wohnungen umbauen/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /Weniger Hilfe/ }));
  expect(screen.getByText("Wohnraummangel")).toBeVisible();
  expect(screen.queryAllByRole("listitem")).toHaveLength(0);
  fireEvent.click(screen.getByRole("button", { name: /Prüfungsmodus/ }));
  expect(screen.queryByText("Wohnraummangel")).not.toBeInTheDocument();
  expect(screen.getAllByText(/Sprechfrage:/i)).toHaveLength(1);
});
