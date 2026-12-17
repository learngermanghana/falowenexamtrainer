import SwahiliCourseGame from "./SwahiliCourseGame";
import { A1StudyReading } from "./SwahiliA1StudySupport";
import React, { useState } from "react";
import WorkbookDayMusic from "./WorkbookDayMusic";
import SwahiliWorkbookRadio from "./SwahiliWorkbookRadio";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { GrammarSelfCheck } from "./MgahawaniGrammarPractice";
import { SWAHILI_DAY_FIVE as lesson, FAMILY_GRAMMAR, FAMILY_LISTENING, FAMILY_RADIO_GAPS, FAMILY_RADIO_CHOICES, FAMILY_RADIO_WRITING_TOPICS, FAMILY_READING } from "../data/swahili/dayFive";
import { A2_B1_WORKBOOK_TABS_WITH_GRAMMAR } from "./StandardWorkbookComponents";
import { useSwahiliWorkbookTab, SwahiliWorkbookNavigation, SwahiliLessonTabs } from "./SwahiliWorkbookNavigation";
import SwahiliAssignmentReview, { useSwahiliAssignment } from "./SwahiliAssignmentReview";
import "./SwahiliCourseBook.css";

const baseTabs = A2_B1_WORKBOOK_TABS_WITH_GRAMMAR.map(tab => tab.key === "submit" ? { ...tab, label: "Review & Submit" } : tab);
const listeningQuestions = [
  ...FAMILY_RADIO_GAPS.map(q => ({ ...q, id: "radio-" + q.id })),
  ...FAMILY_RADIO_CHOICES.map(q => ({ ...q, id: "radio-" + q.id })),
  ...FAMILY_LISTENING,
];

