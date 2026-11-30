import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import A2CurriculumPractice from "./A2CurriculumPractice";

test("Day 23 includes optional commuting writing, listening and a text fallback", () => {
  render(<A2CurriculumPractice day={23} />);
  fireEvent.click(screen.getByText(/Zusatzübung/));
  expect(screen.getAllByRole("textbox", { name: "Ihr Übungstext" })).toHaveLength(2);
  expect(screen.getByText("Welche Buslinie nimmt die Person?")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /Computerstimme/ }));
  expect(screen.getByRole("status").textContent).toMatch(/keine deutsche Stimme/);
});

test("Day 18 registration fields accept practice values", () => {
  render(<A2CurriculumPractice day={18} />);
  fireEvent.click(screen.getByText(/Zusatzübung/));
  const field = screen.getByRole("textbox", { name: "Vorname" });
  fireEvent.change(field, { target: { value: "Eva" } });
  expect(field.value).toBe("Eva");
});

test("Day 28 links to the official adult exam practice and gives the four-part reading format", () => {
  render(<A2CurriculumPractice day={28} />);
  fireEvent.click(screen.getByText(/Zusatzübung/));
  expect(screen.getByText("Lesen · 4 Teile · 30 Minuten")).toBeTruthy();
  expect(screen.getByRole("link").href).toBe("https://www.goethe.de/de/spr/prf/ueb/pa2.html");
});
