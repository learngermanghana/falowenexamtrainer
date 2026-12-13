import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import OsdRoom from "./OsdRoom";

const room = (uid = "b2-learner", locked = false, section = "mocks") =>
  <OsdRoom level="B2" uid={uid} section={section} locked={locked} idToken="test-auth-token" />;

beforeEach(() => localStorage.clear());

test("B2 mock grades 30 reading practice questions and offers self-review for two written and three oral tasks", async () => {
  const original = global.fetch;
  global.fetch = jest.fn(async (_, opts) => {
    const { section, answers } = JSON.parse(opts.body);
    return { ok: true, json: async () => section === "mock-lesen"
      ? { expected: answers, correct: answers.length, points: answers.length }
      : { models: ["Muster aus der Auswertung", "Zweites Beispiel", "Drittes Beispiel"] } };
  });
  try {
    const { rerender } = render(room());
    expect(screen.getByText(/Hören ist in diesem Übungssatz nicht enthalten/)).toBeVisible();
    expect(screen.queryByRole("button", { name: "Hören" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Lesen" }));
    let slots = 0;
    for (let i = 0; i < 5; i++) {
      const fields = screen.getAllByRole("combobox");
      slots += fields.length;
      fields.forEach(field => fireEvent.change(field, { target: { value: field.options[1].value } }));
      if (i < 4) fireEvent.click(screen.getByRole("button", { name: "Weiter →" }));
    }
    expect(slots).toBe(30);
    fireEvent.click(screen.getByRole("button", { name: /Lesen abschließen/ }));
    expect(await screen.findByText(/30 von 30 richtig/)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /Weiter zu Schreiben/ }));
    expect(screen.queryByText("Muster aus der Auswertung")).not.toBeInTheDocument();
    for (let i = 0; i < 2; i++) {
      fireEvent.change(screen.getByRole("textbox"), { target: { value: "Mein Text" } });
      if (!i) fireEvent.click(screen.getByRole("button", { name: "Weiter →" }));
    }
    fireEvent.click(screen.getByRole("button", { name: /Schreiben abschließen/ }));
    expect(await screen.findByText("Muster aus der Auswertung")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /Weiter zu Sprechen/ }));
    for (let i = 0; i < 3; i++) {
      fireEvent.click(screen.getByRole("checkbox"));
      if (i < 2) fireEvent.click(screen.getByRole("button", { name: "Weiter →" }));
    }
    fireEvent.click(screen.getByRole("button", { name: /Sprechen abschließen/ }));
    expect(await screen.findByText(/Alle drei verfügbaren Fertigkeiten geübt/)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /Zur Übersicht/ }));
    expect(screen.getByText("3 / 3 verfügbare Fertigkeiten geübt")).toBeVisible();
    expect(screen.getByText(/Hören ist in diesem Übungssatz nicht enthalten/)).toBeVisible();
    expect(global.fetch.mock.calls.map(([url, options]) => [url, JSON.parse(options.body).section, options.headers.Authorization])).toEqual([
      ["/api/osd-b2/review", "mock-lesen", "Bearer test-auth-token"],
      ["/api/osd-b2/review", "mock-writing", "Bearer test-auth-token"],
      ["/api/osd-b2/review", "mock-speaking", "Bearer test-auth-token"],
    ]);
    expect(localStorage.getItem("falowen:osd:B1:mock:lesen:v1:b2-learner")).toBeNull();
    rerender(room("another"));
    expect(screen.getByText("0 / 3 verfügbare Fertigkeiten geübt")).toBeVisible();
    rerender(room());
    expect(screen.getByText("3 / 3 verfügbare Fertigkeiten geübt")).toBeVisible();
  } finally {
    cleanup();
    global.fetch = original;
  }
});

test("locked, signed-out and standalone B2 routes do not mount the practice mock", () => {
  const { rerender } = render(room("b2-learner", true));
  expect(screen.queryByRole("heading", {name: "B2-Übungsprüfung 1"})).not.toBeInTheDocument();
  rerender(room("", false));
  expect(screen.queryByRole("heading", {name: "B2-Übungsprüfung 1"})).not.toBeInTheDocument();
  rerender(room("b2-learner", false, "lesen"));
  expect(screen.getByRole("heading", { name: "Reading" })).toBeVisible();
  expect(screen.queryByRole("heading", {name: "B2-Übungsprüfung 1"})).not.toBeInTheDocument();
});
