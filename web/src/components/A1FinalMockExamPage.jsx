import MockPracticeWorkspace, {MockModeGate,PracticeAudio,PracticeQuestions,PracticeWriting,PracticeSpeaking} from "./MockPracticeWorkspace";
import { A1_GOETHE_SPEAKING_MOCK } from "./A1GoetheSpeakingMockPreview";
import MockListeningReview, { listeningReviewRow } from "./MockListeningReview";
import { canReviewFullMock, restoreFullMockReviewState } from "../utils/mockReviewAccess";
import WritingMistakeList from "./WritingMistakeList";
import { arrangeMockChoices, mockDisplayAnswer } from "../utils/mockChoicePresentation";
import { useAssessmentRestriction } from "../hooks/useAssessmentRestriction";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AppBackButton from "./navigation/AppBackButton";
import { announceExamSuccess } from "../services/interactionFeedback";
import { getMockWritingSubmissionError } from "../services/mockWritingSubmissionError";
import { FullMockGuide, FullMockRecovery } from "./FullMockGuidance";
import { FULL_MOCK_SKILLS } from "../utils/fullMockProgress";
import { useAuth } from "../context/AuthContext";
import { fetchA1ExamHorenAudioPlaybackUrl } from "../services/a1ExamHorenAudioService";
import A1Mock2Reading from "./A1Mock2Reading";
import A1Mock3ReadingSection from "./A1Mock3ReadingSection";
import A1KombiReadingSection from "./A1KombiReadingSection";
import { A1_KOMBI_TASK_SETS } from "../data/a1KombiTaskSets";
import { A1_MOCK_4_LISTENING } from "../data/a1Mock4Listening";
import { A1_MOCK_5_LISTENING } from "../data/a1Mock5Listening";
import { A1_MOCK_6_LISTENING } from "../data/a1Mock6Listening";
import { A1_MOCK_7_LISTENING } from "../data/a1Mock7Listening";
import { A1_MOCK_8_LISTENING } from "../data/a1Mock8Listening";
import { A1_MOCK_3_ID, A1_MOCK_3_READING, A1_MOCK_3_LISTENING, A1_MOCK_3_WRITING, A1_MOCK_3_WRITING_TASK, A1_MOCK_3_SPEAKING } from "../data/a1FinalMock3Data";
import { A1_MOCK_2_ID, A1_MOCK_2_READING, A1_MOCK_2_LISTENING, A1_MOCK_2_WRITING, A1_MOCK_2_WRITING_TASK, A1_MOCK_2_SPEAKING } from "../data/a1FinalMock2Data";
import { A1PictureOptions } from "./ListeningPracticeSamplePage";
import { fetchA1MockAudioPlaybackUrl } from "../services/a1AudioService";
import {
  A1_FINAL_MOCK_ID,
  A1_FINAL_MOCK_STORAGE_KEY,
  saveA1MockAttempt,
  scoreA1MockWriting,
  startA1MockAttempt,
} from "../services/a1FinalMockService";
import { A1_GOETHE_READING_MOCK_TEIL1 } from "./A1GoetheReadingMockTeil1Preview";
import { A1_GOETHE_READING_MOCK_TEIL2 } from "./A1GoetheReadingMockTeil2Preview";
import { A1_GOETHE_READING_MOCK_TEIL3 } from "./A1GoetheReadingMockTeil3Preview";
import { A1_GOETHE_LISTENING_MOCK } from "./A1GoetheListeningMockPreview";
import { A1_GOETHE_WRITING_MOCK } from "./A1GoetheWritingMockPreview";
import { A1_FINAL_MOCK_WRITING_TASK } from "../data/a1FinalMockWritingTask";
import A1GoetheSpeakingMockPreview from "./A1GoetheSpeakingMockPreview";
import "./A1GoetheReadingMockTeil1Preview.css";
import "./A1GoetheReadingMockTeil2Preview.css";
import "./A1GoetheReadingMockTeil3Preview.css";
import "./A1GoetheListeningMockPreview.css";
import "./A1GoetheWritingMockPreview.css";
import "./A1GoetheSpeakingMockPreview.css";
import "./A1FinalMockExamPage.css";

const SECTION_DURATIONS = Object.freeze({
  lesen: 25 * 60,
  hoeren: 20 * 60,
  schreiben: 20 * 60,
  sprechen: 15 * 60,
});

const SECTION_LABELS = Object.freeze({
  lesen: "Lesen",
  hoeren: "Hören",
  schreiben: "Schreiben",
  sprechen: "Sprechen",
});

const emptyState = (mockId = A1_FINAL_MOCK_ID) => ({
  version: 1,
  mockId,
  stage: "intro",
  sectionDeadlineMs: null,
  attemptInfo: null,
  lesenAnswers: {},
  hoerenAnswers: {},
  hoerenAudio: {
    "teil-1": "not_started",
    "teil-2": "not_started",
    "teil-3": "not_started",
  },
  schreibenForm: {},
  schreibenText: "",
  speakingProgress: { attempts: {} },
  writingResult: null,
  speakingResult: null,
  sectionScores: {},
  overall: null,
  writingPending: false,
  completed: false,
});

const formatTime = (seconds) => {
  const safe = Math.max(0, Number(seconds) || 0);
  const minutes = String(Math.floor(safe / 60)).padStart(2, "0");
  const secs = String(safe % 60).padStart(2, "0");
  return `${minutes}:${secs}`;
};

const normalizeScore = (correct, total) =>
  Number(((Math.max(0, correct) / Math.max(1, total)) * 25).toFixed(1));

const scoreObjective = (answers, questions, keyForQuestion) => {
  const correct = questions.reduce(
    (count, question) =>
      String(answers?.[keyForQuestion(question)] || "").toLowerCase() ===
      String(question.answer || "").toLowerCase()
        ? count + 1
        : count,
    0,
  );
  return {
    correct,
    total: questions.length,
    score: normalizeScore(correct, questions.length),
    maxScore: 25,
  };
};

const defaultLesenQuestions = [
  ...A1_GOETHE_READING_MOCK_TEIL1.questions.map((question) => ({ ...question, part: "t1" })),
  ...A1_GOETHE_READING_MOCK_TEIL2.questions.map((question) => ({ ...question, part: "t2" })),
  ...A1_GOETHE_READING_MOCK_TEIL3.questions.map((question) => ({ ...question, part: "t3" })),
];

const defaultHoerenQuestions = [
  ...A1_GOETHE_LISTENING_MOCK.teil1.questions.map((question) => ({ ...question, part: "t1" })),
  ...A1_GOETHE_LISTENING_MOCK.teil2.questions.map((question) => ({ ...question, part: "t2" })),
  ...A1_GOETHE_LISTENING_MOCK.teil3.questions.map((question) => ({ ...question, part: "t3" })),
];

const readingKey = (question) => `${question.part}-${question.number}`;
const listeningKey = (question) => `${question.part}-${question.number}`;

const readStoredState = (storageKey, mockId = A1_FINAL_MOCK_ID) => {
  if (typeof window === "undefined") return emptyState(mockId);
  try {
    const parsed = JSON.parse(window.localStorage.getItem(storageKey) || "null");
    if (!parsed || parsed.mockId !== mockId) return emptyState(mockId);
    return restoreFullMockReviewState({ ...emptyState(mockId), ...parsed });
  } catch (_error) {
    return emptyState(mockId);
  }
};

const BinaryChoices = ({ name, value, onChange, disabled = false }) => (
  <div className="a1-goethe-mock-choices" role="radiogroup">
    {[
      ["richtig", "Richtig."],
      ["falsch", "Falsch."],
    ].map(([option, label]) => (
      <label key={option} className="a1-goethe-mock-choice">
        <input
          type="radio"
          name={name}
          checked={value === option}
          onChange={() => onChange(option)}
          disabled={disabled}
        />
        <span>{label}</span>
      </label>
    ))}
  </div>
);

