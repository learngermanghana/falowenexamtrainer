import {
  mergeAssignmentProgress,
  resolveAssignmentIdWithFallback,
  resolveAssignmentStatus,
  toCourseTabStatus,
} from "./assignmentProgress";

describe("resolveAssignmentStatus", () => {
  test("draft only => in_progress", () => {
    const status = resolveAssignmentStatus({
      assignmentId: "A1-1.2",
      draftRecord: { updatedAt: "2026-03-14T10:00:00.000Z" },
    });

    expect(status.status).toBe("in_progress");
    expect(status.inProgress).toBe(true);
  });

  test("submission only => submitted", () => {
    const status = resolveAssignmentStatus({
      assignmentId: "A1-1.2",
      submissionRecord: { updatedAt: "2026-03-14T10:00:00.000Z" },
    });

    expect(status.status).toBe("submitted");
    expect(status.submitted).toBe(true);
  });

  test("one failed result => failed", () => {
    const status = resolveAssignmentStatus({
      assignmentId: "A1-1.2",
      resultRecords: [{ score: 45, updatedAt: "2026-03-14T10:00:00.000Z" }],
    });

    expect(status.status).toBe("failed");
    expect(status.failed).toBe(true);
    expect(status.bestScore).toBe(45);
  });

  test("one passed result => passed", () => {
    const status = resolveAssignmentStatus({
      assignmentId: "A1-1.2",
      resultRecords: [{ score: 81, updatedAt: "2026-03-14T10:00:00.000Z" }],
    });

    expect(status.status).toBe("passed");
    expect(status.passed).toBe(true);
    expect(status.bestScore).toBe(81);
  });

  test("duplicate attempts highest score wins", () => {
    const status = resolveAssignmentStatus({
      assignmentId: "A1-1.2",
      resultRecords: [
        { score: 52, updatedAt: "2026-03-10T10:00:00.000Z" },
        { score: 74, updatedAt: "2026-03-14T10:00:00.000Z" },
      ],
    });

    expect(status.status).toBe("passed");
    expect(status.bestScore).toBe(74);
    expect(status.latestScore).toBe(74);
  });
  test("numeric score overrides a stale passed flag", () => {
    const status = resolveAssignmentStatus({
      assignmentId: "A1-10",
      resultRecords: [
        {
          assignmentId: "A1-10",
          score: 53.333333333333336,
          status: "passed",
          passed: true,
          updatedAt: "2026-09-11T14:47:16.000Z",
        },
      ],
    });

    expect(status.status).toBe("failed");
    expect(status.passed).toBe(false);
    expect(status.failed).toBe(true);
    expect(status.latestScore).toBe(53.333333333333336);
  });

  test("latest canonical numeric score controls status instead of an older higher score", () => {
    const status = resolveAssignmentStatus({
      assignmentId: "A1-10",
      resultRecords: [
        {
          assignmentId: "A1-10",
          score: 88,
          status: "passed",
          passed: true,
          updatedAt: "2026-09-01T10:00:00.000Z",
        },
        {
          assignmentId: "A1-10",
          score: 53.333333333333336,
          status: "passed",
          passed: true,
          updatedAt: "2026-09-11T14:47:16.000Z",
        },
      ],
    });

    expect(status.status).toBe("failed");
    expect(status.passed).toBe(false);
    expect(status.failed).toBe(true);
    expect(status.bestScore).toBe(88);
    expect(status.latestScore).toBe(53.333333333333336);
  });

  test("manual correction to 40 overrides an earlier mistaken pass", () => {
    const status = resolveAssignmentStatus({
      assignmentId: "A1-1.2",
      resultRecords: [
        {
          score: 100,
          status: "passed",
          passed: true,
          updatedAt: "2026-08-19T08:23:00.000Z",
        },
        {
          score: 40,
          status: "passed",
          passed: true,
          failed: false,
          manuallyEdited: true,
          updatedAt: "2026-08-19T08:52:21.000Z",
        },
      ],
    });

    expect(status.status).toBe("failed");
    expect(status.passed).toBe(false);
    expect(status.failed).toBe(true);
    expect(status.bestScore).toBe(40);
    expect(status.latestScore).toBe(40);
  });

  test("prefers explicit canonical assignment rows when picking latestScore", () => {
    const status = resolveAssignmentStatus({
      assignmentId: "A2-3.6",
      resultRecords: [
        {
          assignmentId: "A2-3.6",
          score: 71,
          date: "2026-03-16T13:12:39.000Z",
        },
        {
          assignment: "Day 6: Möbel und Räume kennenlernen 3.6",
          score: 60,
          date: "2026-03-17T08:00:00.000Z",
        },
      ],
    });

    expect(status.bestScore).toBe(71);
    expect(status.latestScore).toBe(71);
  });


  test("result precedence over draft", () => {
    const status = resolveAssignmentStatus({
      assignmentId: "A1-1.2",
      draftRecord: { updatedAt: "2026-03-14T09:00:00.000Z" },
      resultRecords: [{ score: 58, updatedAt: "2026-03-14T10:00:00.000Z" }],
    });

    expect(status.status).toBe("failed");
    expect(status.inProgress).toBe(false);
  });

  test("passed result precedence over existing submission state", () => {
    const status = resolveAssignmentStatus({
      assignmentId: "A1-0.1",
      submissionRecord: { updatedAt: "2026-03-14T09:30:00.000Z" },
      resultRecords: [{ score: 82, updatedAt: "2026-03-14T10:30:00.000Z" }],
    });

    expect(status.status).toBe("passed");
    expect(status.passed).toBe(true);
    expect(status.submitted).toBe(true);
  });
});

