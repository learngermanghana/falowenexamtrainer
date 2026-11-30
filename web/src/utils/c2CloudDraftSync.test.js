import { act, renderHook } from "@testing-library/react";
import { onSnapshot, runTransaction } from "../firebase";
import { useC2CloudDraftField } from "./c2CloudDraftSync";
import { useState } from "react";

jest.mock("../context/AuthContext", () => ({ useAuth: () => ({ user: { uid: "learner" } }) }));
jest.mock("../firebase", () => ({
  db: {}, doc: jest.fn(), onSnapshot: jest.fn(), runTransaction: jest.fn(), serverTimestamp: jest.fn(), setDoc: jest.fn(),
}));

test("C2 autosave preserves the unsaved device text when ChatGPT wins the write race", async () => {
  jest.useFakeTimers();
  localStorage.clear();
  const initial = { opinionDraft: "Original", opinionDraftEditVersion: "first" };
  const external = { opinionDraft: "Edit from ChatGPT", opinionDraftEditVersion: "second", opinionDraftWriterId: "chatgpt" };
  const snapshot = (data) => ({ exists: () => true, data: () => data, metadata: {} });
  let listener;
  onSnapshot.mockImplementation((_ref, _options, next) => {
    listener = next;
    return jest.fn();
  });
  const tx = { get: async () => snapshot(external), set: jest.fn() };
  runTransaction.mockImplementation((_db, next) => next(tx));
  const { result, unmount } = renderHook(() => {
    const [draft, setDraft] = useState("");
    return { draft, ...useC2CloudDraftField({ day: 4, field: "opinionDraft", value: draft, setValue: setDraft, defaultValue: "" }) };
  });
  try {
    act(() => listener(snapshot(initial)));
    expect(result.current.draft).toBe("Original");
    act(() => result.current.editDraft("Edit from Campus"));
    await act(async () => jest.advanceTimersByTimeAsync(350));
    expect(tx.set).not.toHaveBeenCalled();
    expect(result.current.conflict).toBe(true);
    expect(result.current.draft).toBe("Edit from Campus");
    act(() => listener(snapshot(external)));
    expect(result.current.draft).toBe("Edit from Campus");
    jest.spyOn(window, "confirm").mockReturnValue(true);
    act(() => result.current.reloadCloudDraft());
    expect(result.current.draft).toBe("Edit from ChatGPT");
    expect(result.current.conflict).toBe(false);
  } finally {
    unmount();
    jest.restoreAllMocks();
    jest.useRealTimers();
  }
});