const LetterChoices = ({ name, options, value, onChange, disabled = false }) => (
  <div className="a1-final-mock-letter-choices" role="radiogroup">
    {arrangeMockChoices(options, name).map((option) => (
      <label key={option.id} className="a1-hoeren-mock-option">
        <input
          type="radio"
          name={name}
          checked={value === option.id}
          onChange={() => onChange(option.id)}
          disabled={disabled}
        />
        <span className="a1-hoeren-mock-option-letter">{option.displayId}</span>
        <span className="a1-hoeren-mock-option-copy">
          <strong>{option.label || option.url || option.id}</strong>
          {option.short ? <small>{option.short}</small> : null}
        </span>
      </label>
    ))}
  </div>
);

const ReadingPaper = ({ title, lines }) => (
  <figure className="a1-goethe-mock-paper">
    <figcaption className="sr-only">{title}</figcaption>
    <div className="a1-goethe-mock-paper-copy">
      {lines.map((line, index) => (
        <p key={`${title}-${index}`} className="a1-goethe-mock-paper-line">
          {line}
        </p>
      ))}
    </div>
  </figure>
);

const BrowserPanel = ({ option }) => (
  <article className="a1-goethe-mock-browser-panel">
    <div className="a1-goethe-mock-browser-greenbar"><strong>Internet</strong><span>◧</span></div>
    <div className="a1-goethe-mock-browser-toolbar">
      <span className="a1-goethe-mock-browser-icon">⌂</span>
      <span className="a1-goethe-mock-browser-url">{option.url}</span>
    </div>
    <div className="a1-goethe-mock-browser-page">
      <div className="a1-goethe-mock-browser-visual"><span>{option.id}</span></div>
      <div className="a1-goethe-mock-browser-copy">
        <h3>{option.title}</h3>
        <strong>{option.subtitle}</strong>
        {option.lines.map((line) => <p key={line}>{line}</p>)}
      </div>
    </div>
  </article>
);

