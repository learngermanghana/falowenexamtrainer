import React, { useState } from "react";
import { Link } from "react-router-dom";
import { WorkbookTabNav } from "./StandardWorkbookComponents";
import { SWAHILI_B1_WORKBOOK_TABS, useSwahiliWorkbookTab, SwahiliWorkbookNavigation } from "./SwahiliWorkbookNavigation";
import { ReadingExamFrame, ReadingExamDocument } from "./ReadingExamLayout";
import { SWAHILI_CURRICULUM } from "../data/swahili/curriculumRegistry";
import drafts from "../data/swahili/b1WorkbookDrafts.json";
import "./SwahiliCourseBook.css";

const tabs = [{key:"overview", label:"Mada na malengo"}, ...SWAHILI_B1_WORKBOOK_TABS];
const words = value => String(value || "").trim().split(/\s+/).filter(Boolean).length;
export default function SwahiliB1DraftWorkbook({day}) {
  const lesson = drafts[day];
  const metadata = SWAHILI_CURRICULUM.B1.find(item => item.day === day);
  const [activeTab, selectTab] = useSwahiliWorkbookTab(tabs);
  const [writing, setWriting] = useState("");
  const [reading, setReading] = useState({});
  const [listening, setListening] = useState({});
  if (!lesson || !metadata) return <p>Somo halipatikani.</p>;
  const completeReading = lesson.readingQuestions.every(q=>reading[q.id]?.trim());
  const completeListening = lesson.listening.questions.every(q=>listening[q.id]?.trim());
  const questionFields = (questions, values, setter) => questions.map((q,i)=><label key={q.id} className="swahili-book__exercise">{i+1}. {q.prompt}<textarea rows={2} value={values[q.id]||""} onChange={e=>setter(old=>({...old,[q.id]:e.target.value}))}/></label>);
  return <main className="swahili-book swahili-book--workbook swahili-b1-study" lang="sw">
    <Link to="/campus/course">← Kitabu cha kozi</Link>
    <header className="swahili-book__hero"><p>Kiswahili B1 · Somo la {day} · {metadata.chapter}</p><h1>{metadata.title}</h1><p>{metadata.objective}</p><p role="status">Rasimu ya mkufunzi · Tutor review only. Official submissions and recorded listening are not yet available. Practice answers are kept only while this page is open.</p></header>
    <WorkbookTabNav activeTab={activeTab} onChange={selectTab} tabs={tabs} ariaLabel={`Kiswahili B1 Somo la ${day}`} renderLegacyGrammarPanel={false}/>
    <section className="swahili-book__card swahili-b1-study__panel" role="tabpanel" tabIndex={-1} aria-label={tabs.find(t=>t.key===activeTab)?.label}>
      {activeTab==="overview"&&<><h2>Malengo</h2><p>{metadata.objective}</p><p>Jifunze kueleza hoja kwa sentensi zilizounganishwa, kutumia sarufi katika muktadha na kuelewa taarifa kuu za somo.</p><p><strong>Sarufi:</strong> {metadata.grammar}</p></>}
      {activeTab==="grammar"&&<><h2>Msamiati</h2><div className="swahili-book__grid">{lesson.vocab.map(([term,meaning])=><article className="swahili-book__tile" key={term}><strong>{term}</strong><p lang="en">{meaning}</p></article>)}</div><section className="swahili-b1-study__section"><h2>{lesson.grammar.title}</h2><p>{lesson.grammar.explanation}</p><ul>{lesson.grammar.examples.map(example=><li key={example}>{example}</li>)}</ul><p><strong>Jizoeze:</strong> {lesson.grammar.practice}</p><details><summary>Jibu la mfano la zoezi</summary>{lesson.grammar.model}</details></section></>}
      {activeTab==="sprechen"&&<><h2>Kuzungumza</h2><h3>{lesson.speaking.question}</h3><ul>{lesson.speaking.ideas.map(idea=><li key={idea}>{idea}</li>)}</ul><p>Jitayarishe kwa dakika 3, zungumza kwa dakika {lesson.speaking.minutes}, kisha jadili na mkufunzi. Toa sababu na mfano.</p><p>Misemo: Kwa maoni yangu … · Kwa sababu … · Kwa mfano … · Hata hivyo … · Kwa hiyo …</p></>}
      {activeTab==="schreiben"&&<><h2>Kuandika</h2><p>{lesson.writing.prompt}</p><p>Eleza mada au sababu ya kuandika. Panga maelezo kwa aya, toa sababu au mfano, kisha malizia kwa hitimisho au ombi linalofaa.</p><label>Jibu lako<textarea rows={9} value={writing} onChange={e=>setWriting(e.target.value)}/></label><p aria-live="polite">Maneno: {words(writing)} · Lengo: {lesson.writing.target}</p></>}
      {activeTab==="lesen"&&<><ReadingExamFrame level="B1" language="sw" title={lesson.readingTitle} format="Jibu kwa sentensi fupi"><ReadingExamDocument label="Maandishi"><p>{lesson.reading}</p></ReadingExamDocument></ReadingExamFrame><h3>Maswali 5 ya ufahamu</h3>{questionFields(lesson.readingQuestions,reading,setReading)}</>}
      {activeTab==="hoeren"&&<><h2>Kusikiliza · Rasimu</h2><p>Sauti bado haijarekodiwa. Mkufunzi anaweza kusoma mazungumzo kwa mazoezi ya darasani; si mtihani rasmi.</p><details><summary>Hati ya kurekodi · Kwa mkufunzi</summary>{lesson.listening.script.map((line,i)=><p key={i}>{line}</p>)}</details><h3>Maswali ya mazoezi</h3>{questionFields(lesson.listening.questions,listening,setListening)}</>}
      {activeTab==="submit"&&<><h2>Kagua kazi</h2><p>Rasimu hii ni ya mazoezi tu. Hakuna kazi rasmi inayowasilishwa kabla ya kuidhinishwa.</p><ul><li>Kusoma: {completeReading?"Imekamilika":"Haijakamilika"}</li><li>Kusikiliza kwa mazoezi: {completeListening?"Imekamilika":"Haijakamilika"}</li><li>Kuandika: {words(writing) >= lesson.writing.minWords?"Rasimu imefikia kiwango cha chini":"Andika angalau maneno 80"}.</li><li>Kuzungumza: mkufunzi aangalie utendaji wa mdomo.</li></ul><h3>Majibu ya kusoma</h3>{lesson.readingQuestions.map(q=><p key={q.id}><strong>{q.prompt}</strong> {reading[q.id]||"—"}</p>)}<h3>Majibu ya kusikiliza (mazoezi)</h3>{lesson.listening.questions.map(q=><p key={q.id}><strong>{q.prompt}</strong> {listening[q.id]||"—"}</p>)}<h3>Maandishi yako</h3><p style={{whiteSpace:"pre-wrap"}}>{writing||"—"}</p><button type="button" disabled>Wasilisha kwa mkufunzi · Haijafunguliwa</button></>}
    </section>
    <SwahiliWorkbookNavigation tabs={tabs} activeTab={activeTab} onChange={selectTab}/>
    <nav aria-label="Sura nyingine" className="swahili-workbook-actions">{day>1&&<Link to={`/campus/course/swahili/b1/day-${day-1}`}>← Somo la {day-1}</Link>}{day<18&&<Link to={`/campus/course/swahili/b1/day-${day+1}`}>Somo la {day+1} →</Link>}</nav>
  </main>;
}
