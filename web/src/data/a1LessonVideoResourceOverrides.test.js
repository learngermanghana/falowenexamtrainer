import { courseSchedules } from "./courseSchedule";
import { normalizeLesson } from "./lessonModel";

const getA1Lesson = (day) =>
  (courseSchedules.A1 || []).find((entry) => Number(entry.day) === Number(day));

const aiVideos = (lesson) =>
  (lesson.resources.videos || []).filter(
    (video) => !`${video.key || ""} ${video.title || ""}`.toLowerCase().includes("teacher"),
  );

const expectRequestedAiVideo = (day, expected) => {
  const lesson = normalizeLesson(getA1Lesson(day), "A1");
  expect(aiVideos(lesson)).toEqual(
    expect.arrayContaining([expect.objectContaining(expected)]),
  );
};

test("A1 Day 2 exposes current teacher and unified AI videos", () => {
  const lesson = normalizeLesson(getA1Lesson(2), "A1");
  expect(lesson.resources.videos).toEqual([expect.objectContaining({
    chapter: "0.2",
    url: "https://youtu.be/pe01wPE4w7g",
  }), expect.objectContaining({
    chapter: "0.2",
    url: "https://youtu.be/mjI8Zvc6cFs",
  })]);
  expect(lesson.resources.aiVideo).toEqual(expect.objectContaining({
    url: "https://youtu.be/mjI8Zvc6cFs",
  }));
  expect(lesson.resources.teacherVideo).toEqual(expect.objectContaining({ url: "https://youtu.be/pe01wPE4w7g" }));
});

test("A1 Day 8 uses the canonical Countries and Languages teacher video", () => {
  const scheduledLesson = getA1Lesson(8);
  const lesson = normalizeLesson(scheduledLesson, "A1");

  expect(scheduledLesson).toEqual(
    expect.objectContaining({
      video: "https://youtu.be/xa3aXfTHR3E",
      lesen_hören: expect.objectContaining({
        video: "https://youtu.be/xa3aXfTHR3E",
        youtube_link: "https://youtu.be/xa3aXfTHR3E",
      }),
    }),
  );
  // The schedule derives its video fields from the canonical teacher lecture.
  // Teacher and AI resources must remain distinct.
  expect(lesson.resources.teacherVideo).toEqual(
    expect.objectContaining({
      chapter: "4",
      url: "https://youtu.be/xa3aXfTHR3E",
    }),
  );
  expect(aiVideos(lesson).map(video => video.url)).not.toContain("https://youtu.be/xa3aXfTHR3E");
});

test("A1 Day 3 uses Kapitel 1.2 assignment AI video", () => {
  expectRequestedAiVideo(3, {
    chapter: "1.2",
    title: "Kapitel 1.2 · Assignment for day 3 · AI video",
    url: "https://youtu.be/LyfFDU0U_7U",
  });
});

test("A1 Day 4 keeps only Kapitel 2 German Numbers AI video", () => {
  const lesson = normalizeLesson(getA1Lesson(4), "A1");
  const numberVideos = aiVideos(lesson).filter((video) =>
    `${video.title || ""} ${video.description || ""}`.toLowerCase().includes("number"),
  );

  expect(numberVideos).toHaveLength(1);
  expect(numberVideos[0]).toEqual(
    expect.objectContaining({
      title: "Kapitel 2 · German Numbers · AI video",
      url: "https://youtu.be/jb2NDRJPit0",
    }),
  );
  expect(lesson.resources.videos.some((video) => video.title === "Kapitel 2 · Zahlen · AI video")).toBe(false);
});

test("A1 Day 19 uses the requested Goethe A1 Speaking Practice AI video", () => {
  expectRequestedAiVideo(19, {
    title: "A1 Day 19 · Goethe A1 Speaking Practice · AI video",
    url: "https://youtu.be/gprnEZtMUPM",
  });
});

test("A1 Day 21 uses the requested Weather AI video", () => {
  expectRequestedAiVideo(21, {
    title: "A1 Day 21 · Weather · AI video",
    url: "https://youtu.be/fRYM7ojc0Yo",
  });
});
