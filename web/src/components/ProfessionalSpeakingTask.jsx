import React,{useEffect,useRef,useState} from "react";
import {useAuth} from "../context/AuthContext";
import {getBackendUrl} from "../services/backendUrl";
import SpeakingRecorder from "./SpeakingRecorder";
import "./SpeakingExamDesign.css";
import {speakingReady} from "../data/professionalHealthcare";
const base64=blob=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(",")[1]);reader.onerror=reject;reader.readAsDataURL(blob);});
export default function ProfessionalSpeakingTask({task,courseId,answer,onAnswer,onReview,reviewed,disabled=false}){
 const {idToken}=useAuth();
 const version=task.speaking.version||1;
 const outdated=version>1&&Array.isArray(answer?.turns)&&answer.turns.length>0&&answer.version!==version;
 const turns=!outdated&&Array.isArray(answer?.turns)?answer.turns:[];
 const index=Math.min(turns.length,task.speaking.turns.length);
 const turn=task.speaking.turns[index];
 const [recording,setRecording]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[pending,setPending]=useState(null),[blob,setBlob]=useState(null),[url,setUrl]=useState("");
 const recorder=useRef(null),stream=useRef(null),timer=useRef(null),alive=useRef(true),starting=useRef(false),inFlight=useRef(false);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;clearTimeout(timer.current);if(recorder.current?.state==="recording")recorder.current.stop();stream.current?.getTracks().forEach(t=>t.stop());window.speechSynthesis?.cancel();};},[]);
 useEffect(()=>{if(!blob){setUrl("");return;}const next=URL.createObjectURL(blob);setUrl(next);return()=>URL.revokeObjectURL(next);},[blob]);
 function listen(){if(!turn)return;if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){setError("Device voice unavailable. Read the German prompt instead.");return;}window.speechSynthesis.cancel();const u=new window.SpeechSynthesisUtterance(turn.prompt);u.lang="de-DE";u.rate=.9;window.speechSynthesis.speak(u);}
 function stop(){if(recorder.current?.state==="recording")recorder.current.stop();}
 async function record(){
  if(disabled||busy||recording||starting.current||!turn)return;
  starting.current=true;setError("");setPending(null);setBlob(null);window.speechSynthesis?.cancel();
  try{
   if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw Error("Microphone recording is unavailable on this browser.");
   const media=await navigator.mediaDevices.getUserMedia({audio:true});if(!alive.current){media.getTracks().forEach(t=>t.stop());return;}
   stream.current=media;
   const mime=["audio/webm;codecs=opus","audio/mp4","audio/ogg;codecs=opus"].find(m=>MediaRecorder.isTypeSupported(m));
   const rec=new MediaRecorder(media,{...(mime?{mimeType:mime}:{}),audioBitsPerSecond:24000});recorder.current=rec;
   const chunks=[];rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
   rec.onstop=()=>{clearTimeout(timer.current);media.getTracks().forEach(t=>t.stop());stream.current=null;if(!alive.current)return;setRecording(false);const audio=new Blob(chunks,{type:rec.mimeType||chunks[0]?.type||"audio/webm"});if(!audio.size){setError("No recording captured. Try again.");return;}setBlob(audio);};
   rec.onerror=()=>{setError("Recording failed. Try again.");stop();};
   rec.start();setRecording(true);timer.current=setTimeout(stop,40000);
  }catch(e){stream.current?.getTracks().forEach(t=>t.stop());setError(e.message||"Microphone unavailable.");}finally{starting.current=false;}
 }
 async function transcribe(){
  if(disabled||!blob||!turn||inFlight.current)return;
  if(blob.size>350000){setError("Recording is too large. Record a shorter answer.");return;}
  inFlight.current=true;setBusy(true);setError("");
  try{const response=await fetch(getBackendUrl()+"/professional/speech-transcribe",{method:"POST",headers:{Authorization:"Bearer "+idToken,"Content-Type":"application/json"},body:JSON.stringify({courseId,taskId:task.id,version,turn:index,mime:blob.type.split(";")[0],audio:await base64(blob)})});const data=await response.json().catch(()=>({}));if(!response.ok)throw Error(data.error||"Transcription unavailable.");if(alive.current)setPending(data);}catch(e){if(alive.current)setError(e.message);}finally{inFlight.current=false;if(alive.current)setBusy(false);}
 }
 function confirm(){if(disabled||!pending)return;onAnswer({version,turns:[...turns,{receipt:pending.receipt,transcript:pending.transcript}]});setPending(null);setBlob(null);}
 return <section aria-label={task.title}><p className="professional-kicker">Part A — Workplace Situation · KI-Sprechen</p><h2>{task.title}</h2><p>{task.situation}</p><p>{task.instruction}</p><p>Ihre Rolle: {task.speaking.learner}</p>{outdated&&<p role="status">This conversation now uses a new learner role. Record the revised turns; your other chapter answers are unchanged.</p>}<p>Gesprächspartner: {task.speaking.partner} · {index}/{task.speaking.turns.length} Antworten bestätigt</p>
 {turns.map((t,i)=><div key={i} className="professional-feedback"><strong>{task.speaking.partner}</strong><p lang="de">{task.speaking.turns[i]?.prompt}</p><strong>Ihre Antwort</strong><p lang="de">{t.transcript}</p></div>)}
 {turn&&<><blockquote lang="de">{turn.prompt}</blockquote><p lang="de">{turn.hint}</p><button type="button" disabled={recording||busy} onClick={listen}>Listen · Anhören</button><SpeakingRecorder recording={recording} stream={stream.current} disabled={disabled||busy} onRecord={record} onStop={stop}/><p>Record up to 40 seconds per response. Partner speech is device-generated.</p>
 {url&&<audio controls src={url} aria-label="My recording"/>}{blob&&!pending&&<button type="button" disabled={disabled||recording||busy||!idToken} onClick={transcribe}>{busy?"Transcribing…":"Transcribe recording"}</button>}
 {pending&&<div className="professional-feedback"><strong>Review your transcript</strong><p lang="de">{pending.transcript}</p><button type="button" disabled={disabled} onClick={confirm}>Confirm and continue</button><button type="button" disabled={disabled} onClick={()=>{setPending(null);setBlob(null);}}>Record again</button></div>}</>}
 {error&&<p role="alert">{error} Your confirmed answers are retained.</p>}
 {speakingReady(task,answer)&&<><p role="status">Conversation complete. AI language feedback is included in the full chapter submission for graded access.</p><button type="button" disabled={disabled||reviewed} onClick={onReview}>{reviewed?"Reviewed":"Complete speaking practice"}</button></>}
 {!disabled&&turns.length>0&&<button type="button" disabled={recording||busy} onClick={()=>{if(window.confirm("Restart this conversation?")){onAnswer({version,turns:[]});setBlob(null);setPending(null);setError("");}}}>Restart conversation</button>}
 </section>;
}
