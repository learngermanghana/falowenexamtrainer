import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LowerStudyAccount } from "./LowerStudyOffer";
import { getBackendUrl } from "../services/backendUrl";
import { getTrialLifecycleState } from "../lib/trialAccess";
import { toDateMs } from "../lib/dateUtils";
import { activeSelfStudyExtension } from "../utils/selfStudyExtension";
import { styles } from "../styles";
import { endedLegacyPaidCourse, isEndedPaidCourse, renewalEmail } from "../utils/retainedCourseAccess";

export function courseRows(profile, now = Date.now()) {
  if (!profile) return [];
  const primary = profile.program || "german";
  const rows = [];
  function add(program, record, secondary = false) {
    if (!record) return;
    const trial = getTrialLifecycleState(record, now);
    const end = toDateMs(record.contractEnd);
    const complimentary = record.accessType === "complimentary";
    const status = String(record.paymentStatus || "").toLowerCase();
    const paid = ["paid", "partial", "partially_paid", "partially paid"].includes(status) || Number(record.paid || 0) > 0;
    const date = trial.active ? trial.endsAtMs : Number.isFinite(end) ? end : null;
    let label = "Access not confirmed";
    if (trial.active) label = "Trial active";
    else if (Number.isFinite(end) && end <= now) label = "Contract expired";
    else if (complimentary && Number.isFinite(end)) label = "Complimentary access";
    else if (paid && Number.isFinite(end)) label = "Paid course contract";
    else if (paid) label = "Payment recorded — check access";
    else if (trial.key?.includes("expired") || trial.key === "purge_due" || trial.key === "retention_ending_soon") label = "Trial ended";
    rows.push({program, level: record.level, label, expiry: date, secondary});
  }
  if (profile.accountType !== "exam_only") add(primary, profile);
  if (profile.secondaryProgram && profile.secondaryProgram !== primary) add(profile.secondaryProgram, profile.coursePlacements?.[profile.secondaryProgram], true);
  return rows;
}
const formatEnd = value => Number.isFinite(value) ? new Date(value).toLocaleDateString(undefined,{year:"numeric",month:"short",day:"numeric"}) : "Not recorded";

const extensionBase = () => getBackendUrl()+"/billing/self-study-extension";
async function extensionRequest(user,path,body){
 const token=await user.getIdToken();
 const response=await fetch(extensionBase()+path,{method:body?"POST":"GET",cache:"no-store",
   headers:{Authorization:"Bearer "+token,...(body?{"Content-Type":"application/json"}:{})},
   ...(body?{body:JSON.stringify(body)}:{})});
 const data=await response.json().catch(()=>({}));
 if(!response.ok||!data.ok)throw Error(data.error||"Could not check the extension. Contact Falowen.");
 return data;
}
function SelfStudyPaymentStatus({user,reference}){
 const [status,setStatus]=useState("Check Paystack confirmation to refresh your access."),[busy,setBusy]=useState(false);
 const verify=async()=>{setBusy(true);try{
  const data=await extensionRequest(user,"/verify",{reference});
  setStatus(data.status==="paid"?"Payment confirmed. Your self-study extension is active.":
    data.status==="paid_needs_review"?"Payment received. Contact Falowen to check the enrollment. Do not pay again.":
    ["abandoned","failed"].includes(data.status)?"Paystack did not confirm this payment.":"Waiting for Paystack confirmation. Do not make another payment.");
 }catch(e){setStatus(e.message);}finally{setBusy(false);}};
 return <div role="status"><p>{status}</p><button type="button" style={styles.secondaryButton} disabled={busy} onClick={verify}>Check payment</button></div>;
}
function SelfStudyOffer({row,user}){
 const [quote,setQuote]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const grant=activeSelfStudyExtension(row);
 const action=async()=>{setBusy(true);setError("");try{
  if (!quote) {setQuote(await extensionRequest(user,"/quote/"+encodeURIComponent(row.id)));return;}
  const data=await extensionRequest(user,"/checkout",{enrollmentId:row.id,confirm:true});
  const url=new URL(data.authorizationUrl);
  if(url.protocol!=="https:"||url.hostname!=="checkout.paystack.com"||url.username||url.password) throw Error("Checkout URL could not be verified.");
  window.location.assign(url.toString());
 }catch(e){setError(e.message);}finally{setBusy(false);}};
 if(grant)return <p>Self-study active until {formatEnd(grant.expiresAtMs)}. No live-class seat.</p>;
 return <div>
   {quote&&<p><strong>GH₵{quote.amountGhs} for {quote.durationDays} days.</strong> One payment. Same-level Course Book and Exams Room after Paystack confirms payment. No live class or automatic renewal.</p>}
   {row.id&&user&&<button type="button" style={styles.secondaryButton} disabled={busy} onClick={action}>{busy?"Checking…":quote?"Pay GH₵"+quote.amountGhs+" with Paystack":"Review self-study extension"}</button>}
   {error&&<p role="alert">{error}</p>}
   <p><Link to="/classes">Join a live class</Link>{" · "}<a href={renewalEmail(row)}>Contact Falowen</a></p>
 </div>;
}

