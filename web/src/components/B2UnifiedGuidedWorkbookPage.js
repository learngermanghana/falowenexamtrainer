import SpeakingLesson from "./SpeakingLesson";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AppBackButton from "./navigation/AppBackButton";
import StudyPartner from "./A1StudyPartner";
import { getB2ChapterOnePractice, getB2ChapterOneReadingEvidence } from "../data/b2ChapterOnePractice";
import { getB2ChapterTwoPractice, getB2ChapterTwoReadingEvidence } from "../data/b2ChapterTwoPractice";
import { getB2ChapterThreePractice, getB2ChapterThreeReadingEvidence } from "../data/b2ChapterThreePractice";
import { getB2ChapterFourPractice, getB2ChapterFourReadingEvidence } from "../data/b2ChapterFourPractice";
import { getB2ChapterFivePractice, getB2ChapterFiveReadingEvidence } from "../data/b2ChapterFivePractice";
import B2TopicIntroduction, { B2_TOPIC_FOUNDATIONS } from "./B2TopicIntroduction";
import { getB2ReviewKeyPoints } from "../data/b2ReviewKeyPoints";
import B2SpeakingSupportGuide from "./B2SpeakingSupportGuide";
import LiveSpeakInlinePractice from "./LiveSpeakInlinePractice";
import { EmbeddedSpeechPracticePanel } from "./selfLearning/EmbeddedPracticePanels";
import GuidedWritingWorkspace from "./GuidedWritingWorkspace";
import WritingCheatSheetTabs from "./WritingCheatSheetTabs";
import WritingTaskPrompt from "./WritingTaskPrompt";
import WorkbookReferenceAnswers from "./WorkbookReferenceAnswers";
import { AdvancedSelfLearningTabNav } from "./StandardWorkbookComponents";
import { getB2LessonContentAlignment } from "../data/b2LessonContentAlignment";
import { applyB2WritingTaskToLesson, getB2WritingTask } from "../data/b2WritingTasks";
import { getB2GrammarLesson } from "../data/b2GrammarLessons";
import { getB2CoreTeaching } from "../data/b2CoreTeaching";
import { getB2CoreNavigation, getB2CourseBookSection } from "../data/b2CoreCurriculum";
import { getB2ListeningPractice, hasB2ListeningSource } from "../data/b2ListeningPractice";
import { getB2ReadingPractice } from "../data/b2ReadingPractice";
import InlineReadingTranslations from "./InlineReadingTranslations";
import { getAdditionalLessonVideoResources } from "../data/additionalLessonVideoResources";
import { lessonView } from "../data/advancedLessonTabs";
import { normalizeAdvancedSectionView } from "../utils/lessonSectionDeepLinks";
import { getTopicGame } from "../data/topicGames";
import { getB2DayTabs, getB2SkillFocus, getB2SkillLabel } from "../data/b2SkillCycle";
import {
  getStandardLessonStorageKey,
  getStandardWritingCloudField,
  getStandardWritingConfig,
} from "../data/standardLessonJourney";
import { styles } from "../styles";
import ReadingExamFrame, { ReadingExamDocument, ReadingQuestionGrid } from "./ReadingExamLayout";
import { useAuth } from "../context/AuthContext";
import fetchB2AudioPlaybackUrl from "../services/b2AudioService";
import { useB2CloudDraftField } from "../utils/b2CloudDraftSync";

const card = { ...styles.card, display: "grid", gap: 14, border: "1px solid #e2e8f0", borderRadius: 18, boxShadow: "0 10px 26px rgba(15,23,42,.06)" };
const sub = { border: "1px solid #e2e8f0", borderRadius: 14, padding: 14, background: "#fff", display: "grid", gap: 8 };
const Section = ({ title, children }) => <section className="advanced-workbook-section"><h2 style={{ margin: 0, fontSize: "1.2rem" }}>{title}</h2>{children}</section>;

const toYoutubeEmbedUrl = (url = "") => {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    const videoId = host === "youtu.be"
      ? parsed.pathname.replace(/^\//, "")
      : parsed.searchParams.get("v") || parsed.pathname.split("/").filter(Boolean).pop();
    return videoId ? `https://www.youtube-nocookie.com/embed/${videoId}` : "";
  } catch {
    return "";
  }
};

