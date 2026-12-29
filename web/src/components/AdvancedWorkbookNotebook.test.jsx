import React, { useState } from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AdvancedSelfLearningTabNav } from "./StandardWorkbookComponents";
import { NotesOwner } from "./RevisionNotes";
import { saveNote, watchNotes } from "./revisionNoteStore";
import { loadWritingAttempts } from "../services/writingProgressService";
import WritingFeedbackCard from "./WritingFeedbackCard";

jest.mock("./revisionNoteStore", () => ({ saveNote: jest.fn(), watchNotes: jest.fn() }));
jest.mock("../context/AuthContext", () => ({
  useAuth: () => ({ user: { uid: "test-learner" }, studentProfile: { studentCode: "TEST" } }),
}));
jest.mock("../services/writingProgressService", () => ({ loadWritingAttempts: jest.fn() }));

const correction = { original: "Ich habe gestern lerne.", corrected: "Ich habe gestern gelernt.", explanation: "Use the past participle with habe." };

function Lesson({ level, day }) {
  const [tab, setTab] = useState("write");
  return <main className="layout-main">
    <header><h1>Writing lesson</h1></header>
    <AdvancedSelfLearningTabNav level={level} day={day} activeTab={tab} onChange={setTab} />
    {tab === "write" && <WritingFeedbackCard level={level} corrections={[correction]} />}
  </main>;
}

beforeEach(() => {
  jest.clearAllMocks();
  if (!window.crypto.randomUUID) window.crypto.randomUUID = () => "test-note";
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
  saveNote.mockResolvedValue(undefined);
  watchNotes.mockImplementation((_uid, _level, _day, receive) => {
    receive([]);
    return () => {};
  });
  loadWritingAttempts.mockResolvedValue([]);
});

test.each([["B2", 2], ["C1", 8]])("%s has one notebook tab and only saves a correction on request", async (level, day) => {
  render(<MemoryRouter><NotesOwner.Provider value="test-learner"><Lesson level={level} day={day} /></NotesOwner.Provider></MemoryRouter>);
  const bookmark = await screen.findByRole("button", { name: /Save to My Notes · You wrote/ });
  expect(saveNote).not.toHaveBeenCalled();
  expect(screen.queryByRole("button", { name: /^My Notes/ })).not.toBeInTheDocument();
  fireEvent.click(bookmark);
  const dialog = screen.getByRole("dialog", { name: "My Notes" });
  expect(within(dialog).getByLabelText("Note").value).toContain("Correct: Ich habe gestern gelernt.");
  expect(saveNote).not.toHaveBeenCalled();
  fireEvent.click(within(dialog).getByRole("button", { name: "Save note" }));
  await waitFor(() => expect(saveNote).toHaveBeenCalledWith("test-learner", null, expect.objectContaining({
    level, day, section: "Corrections", source: expect.stringContaining("Correct: Ich habe gestern gelernt."),
  })));
  fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
  fireEvent.click(screen.getByRole("tab", { name: "My Notes" }));
  expect(screen.getByRole("heading", { name: `My Notes · ${level} · Day ${day}` })).toBeVisible();
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.queryByText("Marked writing history")).not.toBeInTheDocument();
  expect(loadWritingAttempts).not.toHaveBeenCalled();
});

test("historical feedback stays in Write and bookmarks to the original day", async () => {
  loadWritingAttempts.mockResolvedValue([{
    id: "attempt", userId: "test-learner", level: "B2", day: 24, taskTitle: "Writing practice",
    score: 21, maxScore: 25, corrections: [correction],
  }]);
  render(<MemoryRouter><NotesOwner.Provider value="test-learner"><Lesson level="B2" day={9} /></NotesOwner.Provider></MemoryRouter>);
  const history = screen.getByText("Marked writing history").parentElement;
  expect(loadWritingAttempts).not.toHaveBeenCalled();
  history.open = true;
  fireEvent(history, new Event("toggle"));
  expect(await screen.findByRole("heading", { name: "Day 24 · Writing practice" })).toBeVisible();
  const feedback = within(history).getByText("View feedback").parentElement;
  feedback.open = true;
  fireEvent.click(within(feedback).getByRole("button", { name: "Save correction to My Notes" }));
  const dialog = await screen.findByRole("dialog", { name: "My Notes" });
  expect(within(dialog).getByRole("heading", { name: "B2 · Day 24" })).toBeVisible();
  expect(saveNote).not.toHaveBeenCalled();
  fireEvent.click(within(dialog).getByRole("button", { name: "Save note" }));
  await waitFor(() => expect(saveNote).toHaveBeenCalledWith("test-learner", null, expect.objectContaining({
    level: "B2", day: 24, title: "Writing practice", section: "Corrections",
  })));
});
