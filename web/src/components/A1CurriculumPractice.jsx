import React, { useEffect, useState } from "react";
import { A1_CURRICULUM_PRACTICE } from "../data/a1CurriculumPractice";

export default function A1CurriculumPractice({ assignmentKey }) {
  const practice = A1_CURRICULUM_PRACTICE[assignmentKey];
  const [audioFailed, setAudioFailed] = useState(false);
  useEffect(() => () => {
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
  }, [assignmentKey]);
  if (!practice) return null;
  const listening = practice.listening;
  const fields = practice.fields || listening?.fields || [];
  const play = () => {
    const synthesis = window.speechSynthesis;
    const voice = synthesis?.getVoices().find(item => /^de(?:-|_)/i.test(item.lang) || item.lang === "de");
    if (!voice || !window.SpeechSynthesisUtterance) {
      setAudioFailed(true);
      return;
    }
    setAudioFailed(false);
    synthesis.cancel();
    const utterance = new window.SpeechSynthesisUtterance(listening.script);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = 0.85;
    utterance.onerror = event => {
      if (!["canceled", "interrupted"].includes(event.error)) setAudioFailed(true);
    };
    synthesis.speak(utterance);
  };
  return <details lang="de" style={{ border: "1px solid #bfdbfe", borderRadius: 12, padding: 14 }}>
    <summary>Zusatzübung · {practice.title}</summary>
    <p>Freiwillige Übung · Keine Abgabe, keine Note. Alle Personendaten sind fiktiv.</p>
    {practice.text && <p>{practice.text}</p>}
    {practice.dialogue && <ol>{practice.dialogue.map(line => <li key={line}>{line}</li>)}</ol>}
    {practice.prompt && <p>{practice.prompt}</p>}
    {listening && <div>
      <p>Hören Sie die Nachricht zweimal. Ergänzen Sie die Angaben.</p>
      <button type="button" onClick={play}>Mit deutscher Computerstimme anhören</button>{" "}
      <button type="button" onClick={() => window.speechSynthesis?.cancel()}>Stopp</button>
      {audioFailed && <p role="status">Keine deutsche Computerstimme verfügbar. Lassen Sie sich den Hörtext vorlesen.</p>}
    </div>}
    {fields.length > 0 && <fieldset style={{ display: "grid", gap: 8, maxWidth: 420 }}>
      <legend>Ergänzen Sie die Angaben.</legend>
      {fields.map(([label]) => <label key={label} style={{ display: "grid" }}>{label}<input autoComplete="off" /></label>)}
    </fieldset>}
    {fields.length > 0 && <details><summary>Lösungen{listening ? " und Hörtext" : ""}</summary>
      {listening && <p>{listening.script}</p>}
      <ol>{fields.map(([label, answer]) => <li key={label}>{label}: {answer}</li>)}</ol>
    </details>}
  </details>;
}
