import LessonRevisionPanel from "./LessonRevisionPanel";
import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AppBackButton from "./navigation/AppBackButton";
import FalowenRadioTabContent from "./FalowenRadioTabContent";
import { EmbeddedSpeechPracticePanel, EmbeddedWritingPracticePanel } from "./selfLearning/EmbeddedPracticePanels";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";
import {
  getStandardBrainMap,
  getStandardLessonStorageKey,
  getStandardWritingCloudField,
  getStandardWritingConfig,
} from "../data/standardLessonJourney";
import { styles } from "../styles";
import GuidedWritingWorkspace from "./GuidedWritingWorkspace";
import WritingCheatSheetTabs from "./WritingCheatSheetTabs";
import WritingTaskPrompt from "./WritingTaskPrompt";
import WorkbookReferenceAnswers from "./WorkbookReferenceAnswers";
import c1Day2LearningSpeakingGuide from "../data/selfLearningLessons/c1/day2LearningSpeakingGuide";
import { SpeakingPoints } from "./B2Day1IdentityPilotLessonPage";
import { getAdvancedWritingPhase } from "../data/advancedWritingProgression";

const tabs = ["learn", "speak", "write", "finish", "references"];
const labels = { learn: "1. Learn", speak: "2. Speak", write: "3. Write", finish: "4. Finish", references: "5. Ref" };
const card = {
  ...styles.card,
  display: "grid",
  gap: 14,
  border: "1px solid #e2e8f0",
  borderRadius: 18,
  boxShadow: "0 10px 26px rgba(15,23,42,.06)",
};
const listStyle = { margin: 0, paddingLeft: 22, lineHeight: 1.75 };
const fieldLabel = { display: "flex", gap: 9, alignItems: "center", fontWeight: 800 };

const Section = ({ title, children }) => (
  <section style={card}>
    <h2 style={{ margin: 0, fontSize: "1.2rem" }}>{title}</h2>
    {children}
  </section>
);

const NoteBox = ({ children, tone = "blue" }) => {
  const tones = {
    blue: ["#bfdbfe", "#eff6ff", "#1e3a8a"],
    green: ["#bbf7d0", "#f0fdf4", "#14532d"],
    amber: ["#fde68a", "#fffbeb", "#92400e"],
  };
  const [border, background, color] = tones[tone] || tones.blue;
  return <div style={{ border: `1px solid ${border}`, borderRadius: 14, padding: 12, background, color, lineHeight: 1.65 }}>{children}</div>;
};

const ResourceButton = ({ href, children }) => {
  if (!href) return null;
  const external = !String(href).startsWith("/");
  return <a href={href} {...(external ? { target: "_blank", rel: "noreferrer" } : {})} style={{ ...styles.linkButton, width: "fit-content" }}>{children}</a>;
};

const ProgressCard = ({ label, complete, detail }) => (
  <div style={{ border: `1px solid ${complete ? "#86efac" : "#cbd5e1"}`, borderRadius: 14, padding: 13, background: complete ? "#f0fdf4" : "#fff", display: "grid", gap: 5 }}>
    <strong>{complete ? "✅" : "⬜"} {label}</strong>
    <span style={{ color: "#64748b", fontSize: 13 }}>{detail}</span>
  </div>
);

const getSkillDashboard = ({ progress, writing, effectiveWritingComplete, fullEssay }) => {
  const skills = [
    { key: "listening", label: "Listening", complete: progress.learnDone, recommendation: "Replay Falowen Radio and note 3 words you heard." },
    { key: "speaking", label: "Speaking", complete: progress.speakDone, recommendation: "Record one 60-second answer and ask the AI coach for corrections." },
    { key: "writing", label: "Writing", complete: effectiveWritingComplete, recommendation: fullEssay ? "Revise your essay after AI feedback." : `Finish the guided writing builder (${writing.completedQuestions}/${writing.totalQuestions}).` },
    { key: "reflection", label: "Reflection", complete: Boolean(progress.confidence), recommendation: "Choose a confidence level and write your next improvement step." },
  ];
  const completed = skills.filter((skill) => skill.complete).length;
  const weakest = skills.find((skill) => !skill.complete) || skills[skills.length - 1];
  return { skills, completed, weakest, readiness: Math.round((completed / skills.length) * 100) };
};

