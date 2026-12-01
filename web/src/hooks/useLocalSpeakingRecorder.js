import {useCallback,useEffect,useRef,useState} from "react";

// Local-only MediaRecorder. No uploads, recognition, IndexedDB or storage.
// Invalidate late permission grants and recorder callbacks on reset/unmount.
const release=stream=>stream?.getTracks().forEach(track=>track.stop());
export default function useLocalSpeakingRecorder(){
 const [status,setStatus]=useState("idle"),[url,setUrl]=useState(""),[error,setError]=useState("");
 const session=useRef({generation:0,recorder:null,stream:null,url:"",timer:null});
 const supported=typeof window!=="undefined"&&!!navigator.mediaDevices?.getUserMedia&&typeof window.MediaRecorder==="function"&&typeof URL.createObjectURL==="function";
 const clear=useCallback((update=true)=>{
  const s=session.current;
  s.generation++;
  if(s.timer!==null)clearTimeout(s.timer);s.timer=null;
  if(s.recorder){s.recorder.ondataavailable=null;s.recorder.onstop=null;s.recorder.onerror=null;if(s.recorder.state!=="inactive"){try{s.recorder.stop();}catch{}}}
  release(s.stream);s.stream=null;s.recorder=null;
  if(s.url)URL.revokeObjectURL(s.url);s.url="";
  if(update){setUrl("");setStatus("idle");setError("");}
 },[]);
 useEffect(()=>()=>clear(false),[clear]);
 const stop=useCallback(()=>{
  const s=session.current;
  if(s.timer!==null)clearTimeout(s.timer);s.timer=null;
  if(s.recorder?.state==="recording"){
   try{setStatus("finishing");s.recorder.stop();release(s.stream);s.stream=null;}
   catch{clear();setError("Could not finish recording. You can still practise without recording.");}
  }else if(!s.recorder){clear();}
 },[clear]);
 const start=useCallback(async(seconds)=>{
  if(!supported)return;
  clear();const s=session.current,token=s.generation;setStatus("requesting");
  let stream;
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:true});
   if(s.generation!==token){release(stream);return;}
   s.stream=stream;
   const recorder=new window.MediaRecorder(stream),chunks=[];
   s.recorder=recorder;
   recorder.ondataavailable=e=>{if(s.generation===token&&e.data?.size)chunks.push(e.data);};
   recorder.onstop=()=>{
    if(s.generation!==token)return;
    if(s.timer!==null)clearTimeout(s.timer);s.timer=null;
    release(s.stream);s.stream=null;s.recorder=null;
    if(!chunks.length){setStatus("idle");setError("No audio was captured. Try again or continue without recording.");return;}
    try{
     const blob=new Blob(chunks,{type:recorder.mimeType||chunks[0].type||"audio/webm"});
     s.url=URL.createObjectURL(blob);setUrl(s.url);setStatus("ready");
    }catch{setStatus("idle");setError("Audio playback is not available on this device.");}
   };
   recorder.onerror=()=>{if(s.generation===token){clear();setError("Recording failed. Practise without recording or try again.");}};
   recorder.start();
   setStatus("recording");
   s.timer=setTimeout(stop,Math.min(60,Math.max(1,Number(seconds)||30))*1000);
  }catch{
   if(s.generation!==token){release(stream);return;}
   clear();setError("Microphone unavailable or permission declined. You can still practise without recording.");
  }
 },[clear,stop,supported]);
 return {supported,status,url,error,start,stop,clear};
}
