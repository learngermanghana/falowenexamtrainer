const { READ, UPDATE, SCOPE, tools, applyEdit, resolveTarget, writingDraft } = require("../chatgptWritingDraft");

const opening = "Kultur prägt unsere Entscheidungen.";
const rest = "\nVor diesem Hintergrund vertrete ich die Auffassung, dass Austausch wichtig ist.\n\nEin Beispiel ist die Schule.";
const field = "standardC1Day2GuidedWriting";

function fixture() {
  const profile = { uid: "learner", studentCode: "test-001", program: "german", level: "C1", paymentStatus: "paid" };
  const documents = new Map([
    ["students/student", profile],
    ["writingProgress/test-001__course", {
      mode: "course", userId: "learner", [field]: {
        finalEssay: opening + rest, combinedDraftMode: "auto", analysisFeedback: { summary: "Existing feedback" },
        writingHistory: [{ id: "history" }], answers: { q1: "Notes" },
      },
      anotherDay: { finalEssay: "Another draft" },
    }],
  ]);
  const ref = (path) => ({
    path,
    doc: (id) => ref(path + "/" + id),
    collection: (name) => ref(path + "/" + name),
    where: (key, _, value) => ({ ...ref(path), filter: (doc) => doc[key] === value, limit() { return this; } }),
  });
  const snapshot = (value) => ({ exists: value !== undefined, data: () => value });
  const changes = [];
  const db = {
    collection: (name) => ref(name),
    runTransaction: async (callback) => callback({
      get: async ({ path, filter }) => {
        if (filter || path.endsWith("/levelEnrollments")) {
          const docs = [...documents.entries()].filter(([key, value]) =>
            key.slice(0, key.lastIndexOf("/")) === path && (!filter || filter(value))).map(([, value]) => snapshot(value));
          return { docs, empty: docs.length === 0 };
        }
        return snapshot(documents.get(path));
      },
      update: ({ path }, patch) => {
        const result = documents.get(path);
        for (const [key, value] of Object.entries(patch)) {
          const [container, subfield] = key.split(".");
          if (subfield) result[container][subfield] = value;
          else result[container] = value;
        }
        changes.push(path);
      },
      create: ({ path }, value) => {
        if (documents.has(path)) throw new Error("Duplicate receipt");
        documents.set(path, value);
        changes.push(path);
      },
    }),
  };
  const request = {
    admin: { firestore: () => db, auth: () => ({ getUser: async () => ({ uid: "learner", email: "learner@example.test", emailVerified: true }) }) },
    session: { uid: "learner", email: "learner@example.test", emailVerified: true, scope: "falowen:read " + SCOPE },
    student: { id: "student" },
    name: READ,
    args: { program: "german", level: "C1", day: 2, chapter: "1.2" },
    lesson: { chapter: "1.2", writing: { prompt: "C1 Day 2" } },
    canAccess: (value) => value?.accountType !== "exam_only",
    verifyOwner: () => false,
  };
  const read = (patch = {}) => writingDraft({ ...request, ...patch });
  const update = (revision, edits = {}, patch = {}) => read({
    name: UPDATE, args: { ...request.args, operation: "replace_selection", selection: opening,
      text: "Kultur beeinflusst unser Handeln.", revision, requestId: "request-001", confirmed: true, ...edits },
    ...patch,
  });
  return { profile, documents, changes, request, read, update };
}

const priorFlag = process.env.CHATGPT_WRITING_DRAFTS_ENABLED;
beforeEach(() => { process.env.CHATGPT_WRITING_DRAFTS_ENABLED = "true"; });
afterEach(() => {
  if (priorFlag === undefined) delete process.env.CHATGPT_WRITING_DRAFTS_ENABLED;
  else process.env.CHATGPT_WRITING_DRAFTS_ENABLED = priorFlag;
});

test("replaces only the selected C1 Day 2 sentence and saves once", async () => {
  const { documents, changes, read, update } = fixture();
  const initial = await read();
  expect(initial.text).toBe(opening + rest);
  expect(initial.campusUrl).toBe("https://www.falowen.app/campus/course/lesson/C1/2?chapter=1.2&radio=done&view=write");
  const saved = await update(initial.revision);
  expect(saved).toMatchObject({ saved: true, text: "Kultur beeinflusst unser Handeln." + rest });
  expect(documents.get("writingProgress/test-001__course")).toMatchObject({
    [field]: { finalEssay: saved.text, combinedDraftMode: "manual", feedbackStale: true, analysisFeedback: { summary: "Existing feedback" },
      writingHistory: [{ id: "history" }], answers: { q1: "Notes" } },
    anotherDay: { finalEssay: "Another draft" },
  });
  expect((await read()).revision).toBe(saved.revision);
  expect(await update(initial.revision)).toMatchObject({ saved: true, alreadyProcessed: true, revision: saved.revision });
  expect(await update(initial.revision, { text: "Different request" })).toMatchObject({ available: false });
  expect(await update(initial.revision, { requestId: "request-002" })).toMatchObject({ available: false, message: expect.stringMatching(/changed/) });
  expect(changes).toHaveLength(2);
});

