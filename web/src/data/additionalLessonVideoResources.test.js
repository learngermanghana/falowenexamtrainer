import { getAdditionalLessonVideoResources } from "./additionalLessonVideoResources";
import { normalizeLesson } from "./lessonModel";
import { applyA1LessonVideoResourceOverrides } from "./a1LessonVideoResourceOverrides";

describe("additional A1 AI lesson videos", () => {
  test("Day 16 preserves Chapter 9 and has a separate Chapter 10 AI video", () => {
    expect(getAdditionalLessonVideoResources("A1", 16)).toEqual([
      expect.objectContaining({
        chapter: "9",
        title: "A1 Day 16 · Food and Negation + Food and Daily Life · AI video",
        url: "https://youtu.be/AbgxP6beek4?si=PJax7B2CUyC8PiDq",
      }),
      expect.objectContaining({
        key: "a1-day16-chapter-10-food-daily-life-ai-video",
        chapter: "10",
        url: "https://youtu.be/_CK6mKHlbNw",
      }),
    ]);
  });

  test("Day 16 chapter-specific lesson views keep the videos separate", () => {
    const chapter9 = normalizeLesson({ level: "A1", day: 16, chapter: "9" });
    const chapter10 = normalizeLesson({ level: "A1", day: 16, chapter: "10" });
    expect(chapter9.resources.aiVideo?.url).toBe("https://youtu.be/AbgxP6beek4?si=PJax7B2CUyC8PiDq");
    expect(chapter10.resources.aiVideo?.url).toBe("https://youtu.be/_CK6mKHlbNw");
    expect(chapter9.resources.videos.some(({ url }) => url === "https://youtu.be/_CK6mKHlbNw")).toBe(false);
    expect(chapter10.resources.videos.some(({ url }) => url.includes("AbgxP6beek4"))).toBe(false);
  });

  test("Day 18 uses the Chapter 12.1 Two-way Prepositions video", () => {
    expect(getAdditionalLessonVideoResources("a1", 18)).toEqual([
      expect.objectContaining({
        chapter: "12.1",
        title: "A1 Day 18 · Two-way Prepositions + Directions and Movement · AI video",
        url: "https://youtu.be/khdsxaMZN-Y",
      }),
    ]);
  });

  test("Day 19 uses the Chapter 5.9 Goethe speaking practice AI video", () => {
    expect(getAdditionalLessonVideoResources("A1", 19)).toEqual([
      expect.objectContaining({
        chapter: "5.9",
        title: "A1 Day 19 · Goethe Speaking Practice · AI video",
        url: "https://youtu.be/gprnEZtMUPM",
      }),
    ]);
  });

  test("the additional AI video is exposed by the shared lesson model", () => {
    const lesson = normalizeLesson({
      level: "A1",
      day: 18,
      topic: "Two-way Prepositions + Directions and Movement",
    });

    expect(lesson.resources.aiVideo).toEqual(
      expect.objectContaining({
        chapter: "12.1",
        url: "https://youtu.be/khdsxaMZN-Y",
      }),
    );
  });

  test("Day 17 remains unchanged until a new link is supplied", () => {
    expect(getAdditionalLessonVideoResources("A1", 17)).toEqual([]);
  });
});

describe("additional B1 AI lesson videos", () => {
  test("Day 6 uses the city-versus-country AI video", () => {
    expect(getAdditionalLessonVideoResources("B1", 6)).toEqual([
      expect.objectContaining({
        chapter: "2.6",
        title: "B1 Day 6 · Leben in der Stadt oder auf dem Land? · AI video",
        url: "https://youtu.be/5tGvAPq6hGk?si=uI_ODAT_A6_mZjG2",
      }),
    ]);
  });

  test("B1 Day 6 exposes the AI video through the shared lesson model", () => {
    const lesson = normalizeLesson({
      level: "B1",
      day: 6,
      chapter: "2.6",
      topic: "Leben in der Stadt oder auf dem Land?",
    });

    expect(lesson.resources.aiVideo).toEqual(
      expect.objectContaining({
        chapter: "2.6",
        url: "https://youtu.be/5tGvAPq6hGk?si=uI_ODAT_A6_mZjG2",
      }),
    );
  });

  test.each([
    [21, "7.21", "B1 Day 21 · Lebensformen heute · AI video", "https://youtu.be/nCSa1JBapEs"],
    [22, "7.22", "B1 Day 22 · Was ist dir in einer Beziehung wichtig? · AI video", "https://youtu.be/D88j-22s7Ow"],
    [23, "7.23", "B1 Day 23 · Erstes Date · AI video", "https://youtu.be/z0o4AKwC2Jw"],
    [24, "8.24", "B1 Day 24 · Konsum und Nachhaltigkeit · AI video", "https://youtu.be/IEkOJbMjngk"],
    [25, "8.25", "B1 Day 25 · Online einkaufen – Rechte und Risiken · AI video", "https://youtu.be/wlbEusnTbj4"],
    [26, "9.26", "B1 Day 26 · Reiseprobleme und Lösungen · AI video", "https://youtu.be/zepPwqf-orA?si=1r6nME-tz4WxLqSA"],
    [27, "10.27", "B1 Day 27 · Umweltfreundlich im Alltag · AI video", "https://youtu.be/ppH6fDhlcWY"],
    [28, "10.28", "B1 Day 28 · Klimafreundlich leben · AI video", "https://youtu.be/rJ3lEt3T4-4"],
  ])("Day %i uses the requested B1 AI video", (day, chapter, title, url) => {
    expect(getAdditionalLessonVideoResources("B1", day)).toEqual([
      expect.objectContaining({ chapter, title, url }),
    ]);
  });

  test("B1 Day 28 exposes the AI video through the shared lesson model", () => {
    const lesson = normalizeLesson({
      level: "B1",
      day: 28,
      chapter: "10.28",
      topic: "Klimafreundlich leben",
    });

    expect(lesson.resources.aiVideo).toEqual(
      expect.objectContaining({
        chapter: "10.28",
        url: "https://youtu.be/rJ3lEt3T4-4",
      }),
    );
  });
});

