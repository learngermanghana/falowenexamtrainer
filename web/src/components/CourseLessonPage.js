import B1GoethePractice from "./B1GoethePractice";
import React, { useEffect, useRef } from "react";
import { useLocation, useParams, Navigate } from "react-router-dom";
import B1Day1TraumweltWorkbookPage from "./B1Day1TraumweltWorkbookPage";
import B1Day1TraumweltGrammarNotesPage from "./B1Day1TraumweltGrammarNotesPage";
import B1Day2FreundeFuersLebenWorkbookPage from "./B1Day2FreundeFuersLebenWorkbookPage";
import B1Day2FreundeFuersLebenGrammarNotesPage from "./B1Day2FreundeFuersLebenGrammarNotesPage";
import B1Day3ErfolgsgeschichtenWorkbookPage from "./B1Day3ErfolgsgeschichtenWorkbookPage";
import B1Day3ErfolgsgeschichtenGrammarNotesPage from "./B1Day3ErfolgsgeschichtenGrammarNotesPage";
import B1Day4WohnungSuchenWorkbookPage from "./B1Day4WohnungSuchenWorkbookPage";
import B1Day4WohnungSuchenGrammarNotesPage from "./B1Day4WohnungSuchenGrammarNotesPage";
import B1Day5BesichtigungsterminWorkbookPage from "./B1Day5BesichtigungsterminWorkbookPage";
import B1Day5BesichtigungsterminGrammarNotesPage from "./B1Day5BesichtigungsterminGrammarNotesPage";
import B1Day6StadtOderLandWorkbookPage from "./B1Day6StadtOderLandWorkbookPage";
import B1Day6StadtOderLandGrammarNotesPage from "./B1Day6StadtOderLandGrammarNotesPage";
import B1Day7FastFoodHausmannskostWorkbookPage from "./B1Day7FastFoodHausmannskostWorkbookPage";
import B1Day7FastFoodHausmannskostGrammarNotesPage from "./B1Day7FastFoodHausmannskostGrammarNotesPage";
import B1Day8AllesFuerDieGesundheitWorkbookPage from "./B1Day8AllesFuerDieGesundheitWorkbookPage";
import B1Day8AllesFuerDieGesundheitGrammarNotesPage from "./B1Day8AllesFuerDieGesundheitGrammarNotesPage";
import B1Day9WorkLifeBalanceWorkbookPage from "./B1Day9WorkLifeBalanceWorkbookPage";
import B1Day9WorkLifeBalanceGrammarNotesPage from "./B1Day9WorkLifeBalanceGrammarNotesPage";
import B1Day10DigitaleAuszeitWorkbookPage from "./B1Day10DigitaleAuszeitWorkbookPage";
import B1Day10DigitaleAuszeitGrammarNotesPage from "./B1Day10DigitaleAuszeitGrammarNotesPage";
import B1Day11TeamspieleWorkbookPage from "./B1Day11TeamspieleWorkbookPage";
import B1Day11TeamspieleGrammarNotesPage from "./B1Day11TeamspieleGrammarNotesPage";
import B1Day12AbenteuerInDerNaturWorkbookPage from "./B1Day12AbenteuerInDerNaturWorkbookPage";
import B1Day12AbenteuerInDerNaturGrammarNotesPage from "./B1Day12AbenteuerInDerNaturGrammarNotesPage";
import B1Day13EigeneFilmkritikWorkbookPage from "./B1Day13EigeneFilmkritikWorkbookPage";
import B1Day13EigeneFilmkritikGrammarNotesPage from "./B1Day13EigeneFilmkritikGrammarNotesPage";
import B1Day14TraditionellesDigitalesLernenWorkbookPage from "./B1Day14TraditionellesDigitalesLernenWorkbookPage";
import B1Day14TraditionellesDigitalesLernenGrammarNotesPage from "./B1Day14TraditionellesDigitalesLernenGrammarNotesPage";
import B1Day15MedienHomeofficeWorkbookPage from "./B1Day15MedienHomeofficeWorkbookPage";
import B1Day15MedienHomeofficeGrammarNotesPage from "./B1Day15MedienHomeofficeGrammarNotesPage";
import B1Day16PruefungsangstStressbewaeltigungWorkbookPage from "./B1Day16PruefungsangstStressbewaeltigungWorkbookPage";
import B1Day16PruefungsangstStressbewaeltigungGrammarNotesPage from "./B1Day16PruefungsangstStressbewaeltigungGrammarNotesPage";
import B1Day17WieLerntManAmBestenWorkbookPage from "./B1Day17WieLerntManAmBestenWorkbookPage";
import B1Day17WieLerntManAmBestenGrammarNotesPage from "./B1Day17WieLerntManAmBestenGrammarNotesPage";
import B1Day18WegeZumWunschberufWorkbookPage from "./B1Day18WegeZumWunschberufWorkbookPage";
import B1Day18WegeZumWunschberufGrammarNotesPage from "./B1Day18WegeZumWunschberufGrammarNotesPage";
import B1Day19VorstellungsgespraechWorkbookPage from "./B1Day19VorstellungsgespraechWorkbookPage";
import B1Day20BerufKennenWorkbookPage from "./B1Day20BerufKennenWorkbookPage";
import B1Day20BerufKennenGrammarNotesPage from "./B1Day20BerufKennenGrammarNotesPage";
import B1Day21LebensformenHeuteWorkbookPage from "./B1Day21LebensformenHeuteWorkbookPage";
import B1Day22BeziehungWichtigWorkbookPage from "./B1Day22BeziehungWichtigWorkbookPage";
import B1Day22BeziehungWichtigGrammarNotesPage from "./B1Day22BeziehungWichtigGrammarNotesPage";
import B1Day23ErstesDateWorkbookPage from "./B1Day23ErstesDateWorkbookPage";
import A2Day22DieWochePlanungWorkbookPage from "./A2Day22DieWochePlanungWorkbookPage";
import B1Day23ErstesDateGrammarNotesPage from "./B1Day23ErstesDateGrammarNotesPage";
import B1Day24KonsumNachhaltigkeitWorkbookPage from "./B1Day24KonsumNachhaltigkeitWorkbookPage";
import B1Day24KonsumNachhaltigkeitGrammarNotesPage from "./B1Day24KonsumNachhaltigkeitGrammarNotesPage";
import B1Day25OnlineShoppingRightsRisksWorkbookPage from "./B1Day25OnlineShoppingRightsRisksWorkbookPage";
import B1Day25OnlineShoppingRightsRisksGrammarNotesPage from "./B1Day25OnlineShoppingRightsRisksGrammarNotesPage";
import B1Day26ReiseproblemeLoesungenWorkbookPage from "./B1Day26ReiseproblemeLoesungenWorkbookPage";
import B1Day26ReiseproblemeGrammarNotesPage from "./B1Day26ReiseproblemeGrammarNotesPage";
import B1Day27UmweltfreundlichAlltagWorkbookPage from "./B1Day27UmweltfreundlichAlltagWorkbookPage";
import B1Day27UmweltfreundlichAlltagGrammarNotesPage from "./B1Day27UmweltfreundlichAlltagGrammarNotesPage";
import B1Day28KlimafreundlichLebenWorkbookPage from "./B1Day28KlimafreundlichLebenWorkbookPage";
import B1Day28KlimafreundlichLebenGrammarNotesPage from "./B1Day28KlimafreundlichLebenGrammarNotesPage";
import B1Day21LebensformenHeuteGrammarNotesPage from "./B1Day21LebensformenHeuteGrammarNotesPage";
import B1Day19VorstellungsgespraechGrammarNotesPage from "./B1Day19VorstellungsgespraechGrammarNotesPage";
import RadioFirstWorkbookGate from "./RadioFirstWorkbookGate";
import B1StudyMaterialLayout from "./B1StudyMaterialLayout";
import { applyA1GrammarRouteToLesson, getA1GrammarRoute } from "../data/a1GrammarRoutes";
import { getA1RadioResource } from "../data/a1RadioResources";
import { applyA2GrammarRouteToLesson } from "../data/a2GrammarRoutes";
import { applyB1LessonResourceOverride } from "../data/b1LessonResourceOverrides";
import { courseSchedules } from "../data/courseSchedule";
import { getConfiguredInAppWorkbookRoute, getConfiguredInAppWorkbookResourceRoute } from "../data/inAppWorkbookRoutes";
import CourseLessonPageLegacy, { LessonResourcesHub } from "./CourseLessonPageLegacy";
import { mergeLessonSearchIntoRoute, normalizeA2B1SectionView } from "../utils/lessonSectionDeepLinks";
import { resolveB1LessonSectionRoute } from "../utils/b1LessonSectionRoute";
import {
  getPublicFunnelContext,
  trackPublicFunnelEvent,
} from "../lib/publicFunnelTracking";
export { LessonResourcesHub };

