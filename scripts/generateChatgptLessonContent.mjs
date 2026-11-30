import { b1Day17PublicOffice } from "../web/src/data/b1Day17PublicOffice.js";
import { getB1GoethePractice } from "../web/src/data/b1GoethePractice.js";
/**
 * Build a server-readable, answer-safe copy of canonical A1–C2 learner-facing Course Books.
 *
 * Source of truth remains web/src/data; don't add a parallel teaching curriculum.
 * No grading answer indexes, model answers, hidden teacher notes, audio transcripts,
 * student records or API keys are exported.
 *
 * This runs during Vercel's existing prebuild, and explicitly in the companion CI.
 */
import fs from "node:fs";
import { VOCAB_SOURCE_URL } from "../web/src/services/vocabService.js";
import { register } from "node:module";
import { SWAHILI_A1_PRACTICE_UNITS } from "../web/src/data/swahili/a1PracticeUnits.js";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { B2_LESSON_CONTENT_ALIGNMENT } from "../web/src/data/b2LessonContentAlignment.js";
import { getC1CanonicalTitle, getC1CanonicalGrammarTitle, getC1ContentProfile, alignC1LessonContent } from "../web/src/data/c1ContentRefresh.js";
import { C1_READING_PRACTICE } from "../web/src/data/c1ReadingPractice.js";
import { getC1AcademicDay } from "../web/src/data/c1AcademicCurriculum.js";
import { getC1Phase2Lesson } from "../web/src/data/c1Phase2Lessons.js";
import { C2_LESSON_CONTENT_ALIGNMENT } from "../web/src/data/c2LessonContentAlignment.js";
import { getC2GrammarTeaching, C2_TRANSFORMATION_FAMILIES } from "../web/src/data/c2GrammarTeaching.js";
import { getC2ExamStandard } from "../web/src/data/c2ExamStandardContent.js";
import { getC2TopicKnowledge, getC2TopicChecks } from "../web/src/data/c2TopicKnowledge.js";
import { extractC2OrderedGrammar } from "./extractC2OrderedGrammar.mjs";
import { C2_READING_PRACTICE } from "../web/src/data/c2ReadingPractice.js";
import { C2_LISTENING_PRACTICE } from "../web/src/data/c2ListeningPractice.js";
import { getC2SkillFocus, getC2DayTabs } from "../web/src/data/c2SkillCycle.js";
import { getC2WritingFormat } from "../web/src/data/c2WritingFormats.js";
import { getC2ReviewKeyPoints } from "../web/src/data/c2ReviewKeyPoints.js";
import { B2_GRAMMAR_EXPLANATIONS } from "../web/src/data/b2GrammarExplanations.js";
import { B2_TOPIC_COLLOCATIONS } from "../web/src/data/b2TopicCollocations.js";
import { B2_READING_PRACTICE } from "../web/src/data/b2ReadingPractice.js";
import { B2_LISTENING_PRACTICE } from "../web/src/data/b2ListeningPractice.js";
import { B2_WRITING_TASKS } from "../web/src/data/b2WritingTasks.js";
import { B2_REVIEW_KEY_POINTS } from "../web/src/data/b2ReviewKeyPoints.js";
import { getB2SkillFocus, getB2DayTabs } from "../web/src/data/b2SkillCycle.js";
import { B1_READING_TASKS } from "../web/src/data/b1ReadingTasks.js";
import { A1_ASSIGNMENT_ORDER, A1_ASSIGNMENT_REGISTRY } from "../web/src/data/a1AssignmentRegistry.js";
import { A1_GRAMMAR_ROUTE_ENTRIES } from "../web/src/data/a1GrammarRoutes.js";
import { A2_GRAMMAR_ROUTE_ENTRIES } from "../web/src/data/a2GrammarRoutes.js";
import { A2_READING_TASKS } from "../web/src/data/a2ReadingTasks.js";
import { A2_LISTENING_TASKS, A2_LISTENING_MODES } from "../web/src/data/a2ListeningTasks.js";
import { A2_REQUIRED_WRITING_DAYS } from "../web/src/data/a2WritingSchedule.js";
import { A2_PRESENTATION_CARDS } from "../web/src/data/a2PresentationCards.js";
import { getA2GoetheWritingTask } from "../web/src/data/a2GoetheWritingTasks.js";
import { B1_WRITING_TASKS } from "../web/src/data/b1WritingTasks.js";
import curriculumManifest from "../functions/data/curriculumManifest.js";
import { extractGrammarTeaching, grammarComponentPaths, extractC1GuidedGrammar, extractA1OriginalGrammar, extractA2OrderedGrammar, extractB1OrderedGrammar, extractB2OrderedGrammar, extractC1LiveWorkbookGrammar } from "./extractFalowenGrammar.mjs";
import { loadWorkbookSource, extractLiteralQuestions, extractLiteralParagraphs, extractA1Day3Reading } from "./extractFalowenWorkbook.mjs";

register(new URL("./chatgptCourseSourceLoader.mjs", import.meta.url));
const { getB2GrammarLesson } = await import("../web/src/data/b2GrammarLessons.js");
const { getB2ChapterOnePractice } = await import("../web/src/data/b2ChapterOnePractice.js");
const { getB2ChapterTwoPractice } = await import("../web/src/data/b2ChapterTwoPractice.js");
const { getB2ChapterThreePractice } = await import("../web/src/data/b2ChapterThreePractice.js");
const { getB2ChapterFourPractice } = await import("../web/src/data/b2ChapterFourPractice.js");
const { getB2ChapterFivePractice } = await import("../web/src/data/b2ChapterFivePractice.js");
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.join(root, "functions/data/chatgptLessonContent.generated.json");
const grammarSources = grammarComponentPaths(root);
const text = (value, length = 1500) => String(value || "").trim().slice(0, length);
const strings = (items, maximum = 20, length = 1500) =>
  (Array.isArray(items) ? items : []).slice(0, maximum).map((v) => text(v, length)).filter(Boolean);

// Explicit allowlists prevent answer keys and unpublished fields being added by future source changes.
const publicQuestions = (items) => (Array.isArray(items) ? items : []).slice(0, 12).map((item) => ({
  question: text(item?.question || item?.stem, 450),
  options: strings(item?.options, 6, 450),
})).filter((item) => item.question);