describe("Day 0 orientation videos", () => {
  test("B1 Day 0 uses the requested orientation video", () => {
    expect(getAdditionalLessonVideoResources("B1", 0)).toEqual([
      expect.objectContaining({
        chapter: "Tutorial",
        title: "B1 Day 0 · Orientation video",
        url: ["https://youtu.be/QMWj", "_N6ncwI"].join(""),
      }),
    ]);
  });

  test("B2 Day 0 uses the requested onboarding video", () => {
    expect(getAdditionalLessonVideoResources("B2", 0)).toEqual([
      expect.objectContaining({
        chapter: "Tutorial",
        title: "B2 Day 0 · Self-learning onboarding video",
        url: "https://youtu.be/AH2dPdqjfTo",
      }),
    ]);
  });

  test("B2 Day 0 exposes the video through the shared lesson model", () => {
    const lesson = normalizeLesson({
      level: "B2",
      day: 0,
      chapter: "Tutorial",
      topic: "B2 Day 0",
    });

    expect(lesson.resources.aiVideo).toEqual(
      expect.objectContaining({
        chapter: "Tutorial",
        url: "https://youtu.be/AH2dPdqjfTo",
      }),
    );
  });
});

describe("additional B2 AI grammar videos", () => {
  test("Day 3 uses the Kontrast und Konzession grammar video", () => {
    expect(getAdditionalLessonVideoResources("B2", 3)).toEqual([
      expect.objectContaining({
        chapter: "1.3",
        title: "B2 Day 3 · Kontrast und Konzession · AI grammar video",
        url: "https://youtu.be/cmKLSjWi4S0",
      }),
    ]);
  });

  test("the B2 Day 3 grammar video is exposed by the shared lesson model", () => {
    const lesson = normalizeLesson({
      level: "B2",
      day: 3,
      chapter: "1.3",
      title: "Öffentliches vs. Privates Leben",
    });

    expect(lesson.resources.aiVideo).toEqual(
      expect.objectContaining({
        chapter: "1.3",
        url: "https://youtu.be/cmKLSjWi4S0",
      }),
    );
  });
});

describe("additional C1 AI lesson videos", () => {
  test("Day 8 uses the requested Wohnen und Stadtentwicklung AI video", () => {
    expect(getAdditionalLessonVideoResources("C1", 8)).toEqual([
      expect.objectContaining({
        chapter: "2.3",
        title: "C1 Day 8 · Wohnen und Stadtentwicklung · AI video",
        url: "https://youtu.be/z61nrz6yFgs?si=EgP3DygzLyd9w3q1",
      }),
    ]);
  });

  test("C1 Day 8 exposes the AI video through the shared lesson model", () => {
    const lesson = normalizeLesson({
      level: "C1",
      day: 8,
      chapter: "2.3",
      title: "Wohnen und Stadtentwicklung",
    });

    expect(lesson.resources.aiVideo).toEqual(
      expect.objectContaining({
        chapter: "2.3",
        url: "https://youtu.be/z61nrz6yFgs?si=EgP3DygzLyd9w3q1",
      }),
    );
  });
});

describe("A1 AI lesson video overrides", () => {
  const dictionary = applyA1LessonVideoResourceOverrides({});

  test.each([
    [22, "A1 Day 22 · Health · AI video", "https://youtu.be/U2pns6E1_yE"],
    [23, "A1 Day 23 · Dative and Accusative Verbs · AI video", "https://youtu.be/V4RxPYSPwhg"],
    [24, "A1 Day 24 · Conjunctions · AI video", "https://youtu.be/gprBXwwAT-o"],
  ])("Day %i uses the requested AI video override", (day, title, url) => {
    expect(dictionary.A1[day].videoResources).toEqual([
      expect.objectContaining({ title, url }),
    ]);
  });
});
