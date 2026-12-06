import React,{useEffect,useState} from "react";
import {Link} from "react-router-dom";
import {getBackendUrl} from "../services/backendUrl";
import {useFalowenUsdGhsRate} from "../lib/falowenFxRate";
import ProfessionalPrice from "./ProfessionalPrice";
import {healthcareCourse} from "../data/professionalHealthcare";
import {industryCourses} from "../data/professionalIndustries";
import {ProfessionalChapter} from "./ProfessionalPilot";
import "./ProfessionalPilot.css";
const courses=[healthcareCourse,...industryCourses];
export default function ProfessionalCampus({user,professionalOnly,logout}){
 const fxQuote=useFalowenUsdGhsRate();
 const [status,setStatus]=useState(null),[error,setError]=useState(""),[busy,setBusy]=useState(false),[chapter,setChapter]=useState(0);
 async function request(path,body){const token=await user.getIdToken();const r=await fetch(getBackendUrl()+path,{method:body?"POST":"GET",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.error||"Professional access could not be verified.");return data;}
 useEffect(()=>{let cancelled=false;request("/professional/status").then(v=>{if(!cancelled)setStatus(v);}).catch(e=>{if(!cancelled)setError(e.message);});return()=>{cancelled=true;}; // eslint-disable-next-line react-hooks/exhaustive-deps
 },[user.uid]);
 async function action(path,body){setBusy(true);setError("");try{const result=await request(path,body);if(result.authorizationUrl){const url=new URL(result.authorizationUrl);if(url.origin!=="https://checkout.paystack.com")throw Error("Invalid payment URL.");window.location.assign(url.href);return;}setStatus(await request("/professional/status"));}catch(e){setError(e.message);}finally{setBusy(false);}}
 const enrollment=status?.enrollments?.["healthcare-de"], published=status?.courses?.["healthcare-de"];
 const hasPaidAccess=enrollment?.status==="paid" && Number.isFinite(enrollment.expiresAtMs) && enrollment.expiresAtMs>Date.now();
 const count=hasPaidAccess?Math.min(published?.publishedChapters||0,healthcareCourse.chapters.length):0;
 const available={...healthcareCourse,chapters:healthcareCourse.chapters.slice(0,count)};
 return <main className="professional-pilot"><header><h1>Falowen Professional German</h1>{professionalOnly?<button type="button" onClick={logout}>Sign out</button>:<Link to="/campus/account?tab=upgrade">← Back to Account</Link>}<p>Self-paced career language practice. No professional certification or clinical training.</p></header>{error&&<p role="alert">{error}</p>}{!status&&!error&&<p role="status">Checking professional enrollment…</p>}
 {courses.map(c=>{const live=c.id==="healthcare-de";const record=status?.enrollments?.[c.id];return <section key={c.id}><h2>{c.title}</h2><p>{c.level} · {live?"Paid self-learning · Chapter 1 prepared · further chapters in development":"Coming soon"}</p><ProfessionalPrice quote={fxQuote} priceGhs={status?.courses?.[c.id]?.priceGhs} />{live?<>{!enrollment&&<button disabled={!status||busy} onClick={()=>action("/professional/enroll",{courseId:c.id})}>Register interest</button>}{enrollment&&<p>Access: {hasPaidAccess?"Paid enrollment":"Locked · Full payment required"}</p>}{!hasPaidAccess&&<><p>No free trial or free lessons. {published?.purchaseAvailable?"Pay in full to unlock released chapters.":"Checkout is not yet available."}</p><details><summary>View planned syllabus</summary><ol>{c.syllabus.map((title,i)=><li key={title}>{title} — {i===0?"Prepared":"Not yet released"}</li>)}</ol></details></>}{published?.purchaseAvailable&&!hasPaidAccess&&<button disabled={busy} onClick={()=>action("/professional/checkout",{courseId:c.id})}>Continue to secure payment</button>}</>:<button disabled={!status||busy||Boolean(record)} onClick={()=>action("/professional/enroll",{courseId:c.id})}>{record?"Interest registered":"Register interest"}</button>}</section>})}
 {hasPaidAccess&&count>0&&<ProfessionalChapter production uid={user.uid} course={available} chapterIndex={Math.min(chapter,count-1)} setChapterIndex={setChapter} key={user.uid+":"+Math.min(chapter,count-1)}/>}
 </main>;
}