// A1 is a chapter-based course; one day may contain multiple assignments.
// Export only current tutor-marked workbooks in canonical assignment order.
// Archived records remain available in Campus for history, but must never be
// presented as additional assignments in the learner's active ChatGPT lesson.
const A1 = {};
const a1Entries = curriculumManifest.getCurriculumEntriesForLevel("A1");
for (const day of [...new Set(a1Entries.map((entry) =>
  Number(entry.day ?? entry.assignmentDay ?? entry.displayDay)).filter((n) =>
    Number.isInteger(n) && n >= 1 && n <= 50))].sort((a, b) => a - b)) {
  const source = a1Entries.filter((entry) =>
    Number(entry.day ?? entry.assignmentDay ?? entry.displayDay) === day);
  const primary = source.find((entry) => entry.submissionRequired) || source[0];
  const assignments = A1_ASSIGNMENT_ORDER
    .map((assignmentKey) => A1_ASSIGNMENT_REGISTRY[assignmentKey])
    .filter((entry) => entry && Number(entry.day) === day);
  const grammarRoutes = A1_GRAMMAR_ROUTE_ENTRIES.filter((entry) => Number(entry.day) === day);
  A1[String(day)] = {
    level: "A1", day,
    chapter: text(primary?.chapter || assignments[0]?.chapter, 20),
    title: text(primary?.title || primary?.topic || assignments[0]?.title, 230),
    topic: text(primary?.topic || primary?.title || assignments[0]?.title, 250),
    goal: text(primary?.goal || assignments[0]?.title, 650),
    grammarFocus: text(primary?.grammar_topic || primary?.grammarFocus, 320),
    skillFocus: "guided",
    campusTabs: ["Overview", "Workbook", "Music (optional)", "Submit (tutor-marked work)"],
    // This is a table of contents, not a promise the full JSX text is available.
    workbook: {
      chapters: assignments.map((entry) => ({
        chapter: text(entry.chapter, 25),
        title: text(entry.title, 240),
        assignmentId: text(entry.assignmentKey, 40),
        route: text(entry.workbookRoute, 400),
        sections: entry.sections.map((section) => text(section.label, 130)),
        tutorSubmissionRequired: true,
      })),
      source: "Falowen A1 canonical tutor-marked workbook registry",
    },
    grammar: {
      focus: text(primary?.grammar_topic || primary?.grammarFocus, 320),
      noteLinks: grammarRoutes.map((entry) => ({
        chapter: text(entry.chapter, 25), url: text(entry.route, 400),
      })),
      fullExplanationIncluded: false,
      ...(extractA1OriginalGrammar(root, day) || {}),
    },
  };
}

// The original A1 Day 1 workbook has literal text and questions. Extract only
// its learner-visible data, not its React UI, marking keys or state.
function extractA1Day1(source) {
  // A1 Day 1 keeps its literal German text inside an optional offline
  // InlineReadingTranslations wrapper. Extract only that string literal.
  const reading = source.match(/<strong>Text:<\/strong>\s*([^<]+)<\/p>/)
    || source.match(/<strong>Text:<\/strong>\s*<InlineReadingTranslations\s+text="([^"]+)"\s+level="A1"\s+day=\{1\}\s*\/>/);
  const translation = source.match(/<strong>Translation:<\/strong>\s*([^<]+)<\/p>/);
  const literal = source.match(/const questions = (\[[\s\S]*?\n\]);/);
  if (!reading || !literal) throw new Error("A1 Day 1 source reading has changed; review the exporter");
  const raw = literal[1].replace(/(\bstem|\btranslation|\boptions)\s*:/g, '"$1":')
    .replace(/,\s*([}\]])/g, "$1");
  const questions = JSON.parse(raw);
  if (questions.length !== 10 || !reading[1].startsWith("Guten Morgen! Wie geht es dir?")) {
    throw new Error("A1 Day 1 source content drifted; review the exporter");
  }
  return {
    title: "Teil 1 · Reading Text",
    paragraphs: [text(reading[1], 1900)],
    translation: text(translation?.[1], 1900),
    questions: questions.map((question) => ({
      question: text(question.stem, 350),
      translation: text(question.translation, 350),
      options: strings(question.options, 5, 250),
    })),
  };
}
const a1Day1Workbook = fs.readFileSync(
  path.join(root, "web/src/components/A1Day1GreetingsWorkbookPage.js"), "utf8"
);
if (!A1["1"]) throw new Error("Canonical A1 Day 1 lesson missing");
A1["1"].reading = extractA1Day1(a1Day1Workbook);
// Source-literal exercises from the original tutor workbooks, without answers.
if (!A1["2"] || !A1["3"]) throw new Error("A1 canonical Day 2/3 missing");
// Day 2 now has one graded workbook: alphabet, pronouns and first verbs.
// There is no published Hören task or teacher/AI video for this lesson
// pending the unified replacement. Do not export old Kapitel 0.2/1.1 tasks.
A1["2"].goal = "Spell German words and names, use personal pronouns, and form simple first-verb sentences.";
A1["2"].grammar.focus = "German alphabet and special letters Ä/Ö/Ü/ß; ich/du/er/sie/es/wir/ihr/sie/Sie; first verb forms.";
A1["2"].grammarFocus = A1["2"].grammar.focus;
A1["2"].writing = {
  chapter: "0.2",
  prompt: "Write four short German sentences: a greeting, your name, where you live, and that you learn German. Also spell your name.",
  instructions: [
    "Use the new combined Day 2 assignment A1-0.2_1.1, Teil 5. The other four sections practise letters, formality, pronouns and verb conjugation.",
    "Complete and submit all five parts in Falowen Campus. Previous A1-0.2 and A1-1.1 assignments are historical records, not current coursework.",
  ],
};
A1["3"].goal = "Practise present-tense verb conjugation and ask a few simple W-questions.";
A1["3"].grammar.focus = "Present tense with three introductory W-words (wie, wo, woher). Full W-question teaching is scheduled for Day 5.";
A1["3"].grammarFocus = A1["3"].grammar.focus;
const a1Day3 = loadWorkbookSource(path.join(root, "web/src/components/A1Day3PronounsIntroducingYourselfWorkbookPage.js"));
A1["3"].reading = extractA1Day3Reading(a1Day3);
A1["3"].listening = {
  title: "Kapitel 1.2 · Teil 3 Hören", chapter: "1.2",
  audioAvailableInCampus: true, mediaUrl: "https://youtu.be/3p-Vl1HsOok",
  questions: extractLiteralQuestions(a1Day3, "multipleChoiceQuestions", 5),
};
A1["3"].writing = {
  chapter: "1.2", prompt: "Introduce yourself in a short paragraph.",
  instructions: [
    "Include your name, where you come from, where you live and a greeting.",
    "Submit your original work through the Falowen Campus workbook A1-1.2.",
  ],
};

