import React, {useEffect, useState} from "react";
import {useLocation} from "react-router-dom";
import {isProfessionalPath, isProfessionalPreviewPath} from "../utils/professionalRoutes";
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
  const [attempt,retry] = useState(0);
  const uid = user.uid;
  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    setChoice(undefined);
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
  if (!account && !failed && choice !== null) return null;
  const button = {padding:"10px 14px",borderRadius:10,border:"1px solid #175b75",background:"white",color:"#124663",fontWeight:600};
  return <section aria-label="AI learning assistance" style={{background:"#f0f9ff",color:"#15374c",padding:16,borderBottom:"1px solid #cbd5e1",lineHeight:1.5}}>
    <div style={{maxWidth:740,margin:"auto"}}>
      <strong>{account ? "AI assessment permission" : "Enable automatic AI assessment"}</strong>
      <p>Allow Falowen to share your recordings, transcripts, written answers and questions with OpenAI for transcription, feedback and automated marking?</p>
      <p>AI assessment is a core part of Falowen coursework. Accept once and eligible assignments will be marked automatically. You can study without AI, but AI-dependent submissions require permission. You can decline, or change your choice in Account at any time. Withdrawal applies to future requests. <a href="/privacy-policy" target="_blank" rel="noreferrer">Privacy policy</a></p>
      <p role="status">{failed ? "We couldn’t verify your AI permission. Please retry before submitting work." : busy ? "Saving…" : choice === true ? "AI is on." : choice === false ? "AI is off." : choice === null ? "AI is off until you allow it." : "Checking your preference…"}</p>
      <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
        {failed ? <><button style={button} onClick={()=>retry(n=>n+1)}>Retry</button>
</> :
          choice !== undefined && <>
            {choice !== true && <button disabled={busy} style={button} onClick={()=>save(true)}>Accept AI assessment</button>}
            {choice !== false && <button disabled={busy} style={button} onClick={()=>save(false)}>{choice ? "Withdraw AI permission" : "Decline"}</button>}
          </>}
      </div>
    </div>
  </section>;
}

export default function LearnerAiChoice() {
  const {user,isStaff} = useAuth();
  const {pathname,search} = useLocation();
  const account = /^\/(?:campus|mock)\/account\/?$/.test(pathname);
  const protectedLearning = /^\/(?:campus|exams|onboarding)(?:\/|$)/.test(pathname) &&
    !/^\/campus\/(?:account|results)(?:\/|$)/.test(pathname) ||
    (isProfessionalPath(pathname) && !isProfessionalPreviewPath(pathname));
  if (!user?.uid || isStaff || (!account && !protectedLearning) ||
      (account && new URLSearchParams(search).get("tab") === "deleteAccount")) return null;
  return <Choice key={user.uid + (account ? ":account" : ":learning")} user={user} account={account} />;
}
