import { getB1LessonResourceOverride } from "./b1LessonResourceOverrides";
import { getA1TeacherVideoResources } from "./a1TeacherVideoResources";
import {
  getTeacherLectureVideoResources,
  hasTeacherLectureVideoResources,
} from "./teacherLectureVideoResources";

const normalizeLevel = (level = "") =>
  String(level || "")
    .trim()
    .toUpperCase();

export const shouldShowTeacherLectureVideo = (level, day) => {
  const normalizedLevel = normalizeLevel(level);
  if (["A2", "B1"].includes(normalizedLevel)) {
    return hasTeacherLectureVideoResources(normalizedLevel, day);
  }
  if (normalizedLevel === "A1" && Number(day) === 2) return getA1TeacherVideoResources(day).length > 0;
  return ["A1", "B2", "C1"].includes(normalizedLevel);
};

const A1_DAY0_ORIENTATION_VIDEO_RESOURCE = {
  key: "a1-day0-orientation-video",
  title: "A1 Orientation AI video",
  description:
    "Watch this A1 orientation video first, then continue with the Day 0 guide and workbook.",
  url: "https://youtu.be/PP38eObAMh8",
};

const A2_DAY0_ORIENTATION_VIDEO_RESOURCE = {
  key: "a2-day0-orientation-video",
  title: "A2 Day 0 orientation video",
  description:
    "Watch this A2 orientation video first, then continue with the Day 0 guide and workbook.",
  url: "https://youtu.be/mY0ArOMOV9Y",
};

