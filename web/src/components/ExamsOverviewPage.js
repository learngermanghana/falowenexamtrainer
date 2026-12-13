import ExamStudyPartner from "./ExamStudyPartner";
import { getExamRevisionFocus, safeExamPart } from "../utils/examStudyPartner";
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useExam } from "../context/ExamContext";
import { useAuth } from "../context/AuthContext";
import { EXAM_SKILLS, buildExamRoomCoach, examNextActivity } from "../lib/examRoomCoach";
import { getMockExamsForLevel } from "../data/mockExamCatalog";
import { announceExamSuccess } from "../services/interactionFeedback";
import { getReadingPracticeHistory, getReadingPracticeStudentKey } from "../services/readingPracticeHistory";
import { loadExamRoomResults } from "../services/examRoomDashboardService";
import PersonalExamCountdown from "./PersonalExamCountdown";
import "./ExamsOverviewPage.css";

import { useAccessLock, examLockInfo } from "./AccessLockDialog";
import { TrialExam } from "../context/TrialCatalogContext";

const sectionIcons = { lesen: "📖", hoeren: "🎧", schreiben: "✍️", sprechen: "🎤" };
export default function ExamsOverviewPage({ dateInLevelPicker = false, allowExamStudyPartner = false, osdOverview = null }) {
  const trialExam = React.useContext(TrialExam);
  const isOsd = Boolean(osdOverview);
  const isTrial = Boolean(trialExam || osdOverview?.locked);
  const { openLock, lockDialog } = useAccessLock();
  const navigate = useNavigate();
  const openPractice = (path, message) => {
    announceExamSuccess(message);
    navigate(isOsd ? path + (path.includes("?") ? "&" : "?") + "provider=osd" : path);
  };
  const { level } = useExam();
  const { user, idToken, studentProfile } = useAuth();
  const currentLevel = String(osdOverview?.level || level || "A1").toUpperCase();
  const historyKey = (user?.uid || "") + ":" + currentLevel;
  const [cloudHistory, setCloudHistory] = useState({ key: "", results: [] });
  const cloudResults = cloudHistory.key === historyKey ? cloudHistory.results : [];
  const [loading, setLoading] = useState(false);
  const [loadIssue, setLoadIssue] = useState(false);
  const localReading = useMemo(() => isOsd ? [] : getReadingPracticeHistory(
    currentLevel, getReadingPracticeStudentKey({ user, studentProfile }),
  ), [currentLevel, user, studentProfile, isOsd]);
  const coach = useMemo(
    () => buildExamRoomCoach({ level: currentLevel, cloudResults, localReading }),
    [currentLevel, cloudResults, localReading],
  );
  const nextActivity = examNextActivity(coach, trialExam);
  const showC1Next = !isOsd && currentLevel === "C1" && !isTrial;
  const c1CheckingHistory = Boolean(idToken && user?.uid && (loading || cloudHistory.key !== historyKey));
  const c1Focus = !c1CheckingHistory && !loadIssue && coach.attempts.length ? nextActivity : null;
  const c1Skill = c1Focus?.title || "Lesen";
  const c1Part = /^Teil [1-4]$/.test(c1Focus?.weakPart || "") ? c1Focus.weakPart : "";
  const c1Route = c1Focus?.route || "/exams/lesen";
  const c1Reason = c1CheckingHistory
    ? "Checking your saved results. You can open Lesen in the meantime."
    : loadIssue
      ? "Saved results could not load. You can still start with Lesen."
      : c1Focus
        ? c1Focus.reason + (c1Part ? ` Focus on ${c1Part} when you open a practice set.` : "")
        : "Start with a C1 reading sample to get your first practice score.";
  const revisionFocus = !loading && !loadIssue ? getExamRevisionFocus(coach) : null;
  const completedSkills = Object.fromEntries(Object.entries({lesen:"lesen",hoeren:"horen",schreiben:"writing",sprechen:"speaking"}).filter(([key])=>coach.latestBySection[key]).map(([key,section])=>[section,safeExamPart(coach.weakParts[key])]));
  const explainLock = (title, event) => openLock(examLockInfo({ title, trialExam, level: currentLevel, examOnly: studentProfile?.accountType === "exam_only" }), event);
  const hasFullMock = useMemo(
    () => getMockExamsForLevel(currentLevel, { includeCourse: true })
      .some((mock) => mock.mode === "full" && mock.status === "ready"),
    [currentLevel],
  );

  useEffect(() => {
    let cancelled = false;
    setCloudHistory({ key: historyKey, results: [] });
    setLoadIssue(false);
    setLoading(false);
    if (isOsd || !idToken || !user?.uid || isTrial) return undefined;

    setLoading(true);
    loadExamRoomResults({ idToken, level: currentLevel })
      .then(({ results }) => {
        if (cancelled) return;
        setCloudHistory({ key: historyKey, results });
      })
      .catch(() => {
        if (!cancelled) setLoadIssue(true);
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [currentLevel, idToken, user?.uid, historyKey, isTrial, isOsd]);

  const osdMock = osdOverview?.mock;
  const coverage = isOsd ? osdOverview.completedSkills.length : coach.coveredSkills;
  const coveragePercent = isOsd ? coverage * 25 : coach.coveragePercent;
  const mockAvailable = isOsd ? osdMock.available && !isTrial : hasFullMock || (trialExam?.id && !trialExam.locked);
  return (
    <main className="exam-room-overview">
      {lockDialog}
      <header className="exam-room-heading">
        <h2>Your {isOsd ? "ÖSD " : ""}{currentLevel} exam room</h2>
        {isOsd ? (!isTrial && user?.uid && <div className="exam-room-countdown exam-room-countdown--compact"><div className="exam-room-date-control"><label>ÖSD exam date<input type="date" value={osdOverview.date} onChange={event => osdOverview.setDate(event.target.value)} /></label></div></div>) : user?.uid && !dateInLevelPicker && <PersonalExamCountdown key={historyKey} uid={user.uid} level={currentLevel} compact />}
      </header>
      {showC1Next && (
        <section className="exam-room-c1-next" aria-labelledby="exam-room-c1-next-heading">
          <div>
            <h3 id="exam-room-c1-next-heading">What to practise next</h3>
            <p>{c1Reason}</p>
          </div>
          <button type="button" onClick={() => openPractice(c1Route, `C1 ${c1Skill} practice opened.`)}>
            Practise C1 {c1Skill} <span aria-hidden="true">→</span>
          </button>
        </section>
      )}
      {!isOsd && allowExamStudyPartner && !isTrial && <ExamStudyPartner key={historyKey} level={currentLevel} section="overview" revisionFocus={revisionFocus} completedSkills={completedSkills} />}

      <button
        type="button"
        className={showC1Next ? "exam-room-mock-entry exam-room-mock-entry--secondary" : "exam-room-mock-entry"}
        aria-label={isOsd ? (mockAvailable ? "Start or resume ÖSD mock practice" : "Browse available ÖSD exam practice") : hasFullMock && !trialExam ? "Start or resume a full mock exam" : "Browse available exam practice"}
        onClick={() => openPractice("/exams/mocks", "Mock Exams opened successfully.")}
      >
        <span className="exam-room-mock-icon" aria-hidden="true">📝</span>
        <span className="exam-room-mock-copy">
          <strong>{mockAvailable ? "Start Mock Test" : "Mock Exams"}</strong>
          <span>{isOsd ? (isTrial ? "View official ÖSD model exam materials." : osdMock.description) : trialExam ? "Choose an available mock exam." : hasFullMock ? "All four skills in one exam." : "A complete " + currentLevel + " mock is not yet published."}</span>
          <span className="exam-room-mock-action">{mockAvailable ? "Choose a mock" : "View available exams"} <span aria-hidden="true">→</span></span>
        </span>
      </button>

      <section aria-labelledby="exam-room-skills-heading">
        <div className="exam-room-skills-heading">
          <h3 id="exam-room-skills-heading">Practise individual exam sections</h3>
          <p>Choose a skill to start.</p>
        </div>
        <div className="exam-room-skills-grid">
          {EXAM_SKILLS.map((skill) => {
            const last = isOsd ? null : coach.latestBySection[skill.key];
            const suggested = !isOsd && !showC1Next && !trialExam && coach.attempts.length > 0 && coach.focus.key === skill.key;
            return (
              <button
                key={skill.key}
                type="button"
                aria-label={(isTrial ? "Locked: " : "Practise ") + skill.title}
                className={"exam-room-skill" + (suggested ? " exam-room-skill-recommended" : "")}
                onClick={event => isTrial ? explainLock(skill.title, event) : openPractice(skill.path, `${skill.title} practice opened successfully.`)}
              >
                <span>
                  <span className="exam-room-skill-top">
                    <span className="exam-room-skill-icon" aria-hidden="true">{isTrial ? "🔒" : sectionIcons[skill.key]}</span>
                    {suggested ? <span className="exam-room-skill-suggested">Suggested next</span> : null}
                  </span>
                  <span className="exam-room-skill-title">{skill.title}</span>
                  <span className="exam-room-skill-description">{isOsd ? osdOverview.descriptions[skill.key] : skill.description}</span>
                </span>
                <span className="exam-room-skill-bottom">
                  {!isTrial && last && <span>Latest: {last.percent}%</span>}
                  {isOsd && !isTrial && osdOverview.completedSkills.includes(skill.key) && <span>Practised ✓</span>}
                  <span className="exam-room-skill-action">{isTrial ? "Locked" : "Practise " + skill.title} <span aria-hidden="true">→</span></span>
                </span>
              </button>
            );
          })}
        </div>
        {!isOsd && trialExam && <div className="exam-room-suggestion exam-room-next-activity">
          <button type="button" className="exam-room-text-action"
            onClick={() => openPractice(nextActivity.route, "Recommended practice opened.")}>
            {trialExam?.locked || !trialExam.id || !trialExam.route ? "Browse exams" : "Open trial practice"} →
          </button>
        </div>}
      </section>

      {!isTrial && !loading && !loadIssue && <section className="exam-room-summary" aria-label="Exam room progress">
        <h3 className="exam-room-progress-title">Your progress</h3>
        <div className="exam-room-metrics">
          <div className="exam-room-metric">
            <strong>{isOsd ? osdOverview.reviewCount : coach.attempts.length}</strong>
            <span>{isOsd ? "Reviewed practices" : "Scored practices"}</span>
          </div>
          <div className="exam-room-metric">
            <strong>{coverage}/4</strong>
            <span>Skills practised</span>
          </div>
          {!isOsd && <div className="exam-room-metric">
            <strong>{coach.latest ? coach.latest.percent + "%" : "—"}</strong>
            <span>Latest score</span>
          </div>}
        </div>
        <div className="exam-room-coverage">
          <div className="exam-room-coverage-heading">
            <span>Skill coverage</span>
            <strong>{coveragePercent}%</strong>
          </div>
          <div
            className="exam-room-coverage-track"
            role="progressbar"
            aria-label="Exam skill practice coverage"
            aria-valuenow={coveragePercent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="exam-room-coverage-fill" style={{ width: coveragePercent + "%" }} />
          </div>
          <p className="exam-room-coverage-note">{isOsd ? "ÖSD practice and self-checks are saved in this browser. Coverage is not an exam grade." : "Coverage records practice, not an exam pass."}</p>
        </div>
      </section>}

      <div className="exam-room-file-link">
        <button type="button" className="exam-room-text-action" onClick={event => isTrial ? explainLock("Exam File", event) : openPractice("/exams/file", "My Exam File opened successfully.")}>
          {isTrial ? "🔒 Exam File" : "Exam File →"}
        </button>
      </div>
    </main>
  );
}
