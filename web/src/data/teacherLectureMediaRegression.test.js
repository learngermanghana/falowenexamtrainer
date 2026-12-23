import { normalizeA1Lesson, normalizeA2B1Lesson } from "./lessonModel";
import { getLessonVideoResources } from "./lessonVideoDictionary";
import {
  getTeacherLectureVideoResources,
  TEACHER_LECTURE_VIDEO_RESOURCES,
} from "./teacherLectureVideoResources";

describe("teacher lecture media regressions", () => {
  test("A1 Day 4 chapter 2 exposes the replacement German Numbers teacher lecture", () => {
    const lesson = normalizeA1Lesson({
      day: 4,
      chapter: "2",
      lesen_hören: { chapter: "2" },
    });
    expect(lesson.resources.teacherVideo).toEqual(
      expect.objectContaining({ url: "https://youtu.be/T2TAqTAoKGw", chapter: "2" }),
    );
    expect(lesson.resources.videos.map((video) => video.url)).not.toContain(
      "https://youtu.be/lN7xxSbkPZ4",
    );
  expect(lesson.resources.videos.map((video) => video.url)).not.toContain("https://youtu.be/31pCzRKQ7aA");
  });


  test("A1 Day 5 chapter 1.3 exposes only the newly supplied teacher lecture", () => {
    const lesson = normalizeA1Lesson({ day: 5, chapter: "1.3", schreiben_sprechen: { chapter: "1.3", video: "https://youtu.be/emYqxezL9_U" } });
    const lectures = lesson.resources.videos.filter(video => /teacher|tutor lecture/i.test(video.key + " " + video.title));
    expect(lectures.map(video => video.url)).toEqual(["https://youtu.be/GcGfa1R5c-A"]);
    expect(lesson.resources.teacherVideo).toEqual(expect.objectContaining({chapter: "1.3", url: "https://youtu.be/GcGfa1R5c-A"}));
  });

  test("B1 Day 3 chapter 1.3 keeps its AI video beside the new teacher lecture", () => {
    const lesson = normalizeA2B1Lesson({ day: 3, chapter: "1.3", lesen_hören: { chapter: "1.3" } }, "B1");
    const lectures = lesson.resources.videos.filter(video => /teacher|tutor lecture/i.test(video.key + " " + video.title));
    expect(lectures.map(video => video.url)).toEqual(["https://youtu.be/foerKqneZAA"]);
    expect(lesson.resources.aiVideo).toEqual(expect.objectContaining({chapter: "1.3", url: "https://youtu.be/7MAcDUgW_oQ"}));
  });

  test("B1 Day 18 chapter 6.18 exposes the new teacher lecture", () => {
    const lesson = normalizeA2B1Lesson({
      day: 18,
      chapter: "6.18",
      assignmentId: "B1-6.18",
    }, "B1");

    expect(getTeacherLectureVideoResources("B1", 18)).toEqual([
      expect.objectContaining({
        chapter: "6.18",
        url: "https://youtu.be/UxCX5OeuqVM",
      }),
    ]);
    expect(lesson.resources.teacherVideo).toEqual(
      expect.objectContaining({
        chapter: "6.18",
        title: "Kapitel 6.18 · Teacher lecture video",
        url: "https://youtu.be/UxCX5OeuqVM",
      }),
    );
    expect(lesson.submission.assignmentId).toBe("B1-6.18");
  });

  test("renders the A2 Day 1 Small Talk teacher lecture through the shared lesson model", () => {
    const lesson = normalizeA2B1Lesson(
      {
        day: 1,
        chapter: "1.1",
        topic: "Small Talk",
      },
      "A2",
    );

    expect(lesson.resources.teacherVideo).toEqual(
      expect.objectContaining({
        chapter: "1.1",
        title: "Kapitel 1.1 · Teacher lecture video",
        url: "https://youtu.be/rjtQISl_N-4",
      }),
    );
    expect(lesson.resources.videos).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ url: "https://youtu.be/rjtQISl_N-4" }),
      ]),
    );
    expect(lesson.resources.videos.map((video) => video.url)).not.toContain(
      "https://youtu.be/gsSdn-IlWWY",
    );
  });

  test("renders the A2 Day 2 Personen beschreiben teacher lecture", () => {
    const lesson = normalizeA2B1Lesson(
      {
        day: 2,
        chapter: "1.2",
        topic: "Personen beschreiben",
      },
      "A2",
    );

    expect(lesson.resources.teacherVideo).toEqual(
      expect.objectContaining({
        chapter: "1.2",
        title: "Kapitel 1.2 · Teacher lecture video",
        url: "https://youtu.be/9s2SOb7ZipA",
      }),
    );
    expect(lesson.resources.videos).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ url: "https://youtu.be/9s2SOb7ZipA" }),
      ]),
    );
  });

  test("renders the A2 Day 4 Wo möchten wir uns treffen teacher lecture", () => {
    const lesson = normalizeA2B1Lesson(
      {
        day: 4,
        chapter: "2.4",
        topic: "Wo möchten wir uns treffen?",
      },
      "A2",
    );

    expect(lesson.resources.teacherVideo).toEqual(
      expect.objectContaining({
        chapter: "2.4",
        title: "Kapitel 2.4 · Teacher lecture video",
        url: "https://youtu.be/pkSJnAPEKrM",
      }),
    );
    expect(lesson.resources.videos).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ url: "https://youtu.be/pkSJnAPEKrM" }),
      ]),
    );
  });

  test("renders the requested A2 Day 5 tutor lecture", () => {
    const lesson = normalizeA2B1Lesson(
      {
        day: 5,
        chapter: "2.5",
        topic: "Was machst du in deiner Freizeit?",
      },
      "A2",
    );

    expect(lesson.resources.teacherVideo).toEqual(
      expect.objectContaining({
        chapter: "2.5",
        title: "Kapitel 2.5 · Teacher lecture video",
        url: "https://youtu.be/YktdQ4eyaRY",
      }),
    );
    expect(lesson.resources.videos).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ url: "https://youtu.be/YktdQ4eyaRY" }),
      ]),
    );
  });

  test("renders the A2 Day 14 tutor lecture alongside the AI video", () => {
    const lesson = normalizeA2B1Lesson(
      {
        day: 14,
        chapter: "5.14",
        topic: "Sich für einen Kurs anmelden und den Kurs wechseln",
      },
      "A2",
    );

    expect(lesson.resources.teacherVideo).toEqual(
      expect.objectContaining({
        chapter: "5.14",
        url: "https://youtu.be/peuEAMRsFKI",
      }),
    );
    expect(lesson.resources.aiVideo).toEqual(
      expect.objectContaining({
        url: "https://youtu.be/KQm0HPLRrjg",
      }),
    );
    expect(lesson.resources.videos).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ url: "https://youtu.be/peuEAMRsFKI" }),
        expect.objectContaining({ url: "https://youtu.be/KQm0HPLRrjg" }),
      ]),
    );
    expect(lesson.resources.videos.map((resource) => resource.url)).not.toContain("https://youtu.be/hGK64aXtARk");
  });

  test("exposes the new A2 Day 21 AI appointment video without changing Day 26", () => {
    const day21 = normalizeA2B1Lesson(
      { day: 21, chapter: "8.21", topic: "Termine vereinbaren, verschieben und absagen" },
      "A2",
    );
    expect(day21.resources.aiVideo).toEqual(
      expect.objectContaining({ url: "https://youtu.be/1fetGVB51I4" }),
    );
    const day26 = normalizeA2B1Lesson({ day: 26 }, "A2");
    expect(day26.resources.aiVideo).toEqual(
      expect.objectContaining({ url: "https://youtu.be/qWy7yMgwmvQ" }),
    );
  });

  test("registers the B1 Day 8 Kapitel 3.8 tutor lecture", () => {
    const lesson = normalizeA2B1Lesson(
      {
        day: 8,
        chapter: "3.8",
        topic: "B1 Day 8",
      },
      "B1",
    );

    expect(lesson.resources.teacherVideo).toEqual(
      expect.objectContaining({
        chapter: "3.8",
        title: "Kapitel 3.8 · Teacher lecture video",
        url: "https://youtu.be/GuQcUitfvQA",
      }),
    );
  });

  test("renders the B1 Day 14 teacher lecture separately from Falowen Radio", () => {
    const lesson = normalizeA2B1Lesson(
      {
        day: 14,
        chapter: "5.14",
        topic: "Traditionelles vs. digitales Lernen",
      },
      "B1",
    );

    expect(lesson.resources.teacherVideo).toEqual(
      expect.objectContaining({
        chapter: "5.14",
        title: "Kapitel 5.14 · Teacher lecture video",
        url: "https://youtu.be/FmzZD9c-Shc",
      }),
    );
    expect(lesson.resources.falowenRadio).toEqual(
      expect.objectContaining({
        youtubeId: "NS58BIySjx8",
      }),
    );
  });

  test("renders the B1 Day 13 film review teacher lecture", () => {
    const lesson = normalizeA2B1Lesson(
      {
        day: 13,
        chapter: "4.13",
        topic: "Eigene Filmkritik schreiben",
      },
      "B1",
    );

    expect(lesson.resources.teacherVideo).toEqual(
      expect.objectContaining({
        chapter: "4.13",
        title: "Kapitel 4.13 · Teacher lecture video",
        url: "https://youtu.be/NwieoHEBZVs",
      }),
    );
    expect(lesson.resources.videos).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ url: "https://youtu.be/NwieoHEBZVs" }),
      ]),
    );
  });

  test("keeps ready-made Day 1 to 28 slots for A2 through C1", () => {
    ["A2", "B1", "B2", "C1"].forEach((level) => {
      expect(Object.keys(TEACHER_LECTURE_VIDEO_RESOURCES[level]).map(Number)).toEqual(
        Array.from({ length: 28 }, (_, index) => index + 1),
      );
    });

    expect(TEACHER_LECTURE_VIDEO_RESOURCES.A2[28][0].chapter).toBe("10.28");
    expect(TEACHER_LECTURE_VIDEO_RESOURCES.B1[28][0].chapter).toBe("10.28");
    expect(TEACHER_LECTURE_VIDEO_RESOURCES.B2[6][0].chapter).toBe("2.1");
    expect(TEACHER_LECTURE_VIDEO_RESOURCES.C1[28][0].chapter).toBe("6.3");
  });

  test("does not render empty prepared B2 and C1 teacher slots", () => {
    expect(getTeacherLectureVideoResources("B2", 1)).toEqual([]);
    expect(getTeacherLectureVideoResources("C1", 28)).toEqual([]);
  });

  test("accepts a configured tutor-only legacy media key", () => {
    const resources = getTeacherLectureVideoResources("A2", 14);

    expect(resources).toHaveLength(1);
    expect(resources[0]).toEqual(
      expect.objectContaining({
        chapter: "5.14",
        title: "Kapitel 5.14 · Teacher lecture video",
        url: "https://youtu.be/peuEAMRsFKI",
      }),
    );
  });

  test("preserves case-sensitive paths and query values for generic video URLs", () => {
    const urls = [
      "https://example.com/Video.mp4?Token=AbC",
      "https://example.com/video.mp4?Token=AbC",
      "https://example.com/video.mp4?Token=abc",
    ];

    const resources = getLessonVideoResources("C1", 99, {
      day: 99,
      chapter: "99",
      videoResources: urls.map((url, index) => ({
        key: `case-sensitive-video-${index + 1}`,
        chapter: "99",
        title: `Case-sensitive video ${index + 1}`,
        url,
      })),
    });

    expect(resources.map((resource) => resource.url)).toEqual(urls);
  });
});


test("A2 Day 15 Chapter 6.15 exposes the requested Mein Lieblingssport teacher lecture", () => {
  const url = "https://youtu.be/-F4YM-HFDPs";
  expect(getTeacherLectureVideoResources("A2", 15)).toEqual([expect.objectContaining({chapter: "6.15", url})]);
  const lesson = normalizeA2B1Lesson({day: 15, chapter: "6.15", topic: "Mein Lieblingssport", assignmentId: "A2-6.15"}, "A2");
  expect(lesson.resources.teacherVideo).toEqual(expect.objectContaining({chapter: "6.15", url}));
  expect(lesson.resources.videos.filter(video => /teacher|tutor lecture/i.test(video.key + " " + video.title)).map(video => video.url)).toEqual([url]);
  expect(lesson.resources.aiVideo?.url).not.toBe(url);
});
