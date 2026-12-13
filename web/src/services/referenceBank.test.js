import { doc, runTransaction } from "../firebase";
import { ensureCourseSubmissionAccess } from "./courseSubmissionAccess";
import { reviewReferenceEntry, saveReferenceEntry } from "./referenceBank";

jest.mock("../firebase", () => ({
  db: {},
  doc: jest.fn(() => ({})),
  runTransaction: jest.fn(),
  serverTimestamp: jest.fn(() => "server-time"),
}));
jest.mock("./courseSubmissionAccess", () => ({ ensureCourseSubmissionAccess: jest.fn() }));

const user = { uid: "owner" };
const point = { claim: "Quellen prüfen", reason: "Quellenvergleich", example: "Faktencheck" };
const entry = {
  assignmentKey: "C1-1.3", day: 3, language: "german", level: "C1", version: 1,
  topic: "Fake News und Algorithmen",
  materials: {
    original: [point],
    suggested: [{ ...point, claim: "Meinungsfreiheit" }, { ...point, claim: "Medienkompetenz" }],
    vocabulary: [{ term: "glaubwürdig", meaning: "credible" }],
    phrases: ["Es ist zu berücksichtigen, dass …"],
    mistakes: [],
  },
};
function transactionWith(existing) {
  const tx = { get: jest.fn(async () => ({ data: () => existing })), set: jest.fn(), update: jest.fn() };
  runTransaction.mockImplementation((_db, work) => work(tx));
  return tx;
}

test("new and updated materials target the same canonical document and reset only changed reviews", async () => {
  const first = transactionWith(undefined);
  expect(await saveReferenceEntry(user, entry)).toBe("saved");
  expect(doc).toHaveBeenLastCalledWith({}, "learnerReferenceBank", "owner__german__C1__C1-1.3");
  expect(first.set.mock.calls[0][1]).toMatchObject({ uid: user.uid, revision: { step: 0 } });

  const stored = { ...entry, revision: { step: 3, dueAt: Date.now() }, uid: user.uid };
  // Firestore map fields can arrive in a different order.
  stored.materials = { ...entry.materials, original: [{ example: point.example, reason: point.reason, claim: point.claim }] };
  const unchanged = transactionWith(stored);
  expect(await saveReferenceEntry(user, entry)).toBe("already saved");
  expect(unchanged.set).not.toHaveBeenCalled();

  const updated = transactionWith(stored);
  expect(await saveReferenceEntry(user, { ...entry, materials: { ...entry.materials, phrases: ["Im Folgenden wird erörtert, …"] } })).toBe("updated");
  expect(doc).toHaveBeenLastCalledWith({}, "learnerReferenceBank", "owner__german__C1__C1-1.3");
  expect(updated.set.mock.calls[0][1]).toMatchObject({ revision: { step: 0 } });
  expect(ensureCourseSubmissionAccess).toHaveBeenLastCalledWith(user);
});

test("a review changes only its schedule and rejects a stale review from another device", async () => {
  const current = { ...entry, revision: { step: 0, dueAt: Date.now() - 1000 } };
  const tx = transactionWith(current);
  const revision = await reviewReferenceEntry(user, current, true);
  expect(revision.step).toBe(1);
  expect(tx.update).toHaveBeenCalledWith({}, { revision });

  const stale = transactionWith({ ...current, revision });
  await expect(reviewReferenceEntry(user, current, true)).rejects.toThrow("changed on another device");
  expect(stale.update).not.toHaveBeenCalled();
});


test("latest marked attempt replaces older summary even with a lower score and preserves personal notes", async () => {
  const previous = { ...entry, sourceMarkedAt: 1000, sourceAttemptId: "old", personalNotes: "Remember this", revision: { step: 3, dueAt: 5000 } };
  const tx = transactionWith(previous);
  const newer = { ...entry, sourceMarkedAt: 2000, sourceAttemptId: "new", materials: { ...entry.materials, phrases: ["Neue Redemittel"] } };
  expect(await saveReferenceEntry(user, newer)).toBe("updated");
  expect(tx.set.mock.calls[0][1]).toMatchObject({ sourceMarkedAt: 2000, sourceAttemptId: "new", personalNotes: "Remember this", revision: { step: 0 } });
  const stale = transactionWith({ ...newer, revision: { step: 0, dueAt: 5000 } });
  expect(await saveReferenceEntry(user, { ...entry, sourceMarkedAt: 1000, sourceAttemptId: "old" })).toBe("already up to date");
  expect(stale.set).not.toHaveBeenCalled();
});

test("new source with identical revision content preserves the existing review schedule", async () => {
  const revision = { step: 2, dueAt: 5000 };
  const tx = transactionWith({ ...entry, sourceMarkedAt: 1000, sourceAttemptId: "a", revision });
  expect(await saveReferenceEntry(user, { ...entry, sourceMarkedAt: 2000, sourceAttemptId: "b" })).toBe("updated");
  expect(tx.set.mock.calls[0][1]).toMatchObject({ sourceMarkedAt: 2000, revision });
});

test("explicit saved-attempt sync can repair an unsourced legacy summary without losing notes", async () => {
  const legacy = { ...entry, updatedAt: { toMillis: () => 4000 }, personalNotes: "Keep me", revision: { step: 2, dueAt: 5000 } };
  const next = {
    ...entry, sourceMarkedAt: 3000, sourceAttemptId: "latest", recovered: true,
    materials: { ...entry.materials, original: [{ ...point, claim: "Neues Argument" }], vocabulary: [], phrases: [] },
  };
  const guarded = transactionWith(legacy);
  expect(await saveReferenceEntry(user, next)).toBe("already saved");
  expect(guarded.set).not.toHaveBeenCalled();

  const direct = transactionWith(legacy);
  expect(await saveReferenceEntry(user, next, { replaceUnsourcedLegacy: true })).toBe("updated");
  expect(direct.set.mock.calls[0][1]).toMatchObject({
    personalNotes: "Keep me", sourceMarkedAt: 3000, sourceAttemptId: "latest", revision: { step: 0 },
  });

  const newer = transactionWith({ ...legacy, sourceMarkedAt: 5000, sourceAttemptId: "newer" });
  expect(await saveReferenceEntry(user, next, { replaceUnsourcedLegacy: true })).toBe("already up to date");
  expect(newer.set).not.toHaveBeenCalled();
});
