import { fetchResults } from "../services/resultsService";
import { act, renderHook, waitFor } from "@testing-library/react";
import { buildProgressByAssignmentId, mergeLessonProgress, useLessonProgress } from "./useLessonProgress";
import { isTimedAssignmentReviewUnlocked } from "../utils/timedAssignmentAccess";

const mockSubscriptions = [];
jest.mock("../firebase", () => ({
  db: {},
  collection: (_db, name) => name,
  query: (name, ...constraints) => ({ name, constraints }),
  where: (field, operator, value) => ({ field, operator, value }),
  getDocs: async () => ({ docs: [] }),
  onSnapshot: (query, next) => {
    const stop = jest.fn();
    mockSubscriptions.push({ query, next, stop });
    return stop;
  },
}));
jest.mock("../services/resultsService", () => ({
  fetchResults: jest.fn(async () => ({ results: [] })),
}));

beforeEach(() => { mockSubscriptions.length = 0; });

test.each(["A1-14.1", "A2-3.6", "B1-5.17"])(
  "%s saved passing score overrides a pending projection and unlocks review",
  (assignmentId) => {
    const scored = buildProgressByAssignmentId({ results: [{ assignmentId, score: 95 }] });
    const pending = { [assignmentId]: { status: "submitted", passed: false, hasResult: true, markedAt: "2026-10-06" } };
    const progress = mergeLessonProgress(scored, pending)[assignmentId];
    expect(progress.status).toBe("passed");
    expect(progress.bestScore).toBe(95);
    expect(isTimedAssignmentReviewUnlocked({ attemptState: "submitted", progress })).toBe(true);
  }
);

test("failed scores unlock marked review and newer marked corrections take precedence", () => {
  const older = buildProgressByAssignmentId({ results: [{ assignmentId: "A1-14.1", score: 95, date: "2026-10-01" }] });
  const newer = buildProgressByAssignmentId({ results: [{ assignmentId: "A1-14.1", score: 40, date: "2026-10-02" }] });
  const progress = mergeLessonProgress(older, newer)["A1-14.1"];
  expect(progress.status).toBe("failed");
  expect(progress.hasResult).toBe(true);
  expect(isTimedAssignmentReviewUnlocked({ attemptState: "submitted", progress })).toBe(true);
});

test.each(["A1", "A2", "B1"])("%s mirror scores arriving after submission update live progress", async (level) => {
  const assignmentId = `${level}-14.1`;
  const profile = { studentCode: "student-1", email: "student@example.com" };
  const user = { uid: "uid-1" };
  const { result, unmount } = renderHook(() => useLessonProgress({ studentProfile: profile, user, level }));
  await waitFor(() => expect(result.current.loading).toBe(false));
  const projection = mockSubscriptions.find((entry) => entry.query.name === "lessonProgress");
  const scores = mockSubscriptions.find((entry) => entry.query.name === "scores" && entry.query.constraints[0].field === "studentCode");
  act(() => projection.next({ docs: [{ id: "progress-1", data: () => ({ assignmentId, level, status: "submitted" }) }] }));
  expect(result.current.progressByAssignmentId[assignmentId].status).toBe("submitted");
  act(() => scores.next({ docs: [{ id: "score-1", data: () => ({ assignmentId, level, studentCode: "student-1", score: 95 }) }] }));
  expect(result.current.progressByAssignmentId[assignmentId].status).toBe("passed");
  expect(result.current.progressByAssignmentId[assignmentId].bestScore).toBe(95);
  // A delayed pending projection cannot relock an already marked assignment.
  act(() => projection.next({ docs: [{ id: "progress-1", data: () => ({ assignmentId, level, status: "submitted" }) }] }));
  expect(result.current.progressByAssignmentId[assignmentId].passed).toBe(true);
  unmount();
  mockSubscriptions.forEach(({ stop }) => expect(stop).toHaveBeenCalledTimes(1));
});