const A1_DAY_3_TITLE = "German Subject Pronouns, Verb Conjugation and Introducing Yourself";
const A1_DAY_3_ASSIGNMENT_ID = "A1-1.2";
const A1_DAY_5_TITLE = "Personal Information, Articles, Adjectives and W-Questions";
const A1_DAY_17_ASSIGNMENT_ID = "A1-11";
const A1_DAY_17_WORKBOOK_ROUTE = "/campus/course/a1-day-17-instructions-and-directions-kapitel-11-workbook";
const A1_DAY_17_GRAMMAR_ROUTE = "/campus/course/directions-imperative-11";
const B1_DAY_11_ASSIGNMENT_ID = "B1-4.11";
const B1_DAY_11_WORKBOOK_ROUTE = "/campus/course/lesson/B1/11?view=workbook";
const B1_DAY_11_GRAMMAR_ROUTE = "/campus/course/lesson/B1/11?view=grammar";
const FIRST_LESSON_TRACKED_KEY = "falowen:public-funnel-first-lesson";
const B1_DAY5_DRIVE_FILE_ID = "1BhpLaVrqLIgLkD9OVwsHhedjBwLTPet9";
const B1_DAY5_YOUTUBE_ID = "x7tUQjxt5uI";
const toArray = (value) => (Array.isArray(value) ? value : value ? [value] : []);