const A2 = {};
const a2Entries = curriculumManifest.getCurriculumEntriesForLevel("A2");
for (let day = 1; day <= 28; day += 1) {
  const entries = a2Entries.filter((entry) =>
    Number(entry.day ?? entry.assignmentDay ?? entry.displayDay) === day);
  const lesson = entries.find((entry) => entry.submissionRequired) || entries[0];
  if (!lesson) throw new Error("A2 canonical lesson missing for day " + day);
  const reading = A2_READING_TASKS[day];
  if (!reading?.text || !Array.isArray(reading.questions) || !reading.questions.length) {
    throw new Error("A2 reading passage missing for day " + day);
  }
  const listening = A2_LISTENING_TASKS[day];
  const grammarLink = A2_GRAMMAR_ROUTE_ENTRIES.find((entry) => Number(entry.day) === day);
  const writingRequired = A2_REQUIRED_WRITING_DAYS.includes(day);
  // Day 22 is now a dedicated speaking mock, not an ordinary classroom card.
  // Its protected mock is retrieved via Exams Room rather than the course exporter.
  const presentation = day === 22 ? null : A2_PRESENTATION_CARDS[day];
  const writingTask = writingRequired && day !== 22 ? getA2GoetheWritingTask(day) : null;
  if (day !== 22 && (!presentation?.centralQuestion || presentation.branches?.length !== 5 || presentation.branches.some(b=>!b.question))) {
    throw new Error("A2 original speaking card missing for day " + day);
  }
  if (writingRequired && day !== 22 && (!writingTask?.situation || writingTask.points?.length !== 3)) {
    throw new Error("A2 original writing task missing for day " + day);
  }
  const originalGrammar = { ...extractGrammarTeaching(grammarSources.A2[day]), ...extractA2OrderedGrammar(grammarSources.A2[day], day) };
  A2[String(day)] = {
    level: "A2", day, chapter: text(lesson.chapter || reading.chapter, 25),
    title: text(lesson.title || lesson.topic, 240),
    topic: text(lesson.topic || lesson.title, 240),
    goal: text(lesson.goal, 750),
    grammarFocus: text(lesson.grammar_topic || lesson.grammarFocus, 320),
    skillFocus: "lesen_hoeren",
    campusTabs: ["Grammar", "Sprechen", ...(writingRequired ? ["Schreiben"] : []),
      "Lesen", ...(listening && listening.mode !== A2_LISTENING_MODES.NONE ? ["Hören"] : []), "Submit"],
    instruction: text(lesson.instruction, 800),
    reading: {
      title: text(reading.title, 240), format: text(reading.format, 130),
      strategy: text(reading.strategy, 600), text: text(reading.text, 5500),
      questions: publicQuestions(reading.questions),
    },
    grammar: {
      focus: text(lesson.grammar_topic || lesson.grammarFocus, 320),
      notesUrl: text(grammarLink?.route || lesson.grammarPage, 450),
      ...originalGrammar,
    },
    ...(listening && listening.mode !== A2_LISTENING_MODES.NONE ? { listening: {
      task: text(listening.task, 950), mode: text(listening.mode, 50),
      audioAvailableInCampus: Boolean(listening.audioUrl || listening.audioKey),
      mediaUrl: /^https:\/\/(youtu\.be|(?:www\.)?youtube\.com)\//i.test(text(listening.audioUrl))
        ? text(listening.audioUrl, 500) : null,
      questions: publicQuestions(listening.questions),
    } } : {}),
    ...(presentation ? { speaking: {
      source: "Falowen A2 Course Book classroom presentation card",
      format: "Goethe A2 Teil 2 inspired classroom practice",
      prompt: text(presentation.centralQuestion,600),
      instruction: text(presentation.instruction,1400),
      instructionEn: text(presentation.instructionEn,1400),
      guidingQuestions: presentation.branches.map(branch=>text(branch.question,450)),
      keywords: strings(presentation.keywords,5,200),
      languageSupport: presentation.branches.map(branch=>text(branch.starter,250)).filter(Boolean),
      targetDurationSeconds: 60,
      practiceOnly: true,
      clarification: "Practise the original card as a short talk or interactive conversation. Ask the original guiding questions one at a time; wait for the learner's answer. Any newly worded follow-up must be identified as a teaching example. No model answers or official grades.",
    } } : {}),
    ...(writingTask ? { writing: {
      source: "Falowen A2 Course Book writing task",
      title: text(writingTask.title,400),
      prompt: text(writingTask.situation,1800),
      instructions: strings(writingTask.points,3,800),
      requiredInCampus: true,
      clarification: "Original writing prompt and three required points. Coach the student's own answer; official marking and submission remain in Campus.",
    } } : {}),
  };
}

