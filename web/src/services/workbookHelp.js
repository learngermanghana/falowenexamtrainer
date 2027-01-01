import {
  getStudyBuddyLessonContext,
  parseLessonRoute,
} from "./studyBuddyLessonContext";
import {
  isAssessmentRestricted,
  isMockAssessmentRoute,
} from "../utils/assessmentRestrictions";

export const workbookEnabled = () =>
  process.env.REACT_APP_STUDY_BUDDY_WORKBOOK === "1";
const restricted =
  '[data-timed-assignment-state="active"],[data-timed-assignment-state="loading"]';
const sections = [
  "grammar",
  "schreiben",
  "sprechen",
  "lesen",
  "hoeren",
  "learn",
  "references",
];
export function workbookSection() {
  const section = document.querySelector("[data-buddy-section]")?.dataset
    .buddySection;
  if (sections.includes(section)) return section;
  const panel = document.querySelector("[data-workbook-panel]:not([hidden])")
    ?.dataset.workbookPanel;
  if (panel === "grammar") return panel;
  if (
    visibleField(
      'textarea[data-buddy-writing],textarea[aria-label$=" German writing draft"]',
    )
  )
    return "schreiben";
  return undefined;
}

export function helpAllowed(location) {
  const route = parseLessonRoute(location);
  return (
    workbookEnabled() &&
    !!route?.day &&
    !isAssessmentRestricted() &&
    !isMockAssessmentRoute(location.pathname) &&
    !/mock|exam|submission/i.test(location.pathname) &&
    !["review", "submit", "finish"].includes(
      new URLSearchParams(location.search).get("view"),
    ) &&
    !document.querySelector(
      restricted +
        ',[data-buddy-section="submit"],[data-workbook-panel="submit"]:not([hidden])',
    )
  );
}

// Use curriculum metadata and explicitly marked exercise stems only. Never read
// surrounding page text, answer controls, draft fields or account information.
export function workbookContext(location, message) {
  if (!helpAllowed(location)) return undefined;
  const route = parseLessonRoute(location);
  const section = workbookSection();
  const view =
    { schreiben: "write", sprechen: "speak" }[section] || section || route.view;
  const params = new URLSearchParams({ view });
  if (/^\d+(\.\d+)?$/.test(route.chapter)) params.set("chapter", route.chapter);
  const context = getStudyBuddyLessonContext({
    pathname: location.pathname,
    search: params.toString(),
  });
  delete context.progress;
  context.source = "workbook-exercise";
  context.activeView = section || view;
  const number = message.match(
    /\b(?:question|frage|aufgabe|nummer|nr\.?|q)\s*#?\s*(\d{1,3})\b/i,
  )?.[1];
  if (section === "lesen" || section === "hoeren") {
    const items = Array.from(
      document.querySelectorAll("[data-buddy-section] [data-buddy-stem]"),
    )
      .filter((node) => !node.closest('[hidden],[aria-hidden="true"]'))
      .map((node) => ({
        number: Number(node.dataset.buddyNumber),
        question: node.dataset.buddyStem.slice(0, 300),
      }))
      .filter((item) => item.number && item.question);
    if (items.length)
      context.currentTask = {
        type: section,
        title: section,
        items: items.slice(0, 10),
      };
    if (number && items.length)
      context.currentTask.items = items
        .filter((item) => item.number === Number(number))
        .slice(0, 1);
  }
  return context;
}

export function selectedLessonText(location) {
  if (!helpAllowed(location)) return "";
  const selection = window.getSelection();
  if (!selection?.rangeCount || selection.isCollapsed) return "";
  const range = selection.getRangeAt(0);
  const container = range.commonAncestorContainer;
  const element =
    container.nodeType === 1 ? container : container.parentElement;
  const excluded =
    'input,textarea,select,button,form,[contenteditable],[role="textbox"],[hidden],[aria-hidden="true"]';
  if (
    !element?.closest(
      "[data-buddy-lesson],[data-buddy-section],[data-a1-tutor-marked-workbook],[data-a1-shared-workbook]",
    ) ||
    element.closest(excluded) ||
    range.cloneContents().querySelector(excluded)
  )
    return "";
  return selection.toString().trim().slice(0, 300);
}

function visibleField(selector) {
  return Array.from(document.querySelectorAll(selector)).find(
    (field) =>
      !field.closest('[hidden],[aria-hidden="true"]') && !field.disabled,
  );
}

export function writingField(level) {
  return visibleField(
    `textarea[aria-label="${level} German writing draft"],textarea[data-buddy-writing="${level}"]`,
  );
}

export function currentSentence(field) {
  if (!field) return "";
  const { value, selectionStart: start, selectionEnd: end } = field;
  if (start !== end) return value.slice(start, end).trim().slice(0, 300);
  const cursor = Math.max(0, value.slice(0, start).trimEnd().length - 1);
  const left = value
    .slice(0, cursor)
    .split(/[.!?\n]/)
    .pop();
  const right = value.slice(cursor).match(/^[^.!?\n]*[.!?]?/)[0];
  return (left + right).trim().slice(0, 300);
}