const B1_WORKBOOK_PAGES = {
  1: B1Day1TraumweltWorkbookPage,
  2: B1Day2FreundeFuersLebenWorkbookPage,
  3: B1Day3ErfolgsgeschichtenWorkbookPage,
  4: B1Day4WohnungSuchenWorkbookPage,
  5: B1Day5BesichtigungsterminWorkbookPage,
  6: B1Day6StadtOderLandWorkbookPage,
  7: B1Day7FastFoodHausmannskostWorkbookPage,
  8: B1Day8AllesFuerDieGesundheitWorkbookPage,
  9: B1Day9WorkLifeBalanceWorkbookPage,
  10: B1Day10DigitaleAuszeitWorkbookPage,
  11: B1Day11TeamspieleWorkbookPage,
  12: B1Day12AbenteuerInDerNaturWorkbookPage,
  13: B1Day13EigeneFilmkritikWorkbookPage,
  14: B1Day14TraditionellesDigitalesLernenWorkbookPage,
  15: B1Day15MedienHomeofficeWorkbookPage,
  16: B1Day16PruefungsangstStressbewaeltigungWorkbookPage,
  17: B1Day17WieLerntManAmBestenWorkbookPage,
  18: B1Day18WegeZumWunschberufWorkbookPage,
  19: B1Day19VorstellungsgespraechWorkbookPage,
  20: B1Day20BerufKennenWorkbookPage,
  21: B1Day21LebensformenHeuteWorkbookPage,
  22: B1Day22BeziehungWichtigWorkbookPage,
  23: B1Day23ErstesDateWorkbookPage,
  24: B1Day24KonsumNachhaltigkeitWorkbookPage,
  25: B1Day25OnlineShoppingRightsRisksWorkbookPage,
  26: B1Day26ReiseproblemeLoesungenWorkbookPage,
  27: B1Day27UmweltfreundlichAlltagWorkbookPage,
  28: B1Day28KlimafreundlichLebenWorkbookPage,
};

