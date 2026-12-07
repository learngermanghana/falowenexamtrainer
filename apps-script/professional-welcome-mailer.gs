// RETIRED: Professional welcome delivery now uses the existing Student Automations
// web app (v5.24+) and its LEVEL_ENROLLMENT_SYNC_SECRET.
// Do not deploy this legacy standalone receiver. See docs/professional-enrolment-journey.md.
// Deploy as a separate Apps Script web app, run as owner. Keep token in Script Properties.
function doPost(e) {
 var reply=x=>ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON);
 try {
  var input=JSON.parse((e&&e.postData&&e.postData.contents)||"{}"),props=PropertiesService.getScriptProperties();
  var token=props.getProperty("PROFESSIONAL_MAILER_TOKEN");
  if(!token||input.token!==token)return reply({ok:false,error:"Unauthorized"});
  if(!/^professional_[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(String(input.id||""))||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(input.to||""))||!String(input.subject||"").startsWith("Welcome to Falowen Professional German")||String(input.subject).length>180||String(input.text||"").length>12000)return reply({ok:false,error:"Invalid request"});
  var lock=LockService.getScriptLock();lock.waitLock(5000);
  try{
   var key="sent_"+input.id;
   if(props.getProperty(key))return reply({ok:true,sent:true,duplicate:true});
   if(MailApp.getRemainingDailyQuota()<1)return reply({ok:false,error:"Mail quota reached"});
   MailApp.sendEmail({to:input.to,subject:input.subject,body:input.text,name:"Falowen",replyTo:"learngermanghana@gmail.com"});
   props.setProperty(key,new Date().toISOString());
   return reply({ok:true,sent:true});
  }finally{lock.releaseLock();}
 }catch(error){return reply({ok:false,error:"Sending failed"});}
}
