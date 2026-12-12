import {
  A1_TEACHER_VIDEO_RESOURCES,
  getA1TeacherVideoResources,
  getCanonicalA1TeacherVideoResource,
  hasTeacherVideoForEveryConfiguredA1Chapter,
} from "./a1TeacherVideoResources";
import { normalizeLesson } from "./lessonModel";

describe("standardized A1 teacher videos", () => {

  test("Day 19 Chapter 5.9 exposes the requested teacher lecture", () => {
    const lectures = getA1TeacherVideoResources(19, "5.9");
    expect(lectures).toHaveLength(1);
    expect(lectures[0]).toMatchObject({ url: "https://youtu.be/ceLJmmtpQOM" });
    const lesson = normalizeLesson({
      day: 19,
      chapter: "5.9",
      schreiben_sprechen: { chapter: "5.9", workbook_link: "/campus/course/verboten-erlaubt-5-9" },
    }, "A1");
    expect(lesson.resources.videos).toEqual(expect.arrayContaining([
      expect.objectContaining({ key: "a1-day19-chapter-5-9-teacher-video", url: "https://youtu.be/ceLJmmtpQOM" }),
    ]));
  });

  test("all configured teacher resources have a day, chapter and YouTube URL", () => {
    expect(hasTeacherVideoForEveryConfiguredA1Chapter()).toBe(true);
    expect(A1_TEACHER_VIDEO_RESOURCES.length).toBeGreaterThan(20);
  });

  test.each(A1_TEACHER_VIDEO_RESOURCES)(
    "Day $day chapter $chapter exposes its teacher lecture in the lesson hub",
    ({ day, chapter, url }) => {
      const lesson = normalizeLesson(
        {
          day,
          chapter,
          lesen_hören: {
            chapter,
            workbook_link: `/campus/course/a1-day-${day}-test-workbook`,
          },
        },
        "A1"
      );

      expect(lesson.resources.videos.some((video) => video.url === url)).toBe(true);
      expect(lesson.resources.videos.find((video) => video.url === url)?.key).toMatch(/teacher/i);
    }
  );

  test("Day 2 has only the newly approved teacher video", () => {
    const lesson = normalizeLesson(
      {
        day: 2,
        chapter: "0.2",
        lesen_hören: { chapter: "0.2" },
      },
      "A1"
    );

    const teacherVideos = lesson.resources.videos.filter((video) =>
      `${video.key} ${video.title}`.toLowerCase().includes("teacher")
    );

    expect(teacherVideos.map(video => video.url)).toEqual(["https://youtu.be/pe01wPE4w7g"]);
  });

  test("Day 3 Chapter 1.2 uses the latest canonical teacher lecture", () => {
    const configuredVideo = getCanonicalA1TeacherVideoResource(3, "1.2");

    expect(configuredVideo).toEqual(
      expect.objectContaining({
        chapter: "1.2",
        topic: "Personal Pronouns and Verb Conjugation",
        url: "https://youtu.be/PxV62u_UJko",
      })
    );

    const lesson = normalizeLesson(
      {
        day: 3,
        chapter: "1.2",
        lesen_hören: { chapter: "1.2" },
      },
      "A1"
    );

    expect(lesson.resources.teacherVideo).toEqual(
      expect.objectContaining({
        chapter: "1.2",
        url: "https://youtu.be/PxV62u_UJko",
      })
    );
    expect(lesson.resources.videos).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          key: "a1-day3-chapter-1-2-teacher-video",
          url: "https://youtu.be/PxV62u_UJko",
        }),
      ])
    );
  });

  test("Day 12 Chapter 8 uses the updated 24-hour clock teacher lecture", () => {
    const configuredVideo = getCanonicalA1TeacherVideoResource(12, "8");
    expect(configuredVideo).toEqual(
      expect.objectContaining({
        chapter: "8",
        topic: "The 24-Hour Clock",
        url: "https://youtu.be/iUaAtLdBXCY",
      })
    );

    const lesson = normalizeLesson(
      {
        day: 12,
        chapter: "8",
        lesen_hören: { chapter: "8" },
      },
      "A1"
    );
    expect(lesson.resources.teacherVideo).toEqual(
      expect.objectContaining({ url: "https://youtu.be/iUaAtLdBXCY" })
    );
  });

  test("Day 14 Chapter 3.6 uses the approved modal-verbs teacher lecture only", () => {
    const lectures = getA1TeacherVideoResources(14, "3.6");
    expect(lectures).toHaveLength(1);
    expect(lectures[0]).toMatchObject({
      key: "a1-day14-chapter-3-6-teacher-video",
      title: "Modal Verbs · Teacher lecture",
      url: "https://youtu.be/fTPhyeHwf68",
    });
    expect(A1_TEACHER_VIDEO_RESOURCES.map(({ url }) => url)).not.toContain(
      "https://youtu.be/0zps4OYwShg"
    );
  });

  test("Day 21 Chapter 13 uses the current Weather teacher lecture", () => {
    const configuredVideo = getCanonicalA1TeacherVideoResource(21, "13");

    expect(configuredVideo).toEqual(
      expect.objectContaining({
        chapter: "13",
        topic: "Weather",
        url: "https://youtu.be/mneLozvNFa0",
      })
    );
    expect(A1_TEACHER_VIDEO_RESOURCES.map((video) => video.url)).not.toContain(
      "https://youtu.be/ijEY8XVrsZs",
    );
  });

  test("Day 23 Final Mock has no retired Chapter 14.2 teacher lecture", () => {
    expect(getCanonicalA1TeacherVideoResource(23, "14.2")).toBeNull();
    expect(getA1TeacherVideoResources(23, "14.2")).toHaveLength(0);
  });

  test("Day 20 Chapter 12.3 uses the new teacher lecture only", () => {
    const configuredVideo = getCanonicalA1TeacherVideoResource(20, "12.3");

    expect(configuredVideo).toEqual(
      expect.objectContaining({
        chapter: "12.3",
        topic: "Introduction to Letter Writing",
        url: "https://youtu.be/mgfauvqhoCI",
      })
    );

    const allUrls = A1_TEACHER_VIDEO_RESOURCES.map((video) => video.url);
    expect(allUrls).not.toContain("https://youtu.be/NZW4rJsekH4");
    expect(allUrls).not.toContain("https://youtu.be/JtgoO2fmOpU");
  });

  test("Day 13 chapter 3.5 exposes only the latest teacher lecture", () => {
    const configuredVideos = getA1TeacherVideoResources(13, "3.5");

    expect(configuredVideos).toHaveLength(1);
    expect(configuredVideos[0]).toMatchObject({
      key: "a1-day13-chapter-3-5-teacher-video",
      title: "Revision: Numbers, Time and Prices · Teacher lecture",
      url: "https://youtu.be/0aprj_rMWw8",
    });
    expect(configuredVideos.map((video) => video.url)).not.toContain(
      "https://youtu.be/eqSc_5p5uyQ",
    );
    expect(configuredVideos.map((video) => video.url)).not.toContain(
      "https://youtu.be/zizS5WdOYs8",
    );

    const lesson = normalizeLesson(
      {
        day: 13,
        chapter: "3.5",
        lesen_hören: { chapter: "3.5" },
      },
      "A1"
    );
    const teacherVideos = lesson.resources.videos.filter((video) =>
      `${video.key} ${video.title}`.toLowerCase().includes("teacher")
    );

    expect(teacherVideos.map((video) => video.url)).toEqual([
      "https://youtu.be/0aprj_rMWw8",
    ]);
  });

  test("Day 16 Chapter 9 uses only the new negation teacher lecture and replaces stale curated video", () => {
    expect(getA1TeacherVideoResources(16, "9").map(video => video.url)).toEqual(["https://youtu.be/RriTJiLUXUI"]);
    expect(getA1TeacherVideoResources(16, "10")).toHaveLength(0);
    const lesson = normalizeLesson(
      {
        day: 16,
        chapter: "9",
        lesen_hören: {
          chapter: "9",
          videoResources: [
            {
              key: "teacher-video-lecture",
              chapter: "9",
              title: "Teacher video lecture",
              url: "https://youtu.be/custom-teacher-video",
            },
          ],
        },
      },
      "A1"
    );

    const teacherVideos = lesson.resources.videos.filter((video) =>
      `${video.key} ${video.title}`.toLowerCase().includes("teacher")
    );

    expect(teacherVideos.map((video) => video.url)).toEqual([
      "https://youtu.be/RriTJiLUXUI",
    ]);
    expect(teacherVideos.map((video) => video.url)).not.toContain(
      "https://youtu.be/custom-teacher-video"
    );
  });

  test("chapter lookup returns only the canonical resources for that chapter", () => {
    expect(getA1TeacherVideoResources(2, "0.2").map(item => item.url)).toEqual(["https://youtu.be/pe01wPE4w7g"]);
    expect(getA1TeacherVideoResources(2, "1.1")).toHaveLength(0);
  });

  test("returns all teacher resources for a multi-chapter A1 day when chapter is omitted", () => {
    expect(getA1TeacherVideoResources(2).map(item => item.url)).toEqual(["https://youtu.be/pe01wPE4w7g"]);
  });
});