const B1_GRAMMAR_PAGES = {
  1: B1Day1TraumweltGrammarNotesPage,
  2: B1Day2FreundeFuersLebenGrammarNotesPage,
  3: B1Day3ErfolgsgeschichtenGrammarNotesPage,
  4: B1Day4WohnungSuchenGrammarNotesPage,
  5: B1Day5BesichtigungsterminGrammarNotesPage,
  6: B1Day6StadtOderLandGrammarNotesPage,
  7: B1Day7FastFoodHausmannskostGrammarNotesPage,
  8: B1Day8AllesFuerDieGesundheitGrammarNotesPage,
  9: B1Day9WorkLifeBalanceGrammarNotesPage,
  10: B1Day10DigitaleAuszeitGrammarNotesPage,
  11: B1Day11TeamspieleGrammarNotesPage,
  12: B1Day12AbenteuerInDerNaturGrammarNotesPage,
  13: B1Day13EigeneFilmkritikGrammarNotesPage,
  14: B1Day14TraditionellesDigitalesLernenGrammarNotesPage,
  15: B1Day15MedienHomeofficeGrammarNotesPage,
  16: B1Day16PruefungsangstStressbewaeltigungGrammarNotesPage,
  17: B1Day17WieLerntManAmBestenGrammarNotesPage,
  18: B1Day18WegeZumWunschberufGrammarNotesPage,
  19: B1Day19VorstellungsgespraechGrammarNotesPage,
  20: B1Day20BerufKennenGrammarNotesPage,
  21: B1Day21LebensformenHeuteGrammarNotesPage,
  22: B1Day22BeziehungWichtigGrammarNotesPage,
  23: B1Day23ErstesDateGrammarNotesPage,
  24: B1Day24KonsumNachhaltigkeitGrammarNotesPage,
  25: B1Day25OnlineShoppingRightsRisksGrammarNotesPage,
  26: B1Day26ReiseproblemeGrammarNotesPage,
  27: B1Day27UmweltfreundlichAlltagGrammarNotesPage,
  28: B1Day28KlimafreundlichLebenGrammarNotesPage,
};

const B1_WORKBOOK_CHAPTER_LINKS = {
  12: "4.12",
  13: "4.13",
  14: "5.14",
  15: "5.15",
  16: "5.16",
  17: "5.17",
  18: "6.18",
  26: "9.26",
  27: "10.27",
  28: "10.28",
};

const decorateA1Day3Lesson = (lesson) => {
  if (!lesson || Number(lesson.day) !== 3) return;

  lesson.topic = A1_DAY_3_TITLE;
  lesson.grammar_topic = A1_DAY_3_TITLE;
  lesson.goal =
    "Learn all German subject pronouns, conjugate useful everyday verbs, distinguish informal and formal forms of you, and introduce yourself in German.";
  lesson.instruction =
    "Start with Kapitel 1.1 Self-practice. Use the workbook and videos to practise, then check your own work. Do not submit Kapitel 1.1. After that, complete Kapitel 1.2 Assignment under Lesen & Hören and submit only Kapitel 1.2 for tutor marking.";
  lesson.assignment = true;
  lesson.assignmentId = A1_DAY_3_ASSIGNMENT_ID;
  lesson.assignment_id = A1_DAY_3_ASSIGNMENT_ID;
  lesson.canonicalAssignmentId = A1_DAY_3_ASSIGNMENT_ID;

  const practice = toArray(lesson.schreiben_sprechen).find(
    (resource) => String(resource.chapter) === "1.1"
  );
  if (practice) {
    practice.assignment = false;
    practice.resourceRole = "selfPractice";
  }

  const assignment = toArray(lesson.lesen_hören).find(
    (resource) => String(resource.chapter) === "1.2"
  );
  if (assignment) {
    assignment.assignment = true;
    assignment.assignmentId = A1_DAY_3_ASSIGNMENT_ID;
    assignment.assignment_id = A1_DAY_3_ASSIGNMENT_ID;
    assignment.canonicalAssignmentId = A1_DAY_3_ASSIGNMENT_ID;
    assignment.resourceRole = "assignment";
  }
};