export const LESSON_VIDEO_DICTIONARY = {
  A1: {
    0: {
      videoResources: [A1_DAY0_ORIENTATION_VIDEO_RESOURCE],
    },
    1: {
      ai_grammar_video: "https://youtu.be/jZUBwUUtzJw",
    },
    2: { videoResources: [{
      key: "a1-day2-foundations-ai-video",
      chapter: "0.2",
      title: "A1 Day 2 · German Alphabet, Personal Pronouns and First Verbs · AI video",
      description: "AI video lesson for the German alphabet, personal pronouns and basic verb conjugation.",
      url: "https://youtu.be/mjI8Zvc6cFs",
    }] },
    3: {
      videoResources: [
        {
          key: "ai-lesson-video-1-1-self-practice",
          chapter: "1.1",
          title: "Kapitel 1.1 · Personal Information and Questions · AI lesson",
          description: "Self-practice AI explanation for personal information and W-questions.",
          url: "https://youtu.be/LdCVsY-SFTg",
        },
        {
          key: "ai-grammar-video-1-2-assignment-day-3",
          chapter: "1.2",
          title: "Kapitel 1.2 · Assignment for day 3 · AI video",
          description:
            "AI video lesson for the Day 3 Kapitel 1.2 assignment on personal pronouns, present-tense verb conjugation and introducing yourself.",
          url: "https://youtu.be/_2T9Q_uUfC8",
        },
      ],
    },
    4: {
      videoResources: [
        {
          key: "ai-grammar-video-numbers-day-4",
          chapter: "2",
          title: "Kapitel 2 · Zahlen · AI video",
          description:
            "AI-generated video lesson for German numbers and number practice.",
          url: "https://youtu.be/GyhH8zPXDy4",
        },
      ],
    },
    6: {
      videoResources: [
        {
          key: "ai-grammar-video-family-hobbies-day-6",
          chapter: "2.3",
          title: "Kapitel 2.3 · Family and Hobbies · AI video",
          description:
            "English-language explanation with German practice examples for family, languages, and hobbies.",
          url: "https://youtu.be/5DJl3H3pABk",
        },
      ],
    },
    7: {
      videoResources: [
        {
          key: "ai-grammar-video-prices-preferences-day-7",
          chapter: "3",
          title: "A1 Day 7 · Asking About Prices and Preferences · AI video",
          description:
            "AI video lesson for asking about prices and expressing preferences.",
          url: "https://youtu.be/S14FmblPIRY",
        },
      ],
    },
    9: {
      videoResources: [
        {
          key: "ai-grammar-video-nominative-accusative-day-9",
          chapter: "5",
          title: "A1 Day 9 · Nominative and Accusative Cases · AI video",
          description:
            "AI video lesson for nominative and accusative cases in A1 German.",
          url: "https://youtu.be/0W1ZMXnaDxI",
        },
      ],
    },
    10: {
      videoResources: [
        {
          key: "a1-day10-possessive-articles-ai-video",
          chapter: "6",
          title: "A1 Day 10 · Objects, Colors and Possessive Articles · AI video",
          description:
            "AI video lesson for room objects, colors, and possessive articles in nominative and accusative sentences.",
          url: "https://youtu.be/m8FnTId0xpI",
        },
      ],
    },
    11: {
      videoResources: [
        {
          key: "a1-day11-understanding-time-ai-video",
          chapter: "7",
          title: "A1 Day 11 · Understanding Time · AI video",
          description:
            "AI video lesson for telling time, time expressions, parts of the day, separable verbs and daily routines in German.",
          url: "https://youtu.be/Pz1W6HoznjY",
        },
      ],
    },
    12: {
      videoResources: [
        {
          key: "a1-day12-24-hour-clock-dates-ai-video",
          chapter: "8",
          title: "A1 Day 12 · The 24 Hour Clock and Dates · AI video",
          description:
            "AI video lesson for using the 24-hour clock and dates in German.",
          url: "https://youtu.be/uj_HcFB3SHI",
        },
      ],
    },
    13: {
      videoResources: [
        {
          key: "a1-day13-numbers-time-prices-ai-video",
          chapter: "3.5",
          title: "A1 Day 13 · Revision: Numbers, Time and Prices · AI video",
          description:
            "AI video lesson for revising numbers, time and prices in German.",
          url: "https://youtu.be/_awD0Xbsj78",
        },
      ],
    },
    14: {
      ai_grammar_video: "https://youtu.be/Wkj1-TnNUxY",
    },
    15: {
      ai_grammar_video: "https://youtu.be/FLe36q-tONA",
    },
    16: {
      videoResources: [
        {
          key: "teacher-video-lecture",
          chapter: "9_10",
          title: "Teacher video lecture",
          description: "Recorded A1 video lecture for this lesson.",
          url: "https://youtu.be/1iW2E4Pw6-M",
        },
      ],
    },
    20: {
      videoResources: [
        {
          key: "a1-day20-letter-writing-ai-video",
          chapter: "12.3",
          title: "A1 Day 20 · Brief schreiben · AI video",
          description: "Learn formal and informal letter writing using Ich hoffe, es geht Ihnen/dir gut, Ich möchte, and short sentences that answer all three task points.",
          url: "https://youtu.be/gDV9-YFbzpI",
        },
      ],
    },
    21: {
      videoResources: [
        {
          key: "ai-grammar-video",
          chapter: "13",
          title: "A1 Day 21 · Wetter · AI video",
          description: "AI video lesson for talking about the weather in German.",
          url: "https://youtu.be/O5uYgPAF1s0",
        },
      ],
    },
    22: {
      videoResources: [
        {
          key: "a1-day22-health-body-parts-ai-video",
          chapter: "14.1",
          title: "A1 Day 22 · Gesundheit und Körperteile · AI video",
          description: "AI video lesson for body parts, health problems, appointments and A1 writing.",
          url: "https://youtu.be/ctPqJLYX75I",
        },
      ],
    },
  },
  A2: {
    0: {
      videoResources: [A2_DAY0_ORIENTATION_VIDEO_RESOURCE],
    },
    1: {
      ai_grammar_video: "https://youtu.be/HMEs3mEKdrk?si=VYK4VjV9Da2_AzU0",
    },
    2: {
      ai_grammar_video: "https://youtu.be/AxSh8t71Jlo?si=1tM_ouDy_JBOayP7",
    },
    3: {
      ai_grammar_video: "https://youtu.be/wV45Md6nSgY",
    },
    4: {
      ai_grammar_video: "https://youtu.be/U14gkjld0ys",
    },
    5: {
      ai_grammar_video: "https://youtu.be/8605_yumfoM",
    },
    6: {
      ai_grammar_video: "https://youtu.be/eP4NeBmmZF8",
    },
    7: {
      ai_grammar_video: "https://youtu.be/1AXFec1Dcvg?si=gEWf7Et9qi9sHLW-",
    },
    8: {
      ai_grammar_video: "https://youtu.be/jXc0Krx6EpQ",
    },
    9: {
      ai_grammar_video: "https://youtu.be/8Eqzb0rK-Cc",
    },
    10: {
      ai_grammar_video: "https://youtu.be/Jgrhl9m89ME",
    },
    11: {
      ai_grammar_video: "https://youtu.be/-mcgpnwRQRo",
    },
    12: {
      ai_grammar_video: "https://youtu.be/qPZ44s10O04?si=aH8lpbNzy5TZmaEj",
    },
    13: {
      ai_grammar_video: "https://youtu.be/TtIjTf0qBOo",
    },
    14: {
      ai_grammar_video: "https://youtu.be/qWy7yMgwmvQ",
    },
    15: {
      ai_grammar_video: "https://youtu.be/274w4offV2I",
    },
    16: {
      videoResources: [
        {
          key: "a2-day16-ai-grammar-video",
          chapter: "6.16",
          title: "AI grammar video",
          description: "Step-by-step grammar explanation for revision and self-study.",
          url: "https://youtu.be/T6mzHhKLMwk",
        },
      ],
    },
    17: {
      ai_grammar_video: "https://youtu.be/8xybaJbs89I",
    },
    18: {
      ai_grammar_video: "https://youtu.be/jdhvRlRMiIc",
    },
    19: {
      ai_grammar_video: "https://youtu.be/aL_CJ75l11s?si=mQTO5LEU3SsOj5xe",
    },
    20: {
      ai_grammar_video: "https://youtu.be/P_ruQxHKzPg",
    },
    21: {
      ai_grammar_video: "https://youtu.be/iLnCuTEoWec",
    },
    22: {
      ai_grammar_video: "https://youtu.be/xwOKasZ7nsU?si=oUw6qXJQR6tMyKH4",
    },
    23: {
      ai_grammar_video: "https://youtu.be/x_zEONfBhQQ",
    },
    24: {
      ai_grammar_video: "https://youtu.be/J06a4gccQJg",
    },
    25: {
      ai_grammar_video: "https://youtu.be/0wi37VWPEHE",
    },
    26: {
      ai_grammar_video: "https://youtu.be/qWy7yMgwmvQ",
    },
    27: {
      ai_grammar_video: "https://youtu.be/5vmLAg1aWq8",
    },
    28: {
      ai_grammar_video: "https://www.youtube.com/watch?v=1iW2E4Pw6-M",
    },
  },
  B1: {
    1: {
      ai_grammar_video: getB1LessonResourceOverride(1).aiVideo,
    },
    4: {
      ai_grammar_video: "https://youtu.be/i_p0a0Smp6k",
    },
  },
  B2: {},
  C1: {},
};

