import React from "react";
import { A1_STUDY_SUPPORT } from "../data/swahili/a1StudySupport.js";

export function GrammarRuleCheck({ question, answer }) {
  if (!question || !answer) return null;
  return <details className="swahili-book__tile">
    <summary>Jaribu · {question}</summary>
    <p lang="sw"><strong>{answer}</strong></p>
  </details>;
}

export function A1StudyGrammar({ day }) {
  const pack = A1_STUDY_SUPPORT[day];
  if (!pack) return null;
  return <section className="swahili-book__activity">
    <h2>Sarufi · Building sentences</h2>
    {pack.grammar.map(({ title, rule, examples, question, answer }) => <section key={title} className="swahili-book__activity">
      <h3>{title}</h3><p>{rule}</p>
      <div className="swahili-book__grid">{examples.map(({swahili, english}) => <div key={swahili} className="swahili-book__tile">
        <strong lang="sw">{swahili}</strong><div className="swahili-book__small">{english}</div>
      </div>)}</div>
      <GrammarRuleCheck question={question} answer={answer} />
    </section>)}
  </section>;
}

export function A1StudyReading({ day }) {
  const lesson = A1_STUDY_SUPPORT[day];
  if (!lesson) return null;
  const { title, paragraphs, glossary, questions } = lesson.reading;
  const sentences = paragraphs.flat();
  return <section className="swahili-book__activity" aria-label="Additional guided reading">
    <h2>Mazoezi ya kusoma · Guided reading</h2>
    <p className="swahili-book__note">Practice only: read the classroom passage, try the questions, then reveal each answer. These questions are not part of your submission.</p>
    <article className="swahili-book__tile" lang="sw">
      <h3>{title}</h3>
      {paragraphs.map((paragraph,index) => <p key={index}>{paragraph.map(([sw]) => sw).join(" ")}</p>)}
    </article>
    <details className="swahili-book__tile"><summary>Msamiati · Useful words</summary>
      <dl className="swahili-book__grid">{glossary.map(([sw,en]) => <div key={sw}><dt lang="sw"><strong>{sw}</strong></dt><dd>{en}</dd></div>)}</dl>
    </details>
    <details className="swahili-book__tile"><summary>English translation</summary>
      {paragraphs.map((paragraph,index) => <p key={index}>{paragraph.map(([,en]) => en).join(" ")}</p>)}
    </details>
    <ol>{questions.map(({prompt,choices,answer,evidence}) => <li key={prompt} className="swahili-book__exercise">
      <strong lang="sw">{prompt}</strong>
      <ul lang="sw">{choices.map(choice => <li key={choice}>{choice}</li>)}</ul>
      <details><summary>Check your answer</summary><p lang="sw"><strong>{answer}</strong></p>
        <p><span lang="sw">{sentences[evidence][0]}</span> — {sentences[evidence][1]}</p>
      </details>
    </li>)}</ol>
  </section>;
}
