import React, {useEffect, useState} from "react";
import {useLocation} from "react-router-dom";
import {useAuth} from "../context/AuthContext";
import {getBackendUrl} from "../services/backendUrl";

async function preference(user, choice, signal) {
  const token = await user.getIdToken();
  const result = await fetch(getBackendUrl() + "/privacy/ai", {
    signal, cache:"no-store", method:choice === undefined ? "GET" : "POST",
    headers:{"Content-Type":"application/json", Authorization:"Bearer " + token},
    body:choice === undefined ? undefined : JSON.stringify({allowed:choice,version:1})
  });
  if (!result.ok) throw Error();
  const data = await result.json();
  if (data.version !== 1 || ![null,true,false].includes(data.allowed) ||
      (choice !== undefined && data.allowed !== choice)) throw Error();
  return data.allowed;
}

function Choice({user, account}) {
  const [choice,setChoice] = useState(undefined);
  const [failed,setFailed] = useState(false);
  const [busy,setBusy] = useState(false);
  const [dismissed,setDismissed] = useState(false);
  const [attempt,retry] = useState(0);
  const uid = user.uid;
  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    preference(user,undefined,controller.signal).then(value => {
      if (!controller.signal.aborted) setChoice(value);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [uid,attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  async function save(value) {
    setBusy(true);
    try { setChoice(await preference(user,value)); setFailed(false); }
    catch { setFailed(true); }
    finally { setBusy(false); }
  }
  if (!account && (dismissed || (!failed && choice !== null))) return null;
  const button = {padding:"10px 14px",borderRadius:10,border:"1px solid #175b75",background:"white",color:"#124663",fontWeight:600};
  return <section aria-label="AI learning assistance" style={{background:"#f0f9ff",color:"#15374c",padding:16,borderBottom:"1px solid #cbd5e1",lineHeight:1.5}}>
    <div style={{maxWidth:740,margin:"auto"}}>
      <strong>AI learning assistance</strong>
      <p>Allow Falowen to share your recordings, transcripts, written answers and questions with OpenAI for transcription, feedback and automated marking?</p>
      <p>You can keep studying without AI. Some exercises need AI, and submitted work may need tutor review. Change your choice in Account at any time. Withdrawal applies to future requests. <a href="/privacy-policy" target="_blank" rel="noreferrer">Privacy policy</a></p>
      <p role="status">{failed ? "We couldn’t confirm your setting. Your previous choice may still apply." : busy ? "Saving…" : choice === true ? "AI is on." : choice === false ? "AI is off." : choice === null ? "AI is off until you allow it." : "Checking your preference…"}</p>
      <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
        {failed ? <><button style={button} onClick={()=>retry(n=>n+1)}>Retry</button>
          {!account && <button style={button} onClick={()=>setDismissed(true)}>Close</button>}</> :
          choice !== undefined && <>
            {choice !== true && <button disabled={busy} style={button} onClick={()=>save(true)}>Allow AI features</button>}
            {choice !== false && <button disabled={busy} style={button} onClick={()=>save(false)}>{choice ? "Withdraw AI permission" : "Continue without AI"}</button>}
          </>}
      </div>
    </div>
  </section>;
}

export default function LearnerAiChoice() {
  const {user,isStaff} = useAuth();
  const {pathname,search} = useLocation();
  if (!user?.uid || isStaff || !/^\/(?:(?:campus|exams)(?:\/|$)|mock\/account\/?$)/.test(pathname) || search.includes("tab=deleteAccount")) return null;
  return <Choice key={user.uid} user={user} account={/^\/(?:campus|mock)\/account\/?$/.test(pathname)} />;
}
