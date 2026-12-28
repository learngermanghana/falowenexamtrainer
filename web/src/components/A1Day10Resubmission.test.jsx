import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const ASSIGNMENT_LABEL = "A1 • Day 10: Objects and Colors • Chapter 6";

jest.mock("../context/AuthContext", () => {
  const value = {
    user: { uid: "u1", email: "student@example.com" },
    studentProfile: {
      className: "A1 Demo",
      level: "A1",
      studentCode: "ST-1",
      assignmentTitle: "Day 0 · Orientation",
      assignmentTitles: ["Day 0 · Orientation", "Day 10 · Objects and Colors"],
      assignments: ["Day 0 · Orientation", "Day 10 · Objects and Colors"],
      name: "Ada Student",
    },
  };
  return { useAuth: () => value };
});

jest.mock("../services/courseSubmissionAccess", () => ({
  ensureCourseSubmissionAccess: jest.fn().mockResolvedValue({}),
  isAiSubmissionConsentRequired: jest.fn(() => false),
  requireAiSubmissionPermission: jest.fn().mockResolvedValue({}),
}));

jest.mock("../context/ToastContext", () => ({
  useToast: () => ({ showToast: jest.fn() }),
}));

jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key) => key,
    i18n: { resolvedLanguage: "en", language: "en" },
  }),
}));

jest.mock("../data/courseSchedule", () => ({
  courseSchedules: {
    A1: [
      { day: 0, topic: "Orientation", assignment: false, chapter: "0" },
      { day: 10, topic: "Objects and Colors", assignment: true, chapter: "6", assignmentId: "A1-6" },
    ],
  },
}));

jest.mock("../data/germanAssignmentCatalog", () => ({
  getCurriculumEntriesForLevel: jest.fn(() => [
    { assignmentDay: 10, topic: "Objects and Colors", assignment: true, chapter: "6", assignment_id: "A1-6" },
  ]),
}));

jest.mock("../utils/assignmentIdentity", () => ({
  resolveAssignmentCanonicalKey: jest.fn(({ assignmentId, assignmentTitle }) => assignmentId || assignmentTitle || ""),
}));

jest.mock("../utils/assignmentProgress", () => ({
  mergeAssignmentProgress: jest.fn(() => []),
}));

jest.mock("../services/answerKeyRegistryService", () => ({
  fetchAnswerKeyRegistry: jest.fn(() => Promise.resolve(new Map())),
  resolveAnswerKeySource: jest.fn(() => null),
}));

jest.mock("../services/interactionFeedback", () => ({
  triggerInteractionFeedback: jest.fn(),
}));

jest.mock("./ExamReadinessBadge", () => () => <div>badge</div>);

jest.mock("../firebase", () => ({
  db: {},
  functions: {},
  httpsCallable: jest.fn(() => jest.fn(() => Promise.resolve({ data: { attempt: 2 } }))),
  serverTimestamp: jest.fn(() => ({ seconds: 1 })),
  collection: jest.fn((_db, name) => ({ name })),
  query: jest.fn((ref, ...constraints) => ({ ...ref, constraints })),
  where: jest.fn((field, _op, value) => ({ field, value })),
  orderBy: jest.fn(() => ({})),
  limit: jest.fn(() => ({})),
  doc: jest.fn(() => ({})),
  getDoc: jest.fn(() => Promise.resolve({ exists: () => false })),
  getDocs: jest.fn(() => Promise.resolve({ docs: [], empty: true })),
  addDoc: jest.fn(() => Promise.resolve({ id: "id1" })),
  writeBatch: jest.fn(() => ({
    set: jest.fn(),
    commit: jest.fn(() => Promise.resolve()),
  })),
  setDoc: jest.fn(() => Promise.resolve()),
}));

import { getDocs, setDoc, httpsCallable } from "../firebase";
import AssignmentSubmissionPage from "./AssignmentSubmissionPage";

const renderPage = (initialEntries = ["/"]) =>
  render(
    <MemoryRouter initialEntries={initialEntries}>
      <AssignmentSubmissionPage />
    </MemoryRouter>
  );