const CoreTeaching = ({ day, review = false }) => {
  const profile = getB2CoreTeaching(day);
  if (!profile) return null;
  if (review) return <Section title="Kapitel-Fazit"><p>{profile.summary}</p><p>Wiederhole: {profile.vocabulary.join(" · ")}</p></Section>;
  return <Section title={`Kapitel ${profile.number} · ${profile.topic}`}>
    <div data-b2-core-teaching={profile.number} style={sub}>
      <strong>{day === profile.coreDay ? "Kernkapitel" : "Vertiefung zum Kernkapitel"} · Grammatik im Kontext</strong>
      <strong>{profile.grammar}</strong><p>{profile.explanation}</p><p><strong>Beispiel:</strong> {profile.example}</p>
      <p><strong>Satztraining:</strong> {profile.exercise}</p>
      <details><summary>Musterlösung</summary><p>{profile.solution}</p></details>
      <strong>Wortschatz und Kollokationen</strong><ul>{profile.vocabulary.map(term => <li key={term}>{term}</li>)}</ul>
      <strong>Sprechen · zusätzliche Übung</strong><p>{profile.question}</p>
      <ul>{profile.ideas.map(idea => <li key={idea}>{idea}</li>)}</ul>
      <strong>Schreiben · zusätzliche Übung</strong><p>{profile.writing}</p>
      <p>{profile.summary}</p>
    </div>
  </Section>;
};

const GrammarLessonContent = ({ day }) => {
  const grammar = getB2GrammarLesson(day);
  if (!grammar) return null;

  return <div data-b2-grammar-content={day} style={{ display: "grid", gap: 14 }}>
    <div style={{ ...sub, background: "#eff6ff", borderColor: "#bfdbfe" }}>
      <h3 className="workbook-rule-heading" style={{ margin: 0 }}>{grammar.title}</h3>
      <span><strong>Heute im Kontext:</strong> {grammar.context}</span>
      <span><strong>Lernziel:</strong> {grammar.goal}</span>
      <span data-b2-grammar-relevance="true"><strong>Warum diese Grammatik?</strong> {grammar.whyThisGrammar}</span>
    </div>

    <div style={{ display: "grid", gap: 12 }}>
      {grammar.focuses.map((item) => <article key={item.title} style={sub}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "baseline" }}>
          <h4 style={{ margin: 0, fontSize: "1.03rem" }}>{item.title}</h4>
          <span style={{ color: "#64748b", fontSize: 13 }}>{item.english}</span>
        </div>
        <p style={{ margin: 0, lineHeight: 1.7 }}><InlineReadingTranslations text={item.explanation} level="B2" day={day} grammar /></p>
        <div style={{ borderRadius: 10, padding: 10, background: "#f8fafc", fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", lineHeight: 1.6 }}>
          {item.pattern}
        </div>
        <div>
          <strong>Regeln</strong>
          <ul style={{ margin: "8px 0 0", paddingLeft: 22, lineHeight: 1.65 }}>
            {item.rules.map((rule) => <li key={rule}><InlineReadingTranslations text={rule} level="B2" day={day} grammar /></li>)}
          </ul>
        </div>
        <div>
          <strong>Beispiele</strong>
          <ul style={{ margin: "8px 0 0", paddingLeft: 22, lineHeight: 1.65 }}>
            {item.examples.map((example) => <li key={example}><InlineReadingTranslations text={example} level="B2" day={day} grammar /></li>)}
          </ul>
        </div>
      </article>)}
    </div>

    <div style={{ ...sub, background: "#f0fdf4", borderColor: "#bbf7d0" }}>
      <strong>Modellsatz für heute</strong>
      <span><InlineReadingTranslations text={grammar.modelSentence} level="B2" day={day} grammar /></span>
    </div>
    <div style={{ ...sub, background: "#fff7ed", borderColor: "#fed7aa" }}>
      <strong>Mini-Übung</strong>
      <span>{grammar.miniExercise}</span>
    </div>
  </div>;
};


