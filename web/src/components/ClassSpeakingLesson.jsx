import React, { useState } from "react";
import { classSpeakingMeanings } from "../data/classSpeakingMeanings";
import "./SpeakingLesson.css";

export default function ClassSpeakingLesson({ config }) {
  const [mode, setMode] = useState("Learn");
  const [hint, setHint] = useState(null);
  const { level, centralQuestion, branches, extraHelp } = config;
  const learning = mode === "Learn";
  const memorising = mode === "Memorise";
  const a2 = level === "A2";

  return (
    <section className="speak-lesson" aria-label="Class speaking practice">
      <h3 lang="de">{centralQuestion}</h3>
      <div className="speak-modes" role="group" aria-label="Speaking activity">
        {["Learn", "Memorise", "Practise"].map(name => (
          <button key={name} type="button" aria-pressed={mode === name}
            onClick={() => { setMode(name); setHint(null); }}>
            {name}
          </button>
        ))}
      </div>
      {learning && <p>{a2
        ? "Read each sentence aloud. Change one detail to make it true for you."
        : "Read each point aloud. Keep the structure and use your own examples."}</p>}
      {memorising && <p>Say each point from memory. Tap a cue for a hint.</p>}
      {mode === "Practise" ? (
        <>
          <p>{a2
            ? "Answer the question aloud in full sentences. Cover all four points and give a reason."
            : "Speak through your outline without reading. Link your ideas and give a concrete example."}</p>
          <p><strong>With a partner or group</strong> Take turns speaking. Ask a follow-up question, then switch roles.</p>
          <p>Return to Memorise to check which points you covered.</p>
        </>
      ) : (
        <ol className="speak-points">
          {branches.map(point => (
            <li key={point.id}>
              {memorising ? (
                <button type="button" lang="de" aria-expanded={hint === point.id}
                  onClick={() => setHint(hint === point.id ? null : point.id)}>
                  {point.label}
                </button>
              ) : <strong lang="de">{point.label}</strong>}
              {(learning || hint === point.id) && <>
                <span lang="en">{classSpeakingMeanings[point.label]}</span>
                <p lang="de">{point.modelSentence}</p>
              </>}
            </li>
          ))}
        </ol>
      )}
      {learning && <>
        <details>
          <summary>Useful phrases</summary>
          <dl lang="de">
            {branches.map(point => (
              <React.Fragment key={point.id}>
                <dt>{point.guidingQuestion || point.label}</dt>
                <dd>{point.sentenceStarter || point.starter}</dd>
                <dd>{point.practicePhrases?.join(" · ")}</dd>
              </React.Fragment>
            ))}
          </dl>
        </details>
        {extraHelp?.modelAnswer && <details>
          <summary>Show sample answer</summary>
          <p lang="de" style={{ whiteSpace: "pre-line" }}>{extraHelp.modelAnswer}</p>
        </details>}
      </>}
    </section>
  );
}