const embedUrl = (url = "") => {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    const id = host === "youtu.be"
      ? parsed.pathname.replace(/^\//, "")
      : parsed.searchParams.get("v") || parsed.pathname.split("/").filter(Boolean).pop();
    return id ? `https://www.youtube.com/embed/${id}` : "";
  } catch {
    return "";
  }
};

const matches = (lesson, level, day) => String(lesson?.level || "").toUpperCase() === level && Number(lesson?.day) === day;
const isB2Day1 = (lesson) => matches(lesson, "B2", 1);
const isB2Day2 = (lesson) => matches(lesson, "B2", 2);
const isB2Day3 = (lesson) => matches(lesson, "B2", 3);
const isC1Day1 = (lesson) => matches(lesson, "C1", 1);
const isC1Day2 = (lesson) => matches(lesson, "C1", 2);
const isC1Day4 = (lesson) => matches(lesson, "C1", 4);
const isC1Day5 = (lesson) => matches(lesson, "C1", 5);
const isC1Day6 = (lesson) => matches(lesson, "C1", 6);
const isCompactC1 = (lesson) => isC1Day1(lesson) || isC1Day2(lesson) || isC1Day4(lesson) || isC1Day5(lesson) || isC1Day6(lesson);
const isCompactSpeakingLesson = (lesson) => isB2Day1(lesson) || isB2Day2(lesson) || isB2Day3(lesson) || isCompactC1(lesson) || lesson?.speakingBuilder?.style === "compact";

const c1Questions = {
  1: "Wie kann man einen realistischen und zugleich flexiblen Lernweg planen, um ein anspruchsvolles Sprachziel zu erreichen?",
  2: "Wie stark prägt Kultur die persönliche Identität, und warum sollte Identität nicht starr definiert werden?",
  4: "Welche Bedingungen braucht ein Team, damit Zusammenarbeit auch bei Konflikten langfristig gelingt?",
  5: "Welche Schritte und Bedingungen sind notwendig, damit berufliche Weiterentwicklung langfristig gelingt?",
  6: "Wie können Menschen und Institutionen einen gesunden Lebensstil fördern, ohne unterschiedliche Lebensrealitäten zu ignorieren?",
};

export const b2Day2SpeakingQuestion = "Was macht gute Kommunikation in Beziehungen aus, und wie kann man auf Missverständnisse höflich und lösungsorientiert reagieren?";
export const b2Day2SpeakingTopics = [
  { title: "Beziehungstypen", keywords: ["Freundschaft", "Familie", "Partnerschaft", "Nachbarschaft", "Arbeitsbeziehungen", "digitale Kontakte"] },
  { title: "Gute Kommunikation", keywords: ["aktives Zuhören", "Respekt", "Ehrlichkeit", "Empathie", "klare Erwartungen", "ruhiger Ton"] },
  { title: "Missverständnisse und Konflikte", keywords: ["unausgesprochene Erwartungen", "falscher Ton", "digitale Nachrichten", "Vorurteile", "Stress", "fehlende Rückfragen"] },
  { title: "Höfliche Reaktionen", keywords: ["Könntest du ...?", "Würdest du ...?", "Es wäre hilfreich, wenn ...", "Ich würde gern verstehen ...", "sachliche Kritik", "Ich-Botschaften"] },
  { title: "Hypothetische Lösungen", keywords: ["wenn-Sätze", "würde", "könnte", "wäre", "Kompromiss", "persönliches Gespräch"] },
  { title: "Vorteile respektvoller Kommunikation", keywords: ["Vertrauen", "weniger Konflikte", "stabile Beziehungen", "gegenseitiges Verständnis", "schnellere Lösungen", "emotionale Sicherheit"] },
];

