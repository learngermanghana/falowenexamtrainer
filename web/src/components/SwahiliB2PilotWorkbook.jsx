import React, { useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { SWAHILI_B2_PILOT } from "../data/swahili/b2Curriculum";
import lessons from "../data/swahili/b2GuidePreview.json";
import { SwahiliLessonTabs, SwahiliWorkbookNavigation, useSwahiliWorkbookTab } from "./SwahiliWorkbookNavigation";
import "./SwahiliCourseBook.css";

const root="/campus/course/swahili/b2";
const wordCount=value=>String(value||"").trim().split(/\s+/).filter(Boolean).length;
export const isB2PilotComplete=draft=>wordCount(draft.essay)>=80&&SWAHILI_B2_PILOT.questions.every(([id])=>String(draft.reading?.[id]||"").trim());
const ranges={1:[100,120],3:[150,180],5:[100,120],7:[180,200],9:[120,150],11:[200,220],13:[100,120],14:[120,150],15:[220,250],17:[100,120],18:[100,120],20:[100,120]};
const readingDays=[1,5,9,13,17], listeningDays=[2,6,10,14,18], speakingDays=[4,8,12,16,20], oralDays=[2,6,10];
const string=v=>typeof v==="string"?v:"";
const empty=()=>({readingAnswers:{},listeningAnswers:{},writing:{},oralNotes:"",savedAt:null});
export function getB2PracticeFields(day){
  if(day===19)return [{id:"argument",label:"A · Hoja",range:[220,250]},{id:"message",label:"B · Ujumbe rasmi",range:[100,120]}];
  if(day===20)return [{id:"minutes",label:"Kumbukumbu ya uamuzi",range:ranges[day]}];
  if([14,18].includes(day))return [{id:"summary",label:"Muhtasari",range:ranges[day]}];
  if(readingDays.includes(day)||[3,7,11,15].includes(day))return [{id:"essay",label:readingDays.includes(day)?"Maandishi ya kujibu":"Jibu lako",range:ranges[day]}];
  return [];
}
function restore(key,lesson){
  if(!key)return empty();
  try {
    const raw=JSON.parse(sessionStorage.getItem(key)||"null");
    if(!raw)return empty();
    const draft=empty();
    for(const question of lesson.questions){
      const bucket=lesson.skill==="Kusikiliza"?"listeningAnswers":"readingAnswers";
      draft[bucket][question.id]=string(raw[bucket]?.[question.id]??(bucket==="readingAnswers"?raw.reading?.[question.id]:undefined));
    }
    for(const field of getB2PracticeFields(lesson.day))draft.writing[field.id]=string(raw.writing?.[field.id]??(field.id==="essay"?raw.essay:undefined));
    draft.oralNotes=string(raw.oralNotes);
    draft.savedAt=typeof raw.savedAt==="number"&&Number.isFinite(raw.savedAt)?raw.savedAt:null;
    return draft;
  }catch{return empty();}
}
function Source({lesson}){
  if(lesson.stimulus.type==="audio")return <div role="status"><h3>{lesson.stimulus.title}</h3><p>Sauti iliyoidhinishwa bado haipatikani. Mkufunzi anaweza kusoma kifungu mara mbili darasani. Nakala ya kusikiliza haionyeshwi hapa.</p></div>;
  return <><h3>{lesson.stimulus.title}</h3><div style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",lineHeight:1.7}}>{lesson.stimulus.text}</div></>;
}
function PracticeWorkbook({lesson,uid}){
  const navigate=useNavigate();
  const day=lesson.day,isReading=readingDays.includes(day),isListening=listeningDays.includes(day),isSpeaking=speakingDays.includes(day),isOral=oralDays.includes(day);
  const fields=getB2PracticeFields(day),bucket=isListening?"listeningAnswers":"readingAnswers";
  const key=uid?lesson.lessonId+":practice:v1:"+uid:"";
  const tabs=[{key:"references",label:"Mada na malengo"},{key:"grammar",label:"Sarufi"},{key:"vocabulary",label:"Msamiati"},...(isReading?[{key:"lesen",label:"Kusoma"}]:[]),...(isListening?[{key:"hoeren",label:"Kusikiliza"}]:[]),...(isSpeaking||isOral?[{key:"sprechen",label:"Kuzungumza"}]:[]),...(fields.length?[{key:"schreiben",label:"Kuandika"}]:[]),{key:"submit",label:"Kagua kazi"}];
  const [tab,selectTab]=useSwahiliWorkbookTab(tabs);
  const [draft,setDraft]=useState(()=>restore(key,lesson));
  const [notice,setNotice]=useState("");
  const [hideGloss,setHideGloss]=useState(false);
  function update(next){
    const saved={...next,savedAt:Date.now()};setDraft(saved);
    try{if(!key)throw Error("No account");sessionStorage.setItem(key,JSON.stringify(saved));setNotice("Rasimu imehifadhiwa katika kivinjari hiki.");}catch{setNotice("Rasimu haikuweza kuhifadhiwa katika kivinjari hiki.");}
  }
  const answerQuestions=()=>lesson.questions.map((q,i)=><label key={q.id} className="swahili-book__exercise">{i+1}. {q.prompt}<textarea rows={3} value={draft[bucket][q.id]||""} onChange={e=>update({...draft,[bucket]:{...draft[bucket],[q.id]:e.target.value}})}/></label>);
  const writingFields=()=>fields.map(field=><label key={field.id} className="swahili-book__exercise">{field.label}<textarea rows={10} value={draft.writing[field.id]||""} onChange={e=>update({...draft,writing:{...draft.writing,[field.id]:e.target.value}})}/><span>Maneno: {wordCount(draft.writing[field.id])} · Lengo: {field.range.join("–")}</span></label>);
  return <main className="swahili-book" lang="sw">
    <Link to="/campus/course">← Kitabu cha kozi</Link>
    <h1>B2 · Sura {lesson.chapter} — {lesson.title}</h1>
    <p>Ujuzi mkuu: {lesson.skill} · Moduli {Math.ceil(day/5)} · Mazoezi ya ukaguzi wa mkufunzi</p>
    <nav aria-label="Chagua sura ya B2"><label>Somo <select value={day} onChange={e=>{navigate(root+"/day-"+Number(e.target.value));}}>{lessons.map(l=><option key={l.day} value={l.day}>{l.chapter} · {l.title}</option>)}</select></label></nav>
    <SwahiliLessonTabs tabs={tabs} activeTab={tab} onChange={selectTab} ariaLabel="Sehemu za somo" level="B2" day={day} preview/>
    <section className="swahili-book__card swahili-book__activity" role="tabpanel" tabIndex={-1}>
      {tab==="references"&&<><h2>Malengo ya somo</h2><p lang="en">{lesson.goals}</p><h3>Kazi ya mazoezi</h3><p>{lesson.assignmentPrompt}</p>{lesson.checkpoint&&<p>Tathmini ya moduli {lesson.checkpoint} · bado haijafunguliwa.</p>}</>}
      {tab==="grammar"&&<><h2>Sarufi · {lesson.grammar.focus}</h2><p>{lesson.grammar.explanation}</p><p>Tumia sarufi hii katika kazi ya somo.</p></>}
      {tab==="vocabulary"&&<><h2>Msamiati na misemo · {lesson.vocab.length}</h2><button type="button" className="swahili-book__button swahili-book__button--soft" onClick={()=>setHideGloss(v=>!v)}>{hideGloss?"Onyesha tafsiri":"Ficha tafsiri"}</button><div className="swahili-book__grid">{lesson.vocab.map(v=><article key={v.term} className="swahili-book__tile"><strong>{v.term}</strong>{!hideGloss&&<p lang="en">{v.gloss}</p>}<p>{v.example}</p></article>)}</div><p lang="en">{lesson.vocabPractice}</p></>}
      {tab==="lesen"&&<><h2>Kusoma</h2><Source lesson={lesson}/><h3>Maswali ya ufahamu</h3>{answerQuestions()}</>}
      {tab==="hoeren"&&<><h2>Kusikiliza</h2><Source lesson={lesson}/><h3>Maswali ya ufahamu</h3>{answerQuestions()}</>}
      {tab==="sprechen"&&<><h2>Kuzungumza</h2>{isSpeaking&&<Source lesson={lesson}/>}<p>{lesson.assignmentPrompt}</p><p>Mazoezi ya mdomo yanahitaji mkufunzi au rekodi iliyoidhinishwa. Maelezo haya si ushahidi wa mtihani.</p><label>Vidokezo vya maandalizi<textarea rows={8} value={draft.oralNotes} onChange={e=>update({...draft,oralNotes:e.target.value})}/></label></>}
      {tab==="schreiben"&&<><h2>Kuandika</h2>{!isListening&&<Source lesson={lesson}/>}<p>{lesson.assignmentPrompt}</p>{writingFields()}</>}
      {tab==="submit"&&<><h2>Kagua kazi yako</h2><p>{lesson.assignmentPrompt}</p>{lesson.questions.map(q=><div key={q.id}><strong>{q.prompt}</strong><p style={{whiteSpace:"pre-wrap"}}>{draft[bucket][q.id]||"—"}</p></div>)}{fields.map(field=><div key={field.id}><h3>{field.label} · {wordCount(draft.writing[field.id])} maneno</h3><p style={{whiteSpace:"pre-wrap"}}>{draft.writing[field.id]||"—"}</p></div>)}{(isOral||isSpeaking)&&<p>Ushahidi wa mdomo bado unahitajika kutoka kwa mkufunzi.</p>}<p role="status">Hii ni rasimu ya mazoezi tu. Uwasilishaji rasmi na alama bado havijafunguliwa.</p></>}
      {notice&&<p role="status">{notice}</p>}{draft.savedAt&&<p>Rasimu · {new Date(draft.savedAt).toLocaleTimeString()}</p>}
    </section>
    <SwahiliWorkbookNavigation tabs={tabs} activeTab={tab} onChange={selectTab}/>
    <nav className="swahili-workbook-actions" aria-label="Sura zinazofuata">{day>1&&<Link to={root+"/day-"+(day-1)}>← Sura iliyotangulia</Link>}{day<20&&<Link to={root+"/day-"+(day+1)}>Sura inayofuata →</Link>}</nav>
  </main>;
}
export default function SwahiliB2PilotWorkbook(){
  const {user}=useAuth();
  const {daySlug}=useParams();
  const day=daySlug===undefined?1:/^day-(?:[1-9]|1[0-9]|20)$/.test(daySlug)?Number(daySlug.slice(4)):0;
  const lesson=lessons.find(l=>l.day===day);
  if(!lesson)return <main className="swahili-book"><h1>Somo halipatikani</h1><Link to="/campus/course">Kitabu cha kozi</Link></main>;
  return <PracticeWorkbook key={String(user?.uid)+":"+lesson.lessonId} uid={user?.uid} lesson={lesson}/>;
}