test("Day 2 declares only the newly approved teacher lecture", () => {
  expect(getCanonicalA1TeacherVideoResource(2, "0.2", 2)).toBeNull();
  expect(A1_TEACHER_VIDEO_RESOURCES.filter(item => Number(item.day) === 2).map(item => item.url)).toEqual(["https://youtu.be/pe01wPE4w7g"]);
});

test("A1 Day 4 chapter 2 uses the assigned teacher lecture without changing the AI video", () => {
  expect(getCanonicalA1TeacherVideoResource(4, "2")).toEqual(
    expect.objectContaining({
      topic: "German Numbers",
      url: "https://youtu.be/T2TAqTAoKGw",
    })
  );

  const lesson = normalizeLesson({
    day: 4,
    chapter: "2",
    lesen_hören: { chapter: "2" },
  }, "A1");
  expect(lesson.resources.teacherVideo).toEqual(
    expect.objectContaining({
      chapter: "2",
      url: "https://youtu.be/T2TAqTAoKGw",
    })
  );
  expect(lesson.resources.videos.filter((video) =>
    /teacher/i.test(`${video.key} ${video.title}`)
  ).map((video) => video.url)).toEqual(["https://youtu.be/T2TAqTAoKGw"]);
  expect(lesson.resources.aiVideo?.url).not.toBe("https://youtu.be/T2TAqTAoKGw");
  expect(lesson.resources.videos.map(({ url }) => url)).not.toContain(
    "https://youtu.be/lN7xxSbkPZ4"
  );
});


