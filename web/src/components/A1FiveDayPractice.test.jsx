import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import A1FiveDayPractice from "./A1FiveDayPractice";

test.each([5, 6, 13, 14, 15])("day %s offers five answerable self-check questions", day => {
  render(<A1FiveDayPractice day={day} />);
  expect(screen.getAllByRole("group").filter(group => group.tagName === "FIELDSET")).toHaveLength(5);
  expect(screen.getByText(/nicht abgegeben oder benotet/)).toBeTruthy();
  for (const group of screen.getAllByRole("group").filter(group => group.tagName === "FIELDSET")) fireEvent.click(group.querySelector('input[type="radio"]'));
  fireEvent.click(screen.getByRole("button", { name: "Antworten prüfen" }));
  expect(screen.getByRole("status").textContent).toMatch(/von 5 richtig/);
  expect(screen.getByText("Sprechen oder Schreiben")).toBeTruthy();
});
