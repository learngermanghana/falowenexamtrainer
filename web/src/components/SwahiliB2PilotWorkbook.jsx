import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { db, doc, getDoc } from "../firebase";
import { SWAHILI_B2_CURRICULUM, SWAHILI_B2_PILOT as lesson } from "../data/swahili/b2Curriculum";
import { saveSwahiliWorkbook } from "../services/swahiliWorkbookService";
import { getCurrentSwahiliReview } from "../utils/swahiliWorkbookReview";
import "./SwahiliCourseBook.css";

const tabs = [["overview","Mada"],["vocabulary","Msamiati"],["grammar","Sarufi"],["reading","Kusoma"],["speaking","Kuzungumza"],["writing","Kuandika"],["review","Marudio"],["submit","Kazi"]];
const empty = () => ({essay:"",reading:{}});
const wordCount = value => String(value || "").trim().split(/\s+/).filter(Boolean).length;
export const isB2PilotComplete = draft => wordCount(draft.essay) >= 80 && lesson.questions.every(([id])=>String(draft.reading[id]||"").trim());
export default function SwahiliB2PilotWorkbook() {
  const {user} = useAuth();
  const location = useLocation();
  // Tutor validation is pending. Preview access never grants official submission rights.\n  const canSubmit = false;
  const uid = user?.uid;
  const key = uid ? "swahili-b2-day-1:practice:v1:"+uid : "";
  const [tab,setTab] = useState(new URLSearchParams(location.search).get("view")==="submit"?"submit":"overview");
  const [draft,setDraft] = useState(empty);
  const [review,setReview] = useState(null);
  const [submitted,setSubmitted] = useState(false);
  const [loading,setLoading] = useState(canSubmit);
  const [saving,setSaving] = useState(false);
  const [notice,setNotice] = useState("");
  const [storageNotice,setStorageNotice] = useState("");
  const [confirmed,setConfirmed] = useState(false);
  const lock = useRef(false);
  useEffect(()=>{
    let active=true;
    setDraft(empty()); setReview(null); setSubmitted(false); setConfirmed(false); setNotice(""); setLoading(canSubmit);
    let local=null;
    try {if(key)local=JSON.parse(sessionStorage.getItem(key)||"null");}catch{}
    if (!canSubmit || !db) {
      if (local && typeof local.essay === "string" && local.reading && typeof local.reading === "object" && !Array.isArray(local.reading)) setDraft({essay:local.essay,reading:Object.fromEntries(lesson.questions.map(([id])=>[id,typeof local.reading[id]==="string"?local.reading[id]:""]))});
      setLoading(false);return;
    }
    Promise.all([getDoc(doc(db,"users",uid,"swahiliLessons","b2-day-1")),getDoc(doc(db,"swahiliTeacherReviews",uid+"_b2-day-1"))]).then(([work,mark])=>{
      if(!active)return;
      const saved=work.data();
      setDraft({essay:typeof local?.essay==="string"?local.essay:saved?.writing?.essay||"",reading:{...saved?.readingAnswers,...local?.reading}});
      setSubmitted(work.exists());setReview(getCurrentSwahiliReview(saved,mark.data()));
    }).catch(()=>{if(active){setNotice("Kazi ya awali haikuweza kupakiwa. Fungua ukurasa tena kabla ya kuwasilisha.");}}).finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[key,uid,canSubmit]);
  function update(next) {
    setDraft(next);setConfirmed(false);
    if(key)try{sessionStorage.setItem(key,JSON.stringify(next));setStorageNotice("Rasimu imehifadhiwa katika kivinjari hiki.");}catch{setStorageNotice("Rasimu haikuweza kuhifadhiwa.");}
  }
  async function submit() {
    if(!canSubmit||loading||lock.current||!confirmed||!isB2PilotComplete(draft)||notice.startsWith("Kazi ya awali"))return;
    lock.current=true;setSaving(true);setNotice("");
    try{
      await saveSwahiliWorkbook(user,{program:"swahili",level:"B2",day:1,lessonId:"swahili-b2-day-1",title:SWAHILI_B2_CURRICULUM[0].title,writing:{essay:draft.essay.trim()},readingAnswers:draft.reading,listeningAnswers:{}});
      setSubmitted(true);setReview(null);setConfirmed(false);setNotice("Kazi imewasilishwa kwa mkufunzi.");
      try{sessionStorage.removeItem(key);}catch{}
    }catch(error){setNotice(error.message||"Imeshindikana kuwasilisha kazi. Jaribu tena.");}
    finally{lock.current=false;setSaving(false);}
  }
  return <main className="swahili-book" lang="sw">
    <Link to="/campus/course">← Kitabu cha kozi</Link>
    <h1>B2 · Sura 1.1 — {SWAHILI_B2_CURRICULUM[0].title}</h1>
    <p>Ujuzi mkuu: Kusoma · Moduli 1 · Kazi inayokaguliwa na mkufunzi</p>
    <nav aria-label="Sehemu za somo" className="swahili-book__grid">{tabs.map(([id,label])=><button type="button" key={id} aria-pressed={tab===id} className="swahili-book__button swahili-book__button--soft" onClick={()=>setTab(id)}>{label}</button>)}</nav>
    <section className="swahili-book__card swahili-book__activity">
      {tab==="overview"&&<><h2>Malengo ya somo</h2><ul>{lesson.goals.map(goal=><li key={goal}>{goal}</li>)}</ul><p>Jifunze msamiati na sarufi, soma makala, jibu maswali, jadili na mkufunzi, kisha andika pendekezo.</p></>}
      {tab==="vocabulary"&&<><h2>Msamiati wa B2</h2><div className="swahili-book__grid">{lesson.vocab.map(([term,meaning,example])=><article className="swahili-book__tile" key={term}><strong>{term}</strong><p lang="en">{meaning}</p><p>{example}</p></article>)}</div></>}
      {tab==="grammar"&&<><h2>Sarufi</h2>{lesson.grammar.map(g=><article key={g.title}><h3>{g.title}</h3><p>{g.explanation}</p><ul>{g.examples.map(e=><li key={e}>{e}</li>)}</ul><p><strong>Zoezi:</strong> {g.practice}</p><details><summary>Dokezo</summary>{g.hint}</details></article>)}</>}
      {tab==="reading"&&<><h2>{lesson.readingTitle}</h2>{lesson.reading.map(p=><p key={p}>{p}</p>)}<h3>Maswali ya ufahamu</h3>{lesson.questions.map(([id,q],i)=><label key={id} className="swahili-book__exercise">{i+1}. {q}<textarea rows={3} value={draft.reading[id]||""} disabled={loading||saving} onChange={e=>update({...draft,reading:{...draft.reading,[id]:e.target.value}})}/></label>)}</>}
      {tab==="speaking"&&<><h2>Kuzungumza</h2><p>{lesson.speaking.guide}</p><h3>{lesson.speaking.question}</h3><ul>{lesson.speaking.ideas.map(i=><li key={i}>{i}</li>)}</ul><p>Mazoezi haya yanaongozwa na mkufunzi; si alama ya mtihani wa kuzungumza.</p></>}
      {tab==="writing"&&<><h2>Kuandika pendekezo</h2><p>{lesson.writing.prompt}</p><h3>Misemo ya kukusaidia</h3><ul>{lesson.writing.guide.map(g=><li key={g}>{g}</li>)}</ul><label>Jibu lako<textarea rows={10} value={draft.essay} disabled={loading||saving} onChange={e=>update({...draft,essay:e.target.value})}/></label><p>Maneno: {wordCount(draft.essay)} · Lengo: 100–120</p></>}
      {tab==="review"&&<><h2>Marudio</h2><ul>{lesson.review.map(r=><li key={r}>{r}</li>)}</ul><p>Rudia sarufi na uangalie kama majibu yako yana ushahidi wa makala.</p></>}
      {tab==="submit"&&<><h2>Kagua na wasilisha kazi</h2><p>Majibu matano ya kusoma na pendekezo la maandishi yanahitajika. Kazi itakaguliwa na mkufunzi.</p>{lesson.questions.map(([id,q])=><div key={id}><strong>{q}</strong><p style={{whiteSpace:"pre-wrap"}}>{draft.reading[id]||"—"}</p></div>)}<h3>Pendekezo ({wordCount(draft.essay)} maneno)</h3><p style={{whiteSpace:"pre-wrap"}}>{draft.essay||"—"}</p>{review&&<div role="status"><strong>{review.status==="needs_revision"?"Marekebisho yanahitajika":"Kazi imekaguliwa"} · {review.score}/100</strong><p style={{whiteSpace:"pre-wrap"}}>{review.feedback}</p></div>}{!canSubmit?<p>Hili ni somo la ukaguzi wa mkufunzi. Uwasilishaji utafunguliwa baada ya maudhui kuidhinishwa.</p>:<><label><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> Nimekagua kazi yangu.</label><button type="button" className="swahili-book__button" disabled={loading||saving||!confirmed||!isB2PilotComplete(draft)||notice.startsWith("Kazi ya awali")} onClick={submit}>{saving?"Inawasilishwa…":submitted?"Wasilisha tena":"Wasilisha kazi"}</button><p>Angalau maneno 80 yanahitajika ili kuwasilisha; lengo ni 100–120.</p></>}</>}
      {storageNotice&&<p role="status">{storageNotice}</p>}{notice&&<p role="status">{notice}</p>}
    </section>
    <div className="swahili-book__grid">{tabs.findIndex(([id])=>id===tab)>0&&<button type="button" onClick={()=>setTab(tabs[tabs.findIndex(([id])=>id===tab)-1][0])}>← Iliyotangulia</button>}{tab!=="submit"&&<button type="button" onClick={()=>setTab(tabs[tabs.findIndex(([id])=>id===tab)+1][0])}>Inayofuata →</button>}</div>
  </main>;
}