const pickFirst = (...values) =>
  values.find((value) => typeof value === "string" && value.trim())?.trim() ||
  "";

const uniqueVideoResources = (...groups) => {
  const seen = new Set();
  return groups
    .flat()
    .filter(Boolean)
    .filter((resource) => {
      const key = resource.url;
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
};

const genericLessonVideoResource = (source = {}, level = "") => {
  const url = pickFirst(
    source.video,
    source.youtube_link,
    source.tutorial_video_url,
  );
  if (!url) return null;

  const normalizedLevel = normalizeLevel(level);
  if (normalizedLevel === "A1") {
    return {
      key: "teacher-lecture-video",
      chapter: source.chapter || null,
      title: "Teacher lecture video",
      description:
        "Recorded A1 tutor lecture for this lesson. Watch this first, then use the AI grammar explainer for revision.",
      url,
    };
  }

  return {
    key: "lesson-listening-video",
    chapter: source.chapter || null,
    title: "Lesson / Hören video",
    description:
      "Video or listening resource for the lesson. This is not a teacher lecture, so it remains visible for Lesen & Hören / Teil 4.",
    url,
  };
};

export const normalizeVideoResources = (source = {}) => {
  if (!source || typeof source !== "object") return [];

  const explicitResources =
    source.videoResources || source.video_resources || source.videos;
  if (Array.isArray(explicitResources)) {
    return explicitResources
      .map((resource, index) => {
        if (typeof resource === "string") {
          return {
            key: `lesson-video-${index + 1}`,
            chapter: source.chapter || null,
            title: "Lesson / Hören video",
            description:
              "Watch this video before you continue with the grammar and workbook.",
            url: resource,
          };
        }

        const url = pickFirst(
          resource?.url,
          resource?.href,
          resource?.youtube_link,
          resource?.video,
        );
        if (!url) return null;

        return {
          key: resource?.key || `lesson-video-${index + 1}`,
          chapter: resource?.chapter || source.chapter || null,
          title:
            resource?.title ||
            "Lesson / Hören video",
          description:
            resource?.description ||
            "Watch this video before you continue with the grammar and workbook.",
          url,
        };
      })
      .filter(Boolean);
  }

  const teacherUrl = pickFirst(
    source.teacher_video,
    source.teacherVideo,
    source.teacher_lecture_url,
    source.teacherLectureUrl,
    source.teacher_explanation_url,
    source.teacherExplanationUrl,
  );
  const aiGrammarUrl = pickFirst(
    source.ai_grammar_video,
    source.aiGrammarVideo,
    source.ai_grammar_video_url,
    source.aiGrammarVideoUrl,
    source.ai_video,
    source.aiVideo,
  );

  return [
    teacherUrl
      ? {
          key: "teacher-explanation",
          chapter: source.chapter || null,
          title: "Teacher explanation",
          description: "Recorded class explanation from the teacher.",
          url: teacherUrl,
        }
      : null,
    aiGrammarUrl
      ? {
          key: "ai-grammar-video",
          chapter: source.chapter || null,
          title: "AI grammar video",
          description:
            "Step-by-step grammar explanation for revision and self-study.",
          url: aiGrammarUrl,
        }
      : null,
  ].filter(Boolean);
};

const isTeacherVideoResource = (resource = {}) => {
  const label = `${resource.key || ""} ${resource.title || ""}`.toLowerCase();
  return label.includes("teacher") || label.includes("tutor lecture");
};

const toResourceArray = (value) =>
  Array.isArray(value) ? value : value ? [value] : [];

const lessonResourceEntries = (entry = {}) => {
  const nestedResources = [
    ...toResourceArray(entry?.schreiben_sprechen),
    ...toResourceArray(entry?.lesen_hören),
  ].filter(Boolean);

  if (!nestedResources.length) return [entry];
  return nestedResources.map((resource) => ({
    ...resource,
    chapter: resource?.chapter || entry?.chapter || null,
  }));
};

const sortVideoResourcesByLessonOrder = (resources = [], entries = []) => {
  const chapterOrder = new Map();
  entries.forEach((entry, index) => {
    const chapter = String(entry?.chapter || "").trim();
    if (chapter && !chapterOrder.has(chapter)) chapterOrder.set(chapter, index);
  });

  const typeRank = (resource = {}) => (isTeacherVideoResource(resource) ? 0 : 1);
  const chapterRank = (resource = {}) => {
    const chapter = String(resource.chapter || "").trim();
    return chapterOrder.has(chapter) ? chapterOrder.get(chapter) : 999;
  };

  return [...resources].sort(
    (a, b) =>
      chapterRank(a) - chapterRank(b) || typeRank(a) - typeRank(b),
  );
};

export const getLessonVideoResources = (level, day, entry = {}) => {
  const normalizedLevel = normalizeLevel(level);
  const dayKey = String(Number(day || entry?.day || entry?.assignmentDay || 0));

  const showTeacherVideos = shouldShowTeacherLectureVideo(normalizedLevel, dayKey) && dayKey !== "0";
  const dictionaryEntry =
    LESSON_VIDEO_DICTIONARY[normalizedLevel]?.[dayKey] || {};
  const entries = lessonResourceEntries(entry);

  const configuredTeacherVideos = normalizedLevel === "A1"
    ? getA1TeacherVideoResources(dayKey)
    : getTeacherLectureVideoResources(normalizedLevel, dayKey);
  // Day 2 has one canonical chapter; ignore retired media from old schedule entries.
  if (normalizedLevel === "A1" && dayKey === "2") {
    return uniqueVideoResources(configuredTeacherVideos, normalizeVideoResources(dictionaryEntry).filter(resource => resource.key === "a1-day2-foundations-ai-video"));
  }
  const explicitResources = entries.flatMap((resource) =>
    normalizeVideoResources(resource),
  );
  const genericLessonVideos = entries
    .map((resource) => genericLessonVideoResource(resource, normalizedLevel))
    .filter(Boolean);
  const dictionaryResources = normalizeVideoResources(dictionaryEntry);
  const dictionaryHasTeacherVideo = dictionaryResources.some(isTeacherVideoResource);
  const fallbackGenericLessonVideos = dictionaryHasTeacherVideo
    ? genericLessonVideos.filter((resource) => !isTeacherVideoResource(resource))
    : genericLessonVideos;
  const isSupersededTeacherResource = (resource) =>
    isTeacherVideoResource(resource) && configuredTeacherVideos.some(
      (teacher) => String(teacher.chapter || "") === String(resource.chapter || ""),
    );
  const allResources = uniqueVideoResources(
    configuredTeacherVideos,
    fallbackGenericLessonVideos.filter((resource) => !isSupersededTeacherResource(resource)),
    explicitResources.filter((resource) => !isSupersededTeacherResource(resource)),
    dictionaryResources.filter((resource) => !isSupersededTeacherResource(resource)),
  );
  const visibleResources = showTeacherVideos
    ? allResources
    : allResources.filter((resource) => !isTeacherVideoResource(resource));

  return sortVideoResourcesByLessonOrder(visibleResources, entries);
};
// Shared by the Day 2 Radio handoff and unified workbook. The former 0.2/1.1
// lectures must not return from legacy schedule resources.
export const getA1Day2UnifiedAiVideo = () =>
  getLessonVideoResources("A1", 2).find(resource => resource.key === "a1-day2-foundations-ai-video") || null;