test("refuses ambiguous or inexact replacements and keeps append and full replacement explicit", () => {
  expect(applyEdit("aaa", { operation: "replace_selection", selection: "aa", text: "b" })).toBeNull();
  expect(applyEdit("Äpfel", { operation: "replace_selection", selection: "äpfel", text: "Birnen" })).toBeNull();
  expect(applyEdit("Absatz. ", { operation: "append", text: "\n\nNeuer Absatz." })).toBe("Absatz. \n\nNeuer Absatz.");
  expect(applyEdit("Alt", { operation: "replace_full", text: "Neu" })).toBe("Neu");
});

test("keeps prior OAuth grants read-only and requires a confirmed known operation", async () => {
  const { changes, request, read, update } = fixture();
  const session = { ...request.session, scope: "falowen:read falowen:assignments:write" };
  const { revision } = await read({ session });
  expect(await update(revision, {}, { session })).toMatchObject({ available: false, message: expect.stringMatching(/Reconnect/) });
  expect(await update(revision, { confirmed: false })).toMatchObject({ available: false });
  expect(await update(revision, { operation: "submit" })).toMatchObject({ available: false });
  expect(await update(revision, { uid: "someone-else" })).toMatchObject({ available: false });
  expect(changes).toHaveLength(0);
  expect(tools[0].annotations.readOnlyHint).toBe(true);
  expect(tools[1].annotations).toMatchObject({ readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false });
});

test("developer can edit their existing C1 and C2 draft without changing the recorded level", async () => {
  const { profile, documents, request, read, update } = fixture();
  profile.level = "A2";
  expect(await read()).toMatchObject({ available: false });
  const verifyOwner = jest.fn(() => true);
  const c1 = await read({ verifyOwner });
  expect(await update(c1.revision, {}, { verifyOwner })).toMatchObject({ saved: true, developerTesting: true });
  const c2 = { ...request.args, level: "C2", day: 4, chapter: "1.4" };
  const lesson = { chapter: "1.4", skillFocus: "write", writing: { prompt: "C2 test" } };
  documents.set("users/learner/c2Drafts/day-4", { ownerUid: "learner", opinionDraft: opening, writingFeedback: { summary: "Old" } });
  const patch = { verifyOwner, lesson, args: c2 };
  const saved = await read(patch);
  expect(saved).toMatchObject({ available: true, developerTesting: true });
  expect(await read({ ...patch, name: UPDATE, args: { ...c2, operation: "append", text: rest,
    revision: saved.revision, requestId: "request-c2", confirmed: true } })).toMatchObject({ saved: true, text: opening + rest });
  expect(profile.level).toBe("A2");
  expect(documents.get("users/learner/c2Drafts/day-4")).toMatchObject({ writingFeedbackStale: true, writingFeedback: { summary: "Old" } });
  expect(resolveTarget(c2, { ...lesson, skillFocus: "lesen" })).toBeNull();
});

test.each([
  ["courseAccountAccess/learner", { examOnly: true }],
  ["accountDeletionRequests/learner", { status: "pending" }],
  ["submissionLocks/learner__test-001__learner_example.test__c1__chapter-1.2", {}],
  ["timedAssignmentAttempts/timed__learner__c1-1.2", { status: "active" }],
  ["c1MockExamUsers/learner/attempts/mock", { status: "in_progress" }],
  ["submissions/official", { studentId: "learner", assignmentKey: "C1-1.2" }],
])("denies access when %s exists", async (path, value) => {
  const { documents, read, changes } = fixture();
  documents.set(path, value);
  expect(await read()).toMatchObject({ available: false });
  expect(changes).toHaveLength(0);
});

test("denies mismatched profile and draft ownership, unsupported chapter, missing draft and disabled rollout", async () => {
  const { profile, documents, request, read } = fixture();
  expect(await read({ args: { ...request.args, chapter: "1.3" } })).toMatchObject({ available: false });
  profile.uid = "different";
  expect(await read()).toMatchObject({ available: false });
  profile.uid = "learner";
  documents.get("writingProgress/test-001__course").userId = "different";
  expect(await read()).toMatchObject({ available: false });
  documents.delete("writingProgress/test-001__course");
  expect(await read()).toMatchObject({ available: false, message: expect.stringMatching(/device-only/) });
  delete process.env.CHATGPT_WRITING_DRAFTS_ENABLED;
  expect(await read()).toMatchObject({ available: false, message: expect.stringMatching(/currently unavailable/) });
});

 test("unrelated active A2 mock does not block C1 Day 2 draft read or confirmed edit", async () => {
  const { documents, read, update, changes } = fixture();
  const mockPath = "a2MockExamUsers/learner/attempts/mock";
  const mock = { status: "in_progress" };
  documents.set(mockPath, mock);
  const initial = await read();
  expect(initial).toMatchObject({ available: true, text: opening + rest });
  expect(await update(initial.revision)).toMatchObject({ saved: true, text: "Kultur beeinflusst unser Handeln." + rest });
  expect(documents.get(mockPath)).toEqual(mock);
  expect(changes).not.toContain(mockPath);
});
