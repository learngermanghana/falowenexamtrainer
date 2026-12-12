import React,{useEffect,useRef,useState} from "react";

// The parent keeps the immediate device copy. Only paid workspaces sync.
export default function ProfessionalDraftSync({request,courseId,unitId,storageKey,draft,restore}){
 const path="/professional/draft/"+encodeURIComponent(courseId)+"/"+encodeURIComponent(unitId);
 const marker=storageKey+":sync";
 const [base,setBase]=useState(null),[conflict,setConflict]=useState(null);
 const [status,setStatus]=useState("Checking account draft…"),[retry,setRetry]=useState(0);
 const latest=useRef(draft),busy=useRef(false);
 latest.current=draft;
 const serialized=JSON.stringify(draft);
 function remember(revision,value){
  try{localStorage.setItem(marker,JSON.stringify({revision,value}));}catch{/* Ask before replacing an untracked device copy. */}
  setBase({revision,value});
  setStatus("Saved to your account");
 }
 function useAccount(remote){
  const value=JSON.stringify(remote.draft);
  remember(remote.revision,value);
  restore(remote.draft);
  setConflict(null);
 }
 useEffect(()=>{
  let active=true;
  request(path).then(remote=>{
   if(!active)return;
   const local=JSON.stringify(latest.current);
   let previous;
   try{previous=JSON.parse(localStorage.getItem(marker));}catch{/* Device storage unavailable */}
   if(!remote.draft){
    const blank=Object.values(latest.current).every(group=>!Object.keys(group).length);
    setBase({revision:0,value:blank?local:null});
    setStatus(blank?"Account sync ready":"Saving draft…");
   }else if(local===JSON.stringify(remote.draft)){
    remember(remote.revision,local);
   }else if(previous?.revision===remote.revision){
    setBase(previous);
   }else if(previous?.value===local||(!previous&&Object.values(latest.current).every(group=>!Object.keys(group).length))){
    useAccount(remote);
   }else setConflict(remote);
  }).catch(()=>{if(active)setStatus("Account draft unavailable");});
  return ()=>{active=false;};
 },[request,path,retry]); // eslint-disable-line react-hooks/exhaustive-deps
 async function save(){
  if(busy.current||!base||conflict)return;
  busy.current=true;
  setStatus("Saving draft…");
  try{
   const saved=await request(path,{revision:base.revision,draft});
   remember(saved.revision,serialized);
  }catch{
   setBase(null);
   setStatus("Account draft unavailable");
  }finally{busy.current=false;}
 }
 const dirty=base&&base.value!==serialized;
 useEffect(()=>{
  if(!dirty||conflict)return;
  const timer=setTimeout(save,1500);
  return ()=>clearTimeout(timer);
 },[serialized,base,conflict]); // eslint-disable-line react-hooks/exhaustive-deps
 if(conflict)return <aside role="alert">Two different drafts exist. Choose the version to keep.
  <button onClick={()=>useAccount(conflict)}>Load account copy</button>
  <button onClick={()=>{setBase({revision:conflict.revision,value:null});setConflict(null);}}>Keep device copy</button>
 </aside>;
 return <div role="status">{dirty?"Changes pending account sync":status}
  {dirty&&<button onClick={save}>Save now</button>}
  {status==="Account draft unavailable"&&<button onClick={()=>{setStatus("Checking account draft…");setRetry(n=>n+1);}}>Retry sync</button>}
 </div>;
}
