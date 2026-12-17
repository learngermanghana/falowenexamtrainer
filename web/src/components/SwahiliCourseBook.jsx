import SwahiliCourseGame from "./SwahiliCourseGame";
import React, { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { db, doc, getDoc } from "../firebase";
import { saveSwahiliWorkbook } from "../services/swahiliWorkbookService";
import { A2_B1_WORKBOOK_TABS_WITH_GRAMMAR } from "./StandardWorkbookComponents";
import { SWAHILI_DAY_ONE } from "../data/swahili/dayOne";
import { GrammarSelfCheck } from "./MgahawaniGrammarPractice";
import SwahiliDictionary from "./SwahiliDictionary";
import SwahiliWorkbookRadio from "./SwahiliWorkbookRadio";
import SwahiliTeacherDayOne from "./SwahiliTeacherDayOne";
import SwahiliCourseOverview from "./SwahiliCourseOverview";
import { useSwahiliWorkbookTab, SwahiliWorkbookNavigation, SwahiliLessonTabs } from "./SwahiliWorkbookNavigation";
import SwahiliReviewDraft, { SwahiliFinalSubmit, useSwahiliReviewDraft } from "./SwahiliReviewDraft";
import { getCurrentSwahiliReview } from "../utils/swahiliWorkbookReview";
import { normalizeCourseLevel } from "../utils/levelAccess";
import { canSubmitSwahiliWorkbook } from "../utils/campusProgram";
import { A1StudyGrammar, A1StudyReading } from "./SwahiliA1StudySupport";
import "./SwahiliCourseBook.css";

const baseTabs = A2_B1_WORKBOOK_TABS_WITH_GRAMMAR.map((tab) =>
  tab.key === "submit" ? { ...tab, label: "Review & Submit" } : tab);
const TAB_DESCRIPTIONS = {
  references: "Hiari",
  grammar: "Matamshi",
  sprechen: "Kuzungumza",
  schreiben: "Kuandika",
  lesen: "Kusoma",
  hoeren: "Kusikiliza",
  submit: "Wasilisha",
};
const EMPTY_WRITING = { vowels: "", syllables: "", words: "" };

export const getMissingSwahiliDayOneWork = ({ writing, readingAnswers }) => {
  const missing = [];
  if (!String(writing?.vowels || "").trim()) missing.push("Teil 2 · Vokali");
  if (!String(writing?.syllables || "").trim()) missing.push("Teil 2 · Silabi");
  if (!String(writing?.words || "").trim()) missing.push("Teil 2 · Maneno");
  if (!SWAHILI_DAY_ONE.reading.every((question) => Boolean(readingAnswers?.[question.id]))) {
    missing.push("Teil 3 · Kusoma");
  }
  // Teil 1 is teacher-led; the recorded Teil 4 remains optional.
  return missing;
};

function DayOneContent({
  activeTab,
  writing,
  setWriting,
  readingAnswers,
  setReadingAnswers,
  listeningAnswers,
  setListeningAnswers,
  user,
  canSubmit,
  submitting,
  submissionResult,
  submitWork,
  draft,
  previouslySubmitted,
  teacherReview,
}) {
  const lesson = SWAHILI_DAY_ONE;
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
      const response = await fetch("/api/course-media/swahili/a1/day-1/audio-url", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (!response.ok || !result?.url) throw new Error(result?.error || "Could not load the listening recording.");
      setAudio({ url: result.url, loading: false, error: "" });
    } catch (error) {
      setAudio(current => ({ ...current, loading: false, error: error.message || "Could not load the listening recording." }));
    }
  }

  const changeWriting = (field, value) => setWriting((prior) => ({ ...prior, [field]: value }));

  if (activeTab === "references") return (
    <section className="swahili-book__card swahili-book__activity" aria-label="Music">
      <h2>Music · Muziki wa Somo la 1</h2>
      <p>Wimbo wa alfabeti na matamshi utaongezwa hapa mara tu utakapopakiwa. Sehemu hii ni ya hiari.</p>
      <p className="swahili-book__note">While you wait for the song, try clapping once per syllable in <strong>ma-ma</strong>, <strong>ki-ti</strong> and <strong>cha-ku-la</strong>.</p>
    </section>
  );

  if (activeTab === "grammar") return (
    <section className="swahili-book__card swahili-book__activity" aria-label="Grammar">
      <div>
        <h2>Grammar · Sarufi na matamshi</h2>
        <p className="swahili-book__prompt">{lesson.objective}</p>
      </div>
      <div>
        <h2>Vokali tano · A E I O U</h2>
        <p>Sikiliza, rudia, na linganisha vokali na maneno. Give each vowel its own clear sound. Keep the vowel in kiti short and steady.</p>
        <div className="swahili-book__grid">
          {lesson.vowels.map((item) => (
            <div className="swahili-book__tile" key={item.letter}>
              <div className="swahili-book__letter">{item.letter}</div>
              <strong>{item.word}</strong>
              <div className="swahili-book__small">{item.meaning}</div>
            </div>
          ))}
        </div>
      </div>
      <div>
        <GrammarSelfCheck questionId="day-one-vowels" item={{
          question: "Which vowel do you hear in both syllables of kiti?", options: ["A", "I", "U"], answer: 1,
          why: "Ki-ti contains i in both syllables.",
        }} />
        <h2>Silabi · Kuunganisha konsonanti na vokali</h2>
        <p>Join a consonant and a vowel to make a syllable. Change the vowel to make a new syllable: b + a gives ba, and b + e gives be. Say each syllable in one beat.</p>
        <div className="swahili-book__grid">
          {lesson.syllables.map((item) => (
            <div className="swahili-book__tile" key={item.stem}>
              <strong>{item.stem}</strong>
              <p>{item.forms}</p>
            </div>
          ))}
        </div>
      </div>
      <div>
        <h2>Miunganiko ya herufi</h2>
        <p>Read ch in chai, sh in shule and ny in nyanya together as single sounds. In ng’ombe the apostrophe marks ng’ as the sound at the end of English “sing”.</p>
        <GrammarSelfCheck questionId="day-one-combination" item={{
          question: "Which two letters work together at the start of shule?", options: ["ch", "ny", "sh"], answer: 2,
          why: "Shule begins with sh. Say shu-le in two beats.",
        }} />
        <div className="swahili-book__grid">
          {lesson.combinations.map((item) => (
            <div className="swahili-book__tile" key={item.letters}>
              <strong>{item.letters}</strong> · {item.word}
              <div className="swahili-book__small">{item.meaning}</div>
            </div>
          ))}
        </div>
      </div>
      <div>
        <h2>Mkazo wa neno</h2>
        <p>Kwa kawaida, mkazo huwa kwenye silabi ya pili kutoka mwisho. Silabi yenye herufi kubwa ina mkazo.</p>
        <p><strong>{lesson.stress.join(" · ")}</strong></p>
        <GrammarSelfCheck questionId="day-one-stress" item={{
          question: "Which syllable takes the stress in chakula?", options: ["cha", "ku", "la"], answer: 1,
          why: "Ku is the second-to-last syllable in cha-ku-la.",
        }} />
      </div>
      <A1StudyGrammar day={1} />
      <p className="swahili-book__note">Mwalimu asome tofauti za sauti: ng / ng’ · s / sh · t / th.</p>
      <details>
        <summary>Msamiati wa Somo la 1 · Day 1 vocabulary</summary>
        <SwahiliDictionary />
      </details>
    </section>
  );

  if (activeTab === "sprechen") return (
    <section className="swahili-book__card swahili-book__activity" aria-label="Teil 1">
      <h2>Teil 1 · Kuzungumza (Speaking)</h2>
      <p><strong>Rudia baada ya mwalimu.</strong> Tamka polepole, kisha jaribu bila kusoma.</p>
      <ol>
        <li>A · E · I · O · U, halafu U · O · I · E · A.</li>
        <li>ba · be · bi · bo · bu.</li>
        <li>cha · che · chi · cho · chu.</li>
        <li>MA-ma · ra-FI-ki · mwa-LI-mu.</li>
        <li>chai · shule · nyanya · ng’ombe.</li>
      </ol>
      <h3>Mazoezi ya jozi · Partner practice</h3>
      <p>Choose a word from the list and say it aloud. Your partner repeats it, claps once per syllable and says which syllable is stressed. Switch roles after three words.</p>
      <p><strong>Example:</strong> A says <em>shule</em>. B repeats <em>SHU-le</em> and claps twice.</p>
    </section>
  );

  if (activeTab === "schreiben") return (
    <section className="swahili-book__card swahili-book__activity" aria-label="Teil 2">
      <h2>Teil 2 · Kuandika (Writing)</h2>
      <p>Write the five vowels in order, form one syllable with B and each vowel, then write any three whole Kiswahili words from this lesson. Separate each answer with a comma.</p>
      <div className="swahili-book__form">
        <label htmlFor="swahili-vowels">1. Vokali tano
          <input id="swahili-vowels" value={writing.vowels} onChange={(e) => changeWriting("vowels", e.target.value)} placeholder="Five vowels" />
        </label>
        <label htmlFor="swahili-syllables">2. Silabi za B
          <input id="swahili-syllables" value={writing.syllables} onChange={(e) => changeWriting("syllables", e.target.value)} placeholder="Five B syllables" />
        </label>
        <label htmlFor="swahili-words">3. Maneno matatu
          <textarea id="swahili-words" rows={3} value={writing.words} onChange={(e) => changeWriting("words", e.target.value)} placeholder="Three words from this lesson" />
        </label>
      </div>
      <p className="swahili-book__note">Open Review & Submit to check your answers and save a draft before submitting.</p>
    </section>
  );

  if (activeTab === "lesen") return (
    <section className="swahili-book__card swahili-book__activity" aria-label="Teil 3">
      <h2>Teil 3 · Kusoma (Reading)</h2>
      <p>Read the two short sentences and the word cards. Then answer the four questions.</p>
      <blockquote className="swahili-book__tile">
        Mama ana mtoto. Mtoto anaona kiti na kuku.
      </blockquote>
      <div className="swahili-book__grid">
        {lesson.vowels.map((item) => (
          <div className="swahili-book__tile" key={item.word}>
            <strong>{item.word}</strong>
            <div className="swahili-book__small">{item.meaning}</div>
          </div>
        ))}
      </div>
      <div className="swahili-book__quiz">
        {lesson.reading.map((item, index) => (
          <div className="swahili-book__exercise" key={item.id}>
            <fieldset>
              <legend>{index + 1}. {item.question}</legend>
              <div className="swahili-book__choices">
                {item.choices.map((choice) => (
                  <label className="swahili-book__choice" key={choice}>
                    <input type="radio" name={"swahili-reading-" + item.id}
                      checked={readingAnswers[item.id] === choice}
                      onChange={() => { setReadingAnswers((prior) => ({ ...prior, [item.id]: choice })); }} />
                    {choice}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        ))}
      </div>
      <A1StudyReading day={1} />
    </section>
  );

  if (activeTab === "hoeren") return (
    <section className="swahili-book__card swahili-book__activity" aria-label="Teil 4">
      <h2>Teil 4 · Kusikiliza (Listening)</h2>
      <p>Sikiliza mazungumzo mara mbili, kisha chagua jibu sahihi kwa kila swali.</p>
      <p className="swahili-book__note">Listen twice and select one answer per question. This activity is optional.</p>
      <button type="button" className="swahili-book__button swahili-book__button--soft"
        onClick={loadListeningAudio} disabled={audio.loading}>
        {audio.loading ? "Inapakia sauti…" : audio.url ? "Pakia sauti tena · Refresh audio" : "Sikiliza sauti · Load audio"}
      </button>
      {audio.url && <audio controls preload="none" src={audio.url} aria-label="Day 1 Swahili listening recording" />}
      {audio.error && <p className="swahili-book__error" role="alert">{audio.error}</p>}
      <div className="swahili-book__quiz" lang="sw">
        {lesson.listening.map(({ id, question, choices }, index) => (
          <fieldset className="swahili-book__exercise" key={id}>
            <legend>{index + 1}. {question}</legend>
            <div className="swahili-book__choices">
              {choices.map(choice => (
                <label className="swahili-book__choice" key={choice}>
                  <input type="radio" name={`day-one-listening-${id}`} checked={listeningAnswers[id] === choice}
                    onChange={() => setListeningAnswers(current => ({ ...current, [id]: choice }))} />
                  {choice}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
    </section>
  );

  const missing = getMissingSwahiliDayOneWork({ writing, readingAnswers });
  const isReady = missing.length === 0;
  return (
    <section className="swahili-book__card swahili-book__activity" aria-label="Review & Submit">
      <h2>Review &amp; Submit · Somo la 1</h2>
      <p>Kagua majibu yako kabla ya kuwasilisha. Teil 1 ni mazoezi ya darasani. Teil 4 ni ya hiari.</p>
      <SwahiliReviewDraft writing={{ Vokali: writing.vowels, Silabi: writing.syllables, Maneno: writing.words }} questions={lesson.reading} reading={readingAnswers}
        listening={listeningAnswers} listeningQuestions={lesson.listening} draft={canSubmit ? draft : null} />
      {missing.length ? <p className="swahili-book__note" role="status">Kamilisha kwanza: {missing.join(" · ")}</p> : null}
      {!canSubmit ? (
        <p className="swahili-book__note">Ingia kwenye akaunti yako ya Falowen ya Kiswahili na ufungue Campus ili kuwasilisha. This public preview cannot submit work. <Link to="/login">Ingia</Link></p>
      ) : (
        <>
          <SwahiliFinalSubmit disabled={!isReady || submitting || !db || submissionResult?.type === "success"} onSubmit={submitWork}>
            {submitting ? "Inahifadhi..." : previouslySubmitted ? "Wasilisha tena" : "Wasilisha kazi"}
          </SwahiliFinalSubmit>
          {submissionResult?.type === "success" ? (
            <p className="swahili-book__feedback" role="status">Kazi imehifadhiwa kwenye akaunti yako ya Falowen. Inasubiri kusahihishwa.</p>
          ) : null}
          {submissionResult?.type === "error" ? <p className="swahili-book__error" role="alert">{submissionResult.message}</p> : null}
          {teacherReview && <div className="swahili-book__tile" role="status">
            <strong>Maoni ya mwalimu · Teacher feedback</strong>
            <p>{teacherReview.status === "needs_revision" ? "Needs revision" : "Reviewed"}</p>
            {teacherReview.feedback && <p>{teacherReview.feedback}</p>}
          </div>}
          <p className="swahili-book__note">Kazi hii inahifadhiwa kwenye akaunti yako. Mwalimu anaweza kukagua na kutoa maoni; hakuna alama za moja kwa moja.</p>
        </>
      )}
    </section>
  );
}

export default function SwahiliCourseBook({ day = null, basePath = "/swahili", preview = false, testingLevel = "" }) {
  const { user, studentProfile } = useAuth();
  const location = useLocation();
  const role = String(studentProfile?.role || "").toLowerCase();
  const isTeacher = ["admin", "staff", "tutor"].includes(role) || studentProfile?.isTutor === true;
  const teacherView = day === 1 && new URLSearchParams(location.search).get("teacher") === "1";
  const TABS = preview ? baseTabs : [...baseTabs,{key:"game",label:"Game"}];
  const [activeTab, setActiveTab] = useSwahiliWorkbookTab(TABS);
  const [writing, setWriting] = useState(EMPTY_WRITING);
  const [readingAnswers, setReadingAnswers] = useState({});
  const [listeningAnswers, setListeningAnswers] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submissionResult, setSubmissionResult] = useState(null);
  const [previouslySubmitted, setPreviouslySubmitted] = useState(false);
  const [teacherReview, setTeacherReview] = useState(null);
  const [submissionVersion, setSubmissionVersion] = useState(0);
  const lesson = SWAHILI_DAY_ONE;
  const canSubmit = canSubmitSwahiliWorkbook({ user, studentProfile, preview });
  const restoreDraft = useCallback((saved) => {
    if (saved.writing) setWriting(saved.writing);
    if (saved.readingAnswers) setReadingAnswers(saved.readingAnswers);
    if (saved.listeningAnswers) setListeningAnswers(saved.listeningAnswers);
  }, []);
  const draft = useSwahiliReviewDraft(canSubmit ? user?.uid : null, day,
    { writing, readingAnswers, listeningAnswers }, restoreDraft);


  useEffect(() => {
    setTeacherReview(null);
    if (day !== 1 || activeTab !== "submit" || !canSubmit || !db) return undefined;
    let active = true;
    Promise.allSettled([
      getDoc(doc(db, "users", user.uid, "swahiliLessons", "day-1")),
      getDoc(doc(db, "swahiliTeacherReviews", user.uid)),
    ]).then(([work, feedback]) => {
      if (!active) return;
      const submission = work.status === "fulfilled" && work.value.exists() ? work.value : null;
      const review = feedback.status === "fulfilled" && feedback.value.exists() ? feedback.value.data() : null;
      const previous = submission?.data();
      if (previous) {
        setWriting(current => Object.values(current).some(Boolean) ? current : previous.writing || current);
        setReadingAnswers(current => Object.keys(current).length ? current : previous.readingAnswers || current);
        setListeningAnswers(current => Object.keys(current).length ? current : previous.listeningAnswers || current);
      }
      setPreviouslySubmitted(Boolean(submission));
      setTeacherReview(getCurrentSwahiliReview(submission?.data(), review));
    });
    return () => { active = false; };
  }, [activeTab, day, user?.uid, canSubmit, submissionVersion]);

  const submitWork = async () => {
    if (!canSubmit || !db || submitting) return;
    if (getMissingSwahiliDayOneWork({ writing, readingAnswers }).length) return;
    setSubmitting(true);
    setSubmissionResult(null);
    try {
      await saveSwahiliWorkbook(user, {
        userId: user.uid,
        studentId: user.uid,
        program: "swahili",
        level: "beginner",
        day: 1,
        lessonId: "swahili-day-1",
        title: lesson.title,
        status: "submitted",
        writing: { ...writing },
        readingAnswers: { ...readingAnswers },
        listeningAnswers: { ...listeningAnswers },
        listeningTeacherLed: false,
        studentName: studentProfile?.name || studentProfile?.displayName || user?.displayName || "",
        studentEmail: user?.email || "",
        
      });
      setPreviouslySubmitted(true);
      setTeacherReview(null);
      setSubmissionVersion((version) => version + 1);
      setSubmissionResult({ type: "success" });
    } catch (error) {
      setSubmissionResult({ type: "error", message: "Imeshindikana kuhifadhi kazi. Kagua muunganisho wako na ujaribu tena." });
    } finally {
      setSubmitting(false);
    }
  };

  if (!day) {
    const assignedLevel = studentProfile?.program === "swahili"
      ? normalizeCourseLevel(studentProfile.level) || normalizeCourseLevel(studentProfile.className)
      : "";
    return <SwahiliCourseOverview basePath={basePath} preview={preview} uid={user?.uid} assignedLevel={assignedLevel} testingLevel={testingLevel} />;
  }

  if (teacherView) {
    return isTeacher
      ? <SwahiliTeacherDayOne basePath={basePath} />
      : <main className="swahili-book"><p className="swahili-book__note">Teacher access required. <Link to={basePath + "/day-1"}>Return to Day 1</Link></p></main>;
  }

  return (
    <SwahiliWorkbookRadio lesson={lesson} preview={preview}>
    <main className="swahili-book swahili-book--workbook" lang="sw" data-swahili-course-book="true">
      <div className="swahili-book__top">
        <div className="swahili-book__brand">Falowen · Kiswahili</div>
        <Link className="swahili-book__link" to={preview ? basePath : "/campus/course"}>← Rudi kwenye kitabu cha kozi</Link>
      </div>
      <header className="swahili-book__hero">
        <p className="swahili-book__eyebrow">KISWAHILI · KIWANGO CHA MWANZO</p>
        <h1>{lesson.chapter} · {lesson.title}</h1>
        <p>{lesson.objective}</p>
        <div className="swahili-book__meta">
          <span>Somo la 1</span><span>Alfabeti na matamshi</span><span>Music · Grammar · Teil 1–4 · Submit</span>
        </div>
      </header>
      {isTeacher && <p className="swahili-book__spaced"><Link className="swahili-book__button swahili-book__button--soft" to={basePath + "/day-1?teacher=1"}>Teacher slides & marking</Link></p>}
      <div className="swahili-book__workbook-nav">
        <SwahiliLessonTabs activeTab={activeTab} onChange={setActiveTab} tabs={TABS} level="A1" day={1} preview={preview} ariaLabel="Kiswahili Day 1 workbook sections"/>
      </div>
      <div role="tabpanel" tabIndex={-1} aria-label={TABS.find((tab) => tab.key === activeTab)?.label}>
        {activeTab === "game" ? <SwahiliCourseGame level="A1" day={1} uid={user?.uid}/> : <DayOneContent
          activeTab={activeTab} writing={writing} setWriting={(updater) => { setWriting(updater); setSubmissionResult(null); }}
          readingAnswers={readingAnswers} setReadingAnswers={(updater) => { setReadingAnswers(updater); setSubmissionResult(null); }}
          listeningAnswers={listeningAnswers} setListeningAnswers={(updater) => { setListeningAnswers(updater); setSubmissionResult(null); }}
          user={user} canSubmit={canSubmit} submitting={submitting} submissionResult={submissionResult}
          submitWork={submitWork} draft={draft} previouslySubmitted={previouslySubmitted} teacherReview={teacherReview} />}
      </div>
      <p className="swahili-book__muted swahili-book__spaced">Mazoezi haya ni ya kiwango cha mwanzo. {preview ? "Huu ni mfano wa kitabu cha kozi." : ""}</p>
      {canSubmit && ["schreiben", "lesen", "hoeren"].includes(activeTab) && (
        <button type="button" className="swahili-book__button" onClick={() => { draft.saveDraft(); setActiveTab("submit"); }}>
          Save &amp; Review
        </button>
      )}
      <SwahiliWorkbookNavigation tabs={TABS} activeTab={activeTab} onChange={setActiveTab} />
    </main>
    </SwahiliWorkbookRadio>
  );
}
