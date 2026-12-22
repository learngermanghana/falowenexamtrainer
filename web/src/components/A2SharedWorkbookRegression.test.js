import { getA2GoetheWritingTask } from "../data/a2GoetheWritingTasks";
import fs from "fs";
import path from "path";
import { A2_READING_TASKS } from "../data/a2ReadingTasks";
import { A2_LISTENING_MODES, A2_LISTENING_TASKS } from "../data/a2ListeningTasks";

const read = (name) => fs.readFileSync(path.resolve(__dirname, name), "utf8");

const standardShell = read("A2StandardTabbedWorkbookPage.js");
const day16 = read("A2Day16WohlbefindenUndEntspannungWorkbookPage.js");
const day18 = read("A2Day18DieBankAnrufenWorkbookPage.js");
const day19 = read("A2Day19EinkaufenWoUndWieWorkbookPage.js");
const day20 = read("A2Day20TypischeReklamationssituationenWorkbookPage.js");
const day21 = read("A2Day21EinWochenendePlanenWorkbookPage.js");
const day22 = read("A2Day22DieWochePlanungWorkbookPage.js");
const day23 = read("A2Day23WieKommstDuZurSchuleOderZurArbeitWorkbookPage.js");
const day24 = read("A2Day24EinenUrlaubPlanenWorkbookPage.js");
const day25 = read("A2Day25TagesablaufWorkbookPage.js");
const day26 = read("A2Day26GefuehleInVerschiedenenSituationenWorkbookPage.js");
const day27 = read("A2Day27DigitaleKommunikationWorkbookPage.js");
const day28 = read("A2Day28UeberDieZukunftSprechenWorkbookPage.js");

const cleanedLateA2Days = [day20, day21, day23, day24, day25, day26, day27, day28];

