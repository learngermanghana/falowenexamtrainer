import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import WritingCheatSheetTabs from "./WritingCheatSheetTabs";

test("C1 Course Book cheat sheet shows English fill-in prompts, a worked example and a conclusion", () => {
  render(<WritingCheatSheetTabs level="C1" day={9}><div>Writing task</div></WritingCheatSheetTabs>);
  userEvent.click(screen.getByRole("tab", { name: "Cheat Sheet" }));
  expect(screen.getByText(/Das Thema \[name the topic\] gewinnt im öffentlichen Diskurs/)).toBeInTheDocument();
  expect(screen.getByText(/1\. Erklären/)).toBeInTheDocument();
  expect(screen.getByText(/In Anbetracht der zunehmenden Nutzung von KI/)).toBeInTheDocument();
  expect(screen.getByText(/am Beispiel einer Deutschlehrerin/)).toBeInTheDocument();
  expect(screen.getByText(/Ungeachtet dieser Vorteile/)).toBeInTheDocument();
  expect(screen.getByText(/Lizenzen zu erwerben/)).toBeInTheDocument();
  expect(screen.getByText(/state what you think is essential/)).toBeInTheDocument();
  expect(screen.getByText(/Schluss \(Fazit\)/)).toBeInTheDocument();
  expect(screen.getByText(/Weiterbildung ist von großer Bedeutung/)).toBeInTheDocument();
  expect(screen.queryByText(/Zunächst lässt sich anführen, dass \[Hauptargument\]/)).not.toBeInTheDocument();
  expect(screen.queryByText(/Zusammenfassend lässt sich festhalten, dass trotz der Einwände/)).not.toBeInTheDocument();
});

test("C1 Course Book formal email cheat sheet includes subject, polite argument and Konjunktiv II", () => {
  render(<WritingCheatSheetTabs level="C1" day={9}><div>Writing task</div></WritingCheatSheetTabs>);
  userEvent.click(screen.getByRole("tab", { name: "Cheat Sheet" }));
  expect(screen.getByText(/FORMAL EMAIL · C1 Part 2 structure/)).toBeInTheDocument();
  expect(screen.getByText(/Eingangs möchte ich betonen/)).toBeInTheDocument();
  expect(screen.getByText(/Dadurch ließe sich/)).toBeInTheDocument();
  expect(screen.getByText(/Mit freundlichen Grüßen/)).toBeInTheDocument();
});
