import { LESSON_VIDEO_DICTIONARY, getLessonVideoResources } from "./lessonVideoDictionary";

test("A2 Day 13 chapter 5.13 resolves the approved interview AI lecture", () => {
  const url = "https://youtu.be/TtIjTf0qBOo";
  expect(LESSON_VIDEO_DICTIONARY.A2[13].ai_grammar_video).toBe(url);
  const resources = getLessonVideoResources("A2", 13, { day: 13, chapter: "5.13" });
  expect(resources).toEqual(expect.arrayContaining([expect.objectContaining({ key: "ai-grammar-video", url })]));
  expect(resources.some(resource => resource.url.includes("derL046nbF8"))).toBe(false);
});