const decorateA1Day5Lesson = (lesson) => {
  if (!lesson || Number(lesson.day) !== 5) return;

  lesson.topic = A1_DAY_5_TITLE;
  lesson.grammar_topic = null;
  lesson.goal =
    "Use articles, adjectives, personal information and W-questions through guided self-practice.";
  lesson.instruction =
    "Complete the self-practice workbook and use the answer guides for self-check. This lesson has no separate grammar-notes resource and no assignment submission.";
  lesson.assignment = false;
  lesson.grammarbook_link = null;
  lesson.grammar_link = null;
  lesson.grammarPage = null;

  [...toArray(lesson.schreiben_sprechen), ...toArray(lesson.lesen_hören)].forEach((resource) => {
    if (!resource || typeof resource !== "object") return;
    resource.assignment = false;
    resource.resourceRole = "selfPractice";
    resource.grammarbook_link = null;
    resource.grammar_link = null;
    resource.grammarPage = null;
  });
};

const decorateA1Day17Lesson = (lesson) => {
  if (!lesson || Number(lesson.day) !== 17) return;

  lesson.assignment = true;
  lesson.assignmentId = A1_DAY_17_ASSIGNMENT_ID;
  lesson.assignment_id = A1_DAY_17_ASSIGNMENT_ID;
  lesson.canonicalAssignmentId = A1_DAY_17_ASSIGNMENT_ID;
  lesson.instruction =
    "Open the in-app Kapitel 11 workbook, complete all Lesen, Hören and Schreiben tasks, then use the Submit tab to send your final answers for tutor marking.";

  let assignment = Array.isArray(lesson.lesen_hören)
    ? lesson.lesen_hören.find((resource) => String(resource?.chapter || "11") === "11")
    : lesson.lesen_hören;

  if (!assignment) {
    assignment = {};
    lesson.lesen_hören = assignment;
  }

  assignment.chapter = "11";
  assignment.assignment = true;
  assignment.assignmentId = A1_DAY_17_ASSIGNMENT_ID;
  assignment.assignment_id = A1_DAY_17_ASSIGNMENT_ID;
  assignment.canonicalAssignmentId = A1_DAY_17_ASSIGNMENT_ID;
  assignment.resourceRole = "assignment";
  assignment.grammarbook_link = A1_DAY_17_GRAMMAR_ROUTE;
  assignment.workbook_link = A1_DAY_17_WORKBOOK_ROUTE;
};

const decorateB1Day11Lesson = (lesson) => {
  if (!lesson || Number(lesson.day) !== 11) return;

  lesson.topic = "Teamspiele und kooperative Aktivitäten";
  lesson.chapter = "4.11";
  lesson.grammar_topic =
    "Reziproke Ausdrücke für Teamarbeit: einander, miteinander, füreinander, voneinander, aufeinander und gegeneinander";
  lesson.goal =
    "Über Teamspiele, Zusammenarbeit, Konflikte und kooperative Aktivitäten sprechen und gegenseitige Handlungen klar ausdrücken.";
  lesson.instruction =
    "Lies zuerst die in-app Grammatiknotizen zu reziproken Ausdrücken. Bearbeite danach Teil 1 bis Teil 4 im Workbook. Teil 1 ist Gruppenpraxis; sende Schreiben, Lesen und Hören über den Submit-Tab.";
  lesson.assignment = true;
  lesson.assignmentId = B1_DAY_11_ASSIGNMENT_ID;
  lesson.assignment_id = B1_DAY_11_ASSIGNMENT_ID;
  lesson.canonicalAssignmentId = B1_DAY_11_ASSIGNMENT_ID;
  lesson.grammarbook_link = B1_DAY_11_GRAMMAR_ROUTE;
  lesson.grammar_link = B1_DAY_11_GRAMMAR_ROUTE;
  lesson.grammarPage = B1_DAY_11_GRAMMAR_ROUTE;
  lesson.workbook_link = B1_DAY_11_WORKBOOK_ROUTE;
  lesson.workbookRoute = B1_DAY_11_WORKBOOK_ROUTE;

  let assignment = Array.isArray(lesson.lesen_hören)
    ? lesson.lesen_hören.find((resource) => String(resource?.chapter || "4.11") === "4.11")
    : lesson.lesen_hören;

  if (!assignment) {
    assignment = {};
    lesson.lesen_hören = assignment;
  }

  assignment.chapter = "4.11";
  assignment.assignment = true;
  assignment.assignmentId = B1_DAY_11_ASSIGNMENT_ID;
  assignment.assignment_id = B1_DAY_11_ASSIGNMENT_ID;
  assignment.canonicalAssignmentId = B1_DAY_11_ASSIGNMENT_ID;
  assignment.resourceRole = "assignment";
  assignment.grammarbook_link = B1_DAY_11_GRAMMAR_ROUTE;
  assignment.grammar_link = B1_DAY_11_GRAMMAR_ROUTE;
  assignment.grammarPage = B1_DAY_11_GRAMMAR_ROUTE;
  assignment.workbook_link = B1_DAY_11_WORKBOOK_ROUTE;
  assignment.workbookRoute = B1_DAY_11_WORKBOOK_ROUTE;
};

