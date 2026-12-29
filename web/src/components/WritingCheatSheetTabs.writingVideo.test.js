import React from "react";
import { render, screen } from "@testing-library/react";
import WritingCheatSheetTabs from "./WritingCheatSheetTabs";

const WritingQuestion = () => <div data-testid="writing-question">Writing question and required points</div>;
const WritingEditor = () => <div data-testid="writing-editor">Writing editor</div>;

const renderWriting = (level, day) => render(
  <WritingCheatSheetTabs level={level} day={day}>
    <WritingQuestion />
    <WritingEditor />
  </WritingCheatSheetTabs>,
);

test.each([["B1", 1], ["B1", 8], ["B1", 21], ["B2", 6], ["C1", 8], ["C1", 12]])(
  "%s Day %i keeps writing and cheat sheets without a generated video",
  (level, day) => {
    const { container } = renderWriting(level, day);
    expect(screen.getByTestId("writing-question")).toBeVisible();
    expect(screen.getByTestId("writing-editor")).toBeVisible();
    expect(screen.getByRole("tab", { name: "Cheat Sheet" })).toBeVisible();
    expect(container.querySelector("iframe")).toBeNull();
    expect(screen.queryByRole("link", { name: /open writing video/i })).not.toBeInTheDocument();
  },
);

test("keeps explicitly non-AI B1 Day 2 writing support", () => {
  renderWriting("B1", 2);
  expect(screen.getByTitle("B1 Day 2 · Freunde fürs Leben · Schreiben explanation")).toHaveAttribute(
    "src",
    "https://www.youtube.com/embed/94IXPx5dTNY",
  );
});