export const b2Day3SpeakingQuestion = "Wo sollte die Grenze zwischen öffentlichem und privatem Leben liegen, und wie kann man persönliche Informationen verantwortungsvoll schützen?";
export const b2Day3SpeakingTopics = [
  { title: "Öffentliche und private Bereiche", keywords: ["Arbeit", "Schule", "Familie", "Gesundheit", "Beziehungen", "Finanzen"] },
  { title: "Soziale Medien", keywords: ["Fotos", "Storys", "Meinungen", "Reichweite", "Anerkennung", "digitaler Fußabdruck"] },
  { title: "Prominente und Öffentlichkeit", keywords: ["Medieninteresse", "Vorbildfunktion", "Presse", "Familie", "Grenzen", "Respekt"] },
  { title: "Risiken", keywords: ["Datenmissbrauch", "Cybermobbing", "Überwachung", "Vorurteile", "Arbeitgeber", "Sicherheitsrisiko"] },
  { title: "Schutz und Lösungen", keywords: ["Privatsphäre-Einstellungen", "Einwilligung", "bewusste Auswahl", "Medienkompetenz", "Datenschutz", "persönliche Grenzen"] },
  { title: "Ausgewogene Position", keywords: ["Balance", "Selbstbestimmung", "Verantwortung", "Kontext", "Offenheit", "Privatsphäre"] },
];

const CompactSpeakingPoints = ({ question, branches = [] }) => (
  <div style={{ display: "grid", gap: 12 }}>
    <NoteBox tone="amber"><strong>Sprechfrage:</strong> {question}</NoteBox>
    <div style={{ border: "1px solid #c7d2fe", borderRadius: 14, padding: 14, background: "#eef2ff" }}>
      <h3 style={{ margin: "0 0 8px" }}>Punkte für deine Antwort</h3>
      <p style={{ margin: "0 0 8px", color: "#475569" }}>Wähle passende Punkte aus und gib Gründe und Beispiele.</p>
      <ul style={listStyle}>
        {branches.map((branch) => (
          <li key={branch.id || branch.title}>
            <strong>{branch.title}:</strong> {(branch.keywords || []).join(", ")}
          </li>
        ))}
      </ul>
    </div>
  </div>
);

const SpeakingBuilder = ({ lesson }) => {
  const rich = lesson.speakingBuilder?.branches;
  if (lesson?.speakingBuilder?.style === "compact") {
    const question = lesson.speakingBuilder.question || String(lesson.speakingTopic || "").replace(/^Sprechen:\s*/i, "");
    return <CompactSpeakingPoints question={question} branches={rich || []} />;
  }
  if (isB2Day1(lesson)) return <SpeakingPoints />;
  if (isB2Day2(lesson)) return <CompactSpeakingPoints question={b2Day2SpeakingQuestion} branches={b2Day2SpeakingTopics} />;
  if (isB2Day3(lesson)) return <CompactSpeakingPoints question={b2Day3SpeakingQuestion} branches={b2Day3SpeakingTopics} />;
  if (isCompactC1(lesson)) {
    const branches = isC1Day2(lesson) ? c1Day2LearningSpeakingGuide.speaking.branches : rich;
    return <CompactSpeakingPoints question={c1Questions[Number(lesson.day)]} branches={branches} />;
  }
  if (Array.isArray(rich) && rich.length) {
    return (
      <div style={{ display: "grid", gap: 12 }}>
        <div>
          <h3 style={{ margin: "0 0 6px" }}>Ideen für deine Antwort</h3>
          <p style={{ margin: 0, color: "#475569" }}>Wähle passende Themenbereiche aus, verknüpfe sie differenziert und entwickle daraus deine eigene Antwort.</p>
        </div>
        {rich.map((branch, index) => (
          <article key={branch.id || branch.title} style={{ border: "1px solid #c7d2fe", borderRadius: 16, padding: 14, background: "#eef2ff", display: "grid", gap: 8 }}>
            <strong>{index + 1}. {branch.title}</strong>
            <div style={{ color: "#475569", fontWeight: 700 }}>{branch.keywords.join(" • ")}</div>
            <div><strong>Leitfrage:</strong> {branch.prompt}</div>
            <div style={{ color: "#3730a3" }}>• {branch.example}</div>
            {branch.starter ? <div style={{ borderLeft: "4px solid #818cf8", paddingLeft: 10 }}><strong>Fortgeschrittener Satzanfang:</strong> {branch.starter}</div> : null}
          </article>
        ))}
      </div>
    );
  }

  const branches = getStandardBrainMap(lesson);
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div style={{ justifySelf: "center", width: "min(270px,92%)", minHeight: 120, borderRadius: 999, display: "grid", placeItems: "center", textAlign: "center", padding: 20, color: "#fff", background: "linear-gradient(135deg,#1d4ed8,#7c3aed)" }}>
        <div><small style={{ opacity: .82, fontWeight: 800 }}>SPRECHEN-BRAIN-MAP</small><h3 style={{ margin: "5px 0 0" }}>{lesson.title}</h3></div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 12 }}>
        {branches.map((branch, index) => (
          <article key={`${branch.title}-${index}`} style={{ border: "1px solid #c7d2fe", borderRadius: 16, padding: 14, background: index % 2 ? "#f8fafc" : "#eef2ff", display: "grid", gap: 8 }}>
            <span style={{ width: 32, height: 32, borderRadius: 999, display: "grid", placeItems: "center", background: "#1d4ed8", color: "#fff", fontWeight: 900 }}>{index + 1}</span>
            <strong>{branch.title}</strong>
            <p style={{ margin: 0, color: "#475569", lineHeight: 1.55 }}>{branch.prompt}</p>
            <div style={{ borderLeft: "4px solid #818cf8", paddingLeft: 10, color: "#3730a3" }}>{branch.starter}</div>
          </article>
        ))}
      </div>
      <NoteBox tone="amber"><strong>Speaking order:</strong> Follow the branches from 1 to {branches.length}. Give reasons and at least one concrete example.</NoteBox>
    </div>
  );
};

