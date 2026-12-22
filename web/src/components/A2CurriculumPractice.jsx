import React, { useEffect, useState } from "react";
import { A2_CURRICULUM_PRACTICE } from "../data/a2CurriculumPractice";

export default function A2CurriculumPractice({ day }) {
  const practice = A2_CURRICULUM_PRACTICE[day];
  const [audioFailed, setAudioFailed] = useState(false);
  const listening = practice?.listening;

  useEffect(() => () => {
    if (listening) window.speechSynthesis?.cancel();
  }, [listening]);

  if (!practice) return null;

  function playListening() {
    const synthesis = window.speechSynthesis;
    const voice = synthesis?.getVoices().find(item => /^de\b/i.test(item.lang));
    if (!voice || !window.SpeechSynthesisUtterance) {
      setAudioFailed(true);
      return;
    }
    setAudioFailed(false);
    synthesis.cancel();
    const utterance = new window.SpeechSynthesisUtterance(listening.script);
    utterance.lang = voice.lang;
    utterance.voice = voice;
    utterance.rate = 0.9;
    utterance.onerror = event => {
      if (!["canceled", "interrupted"].includes(event.error)) setAudioFailed(true);
    };
    synthesis.speak(utterance);
  }

  return (
    <details lang="de" style={{ marginBlock: 16 }}>
      <summary>Zusatzübung · {practice.title}</summary>
      <p>Freiwillige Übung ohne Abgabe.</p>
      {practice.tasks?.map(({ label, prompt }) => (
        <section key={label}>
          <h3>{label}</h3>
          <p>{prompt}</p>
          {/^(SMS|E-Mail)/.test(label) && (
            <label style={{ display: "grid", maxWidth: 540 }}>Ihr Übungstext<textarea rows={4} /></label>
          )}
        </section>
      ))}
      {practice.partnerCall && (
        <section>
          <h3>Hören zu zweit · Telefonat</h3>
          <p>Eine Person liest das Gespräch zweimal vor. Die andere hört zu und beantwortet die Fragen. Tauscht dann die Rollen.</p>
          <p>{practice.partnerCall.listen}</p>
          <details><summary>Gespräch zum Vorlesen</summary><p>{practice.partnerCall.call}</p></details>
          <details><summary>Antworten prüfen</summary><p>{practice.partnerCall.solution}</p></details>
        </section>
      )}
      {practice.fields && (
        <fieldset style={{ display: "grid", gap: 8, maxWidth: 440 }}>
          <legend>Anmeldung zum Abendkurs</legend>
          {practice.fields.map(field => (
            <label key={field} style={{ display: "grid" }}>{field}<input autoComplete="off" /></label>
          ))}
        </fieldset>
      )}
      {listening && (
        <section>
          <h3>Hören · Selbstkontrolle</h3>
          <ol>{listening.questions.map(question => <li key={question}>{question}</li>)}</ol>
          <button type="button" onClick={playListening}>Mit deutscher Computerstimme anhören</button>{" "}
          <button type="button" onClick={() => window.speechSynthesis?.cancel()}>Stopp</button>
          {audioFailed && <p role="status">Auf diesem Gerät ist keine deutsche Stimme verfügbar. Lassen Sie sich den Hörtext vorlesen.</p>}
          <details><summary>Lösungen und Hörtext</summary>
            <ol>{listening.answers.map(answer => <li key={answer}>{answer}</li>)}</ol>
            <p>{listening.script}</p>
          </details>
        </section>
      )}
      {practice.url && <a href={practice.url} target="_blank" rel="noreferrer">Goethe-Institut · Modellsatz, Audio und Lösungen</a>}
    </details>
  );
}