describe("shared A2 workbook regression", () => {
  it("keeps the shared workbook shell complete", () => {
    expect(standardShell).toContain("A2_B1_WORKBOOK_TABS_WITH_GRAMMAR");
    expect(standardShell).toContain('displayedActiveTab === "grammar"');
    expect(standardShell).toContain('displayedActiveTab === "sprechen"');
    expect(standardShell).toContain('displayedActiveTab === "schreiben"');
    expect(standardShell).toContain('displayedActiveTab === "lesen"');
    expect(standardShell).toContain('displayedActiveTab === "hoeren"');
    expect(standardShell).toContain('displayedActiveTab === "references"');
    expect(standardShell).toContain('displayedActiveTab === "submit"');
    expect(standardShell).toContain("SpeakingMindMap");
    expect(standardShell).not.toContain("SpeakingPracticeTimerCard");
    expect(standardShell).toContain('<PresentationPreparation level="A2" day={day} />');
    expect(standardShell).toContain('<SpeakingMindMap config={getA2SpeakingMindMap(day)} compactClassPractice />');
    expect(standardShell).not.toContain("<A2SecondStageSpeakingUpgrade");
    expect(standardShell).not.toContain("{sprechenContent");
    expect(standardShell).not.toContain('type="speaking"');
    expect(standardShell).toContain('!["overview", "game", "submit", "sprechen"].includes(displayedActiveTab)');
    expect(standardShell).toContain("WorkbookDayMusic");
    expect(standardShell).toContain("ContextualAssignmentSubmissionPage");
  });

  it("keeps React-owned cleanup nodes connected when presentation hides them", () => {
    const oldFinalSubmission = document.createElement("div");
    document.body.appendChild(oldFinalSubmission);
    oldFinalSubmission.hidden = true;
    oldFinalSubmission.style.display = "none";
    expect(oldFinalSubmission.isConnected).toBe(true);
    expect(oldFinalSubmission.hidden).toBe(true);
    oldFinalSubmission.remove();
  });

  it("keeps the previously cleaned Days 16, 18 and 19 on the standard shell", () => {
    [day16, day18, day19].forEach((source) => {
      expect(source).toContain("A2StandardTabbedWorkbookPage");
      expect(source).not.toContain("useNavigate");
    });
  });

  it("uses the standard workbook shell for all remaining cleaned Days 20–28", () => {
    cleanedLateA2Days.forEach((source) => {
      expect(source).toContain("A2StandardTabbedWorkbookPage");
    });
  });

  it("keeps Day 20 Radio-first and complaint-specific", () => {
    expect(day20).toContain('<RadioFirstWorkbookGate level="A2" day={20}>');
    expect(day20).toContain('chapter="7.20"');
    expect(A2_READING_TASKS[20].title).toBe("Rückgabe im Kaufhaus Linden");
    expect(A2_LISTENING_TASKS[20].audioUrl).toBe("https://youtu.be/pH1X3E7vOao");
    expect(A2_READING_TASKS[20].text).toContain("Originalverpackung");
    expect(A2_READING_TASKS[20].questions).toHaveLength(5);
    expect(day20).not.toMatch(/Frauensachen|Berufswahl|vor 50 Jahren/i);
    expect(day20).not.toMatch(/1BWtDeohvS8Qekv0ZLsexBxqNqFhlwtf3|1OfbZTKr9ePe5OqV9GNgE7D3tfoMAPOAD/);
  });

  it("aligns Day 21 with the appointment email and keeps the graded recording", () => {
    expect(day21).toContain('title="Termine vereinbaren, verschieben und absagen"');
    expect(day21).toContain('chapter="8.21"');
    expect(A2_READING_TASKS[21].title).toBe("Ein neuer Termin für Herrn Mensah");
    const email = getA2GoetheWritingTask(21);
    expect(email.situation).toMatch(/Zahnarzttermin/);
    expect(email.points).toEqual(["Entschuldigen Sie sich und sagen Sie den Termin ab.","Erklären Sie, warum Sie nicht kommen können.","Bitten Sie um einen neuen Termin und schlagen Sie einen Tag und eine Uhrzeit vor."]);
    expect(A2_LISTENING_TASKS[21].audioKey).toBe("a2/day-21/day-21.mp3");
    expect(A2_LISTENING_TASKS[21].audioUrl).toBe("");
    expect(A2_LISTENING_TASKS[21].mode).toBe(A2_LISTENING_MODES.GRADED);
    expect(A2_LISTENING_TASKS[21].questions).toHaveLength(5);
    expect(A2_LISTENING_TASKS[21].audioUrl).not.toContain("LlXsNA1a8lc");
    expect(day21).not.toMatch(/TV-Koch|Stefan Berger|Bremer Lokal/i);
  });

  it("replaces Day 22 with a complete graded Goethe A2 speaking mock", () => {
    expect(day22).toContain('<CourseSpeakingMockAssignment assignmentKey="A2-8.22" />');
    expect(A2_READING_TASKS[22].title).toBe("In der Touristeninformation Hamburg");
    expect(A2_LISTENING_TASKS[22].mode).toBe(A2_LISTENING_MODES.NONE);
    expect(day22).not.toMatch(/Gülcan|Willkommensführung|Literaturkurs/i);
    expect(day22).not.toContain("Go to Submission Area");
  });

  it("keeps Day 23 commuting tabs and content coherent", () => {
    expect(day23).toContain('chapter="9.23"');
    expect(A2_READING_TASKS[23].title).toBe("Mein Weg zur Arbeit");
    expect(A2_LISTENING_TASKS[23].mode).toBe(A2_LISTENING_MODES.NONE);
    expect(day23).not.toMatch(/key:\s*"teil[1-4]"/i);
  });

  it("keeps Day 24 focused on vacation planning", () => {
    expect(day24).toContain('chapter="9.24"');
    expect(A2_READING_TASKS[24].title).toBe("Welche Anzeige passt?");
    expect(A2_LISTENING_TASKS[24].audioKey).toBe("a2/day-24/day-24.mp3");
    expect(A2_LISTENING_TASKS[24].audioUrl).toBe("");
    expect(A2_LISTENING_TASKS[24].mode).toBe(A2_LISTENING_MODES.GRADED);
    expect(day24).not.toMatch(/Park-Café|Kindergeburtstag|Weinhaus/i);
  });

  it("keeps Day 25 aligned with canonical Lesen and no Teil 4", () => {
    expect(day25).toContain('chapter="9.25"');
    expect(A2_READING_TASKS[25].title).toBe("Mein Tagesablauf in Hamburg");
    expect(A2_LISTENING_TASKS[25].mode).toBe(A2_LISTENING_MODES.NONE);
    expect(day25).not.toMatch(/Familie Meyer|Berghotel|Schweiz aus dem Zug/i);
    expect(day25).not.toContain(["There is no", "Hören assignment in this workbook"].join(" "));
  });

  it("keeps Day 26 focused on feelings", () => {
    expect(day26).toContain('chapter="10.26"');
    expect(A2_READING_TASKS[26].title).toBe("Fünf Nachrichten, fünf Gefühle");
    expect(A2_LISTENING_TASKS[26].audioKey).toBe("a2/day-26/day-26.mp3");
    expect(A2_LISTENING_TASKS[26].audioUrl).toBe("");
    expect(A2_LISTENING_TASKS[26].mode).toBe(A2_LISTENING_MODES.GRADED);
    expect(day26).toContain("A2Days26To28LearningUpgrade");
    expect(day26).toContain("SpeakingMindMap");
    expect(day26).not.toMatch(/Schwangerschaft|Mutterschutz|Elterngeld|Kinderarzt/i);
  });

  it("preserves the already-clean Day 27 digital communication lesson", () => {
    expect(day27).toContain('chapter="10.27"');
    expect(day27).toContain("Digitale Kommunikation");
    expect(A2_READING_TASKS[27].title).toBe("Digital unterwegs");
    expect(day27).toContain("A2Days26To28LearningUpgrade");
    expect(A2_LISTENING_TASKS[27].audioKey).toBe("a2/day-27/day-27.mp3");
    expect(A2_LISTENING_TASKS[27].audioUrl).toBe("");
    expect(A2_LISTENING_TASKS[27].mode).toBe(A2_LISTENING_MODES.GRADED);
  });

  it("keeps Day 28 future-focused with standard Grammar and Submit ownership", () => {
    expect(day28).toContain('chapter="10.28"');
    expect(A2_READING_TASKS[28].title).toBe("Meine Pläne für das nächste Jahr");
    expect(day28).toContain("A2Days26To28LearningUpgrade");
    expect(A2_LISTENING_TASKS[28].audioKey).toBe("a2/day-28/day-28.mp3");
    expect(A2_LISTENING_TASKS[28].audioUrl).toBe("");
    expect(A2_LISTENING_TASKS[28].mode).toBe(A2_LISTENING_MODES.GRADED);
    expect(day28).not.toMatch(/Pass und Visum|Ausländerbehörde|Aufenthaltstitel/i);
  });
});