function ChapterVocabulary({ day }) {
  const practice = getB2ChapterOnePractice(day) || getB2ChapterTwoPractice(day) || getB2ChapterThreePractice(day) || getB2ChapterFourPractice(day) || getB2ChapterFivePractice(day);
  if (!practice) return null;
  return <Section title="Wortschatz · Redemittel">
    <p style={{ margin: 0 }}>Lerne diese Ausdrücke als feste Wortverbindungen, nicht als einzelne Wörter.</p>
    <dl style={{ ...sub, margin: 0 }}>
      {practice.vocabulary.map(([de, en]) => <div key={de} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(145px,1fr))", gap: 6 }}><dt style={{ fontWeight: 700 }}>{de}</dt><dd style={{ margin: 0 }}>{en}</dd></div>)}
    </dl>
  </Section>;
}

function ChapterTransformations({ day }) {
  const practice = getB2ChapterOnePractice(day) || getB2ChapterTwoPractice(day) || getB2ChapterThreePractice(day) || getB2ChapterFourPractice(day) || getB2ChapterFivePractice(day);
  if (!practice) return null;
  return <div data-b2-chapter-one-practice={day <= 5 ? day : undefined} data-b2-chapter-two-practice={day >= 6 && day <= 10 ? day : undefined} data-b2-chapter-three-practice={day >= 11 && day <= 15 ? day : undefined} data-b2-chapter-four-practice={day >= 16 && day <= 20 ? day : undefined} data-b2-chapter-five-practice={day >= 21 && day <= 25 ? day : undefined} style={sub}>
    <strong>Satztraining · Vom B1- zum B2-Satz</strong>
    <p style={{ margin: 0 }}>Formuliere zuerst selbst einen Satz. Vergleiche danach deine Lösung mit dem Modell. Andere grammatisch korrekte Lösungen sind möglich.</p>
    {practice.transformations.map(([question, answer, explanation], index) => <article key={question} style={sub}>
      <strong>{index + 1}. {question}</strong>
      <details><summary style={{ cursor: "pointer", fontWeight: 700 }}>Musterlösung anzeigen</summary><p>{answer}</p><p style={{ marginBottom: 0 }}>{explanation}</p></details>
    </article>)}
  </div>;
}

const normalizeVocab = (lesson = {}) => {
  const raw = Array.isArray(lesson.vocabulary) ? lesson.vocabulary : Array.isArray(lesson.keywords) ? lesson.keywords : [];
  return raw
    .map((item) => typeof item === "string" ? item : item?.word || item?.term || item?.de || "")
    .filter(Boolean)
    .slice(0, 6);
};

function ReadingPractice({ day, progress, setProgress }) {
  const practice = getB2ReadingPractice(day);
  const questions = Array.isArray(practice?.questions) ? practice.questions : [];
  const answers = progress.readingAnswers || {};
  const firstAttempts = progress.readingFirstAttempts || {};
  const answered = questions.filter((_, index) => Number.isInteger(answers[index])).length;
  const firstCorrect = questions.filter((item, index) => firstAttempts[index] === item.answerIndex).length;

  useEffect(() => {
    if (questions.length && answered === questions.length && !progress.lesenDone) {
      setProgress((old) => ({ ...old, lesenDone: true }));
    }
  }, [answered, progress.lesenDone, questions.length, setProgress]);

  if (!practice) return null;

  const choose = (index, optionIndex) => {
    setProgress((old) => ({
      ...old,
      readingAnswers: { ...(old.readingAnswers || {}), [index]: optionIndex },
      readingFirstAttempts: Number.isInteger(old.readingFirstAttempts?.[index])
        ? old.readingFirstAttempts
        : { ...(old.readingFirstAttempts || {}), [index]: optionIndex },
    }));
  };

  return <Section title={`Lesen · ${practice.title}`}>
    <ReadingExamFrame level="B2" title={practice.title} format="Lesetext" variant="document">
      <ReadingExamDocument title={practice.title}>
        <div data-b2-reading-text="true" style={{ display: "grid", gap: 12 }}>
          {practice.paragraphs.map((paragraph, index) => <p key={index} style={{ margin: 0 }}><InlineReadingTranslations text={paragraph} level="B2" day={day} /></p>)}
        </div>
      </ReadingExamDocument>
    </ReadingExamFrame>
    <div style={{ ...sub, background: "#eff6ff" }}>
      <strong>Textverständnis</strong>
      <span>Lesen Sie den vollständigen Text und beantworten Sie alle fünf Fragen. Sie erhalten sofort Rückmeldung; der erste Versuch dient nur als Lernstand.</span>
    </div>
    <ReadingQuestionGrid>
      {questions.map((item, index) => {
        const selected = answers[index];
        const hasAnswer = Number.isInteger(selected);
        const correct = selected === item.answerIndex;
        const evidence = getB2ChapterOneReadingEvidence(day, index) ?? getB2ChapterTwoReadingEvidence(day, index) ?? getB2ChapterThreeReadingEvidence(day, index) ?? getB2ChapterFourReadingEvidence(day, index) ?? getB2ChapterFiveReadingEvidence(day, index);
        return <article key={item.question} style={sub}>
          <strong>{index + 1}. {item.question}</strong>
          <div style={{ display: "grid", gap: 8 }}>
            {item.options.map((option, optionIndex) => {
              const isCorrectOption = hasAnswer && optionIndex === item.answerIndex;
              const isSelected = selected === optionIndex;
              return <button
                key={option}
                type="button"
                onClick={() => choose(index, optionIndex)}
                style={{
                  ...styles.secondaryButton,
                  textAlign: "left",
                  justifyContent: "flex-start",
                  background: isCorrectOption ? "#f0fdf4" : isSelected ? "#fff7ed" : "#fff",
                  border: isCorrectOption ? "2px solid #86efac" : isSelected ? "2px solid #fdba74" : "1px solid #cbd5e1",
                  color: "#0f172a",
                }}
              >
                {String.fromCharCode(65 + optionIndex)}. {option}
              </button>;
            })}
          </div>
          {hasAnswer ? <div style={{ borderRadius: 12, padding: 10, background: correct ? "#f0fdf4" : "#fff7f7", lineHeight: 1.6 }}><strong>{correct ? "Richtig." : "Noch nicht richtig."}</strong> {!correct ? <>Richtige Antwort: <strong>{String.fromCharCode(65 + item.answerIndex)}. {item.options[item.answerIndex]}</strong>. </> : null}{item.explanation}{evidence !== null && practice.paragraphs[evidence] ? <details style={{ marginTop: 8 }}><summary>Textbeleg · Absatz {evidence + 1}</summary><p>{practice.paragraphs[evidence]}</p></details> : null}</div> : null}
        </article>;
      })}
    </ReadingQuestionGrid>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 10 }}>
      <div style={{ ...sub, background: answered === questions.length ? "#f0fdf4" : "#f8fafc" }}><strong>{answered}/{questions.length} beantwortet</strong><span>{answered === questions.length ? "Lesen ist für heute abgeschlossen." : "Beantworten Sie alle Fragen."}</span></div>
      <div style={{ ...sub, background: "#f8fafc" }}><strong>Erster Versuch: {firstCorrect}/{questions.length}</strong><span>Nur Lernstand — kein Blockieren des Kursabschlusses.</span></div>
    </div>
  </Section>;
}

