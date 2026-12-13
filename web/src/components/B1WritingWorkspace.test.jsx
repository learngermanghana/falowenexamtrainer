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

    expect(screen.getByText("B1 Writing Cheat Sheet")).toBeVisible();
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

    fireEvent.click(screen.getByText("B1 Writing Cheat Sheet"));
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

    fireEvent.click(screen.getByText("B1 Writing Cheat Sheet"));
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

  test("A2 only offers letters and inserts one greeting for the question’s recipient", () => {
    render(<B1WritingWorkspace writingContext={{ level: "A2", day: 4, draftPlaceholder: "Alter Anfang" }} />);

    expect(screen.queryByText("B1 Writing Cheat Sheet")).not.toBeInTheDocument();
    const picker = screen.getByRole("combobox", { name: "Writing template" });
    expect(picker).toHaveValue("formal");
    expect(within(picker).getAllByRole("option")).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "Insert template" }));
    const draft = screen.getByLabelText("A2 German writing draft");
    expect(draft.value).toMatch(/^Sehr geehrter Herr Asadu,\n\nich schreibe Ihnen/);
    expect(draft.value).not.toMatch(/Alter Anfang|Sehr geehrte Damen und Herren/);
    expect(draft.value).toContain("[say why you are writing; put the verb last]");
    expect(screen.queryByText(/your own version/i)).not.toBeInTheDocument();
    fireEvent.change(picker, { target: { value: "informal" } });
    fireEvent.click(screen.getByRole("button", { name: "Insert template" }));
    expect(draft.value).toMatch(/^Hallo/);
    expect(draft.value).not.toContain("Sehr geehrter Herr Asadu");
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

  test("the German example follows the selected letter register", () => {
    render(<B1WritingWorkspace writingContext={{ level: "A2", day: 4 }} />);
    fireEvent.click(screen.getByText("See a German example"));
    expect(screen.getByText(/ich mich für Ihren Deutschkurs interessiere/)).toBeVisible();
    fireEvent.change(screen.getByRole("combobox", { name: "Writing template" }), { target: { value: "informal" } });
    fireEvent.click(screen.getByText("See a German example"));
    expect(screen.getByText(/Kannst du einen Salat mitbringen/)).toBeVisible();
    expect(screen.queryByText(/ich mich für Ihren Deutschkurs interessiere/)).not.toBeInTheDocument();
  });

  test("keeps the planning box and shared writing analyser connected to the draft", () => {
    render(
      <B1WritingWorkspace
        writingContext={{
          level: "B1",
          day: 1,
          taskTitle: "Schreiben Sie einen Meinungsbeitrag.",
          taskPoints: [
            "Nennen Sie Ihre Meinung.",
            "Nennen Sie einen Vorteil.",
            "Nennen Sie einen Nachteil.",
          ],
        }}
      />,
    );

    fireEvent.click(screen.getByText("Planning notes (optional)"));
    const planning = screen.getByLabelText("B1 planning points");
    const germanDraft = screen.getByLabelText("B1 German writing draft");
    const analyser = screen.getByTestId("analyse-text");

    expect(planning).toBeVisible();
    expect(germanDraft).toBeVisible();
    expect(analyser).toBeVisible();
    expect(planning.compareDocumentPosition(germanDraft) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(germanDraft.compareDocumentPosition(analyser) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.change(germanDraft, { target: { value: "Das ist mein Text." } });
    expect(screen.getByTestId("analyse-text")).toHaveAttribute("data-text", "Das ist mein Text.");
    expect(screen.getAllByRole("textbox")).toHaveLength(2);
    expect(screen.getByText(/English is okay in this planning box/i)).toBeVisible();
  });
});
