// Only allowlisted diagnostic codes and field names are shared; never raw exceptions.
export const TOPICS = {continue:"I cannot continue my registration",class:"I cannot select a class",payment:"I have a payment problem",account:"I cannot create my account",enquiry:"I have a general course enquiry",other:"Other"};
export const FIELD_LABELS = {firstName:"First name",middleName:"Middle name",lastName:"Last name",name:"Full name",nameConfirmed:"Name confirmation",email:"Email",password:"Password",confirmPassword:"Password confirmation",courseType:"Course type",selectedLevel:"Level",selectedClass:"Class selection",initialPaymentAmount:"Payment choice",phone:"Phone",address:"Address",location:"City or town",countryCode:"Country",emergencyContactPhone:"Emergency contact",consent:"Consent"};
export const ERROR_MESSAGES = {REQUIRED_FIELDS:"Complete or correct the listed fields.",CLASS_REQUIRED:"Choose an available class.",CLASS_LOAD_FAILED:"The class list could not be loaded. Retry loading classes.",CLASS_LOADING:"The class list is still loading.",NO_CLASSES:"No classes are available for this level.",NETWORK_ERROR:"The connection failed. Check your internet connection.",PERMISSION_DENIED:"Registration access was denied.",DUPLICATE_ACCOUNT:"An existing account may need verification or recovery.",VERIFICATION_UNAVAILABLE:"Registration verification is temporarily unavailable.",PROFILE_INCOMPLETE:"Your sign-in may exist; resume with the same email and password.",INVALID_FIELDS:"Correct the listed fields.",REGISTRATION_PENDING:"Registration is taking longer than expected. Do not submit again while it is processing.",REGISTRATION_FAILED:"The account could not be created.",PAYMENT_FAILED:"Payment could not be completed."};
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const clean=(value,max=120)=>typeof value==="string"?value.replace(/[\r\n\u0000-\u001f\u007f]/g," ").trim().slice(0,max):"";
const safeLabel=value=>clean(value).replace(/https?:\/\/\S+|\S+@\S+|\b\d{7,}\b|\b[A-Za-z0-9_-]{24,}\b/g,"[redacted]");
const uuid=()=>globalThis.crypto?.randomUUID?.()||"xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g,c=>{const n=Math.random()*16|0;return (c==="x"?n:(n&3)|8).toString(16)});
export const newSupportReference=()=> "REG-"+uuid();
export const safeServerReference=value=>typeof value==="string"&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)?value:"";
export function errorCode(error){const code=error?.code;return ({"auth/email-already-in-use":"DUPLICATE_ACCOUNT","auth/duplicate-review-required":"DUPLICATE_ACCOUNT","auth/duplicate-check-unavailable":"VERIFICATION_UNAVAILABLE","auth/profile-creation-incomplete":"PROFILE_INCOMPLETE","auth/student-code-conflict":"REGISTRATION_FAILED","auth/invalid-email":"INVALID_FIELDS","auth/weak-password":"INVALID_FIELDS","auth/emergency-contact-matches-student":"INVALID_FIELDS","auth/network-request-failed":"NETWORK_ERROR","permission-denied":"PERMISSION_DENIED","firestore/permission-denied":"PERMISSION_DENIED","unavailable":"NETWORK_ERROR"})[code]||"REGISTRATION_FAILED";}
export function diagnostic({code,fields=[],action,step,program,level,className,serverReference,at=Date.now()}){
  const safeCode=has(ERROR_MESSAGES,code)?code:"REGISTRATION_FAILED";
  return {code:safeCode,fields:[...new Set(fields.filter(f=>has(FIELD_LABELS,f)))],action:["Continue","Create account","Load classes","Select class","Payment"].includes(action)?action:"Not recorded",step:[1,2,3].includes(step)?step:1,program:program==="swahili"?"swahili":"german",level:/^[ABC][12]$/.test(level||"")?level:"",className:safeLabel(className),serverReference:safeServerReference(serverReference),at,reference:newSupportReference()};
}
export function activeDiagnostic(entry,context,now=Date.now()){
  if(!entry||now-entry.at>30*60*1000||entry.program!==context.program||entry.level!==context.level)return null;
  if(entry.step!==context.step && entry.action!=="Create account")return null;
  if(entry.className!==safeLabel(context.className)&&entry.action!=="Create account")return null;
  return entry;
}
export function sanitizeExplanation(value){return clean(value,600).replace(/https?:\/\/\S+|\bBearer\s+\S+|\b(?:password|passcode|pin|otp|token|secret|cvv|cvc|card(?: number)?|api[_ -]?key)\s*[:=]\s*[^\s,;]+|\b(?:\d[ -]?){13,19}\b|\b[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b|\b\S+@\S+\b/gi,"[redacted]");}
export function meaningfulExplanation(value){const s=sanitizeExplanation(value).replace(/\[redacted\]/g,"");const letters=s.toLowerCase().match(/\p{L}/gu)||[];return s.trim().length>=12&&letters.length>=8&&new Set(letters).size>=4;}
export function deviceSummary(ua=""){const os=/Android/i.test(ua)?"Android":/iPhone|iPad|iPod/i.test(ua)?"iOS":/Windows/i.test(ua)?"Windows":/Macintosh/i.test(ua)?"macOS":/Linux/i.test(ua)?"Linux":"Unknown OS";const browser=/Edg\//i.test(ua)?"Edge":/OPR\//i.test(ua)?"Opera":/Firefox|FxiOS/i.test(ua)?"Firefox":/Chrome|CriOS/i.test(ua)?"Chrome":/Safari/i.test(ua)?"Safari":"Unknown browser";return os+" / "+browser;}
export function relevantDiagnostic(entry,topic){if(!entry||topic==="enquiry")return null;if(topic==="class"&&!["CLASS_REQUIRED","CLASS_LOAD_FAILED","CLASS_LOADING","NO_CLASSES"].includes(entry.code))return null;if(topic==="payment"&&entry.action!=="Payment"&&!entry.fields.includes("initialPaymentAmount"))return null;if(topic==="account"&&entry.action!=="Create account")return null;return entry;}
export function buildApplicationSupportMessage({name,program,level,className,step,entry,topic,problem,device,reference,synced,lastAction}={}){
 const enquiry=topic==="enquiry", e=relevantDiagnostic(entry,topic), explanation=sanitizeExplanation(problem);
 if(!has(TOPICS,topic)||(!e&&!meaningfulExplanation(explanation)))return "";
 const steps=["Your account","Your learning","Contact details"];
 const lines=[enquiry?"Hello Falowen, I have a course enquiry.":"Hello Falowen, I need help with my application.","","Name: "+(safeLabel(name)||"Not provided")];
 if(!enquiry)lines.push("Current step: "+step+" of 3 — "+(steps[step-1]||"Application"));
 lines.push("Selected language: "+(program==="swahili"?"Kiswahili":"German"),"Selected level: "+(safeLabel(level)||"Not selected"));
 if(!enquiry){lines.push("Selected class: "+(safeLabel(className)||"Not selected"),"Support topic: "+TOPICS[topic],"Last action: "+(e?.action||lastAction||"Not recorded"));if(e){lines.push("Detected error: "+ERROR_MESSAGES[e.code],"Error code: "+e.code,"Affected fields: "+(e.fields.map(f=>FIELD_LABELS[f]).join(", ")||"None recorded"),"Error time: "+new Date(e.at).toISOString());if(e.serverReference)lines.push("Backend reference: "+e.serverReference);}else lines.push("Problem reported by applicant (no matching system error).");lines.push("Device: "+(device||"Unknown"),"Reference ID: "+reference+(synced?"":" (not synced — use this message)"));}
 if(explanation)lines.push((enquiry?"Enquiry: ":"Additional explanation: ")+explanation);
 return lines.join("\n");
}