// A prefix before TEIL 1 forces the historical one-box parser path even after production preparation.
const original = "A1-6-WORKBOOK-V2\nTEIL 1\n1. Falsch\n2. Falsch\n3. Richtig\n4. Richtig\n5. Richtig\n\nTEIL 2\n1. A\n2. A\n3. A\n4. B\n5. C";
const corrected = original.replace("1. Falsch\n2. Falsch", "1. Richtig\n2. Richtig");
let rows;
const entry = (id, data) => ({ id, data: () => data });
const failed = () => entry("first", {
  studentId: "u1", level: "A1", assignmentTitle: ASSIGNMENT_LABEL,
  assignmentKey: "A1-6", canonicalAssignmentKey: "A1-6", assignmentId: "A1-6",
  chapterKey: "chapter-6", status: "submitted", attempt: 1,
  submissionText: original, score: 50, createdAt: new Date("2026-01-01"),
});
const lock = () => entry("lock", {
  studentId: "u1", level: "A1", assignmentTitle: ASSIGNMENT_LABEL, chapterKey: "chapter-6",
});
const open = () => renderPage(["/campus/submit?level=A1&assignmentKey=A1-6"]);
beforeEach(() => {
  jest.clearAllMocks();
  rows = { submissions: [], submissionLocks: [], submissionDrafts: [] };
  getDocs.mockImplementation(async (ref) => {
    const selected = ref.constraints?.find(item => item.field === "canonicalAssignmentKey");
    const docs = selected && rows.selectedAttempts
      ? rows.selectedAttempts.filter(item => item.data().canonicalAssignmentKey === selected.value)
      : rows[ref.name] || [];
    return { docs, empty: !docs.length };
  });
});

test("A1 Day 10 draft is not a submission; a corrected 50% attempt can be sent", async () => {
  rows.submissionLocks = [lock()];
  rows.submissions = [failed()];
  open();
  const editor = await screen.findByRole("textbox", { name: /Corrected (work|answers)/ });
  fireEvent.change(editor, { target: { value: corrected } });
  const submit = screen.getByRole("button", { name: /Submit resubmission/i });

  fireEvent.click(submit);
  expect(await screen.findByText(/Please explain what you improved/)).toBeInTheDocument();
  expect(httpsCallable).not.toHaveBeenCalledWith(expect.anything(), "submitAssignmentResubmission");

  fireEvent.change(screen.getByRole("textbox", { name: /What did you improve/ }), {
    target: { value: "I checked the statements and corrected both parts after reviewing the feedback." },
  });
  fireEvent.change(editor, { target: { value: original } });
  fireEvent.click(submit);
  expect(await screen.findByText(/change at least 1 answer from your previous attempt/)).toBeInTheDocument();
  expect(httpsCallable).not.toHaveBeenCalledWith(expect.anything(), "submitAssignmentResubmission");
  fireEvent.change(editor, { target: { value: corrected } });

  const draftButtons = screen.getAllByRole("button", { name: /^Save draft$/i });
  const draftButton = draftButtons.find(button => button.parentElement.contains(submit));
  expect(draftButton).toBeDefined();
  fireEvent.click(draftButton);
  await screen.findByText(/Resubmission draft saved/);
  expect(setDoc).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({
    status: "resubmission_draft", resubmissionText: corrected,
  }), { merge: true });
  expect(httpsCallable).not.toHaveBeenCalledWith(expect.anything(), "submitAssignmentResubmission");

  fireEvent.click(submit);
  await waitFor(() => expect(httpsCallable).toHaveBeenCalledWith(expect.anything(), "submitAssignmentResubmission"));
  const callIndex = httpsCallable.mock.calls.findIndex(([, name]) => name === "submitAssignmentResubmission");
  expect(httpsCallable.mock.results[callIndex].value).toHaveBeenCalledWith(expect.objectContaining({
    assignmentKey: "A1-6", previousScore: 50, submissionText: corrected, attempt: 2,
  }));
  expect(await screen.findByText(/Resubmission sent successfully/)).toBeInTheDocument();
});