test("A1 Day 19 speaking score belongs to the signed-in UID even when its historical code is a UID fallback", () => {
  const progress = buildProgressByAssignmentId({
    level: "A1", studentCode: "FAL-1234", userId: "firebase-josh", email: "josh@example.com",
    results: [{ assignmentId: "A1-5.9", level: "A1", source:"course_speaking_mock",
      uid:"firebase-josh", studentCode:"firebase-josh", score:82, passed:true }],
  });
  expect(progress["A1-5.9"]).toMatchObject({status:"passed", passed:true, bestScore:82});
});

test("foreign owned mock scores cannot unlock any student's Course Book", () => {
  const progress = buildProgressByAssignmentId({
    level:"A1", studentCode:"student-code", userId:"student-uid", email:"student@example.com",
    results:[
      {assignmentId:"A1-5.9",level:"A1",uid:"another-uid",studentCode:"student-code",score:99},
      {assignmentId:"A1-12.2",level:"A1",uid:"another-uid",score:98},
    ],
  });
  expect(progress["A1-5.9"]).toBeUndefined();
  expect(progress["A1-12.2"]).toBeUndefined();
});

test("matching verified email allows recovery when a legacy result has no UID", () => {
  const progress=buildProgressByAssignmentId({
    level:"A1", studentCode:"FAL-1234", userId:"signed-in-uid", email:"student@example.com",
    results:[{assignmentId:"A1-5.9",level:"A1",studentCode:"legacy-code",
      email:"student@example.com",score:75}],
  });
  expect(progress["A1-5.9"].status).toBe("passed");
});

test("completed timed lock is not a fabricated Day 19 speaking score", () => {
  const progress=buildProgressByAssignmentId({
    level:"A1",studentCode:"FAL-1234",userId:"uid",
    submissions:[{assignmentId:"A1-12.2",level:"A1",studentId:"uid",status:"submitted"}],
  });
  expect(progress["A1-12.2"].status).toBe("submitted");
  expect(progress["A1-5.9"]).toBeUndefined();
});

test("A1 final mock counts only the verified four-part first attempt", () => {
  const legitimate = {
    assignmentId: "A1-FINAL-MOCK", level: "A1", source: "a1_final_mock",
    mockId: "a1-mock-01", firstAttempt: true, attempt: 1, score: 69,
    scoredModules: ["lesen", "hoeren", "schreiben", "sprechen"],
  };
  const first = buildProgressByAssignmentId({ level: "A1", results: [legitimate] });
  expect(first["A1-FINAL-MOCK"]).toMatchObject({
    status: "passed", verifiedFinalMockResult: true, hasResult: true,
  });
  const unverified = buildProgressByAssignmentId({ level: "A1", results: [
    { ...legitimate, score: 100, source: "manual_sheet" },
    { ...legitimate, score: 100, scoredModules: ["lesen", "hoeren"] },
    { ...legitimate, score: 100, firstAttempt: false, attempt: 2 },
  ] });
  expect(unverified["A1-FINAL-MOCK"]).toMatchObject({
    status: "not_started", verifiedFinalMockResult: false,
  });
  const practice = buildProgressByAssignmentId({ level: "A1", results: [
    { ...legitimate, assignmentId: "A1-FINAL-MOCK-PRACTICE-2", score: 100 },
  ] });
  expect(practice["A1-FINAL-MOCK"]).toBeUndefined();
});


test("an empty live snapshot cannot publish zero while the initial score fallback is pending", async () => {
  let settle;
  fetchResults.mockImplementationOnce(() => new Promise(resolve => { settle = resolve; }));
  const user = { uid: "new-test-student" };
  const studentProfile = { studentCode: "new-test-code" };
  const { result } = renderHook(() => useLessonProgress({ studentProfile, user, level: "A2" }));

  expect(result.current.loading).toBe(true);
  const projection = mockSubscriptions.find(entry => entry.query.name === "lessonProgress");
  act(() => projection.next({ docs: [] }));
  expect(result.current.loading).toBe(true);
  await act(async () => settle({ results: [{ studentCode: "new-test-code", assignmentId: "A2-7.18", score: 87 }] }));
  expect(result.current.loading).toBe(false);
  expect(result.current.progressByAssignmentId["A2-7.18"].passed).toBe(true);
});