describe("mergeAssignmentProgress", () => {
  test("merges by canonical assignment_id", () => {
    const merged = mergeAssignmentProgress({
      curriculumEntries: [
        {
          level: "A1",
          assignmentId: "1.2",
          chapter: "1.2",
          title: "Introducing Yourself",
          assignmentDay: 3,
          assignment: true,
        },
      ],
      firestoreDrafts: [{ level: "A1", assignmentId: "A1-1.2", updatedAt: "2026-03-14T09:00:00.000Z" }],
      firestoreSubmissions: [{ level: "A1", assignmentId: "1.2", updatedAt: "2026-03-14T09:30:00.000Z" }],
      sheetResults: [
        { level: "A1", assignmentId: "A1-1.2", score: 83, studentCode: "st-1", date: "2026-03-14T10:30:00.000Z" },
      ],
      studentCode: "st-1",
    });

    expect(merged).toHaveLength(1);
    expect(merged[0].assignmentId).toBe("A1-1.2");
    expect(merged[0].status).toBe("passed");
    expect(merged[0].bestScore).toBe(83);
  });

  test("A1-10 with 53.33 stays failed even when the stored row still says passed", () => {
    const merged = mergeAssignmentProgress({
      curriculumEntries: [
        {
          level: "A1",
          assignmentId: "10",
          chapter: "10",
          title: "Food and Daily Life",
          assignmentDay: 16,
          assignment: true,
        },
      ],
      firestoreDrafts: [],
      firestoreSubmissions: [
        {
          level: "A1",
          assignmentId: "A1-10",
          status: "passed",
          updatedAt: "2026-09-11T14:47:16.000Z",
        },
      ],
      sheetResults: [
        {
          level: "A1",
          assignmentId: "A1-10",
          score: 53.333333333333336,
          status: "passed",
          passed: true,
          studentCode: "st-1",
          date: "2026-09-11T14:47:16.000Z",
        },
      ],
      studentCode: "st-1",
    });

    const row = merged.find((entry) => entry.assignmentId === "A1-10");
    expect(row?.status).toBe("failed");
    expect(row?.passed).toBe(false);
    expect(row?.failed).toBe(true);
    expect(row?.latestScore).toBe(53.333333333333336);
  });

  test("missing assignment_id fallback is isolated", () => {
    const fallback = resolveAssignmentIdWithFallback({
      assignmentId: "",
      level: "A1",
      assignmentTitle: "",
      fallbackKey: "result-12",
    });

    expect(fallback).toBe("RESULT-12");
  });

  test("day 4 chapter 2 canonical id A1-2 keeps passed score", () => {
    const merged = mergeAssignmentProgress({
      curriculumEntries: [
        {
          level: "A1",
          assignmentId: "2",
          chapter: "2",
          title: "Numbers",
          assignmentDay: 4,
          assignment: true,
        },
      ],
      firestoreDrafts: [],
      firestoreSubmissions: [{ level: "A1", assignmentId: "A1-2", updatedAt: "2026-03-14T09:30:00.000Z" }],
      sheetResults: [{ level: "A1", assignmentId: "A1-2", score: 83, studentCode: "st-1", date: "2026-03-14T10:30:00.000Z" }],
      studentCode: "st-1",
    });

    expect(merged).toHaveLength(1);
    expect(merged[0].assignmentId).toBe("A1-2");
    expect(merged[0].status).toBe("passed");
    expect(merged[0].bestScore).toBe(83);
  });


  test("maps legacy day aliases from score rows to canonical tutor-marked assignment IDs", () => {
    const merged = mergeAssignmentProgress({
      curriculumEntries: [
        { level: "A1", assignmentId: "2", chapter: "2", title: "Numbers", assignmentDay: 4, assignment: true },
        { level: "A1", assignmentId: "3", chapter: "3", title: "Asking Prices", assignmentDay: 7, assignment: true },
        { level: "A1", assignmentId: "4", chapter: "4", title: "Countries and Languages", assignmentDay: 8, assignment: true },
        { level: "A1", assignmentId: "5", chapter: "5", title: "German Cases", assignmentDay: 9, assignment: true },
        { level: "A1", assignmentId: "7", chapter: "7", title: "Understanding Time", assignmentDay: 11, assignment: true },
      ],
      firestoreDrafts: [],
      firestoreSubmissions: [],
      sheetResults: [
        { assignmentId: "A1-DAY-4", score: 83, studentCode: "st-1", level: "A1" },
        { assignmentId: "A1-DAY-7", score: 80, studentCode: "st-1", level: "A1" },
        { assignmentId: "A1-DAY-8", score: 79, studentCode: "st-1", level: "A1" },
        { assignmentId: "A1-DAY-9", score: 78, studentCode: "st-1", level: "A1" },
        { assignmentId: "A1-DAY-11", score: 81, studentCode: "st-1", level: "A1" },
      ],
      studentCode: "st-1",
    });

    ["A1-2", "A1-3", "A1-4", "A1-5", "A1-7"].forEach((id) => {
      expect(merged.find((row) => row.assignmentId === id)?.status).toBe("passed");
    });
  });

  test("includes later tutor-marked A1 assignments beyond day 3 as passed", () => {
    const curriculumEntries = [
      { level: "A1", assignmentId: "2", chapter: "2", title: "Numbers", assignmentDay: 4, assignment: true },
      { level: "A1", assignmentId: "3", chapter: "3", title: "Asking Prices", assignmentDay: 7, assignment: true },
      { level: "A1", assignmentId: "4", chapter: "4", title: "Countries and Languages", assignmentDay: 8, assignment: true },
      { level: "A1", assignmentId: "5", chapter: "5", title: "German Cases", assignmentDay: 9, assignment: true },
      { level: "A1", assignmentId: "7", chapter: "7", title: "Understanding Time", assignmentDay: 11, assignment: true },
    ];

    const merged = mergeAssignmentProgress({
      curriculumEntries,
      firestoreDrafts: [],
      firestoreSubmissions: [],
      sheetResults: [
        { assignmentId: "A1-2", score: 83, studentCode: "st-1" },
        { assignmentId: "A1-3", score: 80, studentCode: "st-1" },
        { assignmentId: "A1-4", score: 79, studentCode: "st-1" },
        { assignmentId: "A1-5", score: 78, studentCode: "st-1" },
        { assignmentId: "A1-7", score: 81, studentCode: "st-1" },
      ],
      studentCode: "st-1",
    });

    const mergedIds = merged.map((row) => row.assignmentId);
    expect(mergedIds).toEqual(expect.arrayContaining(["A1-2", "A1-3", "A1-4", "A1-5", "A1-7"]));
    ["A1-2", "A1-3", "A1-4", "A1-5", "A1-7"].forEach((id) => {
      expect(merged.find((row) => row.assignmentId === id)?.status).toBe("passed");
    });
  });

  test("explicit pass state rows map A1-2/A1-3/A1-4/A1-5/A1-7 to passed even without numeric score", () => {
    const curriculumEntries = [
      { level: "A1", assignmentId: "2", chapter: "2", title: "Numbers", assignmentDay: 4, assignment: true },
      { level: "A1", assignmentId: "3", chapter: "3", title: "Asking Prices", assignmentDay: 7, assignment: true },
      { level: "A1", assignmentId: "4", chapter: "4", title: "Countries and Languages", assignmentDay: 8, assignment: true },
      { level: "A1", assignmentId: "5", chapter: "5", title: "German Cases", assignmentDay: 9, assignment: true },
      { level: "A1", assignmentId: "7", chapter: "7", title: "Understanding Time", assignmentDay: 11, assignment: true },
    ];

    const merged = mergeAssignmentProgress({
      curriculumEntries,
      firestoreDrafts: [],
      firestoreSubmissions: [],
      sheetResults: [
        { assignmentId: "A1-2", studentCode: "st-1", passed: true, status: "passed" },
        { assignmentId: "A1-3", studentCode: "st-1", passed: true, status: "passed" },
        { assignmentId: "A1-4", studentCode: "st-1", passed: true, status: "passed" },
        { assignmentId: "A1-5", studentCode: "st-1", passed: true, status: "passed" },
        { assignmentId: "A1-7", studentCode: "st-1", passed: true, status: "passed" },
      ],
      studentCode: "st-1",
    });

    ["A1-2", "A1-3", "A1-4", "A1-5", "A1-7"].forEach((id) => {
      expect(merged.find((row) => row.assignmentId === id)?.status).toBe("passed");
      expect(merged.find((row) => row.assignmentId === id)?.passed).toBe(true);
    });
  });



  test("maps text-only fetched result rows for A1 later assignments into canonical buckets", () => {
    const curriculumEntries = [
      { level: "A1", assignmentId: "2", chapter: "2", title: "Numbers", assignmentDay: 4, assignment: true },
      { level: "A1", assignmentId: "3", chapter: "3", title: "Asking About Prices", assignmentDay: 7, assignment: true },
      { level: "A1", assignmentId: "4", chapter: "4", title: "Countries and Languages", assignmentDay: 8, assignment: true },
      { level: "A1", assignmentId: "5", chapter: "5", title: "German Cases", assignmentDay: 9, assignment: true },
      { level: "A1", assignmentId: "7", chapter: "7", title: "Understanding Time", assignmentDay: 11, assignment: true },
    ];

    const merged = mergeAssignmentProgress({
      curriculumEntries,
      firestoreDrafts: [],
      firestoreSubmissions: [],
      sheetResults: [
        { assignment: "A1 Numbers 2", studentCode: "st-1", passed: true, status: "passed" },
        { assignment: "A1 Asking About Prices 3", studentCode: "st-1", passed: true, status: "passed" },
        { assignment: "A1 Countries and Languages 4", studentCode: "st-1", passed: true, status: "passed" },
        { assignment: "A1 German Cases 5", studentCode: "st-1", passed: true, status: "passed" },
        { assignment: "A1 Understanding Time 7", studentCode: "st-1", passed: true, status: "passed" },
      ],
      studentCode: "st-1",
    });

    ["A1-2", "A1-3", "A1-4", "A1-5", "A1-7"].forEach((id) => {
      const row = merged.find((entry) => entry.assignmentId === id);
      expect(row?.status).toBe("passed");
      expect(row?.passed).toBe(true);
    });
  });
  test("legacy day alias remap preserves explicit passed state and does not create not_started placeholders", () => {
    const merged = mergeAssignmentProgress({
      curriculumEntries: [
        { level: "A1", assignmentId: "2", chapter: "2", title: "Numbers", assignmentDay: 4, assignment: true },
      ],
      firestoreDrafts: [],
      firestoreSubmissions: [],
      sheetResults: [{ assignmentId: "A1-DAY-4", level: "A1", studentCode: "st-1", passed: true, status: "passed" }],
      studentCode: "st-1",
    });

    expect(merged).toHaveLength(1);
    expect(merged[0].assignmentId).toBe("A1-2");
    expect(merged[0].status).toBe("passed");
    expect(merged[0].passed).toBe(true);
    expect(merged[0].failed).toBe(false);
  });


  test("is level-agnostic for A2/B1 canonical IDs and preserves failed statuses", () => {
    const merged = mergeAssignmentProgress({
      curriculumEntries: [
        { level: "A2", assignmentId: "1", chapter: "1", title: "A2 Intro", assignment: true },
        { level: "B1", assignmentId: "11", chapter: "11", title: "B1 Later Unit", assignment: true },
      ],
      firestoreDrafts: [],
      firestoreSubmissions: [],
      sheetResults: [
        { assignmentId: "A2-1", score: 42, studentCode: "st-2" },
        { assignmentId: "B1-11", score: 79, studentCode: "st-2", level: "" },
      ],
      studentCode: "st-2",
    });

    expect(merged.find((row) => row.assignmentId === "A2-1")?.status).toBe("failed");
    expect(merged.find((row) => row.assignmentId === "B1-11")?.status).toBe("passed");
  });

  test("canonical merge resolves A2 and B1 assignment IDs as passed", () => {
    const a2Merged = mergeAssignmentProgress({
      curriculumEntries: [{ level: "A2", assignmentId: "1", chapter: "1", title: "A2 Intro", assignment: true }],
      firestoreDrafts: [],
      firestoreSubmissions: [],
      sheetResults: [{ level: "A2", assignmentId: "A2-1", score: 76, studentCode: "st-2" }],
      studentCode: "st-2",
    });
    const b1Merged = mergeAssignmentProgress({
      curriculumEntries: [{ level: "B1", assignmentId: "1", chapter: "1", title: "B1 Intro", assignment: true }],
      firestoreDrafts: [],
      firestoreSubmissions: [],
      sheetResults: [{ level: "B1", assignmentId: "B1-1", score: 78, studentCode: "st-3" }],
      studentCode: "st-3",
    });

    expect(a2Merged[0].status).toBe("passed");
    expect(b1Merged[0].status).toBe("passed");
  });
});

