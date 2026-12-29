import React from "react";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import GuidedWritingWorkspace from "./GuidedWritingWorkspace";
import { loadWritingAttempts } from "../services/writingProgressService";
import { NotesOwner } from "./RevisionNotes";
import { saveNote, watchNotes } from "./revisionNoteStore";
import { markLetterWithAI } from "../services/coachService";

jest.mock("../context/AuthContext", () => {
  const auth = { user: { uid: "learner" }, studentProfile: { program: "german" } };
  return { useAuth: () => auth };
});
jest.mock("../context/ToastContext", () => ({ useToast: () => ({ showToast: jest.fn() }) }));
jest.mock("../services/coachService", () => ({ markLetterWithAI: jest.fn() }));
jest.mock("./revisionNoteStore", () => ({ saveNote: jest.fn(), watchNotes: jest.fn() }));
jest.mock("../services/writingProgressService", () => ({
  loadWritingAttempts: jest.fn(),
  watchCourseWritingDraft: jest.fn(() => () => {}),
  courseWritingDraftVersion: jest.fn(),
  saveCourseWritingDraft: jest.fn(),
  saveWritingAttempt: jest.fn(),
}));

test.each(["B2", "C1"])("%s saves complete attempts to the original day without remarking", async level => {
  const base = { level, day: 7, userId: "learner", taskTitle: "Reisen" };
  const originalText = "Einleitung\n\n" + "Reisen ".repeat(450) + "\n\nSchluss.";
  loadWritingAttempts.mockResolvedValue([
    { ...base, id: "old", createdAt: "2026-12-06T17:20:00Z", score: 23, originalLetter: "Älterer Text" },
    { ...base, id: "latest", createdAt: "2026-12-13T17:20:00Z", score: 18, originalText },
  ]);
  watchNotes.mockImplementation((uid, course, day, receive) => { receive([]); return () => {}; });
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
  render(<MemoryRouter><NotesOwner.Provider value="learner">
    <GuidedWritingWorkspace config={base} lessonDayNumber={7} storageKey={level + "-rev-day-7"} />
  </NotesOwner.Provider></MemoryRouter>);
  const cards = await screen.findAllByRole("article");
  expect(within(cards[1]).getByText("Älterer Text")).toBeVisible();
  expect(screen.queryByText(/Reference Bank/)).toBeNull();
  expect(screen.getAllByText("Save full attempt to My Notes")).toHaveLength(2);
  fireEvent.click(within(cards[0]).getByText("Save full attempt to My Notes"));
  expect(await screen.findByLabelText("Note")).toHaveValue(originalText);
  fireEvent.click(screen.getByText("Save note"));
  await screen.findByText("Saved to Day 7");
  expect(saveNote).toHaveBeenCalledWith("learner", null, expect.objectContaining({
    level, day: 7, section: "Writing", source: originalText, text: originalText,
  }));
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

test("an older unowned draft is only copied after confirmation, without replacing the current draft", async () => {
  const storageKey = "legacy-recovery-c1";
  const legacyText = "Dies ist mein älterer Entwurf.";
  const currentText = "Dies ist mein aktueller Entwurf.";
  const originalClipboard = Object.getOwnPropertyDescriptor(navigator, "clipboard");
  const writeText = jest.fn().mockResolvedValue(undefined);
  const confirm = jest.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  const accountKey = JSON.stringify(["course-writing", "learner", storageKey]);
  const legacy = JSON.stringify({ finalEssay: legacyText, combinedDraftMode: "manual" });
  localStorage.setItem(storageKey, legacy);
  localStorage.setItem(accountKey, JSON.stringify({ finalEssay: currentText, combinedDraftMode: "manual" }));
  loadWritingAttempts.mockResolvedValue([]);
  try {
    render(<MemoryRouter><GuidedWritingWorkspace config={{ level: "C1", day: 7 }} storageKey={storageKey} /></MemoryRouter>);
    const draft = screen.getByRole("textbox", { name: /your (opinion essay|formal letter|text|combined text)/i });
    expect(draft).toHaveValue(currentText);
    expect(screen.queryByDisplayValue(legacyText)).not.toBeInTheDocument();
    const recover = screen.getByRole("button", { name: /recover an older draft/i });
    fireEvent.click(recover);
    expect(writeText).not.toHaveBeenCalled();
    fireEvent.click(recover);
    expect(await screen.findByText("Older draft copied. Your current draft was not changed.")).toBeVisible();
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText).toHaveBeenCalledWith(legacyText);
    expect(draft).toHaveValue(currentText);
    expect(localStorage.getItem(storageKey)).toBe(legacy);
  } finally {
    confirm.mockRestore();
    if (originalClipboard) Object.defineProperty(navigator, "clipboard", originalClipboard);
    else delete navigator.clipboard;
    localStorage.removeItem(storageKey);
    localStorage.removeItem(accountKey);
  }
});

test("an earlier draft tagged to another account is not offered for recovery", async () => {
  const storageKey = "legacy-other-owner-b2";
  localStorage.setItem(storageKey, JSON.stringify({ userId: "other-learner", finalEssay: "Nicht mein Entwurf." }));
  loadWritingAttempts.mockResolvedValue([]);
  try {
    render(<MemoryRouter><GuidedWritingWorkspace config={{ level: "B2", day: 3 }} storageKey={storageKey} /></MemoryRouter>);
    await screen.findByRole("textbox", { name: /your (opinion essay|formal letter|text|combined text)/i });
    expect(screen.queryByRole("button", { name: /recover an older draft/i })).not.toBeInTheDocument();
    expect(screen.queryByDisplayValue("Nicht mein Entwurf.")).not.toBeInTheDocument();
  } finally {
    localStorage.removeItem(storageKey);
    localStorage.removeItem(JSON.stringify(["course-writing", "learner", storageKey]));
  }
});
