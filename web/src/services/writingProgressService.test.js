jest.mock("../firebase", () => ({
  db: {},
  collection: jest.fn(),
  doc: jest.fn(),
  getDoc: jest.fn(),
  getDocs: jest.fn(),
  isFirebaseConfigured: true,
  limit: jest.fn(),
  query: jest.fn(),
  serverTimestamp: jest.fn(),
  setDoc: jest.fn(),
  runTransaction: jest.fn(),
  where: jest.fn(),
}));

import { runTransaction } from "../firebase";
import { __TESTING__, courseWritingDraftVersion, saveCourseWritingDraft } from "./writingProgressService";

describe("writingProgressService workspace identity", () => {
  test("preserves the legacy document ID when no workspace is supplied", () => {
    expect(
      __TESTING__.buildDocId({
        userId: "User-1",
        studentCode: "LLEA-001",
        mode: "course",
      }),
    ).toBe("llea-001__course");
  });

  test("isolates informal and formal letter drafts for the same student", () => {
    const informal = __TESTING__.buildDocId({
      userId: "User-1",
      studentCode: "LLEA-001",
      mode: "course",
      workspaceKey: "A1-12.3-teil-1-informal-letter",
    });
    const formal = __TESTING__.buildDocId({
      userId: "User-1",
      studentCode: "LLEA-001",
      mode: "course",
      workspaceKey: "A1-12.3-teil-2-formal-letter",
    });

    expect(informal).toBe(
      "llea-001__course__a1-12.3-teil-1-informal-letter",
    );
    expect(formal).toBe(
      "llea-001__course__a1-12.3-teil-2-formal-letter",
    );
    expect(informal).not.toBe(formal);
  });

  test("sanitizes workspace keys before using them in Firebase document IDs", () => {
    expect(__TESTING__.normalizeWorkspaceKey(" Formal Letter / Teil 2 ")).toBe(
      "formal-letter-teil-2",
    );
  });
});

test("a delayed Campus save refuses to overwrite a newer cloud revision", async () => {
  const field = "standardC1Day2GuidedWriting";
  const old = { finalEssay: "Original", editVersion: "original" };
  const current = { finalEssay: "Changed in ChatGPT", editVersion: "chatgpt-edit", writingHistory: ["history"] };
  const tx = {
    get: async () => ({ exists: () => true, data: () => ({ [field]: current }) }),
    set: jest.fn(),
    update: jest.fn(),
  };
  runTransaction.mockImplementation((_db, callback) => callback(tx));
  const payload = { userId: "student", field, draft: { finalEssay: "Pending browser edit", editVersion: "browser-edit" } };
  expect(await saveCourseWritingDraft({ ...payload, expected: courseWritingDraftVersion(old) })).toEqual({ status: "conflict", latest: current });
  expect(tx.set).not.toHaveBeenCalled();
  expect(tx.update).not.toHaveBeenCalled();
  expect(await saveCourseWritingDraft({ ...payload, expected: courseWritingDraftVersion(current) })).toEqual({ status: "saved" });
  expect(tx.update).toHaveBeenCalledWith(undefined, expect.objectContaining({
    [field]: expect.objectContaining({ finalEssay: "Pending browser edit", writingHistory: ["history"] }),
  }));
});
