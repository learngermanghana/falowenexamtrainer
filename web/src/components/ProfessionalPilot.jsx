import ProfessionalDraftSync from "./ProfessionalDraftSync";
import React, { useCallback, useEffect, useState } from "react";
import { Link,useLocation,useNavigate } from "react-router-dom";
import {professionalSlug,previewCourseSlug,professionalPagePath} from "../utils/professionalRoutes";
import { gradeProfessionalTask, professionalDraftKey, gradeProfessionalGrammar, speakingReady } from "../data/professionalHealthcare";
import {getBackendUrl} from "../services/backendUrl";
import "./ProfessionalPilot.css";
import ProfessionalWorkspace from "./ProfessionalWorkspace";
import {ProfessionalMarkingPanel,AnswerSummary,chapterReady,taskReady} from "./ProfessionalMarkingPanel";
import ProfessionalSpeakingTask from "./ProfessionalSpeakingTask";

const tabs=["Lecture","Grammar","Task"];
export function ProfessionalVocabulary({de,en,detail}) {
 const [message,setMessage]=useState("");
 function pronounce(){if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){setMessage("Device pronunciation unavailable.");return;}setMessage("");window.speechSynthesis.cancel();const voice=new window.SpeechSynthesisUtterance(de);voice.lang="de-DE";voice.rate=.9;voice.onerror=()=>setMessage("Device pronunciation unavailable.");window.speechSynthesis.speak(voice);}
 return <div className="professional-vocab-entry"><dt lang="de">{de}</dt><dd>{en}{detail&&<><small lang="de">{detail.forms}</small><p lang="de">{detail.example}</p></>}<button type="button" onClick={pronounce} aria-label={"Pronounce "+de}>Anhören</button>{message&&<small role="status">{message}</small>}</dd></div>;
}
function WorkplaceMission({chapter}){const m=chapter.mission,doc=chapter.lecture.workplaceDocument;if(!m)return null;return <section className="professional-mission"><p className="professional-kicker">Workplace mission · Fiktive Übung</p><h3 lang="de">{m.title}</h3><p lang="de">{m.scenario}</p><p><strong>Deliverable: </strong><span lang="de">{m.outcome}</span></p>{doc&&<div className={"professional-document professional-document-"+doc.kind}><h4 lang="de">{doc.title}</h4><dl>{doc.rows.map(([label,value])=><div key={label}><dt lang="de">{label}</dt><dd lang="de">{value}</dd></div>)}</dl></div>}</section>;}