const syncA2LessonFromSchedule = (lesson, day) => {
  if (!lesson) return;
  const canonicalLesson = (courseSchedules.A2 || []).find(
    (entry) => Number(entry?.day) === Number(day)
  );
  if (!canonicalLesson) {
    applyA2GrammarRouteToLesson(lesson, day);
    return;
  }

  Object.assign(lesson, canonicalLesson);
  applyA2GrammarRouteToLesson(lesson, day);
};

const scheduleDay3 = (courseSchedules.A1 || []).find((entry) => Number(entry.day) === 3);
const scheduleDay5 = (courseSchedules.A1 || []).find((entry) => Number(entry.day) === 5);
const scheduleDay17 = (courseSchedules.A1 || []).find((entry) => Number(entry.day) === 17);
const scheduleB1Day11 = (courseSchedules.B1 || []).find((entry) => Number(entry.day) === 11);
(courseSchedules.A1 || []).forEach((entry) => applyA1GrammarRouteToLesson(entry, entry?.day));
(courseSchedules.A2 || []).forEach((entry) => applyA2GrammarRouteToLesson(entry, entry?.day));
(courseSchedules.B1 || []).forEach((entry) => applyB1LessonResourceOverride(entry, entry?.day));
decorateA1Day3Lesson(scheduleDay3);
decorateA1Day5Lesson(scheduleDay5);
decorateA1Day17Lesson(scheduleDay17);
decorateB1Day11Lesson(scheduleB1Day11);

const replaceText = (element, text) => {
  if (element && element.textContent !== text) element.textContent = text;
};

const labelA1Day3Resources = (root) => {
  if (!root) return;

  Array.from(root.querySelectorAll("strong")).forEach((element) => {
    const text = element.textContent?.trim();
    if (text === "Kapitel 1.1") replaceText(element, "Kapitel 1.1 · Self-practice");
    if (text === "Kapitel 1.2") replaceText(element, "Kapitel 1.2 · Assignment");
  });

  Array.from(root.querySelectorAll("article")).forEach((cardElement) => {
    const title = cardElement.querySelector("strong");
    const description = cardElement.querySelector("p");
    const action = cardElement.querySelector("a");
    const titleText = title?.textContent || "";

    if (titleText.includes("Kapitel 1.1 workbook")) {
      replaceText(title, "📝 Kapitel 1.1 self-practice workbook");
      replaceText(
        description,
        "Practice only. Complete the tasks and check your own work. Do not submit this workbook."
      );
      replaceText(action, "Open self-practice workbook ›");
    }

    if (titleText.includes("Kapitel 1.2 workbook")) {
      replaceText(title, "📝 Kapitel 1.2 assignment workbook");
      replaceText(
        description,
        "Graded assignment. Complete this workbook and submit your final answers for tutor marking."
      );
      replaceText(action, "Open assignment workbook ›");
    }
  });

  Array.from(root.querySelectorAll("button")).forEach((button) => {
    if (button.textContent?.includes("Submit Kapitel")) {
      replaceText(button, "Submit Kapitel 1.2 assignment ›");
    }
  });
};

