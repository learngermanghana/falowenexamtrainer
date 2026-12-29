jest.mock("./B1InlineWritingAnalyser", () => {
  const React = require("react");
  return function MockWritingAnalyser(props) {
    return React.createElement(
      "button",
      {
        "data-testid": "analyse-text",
        "data-text": props.text,
      },
      "Analyse my text",
    );
  };
});

import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import B1WritingWorkspace from "./B1WritingWorkspace";

describe("B1WritingWorkspace", () => {
  test("keeps optional B1 writing support available on demand", () => {
    render(
      <B1WritingWorkspace
        writingContext={{
          level: "B1",
          day: 3,
          taskTitle: "Schreiben Sie an Ihre Sprachkursleiterin Frau Wolmer.",
        }}
      />,
    );

    expect(screen.getByRole("tab", { name: "Cheat Sheet" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Insert template" })).toBeVisible();
    expect(screen.getByRole("combobox", { name: "Writing template" })).toHaveValue("formal");
    expect(screen.getByRole("option", { name: "Opinion essay" })).toBeInTheDocument();
  });

  test("keeps B1 Day 4 opinion structure inside the writing cheat sheet", () => {
    render(
      <B1WritingWorkspace
        writingContext={{
          level: "B1",
          day: 4,
          taskTitle: "Sind persönliche Kontakte bei der Wohnungssuche hilfreicher als Online-Portale?",
        }}
      />,
    );

    fireEvent.click(screen.getByRole("tab", { name: "Cheat Sheet" }));
    const day4CheatSheet = screen.getByTestId("b1-day4-writing-cheat-sheet");
    expect(day4CheatSheet).toBeVisible();
    expect(within(day4CheatSheet).getByText("Day 4 · Wohnung suchen")).toBeVisible();
    expect(within(day4CheatSheet).getByText(/sowohl Online-Portale als auch persönliche Kontakte/)).toBeVisible();
    expect(within(day4CheatSheet).getByText(/Online-Portale bieten zwar viele Anzeigen/)).toBeVisible();
    expect(within(day4CheatSheet).getByText(/Use at least two different paired connectors/)).toBeVisible();
    expect(screen.queryByTestId("b1-day5-writing-cheat-sheet")).not.toBeInTheDocument();
  });

  test("keeps B1 Day 5 landlord-email guidance inside the writing cheat sheet", () => {
    render(
      <B1WritingWorkspace
        writingContext={{
          level: "B1",
          day: 5,
          taskTitle: "Schreiben Sie eine höfliche E-Mail an den Vermieter.",
        }}
      />,
    );

    fireEvent.click(screen.getByRole("tab", { name: "Cheat Sheet" }));
    const day5CheatSheet = screen.getByTestId("b1-day5-writing-cheat-sheet");
    expect(day5CheatSheet).toBeVisible();
    expect(within(day5CheatSheet).getByText("Day 5 · Der Besichtigungstermin")).toBeVisible();
    expect(within(day5CheatSheet).getByText(/Anfrage wegen eines Besichtigungstermins/)).toBeVisible();
    expect(within(day5CheatSheet).getAllByText(/Wäre Samstag um 14 Uhr möglich/).length).toBeGreaterThan(0);
    expect(within(day5CheatSheet).getAllByText(/Sie erreichen mich unter/).length).toBeGreaterThan(0);
    expect(within(day5CheatSheet).getByText("Final check")).toBeVisible();
    expect(screen.queryByTestId("b1-day4-writing-cheat-sheet")).not.toBeInTheDocument();
  });

  test("does not show Day 4 or Day 5-specific writing guidance on another B1 day", () => {
    render(<B1WritingWorkspace writingContext={{ level: "B1", day: 3 }} />);
    expect(screen.queryByTestId("b1-day4-writing-cheat-sheet")).not.toBeInTheDocument();
    expect(screen.queryByTestId("b1-day5-writing-cheat-sheet")).not.toBeInTheDocument();
  });

  test("inserts a selected B1 template directly into the German text box", () => {
    render(<B1WritingWorkspace writingContext={{ level: "B1", day: 3 }} />);

    const germanDraft = screen.getByLabelText("B1 German writing draft");
    fireEvent.click(screen.getByRole("button", { name: "Insert template" }));

    expect(germanDraft.value).not.toContain("Anrede:");
    expect(germanDraft.value).toMatch(/^Sehr geehrte Frau Wolmer,/);
    expect(germanDraft.value).toContain("[explain the purpose of the message");
    expect(germanDraft.value).toContain("Mit freundlichen Grüßen");
    expect(screen.getByTestId("analyse-text")).toHaveAttribute("data-text", expect.stringContaining("Sehr geehrte Frau Wolmer"));
  });

  test("keeps existing German text and appends a template instead of overwriting it", () => {
    render(<B1WritingWorkspace writingContext={{ level: "B1", day: 3 }} />);

    const germanDraft = screen.getByLabelText("B1 German writing draft");
    fireEvent.change(germanDraft, { target: { value: "Mein eigener Anfang." } });
    fireEvent.change(screen.getByRole("combobox", { name: "Writing template" }), { target: { value: "informal" } });
    const insert = screen.getByRole("button", { name: "Insert template" });
    fireEvent.click(insert);
    const combined = germanDraft.value;
    fireEvent.click(insert);
    expect(germanDraft.value).toBe(combined);

    expect(germanDraft.value).toMatch(/^Mein eigener Anfang\.\n\nHallo/);
    expect(germanDraft.value).toContain("Liebe Grüße");
  });

  test("Day 4 has one SMS draft with a live word count and no letter picker", () => {
    render(<B1WritingWorkspace writingContext={{ level: "A2", day: 4 }} />);
    expect(screen.getByText("SMS · du")).toBeVisible();
    expect(screen.queryByRole("combobox", { name: "Writing template" })).not.toBeInTheDocument();
    const draft = screen.getByLabelText("A2 German writing draft");
    expect(draft.value).toBe("");
    const message = "Hallo Anna, der Eingang am Bahnhof ist gesperrt. Treffen wir uns vor der Bäckerei gegenüber? Passt dir 15 Uhr noch?";
    fireEvent.change(draft, { target: { value: message } });
    expect(screen.getByText(/20 \/ 20–30 Wörter · Länge passt/)).toBeVisible();
    expect(screen.getByTestId("analyse-text")).toHaveAttribute("data-text", message);
    fireEvent.change(draft, { target: { value: message + " " + message } });
    expect(screen.getByText(/Bitte kürzen/)).toBeVisible();
  });

  test("B1 forum prompts select the opinion template without letter formatting", () => {
    render(<B1WritingWorkspace writingContext={{ level: "B1", day: 1 }} />);
    expect(screen.getByRole("combobox", { name: "Writing template" })).toHaveValue("opinion");
    fireEvent.click(screen.getByRole("button", { name: "Insert template" }));
    const draft = screen.getByLabelText("B1 German writing draft").value;
    expect(draft).toMatch(/^Heutzutage ist das Thema/);
    expect(draft).toContain("[give one advantage; start with the verb]");
    expect(draft).toContain("Zusammenfassend lässt sich sagen");
  });

  test.each([[14, "Formelle E-Mail · Sie", "formal"], [16, "Informelle E-Mail · du", "informal"]])(
    "A2 Day %i defaults to the assigned email register and omits opinion templates", (day, label, register) => {
      render(<B1WritingWorkspace writingContext={{ level: "A2", day }} />);
      expect(screen.getByText(label)).toBeVisible();
      expect(screen.getByText(/30–40 Wörter/)).toBeVisible();
      expect(screen.getByRole("combobox", { name: "Writing template" })).toHaveValue(register);
      expect(screen.queryByRole("option", { name: "Opinion essay" })).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Insert template" }));
      expect(screen.getByLabelText("A2 German writing draft").value).toMatch(register === "formal" ? /^Sehr geehrt/ : /^Hallo/);
    },
  );

  test("removes Planning notes, preserves the editor across tabs and analyses the same draft", () => {
    render(
      <B1WritingWorkspace
        writingContext={{
          level: "B1",
          day: 25,
          taskTitle: "Formelle E-Mail: Reklamation",
        }}
        taskContent={<h2>Existing writing prompt</h2>}
      />
    );

    expect(screen.queryByText("Planning notes (optional)")).not.toBeInTheDocument();
    expect(screen.getAllByRole("textbox")).toHaveLength(1);
    const germanDraft = screen.getByLabelText("B1 German writing draft");
    const analyser = screen.getByTestId("analyse-text");
    expect(germanDraft.compareDocumentPosition(analyser) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.change(germanDraft, { target: { value: "Das ist mein Text." } });
    fireEvent.keyDown(screen.getByRole("tab", { name: "Schreiben Task" }), { key: "End" });
    const ideas = screen.getByRole("tabpanel", { name: "Ideas" });
    expect(within(ideas).getAllByRole("listitem")).toHaveLength(9);
    expect(within(ideas).getByText("Die Kaffeemaschine lässt sich nicht einschalten.")).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Existing writing prompt" })).not.toBeInTheDocument();
    expect(germanDraft).not.toBeVisible();
    fireEvent.click(screen.getByRole("tab", { name: "Cheat Sheet" }));
    expect(screen.getByRole("region", { name: "B1 Writing Cheat Sheet" })).toBeVisible();
    fireEvent.click(screen.getByRole("tab", { name: "Schreiben Task" }));
    expect(screen.getByRole("heading", { name: "Existing writing prompt" })).toBeVisible();
    expect(germanDraft).toHaveValue("Das ist mein Text.");
    expect(screen.getByTestId("analyse-text")).toHaveAttribute("data-text", "Das ist mein Text.");
  });

  test("does not add writing support in an active timed attempt", () => {
    render(<B1WritingWorkspace writingContext={{ level: "A2", day: 1 }} supportEnabled={false} />);
    expect(screen.queryByRole("tab", { name: "Ideas" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Insert template" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("A2 German writing draft")).toBeVisible();
  });
});