function AudioPreview({text,label,url,reveal=false}) {
  const [error,setError]=useState("");
  useEffect(()=>()=>{if(typeof window!=="undefined")window.speechSynthesis?.cancel();},[text]);
  const play=()=>{
    setError("");
    if(!window.speechSynthesis || !window.SpeechSynthesisUtterance){setError("Audio preview is unavailable on this device. The transcript becomes available after review.");return;}
    window.speechSynthesis.cancel();
    const utterance=new window.SpeechSynthesisUtterance(text);
    utterance.lang="de-DE";utterance.rate=.9;
    utterance.onerror=()=>setError("Audio preview could not play. Try again. The transcript is available after review.");
    window.speechSynthesis.speak(utterance);
  };
  return <div>{url?<audio controls preload="none" src={url}/>:<><p>Recorded listening audio pending · device-generated German preview</p><button type="button" onClick={play}>{label}</button> <button type="button" onClick={()=>window.speechSynthesis?.cancel()}>Stop</button></>}{error&&<p role="status">{error}</p>}{reveal&&<details><summary>Transcript (practice support)</summary><p lang="de">{text}</p></details>}</div>;
}
export function TaskSlide({task,answer,onAnswer,reviewed,onReview,courseId,disabled=false,assessment=false}) {
  const [feedback,setFeedback]=useState(false);
  if(task.type==="speaking")return <ProfessionalSpeakingTask task={task} courseId={courseId} answer={answer} onAnswer={onAnswer} onReview={onReview} reviewed={reviewed&&speakingReady(task,answer)} disabled={disabled}/>;
  const result=gradeProfessionalTask(task,answer);
  const ready=task.type==="form"?task.fields.every(f=>String(answer?.[f.id]||"").trim())&&(!task.extra||String(answer?.extra||"").trim()):task.type==="choice"?Number.isInteger(answer):typeof answer==="string"&&Boolean(answer.trim());
  const update=value=>{if(disabled)return;setFeedback(false);onAnswer(value);};
  return <section aria-label={task.title}>
    <p className="professional-kicker">Part A — Workplace Situation</p><h2>{task.title}</h2><p>{task.instruction}</p>
    {task.format&&<p className="professional-kicker">{task.format} · Fictional workplace document</p>}{task.situation&&<blockquote lang="de" style={{whiteSpace:"pre-wrap"}}>{task.situation}</blockquote>}
    {task.type==="form"&&<>{task.audio&&(task.audioYoutubeId?<div><div className="professional-video-player"><iframe title={"Listening – "+task.title} src={"https://www.youtube-nocookie.com/embed/"+task.audioYoutubeId} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen /></div><a href={task.audioUrl} target="_blank" rel="noopener noreferrer">Open listening exercise on YouTube</a>{(feedback||reviewed)&&<details><summary>Transcript (practice support)</summary><p lang="de">{task.audio}</p></details>}</div>:<AudioPreview text={task.audio} url={task.audioUrl} label="Listen to the recording" reveal={feedback||reviewed}/>)}<div className="professional-fields">{task.fields.map(field=><label key={field.id}>{field.label}<input disabled={disabled} value={answer?.[field.id]||""} onChange={e=>update({...answer,[field.id]:e.target.value})}/>{feedback&&<small>{result.find(r=>r.id===field.id)?.correct?"Correct":"Compare with model: "+field.accepted[0]}</small>}</label>)}</div></>}
    {task.type==="choice"&&<fieldset disabled={disabled}><legend>Choose one response</legend>{task.options.map((option,i)=><label key={option} className="professional-choice"><input type="radio" name={task.id} checked={answer===i} onChange={()=>update(i)}/>{option}</label>)}</fieldset>}
    {task.type==="text"&&answer!=null&&typeof answer!=="string"&&<p role="alert">This activity now requires a written response. Your previous selection or form is available here for reference: {typeof answer==="object"?Object.values(answer).map(String).join(" · "):"option "+(answer+1)}</p>}
    {task.type==="text"&&<label>Your response in German<textarea disabled={disabled} rows={assessment?9:6} maxLength={2500} value={typeof answer==="string"?answer:""} onChange={e=>update(e.target.value)}/></label>}
    {task.extra&&<label>{task.extra.prompt}<textarea disabled={disabled} rows={3} value={answer?.extra||""} onChange={e=>update({...answer,extra:e.target.value})}/>{feedback&&<small>Compare with model: {task.extra.model}</small>}</label>}
    {assessment?<p role="status">{ready?"Response saved in your draft.":"Write your own response before marking."}</p>:<button type="button" disabled={!ready||disabled} onClick={()=>{setFeedback(true);onReview();}}>{result?"Check answer":"Compare with model"}</button>}
    {!assessment&&feedback&&<div role="status" className="professional-feedback">{result?<><strong>{result.filter(r=>r.correct).length}/{result.length} correct</strong>{task.explanation&&<p>{task.explanation}</p>}</>:<><strong>Practice model · no AI request used</strong><p lang="de">{task.model}</p><ul>{task.checklist.map(item=><li key={item}>{item}</li>)}</ul></>}</div>}
    {reviewed&&!feedback&&<small>Previously reviewed</small>}
  </section>;
}
export function GrammarSlide({assessment=false,exercise,answers={},reviewed,onAnswer,onReview,disabled=false}) {
  const [show,setShow]=useState(false);
  const result=gradeProfessionalGrammar(exercise,answers);
  const ready=exercise.items.every((_,i)=>String(answers[i]||"").trim());
  return <section aria-label="Applied grammar" className="professional-grammar-task">
    <p className="professional-kicker">Part B — Grammar Test</p><h2>{exercise.title}</h2>
    <p>Complete the sentences in German. For the full-sentence exercise, compare your wording with the model.</p>
    {exercise.items.map((item,i)=><label key={i}>{i+1}. {item.prompt}<input disabled={disabled} value={answers[i]||""} onChange={e=>{setShow(false);onAnswer({...answers,[i]:e.target.value});}}/>{show&&<small>{result[i].correct?"Correct":"Compare with model: "+item.accepted[0]}</small>}</label>)}
    {!assessment&&<button type="button" disabled={!ready||disabled} onClick={()=>{setShow(true);onReview();}}>Check grammar</button>}
    {show&&<p role="status">{result.filter(r=>r.correct).length}/{result.length} matched the model. Other valid wording may be possible.</p>}
    {reviewed&&!show&&<small>Previously reviewed</small>}
  </section>;
}
export default function ProfessionalPilot({uid,user}) {
  const [courses,setCourses]=useState([]),[error,setError]=useState("");
  const location=useLocation(),navigate=useNavigate();
  const [capacity,setCapacity]=useState(null);
  const slug=previewCourseSlug(location.pathname);
  const previewMarkingRequest=useCallback(async(path,body)=>{if(path!=="/professional/preview-mark-chapter")throw Error("Preview marking only.");const token=await user.getIdToken();const response=await fetch(getBackendUrl()+path,{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(body),cache:"no-store"});const data=await response.json().catch(()=>({}));if(!response.ok)throw Error(data.error||"Preview marking unavailable.");return data;},[user]);
  useEffect(()=>{let active=true;(async()=>{try{const token=await user.getIdToken();const response=await fetch(getBackendUrl()+"/professional/owner-preview",{headers:{Authorization:"Bearer "+token},cache:"no-store"});if(!response.ok)throw Error("Owner preview access could not be verified.");const data=await response.json();if(active){setCourses(data.courses||[]);setCapacity(data.capacity||null);}}catch(e){if(active)setError(e.message);}})();return()=>{active=false;};},[user]);
  const course=courses.find(c=>professionalSlug(c)===slug);
  if(!courses.length)return <p role={error?"alert":"status"}>{error||"Checking owner preview access…"}</p>;
  if(!course)return <section className="professional-pilot" role="alert"><h1>Preview course not found</h1><button onClick={()=>navigate(professionalPagePath(courses[0],"home",0,true))}>Open Healthcare preview</button></section>;
  return <><aside className="professional-feedback">{capacity?
    <>Shared transcription budget · {capacity.month} UTC · {capacity.used} of {capacity.limit} used at page load. {Math.floor(Math.max(0,capacity.limit-capacity.used)/65)} full courses remaining at five turns per unit without retries. Daily limit per learner and course is 20.</>:
    "Transcription usage unavailable."}</aside><ProfessionalWorkspace key={course.id} uid={uid} course={course} preview previewMarkingRequest={previewMarkingRequest} previewCourses={courses} ChapterComponent={ProfessionalChapter} TaskComponent={TaskSlide} GrammarComponent={GrammarSlide}/></>;
}
export function ProfessionalChapter({uid,course,chapterIndex,setChapterIndex,production=false,embedded=false,onProgressChange,markingRequest,markingPending,markedResult:paidResult,onMarked,previewMarkingRequest}) {
  const chapter=course.chapters[chapterIndex],key=professionalDraftKey(uid,course.id,chapter.id);
  const [tab,setTab]=useState("Lecture"),[page,setPage]=useState(0),[previewResult,setPreviewResult]=useState(null);
  const workplace=chapter.assessmentMode==="workplace",previewMarking=Boolean(previewMarkingRequest),activeRequest=markingRequest||previewMarkingRequest,markedResult=previewMarking?previewResult:paidResult,handleResult=previewMarking?setPreviewResult:onMarked;
  const [draft,setDraft]=useState(()=>{try{const v=JSON.parse(localStorage.getItem(key)||"{}");return {answers:v.answers||{},reviewed:v.reviewed||{},grammarAnswers:v.grammarAnswers||{},grammarReviewed:v.grammarReviewed||{}};}catch{return {answers:{},reviewed:{},grammarAnswers:{},grammarReviewed:{}};}});
  const [storageError,setStorageError]=useState(false),[markingBusy,setMarkingBusy]=useState(false),[dictionarySearch,setDictionarySearch]=useState("");
  useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(draft));setStorageError(false);onProgressChange?.();}catch{setStorageError(true);}},[key,draft,onProgressChange]);
  const missing=chapter.tasks.findIndex(t=>!taskReady(t,draft.answers[t.id]));
  const task=chapter.tasks[page],count=chapter.tasks.filter(t=>workplace?(t.type==="speaking"?speakingReady(t,draft.answers[t.id]):typeof draft.answers[t.id]==="string"&&draft.answers[t.id].trim().length>0):draft.reviewed[t.id]&&draft.grammarReviewed[t.id]&&(t.type!=="speaking"||speakingReady(t,draft.answers[t.id]))).length;
  return <article className="professional-pilot">
    {!production && !embedded && <Link to="/campus/course">← Back to Course Book</Link>}
    <p className="professional-kicker">{production?"Paid course":"Developer preview"} · Professional German · {course.level}</p>
    <h1>{course.title}</h1><label>Chapter<select value={chapterIndex} onChange={e=>setChapterIndex(Number(e.target.value))}>{course.chapters.map((ch,i)=><option key={ch.id} value={i}>{i+1} · {ch.title}</option>)}</select></label><h2>Chapter {chapterIndex+1} · {chapter.title}</h2>{chapter.objectives&&<details><summary>Learning objectives</summary><ul>{chapter.objectives.map(item=><li key={item}>{item}</li>)}</ul></details>}
    <p>Fictional language-training scenarios only. Do not enter real personal or workplace data. No professional certification or operational training.</p>
    {markedResult&&<p role="status"><strong>{markedResult.score}/100 · {markedResult.passed?(previewMarking?"Preview passed":"Passed · marking locked"):"Try again"} · Attempt {markedResult.number}</strong></p>}<p>{count} of {chapter.tasks.length} {workplace?"workplace responses completed":"tasks reviewed"} · drafts saved on this device</p><progress max={chapter.tasks.length} value={count}/>
    {production&&markingRequest&&!paidResult?.passed&&<ProfessionalDraftSync request={markingRequest} courseId={course.id} unitId={chapter.id} storageKey={key} draft={draft} restore={value=>setDraft({answers:{},reviewed:{},grammarAnswers:{},grammarReviewed:{},...value})}/>}
    {workplace&&missing>=0&&!markedResult?.passed&&<button onClick={()=>{setTab("Task");setPage(missing);}}>Continue task {missing+1} · {chapter.tasks[missing].title}</button>}
    {storageError&&<p role="alert">Device storage unavailable. Your progress may not survive a reload.</p>}
    <details><summary>Chapter dictionary</summary><label>Search German or English<input type="search" value={dictionarySearch} onChange={e=>setDictionarySearch(e.target.value)}/></label><dl>{chapter.vocabulary.filter(([de,en])=>(de+" "+en).toLowerCase().includes(dictionarySearch.trim().toLowerCase())).map(([de,en])=><ProfessionalVocabulary key={de} de={de} en={en} detail={chapter.vocabularyExamples?.[de]}/>)}</dl></details>
    <nav aria-label="Professional lesson sections" className="professional-tabs">{tabs.map(name=><button key={name} type="button" aria-pressed={tab===name} onClick={()=>setTab(name)}>{name}</button>)}</nav>
    {(activeRequest||markingPending)&&<div className="professional-submit-banner"><span>{markedResult?.passed?"Assignment assessed":chapterReady(chapter,draft)?"Your assignment is ready to mark":"Complete your assignment, then mark it with AI."}</span><button type="button" onClick={()=>{setTab("Task");setPage(chapter.tasks.length-1);}}>Review &amp; mark with AI</button></div>}
    {tab==="Lecture"&&<section><h2>{chapter.lecture.title}</h2>{chapter.lecture.url?(chapter.lecture.youtubeId?<><div className="professional-video-player"><iframe title={"Lecture – "+chapter.title} src={"https://www.youtube-nocookie.com/embed/"+chapter.lecture.youtubeId} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen /></div><a href={chapter.lecture.url} target="_blank" rel="noopener noreferrer">Open on YouTube</a></>:<video aria-label="Optional silent German mini-lesson with on-screen text" controls playsInline preload="none" src={chapter.lecture.url}/>):<p>Written lesson · Study the explanations and examples below.</p>}<WorkplaceMission chapter={chapter}/>{chapter.lecture.dialogue?.length>0&&<section className="professional-dialogue"><h3>Model conversation · Beispieldialog</h3>{chapter.lecture.dialogue.map((turn,i)=><div key={i}><strong lang="de">{turn.speaker}</strong><p lang="de">{turn.line}</p></div>)}</section>}<h3>Teaching notes</h3><ul>{chapter.lecture.notes.map(note=><li key={note}>{note}</li>)}</ul></section>}
    {tab==="Grammar"&&<section><h2>Grammar in context</h2>{chapter.grammar.map(topic=><div key={topic.title}><h3>{topic.title}</h3><p>{topic.rule}</p>{topic.structure&&<p><strong>Sentence pattern: </strong>{topic.structure}</p>}{topic.examples.map(example=><p key={example} lang="de">{example}</p>)}{topic.contrast&&<div className="professional-grammar-example"><strong>Compare</strong><p lang="de">{topic.contrast}</p><p><strong>Common mistake: </strong><span lang="de">{topic.mistake}</span></p><p><strong>Correct: </strong><span lang="de">{topic.correction}</span></p><p><strong>Apply at work: </strong>{topic.practice}</p></div>}</div>)}{workplace&&<details><summary>Optional applied grammar practice</summary>{chapter.tasks.map(t=><GrammarSlide key={t.id} exercise={t.grammar} answers={draft.grammarAnswers[t.id]} reviewed={draft.grammarReviewed[t.id]} disabled={markingBusy} onAnswer={value=>setDraft(old=>({...old,grammarAnswers:{...old.grammarAnswers,[t.id]:value},grammarReviewed:{...old.grammarReviewed,[t.id]:false}}))} onReview={()=>setDraft(old=>({...old,grammarReviewed:{...old.grammarReviewed,[t.id]:true}}))}/>)}</details>}<h3>Professional vocabulary</h3><dl>{chapter.vocabulary.map(([de,en])=><ProfessionalVocabulary key={de} de={de} en={en} detail={chapter.vocabularyExamples?.[de]}/>)}</dl></section>}
    {tab==="Task"&&<><p>{workplace?"Workplace assignment":"Task"} {page+1} of {chapter.tasks.length} · {workplace?"Complete your own response":"Situation + Grammar"}</p>{chapter.mission&&<p className="professional-kicker" lang="de">{chapter.mission.title} · {task.format}</p>}<TaskSlide key={task.id+"-a"} task={task} courseId={course.id} assessment={workplace} disabled={markingBusy||Boolean(markedResult?.passed)} answer={draft.answers[task.id]} reviewed={draft.reviewed[task.id]} onAnswer={value=>{if(markingBusy||markedResult?.passed)return;setDraft(old=>({...old,answers:{...old.answers,[task.id]:value},reviewed:{...old.reviewed,[task.id]:false}}));}} onReview={()=>setDraft(old=>({...old,reviewed:{...old.reviewed,[task.id]:true}}))}/>{!workplace&&<GrammarSlide key={task.id+"-b"} disabled={markingBusy||Boolean(markedResult?.passed)} exercise={task.grammar} answers={draft.grammarAnswers[task.id]} reviewed={draft.grammarReviewed[task.id]} onAnswer={value=>{if(markingBusy)return;setDraft(old=>({...old,grammarAnswers:{...old.grammarAnswers,[task.id]:value},grammarReviewed:{...old.grammarReviewed,[task.id]:false}}));}} onReview={()=>setDraft(old=>({...old,grammarReviewed:{...old.grammarReviewed,[task.id]:true}}))}/>}<div className="professional-pagination"><button disabled={page===0} onClick={()=>setPage(p=>p-1)}>Previous</button><span>{page+1}/{chapter.tasks.length}</span><button disabled={page===chapter.tasks.length-1} onClick={()=>setPage(p=>p+1)}>Next</button></div>{!activeRequest&&!markingPending&&count===chapter.tasks.length&&<p role="status">All five tasks reviewed. Practice complete; no certificate or official score issued.</p>}{markingPending&&<p>Loading saved marks. Graded submission is unavailable until verified.</p>}{activeRequest&&<ProfessionalMarkingPanel preview={previewMarking} workplace={workplace} courseId={course.id} unitId={chapter.id} ready={chapterReady(chapter,draft)} draft={draft} request={activeRequest} result={markedResult} onResult={handleResult} busy={markingBusy} onBusy={setMarkingBusy}>{chapter.tasks.map(t=><AnswerSummary key={t.id} task={t} answer={draft.answers[t.id]} grammar={workplace?null:t.grammar} grammarAnswer={draft.grammarAnswers[t.id]}/>)}</ProfessionalMarkingPanel>}</>}
    <details><summary>Course syllabus · Available chapters</summary><ol>{course.syllabus.map((title,i)=><li key={title}>{title} — {i<course.chapters.length?(production?"Available":"Preview available"):"Planned"}</li>)}</ol></details>
    <button type="button" disabled={markingBusy} onClick={()=>{if(window.confirm("Clear this draft? Account sync also clears the saved draft.")){setDraft({answers:{},reviewed:{},grammarAnswers:{},grammarReviewed:{}});setPreviewResult(null);setPage(0);setTab("Lecture");}}}>Reset chapter progress</button>
  </article>;
}