function ListeningPractice({ day, progress, setProgress }) {
  const { idToken } = useAuth();
  const practice = getB2ListeningPractice(day);
  const audioKey = String(practice?.audioKey || "").trim();
  const hasSource = hasB2ListeningSource(practice);
  const transcriptParagraphs = Array.isArray(practice?.transcript)
    ? practice.transcript.filter(Boolean)
    : String(practice?.transcript || "").split(/\n\s*\n/).map((value) => value.trim()).filter(Boolean);
  const questions = Array.isArray(practice?.questions) ? practice.questions : [];
  // New recordings use a separate answer slot so old choices are never scored against a new key.
  const answerField = practice?.answerVersion ? `listeningAnswers_${practice.answerVersion}` : "listeningAnswers";
  const firstAttemptField = practice?.answerVersion ? `listeningFirstAttempts_${practice.answerVersion}` : "listeningFirstAttempts";
  const answers = progress[answerField] || {};
  const firstAttempts = progress[firstAttemptField] || {};
  const [showTranscript, setShowTranscript] = useState(false);
  const [signedAudioUrl, setSignedAudioUrl] = useState("");
  const [audioState, setAudioState] = useState(audioKey ? "loading" : "idle");
  const [audioError, setAudioError] = useState("");
  const [refreshNonce, setRefreshNonce] = useState(0);
  const retryRef = useRef(0);

  const answered = questions.filter((_, index) => Number.isInteger(answers[index])).length;
  const firstCorrect = questions.filter((item, index) => firstAttempts[index] === item.answerIndex).length;

  useEffect(() => {
    if (questions.length && answered === questions.length && !progress.hoerenDone) {
      setProgress((old) => ({ ...old, hoerenDone: true }));
    }
  }, [answered, progress.hoerenDone, questions.length, setProgress]);

  useEffect(() => {
    let cancelled = false;
    if (!audioKey) {
      setSignedAudioUrl("");
      setAudioState("idle");
      setAudioError("");
      return () => { cancelled = true; };
    }
    if (!idToken) {
      setSignedAudioUrl("");
      setAudioState("error");
      setAudioError("Bitte melden Sie sich erneut an, um das Audio abzuspielen.");
      return () => { cancelled = true; };
    }

    setAudioState("loading");
    setAudioError("");
    fetchB2AudioPlaybackUrl({ day, key: audioKey, idToken })
      .then(({ url }) => {
        if (cancelled) return;
        setSignedAudioUrl(url);
        setAudioState("ready");
      })
      .catch((error) => {
        if (cancelled) return;
        setSignedAudioUrl("");
        setAudioState("error");
        setAudioError(error?.response?.data?.error || error?.message || "Das Audio konnte nicht geladen werden.");
      });
    return () => { cancelled = true; };
  }, [audioKey, day, idToken, refreshNonce]);

  const choose = (index, optionIndex) => {
    setProgress((old) => ({
      ...old,
      [answerField]: { ...(old[answerField] || {}), [index]: optionIndex },
      [firstAttemptField]: Number.isInteger(old[firstAttemptField]?.[index])
        ? old[firstAttemptField]
        : { ...(old[firstAttemptField] || {}), [index]: optionIndex },
    }));
  };

  const handleAudioError = () => {
    if (!audioKey) return;
    if (retryRef.current < 1) {
      retryRef.current += 1;
      setRefreshNonce((value) => value + 1);
      return;
    }
    setAudioState("error");
    setAudioError("Das Audio konnte nicht abgespielt werden. Bitte laden Sie es erneut.");
  };

  if (!practice) return null;

  return <Section title={`Hören · ${practice.title}`}>
    {Array.isArray(practice.vocabulary) && practice.vocabulary.length ? <div data-b2-listening-vocabulary="true" style={{ ...sub, background: "#f8fafc", borderColor: "#cbd5e1" }}>
      <strong>Vor dem Hören · wichtige Wörter</strong>
      <span style={{ color: "#64748b", fontSize: 13 }}>Diese Hilfe erklärt nur die schwierigsten Begriffe. Versuchen Sie trotzdem, den Hörtext zuerst als Ganzes zu verstehen.</span>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 8 }}>
        {practice.vocabulary.map((item) => <div key={item.de} style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 10, background: "#fff" }}><strong>{item.de}</strong><div style={{ color: "#475569", marginTop: 3 }}>{item.en}</div></div>)}
      </div>
    </div> : null}
    {!hasSource ? <div style={{ ...sub, background: "#fffbeb", borderColor: "#fde68a" }} data-b2-listening-awaiting-source="true">
      <strong>Hörquelle wird ergänzt</strong>
      <span>Für diesen neuen B2-Hörtag ist noch keine endgültige Aufnahme eingetragen. Es werden keine alten Falowen-Radio- oder AI-Video-Inhalte wiederverwendet.</span>
    </div> : <>
      {audioState === "loading" ? <div style={{ ...sub, background: "#eff6ff" }}><strong>Audio wird geladen …</strong><span>Falowen bereitet die geschützte Aufnahme vor.</span></div> : null}
      {signedAudioUrl ? <div style={sub}><strong>Hörtext</strong><audio data-b2-r2-audio="true" controls preload="metadata" src={signedAudioUrl} onError={handleAudioError} onCanPlay={() => { retryRef.current = 0; setAudioState("ready"); setAudioError(""); }} style={{ width: "100%" }}>Ihr Browser unterstützt die Audiowiedergabe nicht.</audio><span style={{ color: "#64748b", fontSize: 13 }}>Die Aufnahme wird direkt hier in Falowen abgespielt.</span></div> : null}
      {audioState === "error" ? <div style={{ ...sub, background: "#fff7f7", borderColor: "#fecaca" }}><strong>Audio momentan nicht verfügbar</strong><span>{audioError}</span><div><button type="button" onClick={() => { retryRef.current = 0; setRefreshNonce((value) => value + 1); }} style={styles.secondaryButton}>Audio erneut laden</button></div></div> : null}

      {transcriptParagraphs.length ? <div style={{ ...sub, background: "#f8fafc" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <div><strong>Transkript</strong><div style={{ color: "#64748b", fontSize: 13, marginTop: 3 }}>Versuchen Sie den ersten Durchgang ohne Transkript. Danach können Sie es zum Mitlesen oder Überprüfen einblenden.</div></div>
          <button type="button" onClick={() => setShowTranscript((value) => !value)} aria-expanded={showTranscript} style={styles.secondaryButton}>{showTranscript ? "Transkript ausblenden" : "Transkript anzeigen"}</button>
        </div>
        {showTranscript ? <article data-b2-listening-transcript="true" style={{ display: "grid", gap: 12, lineHeight: 1.8 }}>{transcriptParagraphs.map((paragraph, index) => <p key={index} style={{ margin: 0 }}>{paragraph}</p>)}</article> : null}
      </div> : null}

      {questions.length ? <div style={{ display: "grid", gap: 14 }}>
        {questions.map((item, index) => {
          const selected = answers[index];
          const hasAnswer = Number.isInteger(selected);
          const correct = selected === item.answerIndex;
          return <article key={item.question} style={sub}>
            <strong>{index + 1}. {item.question}</strong>
            <div style={{ display: "grid", gap: 8 }}>{item.options.map((option, optionIndex) => {
              const isCorrectOption = hasAnswer && optionIndex === item.answerIndex;
              const isSelected = selected === optionIndex;
              return <button key={option} type="button" onClick={() => choose(index, optionIndex)} style={{ ...styles.secondaryButton, textAlign: "left", justifyContent: "flex-start", background: isCorrectOption ? "#f0fdf4" : isSelected ? "#fff7ed" : "#fff", border: isCorrectOption ? "2px solid #86efac" : isSelected ? "2px solid #fdba74" : "1px solid #cbd5e1", color: "#0f172a" }}>{String.fromCharCode(65 + optionIndex)}. {option}</button>;
            })}</div>
            {hasAnswer ? <div style={{ borderRadius: 12, padding: 10, background: correct ? "#f0fdf4" : "#fff7f7", lineHeight: 1.6 }}><strong>{correct ? "Richtig." : "Noch nicht richtig."}</strong> {!correct ? <>Richtige Antwort: <strong>{String.fromCharCode(65 + item.answerIndex)}. {item.options[item.answerIndex]}</strong>. </> : null}{item.explanation}</div> : null}
          </article>;
        })}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 10 }}>
          <div style={{ ...sub, background: answered === questions.length ? "#f0fdf4" : "#f8fafc" }}><strong>{answered}/{questions.length} beantwortet</strong><span>{answered === questions.length ? "Hören ist für heute abgeschlossen." : "Beantworten Sie alle Fragen."}</span></div>
          <div style={{ ...sub, background: "#f8fafc" }}><strong>Erster Versuch: {firstCorrect}/{questions.length}</strong><span>Nur Lernstand — kein Blockieren des Kursabschlusses.</span></div>
        </div>
      </div> : <div style={{ ...sub, background: "#eff6ff" }}><strong>Fragen folgen mit dem endgültigen Transkript</strong><span>Die Fragen werden erst aus der tatsächlichen Aufnahme erstellt, damit sie exakt zum Hörtext passen.</span></div>}
    </>}
  </Section>;
}

