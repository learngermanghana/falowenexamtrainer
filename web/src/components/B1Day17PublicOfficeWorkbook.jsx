import React, { useState } from "react";
import { Link } from "react-router-dom";
import { b1Day17PublicOffice as lesson } from "../data/b1Day17PublicOffice";

function PracticeQuestions({ questions }) {
  const [answers, setAnswers] = useState({});
  const [checked, setChecked] = useState(false);
  return <>
    {questions.map(({id, stem, options, correctIndex}) => (
      <fieldset key={id}>
        <legend>{stem}</legend>
        {options.map((option, index) => <label key={option} style={{display:"block"}}>
          <input type="radio" name={id} checked={answers[id]===index} onChange={()=>{
            setAnswers({...answers,[id]:index});
            setChecked(false);
          }} /> {option}
        </label>)}
        {checked && <p role="status">{answers[id]===correctIndex ? "Richtig." : "Lösung: "+options[correctIndex]}</p>}
      </fieldset>
    ))}
    <button type="button" disabled={questions.some(q=>answers[q.id]===undefined)} onClick={()=>setChecked(true)}>Antworten prüfen</button>
  </>;
}

export default function B1Day17PublicOfficeWorkbook() {
  return <article lang="de" style={{maxWidth:850,margin:"auto",padding:24,lineHeight:1.55}}>
    <Link to="/campus/course/lesson/B1/17">Zurück zur Lektion</Link>
    <h1>Tag 17 · {lesson.title}</h1>
    <p>Selbstübung für Kapitel {lesson.chapter}. <Link to={lesson.legacyUrl}>Früheres Workbook und Abgabe öffnen</Link>.</p>
    <section>
      <h2>Grammatik</h2>
      <p>{lesson.grammar.focus}</p>
      <ul>{lesson.grammar.examples.map(example=><li key={example}>{example}</li>)}</ul>
      <PracticeQuestions questions={lesson.grammar.questions} />
    </section>
    <section>
      <h2>Wortschatz</h2>
      <dl>{lesson.vocabulary.map(word=><React.Fragment key={word.expression}>
        <dt><strong>{word.expression}</strong></dt><dd>{word.meaning} · {word.example}</dd>
      </React.Fragment>)}</dl>
    </section>
    <section>
      <h2>Sprechen · Rollenspiel</h2>
      <p>{lesson.speaking.prompt}</p>
    </section>
    <section>
      <h2>Schreiben · {lesson.writing.type}</h2>
      <p>{lesson.writing.prompt}</p>
      <label>Ihre E-Mail<br/><textarea rows={6} style={{width:"100%"}} /></label>
      <details><summary>Selbstcheck und Beispiel</summary>
        <ul>{lesson.writing.checklist.map(point=><li key={point}>{point}</li>)}</ul><p>{lesson.writing.model}</p>
      </details>
    </section>
    <section>
      <h2>Lesen · {lesson.reading.title}</h2>
      {lesson.reading.paragraphs.map(paragraph=><p key={paragraph}>{paragraph}</p>)}
      <PracticeQuestions questions={lesson.reading.questions} />
      <h3>Formular ausfüllen</h3><p>{lesson.form.scenario}</p>
      {lesson.form.fields.map(([field])=><label key={field} style={{display:"block"}}>{field} <input autoComplete="off" /></label>)}
      <details><summary>Musterangaben prüfen</summary>
        <ul>{lesson.form.fields.map(([field,value])=><li key={field}>{field} · {value}</li>)}</ul>
      </details>
    </section>
    <section>
      <h2>Hören · {lesson.listening.title}</h2>
      <p>Hören Sie zuerst die Ansage und beantworten Sie danach die Fragen.</p>
      <audio controls preload="none" src={lesson.listening.audioUrl} aria-label="Telefonansage des Bürgerbüros" />
      <PracticeQuestions questions={lesson.listening.questions} />
      <details><summary>Transkript nach dem Hören lesen</summary><p>{lesson.listening.transcript}</p></details>
    </section>
  </article>;
}
