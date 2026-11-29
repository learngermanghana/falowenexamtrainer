import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import WritingCheatSheetTabs from "./WritingCheatSheetTabs";

test("C1 Course Book cheat sheet shows the new four-point Redemittel and examples", () => {
  render(<WritingCheatSheetTabs level="C1" day={9}><div>Writing task</div></WritingCheatSheetTabs>);
  userEvent.click(screen.getByRole("tab", { name: "Cheat Sheet" }));
  expect(screen.getByText(/Das Thema \[Thema\] gewinnt im öffentlichen Diskurs/)).toBeInTheDocument();
  expect(screen.getByText(/1\. Erklären/)).toBeInTheDocument();
  expect(screen.getByText(/In Anbetracht der aktuellen Lage/)).toBeInTheDocument();
  expect(screen.getByText(/am Beispiel der globalen Medien/)).toBeInTheDocument();
  expect(screen.getByText(/Ungeachtet vermeintlicher Vorteile/)).toBeInTheDocument();
  expect(screen.getByText(/lokale Bildungsprojekte gezielt zu fördern/)).toBeInTheDocument();
  expect(screen.queryByText(/Zunächst lässt sich anführen, dass \[Hauptargument\]/)).not.toBeInTheDocument();
  expect(screen.queryByText(/Zusammenfassend lässt sich festhalten, dass trotz der Einwände/)).not.toBeInTheDocument();
});

test("C1 Course Book formal email cheat sheet includes subject, polite argument and Konjunktiv II", () => {
  render(<WritingCheatSheetTabs level="C1" day={9}><div>Writing task</div></WritingCheatSheetTabs>);
  userEvent.click(screen.getByRole("tab", { name: "Cheat Sheet" }));
  expect(screen.getByText(/FORMAL EMAIL · C1 Part 2 structure/)).toBeInTheDocument();
  expect(screen.getByText(/mit diesem Schreiben möchte ich mich bezüglich/)).toBeInTheDocument();
  expect(screen.getByText(/Möglicherweise ließe sich die Situation/)).toBeInTheDocument();
  expect(screen.getByText(/Mit freundlichen Grüßen/)).toBeInTheDocument();
});