export default function SwahiliDayFiveWorkbook({ preview = false }) {
  const { user } = useAuth();
  const tabs = preview ? baseTabs : [...baseTabs,{key:"game",label:"Game"}];
  const [activeTab, setActiveTab] = useSwahiliWorkbookTab(tabs);
  const assignment = useSwahiliAssignment(lesson, preview, activeTab, FAMILY_READING.questions, listeningQuestions);
  const { writing, setWriting, reading, setReading, listeningAnswers, setListeningAnswers } = assignment;
  const [audio, setAudio] = useState({ url: "", loading: false, error: "" });

  async function loadListeningAudio() {
    if (audio.loading) return;
    if (!user?.getIdToken) {
      setAudio({ url: "", loading: false, error: "Sign in to play the recording." });
      return;
    }
    setAudio(current => ({ ...current, loading: true, error: "" }));
    try {
      const token = await user.getIdToken();
      const response = await fetch("/api/course-media/swahili/a1/day-5/audio-url", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (!response.ok || !result?.url) throw new Error(result?.error || "Could not load the listening recording.");
      setAudio({ url: result.url, loading: false, error: "" });
    } catch (error) {
      setAudio(current => ({ ...current, loading: false, error: error.message || "Could not load the listening recording." }));
    }
  }

  return (
    <SwahiliWorkbookRadio lesson={lesson} preview={preview}>
    <main className="swahili-book swahili-book--workbook">
      <div className="swahili-book__top">
        <span className="swahili-book__brand">Falowen · Kiswahili</span>
        <Link to={preview ? "/swahili" : "/campus/course"}>← Course Book</Link>
      </div>
      <header className="swahili-book__hero">
        <p className="swahili-book__eyebrow">KISWAHILI · A1</p>
        <h1>{lesson.chapter} · {lesson.title}</h1>
        <p>{lesson.objective}</p>
      </header>
      <SwahiliLessonTabs activeTab={activeTab} onChange={setActiveTab} tabs={tabs} level="A1" day={5} preview={preview} ariaLabel="Kiswahili Day 5 workbook sections"/>
      <section className="swahili-book__card swahili-book__activity" role="tabpanel" tabIndex={-1}>
        {activeTab === "game" && <SwahiliCourseGame level="A1" day={5} uid={user?.uid}/>}
        {activeTab === "references" && <>
          <WorkbookDayMusic level="A1" day={lesson.day} program="swahili" compact />
          <p>Follow the lyrics and spot a family word and a possessive. Say your own family phrase aloud using the same pattern.</p>
        </>}
        {activeTab === "grammar" && <>
          <h2>Sarufi · Grammar</h2>
          <p>Learn how to introduce family members, say whose they are, and ask about their names and work.</p>
          {FAMILY_GRAMMAR.map(({ id, title, rule, examples, check }, index) => (
            <details className="swahili-book__tile" key={id} open={index === 0}>
              <summary>{title}</summary>
              <p>{rule}</p>
              <ul>{examples.map((example) => <li key={example}>{example}</li>)}</ul>
              <GrammarSelfCheck questionId={"day-five-" + id} item={check} />
            </details>
          ))}
          <details className="swahili-book__tile">
            <summary>Msamiati · Family words</summary>
            <p>mama · mother, baba · father, kaka · brother, dada · sister, wazazi · parents, ndugu · sibling or relative</p>
          </details>
          {lesson.aiLecture ? <a href={lesson.aiLecture}>Watch AI lecture</a> : <p>The video lecture will appear here after upload.</p>}
        </>}
        {activeTab === "sprechen" && <>
          <h2>Teil 1 · Kuzungumza (Speaking)</h2>
          <p>Work in pairs. Introduce a real or fictional family member. Your partner asks their name and one question about your family, then you swap roles.</p>
          <div className="swahili-book__tile">
            <p><strong>A</strong> Huyu ni kaka yangu.</p>
            <p><strong>B</strong> Anaitwa nani?</p>
            <p><strong>A</strong> Anaitwa Juma.</p>
            <p><strong>B</strong> Una ndugu wangapi?</p>
            <p><strong>A</strong> Nina ndugu watatu.</p>
          </div>
        </>}
        {activeTab === "schreiben" && <>
          <h2>Teil 2 · Kuandika (Writing)</h2>
          <p><strong>9. Andika kuhusu familia yako kwa sentensi zisizopungua saba.</strong> Write at least seven sentences about your family.</p>
          <p>Unaweza kujumuisha · You can include:</p>
          <ul>{FAMILY_RADIO_WRITING_TOPICS.map(topic => <li key={topic}>{topic}</li>)}</ul>
          <p>Start with <strong>Familia yangu ni …</strong> or <strong>Katika familia yangu kuna …</strong>. You may use fictional details.</p>

          <label className="swahili-book__form" htmlFor="family-writing">Your writing answer
            <textarea id="family-writing" rows={9} value={writing} onChange={(event) => setWriting(event.target.value)} />
          </label>
          
        </>}
        {activeTab === "lesen" && <>
          <h2>Teil 3 · Kusoma (Reading)</h2>
          <p>Read about Asha’s family. Record your answers, then review them in Review & Submit.</p>
          <p className="swahili-book__tile">{FAMILY_READING.text}</p>
          <ol>{FAMILY_READING.questions.map(({ id, question }) => <li key={id}>
            <label>{question}<input value={reading[id] || ""} onChange={event => setReading(current => ({ ...current, [id]: event.target.value }))} /></label>
          </li>)}</ol>
          <A1StudyReading day={5} />
        </>}
        {activeTab === "submit" && <SwahiliAssignmentReview assignment={assignment} />}
        {activeTab === "hoeren" && <>
          <h2>Teil 4 · Kusikiliza (Listening)</h2>
          <h3>Falowen Radio · Familia Yangu</h3>
          <p>Sikiliza kipindi hiki mara mbili. Listen to the Falowen Radio episode, then complete A and B.</p>
          <a href={`https://youtu.be/${lesson.radio.youtubeId}`} target="_blank" rel="noreferrer">
            Play Familia Yangu on YouTube
          </a>
          <h3>A. Jaza nafasi · Fill in the blanks</h3>
          <div className="swahili-book__quiz" lang="sw">
            {FAMILY_RADIO_GAPS.map(({ id, question }, index) => (
              <fieldset className="swahili-book__exercise" key={id}>
                <legend>{index + 1}. {question}</legend>
                <input
                  aria-label={`Answer for question ${index + 1}`}
                  type="text"
                  autoComplete="off"
                  value={listeningAnswers["radio-" + id] || ""}
                  onChange={event => setListeningAnswers(current => ({ ...current, ["radio-" + id]: event.target.value }))}
                />
              </fieldset>
            ))}
          </div>
          <h3>B. Chagua jibu sahihi · Multiple choice</h3>
          <div className="swahili-book__quiz" lang="sw">
            {FAMILY_RADIO_CHOICES.map(({ id, question, choices }, index) => (
              <fieldset className="swahili-book__exercise" key={id}>
                <legend>{index + 5}. {question}</legend>
                <div className="swahili-book__choices">
                  {choices.map((choice, optionIndex) => (
                    <label className="swahili-book__choice" key={choice}>
                      <input type="radio" name={`family-radio-${id}`} value={choice}
                        checked={listeningAnswers["radio-" + id] === choice}
                        onChange={() => setListeningAnswers(current => ({ ...current, ["radio-" + id]: choice }))} />
                      {String.fromCharCode(97 + optionIndex)}) {choice}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
          <h3>Mazungumzo yaliyorekodiwa · Additional listening practice</h3>
          <p>For the separate Day 5 recorded conversation, listen twice and select one answer per question.</p>
          <button type="button" className="swahili-book__button swahili-book__button--soft"
            onClick={loadListeningAudio} disabled={audio.loading}>
            {audio.loading ? "Inapakia sauti…" : audio.url ? "Pakia sauti tena · Refresh audio" : "Sikiliza sauti · Load audio"}
          </button>
          {audio.url && <audio controls preload="none" src={audio.url} aria-label="Familia yangu Day 5 listening recording" />}
          {audio.error && <p className="swahili-book__error" role="alert">{audio.error}</p>}
          <div className="swahili-book__quiz" lang="sw">
            {FAMILY_LISTENING.map(({ id, question, choices }, index) => (
              <fieldset className="swahili-book__exercise" key={id}>
                <legend>{index + 1}. {question}</legend>
                <div className="swahili-book__choices">
                  {choices.map(choice => (
                    <label className="swahili-book__choice" key={choice}>
                      <input type="radio" name={`day-five-listening-${id}`} value={choice}
                        checked={listeningAnswers[id] === choice}
                        onChange={() => setListeningAnswers(current => ({ ...current, [id]: choice }))} />
                      {choice}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
        </>}
      </section>
      <SwahiliWorkbookNavigation tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
    </main>
    </SwahiliWorkbookRadio>
  );
}
