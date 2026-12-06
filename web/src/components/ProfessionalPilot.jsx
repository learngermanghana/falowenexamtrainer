import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { healthcareCourse, gradeProfessionalTask, professionalDraftKey, professionalGrammarByTask, gradeProfessionalGrammar } from "../data/professionalHealthcare";
import "./ProfessionalPilot.css";
const tabs=["Podcast","Lecture","Grammar","Task"];
function AudioPreview({text,label,url}) {
  const [error,setError]=useState("");
  useEffect(()=>()=>{if(typeof window!=="undefined")window.speechSynthesis?.cancel();},[text]);
  const play=()=>{
    setError("");
    if(!window.speechSynthesis || !window.SpeechSynthesisUtterance){setError("Audio preview is unavailable on this device. Use the transcript for practice.");return;}
    window.speechSynthesis.cancel();
    const utterance=new window.SpeechSynthesisUtterance(text);
    utterance.lang="de-DE";utterance.rate=.9;
    utterance.onerror=()=>setError("Audio preview could not play. Try again or use the transcript.");
    window.speechSynthesis.speak(utterance);
  };
  return <div>{url?<audio controls preload="none" src={url}/>:<><p>Device-generated German audio · preview only</p><button type="button" onClick={play}>{label}</button> <button type="button" onClick={()=>window.speechSynthesis?.cancel()}>Stop</button></>}{error&&<p role="status">{error}</p>}<details><summary>Transcript (practice support)</summary><p lang="de">{text}</p></details></div>;
}
function SpeakingPreview({onReview}) {
  const recorder=useRef(null), stream=useRef(null), mounted=useRef(true), chunks=useRef([]);
  const [recording,setRecording]=useState(false),[clip,setClip]=useState(null),[error,setError]=useState("");
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;if(recorder.current?.state==="recording")recorder.current.stop();stream.current?.getTracks().forEach(t=>t.stop());};},[]);
  useEffect(()=>()=>{if(clip)URL.revokeObjectURL(clip);},[clip]);
  async function start(){
    try{
      if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error("Recording is unavailable on this device.");
      const media=await navigator.mediaDevices.getUserMedia({audio:true});
      if(!mounted.current){media.getTracks().forEach(t=>t.stop());return;}
      stream.current=media;chunks.current=[];
      const r=new MediaRecorder(media);recorder.current=r;
      r.ondataavailable=e=>{if(e.data.size)chunks.current.push(e.data);};
      r.onstop=()=>{media.getTracks().forEach(t=>t.stop());if(mounted.current){setRecording(false);if(chunks.current.length){setClip(URL.createObjectURL(new Blob(chunks.current,{type:r.mimeType})));onReview();}}};
      r.start();setError("");setRecording(true);
    }catch(e){stream.current?.getTracks().forEach(t=>t.stop());setError(e.message||"Microphone unavailable.");}
  }
  return <div><button type="button" onClick={recording?()=>recorder.current?.stop():start}>{recording?"Stop recording":"Record handover"}</button>{clip&&<audio controls src={clip}/>}<p>Recording stays on this page and is not uploaded.</p>{error&&<p role="status">{error}</p>}</div>;
}
function TaskSlide({task,answer,onAnswer,reviewed,onReview}) {
  const [feedback,setFeedback]=useState(false);
  const result=gradeProfessionalTask(task,answer);
  const ready=task.type==="form"?task.fields.every(f=>String(answer?.[f.id]||"").trim()):task.type==="choice"?Number.isInteger(answer):task.type==="speaking"?Boolean(answer):Boolean(String(answer||"").trim());
  const update=value=>{setFeedback(false);onAnswer(value);};
  return <section aria-label={task.title}>
    <p className="professional-kicker">Part A — Workplace Situation</p><h2>{task.title}</h2><p>{task.instruction}</p>
    {task.situation&&<blockquote lang="de">{task.situation}</blockquote>}
    {task.type==="form"&&<><AudioPreview text={task.audio} label="Listen to patient"/><div className="professional-fields">{task.fields.map(field=><label key={field.id}>{field.label}<input value={answer?.[field.id]||""} onChange={e=>update({...answer,[field.id]:e.target.value})}/>{feedback&&<small>{result.find(r=>r.id===field.id)?.correct?"Correct":"Review the audio and try again"}</small>}</label>)}</div></>}
    {task.type==="choice"&&<fieldset><legend>Choose one response</legend>{task.options.map((option,i)=><label key={option} className="professional-choice"><input type="radio" name={task.id} checked={answer===i} onChange={()=>update(i)}/>{option}</label>)}</fieldset>}
    {task.type==="text"&&<label>Your response in German<textarea rows={6} value={answer||""} onChange={e=>update(e.target.value)}/></label>}
    {task.type==="speaking"&&<><SpeakingPreview onReview={()=>update(true)}/><label><input type="checkbox" checked={Boolean(answer)} onChange={e=>update(e.target.checked)}/> I have practised my handover aloud.</label></>}
    <button type="button" disabled={!ready} onClick={()=>{setFeedback(true);onReview();}}>{result?"Check answer":"Compare with model"}</button>
    {feedback&&<div role="status" className="professional-feedback">{result?<><strong>{result.filter(r=>r.correct).length}/{result.length} correct</strong>{task.explanation&&<p>{task.explanation}</p>}</>:<><strong>Self-review · not AI graded</strong><p lang="de">{task.model}</p><ul>{task.checklist.map(item=><li key={item}>{item}</li>)}</ul></>}</div>}
    {reviewed&&!feedback&&<small>Previously reviewed</small>}
  </section>;
}
function GrammarSlide({exercise,answers={},reviewed,onAnswer,onReview}) {
  const [show,setShow]=useState(false);
  const result=gradeProfessionalGrammar(exercise,answers);
  const ready=exercise.items.every((_,i)=>String(answers[i]||"").trim());
  return <section aria-label="Applied grammar" className="professional-grammar-task">
    <p className="professional-kicker">Part B — Grammar Test</p><h2>{exercise.title}</h2>
    <p>Complete the sentences in German. For the full-sentence exercise, compare your wording with the model.</p>
    {exercise.items.map((item,i)=><label key={i}>{i+1}. {item.prompt}<input value={answers[i]||""} onChange={e=>{setShow(false);onAnswer({...answers,[i]:e.target.value});}}/>{show&&<small>{result[i].correct?"Correct":"Compare with model: "+item.accepted[0]}</small>}</label>)}
    <button type="button" disabled={!ready} onClick={()=>{setShow(true);onReview();}}>Check grammar</button>
    {show&&<p role="status">{result.filter(r=>r.correct).length}/{result.length} matched the model. Other valid wording may be possible.</p>}
    {reviewed&&!show&&<small>Previously reviewed</small>}
  </section>;
}
export default function ProfessionalPilot({uid}) {
  const course=healthcareCourse,chapter=course.chapters[0],key=professionalDraftKey(uid,course.id,chapter.id);
  const [tab,setTab]=useState("Podcast"),[page,setPage]=useState(0);
  const [draft,setDraft]=useState(()=>{try{const v=JSON.parse(localStorage.getItem(key)||"{}");return {answers:v.answers||{},reviewed:v.reviewed||{},grammarAnswers:v.grammarAnswers||{},grammarReviewed:v.grammarReviewed||{}};}catch{return {answers:{},reviewed:{},grammarAnswers:{},grammarReviewed:{}};}});
  const [storageError,setStorageError]=useState(false);
  useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(draft));setStorageError(false);}catch{setStorageError(true);}},[key,draft]);
  const task=chapter.tasks[page],count=chapter.tasks.filter(t=>draft.reviewed[t.id]&&draft.grammarReviewed[t.id]).length;
  return <article className="professional-pilot">
    <Link to="/campus/course">← Back to Course Book</Link>
    <p className="professional-kicker">Developer preview · Professional German · {course.level}</p>
    <h1>{course.title}</h1><h2>Chapter 1 · {chapter.title}</h2>
    <p>Fictional language-training scenarios only. Do not enter real patient data. No clinical assessment or certification.</p>
    <p>{count} of {chapter.tasks.length} tasks reviewed · saved on this device only</p><progress max={chapter.tasks.length} value={count}/>
    {storageError&&<p role="alert">Device storage unavailable. Your progress may not survive a reload.</p>}
    <nav aria-label="Professional lesson sections" className="professional-tabs">{tabs.map(name=><button key={name} type="button" aria-pressed={tab===name} onClick={()=>setTab(name)}>{name}</button>)}</nav>
    {tab==="Podcast"&&<section><h2>{chapter.podcast.title}</h2>{chapter.podcast.youtubeId ? <><p>Falowen Radio</p><div className="professional-radio-player"><iframe title="Falowen Radio – Patientenaufnahme" src={"https://www.youtube-nocookie.com/embed/"+chapter.podcast.youtubeId} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen /></div><a href={chapter.podcast.url} target="_blank" rel="noopener noreferrer">Open on YouTube</a></> : <AudioPreview text={chapter.podcast.script} label="Play podcast preview" url={chapter.podcast.url}/>}</section>}
    {tab==="Lecture"&&<section><h2>{chapter.lecture.title}</h2>{chapter.lecture.url?<video controls preload="none" src={chapter.lecture.url}/>:<p>Recorded lesson video not yet supplied. Lecture notes are available below.</p>}<ul>{chapter.lecture.notes.map(note=><li key={note}>{note}</li>)}</ul></section>}
    {tab==="Grammar"&&<section><h2>Grammar in context</h2>{chapter.grammar.map(topic=><div key={topic.title}><h3>{topic.title}</h3><p>{topic.rule}</p>{topic.examples.map(example=><p key={example} lang="de">{example}</p>)}</div>)}<h3>Professional vocabulary</h3><dl>{chapter.vocabulary.map(([de,en])=><React.Fragment key={de}><dt lang="de">{de}</dt><dd>{en}</dd></React.Fragment>)}</dl></section>}
    {tab==="Task"&&<><p>Slide {page+1} of {chapter.tasks.length} · Situation + Grammar · suggested 8–12 min</p><TaskSlide key={task.id} task={task} answer={draft.answers[task.id]} reviewed={draft.reviewed[task.id]} onAnswer={value=>setDraft(old=>({answers:{...old.answers,[task.id]:value},reviewed:{...old.reviewed,[task.id]:false}}))} onReview={()=>setDraft(old=>({...old,reviewed:{...old.reviewed,[task.id]:true}}))}/><GrammarSlide key={task.id} exercise={professionalGrammarByTask[task.id]} answers={draft.grammarAnswers[task.id]} reviewed={draft.grammarReviewed[task.id]} onAnswer={value=>setDraft(old=>({...old,grammarAnswers:{...old.grammarAnswers,[task.id]:value},grammarReviewed:{...old.grammarReviewed,[task.id]:false}}))} onReview={()=>setDraft(old=>({...old,grammarReviewed:{...old.grammarReviewed,[task.id]:true}}))}/><div className="professional-pagination"><button disabled={page===0} onClick={()=>setPage(p=>p-1)}>Previous</button><span>{page+1}/{chapter.tasks.length}</span><button disabled={page===chapter.tasks.length-1} onClick={()=>setPage(p=>p+1)}>Next</button></div>{count===chapter.tasks.length&&<p role="status">All five tasks reviewed. Pilot practice complete; no certificate or official score issued.</p>}</>}
    <details><summary>Course syllabus · Chapter 1 pilot</summary><ol>{course.syllabus.map((title,i)=><li key={title}>{title} — {i===0?"Preview available":"Planned"}</li>)}</ol></details>
    <button type="button" onClick={()=>{if(window.confirm("Reset this device’s pilot answers?")){setDraft({answers:{},reviewed:{},grammarAnswers:{},grammarReviewed:{}});setPage(0);setTab("Podcast");}}}>Reset pilot progress</button>
  </article>;
}
