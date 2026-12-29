import React from "react";
import { render, screen } from "@testing-library/react";
import SpeakingLesson from "./SpeakingLesson";
import { getSpeakingLesson } from "../data/advancedSpeakingLessons";
import C1AcademicExamPractice from "./C1AcademicExamPractice";

jest.mock("../context/AuthContext", () => ({ useAuth: () => ({}) }));

test.each(["B2", "C1"])("%s has one daily speaking question across source days", level => {
  const { rerender } = render(<div />);
  for (let day = 1; day <= 28; day++) {
    rerender(<SpeakingLesson key={day} level={level} day={day} extra={<p>Second prompt</p>} />);
    expect(screen.getByRole("heading")).toHaveTextContent(getSpeakingLesson(level, day).question);
    expect(screen.queryByText("Second prompt")).toBeNull();
  }
});

test("C1 Day 7 keeps the visitor debate on Learn", () => {
  const { rerender, container } = render(<C1AcademicExamPractice day={7} tab="learn" />);
  expect(container).toHaveTextContent("Nachhaltiger Tourismus und Overtourism");
  rerender(<C1AcademicExamPractice day={7} tab="speak" />);
  expect(container).toBeEmptyDOMElement();
  expect(getSpeakingLesson("C1", 7).question).toMatch(/Wie lässt sich Reisen nachhaltiger gestalten/);
});
