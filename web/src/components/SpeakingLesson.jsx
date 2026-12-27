import React, { useEffect, useState } from "react";
import { getSpeakingLesson } from "../data/advancedSpeakingLessons";
import "./SpeakingLesson.css";

const steps = {
  B2: ["Meinung", "Grund", "Beispiel"],
  C1: ["Behauptung", "Begründung", "Beispiel", "Folge"],
};
const phrases = {
  B2: ["Ich bin der Meinung, dass …", "Ein Grund dafür ist, dass …", "Ein gutes Beispiel dafür ist …", "Allerdings muss man auch bedenken, dass …", "Deshalb würde ich …"],
  C1: ["Bei dieser Frage kommt es darauf an, ob …", "Dafür spricht vor allem, dass …", "Dies lässt sich am Beispiel … verdeutlichen.", "Dagegen ließe sich einwenden, dass …", "Daraus ergibt sich für mich, dass …"],
};

function SpeakingTimer() {
  const [remaining, setRemaining] = useState(180);
  const [end, setEnd] = useState(null);
  useEffect(() => {
    if (end === null) return undefined;
    const interval = window.setInterval(() => {
      const seconds = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setRemaining(seconds);
      if (!seconds) setEnd(null);
    }, 250);
    return () => window.clearInterval(interval);
  }, [end]);
  return <div className="speak-timer">
    <strong role="timer">{String(Math.floor(remaining / 60)).padStart(2,"0")}:{String(remaining % 60).padStart(2,"0")}</strong>
    {remaining > 0 && <button type="button" onClick={() => setEnd(end ? null : Date.now() + remaining * 1000)}>
      {end ? "Pause" : remaining === 180 ? "Start timer" : "Resume"}
    </button>}
    <button type="button" onClick={() => { setEnd(null); setRemaining(180); }}>Reset</button>
    <span role="status">{!remaining && "Time’s up. Did you give an example?"}</span>
  </div>;
}

export default function SpeakingLesson({ level, day, extra, children }) {
  const [mode, setMode] = useState("Learn");
  const [hint, setHint] = useState(null);
  const [chat, setChat] = useState(false);
  const lesson = getSpeakingLesson(level, day);
  if (!lesson) return <>{extra}{children}</>;
  const learning = mode === "Learn";
  const practising = mode === "Practise";
  return <div className="speak-lesson">
    <h3 lang="de">{lesson.question}</h3>
    <div className="speak-modes" role="group" aria-label="Speaking activity">
      {["Learn","Memorise","Practise"].map(name =>
        <button key={name} type="button" aria-pressed={mode === name}
          onClick={() => { setMode(name); setHint(null); }}>{name}</button>)}
    </div>
    {learning ? <p>Read each point aloud. Then express the same idea in your own words.</p>
      : practising ? <p>{level === "B2" ? "Give your opinion, explain why and add a personal example." : "Develop two arguments, consider an objection and draw a conclusion."}</p>
      : <p>Build a sentence from each keyword. Tap a keyword if you need a hint.</p>}
    <ol className="speak-points">
      {lesson.points.map(([cue, meaning, sentence], index) =>
        <li key={cue}>
          {mode === "Memorise" ? <button type="button" lang="de" aria-expanded={hint === index}
            onClick={() => setHint(hint === index ? null : index)}>{cue}</button> : <strong lang="de">{cue}</strong>}
          {(learning || hint === index) && <>
            <span lang="en">{meaning}</span>
            <p lang="de">{sentence}</p>
          </>}
        </li>)}
    </ol>
    {learning && <>
      <details><summary>Build an argument · {steps[level].join(" → ")}</summary>
        <dl lang="de">{lesson.argument.map((line, i) => <React.Fragment key={line}>
          <dt>{steps[level][i]}</dt><dd>{line}</dd>
        </React.Fragment>)}</dl>
      </details>
      <details><summary>Redemittel · useful phrases</summary>
        <ul lang="de">{phrases[level].map(line => <li key={line}>{line}</li>)}</ul>
      </details>
      <details><summary>More lesson practice</summary>{extra}</details>
    </>}
    {practising && <>
      <SpeakingTimer />
      <button className="speak-chat-toggle" type="button" aria-expanded={chat} onClick={() => setChat(!chat)}>
        {chat ? "Close AI practice" : "Practise with AI"}
      </button>
      {chat && <div>
        <p>Use this prompt to ask for a follow-up question.</p>
        <p lang="de">Mein Thema lautet „{lesson.question}“ Bitte höre dir meine Antwort an und stelle mir danach eine Rückfrage.</p>
        {children}
      </div>}
    </>}
  </div>;
}