const replaceB1Day5ListeningResource = () => {
  if (typeof document === "undefined") return;

  document.querySelectorAll(`iframe[src*="${B1_DAY5_DRIVE_FILE_ID}"]`).forEach((iframe) => {
    iframe.src = `https://www.youtube-nocookie.com/embed/${B1_DAY5_YOUTUBE_ID}?rel=0&playsinline=1`;
    iframe.title = "B1 Day 5 Besichtigungstermin Hören";
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.setAttribute("allowfullscreen", "");
  });

  document.querySelectorAll(`a[href*="${B1_DAY5_DRIVE_FILE_ID}"]`).forEach((link) => link.remove());
};

export default function CourseLessonPage() {
  const rootRef = useRef(null);
  const location = useLocation();
  const params = useParams();
  const level = String(location.state?.level || params.level || "").toUpperCase();
  const day = Number(location.state?.day ?? params.day ?? 0);
  const isA1Day3 = level === "A1" && day === 3;
  const isA1Day5 = level === "A1" && day === 5;
  const isA1Day17 = level === "A1" && day === 17;
  const isB1Day5 = level === "B1" && day === 5;
  const isB1Day11 = level === "B1" && day === 11;
  const isA2Day29Mock = level === "A2" && day === 29;

  if (isA2Day29Mock) {
    return <Navigate to="/campus/course/a2-mock-practice-preview" replace state={location.state} />;
  }

  const isB1Day29Mock = level === "B1" && day === 29;

  if (isB1Day29Mock) {
    return <Navigate to="/campus/course/b1-mock-practice-preview" replace state={location.state} />;
  }

  const isB2Day29Mock = level === "B2" && day === 29;

  if (isB2Day29Mock) {
    return <Navigate to="/campus/course/b2-final-mock-exam" replace state={location.state} />;
  }

  if (level === "A1") applyA1GrammarRouteToLesson(location.state?.entry, day);
  if (level === "B1") applyB1LessonResourceOverride(location.state?.entry, day);
  if (isA1Day3) decorateA1Day3Lesson(location.state?.entry);
  if (isA1Day5) decorateA1Day5Lesson(location.state?.entry);
  if (isA1Day17) decorateA1Day17Lesson(location.state?.entry);
  if (isB1Day11) decorateB1Day11Lesson(location.state?.entry);
  if (level === "A2") syncA2LessonFromSchedule(location.state?.entry, day);

  useEffect(() => {
    const context = getPublicFunnelContext();
    if (!context.sessionId && !context.source && !context.video) return;

    trackPublicFunnelEvent("lesson_view", { level, day });
    try {
      if (!window.localStorage.getItem(FIRST_LESSON_TRACKED_KEY)) {
        window.localStorage.setItem(
          FIRST_LESSON_TRACKED_KEY,
          JSON.stringify({ level, day, at: new Date().toISOString() })
        );
        trackPublicFunnelEvent("first_lesson_started", { level, day });
      }
    } catch (_error) {}
  }, [day, level]);

  useEffect(() => {
    if (!isA1Day3 || !rootRef.current) return undefined;

    const root = rootRef.current;
    labelA1Day3Resources(root);
    const observer = new MutationObserver(() => labelA1Day3Resources(root));
    observer.observe(root, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, [isA1Day3]);

  useEffect(() => {
    if (!isB1Day5 || typeof document === "undefined") return undefined;

    replaceB1Day5ListeningResource();
    const observer = new MutationObserver(replaceB1Day5ListeningResource);
    observer.observe(document.body, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, [isB1Day5]);

  const query = new URLSearchParams(location.search);
  const requestedView = query.get("view");
  const normalizedWorkbookView = normalizeA2B1SectionView(requestedView || "");
  const isSpeakingMock = (level === "A2" && day === 22) || (level === "B1" && day === 23);
  if (isSpeakingMock && !requestedView) {
    // Retain existing lesson and tracking parameters, including radio=done.
    // Speaking mocks replace the original radio-first workbook assessment.
    const params = new URLSearchParams(location.search);
    params.set("view", "workbook");
    params.set("radio", "done");
    return <Navigate to={`${location.pathname}?${params.toString()}${location.hash || ""}`}
      replace state={location.state} />;
  }
  if (isSpeakingMock && normalizedWorkbookView !== "grammar") {
    // Avoid mounting RadioFirstWorkbookGate for either graded exam route,
    // even when an old bookmarked link requests view=radio.
    return level === "A2"
      ? <A2Day22DieWochePlanungWorkbookPage />
      : <>
          <B1GoethePractice day={23} />
          <B1Day23ErstesDateWorkbookPage />
        </>;
  }
  const requestedChapter = String(query.get("chapter") || "").trim();

  if ((level === "A1" || level === "A2") && requestedView && day > 0) {
    const a1Radio = level === "A1" ? getA1RadioResource(day, requestedChapter) : null;
    const forceA1Radio = Boolean(a1Radio && normalizedWorkbookView === "radio");
    const hasPendingA1Radio =
      Boolean(a1Radio)
      && (forceA1Radio || query.get("radio") !== "done");

    if (!hasPendingA1Radio) {
      const grammarRoute =
        level === "A1" && normalizedWorkbookView === "grammar"
          ? getA1GrammarRoute({ day, chapter: requestedChapter })
          : "";
      const workbookRoute = getConfiguredInAppWorkbookResourceRoute({
        level,
        day,
        chapter: requestedChapter,
      });
      const destination = mergeLessonSearchIntoRoute(
        grammarRoute || workbookRoute,
        location.search,
        { dropKeys: grammarRoute ? ["chapter", "view"] : ["chapter"] },
      );
      if (destination && destination !== `${location.pathname}${location.search}`) {
        return <Navigate to={destination} replace state={location.state} />;
      }
    }
  }

  if ((level === "A1" || level === "A2" || level === "B1") && !requestedView && requestedChapter) {
    const workbookRoute = getConfiguredInAppWorkbookRoute({ level, day, chapter: requestedChapter });
    if (workbookRoute) return <Navigate to={workbookRoute} replace />;
  }

  if (level === "B1") {
    const dayNumber = Number(day);
    // The new Day 17 study workbook is separate from the historical graded
    // Lernstrategien workbook. Existing assessment identities stay unchanged.
    if (dayNumber === 17 && normalizedWorkbookView === "workbook" && query.get("legacy") !== "1") {
      return <B1StudyMaterialLayout day={dayNumber}>
        <B1GoethePractice day={dayNumber} expanded />
      </B1StudyMaterialLayout>;
    }
    if (normalizedWorkbookView === "grammar" && [7, 15, 17, 23].includes(dayNumber)) {
      return <B1StudyMaterialLayout day={dayNumber}>
        <B1GoethePractice day={dayNumber} expanded />
      </B1StudyMaterialLayout>;
    }
    const sectionRoute = resolveB1LessonSectionRoute({
      day: dayNumber,
      view: normalizedWorkbookView,
      chapter: requestedChapter,
      workbookChapter: B1_WORKBOOK_CHAPTER_LINKS[dayNumber],
      hasWorkbook: Boolean(B1_WORKBOOK_PAGES[dayNumber]),
      hasGrammar: Boolean(B1_GRAMMAR_PAGES[dayNumber]),
    });

    // Grammar has the same workbook nav as Teil 1–4. Its notes are already
    // rendered by B1StandardWorkbookPage via A2B1GrammarNotesTab.
    if (sectionRoute === "workbook") {
      const WorkbookPage = B1_WORKBOOK_PAGES[dayNumber];
      return (
        <RadioFirstWorkbookGate level={level} day={dayNumber}>
          {dayNumber !== 17 && <B1GoethePractice day={dayNumber} />}
          <WorkbookPage />
        </RadioFirstWorkbookGate>
      );
    }

    // Preserve the dedicated Grammar route only for special speaking mocks or
    // lessons without the regular B1 workbook.
    if (sectionRoute === "grammar") {
      const GrammarPage = B1_GRAMMAR_PAGES[dayNumber];
      return (
        <RadioFirstWorkbookGate level={level} day={dayNumber}>
          <B1StudyMaterialLayout day={dayNumber}><GrammarPage /></B1StudyMaterialLayout>
        </RadioFirstWorkbookGate>
      );
    }
  }

  return (
    <div ref={rootRef} data-buddy-lesson="">
      <CourseLessonPageLegacy />
    </div>
  );
}
