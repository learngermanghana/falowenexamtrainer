import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import WritingCheatSheetTabs from "./WritingCheatSheetTabs";

test("A2 shows one set of letter templates with English prompts and German examples", () => {
  render(<WritingCheatSheetTabs level="A2" day={4}><div>Writing task</div></WritingCheatSheetTabs>);
  fireEvent.click(screen.getByRole("tab", { name: "Formal + Informal Cheat Sheet" }));
  expect(screen.getAllByText(/say why you are writing; put the verb last/)).toHaveLength(2);
  fireEvent.click(screen.getAllByText("German example")[0]);
  expect(screen.getByText(/Meine Party ist am Samstag/)).toBeVisible();
});

test.each([
  ["B1", /give one advantage; start with the verb/, /spart man den Weg zur Schule/],
  ["B2", /describe a specific alternative using zu/, /ein gemeinsames Pfandsystem einzuführen/],
])("%s shows a matching prompt and worked German example", (level, prompt, example) => {
  render(<WritingCheatSheetTabs level={level} day={4}><div>Writing task</div></WritingCheatSheetTabs>);
  fireEvent.click(screen.getByRole("tab", { name: "Cheat Sheet" }));
  expect(screen.getByText(prompt)).toBeVisible();
  expect(screen.getByText(example)).toBeVisible();
});