// B1 Day 1's preserved reading is authored directly in the React workbook.
// Extract its *literal* paragraph and question text at build time. Fail closed
// on markup changes rather than silently sending model-generated exercises.
const firstB1Workbook = fs.readFileSync(
  path.join(root, "web/src/components/B1Day1TraumweltWorkbookPage.js"), "utf8"
);
function extractB1Day1Reading(source) {
  const section = source.match(
    /<h3 style=\{sectionTitle\}>(Traumdeutung und ihre Bedeutung)<\/h3>([\s\S]*?)<h3 style=\{sectionTitle\}>Questions<\/h3>/
  );
  if (!section) throw new Error("B1 Day 1 original Lesen section not found; review workbook markup");
  // Accept both legacy literal paragraphs and the lesson's inline glossary.
  // The glossary stores the original source as a JSON string in a JSX text prop;
  // parse that literal only. Do not evaluate JSX or derive reading content from it.
  const glossaryParagraphs = [...section[2].matchAll(
    /<p style=\{\{ margin: 0, lineHeight: 1\.7 \}\}>\s*<InlineReadingTranslations text=\{("(?:\\.|[^"\\])*")\} level="B1" day=\{1\} \/>\s*<\/p>/g
  )].map((x) => text(JSON.parse(x[1]), 2400));
  const legacyParagraphs = [...section[2].matchAll(
    /<p style=\{\{ margin: 0, lineHeight: 1\.7 \}\}>\s*([^<]+?)\s*<\/p>/g
  )].map((x) => text(x[1], 2400));
  const paragraphs = glossaryParagraphs.length ? glossaryParagraphs : legacyParagraphs;
  const literal = source.match(/const lesenQuestions = (\[[\s\S]*?\n\]);/);
  if (!literal) throw new Error("B1 Day 1 source reading questions not found");
  // Only literal arrays containing stem and options are permitted.
  const json = literal[1].replace(/(\bstem|\boptions)\s*:/g, '"$1":')
    .replace(/,\s*([}\]])/g, "$1");
  const questions = JSON.parse(json);
  if (paragraphs.length !== 5 || questions.length !== 7 ||
      !paragraphs[0].startsWith("Träume faszinieren die Menschheit") ||
      questions[0].stem !== "Was glaubten die Menschen in der Antike über Träume?") {
    throw new Error("B1 Day 1 Lesen content drifted; review extraction before publishing");
  }
  return { title: section[1], paragraphs, questions: publicQuestions(questions) };
}

const B1 = {};
const b1Entries = curriculumManifest.getCurriculumEntriesForLevel("B1");
const b1Day2 = loadWorkbookSource(path.join(root, "web/src/components/B1Day2FreundeFuersLebenWorkbookPage.js"));
const b1Day2Reading = {
  title: "Essay: Was bedeutet es, ein wahrer Freund zu sein?",
  paragraphs: extractLiteralParagraphs(b1Day2,
    "Freundschaft ist eine der wichtigsten Beziehungen", 7),
  questions: extractLiteralQuestions(b1Day2, "lesenQuestions", 7),
};
for (let day = 1; day <= 28; day += 1) {
  const lesson = b1Entries.find((x) => Number(x.day ?? x.assignmentDay) === day);
  if (!lesson) throw new Error("Missing canonical B1 lesson day " + day);
  if (day === 17 || day === 23) {
    const practice = getB1GoethePractice(day);
    const url = "/campus/course/lesson/B1/" + day + "?view=workbook";
    const publicContent = { level:"B1", day, chapter:lesson.chapter, title:practice.title,
      topic:practice.title, skillFocus:day === 17 ? "lesen_hoeren" : "sprechen",
      goal:day === 17 ? "Formulare verstehen und höflich mit Behörden kommunizieren." : "Planen, präsentieren, Rückmeldung geben und Fragen beantworten.",
      campusTabs:day === 17 ? ["Grammar","Wortschatz","Sprechen","Schreiben","Lesen","Hören"] : ["Sprechen"],
      workbook:{ chapters:[{chapter:lesson.chapter,title:practice.title,sections:day === 17
        ? ["Grammar","Wortschatz","Sprechen","Schreiben","Lesen","Hören"] : ["Teil 1","Teil 2","Teil 3"],route:url}] },
      ...day === 17 ? {
        vocabulary:{terms:b1Day17PublicOffice.vocabulary.map(({expression,meaning,example})=>({term:expression,meaning,example}))},
        grammar:{focus:b1Day17PublicOffice.grammar.focus,examples:b1Day17PublicOffice.grammar.examples, fullExplanationIncluded:true,
          orderedNotes:b1Day17PublicOffice.grammar.examples.map((value,index)=>({order:index+1,type:"paragraph",text:value})),
          questions:publicQuestions(b1Day17PublicOffice.grammar.questions)},
        speaking:b1Day17PublicOffice.speaking,
        writing:{type:b1Day17PublicOffice.writing.type,prompt:b1Day17PublicOffice.writing.prompt,
          instructions:b1Day17PublicOffice.writing.checklist},
        reading:{...b1Day17PublicOffice.reading,questions:publicQuestions(b1Day17PublicOffice.reading.questions)},
        listening:{title:b1Day17PublicOffice.listening.title,practiceUrl:url,
          questions:publicQuestions(b1Day17PublicOffice.listening.questions)},
      } : { speaking:{type:"Dreiteiliger Sprechmock",prompt:practice.tasks.map(task=>task.prompt).join(" "),
        parts:practice.tasks,practiceUrl:url} },
    };
    B1[String(day)] = publicContent;
    continue;
  }
  const task = B1_READING_TASKS[day] || null;
  const workbookReading = task?.text;
  const reading = day === 1
    ? extractB1Day1Reading(firstB1Workbook)
    : day === 2 ? b1Day2Reading
    : workbookReading && Array.isArray(workbookReading.paragraphs) &&
      Array.isArray(workbookReading.questions) && workbookReading.paragraphs.length &&
      workbookReading.questions.length
      ? {
        title: text(workbookReading.title, 250),
        paragraphs: strings(workbookReading.paragraphs, 12, 2400),
        questions: publicQuestions(workbookReading.questions),
      }
      : null;
  const writing = B1_WRITING_TASKS[day] || null;
  const originalGrammar = extractB1OrderedGrammar(root, grammarSources.B1[day], day);
  B1[String(day)] = {
    level: "B1", day,
    chapter: text(lesson.chapter || lesson.displayChapter, 20),
    title: text(lesson.title || "B1 Day " + day, 230),
    topic: text(lesson.title, 230),
    goal: text(lesson.goal, 650),
    grammarFocus: text(lesson.grammar_topic || lesson.grammarFocus, 260),
    skillFocus: "lesen_hoeren",
    campusTabs: ["Grammar", "Sprechen", "Schreiben", "Lesen", "Hören", "Submit"],
    grammar: {
      focus: text(lesson.grammar_topic || lesson.grammarFocus, 320),
      ...originalGrammar,
    },
    ...(reading ? { reading: {
      ...reading,
      instructions: text(task?.instructions, 700),
      submissionNote: text(task?.submissionNote, 500),
    }} : {}),
    ...(writing ? { writing: {
      type: "B1 Schreiben",
      prompt: text(writing.title, 700),
      instructions: [text(writing.instructions, 1600), text(writing.submissionNote, 700)].filter(Boolean),
    } } : {}),
  };
}

