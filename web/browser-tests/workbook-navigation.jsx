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
import { WorkbookTabNav } from "../src/components/StandardWorkbookComponents";
import { A2B1MobileWorkbookLayout } from "../src/components/A2B1MobileWorkbookLayout";
import BookPdfDownloadInjector from "../src/components/BookPdfDownloadInjector";
import { styles } from "../src/styles";
import { AuthProvider } from "../src/context/AuthContext";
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

const overview = new URLSearchParams(window.location.search).get("overview");
const overviewRoutes = {
  A2: "/campus/course/lesson/A2/1?view=overview&radio=done",
  B1: "/campus/course/lesson/B1/1?view=overview&radio=done",
};

// Use the real navigation, overview, progress, and resource components inside the
// same viewport-height grid used by the A2 and B1 production workbook shells.
function OverviewFixture({ level }) {
  const [view, setView] = React.useState("overview");
  return h(MemoryRouter, { initialEntries: [overviewRoutes[level]] },
    h(A2B1MobileWorkbookLayout, null,
      h("main", { className: "layout-main" },
        h(BookPdfDownloadInjector),
        h("div", { style: { ...styles.container, display: "grid", gap: 16 } },
          h("div", { "data-a2-b1-redundant-header": true }, "Redundant workbook heading"),
          h(WorkbookTabNav, { activeTab: view, onChange: setView, ariaLabel: `${level} Day 1 workbook sections` })))));
}

createRoot(document.getElementById("root")).render(overviewRoutes[overview]
  ? h(AuthProvider, null, h(OverviewFixture, { level: overview }))
  :
  h(MemoryRouter, {initialEntries: ["/campus/course"]},
    h("div", {className: "app-shell"},
      h("main", {style: {width: "calc(100vw - 80px)", margin: "auto"}},
        h(NotesOwner.Provider, { value: "browser-test-learner" }, ["A1", "A2", "B1", "Kiswahili"].map(lesson)),
        ["B2", "C1", "C2"].map(advanced)),
      h(CampusNavigation, {mobile: true, allowedSections: allowed}))));