test("Day 5 chapter 1.3 exposes only the approved teacher lecture", () => {
  expect(getA1TeacherVideoResources(5, "1.3").map(video => video.url)).toEqual(["https://youtu.be/emYqxezL9_U"]);
  const lesson = normalizeLesson({ day: 5, chapter: "1.3", schreiben_sprechen: { chapter: "1.3", video: "https://youtu.be/KuGq_0r0FCY", youtube_link: "https://youtu.be/KuGq_0r0FCY" } }, "A1");
  expect(lesson.resources.teacherVideo?.url).toBe("https://youtu.be/emYqxezL9_U");
  expect(lesson.resources.videos.filter(video => /teacher/i.test(video.key + " " + video.title)).map(video => video.url)).toEqual(["https://youtu.be/emYqxezL9_U"]);
});


test("A1 Day 17 Chapter 11 uses the new teacher lecture without changing AI video", () => {
  const url = "https://youtu.be/_7DgGbUXP0A";
  expect(getA1TeacherVideoResources(17, "11").map(video => video.url)).toEqual([url]);
  const lesson = normalizeLesson({ day: 17, chapter: "11", lesen_hören: { chapter: "11", video: "https://youtu.be/9wvr4iwGsIc", youtube_link: "https://youtu.be/9wvr4iwGsIc" } }, "A1");
  expect(lesson.resources.teacherVideo?.url).toBe(url);
  expect(lesson.resources.videos.filter(video => /teacher/i.test(video.key + " " + video.title)).map(video => video.url)).toEqual([url]);
  expect(lesson.resources.aiVideo?.url).not.toBe(url);
});


