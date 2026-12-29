import React, { useEffect, useState } from "react";
import { getC1Phase2Lesson } from "../data/c1Phase2Lessons.js";
import { styles } from "../styles";
import { useAuth } from "../context/AuthContext";
import InlineReadingTranslations from "./InlineReadingTranslations";
import { getBackendUrl } from "../services/backendUrl";

const panel = { ...styles.card, display: "grid", gap: 12, lineHeight: 1.65, border: "1px solid #cbd5e1", borderRadius: 16 };
export function C1AcademicGrammarPractice({ day, showGlosses = true }) {
  const lesson = getC1Phase2Lesson(day);
  if (!lesson) return null;
  return <section style={panel} data-c1-academic-grammar={day}>
    <h2 className="workbook-rule-heading" style={{ margin: 0 }}>C1-Grammatik im Kontext</h2>
    <strong>{lesson.grammar}</strong><p style={{ margin: 0 }}>{showGlosses ? <InlineReadingTranslations text={lesson.rule} level="C1" day={day} grammar /> : lesson.rule}</p>
    {lesson.grammarChecks.map(([prompt, answer, reason]) => <details key={prompt}><summary>{prompt}</summary><p><strong>Lösung:</strong> {answer}<br />{reason}</p></details>)}
    <details><summary>Wortschatz · {lesson.vocabulary.length} Ausdrücke</summary><dl>{lesson.vocabulary.map(([term, meaning]) => <React.Fragment key={term}><dt><strong>{term}</strong></dt><dd>{meaning}</dd></React.Fragment>)}</dl></details>
  </section>;
}
function RecordedListening({ lesson }) {
  const { idToken } = useAuth();
  const [url, setUrl] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [requested, setRequested] = useState(0);
  useEffect(() => {
    if (!requested) return;
    if (!idToken) { setNotice("Bitte melden Sie sich erneut an."); setLoading(false); return; }
    const controller = new AbortController();
    setLoading(true); setNotice(""); setUrl("");
    const params = new URLSearchParams({ day: String(lesson.day), key: lesson.audioKey });
    fetch(`${getBackendUrl()}/course-media/c1/audio-url?${params}`, {
      headers: { Authorization: `Bearer ${idToken}` }, signal: controller.signal, cache: "no-store"
    }).then(async response => {
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.url) throw new Error(data.error || `Audio konnte nicht geladen werden (HTTP ${response.status}).`);
      if (!controller.signal.aborted) setUrl(data.url);
    }).catch(error => {
      if (!controller.signal.aborted) setNotice(error.message || "Audio konnte nicht geladen werden.");
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [idToken, lesson.day, lesson.audioKey, requested]);
  return <div style={{ display: "grid", gap: 8 }}>
    {!url && <button type="button" style={styles.primaryButton} disabled={loading} onClick={() => setRequested(n => n + 1)}>{loading ? "Audio wird geladen …" : notice ? "Audio erneut laden" : "Audio laden"}</button>}
    {url && <audio aria-label={lesson.audioTitle} controls preload="metadata" src={url} style={{width:"100%"}} onError={() => { setUrl(""); setNotice("Audio konnte nicht abgespielt werden. Bitte erneut laden."); }} />}
    {notice && <p role="alert">{notice}</p>}
  </div>;
}
function ExamExercise({ lesson, showGlosses }) {
  const [answers, setAnswers] = useState({});
  const [checked, setChecked] = useState(false);
  const [showModel, setShowModel] = useState(false);
  const [played, setPlayed] = useState(0);
  const [notice, setNotice] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const audio = lesson.skill === "Hören";
  const maxPlays = lesson.part === 2 || lesson.part === 4 ? 2 : 1;
  useEffect(() => () => { if (audio && typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel(); }, [audio]);
  const play = () => {
    const engine = typeof window !== "undefined" ? window.speechSynthesis : null;
    const Voice = typeof window !== "undefined" ? window.SpeechSynthesisUtterance : null;
    if (!engine || !Voice) { setNotice("Keine Browserstimme verfügbar. Bitte eine Lehrkraft vorlesen lassen oder das Transkript als Lesetraining nutzen."); return; }
    const voice = engine.getVoices().find(v => v.localService && /^de[-_]/i.test(v.lang));
    if (!voice) { setNotice("Keine lokale deutsche Stimme verfügbar. Bitte eine Lehrkraft vorlesen lassen oder das Transkript als Lesetraining nutzen."); return; }
    const speech = new Voice(lesson.text); speech.lang = "de-DE"; speech.voice = voice; speech.rate = 0.95;
    speech.onend = () => setSpeaking(false);
    speech.onerror = () => { setSpeaking(false); setPlayed(0); setNotice("Wiedergabe fehlgeschlagen. Bitte erneut versuchen oder eine Lehrkraft vorlesen lassen."); };
    setNotice(""); setPlayed(n => n + 1); setSpeaking(true); engine.speak(speech);
  };
  const reset = () => { if (audio && window.speechSynthesis) window.speechSynthesis.cancel(); setSpeaking(false); setPlayed(0); setChecked(false); setAnswers({}); setNotice(""); };
  const score = lesson.questions?.filter((q,i) => answers[i] === q[2]).length;
  return <section style={panel} data-c1-academic-practice={lesson.day}>
    <h2 className="workbook-rule-heading" style={{ margin: 0 }}>{lesson.audioKey ? "Hören · Kursübung" : `${lesson.skill} · Teil ${lesson.part} · Prüfungstraining`}</h2>
    <strong>{lesson.audioTitle || lesson.title}</strong><p style={{ margin: 0 }}>{lesson.instruction}</p>
    {lesson.audioKey ? <RecordedListening key={`${lesson.day}-${checked}`} lesson={lesson} /> : audio ? <><p style={{ margin: 0 }}>Übung mit lokaler Browserstimme oder Lehrkraft, keine offizielle Prüfungsaufnahme. Lesen Sie zuerst die Aufgaben.</p><button type="button" onClick={play} disabled={speaking || played >= maxPlays || checked} style={styles.primaryButton}>{speaking ? "Wiedergabe läuft" : played >= maxPlays ? "Wiedergabe abgeschlossen" : `Hören (${played + 1}/${maxPlays})`}</button>{notice && <p role="status">{notice}</p>}</> : lesson.text && <p style={{ whiteSpace: "pre-wrap", margin: 0 }}>{showGlosses && lesson.skill === "Lesen"
      ? lesson.text.split(/(\n+)/).map((block, index) => index % 2 === 1 ? block : (
        <InlineReadingTranslations key={index} text={block} level="C1" day={lesson.day} />
      ))
      : lesson.text}</p>}
    {lesson.questions ? <>
      {lesson.questions.map(([question, choices, correct, explanation], i) => <fieldset key={i} style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 10 }} disabled={checked}>
        <legend>{question}</legend>{choices.map((choice,j) => <label key={choice} style={{ display: "block", padding: "4px 0" }}><input type="radio" name={`c1-academic-${lesson.day}-${i}`} checked={answers[i] === j} disabled={lesson.skill === "Lesen" && lesson.part === 3 && Object.entries(answers).some(([key,value]) => Number(key) !== i && value === j)} onChange={() => setAnswers(old => ({ ...old, [i]: j }))} /> {choice}</label>)}
        {checked && <p><strong>{answers[i] === correct ? "Richtig" : "Nicht richtig"} · Lösung: {choices[correct]}</strong> — {explanation}</p>}
      </fieldset>)}
      {checked ? <><p role="status"><strong>{score} / {lesson.questions.length} richtig</strong></p>{audio && lesson.text && <details><summary>Transkript und Belege</summary><p>{lesson.text}</p></details>}<button type="button" style={styles.linkButton} onClick={reset}>Erneut üben</button></> : <><button type="button" style={styles.primaryButton} disabled={speaking || Object.keys(answers).length !== lesson.questions.length} onClick={() => setChecked(true)}>Antworten überprüfen</button>{audio && lesson.text && <details><summary>Alternative: Transkript als Lesetraining</summary><p>{lesson.text}</p></details>}</>}
    </> : <>
      <ol className="workbook-prompt-list">{lesson.prompts.map(p => <li key={p}>{p}</li>)}</ol>
      {lesson.followups && <div className="workbook-followups"><h3>Nachfragen</h3><ol className="workbook-prompt-list">{lesson.followups.map(p => <li key={p}>{p}</li>)}</ol></div>}
      <p>Bearbeite die Aufgabe zunächst selbst im bestehenden Falowen {lesson.skill === "Sprechen" ? "Sprechen" : "Schreiben"}-Übungsbereich oder im Unterricht. Diese Zusatzaufgabe wird nicht automatisch bewertet.</p>
      <button type="button" style={styles.linkButton} aria-expanded={showModel} onClick={() => setShowModel(v => !v)}>{showModel ? "Muster ausblenden" : "Muster und Selbstcheck anzeigen"}</button>
      {showModel && <><p style={{ whiteSpace: "pre-wrap" }}><strong>{lesson.skill === "Sprechen" ? "Modellausschnitt" : "Musterantwort"}</strong>{"\n"}{lesson.model}</p><ul>{lesson.rubric.map(p => <li key={p}>{p}</li>)}</ul></>}
    </>}
  </section>;
}
export default function C1AcademicExamPractice({ day, tab, showGlosses = true }) {
  const lesson = getC1Phase2Lesson(day);
  // The Write tab already has a task tied to its draft and feedback.
  if (!lesson || lesson.skill === "Schreiben") return null;
  // Exam training belongs on Learn. Speak has its own daily question.
  return tab === "learn" ? <ExamExercise key={day} lesson={lesson} showGlosses={showGlosses} /> : null;
}
