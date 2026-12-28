import fs from "fs";
import path from "path";
import { LESSON_RADIO_DICTIONARY } from "./lessonRadioDictionary";
import {
  B2_C1_LESSON_RADIO_OVERRIDES,
  B2_C1_LESSON_VIDEO_OVERRIDES,
} from "./b2C1LessonMediaOverrides";
import { getAdditionalLessonVideoResources } from "./additionalLessonVideoResources";
import { getWritingVideoResource } from "./writingVideoResources";
import b2Day1 from "./selfLearningLessons/b2/day1PersoenlicheIdentitaet";
import b2Day2 from "./selfLearningLessons/b2/day2AlltagUndZeitmanagement";
import b2Day4 from "./selfLearningLessons/b2/day4BildungUndLernen";
import b2Day5 from "./selfLearningLessons/b2/day5GesundheitUndWohlbefinden";
import b2Day6 from "./selfLearningLessons/b2/day6MigrationUndIntegration";

describe("B2 media reset after the topic redesign", () => {
  test("keeps only the approved new-topic B2 Day 1 Radio and removes retired B2 mappings", () => {
    expect(Object.keys(LESSON_RADIO_DICTIONARY.B2)).toEqual(["1"]);
    expect(LESSON_RADIO_DICTIONARY.B2[1]).toEqual(
      expect.objectContaining({
        key: "b2-day1-muell-vermeiden-falowen-radio",
        title: "Umweltschutz im Alltag – Müll vermeiden",
        youtubeId: "tkWdHUjBPxg",
      }),
    );
    expect(B2_C1_LESSON_RADIO_OVERRIDES.B2).toEqual({});
  });

  test("removes all retired B2 lesson and grammar-video mappings", () => {
    expect(B2_C1_LESSON_VIDEO_OVERRIDES.B2).toEqual({});

  });

  test("removes direct old-topic lesson videos from B2 Days 1-7", () => {
    [b2Day1, b2Day2, b2Day4, b2Day5, b2Day6].forEach((lesson) => {
      expect(lesson.level).toBe("B2");
      expect(lesson.videoResource).toBeUndefined();
    });
  });

  test("removes retired B2 writing-video mappings", () => {
    [1, 2, 3, 4, 5, 6, 7, 12].forEach((day) => {
      expect(getWritingVideoResource("B2", day)).toBeNull();
    });
  });

  test("uses the approved B2 Days 1 and 2 AI grammar videos", () => {
    expect(getAdditionalLessonVideoResources("B2", 1)).toEqual([
      expect.objectContaining({
        key: "b2-day1-umweltschutz-im-alltag-ai-video",
        chapter: "1.1",
        url: "https://youtu.be/Ajp5-ZGUFJo",
      }),
    ]);
    expect(getAdditionalLessonVideoResources("B2", 2)).toEqual([
      expect.objectContaining({
        key: "b2-day2-muelltrennung-recycling-ai-video",
        chapter: "1.2",
        title: expect.stringContaining("Mülltrennung, Recycling und Kreislaufwirtschaft"),
        url: "https://youtu.be/OvwMBOWvMag",
      }),
    ]);
  });

  test("links the approved B2 Day 3 grammar revision video", () => {
    expect(getAdditionalLessonVideoResources("B2", 3)).toEqual([
      expect.objectContaining({
        key: "b2-day3-lebensmittelverschwendung-ai-video",
        chapter: "1.3",
        title: expect.stringContaining("Lebensmittelverschwendung und nachhaltiger Konsum"),
        url: "https://youtu.be/UsMO_S9I77w",
      }),
    ]);
  });

  test("uses the reviewed videos for the current B2 Day 4 and C1 Day 6 lessons", () => {
    expect(getAdditionalLessonVideoResources("B2", 4)).toEqual([
      expect.objectContaining({ chapter: "1.4", url: "https://youtu.be/FXuvriL5dOM" }),
    ]);
    expect(getAdditionalLessonVideoResources("C1", 6)).toEqual([
      expect.objectContaining({ chapter: "2.1", url: "https://youtu.be/3Qlyf12t6fE" }),
    ]);
    expect(getAdditionalLessonVideoResources("C1", 5)).toEqual([]);
  });

  test("uses the narrated grammar videos for B2 Day 5 and C1 Day 7", () => {
    expect(getAdditionalLessonVideoResources("B2", 5)).toEqual([
      expect.objectContaining({ chapter: "1.5", url: "https://youtu.be/tZ3UejdWv6I" }),
    ]);
    expect(getAdditionalLessonVideoResources("C1", 7)).toEqual([
      expect.objectContaining({ chapter: "2.2", url: "https://youtu.be/LmtxOd0T_OQ" }),
    ]);
  });

  test("keeps the B2 Day 0 onboarding video and the approved Day 28 AI video", () => {
    const day0 = getAdditionalLessonVideoResources("B2", 0);
    expect(day0[0]).toEqual(
      expect.objectContaining({
        key: "b2-day0-self-learning-onboarding-video",
        url: "https://youtu.be/AH2dPdqjfTo",
      }),
    );

    const day28 = getAdditionalLessonVideoResources("B2", 28);
    expect(day28).toEqual([
      expect.objectContaining({
        key: "b2-day28-chapter-6-3-ai-video",
        chapter: "6.3",
        url: "https://youtu.be/aJSSD0bohD0",
      }),
    ]);
  });

  test("active B2 media source files no longer contain retired topic-video identifiers", () => {
    const sources = [
      "lessonRadioDictionary.js",
      "b2C1LessonMediaOverrides.js",
      "additionalLessonVideoResources.js",
      "writingVideoResources.js",
      "selfLearningLessons/b2/day1PersoenlicheIdentitaet.js",
      "selfLearningLessons/b2/day2AlltagUndZeitmanagement.js",
      "selfLearningLessons/b2/day4BildungUndLernen.js",
      "selfLearningLessons/b2/day5GesundheitUndWohlbefinden.js",
      "selfLearningLessons/b2/day6MigrationUndIntegration.js",
    ].map((relative) => fs.readFileSync(path.resolve(__dirname, relative), "utf8"));

    const retiredFragments = [
      "b2-day1-persoenliche-identitaet-falowen-radio",
      "b2-day11-gesellschaft-integration-falowen-radio",
      "b2-day3-kontrast-konzession-ai-grammar-video",
      "b2-day1-persoenliche-identitaet-writing-video",
      "b2-day4-bildung-lernen-writing-video",
    ];

    retiredFragments.forEach((fragment) => {
      sources.forEach((source) => expect(source).not.toContain(fragment));
    });
  });
});