const B2 = {};
for (let day = 1; day <= 28; day += 1) {
  const plan = B2_LESSON_CONTENT_ALIGNMENT[day];
  if (!plan || Number(plan.day) !== day) throw new Error("Missing B2 source alignment for day " + day);
  const grammar = B2_GRAMMAR_EXPLANATIONS[day] || null;
  const collocations = B2_TOPIC_COLLOCATIONS[day] || [];
  const reading = B2_READING_PRACTICE[day] || null;
  const listening = B2_LISTENING_PRACTICE[day] || null;
  const writing = B2_WRITING_TASKS[day] || null;
  const review = B2_REVIEW_KEY_POINTS[day] || [];
  const skill = getB2SkillFocus(day);
  const tabs = getB2DayTabs(day);

  if (!grammar?.sections?.length || !collocations.length || !review.length) {
    throw new Error("Incomplete B2 student lesson material for day " + day);
  }
  const item = {
    level: "B2",
    day,
    chapter: text(plan.chapter, 20),
    title: text(plan.title, 240),
    topic: text(plan.lessonTopic, 350),
    goal: text(plan.goal, 700),
    grammarFocus: text(plan.grammar_topic, 260),
    skillFocus: skill,
    campusTabs: tabs.map((tab) => text(tab.label, 70)),
    vocabulary: collocations.slice(0, 16).map(([expression, meaning, example, preposition, caseName]) => ({
      expression: text(expression, 180),
      meaning: text(meaning, 240),
      example: text(example, 350),
      ...(preposition ? { preposition: text(preposition, 40) } : {}),
      ...(caseName ? { grammaticalCase: text(caseName, 60) } : {}),
    })),
    grammar: {
      introduction: text(grammar.introduction, 2000),
      sections: grammar.sections.slice(0, 8).map((section) => ({
        title: text(section.title, 240),
        explanation: text(section.explanation, 1500),
        formation: text(section.formation, 1000),
        commonMistake: text(section.mistake, 1000),
        example: text(section.sentence, 700),
        analysis: text(section.analysis, 1100),
      })),
      task: text(grammar.task, 1100),
      checks: publicQuestions(grammar.checks),
      ...extractB2OrderedGrammar(root, day, plan, getB2GrammarLesson(day),
        getB2ChapterOnePractice(day) || getB2ChapterTwoPractice(day) || getB2ChapterThreePractice(day) || getB2ChapterFourPractice(day) || getB2ChapterFivePractice(day)),
    },
    ...(reading ? { reading: {
      title: text(reading.title, 250),
      paragraphs: strings(reading.paragraphs, 8, 1800),
      questions: publicQuestions(reading.questions),
    } } : {}),
    ...(listening ? { listening: {
      title: text(listening.title, 250),
      audioAvailableInCampus: Boolean(listening.audioKey),
      vocabulary: (Array.isArray(listening.vocabulary) ? listening.vocabulary : []).slice(0, 14)
        .map((v) => ({ german: text(v.de, 130), english: text(v.en, 250) })),
      questions: publicQuestions(listening.questions),
      // Do NOT copy the transcript; learners should attempt Hören from audio.
    } } : {}),
    ...(writing ? { writing: {
      type: text(writing.taskType, 120),
      prompt: text(writing.lead, 1100),
      instructions: strings(writing.bullets, 8, 450),
      minimumWords: Number(writing.minimumWords) || null,
      note: text(writing.note, 1000),
    } } : {}),
    review: strings(review, 8, 900),
  };
  B2[String(day)] = item;
}


