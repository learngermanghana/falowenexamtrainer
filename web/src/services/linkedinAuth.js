import { getBackendUrl } from "./backendUrl";
// No extra Vercel flag is required. The API fails closed if LinkedIn credentials are missing.
const allowedOrigins = new Set(["https://falowen.app","https://www.falowen.app"]);
export const linkedinEnabled = typeof window !== "undefined" && allowedOrigins.has(window.location.origin);
const hex = bytes => Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,"0")).join("");
async function request(path,method,user,body) {
  const token=user?await user.getIdToken(true):null;
  const response=await fetch(getBackendUrl()+"/auth/linkedin/"+path,{method,headers:{...(token?{Authorization:"Bearer "+token}:{}),"Content-Type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});
  const result=await response.json();
  if(!response.ok)throw Error(result.error||"LinkedIn request failed.");
  return result;
}
export const linkedInStatus=user=>request("status","GET",user);
export const disconnectLinkedIn=user=>request("disconnect","POST",user,{});
export async function authorizeLinkedIn(mode,user) {
  if(!linkedinEnabled||!allowedOrigins.has(window.location.origin))throw Error("LinkedIn sign-in is unavailable on this site.");
  const popup=window.open("","_blank","popup,width=560,height=740");
  if(!popup)throw Error("Allow pop-ups for Falowen and try again.");
  let dispose=()=>{};
  try {
    const proof=hex(window.crypto.getRandomValues(new Uint8Array(32)));
    const proofHash=hex(await window.crypto.subtle.digest("SHA-256",new TextEncoder().encode(proof)));
    const start=await request("start","POST",user,{mode,proofHash});
    const authorization=new URL(start.url);
    if(authorization.origin!=="https://www.linkedin.com"||authorization.pathname!=="/oauth/v2/authorization")throw Error("Invalid authorization destination.");
    const result=await new Promise((resolve,reject)=>{
      const listener=event=>{
        if(!allowedOrigins.has(event.origin)||event.source!==popup||event.data?.type!=="falowen-linkedin"||event.data.state!==start.state)return;
        if(event.data.error||!event.data.code)reject(Error("LinkedIn authorization cancelled."));
        else resolve(event.data);
      };
      const deadline=window.setTimeout(()=>reject(Error("LinkedIn authorization timed out.")),600000);
      const closed=window.setInterval(()=>{if(popup.closed)reject(Error("LinkedIn window closed. Try again."));},1000);
      dispose=()=>{window.removeEventListener("message",listener);window.clearTimeout(deadline);window.clearInterval(closed);};
      window.addEventListener("message",listener);
      popup.location.href=authorization.href;
    });
    return await request("complete","POST",user,{state:result.state,code:result.code,proof});
  } finally {dispose();if(!popup.closed)popup.close();}
}