function Review({ day, alignment, lesson, skillLabel, ready, progress }) {
  const foundation = B2_TOPIC_FOUNDATIONS[day];
  const vocab = normalizeVocab(lesson);
  const { nextDay } = getB2CoreNavigation(day);
  const nextAlignment = nextDay ? getB2LessonContentAlignment(nextDay) : null;
  const nextSkill = nextDay ? getB2SkillLabel(nextDay)?.label : null;
  const reviewKeyPoints = getB2ReviewKeyPoints(day);
  return <Section title={`Key points · B2 Day ${day}`}>
    <div style={{ ...sub, background: ready ? "#f0fdf4" : "#fffbeb", borderColor: ready ? "#86efac" : "#fde68a" }}>
      <strong>{ready ? "Day complete ✓" : "Day not complete yet"}</strong>
      <span>{ready ? `Grammar/Learn and ${skillLabel?.label} are complete. No extra assignment.` : `Complete Grammar/Learn and today’s ${skillLabel?.label} task.`}</span>
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 12 }}>
      <div style={sub}><strong>Das Wichtigste heute</strong><span><strong>Kernfrage:</strong> {foundation?.question || alignment.goal}</span><span><strong>Konkretes Beispiel:</strong> {foundation?.example || alignment.lessonTopic}</span><span><strong>Abwägung:</strong> {foundation?.tension || alignment.goal}</span></div>
      <div style={sub}><strong>Grammatik merken</strong><span>{alignment.grammar_topic}</span></div>
    </div>
    {reviewKeyPoints.length ? <div data-b2-review-key-points="true" style={{ ...sub, background: "#f8fafc", borderColor: "#cbd5e1" }}><strong>Kernantwort · 3 Punkte</strong>{reviewKeyPoints.map((point, index) => <span key={point}>{index + 1}. {point}</span>)}</div> : null}
    {vocab.length ? <div style={sub}><strong>Wortschatz · wichtige Ausdrücke</strong><div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>{vocab.map((word) => <span key={word} style={{ ...styles.badge, background: "#eef2ff", color: "#3730a3" }}>{word}</span>)}</div></div> : null}
    <div style={{ ...sub, background: "#eff6ff", borderColor: "#bfdbfe" }}><strong>Next up</strong>{nextDay ? <span>Day {nextDay} · {nextSkill}: {nextAlignment?.title}</span> : <span>No more required chapters follow this lesson. Open the Course Book to check your progress or revisit optional practice.</span>}</div>
    {progress.completedAt ? <div style={{ ...sub, background: "#f0fdf4" }}><strong>Saved complete</strong><span>{progress.completedAt}</span></div> : null}
  </Section>;
}