export default function MyCoursesPanel() {
  const { user, studentProfile, accountProfile, courseOptions = [], selectCourse } = useAuth();
  const profile = accountProfile || studentProfile;
  const navigate = useNavigate();
  const reference = new URLSearchParams(useLocation().search).get("extensionRef") || "";
  const [attempt,setAttempt] = useState(0);
  const [state,setState] = useState({loading:true,active:[]});
  useEffect(() => {
    if (!user) return undefined;
    let mounted = true;
    setState({loading:true,active:[]});
    user.getIdToken().then(token => fetch(getBackendUrl()+"/mock/access",{headers:{Authorization:"Bearer "+token},cache:"no-store"}))
      .then(async response => {if(!response.ok) throw new Error("Could not verify exam subscriptions."); return response.json();})
      .then(data => {if(mounted) setState({loading:false,uid:user.uid,active:Array.isArray(data.active)?data.active:[],entitlements:data.entitlements});})
      .catch(() => {if(mounted) setState({loading:false,uid:user.uid,active:[],error:true});});
    return () => {mounted=false;};
  },[user,attempt]);
  const rows = courseRows(profile);
  const today = new Date().toISOString().slice(0, 10);
  const endedPaid = studentProfile?.levelEnrollmentCheckError || studentProfile?.levelEnrollmentCheckPending
    ? [] : (studentProfile?.levelBillingEnrollments || []).filter(row => isEndedPaidCourse(row, today));
  const legacyEnded = !studentProfile?.levelBillingEnrollments?.length && !studentProfile?.levelEnrollmentCheckPending &&
    !studentProfile?.levelEnrollmentCheckError ? endedLegacyPaidCourse(profile, today) : null;
  if (legacyEnded) endedPaid.push(legacyEnded);
  const verified = state.uid === user?.uid && !state.loading && !state.error;
  const grants = verified ? state.active.filter(row => Number(row.expiresAtMs)>Date.now()) : [];
  const trial = verified ? state.entitlements?.exam?.trial : null;
  const extraTrial = trial && trial.expiresAtMs > Date.now() && !grants.some(row=>row.scope==="trial" && row.level===trial.level) ? [trial] : [];
  const openCourse = program => {selectCourse?.(program);navigate("/campus/course");};
  return <section style={{...styles.card,display:"grid",gap:12}} aria-label="My courses and subscriptions">
    <h2 style={{margin:0}}>My courses &amp; subscriptions</h2>
    <p style={styles.helperText}>Each course has its own access period. Opening this page does not change or renew any enrollment.</p>
    {user && /^FAL-SELF-[0-9a-f]{32}$/.test(reference) && <SelfStudyPaymentStatus user={user} reference={reference} /> }
    {rows.map(row=><article key={row.program} style={{border:"1px solid #dbe4ee",borderRadius:12,padding:14}}>
      <h3 style={{marginTop:0}}>{row.program==="swahili"?"Kiswahili":"German"} {row.level||""}</h3>
      <p>{row.label} · End date: {formatEnd(row.expiry)}</p>
      {courseOptions.includes(row.program) && <button type="button" style={styles.secondaryButton} onClick={()=>openCourse(row.program)}>Open course</button>}
    </article>)}
    <LowerStudyAccount profile={studentProfile} />
    {endedPaid.length > 0 && <section aria-label="Ended paid courses" style={{border:"1px solid #dbe4ee",borderRadius:12,padding:14}}>
      <h3>Ended paid courses</h3>
      <p>Choose self-study at your existing level or find a live class. These are separate purchases.</p>
      {endedPaid.map(row => <div key={row.id || row.program + row.level}>
        <strong>{row.program === "swahili" ? "Kiswahili" : "German"} {row.level}</strong>
        <p>Contract ended · {row.contractEnd}</p>
        {studentProfile?.revisionLevels?.includes(row.level) && row.program===(studentProfile.program||"german")
          ? <p>Revision included with your current course.</p> : <SelfStudyOffer row={row} user={user} />}
      </div>)}
      <p><Link to="/campus/results">View results</Link>{" · "}<Link to="/campus/account?tab=documents">View documents</Link></p>
    </section>}
    <article style={{border:"1px solid #dbe4ee",borderRadius:12,padding:14}}>
      <h3>German exam preparation</h3>
      {state.loading || state.uid!==user?.uid ? <p role="status">Checking subscription…</p> : state.error ? <p role="alert">Subscription status unavailable. <button type="button" onClick={()=>setAttempt(x=>x+1)}>Retry</button></p> : <>
        {grants.map(row=><p key={row.id||row.level+row.scope}>{row.level} · {row.scope==="trial"?"Exam trial":"Monthly exam subscription"} · Expires {formatEnd(row.expiresAtMs)}</p>)}
        {extraTrial.map(row=><p key={row.level}>{row.level} · Designated trial practice · Expires {formatEnd(row.expiresAtMs)}</p>)}
        {!grants.length && !extraTrial.length && <p>No active standalone exam subscription found. Full Course exam access is determined by your enrollment.</p>}
      </>}
      <Link to="/exams/overview">Open Exams Room</Link>{" · "}<Link to="/mock/payment">View plans</Link>
    </article>
  </section>;
}