test("A1 Day 8 Chapter 4 exposes only the new canonical teacher lecture", () => {
  const url = "https://youtu.be/xa3aXfTHR3E";
  expect(getA1TeacherVideoResources(8, "4").map(video => video.url)).toEqual([url]);
  const lesson = normalizeLesson({ day: 8, chapter: "4", lesen_hören: { chapter: "4", video: "https://youtu.be/z5ClrkL4O3k", youtube_link: "https://youtu.be/z5ClrkL4O3k" } }, "A1");
  expect(lesson.resources.teacherVideo?.url).toBe(url);
  expect(lesson.resources.videos.filter(video => /teacher/i.test(video.key + " " + video.title)).map(video => video.url)).toEqual([url]);
  expect(lesson.resources.aiVideo?.url).not.toBe(url);
});


test("A1 Day 18 Chapter 12.1 exposes the approved teacher lecture", () => {
  const url = "https://youtu.be/dCgWeHm0TL0";
  expect(getA1TeacherVideoResources(18, "12.1").map(video => video.url)).toEqual([url]);
  const lesson = normalizeLesson({ day: 18, chapter: "12.1", lesen_hören: [{ chapter: "12.1", video: "https://youtu.be/-vTEvx9a8Ts", youtube_link: "https://youtu.be/-vTEvx9a8Ts" }] }, "A1");
  expect(lesson.resources.teacherVideo?.url).toBe(url);
  expect(lesson.resources.videos.filter(video => /teacher/i.test(video.key + " " + video.title)).map(video => video.url)).toEqual([url]);
});


test("A1 Day 1 uses the requested teacher lecture without replacing the AI video", () => {
  const url = "https://youtu.be/zH8U7npZ7jQ";
  expect(getA1TeacherVideoResources(1, "0.1").map(video => video.url)).toEqual([url]);
  const lesson = normalizeLesson({ day: 1, chapter: "0.1", lesen_hören: { chapter: "0.1", video: url, youtube_link: url } }, "A1");
  expect(lesson.resources.teacherVideo?.url).toBe(url);
  expect(lesson.resources.videos.filter(video => /teacher/i.test(video.key + " " + video.title)).map(video => video.url)).toEqual([url]);
  expect(lesson.resources.aiVideo?.url).not.toBe(url);
});


test("Day 21 Chapter 13 lesson hub exposes only the replacement Weather teacher lecture", () => {
  const url = "https://youtu.be/mneLozvNFa0";
  expect(getA1TeacherVideoResources(21, "13").map(video => video.url)).toEqual([url]);
  const lesson = normalizeLesson({ day: 21, chapter: "13", lesen_hören: { chapter: "13", video: "https://youtu.be/ijEY8XVrsZs", youtube_link: "https://youtu.be/ijEY8XVrsZs", workbook_link: "/campus/course/a1-day-21-weather-workbook" } }, "A1");
  expect(lesson.resources.teacherVideo?.url).toBe(url);
  expect(lesson.resources.videos.filter(video => /teacher/i.test(video.key + " " + video.title)).map(video => video.url)).toEqual([url]);
  expect(lesson.resources.aiVideo?.url).not.toBe(url);
});
