import React,{useState} from "react";
import { authorizeLinkedIn,disconnectLinkedIn,linkedInStatus,linkedinEnabled } from "../services/linkedinAuth";
export default function LinkedInAccountPanel({user}) {
  const [state,setState]=useState(null),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
  if(!linkedinEnabled||!user)return null;
  async function act(action){
    setBusy(true);setMessage("");
    try{
      const result=action==="connect"?await authorizeLinkedIn("link",user):action==="disconnect"?await disconnectLinkedIn(user):await linkedInStatus(user);
      setState({uid:user.uid,linked:result.linked});
      setMessage(result.linked?"LinkedIn is connected.":action==="disconnect"?"LinkedIn disconnected.":"LinkedIn is not connected.");
    }catch(err){setMessage(err.message||"LinkedIn request failed.");}finally{setBusy(false);}
  }
  return <section style={{border:"1px solid #dbe4ef",borderRadius:12,padding:16,display:"grid",gap:10}}>
    <strong>LinkedIn sign-in</strong><p>Connect LinkedIn to your existing Falowen account. Your enrolments and results stay on the same account. Sign in again first if prompted.</p>
    <button type="button" disabled={busy} onClick={()=>act("check")}>Check connection</button>
    {state?.uid===user.uid&&state.linked?<button type="button" disabled={busy} onClick={()=>act("disconnect")}>Disconnect LinkedIn</button>:<button type="button" disabled={busy} onClick={()=>act("connect")}>Connect LinkedIn</button>}
    {message&&<p role="status">{message}</p>}
  </section>;
}
