import React from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import GuidedWritingWorkspace from "./GuidedWritingWorkspace";
import { loadWritingAttempts } from "../services/writingProgressService";
import { saveReferenceEntry } from "../services/referenceBank";
import { markLetterWithAI } from "../services/coachService";

jest.mock("../context/AuthContext", () => {
  const auth = { user: { uid: "learner" }, studentProfile: { program: "german" } };
  return { useAuth: () => auth };
});
jest.mock("../context/ToastContext", () => ({ useToast: () => ({ showToast: jest.fn() }) }));
jest.mock("../services/coachService", () => ({ markLetterWithAI: jest.fn() }));
jest.mock("../services/referenceBank", () => ({ saveReferenceEntry: jest.fn() }));
jest.mock("../services/writingProgressService", () => ({
  loadWritingAttempts: jest.fn(),
  watchCourseWritingDraft: jest.fn(() => () => {}),
  courseWritingDraftVersion: jest.fn(),
  saveCourseWritingDraft: jest.fn(),
  saveWritingAttempt: jest.fn(),
}));

test("C1 Day 5 puts the newest saved draft first and syncs its marked revision without new marking", async () => {
  const base = { level: "C1", day: 5, userId: "learner", taskTitle: "Berufliche Entwicklung" };
  const latest = {
    ...base, id: "latest", createdAt: "2026-12-13T17:20:00Z", score: 18,
    originalText: "Weiterbildung ist wichtig, weil sich berufliche Anforderungen ständig ändern.",
  };
  loadWritingAttempts.mockResolvedValue([
    { ...base, id: "old", createdAt: "2026-12-06T17:20:00Z", score: 23, originalText: "Im Homeoffice kann ich auch mit anderen Menschen zusammenarbeiten." },
    latest,
    { ...latest, id: "unmarked", score: null, createdAt: "2026-12-13T17:30:00Z" },
  ]);
  saveReferenceEntry.mockResolvedValue("updated");

  render(<MemoryRouter><GuidedWritingWorkspace config={{ level: "C1", day: 5, title: "Berufliche Entwicklung" }} storageKey="rev-day-5" /></MemoryRouter>);
  const action = await screen.findByRole("button", { name: "Sync this attempt to Revision" });
  expect(saveReferenceEntry).not.toHaveBeenCalled();
  const cards = screen.getAllByRole("article");
  expect(within(cards[1]).getByText(latest.originalText)).toBeVisible();
  expect(cards[1]).toContainElement(action);
  expect(cards[2]).not.toContainElement(action);

  fireEvent.click(action);
  expect(await screen.findByRole("link", { name: "Open lesson Revision" })).toHaveAttribute("href", "/campus/course/lesson/C1/5?view=revision");
  expect(saveReferenceEntry).toHaveBeenCalledWith(
    { uid: "learner" },
    expect.objectContaining({ day: 5, sourceAttemptId: "latest", recovered: true }),
    { replaceUnsourcedLegacy: true },
  );
  expect(saveReferenceEntry.mock.calls[0][1].materials.original[0].claim).toBe(latest.originalText);
  expect(markLetterWithAI).not.toHaveBeenCalled();
});

test("C1 Day 7 excludes bracketed template instructions from its writing word count", async () => {
  loadWritingAttempts.mockResolvedValue([]);
  render(
    <MemoryRouter>
      <GuidedWritingWorkspace
        config={{ level: "C1", day: 7, title: "Reisen und Nachhaltigkeit", targetWords: 230 }}
        storageKey="word-count-day-7"
      />
    </MemoryRouter>
  );
  const draft = screen.getByRole("textbox", { name: /your (opinion essay|formal letter|text|combined text)/i });
  const analyse = screen.getByRole("button", { name: /analyse/i });

  fireEvent.change(draft, { target: { value: "[replace this instruction]" } });
  expect(screen.getByText("0 words", { exact: true })).toBeVisible();
  expect(analyse).toBeDisabled();

  fireEvent.change(draft, { target: { value: "Reisen ist wichtig. [explain why, with the verb at the end] Das hilft. [add an example]" } });
  expect(screen.getByText("5 words", { exact: true })).toBeVisible();
  expect(screen.getByText(/Replace all bracket placeholders/)).toBeVisible();
  expect(analyse).toBeDisabled();

  fireEvent.change(draft, { target: { value: "Reisen ist wichtig. Zugfahren spart Energie. Das hilft." } });
  expect(screen.getByText("8 words", { exact: true })).toBeVisible();
  expect(screen.queryByText(/Replace all bracket placeholders/)).not.toBeInTheDocument();
  expect(analyse).toBeEnabled();
});
