import React,{useEffect,useState} from "react";
import {loadPublicKiswahiliClasses,publicClassLabel} from "../services/publicClassCatalogService";
import {getBackendUrl} from "../services/backendUrl";
import {useFalowenUsdGhsRate,approximateUsd} from "../lib/falowenFxRate";

export default function KiswahiliEnrollmentPanel({user,studentProfile,paymentsEnabled}){
 const [classes,setClasses]=useState([]),[selected,setSelected]=useState(""),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(""),[ready,setReady]=useState(false);
 const quote=useFalowenUsdGhsRate(),usd=approximateUsd(3000,quote);
 const code=studentProfile?.studentCode||"";
 useEffect(()=>{
  let active=true;
  loadPublicKiswahiliClasses().then(rows=>{
   if(!active)return;
   setClasses(rows);
   let preference="";
   try{if(code)preference=sessionStorage.getItem("falowen:kiswahili-class:"+code)||"";}catch{}
   setSelected(rows.find(c=>c.id===preference)?.id||(rows.length===1?rows[0].id:""));
  }).catch(()=>{if(active)setError("Unable to load classes. Contact admissions.");}).finally(()=>{if(active)setLoading(false);});
  return()=>{active=false;};
 },[code]);
 async function prepare(){
  if(!user||busy||!selected||!paymentsEnabled)return;
  setBusy(true);setError("");
  try{
   const response=await fetch(getBackendUrl()+"/billing/prepare-kiswahili",{method:"POST",headers:{Authorization:"Bearer "+await user.getIdToken(),"Content-Type":"application/json"},body:JSON.stringify({classId:selected})});
   const result=await response.json().catch(()=>({}));
   if(!response.ok||!result.ok)throw Error(result.error||"Unable to prepare tuition.");
   setReady(true);
  }catch(e){setError(e.message);}
  finally{setBusy(false);}
 }
 return <section className="fw-account-billing" aria-label="Kiswahili A1 enrollment">
  <h2>Register for a Kiswahili A1 live class</h2>
  <div className="fw-account-tuition"><strong>Full course fee: GH₵3,000</strong>{usd&&<p>≈ {usd} USD (indicative)</p>}
  <p>Pay in full or begin with GH₵2,000 tuition and pay the remaining GH₵1,000 within one month. Paystack processing fees are shown at checkout.</p>
  <p>Your existing trial is unchanged until payment is confirmed. Confirmed payment activates your course contract.</p></div>
  {ready?<p role="status">Your tuition record is ready. Your billing panel will update automatically. If it does not, refresh this page.</p>:loading?<p role="status">Loading published classes…</p>:classes.length?<><label htmlFor="kiswahili-billing-class">Choose your class</label><select id="kiswahili-billing-class" value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Select a class</option>{classes.map(c=><option key={c.id} value={c.id}>{publicClassLabel(c)}</option>)}</select>
  <button type="button" className="fw-billing-pay" disabled={!selected||busy||!paymentsEnabled} onClick={prepare}>{busy?"Preparing tuition…":"Continue to payment options"}</button></>:<p>No published Kiswahili class is currently open. Contact admissions.</p>}
  {!paymentsEnabled&&<p>Online payment is temporarily unavailable.</p>}{error&&<p role="alert">{error}</p>}
  <a href="https://wa.me/233241113054">Contact admissions</a>
 </section>;
}
