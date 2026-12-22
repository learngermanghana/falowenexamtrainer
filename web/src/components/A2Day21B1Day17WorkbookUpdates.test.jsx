import React from "react";
import { render, screen } from "@testing-library/react";
import A2Day21EinWochenendePlanenWorkbookPage from "./A2Day21EinWochenendePlanenWorkbookPage";
import { B1_DAY17_WIE_LERNT_MAN_AM_BESTEN_WORKBOOK_CONFIG } from "./B1Day17WieLerntManAmBestenWorkbookPage";

jest.mock("./A2StandardTabbedWorkbookPage", () => function MockA2Workbook({ day, title, chapter, workbookId }) {
  return <main>{day} · {title} · {chapter} · {workbookId}</main>;
});

describe("A2 Day 21 and B1 Day 17 workbook updates", () => {
  test("shows the new title and retains the original submission route", () => {
    render(<A2Day21EinWochenendePlanenWorkbookPage />);
    expect(screen.getByRole("main")).toHaveTextContent("21 · Termine vereinbaren, verschieben und absagen · 8.21 · A2Day21EinWochenendePlanen");
  });

  test("uses the Anna and Ben podcast questions for B1 Day 17 Teil 4 Hören", () => {
    const config = B1_DAY17_WIE_LERNT_MAN_AM_BESTEN_WORKBOOK_CONFIG;
    const { listening, ...nonListeningConfig } = config;

    expect(listening).toEqual(
      expect.objectContaining({
        title: "Podcast · Wie lernt man am besten?",
      }),
    );
    expect(listening.embedUrl).toBeUndefined();
    expect(listening.externalUrl).toBeUndefined();
    expect(listening.questions).toHaveLength(5);
    expect(listening.questions.map((question) => question.stem)).toEqual([
      "1. Wie sollte man laut Ben lernen?",
      "2. Warum ist tägliches Lernen besser?",
      "3. Wie soll man Vokabeln lernen?",
      "4. Was empfiehlt Ben, um besser zu sprechen?",
      "5. Was ist laut Ben das Wichtigste beim Lernen?",
    ]);
    expect(listening.transcript).toMatch(/zwanzig Minuten/);
    expect(listening.transcript).toMatch(/Geduld und Spaß/);
    expect(JSON.stringify(nonListeningConfig)).not.toContain("NCfwHzAHoJI");
  });
});