export default function B2UnifiedGuidedWorkbookPage({ lesson, canonicalLesson = null }) {
  const location = useLocation();
  const navigate = useNavigate();
  const day = Number(lesson?.day || 0);
  const alignment = getB2LessonContentAlignment(day);
  const coreSection = getB2CourseBookSection({day});
  const {previousDay, nextDay} = getB2CoreNavigation(day);
  const writingTask = getB2WritingTask(day);
  const writingLesson = useMemo(() => applyB2WritingTaskToLesson(lesson), [lesson]);
  const writingConfig = useMemo(() => {
    const config = getStandardWritingConfig(writingLesson);
    if (!writingTask) return config;
    return {
      ...config,
      minimumWords: writingTask.minimumWords,
      targetWords: writingTask.minimumWords,
      starterTemplate: writingTask.starterTemplate,
      writingTaskType: writingTask.taskType,
      writingTopic: writingTask.lead,
      writingPromptBullets: [...writingTask.bullets],
      questions: [],
    };
  }, [writingLesson, writingTask]);
  const skillFocus = getB2SkillFocus(day);
  const skillLabel = getB2SkillLabel(day);
  const grammarVideo = getAdditionalLessonVideoResources("B2", day)[0] || null;
  const grammarVideoEmbed = toYoutubeEmbedUrl(grammarVideo?.url);
  const listeningAvailable = hasB2ListeningSource(getB2ListeningPractice(day));
  const allowedViews = useMemo(() => new Set([
    ...getB2DayTabs(day).map(tab => tab.key), "music", "references", skillFocus,
    ...(getTopicGame("B2", day) ? ["game"] : []),
  ]), [day, skillFocus]);
  const requestedView = useMemo(() => {
    const raw = new URLSearchParams(location.search || "").get("view") || "";
    const value = lessonView(normalizeAdvancedSectionView(raw) || raw, "B2");
    return allowedViews.has(value) ? value : "learn";
  }, [allowedViews, location.search]);
  const [active, setActive] = useState(requestedView);
  const storageKey = getStandardLessonStorageKey(lesson, "progress-v2");
  const [progress, setProgress] = useState(() => {
    try {
      return {
        learnDone: false,
        lesenDone: false,
        hoerenDone: false,
        speakDone: false,
        writeDone: false,
        readingAnswers: {},
        readingFirstAttempts: {},
        listeningAnswers: {},
        listeningFirstAttempts: {},
        ...JSON.parse(localStorage.getItem(storageKey) || "{}"),
      };
    } catch {
      return { learnDone: false, lesenDone: false, hoerenDone: false, speakDone: false, writeDone: false, readingAnswers: {}, readingFirstAttempts: {}, listeningAnswers: {}, listeningFirstAttempts: {} };
    }
  });

  useEffect(() => { try { localStorage.setItem(storageKey, JSON.stringify(progress)); } catch {} }, [progress, storageKey]);
  useB2CloudDraftField({ day, field: "progress", value: progress, setValue: setProgress, seedCloudWhenMissing: true, defaultValue: { learnDone: false, lesenDone: false, hoerenDone: false, speakDone: false, writeDone: false, readingAnswers: {}, readingFirstAttempts: {}, listeningAnswers: {}, listeningFirstAttempts: {} } });
  useEffect(() => setActive(requestedView), [requestedView]);

  const changeView = (next) => {
    if (!allowedViews.has(next)) return;
    setActive(next);
    const params = new URLSearchParams(location.search || "");
    if (next === "learn") params.delete("view"); else params.set("view", next);
    navigate({ pathname: location.pathname, search: params.toString() ? `?${params.toString()}` : "" }, { replace: true });
  };

  const skillDone = !skillFocus
    ? false
    : skillFocus === "lesen"
      ? Boolean(progress.lesenDone)
      : skillFocus === "hoeren"
        ? (listeningAvailable ? Boolean(progress.hoerenDone) : true)
        : skillFocus === "speak"
          ? Boolean(progress.speakDone)
          : Boolean(progress.writeDone);
  const ready = Boolean(progress.learnDone && skillDone);

  useEffect(() => {
    if (ready && !progress.completedAt) {
      setProgress((old) => ({ ...old, completedAt: new Date().toISOString() }));
    }
  }, [progress.completedAt, ready]);

  if (!day || !alignment || !skillFocus) return null;

  return <main className="advanced-workbook" style={{ ...styles.container, display: "grid", gap: 18 }} data-b2-unified-day={day} data-b2-skill-focus={skillFocus}>
    <AppBackButton label="Back to Course Book" fallbackPath="/campus/course" />
    <header style={{ ...card, padding: "clamp(20px,4vw,34px)", background: "linear-gradient(135deg,#0f172a,#1e3a8a 58%,#2563eb)", color: "#fff" }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <span style={{ ...styles.badge, background: "rgba(255,255,255,.14)", color: "#fff" }}>B2</span>
        <span style={{ ...styles.badge, background: "rgba(255,255,255,.14)", color: "#fff" }}>Day {day}</span>
        <span style={{ ...styles.badge, background: "rgba(37,99,235,.9)", color: "#fff" }}>{coreSection?.number ? `Core chapter ${coreSection.number}${coreSection.coreDay !== day ? " · Optional" : ""}` : "Optional exam practice"}</span>
        <span style={{ ...styles.badge, background: "rgba(250,204,21,.18)", color: "#fef3c7" }}>Main skill: {skillLabel?.label}</span>
      </div>
      <h1 style={{ margin: 0, fontSize: "clamp(2rem,5vw,3.1rem)" }}>{alignment.title}</h1>
      <p style={{ margin: 0, color: "#dbeafe", lineHeight: 1.7 }}>{alignment.lessonTopic}</p>
      <div style={{ border: "1px solid rgba(255,255,255,.2)", borderRadius: 14, padding: 13, background: "rgba(255,255,255,.08)" }}><strong>Today’s B2 control:</strong> {alignment.grammar_topic}</div>
      <div style={{ color: "#dbeafe", fontWeight: 700 }}>Today: Grammar/Learn + {skillLabel?.label}. Other practice is optional.</div>
    </header>

    <AdvancedSelfLearningTabNav level="B2" day={day} activeTab={active} onChange={changeView} progress={progress} skillDone={skillDone} skillLabel={skillLabel?.label} />
    {active !== "game" && active !== "revision" && active !== "speak" && <StudyPartner key={day} level="B2" section={active} lesson={{ kind: "practice", day, chapter: alignment.chapter, title: alignment.title, grammarFocus: alignment.grammar_topic, skillFocus: { lesen: "Lesen", hoeren: "Hören", speak: "Sprechen", write: "Schreiben" }[skillFocus] }} />}

    {active === "learn" ? <>
      <B2TopicIntroduction day={day} />
      <CoreTeaching day={day} />
      <ChapterVocabulary day={day} />
      <Section title="Grammar / Learn">
        <GrammarLessonContent day={day} />
        <ChapterTransformations day={day} />
        {grammarVideo?.url ? (
          <div data-b2-grammar-video-status="ready" style={{ ...sub, background: "#eff6ff", borderColor: "#bfdbfe" }}>
            <strong>{grammarVideo.title || "AI video"}</strong>
            {grammarVideo.description ? <span>{grammarVideo.description}</span> : null}
            {grammarVideoEmbed ? (
              <div style={{ position: "relative", width: "100%", paddingTop: "56.25%", borderRadius: 14, overflow: "hidden", background: "#0f172a" }}>
                <iframe
                  title={grammarVideo.title || `B2 Day ${day} AI video`}
                  src={grammarVideoEmbed}
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  style={{ position: "absolute", inset: 0, width: "100%", height: "100%", border: 0 }}
                />
              </div>
            ) : null}
            <a href={grammarVideo.url} target="_blank" rel="noreferrer" style={{ color: "#1d4ed8", fontWeight: 800, width: "fit-content" }}>
              Open AI video on YouTube
            </a>
          </div>
        ) : (
          <div data-b2-grammar-video-status="missing" style={{ ...sub, background: "#fffbeb", borderColor: "#fde68a" }}>
            <strong>Grammar video not added yet</strong>
            <span>Für diesen B2-Tag wurde noch kein passendes Grammatikvideo hinzugefügt. Falowen zeigt bewusst kein altes oder themenfremdes Video.</span>
          </div>
        )}
        <label style={{ display: "flex", gap: 9, alignItems: "flex-start", fontWeight: 700, lineHeight: 1.5 }}><input type="checkbox" checked={Boolean(progress.learnDone)} onChange={(event) => setProgress((old) => ({ ...old, learnDone: event.target.checked }))} style={{ marginTop: 4 }} />Ich habe das Thema und den Grammatikfokus verstanden.</label>
      </Section>
    </> : null}

    {(active === "lesen" || (active === "learn" && skillFocus === "lesen")) ? <ReadingPractice day={day} progress={progress} setProgress={setProgress} /> : null}
    {(active === "hoeren" || (active === "learn" && skillFocus === "hoeren")) ? <ListeningPractice day={day} progress={progress} setProgress={setProgress} /> : null}
    {active === "speak" ? <Section title="Sprechen">
      <SpeakingLesson key={lesson.day} level="B2" day={lesson.day} extra={<>
        <B2SpeakingSupportGuide lesson={lesson} />
      </>}>
        <EmbeddedSpeechPracticePanel /><LiveSpeakInlinePractice level="B2" topic={alignment.lessonTopic || alignment.title} source="b2-workbook" />
      </SpeakingLesson>
      <label style={{ display: "flex", gap: 9, alignItems: "flex-start", fontWeight: 700 }}><input type="checkbox" checked={Boolean(progress.speakDone)} onChange={(event) => setProgress((old) => ({ ...old, speakDone: event.target.checked }))} />Ich habe die Sprechaufgabe abgeschlossen.</label></Section> : null}
    {active === "write" ? <Section title="Schreiben"><WritingCheatSheetTabs level="B2" day={day}><WritingTaskPrompt lesson={writingLesson} /><GuidedWritingWorkspace config={writingConfig} lessonDayNumber={lesson.day} storageKey={getStandardLessonStorageKey(lesson, "writing")} cloudField={getStandardWritingCloudField(lesson)} onStatusChange={({ complete, cloudEdited }) => !cloudEdited && setProgress((old) => old.writeDone === Boolean(complete) ? old : ({ ...old, writeDone: Boolean(complete) }))} /></WritingCheatSheetTabs></Section> : null}
    {active === "learn" ? <details><summary>Key points</summary><Review day={day} alignment={alignment} lesson={lesson} skillLabel={skillLabel} ready={ready} progress={progress} /><CoreTeaching day={day} review /></details> : null}
    {active === "references" ? <WorkbookReferenceAnswers level="B2" lesson={lesson} workbookId={`B2-day-${day}`} /> : null}

    <nav aria-label="B2 workbook navigation" style={{ ...card, display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {previousDay ? <button type="button" onClick={() => navigate(`/campus/course/lesson/B2/${previousDay}?radio=done`)} style={styles.secondaryButton}>← Previous lesson</button> : null}
        <button type="button" onClick={() => navigate("/campus/course")} style={styles.secondaryButton}>Course Book</button>
      </div>
      <button type="button" onClick={() => nextDay ? navigate(`/campus/course/lesson/B2/${nextDay}?radio=done`) : navigate("/campus/course")} style={styles.primaryButton}>{nextDay ? `Next core chapter · ${getB2CourseBookSection({day:nextDay})?.number} · ${getB2LessonContentAlignment(nextDay)?.title}` : "Back to Course Book"}</button>
    </nav>
  </main>;
}