export const shouldShowStandardRadioGate = (falowenRadio) => Boolean(falowenRadio);

export default function StandardFourStageLessonPage({ lesson, canonicalLesson = null }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const { studentProfile, user } = useAuth();
  const radio = canonicalLesson?.resources?.falowenRadio || null;
  const [entered, setEntered] = useState(() => !shouldShowStandardRadioGate(radio));
  const [active, setActive] = useState("learn");
  const [writing, setWriting] = useState({ complete: false, completedQuestions: 0, totalQuestions: 5, wordCount: 0 });
  const storageKey = getStandardLessonStorageKey(lesson, "progress");
  const [progress, setProgress] = useState(() => {
    try {
      return { learnDone: false, speakDone: false, aiWritingDone: false, confidence: "", reflection: "", completed: false, ...JSON.parse(localStorage.getItem(storageKey) || "{}") };
    } catch {
      return { learnDone: false, speakDone: false, aiWritingDone: false, confidence: "", reflection: "", completed: false };
    }
  });

  useEffect(() => localStorage.setItem(storageKey, JSON.stringify(progress)), [progress, storageKey]);

  if (!entered && radio) {
    return (
      <div style={{ ...styles.container, display: "grid", gap: 18 }}>
        <AppBackButton label="Back to Course Book" fallbackPath="/campus/course" />
        <header style={{ ...card, borderColor: "#bfdbfe", background: "linear-gradient(135deg,#eff6ff,#f8fafc)" }}>
          <span style={{ ...styles.badge, width: "fit-content", background: "#dbeafe", color: "#1e3a8a" }}>Start here</span>
          <h1 style={{ margin: 0 }}>{lesson.level} · Day {lesson.day} · {lesson.title}</h1>
          <p style={{ margin: 0, color: "#475569" }}>Listen to Falowen Radio first. Continue opens Learn, Speak, Write and Finish.</p>
        </header>
        <FalowenRadioTabContent level={lesson.level} day={lesson.day} resource={radio} onContinue={() => { setEntered(true); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
      </div>
    );
  }

  const video = lesson.videoResource || canonicalLesson?.resources?.aiVideo || canonicalLesson?.resources?.teacherVideo || null;
  const videoEmbed = embedUrl(video?.url);
  const grammarRules = (lesson.grammarLesson?.rules || []).slice(0, 6);
  const grammarExamples = (lesson.grammarLesson?.examples || []).slice(0, 5);
  const grammarUrl = canonicalLesson?.resources?.grammarBook?.url || lesson.resources?.grammarBook?.url || "";
  const workbookUrl = canonicalLesson?.resources?.workbook?.url || lesson.resources?.workbook?.url || "";
  const assignmentId = canonicalLesson?.submission?.assignmentId;
  const canSubmit = Boolean(canonicalLesson?.submission?.enabled && assignmentId);
  const fullEssay = getAdvancedWritingPhase(lesson.level, lesson.day) === "full-essay";
  const effectiveWritingComplete = fullEssay ? progress.aiWritingDone : writing.complete;
  const finishRequirements = [
    { key: "learn", label: "tick ‘I reviewed the video and grammar’ on Learn", complete: progress.learnDone },
    { key: "speak", label: "tick the speaking practice checkbox on Speak", complete: progress.speakDone },
    { key: "write", label: fullEssay ? "tick that you used AI Analyse / Mark My Letter on Write" : "complete the guided writing questions on Write", complete: effectiveWritingComplete },
    { key: "confidence", label: "choose your confidence level on this Finish page", complete: Boolean(progress.confidence) },
  ];
  const missingRequirements = finishRequirements.filter((item) => !item.complete);
  const finishReady = missingRequirements.length === 0;

  const studyPath = [
    { tab: "learn", label: "Listen/read the lesson input", complete: progress.learnDone, helper: "Falowen Radio, video and grammar focus" },
    { tab: "speak", label: "Practise one spoken answer", complete: progress.speakDone, helper: "Use the speaking builder and AI coach" },
    { tab: "write", label: "Build and improve writing", complete: effectiveWritingComplete, helper: fullEssay ? "Analyse, revise and tick the AI writing review" : "Complete every guided writing prompt" },
    { tab: "finish", label: "Reflect and set confidence", complete: Boolean(progress.confidence), helper: "Choose confidence and write one next step" },
  ];
  const nextStudyStep = studyPath.find((step) => !step.complete) || studyPath[studyPath.length - 1];
  const skillDashboard = getSkillDashboard({ progress, writing, effectiveWritingComplete, fullEssay });
  const goToStudyStep = (step = nextStudyStep) => {
    setActive(step.tab);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const finish = () => {
    if (!finishReady) return;
    const completedAt = new Date().toISOString();
    setProgress((old) => ({ ...old, completed: true, completedAt }));
    const studentCode = studentProfile?.studentCode || studentProfile?.studentcode || studentProfile?.id || user?.uid || "student";
    const assignmentKey = location.state?.assignmentKey;
    if (assignmentKey && typeof window !== "undefined") {
      const practiceStorageKey = `coursePracticeProgress:${studentCode}:${lesson.level}`;
      const saved = JSON.parse(window.localStorage.getItem(practiceStorageKey) || "{}");
      window.localStorage.setItem(practiceStorageKey, JSON.stringify({ ...saved, [assignmentKey]: { ...(saved[assignmentKey] || {}), completed: true, confidence: progress.confidence, completedAt, updatedAt: completedAt } }));
    }
    showToast(`${lesson.level} Day ${lesson.day} completed. Your progress was saved.`, "success");
  };

  const submit = () => {
    if (!assignmentId) return;
    navigate(`/campus/course?submitWork=1&assignmentKey=${encodeURIComponent(assignmentId)}&assignmentId=${encodeURIComponent(assignmentId)}`, {
      state: { assignmentKey: assignmentId, assignmentId, canonicalAssignmentId: assignmentId, day: lesson.day, level: lesson.level, assignmentTitle: lesson.title },
    });
  };

  return (
    <div style={{ ...styles.container, display: "grid", gap: 18 }}>
      <AppBackButton label="Back to Course Book" fallbackPath="/campus/course" />
      <LessonRevisionPanel lesson={lesson} />
      <header style={{ borderRadius: 22, overflow: "hidden", color: "#fff", backgroundImage: `linear-gradient(135deg,rgba(2,6,23,.94),rgba(30,64,175,.72)),url(${lesson.heroImage || ""})`, backgroundSize: "cover", backgroundPosition: "center", padding: "clamp(22px,4vw,42px)", display: "grid", gap: 16, minHeight: 280, alignContent: "space-between" }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <span style={{ ...styles.badge, background: "rgba(255,255,255,.16)", color: "#fff" }}>{lesson.level}</span>
          <span style={{ ...styles.badge, background: "rgba(255,255,255,.16)", color: "#fff" }}>Day {lesson.day}</span>
          {lesson.chapter ? <span style={{ ...styles.badge, background: "rgba(37,99,235,.9)", color: "#fff" }}>Chapter {lesson.chapter}</span> : null}
        </div>
        <div><h1 style={{ margin: 0, fontSize: "clamp(2rem,5vw,3.6rem)" }}>{lesson.title}</h1><p style={{ margin: "10px 0 0", color: "#e2e8f0" }}>{lesson.topic}</p></div>
      </header>

      <Section title="Today’s B2/C1 self-learning path">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 10 }}>
          {studyPath.map((step, index) => (
            <button key={step.tab} type="button" onClick={() => goToStudyStep(step)} style={{ textAlign: "left", border: `1px solid ${step.complete ? "#86efac" : "#cbd5e1"}`, borderRadius: 14, padding: 13, background: step.complete ? "#f0fdf4" : "#fff", cursor: "pointer" }}>
              <strong>{step.complete ? "✅" : "⬜"} {index + 1}. {step.label}</strong>
              <span style={{ display: "block", marginTop: 4, color: "#64748b", fontSize: 13 }}>{step.helper}</span>
            </button>
          ))}
        </div>
        <NoteBox tone={nextStudyStep.complete ? "green" : "blue"}><strong>Next step:</strong> {nextStudyStep.label}. Use this path so you know exactly what is enough for today.</NoteBox>
        <button type="button" style={{ ...styles.primaryButton, width: "fit-content" }} onClick={() => goToStudyStep()}>Go to next step</button>
      </Section>

      <div style={{ position: "sticky", top: 0, zIndex: 5, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(120px,1fr))", gap: 8, padding: 10, border: "1px solid #e2e8f0", borderRadius: 18, background: "rgba(248,250,252,.94)" }}>
        {tabs.map((tab) => <button key={tab} type="button" onClick={() => setActive(tab)} style={{ ...(active === tab ? styles.primaryButton : styles.secondaryButton), borderRadius: 999, minHeight: 44 }}>{labels[tab]}</button>)}
      </div>

      {active === "learn" ? <>
        <Section title="AI video">
          {video?.url ? <div style={{ display: "grid", gap: 10 }}>
            <strong>{video.title || "Lesson video"}</strong>
            {video.description ? <p style={{ margin: 0, color: "#475569" }}>{video.description}</p> : null}
            {videoEmbed ? <div style={{ position: "relative", width: "100%", paddingTop: "56.25%", borderRadius: 16, overflow: "hidden", background: "#0f172a" }}><iframe title={video.title || "Lesson video"} src={videoEmbed} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 }} /></div> : null}
          </div> : <NoteBox tone="amber">No dedicated AI video has been added yet. Continue with the grammar notes and lesson resources.</NoteBox>}
        </Section>
        <Section title={`Grammar: ${lesson.grammarLesson?.title || lesson.grammarFocus || lesson.title}`}>
          <NoteBox tone="amber"><strong>Focus:</strong> {lesson.grammarFocus || lesson.grammarLesson?.title || lesson.title}</NoteBox>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 12 }}>
            <div><h3>Core rules</h3><ul style={listStyle}>{grammarRules.map((item) => <li key={item}>{item}</li>)}</ul></div>
            <div><h3>Model sentences</h3><ul style={listStyle}>{grammarExamples.map((item) => <li key={item}>{item}</li>)}</ul></div>
          </div>
          {lesson.grammarLesson?.miniExercise ? <NoteBox><strong>Mini practice:</strong> {lesson.grammarLesson.miniExercise}</NoteBox> : null}
          <ResourceButton href={grammarUrl}>Open full grammar notes</ResourceButton>
          <label style={fieldLabel}><input type="checkbox" checked={progress.learnDone} onChange={(e) => setProgress((old) => ({ ...old, learnDone: e.target.checked }))} />I reviewed the video and grammar.</label>
        </Section>
      </> : null}

      {active === "speak" ? <Section title="Speaking builder">
        <SpeakingBuilder lesson={lesson} />
        <EmbeddedSpeechPracticePanel />
        <label style={fieldLabel}><input type="checkbox" checked={progress.speakDone} onChange={(e) => setProgress((old) => ({ ...old, speakDone: e.target.checked }))} />{isCompactSpeakingLesson(lesson) ? "I completed a speaking practice." : "I used the brain map and completed a speaking practice."}</label>
      </Section> : null}

      {active === "write" ? <Section title="Guided writing builder">
        <WritingCheatSheetTabs level={lesson.level} day={lesson.day}>
          <WritingTaskPrompt lesson={lesson} />
          <ResourceButton href={workbookUrl}>Open lesson workbook</ResourceButton>
          {fullEssay ? (<>
            <EmbeddedWritingPracticePanel lesson={lesson} />
            <label style={fieldLabel}><input type="checkbox" checked={Boolean(progress.aiWritingDone)} onChange={(e) => setProgress((old) => ({ ...old, aiWritingDone: e.target.checked }))} />I used AI Analyse / Mark My Letter, reviewed the highlighted errors and improved my text.</label>
          </>) : <GuidedWritingWorkspace config={getStandardWritingConfig(lesson)} storageKey={getStandardLessonStorageKey(lesson, "writing")} cloudField={getStandardWritingCloudField(lesson)} onStatusChange={setWriting} />}
        </WritingCheatSheetTabs>
      </Section> : null}

      {active === "references" ? <WorkbookReferenceAnswers level={lesson.level} lesson={lesson} workbookId={`${lesson.level}-day-${lesson.day}`} /> : null}

      {active === "finish" ? <Section title={`Finish ${lesson.level} Day ${lesson.day}`}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 10 }}>
          <ProgressCard label="Learn" complete={progress.learnDone} detail="Video and grammar reviewed" />
          <ProgressCard label="Speak" complete={progress.speakDone} detail={isCompactSpeakingLesson(lesson) ? "Speaking practice completed" : "Brain-map speaking practice completed"} />
          <ProgressCard label="Write" complete={effectiveWritingComplete} detail={fullEssay ? "AI analysis reviewed and errors improved" : `${writing.completedQuestions}/${writing.totalQuestions} questions · ${writing.wordCount} final words`} />
        </div>
        <div style={{ border: "1px solid #bfdbfe", borderRadius: 16, padding: 14, background: "#eff6ff", display: "grid", gap: 12 }}>
          <div><h3 style={{ margin: "0 0 4px" }}>Skill dashboard</h3><p style={{ margin: 0, color: "#475569" }}>Exam readiness for this lesson: <strong>{skillDashboard.readiness}%</strong>. Weakest next focus: <strong>{skillDashboard.weakest.label}</strong>.</p></div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 10 }}>
            {skillDashboard.skills.map((skill) => <ProgressCard key={skill.key} label={skill.label} complete={skill.complete} detail={skill.complete ? "Done today" : skill.recommendation} />)}
          </div>
        </div>
        <label style={{ display: "grid", gap: 7 }}><strong>Confidence level</strong><span style={{ color: "#64748b", fontSize: 13 }}>Choose this here so you do not have to mark confidence again in the Course Book.</span><select value={progress.confidence || ""} onChange={(e) => setProgress((old) => ({ ...old, confidence: e.target.value }))} style={styles.select}><option value="">Select confidence</option><option value="low">Low confidence</option><option value="medium">Medium confidence</option><option value="high">High confidence</option></select></label>
        <label style={{ display: "grid", gap: 7 }}><strong>Short reflection</strong><span style={{ color: "#64748b", fontSize: 13 }}>What did you learn, and what should you improve next?</span><textarea value={progress.reflection} onChange={(e) => setProgress((old) => ({ ...old, reflection: e.target.value }))} style={{ minHeight: 120, border: "1px solid #cbd5e1", borderRadius: 12, padding: 12, font: "inherit", resize: "vertical" }} /></label>
        {!finishReady ? <NoteBox tone="amber"><strong>Mark complete is blocked because:</strong><ul style={{ margin: "6px 0 0", paddingLeft: 20 }}>{missingRequirements.map((item) => <li key={item.key}>{item.label}</li>)}</ul></NoteBox> : null}
        {progress.completed ? <NoteBox tone="green"><strong>Completed.</strong> This lesson is saved as complete on this device.</NoteBox> : null}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button type="button" style={{ ...styles.primaryButton, opacity: finishReady ? 1 : .5 }} disabled={!finishReady} onClick={finish}>{progress.completed ? "Mark complete again" : "Mark lesson complete"}</button>
          {canSubmit ? <button type="button" style={{ ...styles.primaryButton, opacity: finishReady ? 1 : .5 }} disabled={!finishReady} onClick={submit}>Submit assignment</button> : null}
        </div>
      </Section> : null}
    </div>
  );
}