// C1 uses a self-study Course Book. Its canonical teaching, speaking and writing
// instructions come from the same content-refresh alignment used by Campus.
// The legacy reading plan supplies genuine tasks for Days 1–16, but does not
// contain reading passages or question banks; do not fabricate either.
// Resolve the same data modules selected by the current self-learning registry.
const c1RegistrySource=fs.readFileSync(path.join(root,"web/src/components/SelfLearningLessonRegistry.js"),"utf8");
const c1WorkbookSources=new Map([...c1RegistrySource.matchAll(/import c1Day(\d+)\w+ from "\.\.\/data\/selfLearningLessons\/c1\/([^"]+)";/g)].map(m=>[Number(m[1]),m[2]]));
const c1LiveLessons=new Map();
for(let day=1;day<=16;day++){
  const moduleName=c1WorkbookSources.get(day);
  if(!moduleName)throw new Error("Missing C1 live workbook registry day "+day);
  const source=await import("../web/src/data/selfLearningLessons/c1/"+moduleName+".js");
  if(Number(source.default?.day)!==day||source.default?.level!=="C1")throw new Error("Wrong C1 live workbook source day "+day);
  c1LiveLessons.set(day,alignC1LessonContent(source.default));
}
const C1 = {};
const c1Entries = curriculumManifest.getCurriculumEntriesForLevel("C1");
const c1ReadingSource = fs.readFileSync(
  path.join(root, "web/src/components/C1SelfLearningCourse.js"), "utf8"
);
// The legacy plan has Days 1–16 only. Later days are generated below from
// the canonical registry, and must not be included in this source-literal scan.
const c1LegacyPlanSource = c1ReadingSource.split("const C1_ALL_DAYS =")[0];
const c1ReadingTasks = [...c1LegacyPlanSource.matchAll(/readingTask:\s*"([^"]+)"/g)]
  .map((match) => match[1]);
if (c1ReadingTasks.length !== 16) {
  throw new Error("C1 original reading-task list changed; review exporter");
}
for (let day = 1; day <= 28; day += 1) {
  const entry = c1Entries.find((item) =>
    Number(item.day ?? item.assignmentDay ?? item.displayDay) === day);
  const profile = getC1ContentProfile(day);
  if (!entry || !profile) throw new Error("Missing canonical C1 content for day " + day);
  const title = getC1CanonicalTitle(day);
  const grammarFocus = getC1CanonicalGrammarTitle(day);
  const aligned = c1LiveLessons.get(day) || alignC1LessonContent({
    level: "C1", day, title, grammarFocus,
    grammarLesson: { explanation: [], rules: [], examples: [] },
  });
  const readingTask = c1ReadingTasks[day - 1] || null;
  const reading = C1_READING_PRACTICE[day];
  if (!reading?.text?.length || reading.text.length < 3 ||
      !reading.questions?.length) {
    throw new Error("Missing authentic C1 learner practice for day " + day);
  }
  const academic = getC1AcademicDay(day);
  const practice = getC1Phase2Lesson(day);
  if (!academic || !practice || practice.title !== academic.topic || practice.skill !== academic.skill || practice.part !== academic.part || practice.vocabulary.length !== 20) throw new Error("Missing upgraded C1 source for day " + day);
  const skillFocus = {Lesen:"lesen",Hören:"hoeren",Sprechen:"speak",Schreiben:"write"}[practice.skill];
  const practiceQuestions = (practice.questions || []).map(([question, options]) => ({question:text(question,900), options:strings(options,10,700)}));
  const practiceMeta = { title:practice.title, part:practice.part, task:text(practice.instruction,1800), source:"Falowen-authored academic Course Book practice (not an official Goethe exam)" };
  C1[String(day)] = {
    level: "C1", day,
    chapter: text(entry.chapter || entry.displayChapter, 25),
    title: text(academic.topic, 240),
    topic: text(academic.topic, 600),
    foundationTitle: text(title,240),
    goal: text(academic.task, 700),
    grammarFocus: text(practice.grammar, 300),
    skillFocus,
    examPart: practice.part,
    campusTabs: ["Learn", "Lesen", "Speak", "Write", "Finish", "Ref"],
    grammar: {
      focus: text(practice.grammar, 300),
      explanation: [text(practice.rule,1800), ...strings(aligned.grammarLesson?.explanation, 8, 1800)],
      examples: [text(academic.example,700), ...strings(aligned.grammarLesson?.examples, 8, 1400)],
      exercises: practice.grammarChecks.map(([prompt])=>({question:text(prompt,900)})),
      rules: strings(aligned.grammarLesson?.rules, 8, 950),
      task: text(aligned.grammarLesson?.miniExercise, 1200),
      fullExplanationIncluded: false,
      clarification: "Canonical C1 teaching focus and exercise; consult Campus for full original grammar notes.",
      ...extractC1LiveWorkbookGrammar(root, day, aligned, academic, practice, profile),
    },
    writing: {
      type: text(aligned.writingTaskType, 180),
      prompt: text(aligned.writingTopic, 1800),
      instructions: strings(aligned.writingPromptBullets, 6, 650),
    },
    speaking: {
      prompt: text(aligned.speakingTopic, 1600),
      guidingQuestions: strings(aligned.topicQuestions, 5, 600),
      plan: strings(aligned.speakingBuilder?.plan, 6, 800),
      languageSupport: strings(aligned.speakingBuilder?.starters, 6, 200),
      clarification: "Practise speaking in ChatGPT or Falowen Campus; no recorded speaking mark is created here.",
    },
    vocabulary: {
      terms: practice.vocabulary.map(([term,meaning])=>({term:text(term,180),meaning:text(meaning,300)})),
      phrases: strings(aligned.phrases, 12, 180),
      clarification: "All 20 German-English expressions from the upgraded C1 day.",
    },
    review: strings(profile.points, 6, 600),
    reading: {
      title: text(reading.title, 260),
      format: text(reading.format, 180),
      task: text(readingTask || "Lesen Sie den Falowen-Text und bearbeiten Sie die Verständnisfragen.", 900),
      source: "Falowen-authored C1 self-study Lesen passage (not an official Goethe exam text)",
      passageIncluded: true,
      questionsIncluded: true,
      paragraphs: strings(reading.text, 6, 2500),
      questions: publicQuestions(reading.questions),
      clarification: "New Falowen C1 practice passage and open-response questions. ChatGPT may give feedback on attempted answers; official Campus marking is separate.",
    },
    // Replace the featured skill with the actual upgraded exercise, retaining
    // the previous supplemental open reading and productive tasks on other days.
    ...(skillFocus === "lesen" ? {reading:{...practiceMeta, passageIncluded:true, questionsIncluded:true,
      paragraphs: [text(practice.text,18000)], questions:practiceQuestions}} : {}),
    ...(skillFocus === "hoeren" ? {listening:{...practiceMeta, audioAvailableInCampus:false, campusPlaybackAvailable:"device-dependent", audioMode:"Campus device-local German speech synthesis when supported; otherwise teacher read-aloud", questions:practiceQuestions,
      clarification:"Open the corresponding Campus Learn tab for playback or teacher read-aloud. The hidden listening text is not exported; never pretend to play it in ChatGPT."}} : {}),
    ...(skillFocus === "speak" ? {speaking:{...practiceMeta,prompt:text(practice.instruction,1800),guidingQuestions:strings(practice.prompts,8,900),followups:strings(practice.followups,5,800),rubric:strings(practice.rubric,8,800)}} : {}),
    ...(skillFocus === "write" ? {writing:{...practiceMeta,type:practice.part===1?"Forumsbeitrag":"Formelle Nachricht",prompt:text(practice.instruction,1800),instructions:strings(practice.prompts,8,900),targetWords:practice.part===1?230:120,rubric:strings(practice.rubric,8,800)}} : {}),
  };
}

// C2's Course Book has a rotating skill cycle, with genuine Lesen on seven
// designated days. Export the original passages and questions only on those
// days. Explicitly select permitted fields: source objects also contain
// solutions, answer indices, model texts and audio transcripts.
const C2 = {};
for (let day = 1; day <= 28; day += 1) {
  const plan = C2_LESSON_CONTENT_ALIGNMENT[day];
  if (!plan || Number(plan.day) !== day) {
    throw new Error("Missing canonical C2 alignment for day " + day);
  }
  const focus = getC2SkillFocus(day);
  const reading = C2_READING_PRACTICE[day] || null;
  const listening = C2_LISTENING_PRACTICE[day] || null;
  if (focus === "lesen" && (!reading?.text?.length || !reading.questions?.length)) {
    throw new Error("Missing actual C2 Lesen for day " + day);
  }
  const item = {
    level: "C2", day,
    chapter: text(plan.chapter, 25),
    title: text(plan.title, 240),
    topic: text(plan.topic, 600),
    goal: strings(plan.objectives, 6, 450).join(" "),
    grammarFocus: text(plan.grammarFocus, 350),
    skillFocus: focus,
    campusTabs: getC2DayTabs(day).map((tab) => text(tab.label, 70)),
    vocabulary: {
      terms: (Array.isArray(plan.vocabulary) ? plan.vocabulary : []).slice(0, 20).map((value) =>
        Array.isArray(value)
          ? { term: text(value[0], 160), meaning: text(value[1], 260) }
          : typeof value === "string"
            ? { term: text(value, 160) }
            : { term: text(value?.de || value?.term || value?.word, 160),
                meaning: text(value?.en || value?.meaning, 260) }
      ).filter((value) => value.term),
      collocations: (Array.isArray(plan.collocations) ? plan.collocations : []).slice(0, 16)
        .filter(Array.isArray).map(([expression, meaning, example]) => ({
          expression: text(expression, 180),
          meaning: text(meaning, 250),
          example: text(example, 380),
        })),
    },
    grammar: {
      focus: text(plan.grammarFocus, 350),
      usage: text(plan.grammarNotes?.usage, 1100),
      definitionDe: text(plan.grammarNotes?.definitionDe, 1400),
      supportEn: text(plan.grammarNotes?.supportEn, 1000),
      structure: text(plan.grammarNotes?.wordOrder, 1300),
      examples: strings(plan.grammarNotes?.examples, 6, 700),
      commonMistakes: strings(plan.grammarNotes?.commonMistakes, 6, 850),
      task: getC2GrammarTeaching(day)?.independentTask,
      ...extractC2OrderedGrammar(day, plan, getC2ExamStandard(day), getC2TopicKnowledge(day),
        getC2GrammarTeaching(day), getC2TopicChecks(day), focus, C2_TRANSFORMATION_FAMILIES),
    },
    review: strings(getC2ReviewKeyPoints(day), 8, 900),
    ...(focus === "lesen" && reading ? { reading: {
      title: text(reading.title, 260),
      paragraphs: strings(reading.text, 10, 2400),
      questions: publicQuestions(reading.questions),
    } } : {}),
    ...(focus === "hoeren" && listening ? { listening: {
      title: text(listening.title, 260),
      audioAvailableInCampus: Boolean(listening.audioKey),
      questions: publicQuestions(listening.questions),
    } } : {}),
    ...(focus === "speak" ? { speaking: {
      prompt: text(plan.challenge, 1400),
      perspectives: strings(plan.perspectives, 5, 800),
    } } : {}),
    ...(focus === "write" ? { writing: (() => {
      const format = getC2WritingFormat(day, plan.title);
      return {
        type: text(format.label, 160),
        prompt: text(plan.writingExercise?.prompt, 1100),
        instructions: [text(format.instruction, 1300)],
        targetWords: Number(format.targetWords) || null,
        perspectives: strings(plan.perspectives, 5, 800),
      };
    })() } : {}),
  };
  C2[String(day)] = item;
}
if (Object.values(C2).filter(entry => entry.grammar?.fullExplanationIncluded && entry.grammar?.orderedNotes?.length).length !== 28) {
  throw new Error("Insufficient original C2 grammar pages exported");
}

const grammarCoverage = Object.fromEntries(Object.entries({ A2, B1, B2, C1 }).map(([level, lessons]) => [level,
  Object.values(lessons).filter((entry) => entry.grammar?.fullExplanationIncluded).length]));
if (Object.values(A2).filter(entry => entry.grammar?.orderedNotes?.length).length !== 28 || Object.values(B1).filter(entry => entry.grammar?.orderedNotes?.length).length !== 27 || grammarCoverage.B2 !== 28 || Object.values(B2).filter(entry => entry.grammar?.orderedNotes?.length).length !== 28 || Object.values(C1).filter(entry => entry.grammar?.orderedNotes?.length).length !== 28) {
  throw new Error("Insufficient actual grammar pages exported: " + JSON.stringify(grammarCoverage));
}
// Only explicit learner-facing fields; never copy an entire workbook object.
const SWAHILI_A1 = {};
const swExamples = items => (Array.isArray(items) ? items : []).slice(0, 12)
  .map(item => ({ term: text(item?.swahili, 350), meaning: text(item?.english, 450) }))
  .filter(item => item.term);
for (const [key, unit] of Object.entries(SWAHILI_A1_PRACTICE_UNITS)) {
  const day = Number(key);
  if (!Number.isInteger(day) || day < 1 || day > 20 || Number(unit.day) !== day) continue;
  const examples = swExamples(unit.examples);
  const terms = (Array.isArray(unit.vocabulary) ? unit.vocabulary : []).slice(0,40).map(v=>({term:text(v?.sw,180),meaning:text(v?.en,260)})).filter(v=>v.term&&v.meaning);
  const questions = items => (Array.isArray(items) ? items : []).slice(0, 12)
    .map(q => ({ question: text(q?.question, 600), options: strings(q?.choices || q?.options, 6, 450) }))
    .filter(q => q.question);
  SWAHILI_A1[key] = {
    day, title: text(unit.title, 240), chapter: text(unit.chapter, 80),
    goal: text(unit.objective, 900), grammarFocus: text(unit.grammar, 450),
    grammar: { rule: text(unit.rule, 2000), examples,
      sections: (Array.isArray(unit.grammarSections) ? unit.grammarSections : []).slice(0, 10)
        .map(s => ({ title: text(s.title, 250), rule: text(s.rule, 1800), examples: swExamples(s.examples) })) },
    ...((examples.length || terms.length) ? { vocabulary: { terms, phrases: examples, clarification: "Published lesson vocabulary and examples, not the complete dictionary." } } : {}),
    ...(unit.reading?.text ? { reading: { title: text(unit.reading.title, 260),
      passage: text(unit.reading.text, 12000), questions: questions(unit.reading.questions) } } : {}),
    ...(typeof unit.speaking === "string" && unit.speaking ? { speaking: { prompt: text(unit.speaking, 1800) } } : {}),
    ...(unit.writing?.prompt ? { writing: { prompt: text(unit.writing.prompt, 1800) } } : {}),
  };
}
// Campus data modules use extensionless relative imports. Resolve only local
// JS modules during this build, without a runtime dependency or a second registry.

const { getA2B1LessonProfile } = await import("../web/src/data/a2B1LessonProfile.js");
const { getTimedAssignmentConfig, getTimedAssignmentPhase } = await import("../web/src/data/timedAssignmentConfig.js");
const { getAssignmentSubmissionWordMinimum } = await import("../web/src/utils/assignmentSubmissionWordMinimum.js");
const germanWorkbookRules = {};
for (const level of ["A2", "B1"]) {
  for (let day = 1; day <= 28; day++) {
    const profile = getA2B1LessonProfile(level, day);
    const id = profile?.assignmentKey;
    if (!id || !profile.requiredSubmissionParts?.length || profile.timer ||
        getTimedAssignmentConfig(id) || day >= getTimedAssignmentPhase(level).startDay) continue;
    // The runtime also checks the assignment ID against the live curriculum manifest.
    germanWorkbookRules[id] = { day, level,
      requiredParts: profile.requiredSubmissionParts.map(p => p.number),
      minimumWords: getAssignmentSubmissionWordMinimum({ level, chapter: id.slice(3) }) };
  }
}
const swahiliWorkbookRules = {};
for (const [key, unit] of Object.entries(SWAHILI_A1_PRACTICE_UNITS)) {
  if (unit.practiceOnly || !unit.writing?.prompt || !unit.reading?.questions?.length) continue;
  const questionRules = items => (items || []).map(q => ({
    id: text(q.id, 80), choices: strings(q.choices || q.options, 8, 450),
  }));
  const reading = questionRules(unit.reading.questions);
  const listening = questionRules(unit.listening?.questions);
  if ([...reading,...listening].some(q => !q.id) ||
      (unit.listening && !listening.length)) continue;
  swahiliWorkbookRules[key] = { day: Number(key), title: text(unit.title, 240),
    writingKey: Number(key) === 11 ? "dialogue" : "response",
    reading, listening, ...(unit.contentVersion ? { contentVersion: unit.contentVersion } : {}),
    ...(Number(key) === 4 ? { readingVersion: 2 } : {}) };
  // Supply the exact question IDs for the student's reviewed answers, but never
  // expose a recording URL, transcript or teacher key through the MCP export.
  const exported = SWAHILI_A1[key];
  if (exported?.reading) exported.reading.questions = unit.reading.questions.map(q => ({
    id: text(q.id,80), question: text(q.question,600), options: strings(q.choices || q.options,8,450),
  }));
  if (exported && listening.length) exported.listening = {
    audioAvailableInCampus: Boolean(unit.listening.audioUrlEndpoint),
    questions: unit.listening.questions.map(q => ({
      id: text(q.id,80), question: text(q.question,600), options: strings(q.choices || q.options,8,450),
    })),
  };
}
// Existing public Music assets, compiled with the course snapshot so the
// API bundle does not depend on files outside its deployed functions root.
// Keep exact recording identities internal; the MCP response projects only
// a public track link and a bounded lyric passage.
const musicJson=name=>JSON.parse(fs.readFileSync(path.join(root,"web/public/music",name),"utf8"));
const publicTracks=(name,swahili=false)=>(musicJson(name).tracks||[])
  .filter(t=>t.coursebook===true&&t.retired!==true&&(swahili||t.approved===true))
  .map(t=>({id:t.id,title:t.title,level:t.level,day:t.day,topic:t.topic,
    assignmentKey:t.assignmentKey,objectKey:t.objectKey,audioUrl:t.audioUrl,
    approved:t.approved,coursebook:true}));
const musicGerman=publicTracks("catalog.json");
const musicSwahili=publicTracks("swahili-catalog.json",true);
const musicKeys=new Set([...musicGerman,...musicSwahili].map(t=>t.objectKey));
const musicRecords=name=>({recordings:(musicJson(name).recordings||[])
  .filter(r=>musicKeys.has(r.objectKey)&&r.referenceOnly!==true&&r.transcriptionStatus!=="automatic")
  .map(r=>({objectKey:r.objectKey,lyrics:r.lyrics}))});
const musicTranslations={recordings:(musicJson("english-translations.json").recordings||[])
  .filter(r=>musicKeys.has(r.objectKey))
  .map(r=>({objectKey:r.objectKey,lines:(r.lines||[]).map(l=>({de:l.de,en:l.en}))}))};
const musicStories={byObjectKey:Object.fromEntries(Object.entries(musicJson("song-stories.json").byObjectKey||{})
  .filter(([key])=>musicKeys.has(key)).map(([key,v])=>[key,{storyDe:v.storyDe,storyEn:v.storyEn,focusDe:v.focusDe,focusEn:v.focusEn}]))};
const artifact = {
  schemaVersion: 1,
  provenance: "Learner-facing Falowen Course Book content compiled from canonical workbook and lesson sources",
  levels: { A1, A2, B1, B2, C1, C2 },
  programs: { swahili: { A1: SWAHILI_A1 } },
  vocabularySourceUrl: VOCAB_SOURCE_URL,
  musicTutor:{german:{tracks:musicGerman},swahili:{tracks:musicSwahili},approved:musicRecords("approved-recording-lyrics.json"),timings:musicRecords("timings.json"),translations:musicTranslations,stories:musicStories},
  officialWorkbookRules: { german: germanWorkbookRules, swahili: swahiliWorkbookRules },
};
const serialized = JSON.stringify(artifact, null, 2) + "\n";
if (serialized.includes('"answerIndex"') || serialized.includes('"sampleAnswer"') ||
    serialized.includes('"starterTemplate"') || serialized.includes('"transcript"')) {
  throw new Error("Private answer field leaked into student lesson export");
}
fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, serialized, "utf8");
process.stdout.write("Generated A1–C2 student lessons, C1 Lesen and original grammar teaching " + JSON.stringify(grammarCoverage) + " (" + Buffer.byteLength(serialized) + " bytes)\n");