const Timetable = ({ option }) => (
  <article className="a1-goethe-mock-timetable-card">
    <div className="a1-goethe-mock-timetable-heading">
      <strong>{option.id}</strong><span>{option.url}</span>
    </div>
    <div className="a1-goethe-mock-table-scroll">
      <table className="a1-goethe-mock-timetable">
        <thead>
          <tr><th></th><th>Bahnhof</th><th>Datum</th><th>Zeit</th><th>Dauer</th><th>Umsteigen</th><th>Angebot</th></tr>
        </thead>
        <tbody>
          {option.rows.map((row, index) => (
            <tr key={`${option.id}-${index}`}>
              {row.map((cell, cellIndex) => <td key={`${option.id}-${index}-${cellIndex}`}>{cell || "\u00a0"}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </article>
);

const NoticeCard = ({ notice }) => (
  <div className={`a1-goethe-mock-notice-card a1-goethe-mock-notice-${notice.kind}`}>
    <div className="a1-goethe-mock-notice-inner">
      <h3>{notice.heading}</h3>
      {notice.lines.map((line, index) =>
        line
          ? <p key={`${notice.heading}-${index}`}>{line}</p>
          : <div key={`${notice.heading}-${index}`} className="a1-goethe-mock-notice-gap" />
      )}
    </div>
  </div>
);

const LockedExamAudio = ({ part, objectKey, idToken, status, onStatusChange, sampleId, mockAudioId="mock-01" }) => {
  const audioRef = useRef(null);
  const [audioUrl, setAudioUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [startedThisMount, setStartedThisMount] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    (sampleId ? fetchA1ExamHorenAudioPlaybackUrl : fetchA1MockAudioPlaybackUrl)({
      sampleId,
      mockId: mockAudioId,
      part,
      key: objectKey,
      idToken,
    })
      .then((result) => {
        if (!active) return;
        setAudioUrl(result.url);
      })
      .catch((loadError) => {
        if (!active) return;
        setError(loadError?.response?.data?.error || loadError?.message || "Could not load the audio.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [idToken, objectKey, part, sampleId, mockAudioId]);

  const startAudio = () => {
    if (loading || status === "ended" || !audioRef.current || !audioUrl) return;
    setError("");
    const audio = audioRef.current;
    audio.currentTime = 0;
    audio.play()
      .then(() => {
        setStartedThisMount(true);
        onStatusChange("started");
      })
      .catch((playError) => {
        setError(playError?.message || "Could not start the audio.");
      });
  };

  return (
    <div className="a1-final-mock-audio">
      <audio
        ref={audioRef}
        src={audioUrl || undefined}
        preload="metadata"
        onTimeUpdate={(event) => {
          const current = Number(event.currentTarget.currentTime || 0);
          const duration = Number(event.currentTarget.duration || 0);
          setProgress(duration > 0 ? Math.min(100, Math.round((current / duration) * 100)) : 0);
        }}
        onEnded={() => {
          setProgress(100);
          onStatusChange("ended");
        }}
      />
      <div>
        <strong>Exam audio · {part.replace("teil-", "Teil ")}</strong>
        <p>Once started, this audio cannot be paused or restarted during the same exam session.</p>
      </div>
      <div className="a1-final-mock-audio-progress" aria-label={`Audio progress ${progress}%`}>
        <span style={{ width: `${progress}%` }} />
      </div>
      {status === "ended" ? (
        <strong className="a1-final-mock-audio-done">Audio finished</strong>
      ) : (
        <button
          type="button"
          onClick={startAudio}
          disabled={loading || !audioUrl || startedThisMount}
        >
          {loading
            ? "Preparing audio …"
            : startedThisMount
              ? "Audio playing …"
              : status === "started"
                ? "Restart interrupted audio"
                : "Start audio"}
        </button>
      )}
      {error ? <p className="a1-final-mock-error">{error}</p> : null}
    </div>
  );
};

const SectionHeader = ({ label, secondsLeft, attemptInfo }) => (
  <div className="a1-final-mock-sectionbar">
    <div>
      <span>Full mock · {FULL_MOCK_SKILLS.findIndex((step) => label.startsWith(step.label)) + 1}/4</span>
      <strong>{label}</strong>
    </div>
    <div>
      <span>Time left</span>
      <strong className={secondsLeft <= 120 ? "warning" : ""}>{formatTime(secondsLeft)}</strong>
    </div>
    <div>
      <span>Attempt</span>
      <strong>{attemptInfo?.firstAttempt ? "Readiness 1" : `Practice ${attemptInfo?.attemptNumber || ""}`}</strong>
    </div>
  </div>
);

function A1TimedMockExamPage({ mockId = A1_FINAL_MOCK_ID }) {
  useAssessmentRestriction();
  const { idToken, user } = useAuth();
  const isMock2 = mockId === A1_MOCK_2_ID;
  const isMock3 = mockId === A1_MOCK_3_ID;
  const isKombi = /^a1-mock-0[4-8]$/.test(mockId);
  const kombiNumber = isKombi ? Number(mockId.slice(-2)) : 0;
  const kombiSet = isKombi ? A1_KOMBI_TASK_SETS[kombiNumber] : null;
  const isAdditionalMock = isMock2 || isMock3 || isKombi;
  const title = isKombi ? `A1 Mock ${kombiNumber}${kombiNumber > 8 ? " · Kombiprüfung" : ""}` : isMock3 ? "A1 Mock 3" : isMock2 ? "A1 Mock 2" : "A1 Final Mock Exam";
  const hasPublishedListening = ["a1-mock-04", "a1-mock-05", "a1-mock-06", "a1-mock-07", "a1-mock-08"].includes(mockId);
  const listening = mockId==="a1-mock-08" ? A1_MOCK_8_LISTENING : mockId==="a1-mock-07" ? A1_MOCK_7_LISTENING : mockId==="a1-mock-06" ? A1_MOCK_6_LISTENING : mockId==="a1-mock-05" ? A1_MOCK_5_LISTENING : mockId==="a1-mock-04" ? A1_MOCK_4_LISTENING : isMock3 ? A1_MOCK_3_LISTENING : isMock2 ? A1_MOCK_2_LISTENING : A1_GOETHE_LISTENING_MOCK;
  const writing = isKombi ? kombiSet.writing : isMock3 ? A1_MOCK_3_WRITING : isMock2 ? A1_MOCK_2_WRITING : A1_GOETHE_WRITING_MOCK;
  const writingTask = isKombi ? {situation:writing.teil2.situation,points:writing.teil2.points} : isMock3 ? A1_MOCK_3_WRITING_TASK : isMock2 ? A1_MOCK_2_WRITING_TASK : A1_FINAL_MOCK_WRITING_TASK;
  const lesenScoredQuestions = useMemo(() => isKombi
    ? Array.from({length:15},(_,i)=>({number:i+1,part:`t${i<5?1:i<10?2:3}`}))
    : isAdditionalMock
      ? Object.values(isMock3 ? A1_MOCK_3_READING : A1_MOCK_2_READING).flatMap((part, i) => part.questions.map(question => ({ ...question, part: `t${i + 1}` })))
      : defaultLesenQuestions, [isAdditionalMock, isMock3, isKombi]);
  const hoerenScoredQuestions = useMemo(() => isKombi && !hasPublishedListening ? [] : isAdditionalMock
    ? [listening.teil1, listening.teil2, listening.teil3].flatMap((part, i) => part.questions.map(question => ({ ...question, part: `t${i + 1}` })))
    : defaultHoerenQuestions, [isAdditionalMock, listening, isKombi, mockId, hasPublishedListening]);
  const storageKey = `${isAdditionalMock ? `falowen:a1-final-mock:${mockId}` : A1_FINAL_MOCK_STORAGE_KEY}:${user?.uid || "guest"}`;
  const [exam, setExam] = useState(() => readStoredState(storageKey, mockId));
  const hasHoren = !isKombi || (hasPublishedListening && (exam.assessmentVersion==="four-module-v2" || (!exam.attemptInfo && exam.stage==="intro")));
  const isKombiThree = isKombi && !hasHoren;
  const showFullMockGuide = !isKombiThree;
  // The original Mocks 01–03 already use this shared four-step guide.
  // For 04/05 derive completed steps from navigation until the server releases
  // objective scores at the end; never fabricate intermediate grades.
  const completedSkillKeys = isKombi && hasHoren
    ? ["lesen","hoeren","schreiben","sprechen"].slice(0, Math.max(0, ["lesen","hoeren","schreiben","sprechen","result"].indexOf(exam.stage)))
    : FULL_MOCK_SKILLS.filter(skill => Object.prototype.hasOwnProperty.call(exam.sectionScores || {}, skill.key)).map(skill => skill.key);
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const timeoutHandledRef = useRef("");
  const saveTimerRef = useRef(null);
  const lastAutosaveStageRef = useRef("");
  const completionSaveRef = useRef("");
  const completionRetryCountRef = useRef(0);
  const savedCompletionToastRef = useRef("");
  const savedStageToastRef = useRef("");
  const completionRetryTimerRef = useRef(null);
  const [completionRetryNonce, setCompletionRetryNonce] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const persistedState = {
      ...exam,
      clientSavedAtMs: Date.now(),
    };

    if (typeof window !== "undefined") {
      window.localStorage.setItem(storageKey, JSON.stringify(persistedState));
    }

    if (!exam.attemptInfo?.attemptId || !idToken || (exam.completed && !exam.writingPending)) return undefined;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);

    const stageIdentity = `${exam.attemptInfo.attemptId}:${exam.stage}`;
    const stageChanged = stageIdentity !== lastAutosaveStageRef.current;
    lastAutosaveStageRef.current = stageIdentity;
    saveTimerRef.current = window.setTimeout(() => {
      saveA1MockAttempt({
        idToken,
        attemptId: exam.attemptInfo.attemptId,
        section: exam.stage,
        state: persistedState,
        sectionScores: exam.sectionScores,
        status: "in_progress",
        overall: exam.overall,
      }).then(() => {
        const stageKey = `${exam.attemptInfo.attemptId}:${exam.stage}`;
        if (savedStageToastRef.current !== stageKey) {
          savedStageToastRef.current = stageKey;
          announceExamSuccess("Mock progress saved successfully.");
        }
      }).catch((saveError) => {
        console.error("Could not autosave A1 mock", saveError);
      });
    }, stageChanged ? 0 : 12000);

    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [exam, idToken, storageKey]);

  useEffect(() => {
    const attemptId = exam.attemptInfo?.attemptId;
    if (!exam.completed || exam.writingPending || !attemptId || !idToken) return undefined;

    const completionKey = `${attemptId}:${Number(exam.overall?.score || 0)}:${completionRetryNonce}`;
    if (completionSaveRef.current === completionKey) return undefined;
    completionSaveRef.current = completionKey;

    let cancelled = false;

    saveA1MockAttempt({
      idToken,
      attemptId,
      section: "result",
      state: exam,
      sectionScores: exam.sectionScores,
      status: "completed",
      overall: exam.overall,
    })
      .then((response) => {
        if (cancelled) return;
        if (response?.completionSync && response.completionSync.ok === false) {
          const syncError = new Error(response.completionSync.error || "Could not sync final mock result.");
          syncError.retryable = true;
          throw syncError;
        }
        if (isKombi) {
          if (!response?.verifiedOverall || !response?.verifiedSectionScores || !response?.readingAnswerKey ||
            (hasPublishedListening && exam.assessmentVersion==="four-module-v2" && !response?.listeningAnswerKey)) {
            throw new Error("Falowen has not returned the verified Kombiprüfung result.");
          }
          completionSaveRef.current = `${attemptId}:${Number(response.verifiedOverall.score)}:${completionRetryNonce}`;
          setExam(current => ({...current,overall:response.verifiedOverall,sectionScores:response.verifiedSectionScores,readingAnswerKey:response.readingAnswerKey,...(response.listeningAnswerKey ? {listeningAnswerKey:response.listeningAnswerKey} : {}),verificationPending:false}));
        }
        if (savedCompletionToastRef.current !== attemptId) {
          savedCompletionToastRef.current = attemptId;
          announceExamSuccess("A1 mock result saved successfully.");
        }
        completionRetryCountRef.current = 0;
        if (completionRetryTimerRef.current) {
          window.clearTimeout(completionRetryTimerRef.current);
          completionRetryTimerRef.current = null;
        }
      })
      .catch((saveError) => {
        if (cancelled) return;
        console.error("Could not finalize A1 mock result sync", saveError);
        completionSaveRef.current = "";

        const retryIndex = Math.min(completionRetryCountRef.current, 3);
        const retryDelay = [3000, 10000, 30000, 60000][retryIndex];
        completionRetryCountRef.current += 1;

        if (completionRetryTimerRef.current) {
          window.clearTimeout(completionRetryTimerRef.current);
        }
        completionRetryTimerRef.current = window.setTimeout(() => {
          completionRetryTimerRef.current = null;
          setCompletionRetryNonce((value) => value + 1);
        }, retryDelay);
      });

    return () => {
      cancelled = true;
    };
  }, [
    completionRetryNonce,
    exam.completed,
    exam.attemptInfo?.attemptId,
    exam.overall,
    exam.sectionScores,
    exam,
    idToken,
    isKombi,
  ]);

  useEffect(
    () => () => {
      if (completionRetryTimerRef.current) {
        window.clearTimeout(completionRetryTimerRef.current);
      }
    },
    [],
  );

  const secondsLeft = useMemo(() => {
    if (!exam.sectionDeadlineMs || !SECTION_DURATIONS[exam.stage]) return 0;
    return Math.max(0, Math.ceil((Number(exam.sectionDeadlineMs) - now) / 1000));
  }, [exam.sectionDeadlineMs, exam.stage, now]);

  const moveToSection = useCallback((stage, patch = {}) => {
    setExam((current) => ({
      ...current,
      ...patch,
      stage,
      sectionDeadlineMs: Date.now() + (isKombiThree && stage === "schreiben" ? 15 * 60 : SECTION_DURATIONS[stage]) * 1000,
    }));
    timeoutHandledRef.current = "";
    const previousSection = { hoeren: "Lesen", schreiben: hasHoren ? "Hören" : "Lesen", sprechen: "Schreiben" }[stage];
    if (previousSection) announceExamSuccess(`${previousSection} completed successfully. Continue to ${{ hoeren: "Hören", schreiben: "Schreiben", sprechen: "Sprechen" }[stage]}.`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [isKombiThree,hasHoren]);

  const startExam = async ({ forceNew = false } = {}) => {
    if (busy) return;
    setBusy("start");
    setError("");
    try {
      if (forceNew && exam.completed && exam.attemptInfo?.attemptId) {
        await saveA1MockAttempt({
          idToken,
          attemptId: exam.attemptInfo.attemptId,
          section: "result",
          state: exam,
          sectionScores: exam.sectionScores,
          status: "completed",
          overall: exam.overall,
        });
      }

      const response = await startA1MockAttempt({ idToken, mockId });
      if (response?.resumed && response?.state) {
        const sameLocalAttempt = exam.attemptInfo?.attemptId === response.attemptId;
        const localSavedAt = Number(exam.clientSavedAtMs || 0);
        const serverSavedAt = Number(response.state?.clientSavedAtMs || 0);
        const newestState =
          sameLocalAttempt && localSavedAt > serverSavedAt
            ? exam
            : response.state;

        setExam({ ...emptyState(mockId), ...newestState,
          assessmentVersion:response.assessmentVersion || newestState.assessmentVersion,
          attemptInfo: {
          attemptId: response.attemptId,
          attemptNumber: response.attemptNumber,
          firstAttempt: response.firstAttempt,
        }});
        announceExamSuccess("A1 mock resumed successfully.");
        return;
      }

      const next = {
        ...emptyState(mockId),
        ...(isKombi ? {assessmentVersion:response.assessmentVersion || "three-module-v1", verificationPending:false} : {}),
        stage: "lesen",
        sectionDeadlineMs: Date.now() + SECTION_DURATIONS.lesen * 1000,
        attemptInfo: {
          attemptId: response.attemptId,
          attemptNumber: response.attemptNumber,
          firstAttempt: response.firstAttempt,
        },
      };
      setExam(next);
      announceExamSuccess("A1 mock started successfully.");
    } catch (startError) {
      setError(startError?.message || "Could not start the mock exam.");
    } finally {
      setBusy("");
    }
  };

  const submitLesen = useCallback(() => {
    const result = isKombi ? null : scoreObjective(exam.lesenAnswers, lesenScoredQuestions, readingKey);
    moveToSection(hasHoren ? "hoeren" : "schreiben", {
      sectionScores: isKombi ? exam.sectionScores : { ...exam.sectionScores, lesen: result.score },
      lesenResult: result,
    });
  }, [exam.lesenAnswers, exam.sectionScores, moveToSection, lesenScoredQuestions, isKombi,hasHoren]);

  const submitHoeren = useCallback(() => {
    const result = isKombi ? null : scoreObjective(exam.hoerenAnswers, hoerenScoredQuestions, listeningKey);
    moveToSection("schreiben", {
      sectionScores: isKombi ? exam.sectionScores : { ...exam.sectionScores, hoeren: result.score },
      hoerenResult: result,
    });
  }, [exam.hoerenAnswers, exam.sectionScores, moveToSection, hoerenScoredQuestions,isKombi]);

  const submitSchreiben = useCallback(async () => {
    if (busy) return;
    setBusy("schreiben");
    setError("");
    try {
      const result = await scoreA1MockWriting({
        mockId,
        formValues: exam.schreibenForm,
        text: exam.schreibenText,
        attemptId: exam.attemptInfo?.attemptId || "",
        idToken,
      });
      moveToSection("sprechen", {
        writingResult: result,
        writingPending: false,
        sectionScores: { ...exam.sectionScores, schreiben: Number(result?.score || 0) },
        speakingProgress: exam.speakingProgress || { attempts: {} },
      });
    } catch (markError) {
      // Submission and grading are separate. The student keeps the text and
      // moves to Sprechen; no final score is released until retry succeeds.
      moveToSection("sprechen", { writingPending: true });
      setError("");
    } finally {
      setBusy("");
    }
  }, [busy, mockId, exam.attemptInfo?.attemptId, exam.schreibenForm, exam.schreibenText, exam.sectionScores, exam.speakingProgress, idToken, moveToSection]);

  const retryPendingWriting = async () => {
    if (busy || !exam.writingPending) return;
    setBusy("schreiben"); setError("");
    try {
      const result = await scoreA1MockWriting({ mockId, formValues: exam.schreibenForm, text: exam.schreibenText, attemptId: exam.attemptInfo?.attemptId || "", idToken });
      setExam(current => {
        const sectionScores = {...current.sectionScores, schreiben:Number(result?.score || 0)};
        const total = Number(Object.values(sectionScores)
          .reduce((sum, n) => sum + Number(n || 0), 0).toFixed(1));
        return {...current, writingResult:result, writingPending:false, sectionScores,
          overall:current.completed ? (isKombi ? null : {score:total, maxScore:100, passed:total >= 60}) : current.overall,
          ...(isKombi ? {verificationPending:true} : {})};
      });
    } catch (markError) {
      setError(getMockWritingSubmissionError(markError));
    } finally { setBusy(""); }
  };

  const finishExamWithSpeaking = useCallback((speakingResult) => {
    setExam((current) => {
      const scores = {
        ...current.sectionScores,
        sprechen: Number(speakingResult?.score || 0),
      };
      const overallScore = Number(
        Object.values(scores).reduce((sum, value) => sum + Number(value || 0), 0).toFixed(1),
      );
      return {
        ...current,
        stage: "result",
        sectionDeadlineMs: null,
        speakingResult,
        sectionScores: scores,
        overall: isKombi ? null : {
          score: overallScore,
          maxScore: 100,
          passed: overallScore >= 60,
        },
        ...(isKombi ? {verificationPending:true} : {}),
        completed: true,
      };
    });
    announceExamSuccess("A1 mock completed! Saving your final result.");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [isKombi]);

  useEffect(() => {
    if (!SECTION_DURATIONS[exam.stage] || exam.stage === "sprechen" || secondsLeft > 0) return;
    if (timeoutHandledRef.current === exam.stage) return;
    timeoutHandledRef.current = exam.stage;

    if (exam.stage === "lesen") submitLesen();
    if (exam.stage === "hoeren") submitHoeren();
    if (exam.stage === "schreiben") submitSchreiben();
  }, [exam.stage, secondsLeft, submitLesen, submitHoeren, submitSchreiben]);

  const setLesenAnswer = (key, value) =>
    setExam((current) => ({ ...current, lesenAnswers: { ...current.lesenAnswers, [key]: value } }));
  const setHoerenAnswer = (key, value) =>
    setExam((current) => ({ ...current, hoerenAnswers: { ...current.hoerenAnswers, [key]: value } }));

  const allHoerenAudioEnded = Object.values(exam.hoerenAudio || {}).every((status) => status === "ended");

  const speakingProgressHandler = useCallback((progress) => {
    setExam((current) => ({
      ...current,
      speakingProgress: {
        ...current.speakingProgress,
        ...progress,
      },
    }));
  }, []);

  const strongestAndWeakest = useMemo(() => {
    const entries = Object.entries(exam.sectionScores || {}).filter(([, score]) => Number.isFinite(Number(score)));
    if (!entries.length) return { strongest: "", weakest: "" };
    const sorted = [...entries].sort((a, b) => Number(b[1]) - Number(a[1]));
    return {
      strongest: SECTION_LABELS[sorted[0][0]] || sorted[0][0],
      weakest: SECTION_LABELS[sorted[sorted.length - 1][0]] || sorted[sorted.length - 1][0],
    };
  }, [exam.sectionScores]);

  const renderLesen = () => (
    <>
      <SectionHeader label="Lesen · 25 min" secondsLeft={secondsLeft} attemptInfo={exam.attemptInfo} />
      <article className="a1-goethe-mock-exam">
        <header className="a1-goethe-mock-header">
          <p className="a1-goethe-mock-kicker">A1 · Lesen</p>
          <h1>{isAdditionalMock ? "Goethe-Zertifikat A1: Lesen (Übungstest)" : "Teil 1–3"}</h1>
          <p>Bearbeiten Sie alle 15 Aufgaben. Nach der Abgabe können Sie nicht zurückgehen.</p>
        </header>

        {isKombi ? <A1KombiReadingSection mockNumber={kombiNumber} answers={exam.lesenAnswers} onChange={setLesenAnswer} /> : isMock3 ? <A1Mock3ReadingSection answers={exam.lesenAnswers} onChange={setLesenAnswer} /> : isMock2 ? <A1Mock2Reading answers={exam.lesenAnswers} onChange={setLesenAnswer} /> : <>
        <section className="a1-final-mock-part">
          <h2>Teil 1</h2>
          <p>Lesen Sie die beiden Texte. Kreuzen Sie an: Richtig oder Falsch.</p>

          <section className="a1-goethe-mock-question a1-goethe-mock-question-example">
            <h3>Beispiel 0</h3>
            <p className="a1-goethe-mock-statement">{A1_GOETHE_READING_MOCK_TEIL1.example.statement}</p>
            <ReadingPaper title={A1_GOETHE_READING_MOCK_TEIL1.text1.title} lines={A1_GOETHE_READING_MOCK_TEIL1.text1.body} />
            <BinaryChoices name="lesen-example-1" value={A1_GOETHE_READING_MOCK_TEIL1.example.answer} onChange={() => {}} disabled />
          </section>

          {A1_GOETHE_READING_MOCK_TEIL1.questions.map((question, index) => (
            <section className="a1-goethe-mock-question" key={question.number}>
              <h3>Aufgabe {question.number}</h3>
              <p className="a1-goethe-mock-statement">{question.statement}</p>
              {index === 2 ? (
                <ReadingPaper title={A1_GOETHE_READING_MOCK_TEIL1.text2.title} lines={A1_GOETHE_READING_MOCK_TEIL1.text2.body} />
              ) : null}
              <BinaryChoices
                name={`lesen-t1-${question.number}`}
                value={exam.lesenAnswers[`t1-${question.number}`] || ""}
                onChange={(value) => setLesenAnswer(`t1-${question.number}`, value)}
              />
            </section>
          ))}
        </section>

        <section className="a1-final-mock-part">
          <h2>Teil 2</h2>
          <p>Welche Anzeige passt? Kreuzen Sie an: a oder b.</p>
          {A1_GOETHE_READING_MOCK_TEIL2.questions.map((question) => (
            <section className="a1-goethe-mock-question" key={question.number}>
              <h3>Aufgabe {question.number}</h3>
              <p className="a1-goethe-mock-statement">{question.statement}</p>
              {question.timetable ? (
                <div className="a1-goethe-mock-timetable-stack">
                  {question.options.map((option) => <Timetable key={option.id} option={option} />)}
                </div>
              ) : (
                <div className="a1-goethe-mock-website-grid">
                  {question.options.map((option) => <BrowserPanel key={option.id} option={option} />)}
                </div>
              )}
              <LetterChoices
                name={`lesen-t2-${question.number}`}
                options={question.options}
                value={exam.lesenAnswers[`t2-${question.number}`] || ""}
                onChange={(value) => setLesenAnswer(`t2-${question.number}`, value)}
              />
            </section>
          ))}
        </section>

        <section className="a1-final-mock-part">
          <h2>Teil 3</h2>
          <p>Lesen Sie die Hinweise. Kreuzen Sie an: Richtig oder Falsch.</p>
          {A1_GOETHE_READING_MOCK_TEIL3.questions.map((question) => (
            <section className="a1-goethe-mock-question a1-goethe-mock-teil3-question" key={question.number}>
              <h3>Aufgabe {question.number}</h3>
              <p className="a1-goethe-mock-location">{question.location}</p>
              <NoticeCard notice={question.notice} />
              <p className="a1-goethe-mock-teil3-statement">{question.statement}</p>
              <BinaryChoices
                name={`lesen-t3-${question.number}`}
                value={exam.lesenAnswers[`t3-${question.number}`] || ""}
                onChange={(value) => setLesenAnswer(`t3-${question.number}`, value)}
              />
            </section>
          ))}
        </section>

        </>}
        <div className="a1-final-mock-submitbar">
          <span>{Object.keys(exam.lesenAnswers).length}/15 answered</span>
          <button type="button" onClick={submitLesen}>Submit Lesen → {hasHoren ? "Hören" : "Schreiben"}</button>
        </div>
      </article>
    </>
  );

  const renderHoerenQuestions = (partName, config) => (
    <section className="a1-hoeren-mock-part">
      <header className="a1-hoeren-mock-part-header">
        <h2>{config.title}</h2>
        <p>{config.instruction}</p>
        <p><strong>{config.responseInstruction}</strong></p>
      </header>

      <LockedExamAudio
        sampleId={listening.sampleId}
        mockAudioId={hasPublishedListening ? mockId.replace("a1-", "") : "mock-01"}
        part={partName}
        objectKey={config.audioObjectKey}
        idToken={idToken}
        status={exam.hoerenAudio?.[partName] || "not_started"}
        onStatusChange={(status) =>
          setExam((current) => ({
            ...current,
            hoerenAudio: { ...current.hoerenAudio, [partName]: status },
          }))
        }
      />

      {config.example ? (
        <section className="a1-hoeren-mock-question a1-goethe-mock-question-example">
          <p className="a1-hoeren-mock-number">Beispiel · nicht bewertet</p>
          <h3>{config.example.question}</h3>
          <ul>{config.example.options.map(option => <li key={option.id}>{option.id}) {option.label}</li>)}</ul>
        </section>
      ) : null}

      {config.questions.map((question) => {
        const partShort = partName.replace("teil-", "t");
        const key = `${partShort}-${question.number}`;
        return (
          <section className="a1-hoeren-mock-question" key={key}>
            <p className="a1-hoeren-mock-number">Aufgabe {question.number}</p>
            <p className="a1-hoeren-mock-context">{question.context}</p>
            <h3>{question.question || question.statement}</h3>
            {isMock2 && question.options?.some(option => option.picture) ? (
              <A1PictureOptions name={`hoeren-${key}`} options={question.options} value={exam.hoerenAnswers[key] || ""} onChange={(value) => setHoerenAnswer(key, value)} />
            ) : question.options ? (
              <LetterChoices
                name={`hoeren-${key}`}
                options={question.options}
                value={exam.hoerenAnswers[key] || ""}
                onChange={(value) => setHoerenAnswer(key, value)}
              />
            ) : (
              <BinaryChoices
                name={`hoeren-${key}`}
                value={exam.hoerenAnswers[key] || ""}
                onChange={(value) => setHoerenAnswer(key, value)}
              />
            )}
          </section>
        );
      })}
    </section>
  );

  const renderHoeren = () => (
    <>
      <SectionHeader label="Hören · max. 20 min" secondsLeft={secondsLeft} attemptInfo={exam.attemptInfo} />
      <article className="a1-goethe-mock-exam a1-hoeren-mock-exam">
        <header className="a1-goethe-mock-header">
          <p className="a1-goethe-mock-kicker">A1 · Hören</p>
          <h1>Teil 1–3</h1>
          <p>Start each exam audio once. It will play without pause until it ends.</p>
        </header>

        {renderHoerenQuestions("teil-1", listening.teil1)}
        {renderHoerenQuestions("teil-2", listening.teil2)}
        {renderHoerenQuestions("teil-3", listening.teil3)}

        <div className="a1-final-mock-submitbar">
          <span>{Object.keys(exam.hoerenAnswers).length}/15 answered</span>
          <button type="button" onClick={submitHoeren} disabled={!allHoerenAudioEnded}>
            {allHoerenAudioEnded ? "Submit Hören → Schreiben" : "Finish all three audios first"}
          </button>
        </div>
      </article>
    </>
  );

  const renderSchreiben = () => {
    const wordCount = exam.schreibenText.trim() ? exam.schreibenText.trim().split(/\s+/).length : 0;
    return (
      <>
        <SectionHeader label={isKombiThree ? "Schreiben · 15 min" : "Schreiben · 20 min"} secondsLeft={secondsLeft} attemptInfo={exam.attemptInfo} />
        <article className={`a1-goethe-mock-exam a1-schreiben-mock-exam${isAdditionalMock ? " a1-mock2-writing" : ""}`}>
          <header className="a1-goethe-mock-header">
            <p className="a1-goethe-mock-kicker">A1 · Schreiben</p>
            <h1>Teil 1–2</h1>
            <p>Teil 1 is marked automatically. Teil 2 is marked by Falowen at A1 standard.</p>
          </header>

          <section className="a1-schreiben-part">
            <header className="a1-schreiben-part-header">
              <h2>Teil 1</h2>
              {writing.teil1.scenario.map((line) => <p key={line}>{line}</p>)}
              <p><strong>{writing.teil1.instruction}</strong></p>
            </header>

            <div className="a1-schreiben-form-paper">
              <div className="a1-schreiben-form-header">
                <div><strong>{isKombi ? "ANMELDEFORMULAR" : isAdditionalMock ? "SPRACHSCHULE" : "REISEBÜRO"}</strong><span>{isKombi ? `A1 Mock ${kombiNumber} · Teil 1` : isAdditionalMock ? "Berlin" : "Stadttour & Ausflug"}</span></div>
                <div className="a1-schreiben-form-title">ANMELDUNG</div>
              </div>
              <div className="a1-schreiben-form-body">
                {writing.teil1.formRows.map((field) => {
                  if (field.kind === "prefilled") {
                    return (
                      <div
                        className={field.example ? "a1-schreiben-form-row a1-schreiben-form-example" : "a1-schreiben-form-row"}
                        key={field.label}
                      >
                        <span className="a1-schreiben-form-label">{field.label}</span>
                        <span className="a1-schreiben-form-prefilled">
                          {field.value}
                          {field.example ? <small>Beispiel (0)</small> : null}
                        </span>
                      </div>
                    );
                  }

                  if (field.kind === "choice") {
                    return (
                      <fieldset className="a1-schreiben-form-row a1-schreiben-form-choice-row" key={field.number}>
                        <legend className="a1-schreiben-form-label">{field.label}</legend>
                        <span className="a1-schreiben-form-number">{field.number}</span>
                        <div className="a1-schreiben-form-choice-list">
                          {field.options.map((option) => (
                            <label key={option.value}>
                              <input
                                type="radio"
                                name={`a1-final-mock-form-${field.number}`}
                                value={option.value}
                                checked={(exam.schreibenForm?.[field.number] || "") === option.value}
                                onChange={(event) =>
                                  setExam((current) => ({
                                    ...current,
                                    schreibenForm: {
                                      ...current.schreibenForm,
                                      [field.number]: event.target.value,
                                    },
                                  }))
                                }
                              />
                              <span>{option.label}</span>
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    );
                  }

                  return (
                    <label className="a1-schreiben-form-row" key={field.number}>
                      <span className="a1-schreiben-form-label">{field.label}</span>
                      <span className="a1-schreiben-form-number">{field.number}</span>
                      <input
                        type="text"
                        aria-label={`Aufgabe ${field.number}: ${field.label}`}
                        value={exam.schreibenForm?.[field.number] || ""}
                        onChange={(event) =>
                          setExam((current) => ({
                            ...current,
                            schreibenForm: { ...current.schreibenForm, [field.number]: event.target.value },
                          }))
                        }
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="a1-schreiben-part">
            <header className="a1-schreiben-part-header">
              <h2>Teil 2</h2>
              <p>{writingTask.situation}</p>
              <p><strong>{writing.teil2.instruction}</strong></p>
            </header>
            <div className="a1-schreiben-letter-task">
              <div className="a1-schreiben-three-points">
                {writingTask.points.map((point, index) => (
                  <div className="a1-schreiben-point" key={point}>
                    <span>{index + 1}</span><p>{point}</p>
                  </div>
                ))}
              </div>
              <p className="a1-schreiben-reminder">{writing.teil2.reminder}</p>
              <label className="a1-schreiben-textarea-label" htmlFor="a1-final-mock-letter">Ihre E-Mail</label>
              <textarea
                id="a1-final-mock-letter"
                value={exam.schreibenText}
                onChange={(event) => setExam((current) => ({ ...current, schreibenText: event.target.value }))}
                rows={11}
                placeholder="" autoComplete="off"
              />
              <div className="a1-schreiben-word-count">Wörter: <strong>{wordCount}</strong> · Ziel: ungefähr 30</div>
            </div>
          </section>

          {error ? <p className="a1-final-mock-error">{error}</p> : null}
          <div className="a1-final-mock-submitbar">
            <span>Falowen feedback is shown only after the full mock.</span>
            <button type="button" onClick={submitSchreiben} disabled={busy === "schreiben"}>
              {busy === "schreiben" ? "Marking Schreiben …" : "Submit Schreiben → Sprechen"}
            </button>
          </div>
        </article>
      </>
    );
  };

  const renderResult = () => {
    const overall = exam.overall || { score: 0, maxScore: 100, passed: false };
    const attemptLabel = exam.attemptInfo?.firstAttempt
      ? "First readiness attempt"
      : `Practice Attempt ${exam.attemptInfo?.attemptNumber || ""}`;

    return (
      <article className="a1-final-mock-result">
        <header>
          <p className="a1-goethe-mock-kicker">{title}</p>
          <h1>{overall.score}% — {overall.passed ? "PASSED" : "NEEDS MORE PRACTICE"}</h1>
          <p>{attemptLabel}</p>
          {isKombiThree ? <p>Verified points: {overall.points}/{overall.maxPoints || 75}</p> : null}
        </header>

        {showFullMockGuide ? <FullMockGuide level="A1" stage="result" completedSkills={completedSkillKeys} complete={exam.completed} /> : <p>Verified three-module attempt · Hören not assessed</p>}
        <div className="a1-final-mock-scoregrid">
          {(isKombiThree ? ["lesen","schreiben","sprechen"] : ["lesen", "hoeren", "schreiben", "sprechen"]).map((key) => (
            <div key={key}>
              <span>{SECTION_LABELS[key]}</span>
              <strong>{Number(exam.sectionScores?.[key] || 0).toFixed(1)}/25</strong>
            </div>
          ))}
        </div>

        <div className="a1-final-mock-insight">
          <p><strong>Strongest area:</strong> {strongestAndWeakest.strongest}</p>
          <p><strong>Area to practise next:</strong> {strongestAndWeakest.weakest}</p>
        </div>

        <section className="a1-final-mock-review">
          <h2>Lesen review</h2>
          {lesenScoredQuestions.map((question) => {
            const key = readingKey(question);
            const submitted = exam.lesenAnswers?.[key] || "—";
            const correct = String(submitted).toLowerCase() === String(isKombi ? exam.readingAnswerKey?.[key] : question.answer).toLowerCase();
            return (
              <div className={correct ? "correct" : "incorrect"} key={key}>
                <strong>Aufgabe {question.number}</strong>
                <span>Your answer: {question.options?.length >= 3 ? mockDisplayAnswer(question.options, submitted, `${question.options.some(option => option.picture) ? "a1-picture-" : ""}hoeren-${key}`) : submitted}</span>
                <span>Correct answer: {isKombi ? exam.readingAnswerKey?.[key] : question.part === "t2" && isAdditionalMock && question.explanation ? `Text ${question.answer.toUpperCase()}` : question.answer}</span>
                {question.explanation ? <p className="a1-mock2-explanation">{question.explanation}</p> : null}
              </div>
            );
          })}
        </section>

        {hasHoren ? <MockListeningReview rows={hoerenScoredQuestions.map(question => {
          const key = listeningKey(question);
          const display = value => question.options?.length >= 3
            ? mockDisplayAnswer(question.options, value, `${isMock2 && question.options.some(option => option.picture) ? "a1-picture-" : ""}hoeren-${key}`)
            : String(value).toUpperCase();
          return listeningReviewRow({ number: question.number, part: key.split("-")[0].slice(1),
            question: question.question || question.statement, explanation: question.explanation,
            submitted: exam.hoerenAnswers?.[key], expected: isKombi ? exam.listeningAnswerKey?.[key] : question.answer, display });
        })}/> : null}

        <section className="a1-final-mock-feedback">
          <h2>Schreiben feedback</h2>
          {isAdditionalMock && !isKombi ? <details><summary>Musterlösung · {isMock3 ? "E-Mail an Anna" : "E-Mail an Markus"}</summary><p className="a1-mock2-model-answer">{writingTask.modelAnswer}</p><p>Ein mögliches Beispiel. Andere passende Antworten sind möglich.</p></details> : null}
          <p><strong>Form:</strong> {exam.writingResult?.form?.score || 0}/10</p>
          <div className="a1-final-mock-review">
            {(exam.writingResult?.form?.fields || []).map((field) => (
              <div className={field.correct ? "correct" : "incorrect"} key={field.number}>
                <strong>Form {field.number}</strong>
                <span>Your answer: {field.submitted || "—"}</span>
                <span>Expected: {field.expected}</span>
              </div>
            ))}
          </div>
          <p><strong>Email:</strong> {exam.writingResult?.letter?.score || 0}/15</p>
          <p>{exam.writingResult?.letter?.feedback_en}</p>
          {exam.writingResult?.letter?.level_mismatch ? (
            <p className="a1-final-mock-level-note">
              This response uses language that is noticeably above typical A1 level. Practise the same task again using simpler A1 structures.
            </p>
          ) : null}
          <WritingMistakeList corrections={exam.writingResult?.letter?.corrections} level="A1"/>

        </section>

        <section className="a1-final-mock-feedback">
          <h2>Sprechen feedback</h2>
          <p>{exam.speakingResult?.overall_feedback_en}</p>
          {["teil1", "teil2", "teil3"].map((key) => {
            const task = exam.speakingProgress?.attempts?.[key];
            const part = exam.speakingResult?.parts?.[key];
            return (
              <div className="a1-final-mock-speaking-review" key={key}>
                <strong>{key.replace("teil", "Teil ")} · {part?.score || 0}/{part?.maxScore || (key === "teil1" ? 9 : 8)}</strong>
                <p>Transcript: {task?.transcript || "No answer submitted."}</p>
                <p>{part?.feedback_en}</p>
                {part?.corrected_example_de ? <small>German example: {part.corrected_example_de}</small> : null}
              </div>
            );
          })}
        </section>

        <FullMockRecovery level="A1" sectionScores={exam.sectionScores} onRetake={() => startExam({ forceNew: true })} retakeDisabled={busy === "start"} retakeNote="Completed attempts stay recorded; a retake starts again from Lesen." />
        <div className="a1-final-mock-result-actions">
          <a href="/exams/overview">Continue in Exams Room</a>
          <a href="/exams/speaking">More Sprechen practice</a>
          
        </div>

        <p className="a1-final-mock-certificate-note">
          {isAdditionalMock ? "This mock is repeatable readiness practice and does not add a new certificate assignment." : "Only your first verified result counts toward A1 certificate eligibility. Retakes are for practice."}
        </p>
      </article>
    );
  };

  if (exam.stage === "intro") {
    return (
      <main className="a1-goethe-mock-shell a1-final-mock-shell">
        <div className="a1-goethe-mock-topbar">
          <AppBackButton label={isAdditionalMock ? "Back to Mock Exams" : "Back to Course Book"} fallbackPath={isAdditionalMock ? "/exams/mocks" : "/campus/course"} />
          <span className="a1-goethe-mock-preview-badge">{isAdditionalMock ? `${title} · repeatable practice` : "A1 Final Mock Exam · All 4 Skills"}</span>
        </div>
        <article className="a1-final-mock-intro">
          <p className="a1-goethe-mock-kicker">{isAdditionalMock ? "Exams Room · A1" : "Day 23 · A1"}</p>
          <h1>{title}</h1>
          {!isAdditionalMock ? <p><strong>Required for A1 certificate.</strong> Your first verified full mock must score at least 60/100, and you must also pass the 18 required assignments. Retakes are for practice.</p> : null}
          <p>{isKombiThree ? "Complete Lesen, Schreiben and Sprechen. Hören is not included in this historic attempt." : "Complete all four sections in order. Answers and AI feedback are revealed only after the full mock is finished."}</p>

          {showFullMockGuide ? <FullMockGuide level="A1" stage="intro" /> : null}
          <div className="a1-final-mock-overview">
            <div><strong>Lesen</strong><span>25 min · 25 points</span></div>
            {hasHoren ? <div><strong>Hören</strong><span>max. 20 min · 25 points</span></div> : null}
            <div><strong>Schreiben</strong><span>{isKombiThree ? 15 : 20} min · 25 points</span></div>
            <div><strong>Sprechen</strong><span>15 min · 25 points</span></div>
          </div>

          <div className="a1-final-mock-rules">
            <strong>{isKombiThree ? "Pass mark: 60% · three modules /75" : "Pass mark: 60/100"}</strong>
            <p>{isAdditionalMock ? "Your first completed attempt is kept as your readiness score. Later attempts are saved as practice attempts." : "Falowen saves your result here. There’s nothing to send or submit separately."}</p>
            <p>Your progress is saved automatically. Completed sections are locked. <strong>Leaving does not pause the section timer.</strong> Return to this page to resume the unfinished attempt; it is not a failed mock.</p>
          </div>

          {error ? <p className="a1-final-mock-error">{error}</p> : null}
          <button type="button" className="a1-final-mock-start" onClick={() => startExam()} disabled={busy === "start"}>
            {busy === "start" ? "Preparing mock …" : isKombiThree ? "Start or resume 3 modules" : "Start or resume all 4 modules"}
          </button>
        </article>
      </main>
    );
  }

  return (
    <main className="a1-goethe-mock-shell a1-final-mock-shell" data-a1-final-mock>
      <div className="a1-goethe-mock-topbar">
        <AppBackButton label={isAdditionalMock ? "Back to Mock Exams" : "Back to Course Book"} fallbackPath={isAdditionalMock ? "/exams/mocks" : "/campus/course"} />
        <span className="a1-goethe-mock-preview-badge">
          {exam.completed ? "Mock complete" : title}
        </span>
      </div>

      {exam.stage !== "result" && showFullMockGuide ? <FullMockGuide level="A1" stage={exam.stage} completedSkills={completedSkillKeys} detail={!isAdditionalMock && exam.stage === "sprechen" ? "You’re in Sprechen, the fourth skill of your full mock. Teil 1, 2 and 3 are speaking tasks within this skill, not separate assignments. Your completed skills stay saved." : ""} /> : null}

      {exam.stage === "lesen" ? renderLesen() : null}
      {exam.stage === "hoeren" ? renderHoeren() : null}
      {exam.stage === "schreiben" ? renderSchreiben() : null}
      {exam.stage === "sprechen" ? (
        <>
          <SectionHeader label="Sprechen · 15 min" secondsLeft={secondsLeft} attemptInfo={exam.attemptInfo} />
          <A1GoetheSpeakingMockPreview
            mockId={mockId}
            config={isKombi ? kombiSet.speaking : isMock3 ? A1_MOCK_3_SPEAKING : isMock2 ? A1_MOCK_2_SPEAKING : undefined}
            embedded
            autoStart
            externalSecondsLeft={secondsLeft}
            initialAttempts={exam.speakingProgress?.attempts || {}}
            initialResult={exam.speakingResult}
            attemptId={exam.attemptInfo?.attemptId || ""}
            onProgress={speakingProgressHandler}
            onComplete={finishExamWithSpeaking}
          />
        </>
      ) : null}
      {exam.stage === "result" && exam.verificationPending && !exam.writingPending ? <article className="a1-final-mock-intro" role="status"><h2>Verifying your final result</h2><p>Falowen is checking all required modules on the server. Your verified score will appear after confirmation.</p>{error ? <p role="alert">{error}</p> : null}</article> : null}
      {exam.stage === "result" && exam.writingPending ? (
        <article className="a1-final-mock-intro">
          <h2>{isKombiThree ? "Three modules submitted" : "All four modules submitted"} · Schreiben feedback pending</h2>
          <p>Your writing has been submitted, but AI marking is unavailable. You do not need to repeat the exam. The overall score will be shown only after grading succeeds.</p>
          {error ? <p role="alert">{error}</p> : null}
          <button type="button" disabled={busy==="schreiben"} onClick={retryPendingWriting}>
            {busy==="schreiben" ? "Marking…" : "Retry Schreiben marking"}
          </button>
        </article>
      ) : null}
      {exam.stage === "result" && !exam.writingPending && !exam.verificationPending && canReviewFullMock(exam) ? renderResult() : null}
    </main>
  );
}

function A1PracticePaper({mockId}) {
  const isMock2=mockId===A1_MOCK_2_ID,isMock3=mockId===A1_MOCK_3_ID,isKombi=/^a1-mock-0[4-8]$/.test(mockId);
  const kombiNumber=Number(mockId.slice(-2));
  const listening=isKombi?({4:A1_MOCK_4_LISTENING,5:A1_MOCK_5_LISTENING,6:A1_MOCK_6_LISTENING,7:A1_MOCK_7_LISTENING,8:A1_MOCK_8_LISTENING})[kombiNumber]:isMock3?A1_MOCK_3_LISTENING:isMock2?A1_MOCK_2_LISTENING:A1_GOETHE_LISTENING_MOCK;
  const writing=isKombi?A1_KOMBI_TASK_SETS[kombiNumber].writing:isMock3?A1_MOCK_3_WRITING:isMock2?A1_MOCK_2_WRITING:A1_GOETHE_WRITING_MOCK;
  const speaking=isKombi?A1_KOMBI_TASK_SETS[kombiNumber].speaking:isMock3?A1_MOCK_3_SPEAKING:isMock2?A1_MOCK_2_SPEAKING:A1_GOETHE_SPEAKING_MOCK;
  return <MockPracticeWorkspace mockId={mockId} title={`A1 Mock ${kombiNumber}`} displayAnswer={(section,row,value)=>{
    if(section==="hoeren"&&isMock2){const part=[listening.teil1,listening.teil2,listening.teil3][row.part-1];const q=part?.questions.find(q=>q.number===row.number);if(q?.options?.some(o=>o.picture))return mockDisplayAnswer(q.options,value,`a1-picture-t${row.part}-${row.number}`)}
    return String(value||"").toUpperCase();
  }} reading={({answers,onChange:setLesenAnswer})=>{
    const exam={lesenAnswers:answers};return <article className="a1-goethe-mock-exam">        {isKombi ? <A1KombiReadingSection mockNumber={kombiNumber} answers={exam.lesenAnswers} onChange={setLesenAnswer} /> : isMock3 ? <A1Mock3ReadingSection answers={exam.lesenAnswers} onChange={setLesenAnswer} /> : isMock2 ? <A1Mock2Reading answers={exam.lesenAnswers} onChange={setLesenAnswer} /> : <>
        <section className="a1-final-mock-part">
          <h2>Teil 1</h2>
          <p>Lesen Sie die beiden Texte. Kreuzen Sie an: Richtig oder Falsch.</p>

          <section className="a1-goethe-mock-question a1-goethe-mock-question-example">
            <h3>Beispiel 0</h3>
            <p className="a1-goethe-mock-statement">{A1_GOETHE_READING_MOCK_TEIL1.example.statement}</p>
            <ReadingPaper title={A1_GOETHE_READING_MOCK_TEIL1.text1.title} lines={A1_GOETHE_READING_MOCK_TEIL1.text1.body} />
            <BinaryChoices name="lesen-example-1" value={A1_GOETHE_READING_MOCK_TEIL1.example.answer} onChange={() => {}} disabled />
          </section>

          {A1_GOETHE_READING_MOCK_TEIL1.questions.map((question, index) => (
            <section className="a1-goethe-mock-question" key={question.number}>
              <h3>Aufgabe {question.number}</h3>
              <p className="a1-goethe-mock-statement">{question.statement}</p>
              {index === 2 ? (
                <ReadingPaper title={A1_GOETHE_READING_MOCK_TEIL1.text2.title} lines={A1_GOETHE_READING_MOCK_TEIL1.text2.body} />
              ) : null}
              <BinaryChoices
                name={`lesen-t1-${question.number}`}
                value={exam.lesenAnswers[`t1-${question.number}`] || ""}
                onChange={(value) => setLesenAnswer(`t1-${question.number}`, value)}
              />
            </section>
          ))}
        </section>

        <section className="a1-final-mock-part">
          <h2>Teil 2</h2>
          <p>Welche Anzeige passt? Kreuzen Sie an: a oder b.</p>
          {A1_GOETHE_READING_MOCK_TEIL2.questions.map((question) => (
            <section className="a1-goethe-mock-question" key={question.number}>
              <h3>Aufgabe {question.number}</h3>
              <p className="a1-goethe-mock-statement">{question.statement}</p>
              {question.timetable ? (
                <div className="a1-goethe-mock-timetable-stack">
                  {question.options.map((option) => <Timetable key={option.id} option={option} />)}
                </div>
              ) : (
                <div className="a1-goethe-mock-website-grid">
                  {question.options.map((option) => <BrowserPanel key={option.id} option={option} />)}
                </div>
              )}
              <LetterChoices
                name={`lesen-t2-${question.number}`}
                options={question.options}
                value={exam.lesenAnswers[`t2-${question.number}`] || ""}
                onChange={(value) => setLesenAnswer(`t2-${question.number}`, value)}
              />
            </section>
          ))}
        </section>

        <section className="a1-final-mock-part">
          <h2>Teil 3</h2>
          <p>Lesen Sie die Hinweise. Kreuzen Sie an: Richtig oder Falsch.</p>
          {A1_GOETHE_READING_MOCK_TEIL3.questions.map((question) => (
            <section className="a1-goethe-mock-question a1-goethe-mock-teil3-question" key={question.number}>
              <h3>Aufgabe {question.number}</h3>
              <p className="a1-goethe-mock-location">{question.location}</p>
              <NoticeCard notice={question.notice} />
              <p className="a1-goethe-mock-teil3-statement">{question.statement}</p>
              <BinaryChoices
                name={`lesen-t3-${question.number}`}
                value={exam.lesenAnswers[`t3-${question.number}`] || ""}
                onChange={(value) => setLesenAnswer(`t3-${question.number}`, value)}
              />
            </section>
          ))}
        </section>

        </>}
</article>;
  }} listening={({answers,onChange,idToken})=><>{[listening.teil1,listening.teil2,listening.teil3].map((part,i)=><section className="mock-practice-paper" key={i}><h2>{part.title}</h2><p>{part.instruction}</p><p>{part.responseInstruction}</p><PracticeAudio load={()=>(listening.sampleId?fetchA1ExamHorenAudioPlaybackUrl:fetchA1MockAudioPlaybackUrl)({sampleId:listening.sampleId,mockId:isKombi?mockId.slice(3):"mock-01",part:`teil-${i+1}`,key:part.audioObjectKey,idToken})}/>
    {part.questions.map(q=>{const key=`t${i+1}-${q.number}`;return isMock2&&q.options?.some(o=>o.picture)?<section key={key}><h3>{q.number}. {q.question||q.statement}</h3><A1PictureOptions name={key} options={q.options} value={answers[key]||""} onChange={v=>onChange(key,v)}/></section>:<PracticeQuestions key={key} questions={[q]} answers={answers} onChange={onChange} keyFor={()=>key} optionsFor={()=>q.options||[["richtig","Richtig"],["falsch","Falsch"]]}/>})}</section>)}</>} writing={props=><PracticeWriting {...props} tasks={[writing.teil1,writing.teil2]}/>} speaking={props=><PracticeSpeaking {...props} tasks={speaking.tasks}/>}/>;
}
export default function A1FinalMockExamPage({mockId=A1_FINAL_MOCK_ID}) {
  const {user}=useAuth();
  // Course Day 23 remains the existing assessed route, not a practice selector.
  if(mockId===A1_FINAL_MOCK_ID)return <A1TimedMockExamPage key={user?.uid||"guest"} mockId={mockId}/>;
  return <MockModeGate key={`${user?.uid}:${mockId}`} mockId={mockId} title={`A1 Mock ${Number(mockId.slice(-2))}`} timed={<A1TimedMockExamPage mockId={mockId}/>} practice={<A1PracticePaper mockId={mockId}/>}/>;
}
