import React,{useEffect,useRef,useState} from "react";
import {getBackendUrl} from "../services/backendUrl";
import {TOPICS,ERROR_MESSAGES,FIELD_LABELS,relevantDiagnostic,meaningfulExplanation,buildApplicationSupportMessage,deviceSummary,newSupportReference} from "../lib/applicationSupportMessage";
export default function SignupSupport({getSnapshot}){
 const [snapshot,setSnapshot]=useState(null),[topic,setTopic]=useState(""),[problem,setProblem]=useState(""),[prepared,setPrepared]=useState(""),[busy,setBusy]=useState(false);
 const dialog=useRef(null),trigger=useRef(null),reference=useRef("");
 useEffect(()=>{if(snapshot&&dialog.current&&!dialog.current.open)dialog.current.showModal?.();},[snapshot]);
 const close=()=>{dialog.current?.close?.();setSnapshot(null);trigger.current?.focus();};
 const open=()=>{setSnapshot(getSnapshot());setTopic("");setProblem("");setPrepared("");reference.current=newSupportReference();};
 const entry=relevantDiagnostic(snapshot?.entry,topic), ready=Boolean(topic&&(entry||meaningfulExplanation(problem)));
 const prepare=async()=>{if(!ready||busy)return;setBusy(true);const current=getSnapshot();const e=relevantDiagnostic(current.entry,topic);
 if(!e&&!meaningfulExplanation(problem)){setSnapshot(current);setBusy(false);return;}
 const device=deviceSummary(typeof navigator==="undefined"?"":navigator.userAgent);let synced=false;
 if(topic!=="enquiry"){const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),5000);try{
 const base=process.env.NODE_ENV==="production"?"https://europe-west1-falowen-examiner-trainer.cloudfunctions.net/api":getBackendUrl();
 const response=await fetch(base+"/auth/signup-support-report",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({reference:reference.current,topic,step:current.step,program:current.program,level:current.level,device,className:current.className,lastAction:current.lastAction,entry:e,history:current.history}),signal:controller.signal});
 const result=await response.json();synced=response.ok&&result.reference===reference.current;
 }catch{}finally{clearTimeout(timer);}}
 setPrepared(buildApplicationSupportMessage({...current,entry:e,topic,problem,device,reference:reference.current,synced}));setSnapshot(current);setBusy(false);};
 const buttonStyle={padding:"10px 14px",borderRadius:9,border:"1px solid #94a3b8",background:"#fff",cursor:"pointer",fontSize:16};
 return <><button type="button" ref={trigger} onClick={open} style={{...buttonStyle,color:"#166534",justifySelf:"start"}}>Need help with registration?</button>
 {snapshot&&<dialog ref={dialog} open={typeof HTMLDialogElement!=="undefined"&&!HTMLDialogElement.prototype.showModal?true:undefined} onCancel={event=>{event.preventDefault();if(!busy)close();}} aria-labelledby="signup-support-title" style={{width:"min(92vw, 520px)",maxWidth:"92vw",maxHeight:"85vh",overflowY:"auto",boxSizing:"border-box",border:"1px solid #cbd5e1",borderRadius:14,padding:18,color:"#111827",background:"#fff"}}>
 <div style={{display:"grid",gap:12}}><h3 id="signup-support-title" style={{margin:0}}>How can we help?</h3>
 <label>Support topic<select aria-label="Support topic" value={topic} disabled={busy} onChange={event=>{setTopic(event.target.value);setPrepared("");}} style={{width:"100%",minHeight:44,fontSize:16}}><option value="">Choose a topic</option>{Object.entries(TOPICS).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
 {entry&&<div role="status" style={{border:"1px solid #bbf7d0",background:"#f0fdf4",padding:10,borderRadius:8}}><strong>Detected issue</strong><p style={{margin:"5px 0"}}>{ERROR_MESSAGES[entry.code]}</p>{entry.fields.map(f=>FIELD_LABELS[f]).join(", ")}</div>}
 <label>{entry?"Additional explanation (optional)":"Describe the problem or enquiry (required)"}<textarea value={problem} disabled={busy} onChange={event=>{setProblem(event.target.value);setPrepared("");}} rows={3} maxLength={600} style={{width:"100%",boxSizing:"border-box",fontSize:16}}/></label>
 <small>Do not include passwords, payment details or verification codes. Review the message before opening WhatsApp.</small>
 {!prepared&&<button type="button" disabled={!ready||busy} onClick={prepare} style={buttonStyle}>{busy?"Preparing report…":"Prepare WhatsApp message"}</button>}
 {prepared&&<><pre style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere",font:"inherit",background:"#f1f5f9",padding:10}}>{prepared}</pre><a href={"https://wa.me/233205706589?text="+encodeURIComponent(prepared)} target="_blank" rel="noopener noreferrer" style={{...buttonStyle,background:"#166534",color:"#fff",textAlign:"center"}}>Open WhatsApp</a></>}
 <button type="button" disabled={busy} onClick={close} style={buttonStyle}>Close</button></div></dialog>}</>;
}
