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

const tabs = labels => labels.map(label => ({ label, key: label.toLowerCase() }));
const allowed = Object.fromEntries("course exams music games results attendance vocab books account home".split(" ").map(key => [key, true]));
const sections = tabs(["Grammar", "Teil 1 · Sprechen", "Teil 2 · Schreiben", "Teil 3 · Lesen", "Teil 4 · Hören", "Review & Submit"])
  .map(tab => ({ ...tab, description: "Class practice" }));

function Fixture() {
  return <MemoryRouter initialEntries={["/campus/course"]}>
    <div className="app-shell">
      <main style={{ width: "calc(100vw - 80px)", margin: "auto" }}>
        {["A1", "A2", "B1", "Kiswahili"].map(level =>
          <LessonActivityNavigation key={level} label={level} compact={level !== "A1"}
            workbookNavigation={level !== "Kiswahili"}
            primary={tabs(level === "A1" ? ["Overview", "Music", "Grammar"] :
              level === "Kiswahili" ? ["Music", "Grammar"] : ["Overview", "Music"])}
            workbook={sections} activeKey={level === "A2" ? "game" : "grammar"} onSelect={() => {}} />
        )}
        {["B2", "C1", "C2"].map(level =>
          <div key={level} data-advanced-self-learning-navigation="">
            <nav className={level === "C2" ? "" : "advanced-workbook-tabs"} data-workbook-tab-navigation="">
              <div role="tablist" aria-label={level} style={level === "C2" ? { display: "grid" } : {}}>
                {(level === "C2" ? ["Music", "Grammar", "Sprechen", "Schreiben", "Review & Submit"] :
                  ["Learn", "Speak", "Write", "My Notes", "Resources"]).map(label =>
                    <button key={label} role="tab"><span>{label}</span></button>)}
              </div>
            </nav>
          </div>)}
      </main>
      <CampusNavigation mobile allowedSections={allowed} />
    </div>
  </MemoryRouter>;
}
createRoot(document.getElementById("root")).render(<Fixture />);
