import A2CurriculumPractice from "./A2CurriculumPractice";
import React, { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AppBackButton from "./navigation/AppBackButton";
import SharedTimedAssignment from "./SharedTimedAssignment";
import StudyPartner from "./A1StudyPartner";
import ContextualAssignmentSubmissionPage from "./ContextualAssignmentSubmissionPage";
import WorkbookDayMusic from "./WorkbookDayMusic";
import CourseInlinePracticePanel from "./CourseInlinePracticePanel";
import SpeakingPracticeTimerCard from "./SpeakingPracticeTimerCard";
import SpeakingMindMap from "./SpeakingMindMap";
import PresentationPreparation from "./PresentationPreparation";
import { A2B1WorkbookGuidance, WorkbookSubmissionReminder } from "./A2B1WorkbookGuidance";
import { getA2SpeakingMindMap } from "../data/speakingMindMaps/a2";
import { styles } from "../styles";
import {
  A2_B1_WORKBOOK_TABS_WITH_GRAMMAR,
  WorkbookTabNav,
  WorkbookTaskCard,
} from "./StandardWorkbookComponents";
import { A2B1GrammarNotesTab } from "./A2B1WorkbookGrammarNotes";
import {
  A2SecondStageSpeakingUpgrade,
  A2SecondStageWritingUpgrade,
} from "./A2SecondStageLearningUpgrade";
import A2GoetheWritingTaskCard from "./A2GoetheWritingTaskCard";
import { getA2GoetheWritingTask } from "../data/a2GoetheWritingTasks";
import A2ReadingTaskPanel from "./A2ReadingTaskPanel";
import { getA2ListeningTask } from "../data/a2ListeningTasks";
import { getTeacherLectureVideoResources } from "../data/teacherLectureVideoResources";
import { getA2B1LessonProfile } from "../data/a2B1LessonProfile";
import { normalizeA2B1SectionView } from "../utils/lessonSectionDeepLinks";
import { useAuth } from "../context/AuthContext";
import fetchA2AudioPlaybackUrl from "../services/a2AudioService";
import PublishedHoerenPractice from "./PublishedHoerenPractice";

const tabs = A2_B1_WORKBOOK_TABS_WITH_GRAMMAR;

const card = { ...styles.card, display: "grid", gap: 12 };
const sectionTitle = { margin: 0, fontSize: "1.1rem" };
const listSpacing = { margin: 0, paddingLeft: 20, lineHeight: 1.7 };
const questionCardStyle = { border: "1px solid #e5e7eb", borderRadius: 10, padding: 12, background: "#fff", display: "grid", gap: 6 };
const defaultImages = {
  sprechen: "https://images.unsplash.com/photo-1528605248644-14dd04022da1?auto=format&fit=crop&w=1600&q=80",
  schreiben: "https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1600&q=80",
  lesen: "https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=1600&q=80",
  hoeren: "https://images.unsplash.com/photo-1478737270239-2f02b77fc618?auto=format&fit=crop&w=1600&q=80",
};

const extractYouTubeId = (url = "") => {
  const value = String(url || "").trim();
  if (!value) return "";
  const shortMatch = value.match(/youtu\.be\/([a-zA-Z0-9_-]{6,})/);
  if (shortMatch) return shortMatch[1];
  const watchMatch = value.match(/[?&]v=([a-zA-Z0-9_-]{6,})/);
  if (watchMatch) return watchMatch[1];
  const embedMatch = value.match(/youtube(?:-nocookie)?\.com\/embed\/([a-zA-Z0-9_-]{6,})/);
  if (embedMatch) return embedMatch[1];
  const shortsMatch = value.match(/youtube\.com\/shorts\/([a-zA-Z0-9_-]{6,})/);
  if (shortsMatch) return shortsMatch[1];
  return "";
};

const extractGoogleDriveFileId = (url = "") => {
  const value = String(url || "").trim();
  if (!value) return "";
  const fileMatch = value.match(/drive\.google\.com\/file\/d\/([^/?#]+)/i);
  if (fileMatch) return fileMatch[1];
  const idMatch = value.match(/[?&]id=([^&#]+)/i);
  return idMatch ? idMatch[1] : "";
};

const normalizeLearnerTaskCopy = (value = "") =>
  String(value || "")
    .replace(/Submitte deine Antwortbuchstaben im Submit-Tab\.?/gi, "Trage anschließend deine endgültigen Antwortbuchstaben im Submit-Bereich ein.")
    .replace(/Submitte deine Antwortbuchstaben im Submit-Bereich\.?/gi, "Trage anschließend deine endgültigen Antwortbuchstaben im Submit-Bereich ein.");

const mediaFrameWrapper = { position: "relative", width: "100%", paddingTop: "56.25%", borderRadius: 12, overflow: "hidden", background: "#000" };
const mediaFrame = { position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 };

const ListeningMedia = ({ url }) => {
  const youtubeId = extractYouTubeId(url);
  const googleDriveFileId = extractGoogleDriveFileId(url);
  if (youtubeId) {
    return <div style={{ display: "grid", gap: 8 }}><div style={mediaFrameWrapper}><iframe title="Teil 4 Hören video" src={`https://www.youtube-nocookie.com/embed/${youtubeId}`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen style={mediaFrame} /></div><a href={url} target="_blank" rel="noreferrer" style={{ ...styles.secondaryButton, width: "fit-content", textDecoration: "none" }}>Open in YouTube</a></div>;
  }
  if (googleDriveFileId) {
    return <div style={{ display: "grid", gap: 8 }}><div style={mediaFrameWrapper}><iframe title="Teil 4 Hören audio" src={`https://drive.google.com/file/d/${googleDriveFileId}/preview`} allow="autoplay" allowFullScreen style={mediaFrame} /></div><a href={url} target="_blank" rel="noreferrer" style={{ ...styles.secondaryButton, width: "fit-content", textDecoration: "none" }}>Open Hören audio in Google Drive</a></div>;
  }
  return <a href={url} target="_blank" rel="noreferrer" style={{ ...styles.primaryButton, width: "fit-content", textDecoration: "none" }}>Open listening audio</a>;
};

const ProtectedA2ListeningAudio = ({ day, audioKey }) => {
  const { idToken } = useAuth();
  const [signedUrl, setSignedUrl] = useState("");
  const [state, setState] = useState("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [refreshNonce, setRefreshNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (!audioKey) {
      setSignedUrl("");
      setState("idle");
      setErrorMessage("");
      return () => { cancelled = true; };
    }
    if (!idToken) {
      setSignedUrl("");
      setState("error");
      setErrorMessage("Bitte melden Sie sich erneut an, um das Audio abzuspielen.");
      return () => { cancelled = true; };
    }

    setState("loading");
    setErrorMessage("");
    fetchA2AudioPlaybackUrl({ day, key: audioKey, idToken })
      .then(({ url }) => {
        if (cancelled) return;
        setSignedUrl(url);
        setState("ready");
      })
      .catch((error) => {
        if (cancelled) return;
        setSignedUrl("");
        setState("error");
        setErrorMessage(error?.response?.data?.error || error?.message || "Das Audio konnte nicht geladen werden.");
      });

    return () => { cancelled = true; };
  }, [audioKey, day, idToken, refreshNonce]);

  if (state === "loading") {
    return <div style={{ border: "1px solid #bfdbfe", borderRadius: 12, padding: 12, background: "#eff6ff", color: "#1e3a8a" }}><strong>Audio wird geladen …</strong> Falowen bereitet die geschützte Aufnahme vor.</div>;
  }

  if (state === "error") {
    return <div style={{ border: "1px solid #fecaca", borderRadius: 12, padding: 12, background: "#fff7f7", display: "grid", gap: 8 }}><strong>Audio momentan nicht verfügbar</strong><span>{errorMessage}</span><div><button type="button" onClick={() => setRefreshNonce((value) => value + 1)} style={styles.secondaryButton}>Audio erneut laden</button></div></div>;
  }

  if (!signedUrl) return null;

  return <div style={{ display: "grid", gap: 8 }}><audio data-a2-r2-audio="true" controls preload="metadata" src={signedUrl} style={{ width: "100%" }}>Ihr Browser unterstützt die Audiowiedergabe nicht.</audio><span style={{ color: "#64748b", fontSize: 13 }}>Die Aufnahme wird direkt hier in Falowen abgespielt.</span></div>;
};

const PreparedCheckbox = ({ checked, onChange, label = "I prepared this part." }) => <label data-pdf-exclude="a2-prepared-checkbox" style={{ display: "inline-flex", alignItems: "center", gap: 8, fontWeight: 600 }}><input type="checkbox" checked={checked} onChange={onChange} />{label}</label>;
const HeroImage = ({ type, alt }) => <img src={defaultImages[type] || defaultImages.sprechen} alt={alt} loading="lazy" style={{ width: "100%", borderRadius: 10, maxHeight: 260, objectFit: "cover" }} />;
const QuestionList = ({ questions = [] }) => <div style={{ display: "grid", gap: 10 }}>{questions.map((question, index) => <div key={`${question.stem}-${index}`} style={questionCardStyle}><strong>{index + 1}. {question.stem}</strong>{(question.options || []).map((option) => <span key={option}>{option}</span>)}</div>)}</div>;

const A2StandardTabbedWorkbookPage = ({ day, title, chapter, topicPrompt, workbookId, sprechenContent, showSpeakingTaskCard = true, mindMapOnlySpeaking = false, schreibenTask, schreibenContent, schreibenPlaceholder = "Liebe/r ...\n\nich schreibe, weil ...", showWorkbookGuidance = true }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const listeningConfig = getA2ListeningTask(day);
  const lessonProfile = getA2B1LessonProfile("A2", day);
  const part4Profile = lessonProfile?.sections?.part4;
  const showHoeren = Boolean(part4Profile?.visible);
  const writingRequired = Boolean(lessonProfile?.sections?.writing?.visible);
  const [activeTab, setActiveTab] = useState("references");
  const requestedView = normalizeA2B1SectionView(
    new URLSearchParams(location.search || "").get("view") || "",
  );
  const routeTab =
    requestedView &&
    requestedView !== "radio" &&
    requestedView !== "workbook" &&
    (requestedView !== "hoeren" || showHoeren) &&
    (requestedView !== "schreiben" || writingRequired)
      ? requestedView
      : "";
  const visibleActiveTab = routeTab || activeTab;
  const [prepared, setPrepared] = useState({ sprechen: false, schreiben: false, lesen: false, hoeren: false });
  const hoerenSelfCheck = part4Profile?.mode === "self-check";
  const hoerenAudioKey = String(listeningConfig?.audioKey || "").trim();
  const hoerenAudioUrl = listeningConfig?.audioUrl || "";
  const hoerenQuestions = listeningConfig?.questions || [];
  // Keep recorded teacher lectures for Days 16–18 available inside their
  // direct workbooks as well as the Course Book; AI grammar and Hören are separate.
  const inlineTeacherLecture = [16, 17, 18].includes(Number(day))
    ? getTeacherLectureVideoResources("A2", day)[0] || null
    : null;
  const inlineTeacherVideoId = extractYouTubeId(inlineTeacherLecture?.url);
  const visibleTabs = tabs.filter((tab) => lessonProfile?.tabs?.[tab.key] !== false);
  const assignmentKey = lessonProfile?.assignmentKey || `A2-${chapter}`;
  const handleTimedExpiry = useCallback(() => {
    setActiveTab("submit");
    const search = new URLSearchParams(location.search || "");
    search.set("view", "submit");
    navigate(
      { pathname: location.pathname, search: `?${search.toString()}`, hash: location.hash },
      { replace: true, state: location.state },
    );
  }, [location.hash, location.pathname, location.search, location.state, navigate]);
  const resolvedWorkbookId = workbookId || `A2Day${day}Workbook`;
  const submissionContext = {
    level: "A2",
    day,
    assignmentKey,
    canonicalAssignmentKey: assignmentKey,
    workbookId: resolvedWorkbookId,
    lessonProfileVersion: lessonProfile?.version || null,
    requiredSubmissionParts: lessonProfile?.requiredSubmissionParts?.map((part) => part.partId) || [],
  };
  const canonicalWritingTask = getA2GoetheWritingTask(day);
  const writingTaskTitle = canonicalWritingTask?.title || schreibenTask || `${title} · Teil 2 writing task`;
  const setPreparedFor = (tabKey) => (event) => setPrepared((prev) => ({ ...prev, [tabKey]: event.target.checked }));
  const listeningTask = normalizeLearnerTaskCopy(
    listeningConfig?.task || "Listen to the lesson audio or video from the Course Book, then submit your final answer letters through the Submit tab if required by your tutor.",
  );

  return (
    <SharedTimedAssignment
      assignmentKey={assignmentKey}
      level="A2"
      configOverride={lessonProfile?.timer || null}
      onTimeExpired={handleTimedExpiry}
    >
      {({ isTabLocked, attemptState }) => {
        const displayedActiveTab = isTabLocked(visibleActiveTab) ? "grammar" : visibleActiveTab;
        return <div style={{ ...styles.container, display: "grid", gap: 16 }}>
          <div style={card}>
            <AppBackButton label="Back to Course Book" fallbackPath="/campus/course" />
            <h1 style={{ ...styles.title, marginBottom: 0 }}>A2 · Day {day} Workbook · {title}</h1>
            <p style={{ ...styles.subtitle, margin: 0 }}>{writingRequired
              ? (showHoeren ? "Select Grammar, Teil 1–4, Music or Submit below." : "Select Grammar, Teil 1–3, Music or Submit below.")
              : (showHoeren ? "Today: Sprechen in class, then Lesen and Hören. Schreiben is not required." : "Today: Sprechen in class, then Lesen. Schreiben is not required.")} Choose a tab to switch sections.</p>
            <div data-workbook-sticky-wrapper style={{ position: "sticky", top: 0, zIndex: 20, padding: 10, margin: "0 -4px", border: "1px solid #bfdbfe", borderRadius: 14, background: "rgba(255,255,255,0.98)", boxShadow: "0 8px 20px rgba(15, 23, 42, 0.08)" }}><WorkbookTabNav
                activeTab={displayedActiveTab}
                onChange={setActiveTab}
                tabs={visibleTabs}
                isTabLocked={isTabLocked}
                ariaLabel={`A2 Day ${day} workbook sections`}
                renderLegacyGrammarPanel={false}
              /></div>
            {attemptState !== "active" && displayedActiveTab !== "submit" && (
              <StudyPartner level="A2" key={assignmentKey} lesson={{ kind: "assignment", day, chapter: assignmentKey.startsWith("A2-") ? assignmentKey.slice(3) : chapter, title, assignmentKey }} section={({ references: "Lecture review and notes", grammar: "Grammar", sprechen: "Speaking practice", schreiben: "Writing preparation", lesen: "Reading preparation", hoeren: "Listening preparation", music: "Music" })[displayedActiveTab] || ""} />
            )}
            {inlineTeacherLecture ? (
              <details
                data-a2-day16-teacher-lecture={Number(day) === 16 ? "true" : undefined}
                data-a2-day17-teacher-lecture={Number(day) === 17 ? "true" : undefined}
                data-a2-day18-teacher-lecture={Number(day) === 18 ? "true" : undefined}
                style={{
                  border: "1px solid #bfdbfe",
                  borderRadius: 12,
                  background: "#f8fbff",
                  padding: "12px 14px",
                }}
              >
                <summary style={{ cursor: "pointer", color: "#1e40af", fontWeight: 800 }}>
                  Teacher lecture video · {title}
                </summary>
                <div style={{ display: "grid", gap: 12, marginTop: 12 }}>
                  <p style={{ margin: 0, color: "#475569", lineHeight: 1.6 }}>
                    Watch the teacher explain this lesson before practising. Your AI grammar
                    video and Hören exercises remain separate.
                  </p>
                  {inlineTeacherVideoId ? (
                    <div style={{ width: "100%", aspectRatio: "16 / 9", position: "relative", background: "#000", borderRadius: 12, overflow: "hidden" }}>
                      <iframe
                        title={`A2 Day ${day} · ${title} · Teacher lecture`}
                        src={`https://www.youtube-nocookie.com/embed/${inlineTeacherVideoId}`}
                        loading="lazy"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                        style={{ position: "absolute", inset: 0, height: "100%", width: "100%", border: 0 }}
                      />
                    </div>
                  ) : null}
                  <a href={inlineTeacherLecture.url} target="_blank" rel="noreferrer" style={{ color: "#1d4ed8", fontWeight: 700, width: "fit-content" }}>
                    Watch teacher lecture on YouTube
                  </a>
                </div>
              </details>
            ) : null}
          </div>
          {showWorkbookGuidance && displayedActiveTab === "sprechen" ? <A2B1WorkbookGuidance /> : null}

          {displayedActiveTab === "grammar" && <div style={card}><A2B1GrammarNotesTab level="A2" day={day} />{attemptState !== "active" && <A2CurriculumPractice key={day} day={day} />}</div>}

          {displayedActiveTab === "sprechen" && <div style={card}>
            <PresentationPreparation level="A2" day={day} />
            <HeroImage type="sprechen" alt="Students speaking together during German class" />
            <h2 style={sectionTitle}>Teil 1 · Sprechen (Group Practice)</h2>
            {mindMapOnlySpeaking ? null : <A2SecondStageSpeakingUpgrade day={day} />}
            {sprechenContent ? sprechenContent : <><SpeakingMindMap config={getA2SpeakingMindMap(day)} />{!mindMapOnlySpeaking && showSpeakingTaskCard ? <WorkbookTaskCard eyebrow="Speaking practice" title={topicPrompt || title} practiceOnly><p style={{ margin: 0 }}>Prepare a short A2 answer. Use a simple structure: Einleitung → 2–3 details → example → short ending.</p><ul style={listSpacing}><li>Use connectors like <strong>und</strong>, <strong>oder</strong>, <strong>weil</strong>, <strong>deshalb</strong>.</li><li>Speak clearly for 30–60 seconds.</li><li>This part is practice only; submit required final answers in the Submit tab.</li></ul></WorkbookTaskCard> : null}</>}
            <SpeakingPracticeTimerCard />
            <CourseInlinePracticePanel type="speaking" />
            <PreparedCheckbox checked={prepared.sprechen} onChange={setPreparedFor("sprechen")} />
          </div>}

          {writingRequired && displayedActiveTab === "schreiben" && <div style={card}>
            <HeroImage type="schreiben" alt="Learner writing a German workbook answer" />
            <h2 style={sectionTitle}>Teil 2 · Schreiben (Assignment)</h2>
            <A2SecondStageWritingUpgrade day={day} />
            {canonicalWritingTask ? <A2GoetheWritingTaskCard day={day} /> : (schreibenContent ? schreibenContent : <WorkbookTaskCard eyebrow="Writing task" title="Write your final text"><p style={{ margin: 0, lineHeight: 1.7 }}>{schreibenTask || "Write a short A2 email or message about the lesson topic. Include greeting, reason, two clear details and a closing."}</p></WorkbookTaskCard>)}
            <CourseInlinePracticePanel type="writing" title="A2 writing workspace" description="Plan your points in English, write your German text, then use Analyse my text to check your work before submitting." writingContext={{ level: "A2", courseLevel: "A2", day, lessonId: `A2-day-${day}`, workbookId: resolvedWorkbookId, writingTaskId: `${resolvedWorkbookId}-teil-2-writing`, taskTitle: writingTaskTitle, draftPlaceholder: schreibenPlaceholder }} />
            <WorkbookSubmissionReminder />
            <PreparedCheckbox checked={prepared.schreiben} onChange={setPreparedFor("schreiben")} />
          </div>}

          {displayedActiveTab === "lesen" && <div style={card}><HeroImage type="lesen" alt="German reading practice text on a desk" /><h2 style={sectionTitle}>Teil 3 · Lesen (Exercise)</h2><A2ReadingTaskPanel day={day} /><WorkbookSubmissionReminder /><PreparedCheckbox checked={prepared.lesen} onChange={setPreparedFor("lesen")} /></div>}

          {showHoeren && displayedActiveTab === "hoeren" && <div style={card}><HeroImage type="hoeren" alt="Headphones ready for German listening practice" /><h2 style={sectionTitle}>{hoerenSelfCheck ? "Teil 4 · Hören · Goethe-Praxis (Selbstkontrolle)" : "Teil 4 · Hören (Exercise)"}</h2>{hoerenSelfCheck ? <div style={{ border: "1px solid #bfdbfe", borderRadius: 12, padding: 12, background: "#eff6ff", color: "#1e3a8a", lineHeight: 1.65 }}><strong>Selbstkontrolle · keine Abgabe.</strong> Bearbeite diese externe Goethe-Hören-Übung selbstständig und kontrolliere deine Antworten dort. <strong>Du trägst für diese Übung nichts im Falowen Submit-Tab ein.</strong></div> : null}<p style={{ margin: 0, lineHeight: 1.7 }}>{listeningTask}</p>{hoerenAudioKey ? <ProtectedA2ListeningAudio day={day} audioKey={hoerenAudioKey} /> : hoerenAudioUrl ? <ListeningMedia url={hoerenAudioUrl} /> : null}<QuestionList questions={hoerenQuestions} />{Number(day) === 21 ? null : <PublishedHoerenPractice assignmentKey={assignmentKey} />}{hoerenSelfCheck ? null : <WorkbookSubmissionReminder />}<PreparedCheckbox checked={prepared.hoeren} onChange={setPreparedFor("hoeren")} label={hoerenSelfCheck ? "Ich habe die Hören-Selbstkontrolle abgeschlossen." : "I prepared this part."} /></div>}

          {displayedActiveTab === "references" && <WorkbookDayMusic level="A2" day={day} title={title} workbookId={resolvedWorkbookId} />}
          {displayedActiveTab === "submit" && <div style={card}><ContextualAssignmentSubmissionPage submissionContext={submissionContext} /></div>}
        </div>;
      }}
    </SharedTimedAssignment>
  );
};

export default A2StandardTabbedWorkbookPage;
