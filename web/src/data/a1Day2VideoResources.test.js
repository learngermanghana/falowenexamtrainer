import { applyA1LessonVideoResourceOverrides } from "./a1LessonVideoResourceOverrides";
import {
  getLessonVideoResources,
  LESSON_VIDEO_DICTIONARY,
  shouldShowTeacherLectureVideo,
} from "./lessonVideoDictionary";

describe("A1 Day 2 lesson video resources", () => {
  beforeAll(() => {
    applyA1LessonVideoResourceOverrides(LESSON_VIDEO_DICTIONARY);
  });

  test("A1 lessons allow teacher lecture videos", () => {
    expect(shouldShowTeacherLectureVideo("A1")).toBe(true);
    expect(shouldShowTeacherLectureVideo("A2", 10)).toBe(false);
    expect(shouldShowTeacherLectureVideo("A2", 16)).toBe(true);
  });

  test("chapter 0.2 has the current teacher and AI videos", () => {
    const videos = getLessonVideoResources("A1", 2, { day: 2, chapter: "0.2", lesen_hören: { chapter: "0.2" } });
    expect(videos.map(video => video.url)).toEqual(["https://youtu.be/pe01wPE4w7g", "https://youtu.be/mjI8Zvc6cFs"]);
    expect(videos[1]).toMatchObject({ key: "a1-day2-foundations-ai-video", chapter: "0.2" });
  });

  test("the former chapter 1.1 does not restore retired lectures", () => {
    const videos = getLessonVideoResources("A1", 2, { day: 2, chapter: "1.1" });
    expect(videos.map(video => video.url)).toEqual(["https://youtu.be/pe01wPE4w7g", "https://youtu.be/mjI8Zvc6cFs"]);
  });
});


test("B1 Day 1 keeps teacher and AI lectures separate", () => {
  expect(shouldShowTeacherLectureVideo("B1", 1)).toBe(true);
  const videos = getLessonVideoResources("B1", 1, { day: 1, chapter: "1.1" });
  expect(videos.filter(video => /teacher/i.test(video.key)).map(video => video.url)).toEqual(["https://youtu.be/r5GnxPz1sMU"]);
  expect(videos.map(video => video.url)).toContain("https://youtu.be/vStrXxfGBEs");
});
