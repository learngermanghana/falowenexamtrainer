import React from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import "../src/index.css";
import "../src/App.css";
import "../src/components/StudyBuddyBar.css";
import "../src/components/AdvancedWorkbookLayout.css";
import "../src/components/WorkbookMobileLayout.css";
import CampusNavigation from "../src/components/CampusNavigation";
import { LessonActivityNavigation } from "../src/components/LessonActivityNavigation";
import { NotesOwner } from "../src/components/RevisionNotes";

const tabs = labels => labels.map(label => ({ label, key: label.toLowerCase() }));
const allowed = Object.fromEntries("course exams music games results attendance vocab books account home".split(" ").map(key => [key, true]));
const sections = tabs(["Grammar", "Teil 1 · Sprechen", "Teil 2 · Schreiben", "Teil 3 · Lesen", "Teil 4 · Hören", "Review & Submit"])
  .map(tab => ({ ...tab, description: "Class practice" }));

const h = React.createElement;
function lesson(level) {
  const primary = level === "A1" ? ["Overview", "Music", "Grammar"] :
    level === "Kiswahili" ? ["Music", "Grammar"] : ["Overview", "Music"];
  return h("div", { key: level, style: level === "A2" ? { display: "grid", gridTemplateRows: "150px" } : undefined }, h(LessonActivityNavigation, {
    key: level, label: level, compact: level !== "A1", workbookNavigation: level !== "Kiswahili",
    primary: tabs(primary), workbook: sections, activeKey: level === "A2" ? "game" : "grammar",
    notes: level !== "Kiswahili" ? { level, day: 1 } : undefined,
    onSelect: () => {},
  }));
}

function advanced(level) {
  const labels = level === "C2" ? ["Music", "Grammar", "Sprechen", "Schreiben", "Review & Submit"] :
    ["Learn", "Speak", "Write", "My Notes", "Resources"];
  return h("div", {key: level, "data-advanced-self-learning-navigation": ""},
    h("nav", {className: level === "C2" ? "" : "advanced-workbook-tabs", "data-workbook-tab-navigation": ""},
      h("div", {role: "tablist", "aria-label": level, style: level === "C2" ? { display: "grid" } : {}},
        labels.map(label => h("button", {key: label, role: "tab"}, h("span", null, label))))));
}

createRoot(document.getElementById("root")).render(
  h(MemoryRouter, {initialEntries: ["/campus/course"]},
    h("div", {className: "app-shell"},
      h("main", {style: {width: "calc(100vw - 80px)", margin: "auto"}},
        h(NotesOwner.Provider, { value: "browser-test-learner" }, ["A1", "A2", "B1", "Kiswahili"].map(lesson)),
        ["B2", "C1", "C2"].map(advanced)),
      h(CampusNavigation, {mobile: true, allowedSections: allowed}))));