describe("toCourseTabStatus", () => {
  test("maps passed and failed without downgrading", () => {
    expect(toCourseTabStatus("passed")).toBe("passed");
    expect(toCourseTabStatus("failed")).toBe("failed");
    expect(toCourseTabStatus("submitted")).toBe("submitted");
    expect(toCourseTabStatus("in_progress")).toBe("inProgress");
    expect(toCourseTabStatus("not_started")).toBe("notStarted");
  });
});

test("voided course work does not mark an assignment submitted or failed", () => {
  const result = mergeAssignmentProgress({curriculumEntries:[{assignmentId:"A1-1.2",level:"A1",day:3}],firestoreDrafts:[],firestoreSubmissions:[{assignmentId:"A1-1.2",level:"A1",status:"voided_reassessment",reassessmentVoided:true,score:28}],sheetResults:[],studentCode:"student"});
  expect(JSON.stringify(result)).not.toMatch(/"status":"(?:submitted|failed)"/);
});

describe("reassessment score projections", () => {
  const old = { id:"old-work", assignmentId:"A1-1.2", level:"A1", status:"voided_reassessment", reassessmentVoided:true, reassessmentGrantedAt:"2026-12-11T09:00:00Z", score:90 };
  const replacement = { id:"new-work", assignmentId:"A1-1.2", level:"A1", status:"submitted", submittedAt:"2026-12-11T10:00:00Z" };
  const merge = (submissions, results) => mergeAssignmentProgress({
    curriculumEntries:[{assignmentId:"A1-1.2",level:"A1",day:3,assignment:true}],
    firestoreDrafts:[],firestoreSubmissions:submissions,sheetResults:results,studentCode:"student",
  }).find(row => row.assignmentId === "A1-1.2");
  test.each([28,90])("old published score %s is hidden, even if a sheet row remains", score => {
    const result = merge([old],[{assignmentId:"A1-1.2",submissionId:"old-work",score}]);
    expect(result.status).toBe("not_started");
    expect(result.bestScore).toBeNull();
    expect(result.latestScore).toBeNull();
  });
  test("replacement remains submitted until it receives its own mark", () => {
    const result = merge([old,replacement],[{assignmentId:"A1-1.2",submissionPath:"submissions/old-work",score:90,date:"2026-12-11T08:30:00Z"}]);
    expect(result.status).toBe("submitted");
    expect(result.bestScore).toBeNull();
  });
  test("new linked or dated result remains valid; old unlinked result cannot inflate best score", () => {
    for (const projection of [{submissionId:"new-work"},{date:"2026-12-11T10:30:00Z"}]) {
      const result = merge([old,replacement],[{assignmentId:"A1-1.2",score:90,date:"2026-12-11T08:30:00Z"},{assignmentId:"A1-1.2",score:48,...projection}]);
      expect(result.status).toBe("failed");
      expect(result.bestScore).toBe(48);
      expect(result.latestScore).toBe(48);
    }
  });
});
