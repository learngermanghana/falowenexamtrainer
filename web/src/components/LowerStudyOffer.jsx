import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getBackendUrl } from "../services/backendUrl";
import { styles } from "../styles";

const format = ms => new Date(ms).toLocaleDateString("en-GB",{timeZone:"UTC",day:"numeric",month:"short",year:"numeric"});
const ios = () => typeof navigator!=="undefined" && /FalowenIOS\//.test(navigator.userAgent);
export function canOfferLowerStudy(profile) {
  return !ios() && !profile?.institutionId && !profile?.isTutor && profile?.accountType!=="exam_only" &&
    profile?.courseType!=="professional_german" && !["admin","staff","teacher","tutor"].includes(profile?.role) &&
    !!profile?.lowerStudyOffer?.levels?.length;
}
async function request(user,path,body) {
  const res=await fetch(getBackendUrl()+"/billing/lower-study/"+path,{
    method:"POST",cache:"no-store",headers:{"Content-Type":"application/json",Authorization:"Bearer "+await user.getIdToken()},
    body:JSON.stringify(body)
  });
  const json=await res.json().catch(()=>({}));
  if(!res.ok||!json.ok)throw Error(json.error||"Check My courses before retrying.");
  return json;
}
export function LowerStudyOffer({profile,initial,onClose}) {
  const {user}=useAuth();
  const dialog=useRef(null);
  const [choice,setChoice]=useState(initial);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const offer=profile.lowerStudyOffer;
  const levels=choice==="all"?offer.levels:[choice];
  const amountMinor=35000*Math.min(levels.length,2);
  useEffect(()=>{
    const node=dialog.current;
    node.showModal();
    return ()=>node.close();
  },[]);
  const pay=async()=>{
    setBusy(true);setError("");
    try {
      const data=await request(user,"checkout",{...offer,choice,levels,amountMinor,confirm:true});
      const url=new URL(data.authorizationUrl);
      if(url.protocol!=="https:"||url.hostname!=="checkout.paystack.com"||url.username||url.password)
        throw Error("Checkout address could not be verified.");
      window.location.assign(url.toString());
    } catch(e){setError(e.message);setBusy(false);}
  };
  return <dialog ref={dialog} aria-labelledby="lower-title" onCancel={onClose}
    style={{border:0,borderRadius:18,width:"min(92vw,420px)",maxHeight:"85dvh",overflowY:"auto",padding:22,boxSizing:"border-box",color:"#14243b",background:"white",textAlign:"left",lineHeight:1.5}}>
    <h2 id="lower-title" style={{marginTop:0}}>Add German self-study</h2>
    <label>Choose access
      <select value={choice} disabled={busy} onChange={e=>setChoice(e.target.value)}
        style={{display:"block",width:"100%",fontSize:16,padding:10,borderRadius:8}}>
        {offer.levels.map(l=><option key={l} value={l}>{l} · GH₵350</option>)}
        {offer.levels.length>1&&<option value="all">All available levels · GH₵700</option>}
      </select>
    </label>
    <p><strong>{levels.join(", ")}</strong> · Course Book and Exams Room practice. No live classes or tutor marking.</p>
    <p>Access until {format(Date.parse(offer.contractEnd))}, with at least 30 days from payment. Your {offer.anchor} contract stays unchanged.</p>
    <p>One payment. No automatic renewal. If you already paid for a listed level, contact Falowen before paying again.</p>
    {error&&<p role="alert">{error}</p>}
    <div style={{display:"grid",gap:10}}>
      <button type="button" disabled={busy} onClick={pay} style={styles.primaryButton}>
        {busy?"Opening checkout…":"Pay GH₵"+amountMinor/100+" with Paystack"}
      </button>
      <button type="button" style={styles.secondaryButton} onClick={onClose}>Cancel</button>
    </div>
  </dialog>;
}

function VerifyOrder({reference,user,onReturn}) {
  const [message,setMessage]=useState("Check a recent self-study payment before paying again.");
  const [busy,setBusy]=useState(false);
  const [finished,setFinished]=useState(false);
  const checked=useRef("");
  const verify=React.useCallback(async()=>{
    setBusy(true);
    try {
      const data=await request(user,"verify",{reference});
      if(data.status==="paid"){setMessage("Payment confirmed. Open Course Book to choose your level.");setFinished(true);}
      else if(data.status==="paid_needs_review")setMessage("Payment received. Contact Falowen for review. Do not pay again.");
      else if(["failed","abandoned","initialization_declined"].includes(data.status))setMessage("Checkout was not completed.");
      else setMessage("Awaiting payment confirmation. Please check again before paying.");
    }catch(e){setMessage(e.message);}finally{setBusy(false);}
  },[reference,user]);
  useEffect(()=>{
    if(onReturn&&user&&checked.current!==reference){checked.current=reference;void verify();}
  },[onReturn,reference,user,verify]);
  return <div><p role="status">{message}</p>{finished?<Link to="/campus/course">Open Course Book</Link>:
    <button type="button" style={styles.secondaryButton} disabled={busy} onClick={verify}>
      {busy?"Checking…":"Check self-study payment"}
    </button>}</div>;
}

export function LowerStudyAccount({profile}) {
  const {user}=useAuth();
  const reference=new URLSearchParams(useLocation().search).get("lowerRef");
  const [open,setOpen]=useState(false);
  const passes=profile?.lowerStudyPasses||[];
  const pending=(profile?.levelBillingEnrollments||[])
    .filter(row=>row.program==="german"&&!Object.values(row.lowerStudyPasses||{}).some(p=>p?.reference===row.lowerStudyReference))
    .map(row=>row.lowerStudyReference);
  const refs=[...new Set([reference,...pending].filter(r=>/^FAL-LOWER-[a-f0-9]{32}$/.test(r||"")))];
  const offer=canOfferLowerStudy(profile);
  if(!user||(!offer&&!passes.length&&!refs.length))return null;
  return <section aria-label="Lower-level self-study" style={{border:"1px solid #dbe4ee",borderRadius:12,padding:14}}>
    <h3 style={{marginTop:0}}>German self-study</h3>
    {passes.map(p=><p key={p.level}>{p.level} · Access through {format(p.expiresAtMs-1)}</p>)}
    {refs.map(ref=><VerifyOrder key={ref} user={user} reference={ref} onReturn={reference===ref}/>)}
    {offer&&<button type="button" style={styles.secondaryButton} onClick={()=>setOpen(true)}>Add a lower level · GH₵350</button>}
    {offer&&open&&<LowerStudyOffer profile={profile} initial={profile.lowerStudyOffer.levels[0]} onClose={()=>setOpen(false)}/>}
  </section>;
}
