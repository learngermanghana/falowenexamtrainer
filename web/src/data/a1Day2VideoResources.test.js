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
    expect(shouldShowTeacherLectureVideo("A2", 9)).toBe(false);
    expect(shouldShowTeacherLectureVideo("A2", 16)).toBe(true);
  });

  test("chapter 0.2 has the single unified AI video", () => {
    const videos = getLessonVideoResources("A1", 2, { day: 2, chapter: "0.2", lesen_hören: { chapter: "0.2" } });
    expect(videos.map(video => video.url)).toEqual(["https://youtu.be/mjI8Zvc6cFs"]);
    expect(videos[0]).toMatchObject({ key: "a1-day2-foundations-ai-video", chapter: "0.2" });
  });

  test("the former chapter 1.1 does not restore retired lectures", () => {
    const videos = getLessonVideoResources("A1", 2, { day: 2, chapter: "1.1" });
    expect(videos.map(video => video.url)).toEqual(["https://youtu.be/mjI8Zvc6cFs"]);
  });
});
