(function () {
  "use strict";
  if (!window.FalowenUnifiedCatalogueMode) return;
  const LEVELS = {A1:"Beginner",A2:"Elementary",B1:"Intermediate",B2:"Upper intermediate",C1:"Advanced",C2:"Proficiency"};
  const LABEL = {german:"German",swahili:"Kiswahili"};
  const validSlug = value => /^[a-z0-9-]+$/.test(String(value || ""));
  const privateCourse = c => c.publicVisible === false || c.registrationOpen === false || c.private || c.invitationOnly || c.inviteOnly || c.isPrivate || c.institutionOnly || c.institutionId || c.universityInvitationCode || /^(private|invite|invitation|invitation-only)$/i.test(c.visibility || "");
  function publicRows(data, today = new Date().toISOString().slice(0,10)) {
    const result = new Map();
    for (const [language,rows] of [["german",data.classes],["swahili",data.swahiliClasses]]) {
      for (const c of Array.isArray(rows) ? rows : []) {
        if (!c || !validSlug(c.slug) || !LEVELS[c.level] || !c.title || privateCourse(c)) continue;
        if (c.language && !(language === "swahili" ? /^(swahili|kiswahili)$/i.test(c.language) : /^german$/i.test(c.language))) continue;
        if (/^(draft|closed|archived|inactive|graduated|cancelled|canceled)$/i.test(c.status || "")) continue;
        if (language === "swahili" && (data.catalogSource !== "firestore" || c.publicVisible !== true || c.registrationOpen !== true || !c.startDate)) continue;
        const self = c.availability === "always" || c.isSelfLearning;
        const enquiry = c.availability === "enquiry";
        if (!self && !enquiry && (!c.startDate || (c.endDate && c.endDate < today) || (!c.endDate && c.startDate < today && c.status !== "active"))) continue;
        result.set(language+":"+c.slug,{...c,language,self,enquiry});
      }
    }
    return [...result.values()].sort((a,b) => Number(a.self||a.enquiry)-Number(b.self||b.enquiry) || String(a.startDate || "9999").localeCompare(String(b.startDate || "9999")) || a.level.localeCompare(b.level) || a.title.localeCompare(b.title));
  }
  function filterRows(rows, language, level) {
    return rows.filter(c => (language==="all"||c.language===language)&&(level==="all"||c.level===level));
  }
  function brochureUrl(c) {
    return c.language==="swahili" ? "/classes/swahili/"+encodeURIComponent(c.slug)+"/" : "/classes/?class="+encodeURIComponent(c.slug)+"&open=1";
  }
  function placementUrl(language) {
    return "/placement-test?language="+language+"&source=classes_brochure";
  }
  function enquiryUrl(c) {
    return "https://wa.me/233241113054?text="+encodeURIComponent("Hello Falowen, I would like to enquire about "+LABEL[c.language]+" class "+c.title+".");
  }
  function registrationUrl(c) {
    if(c.enquiry) return enquiryUrl(c);
    return "/signup/?"+new URLSearchParams({class:c.slug,className:c.title,level:c.level,...(c.language==="swahili"?{program:"swahili"}:{})}).toString();
  }
  function node(tag,cls,text) {
    const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;
  }
  function add(parent,tag,cls,text) {const el=node(tag,cls,text);parent.append(el);return el;}
  function link(parent,cls,text,href) {const el=add(parent,"a",cls,text);el.href=href;return el;}
  function date(value) {
    const d=new Date(String(value||"")+"T00:00:00Z");
    return Number.isFinite(d.getTime()) ? new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(d):"";
  }
  function dates(c) {return c.self?"Start anytime":[date(c.startDate),date(c.endDate)].filter(Boolean).join(" – ")||"Next intake to be announced";}
  function meetings(c) {
    if(c.self)return "Flexible self-learning";
    return (Array.isArray(c.meetingDays)?c.meetingDays:[]).filter(s=>s.day&&s.startTime&&s.endTime).map(s=>s.day+" "+s.startTime+"–"+s.endTime).join(" · ")||"Schedule to be announced";
  }
  function zone(c) {return c.timezone||"Africa/Accra";}
  let usdRate=0, eurRate=0;
  function tuition(c) {return !c.centralPricing&&c.language==="swahili"&&c.level==="A1"?3000:Number(c.tuitionGhs);}
  function fee(c) {return tuition(c)>0?"GHS "+tuition(c).toLocaleString("en-GH"):"Fee on enquiry";}
  function usd(c) {return usdRate&&tuition(c)>0?"≈ "+new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(tuition(c)/usdRate)+" USD (indicative)":"";}
  function eur(c) {return eurRate&&tuition(c)>0?"≈ "+new Intl.NumberFormat("en-IE",{style:"currency",currency:"EUR"}).format(tuition(c)*eurRate)+" EUR (indicative)":"";}
  function estimates(c) {return [eur(c),usd(c)].filter(Boolean).join(" · ");}
  function showFee(parent,c) {
    if(c.coursePrice?.percent>0){
      add(parent,"s","uc-muted","GHS "+Number(c.coursePrice.original).toLocaleString("en-GH"));
      add(parent,"span","uc-tag",Number(c.coursePrice.percent)+"% off new enrollments");
    }
    add(parent,"strong","uc-fee",fee(c));
    if(c.coursePrice?.percent>0&&Number.isFinite(Date.parse(c.coursePrice.endsAt))){
      const deadline=new Intl.DateTimeFormat("en-GH",{dateStyle:"medium",timeStyle:"short",timeZone:"Africa/Accra"}).format(new Date(c.coursePrice.endsAt));
      add(parent,"small","uc-muted","Offer ends "+deadline+" (Ghana time)");
    }
    const estimate=add(parent,"small","uc-muted uc-usd",estimates(c));
    estimate.dataset.tuition=String(tuition(c));
    estimate.hidden=!estimates(c);
  }
  if(typeof window.fetch==="function") window.fetch("/api/fx/usd-ghs").then(response=>response.ok?response.json():null).then(quote=>{
    const rate=Number(quote?.usdToGhs);
    if(!Number.isFinite(rate)||rate<=0)return;
    usdRate=rate;
    const eurQuote=Number(quote?.ghsToEur);
    eurRate=Number.isFinite(eurQuote)&&eurQuote>0?eurQuote:0;
    document.querySelectorAll(".uc-usd").forEach(el=>{
      el.textContent=estimates({tuitionGhs:Number(el.dataset.tuition)});
      el.hidden=!el.textContent;
    });
  }).catch(()=>{});
  function card(c) {
    const article=node("article","uc-card");article.id=c.language+"-"+c.slug;
    const meta=add(article,"div","uc-card-meta");
    add(meta,"span","uc-tag",LABEL[c.language]+" · "+c.level+" "+LEVELS[c.level]);
    add(meta,"span","uc-status",c.self?"Self-learning":c.enquiry?"Enquiry":c.status==="active"?"In progress":"Upcoming");
    add(article,"h2","",c.title);
    add(article,"p","uc-date",dates(c));
    add(article,"p","uc-schedule",meetings(c));
    if(!c.self&&!c.enquiry)add(article,"small","uc-muted","Class time zone: "+zone(c));
    if(c.format)add(article,"p","uc-muted",c.format);
    showFee(article,c);
    const actions=add(article,"div","uc-actions");
    link(actions,"uc-button","View class details",brochureUrl(c));
    link(actions,"uc-button uc-outline",c.enquiry?"Enquire":"Register",registrationUrl(c));
    if(c.language==="german")link(article,"uc-back","Request a follow-up","/classes/?class="+encodeURIComponent(c.slug)+"&followup=1");
    return article;
  }
  const params=new URLSearchParams(location.search);
  const pathMatch=location.pathname.match(/^\/classes\/swahili\/([a-z0-9-]+)\/?$/);
  const requestedSlug=pathMatch?.[1] || params.get("class") || location.hash.slice(1);
  const explicitDetail=Boolean(pathMatch||(params.get("language")==="swahili"&&params.has("class")));
  let language=LABEL[params.get("language")]?params.get("language"):"all";
  let level=LEVELS[params.get("level")]?params.get("level"):"all";
  const root=document.querySelector("main.page");
  if(!root)return;
  root.replaceChildren();
  const shell=add(root,"div","uc-shell");
  const header=add(shell,"header","uc-hero");
  link(header,"uc-brand","FALOWEN","/");
  const headline=add(header,"h1","","Find your next language class");
  const intro=add(header,"p","","Compare German and Kiswahili courses, dates and schedules. Explore the brochure before registering.");
  const content=add(shell,"section","uc-content");
  const loading=add(content,"p","uc-notice","Loading published classes…");loading.setAttribute("role","status");
  const placement=parent=> {
    const panel=add(parent,"section","uc-placement");
    add(panel,"h2","","Not sure which level is right for you?");
    add(panel,"p","","Take a free placement test before choosing a class.");
    const links=add(panel,"div","uc-actions");
    (language==="all"?["german","swahili"]:[language]).forEach(lang=>link(links,"uc-button uc-outline",LABEL[lang]+" placement test",placementUrl(lang)));
  };
  function canonical(url) {
    document.querySelector('link[rel="canonical"]')?.setAttribute("href",new URL(url,"https://www.falowen.app").href);
  }
  function showDetail(c) {
    content.replaceChildren();headline.textContent=c.title;intro.textContent="Kiswahili · "+c.level+" "+LEVELS[c.level];
    document.title=c.title+" | Kiswahili class dates & fees | Falowen";
    canonical(brochureUrl(c));
    document.querySelector('meta[name="description"]')?.setAttribute("content",c.title+". Published class schedule, fees and Kiswahili enquiries.");
    link(content,"uc-back","← All Kiswahili classes","/classes/?language=swahili");
    const details=add(content,"section","uc-card uc-detail");
    add(details,"h2","","Class overview");
    add(details,"p","uc-date",dates(c));
    showFee(details,c);
    if(c.format)add(details,"p","",c.format);
    if(c.location)add(details,"p","","Location: "+c.location);
    if(c.totalSessions>0)add(details,"p","",c.totalSessions+" sessions");
    if(c.sessionMinutes>0)add(details,"p","",c.sessionMinutes+" minutes per session");
    add(details,"h2","","Weekly timetable");
    add(details,"p","uc-muted","Class time zone: "+zone(c)+". Weekly times follow the class time zone; local times may change with daylight saving.");
    add(details,"p","uc-schedule",meetings(c));
    if(Array.isArray(c.highlights)&&c.highlights.length){add(details,"h2","","Course highlights");const list=add(details,"ul","");c.highlights.forEach(item=>add(list,"li","",String(item)));}
    if(c.teacherName)add(details,"p","","Teacher: "+c.teacherName);
    const actions=add(details,"div","uc-actions");
    link(actions,"uc-button","Register",registrationUrl(c));
    link(actions,"uc-button uc-outline","Enquire on WhatsApp",enquiryUrl(c));
    const download=add(actions,"button","uc-button uc-outline","Download brochure");download.type="button";download.id="downloadBrochureButton";
    window.FalowenPublicBrochureData=()=>({language:"Kiswahili",level:c.level,classTitle:c.title,full:fee(c),usd:usd(c),eur:eur(c),dates:dates(c),timezone:zone(c),location:c.location||"",mode:c.format||"Live class",teacher:c.teacherName||"",sessions:c.totalSessions||0,sessionMinutes:c.sessionMinutes||0,meetings:(c.meetingDays||[]).filter(s=>s.day&&s.startTime&&s.endTime).map(s=>({day:s.day,time:s.startTime+"–"+s.endTime})),highlights:Array.isArray(c.highlights)?c.highlights:[],signupUrl:new URL(registrationUrl(c),location.origin).href});
    const copy=add(actions,"button","uc-button uc-outline","Copy class details");copy.type="button";
    const notice=add(details,"p","uc-muted","");notice.setAttribute("role","status");
    copy.addEventListener("click",async()=>{try{await navigator.clipboard.writeText([c.title,dates(c),meetings(c)+" ("+zone(c)+")",fee(c),estimates(c),new URL(brochureUrl(c),location.origin).href].join("\n"));notice.textContent="Class details copied.";}catch{notice.textContent="Please copy the class details manually.";}});
    add(details,"p","uc-muted","Register for Kiswahili through the Falowen signup page. All fees are in Ghana cedis; EUR and USD are indicative conversions. Contact admissions for payment and enrolment support.");
    window.FalowenBrochureVideo?.mountAfter(details, "swahili");
    language="swahili";placement(content);
  }
  function showLeadFirst(data,rows) {
    content.replaceChildren();
    document.title="Upcoming German and Kiswahili Classes | Falowen";canonical("/classes/");
    intro.textContent="Learn with Falowen online or in person. Choose your language and class to view the brochure.";
    shell.classList.add("uc-lead-first");
    const form=add(content,"form","uc-card uc-lead-form");
    add(form,"h2","","Choose your class");
    add(form,"p","uc-muted","Leave your details if you would like our admissions team to help you register. You can also open the brochure directly.");
    const field=(title,tag,type)=>{
      const wrap=add(form,"label","uc-lead-field",title);
      const input=add(wrap,tag,"");if(type)input.type=type;return input;
    };
    const lang=field("Language","select");
    for(const value of ["german","swahili"]){const option=add(lang,"option","",LABEL[value]);option.value=value;}
    const requested=rows.find(c=>c.slug===requestedSlug&&(language==="all"||c.language===language));
    lang.value=requested?.language||(language==="all"?"german":language);
    const classes=field("Select your class","select");classes.required=true;
    const unavailable=add(form,"p","uc-muted","");unavailable.setAttribute("role","status");
    function populate(preferred=""){
      const available=rows.filter(c=>c.language===lang.value);
      classes.replaceChildren();
      const first=add(classes,"option","","Select an available class");first.value="";
      for(const c of available){const option=add(classes,"option","",c.title+" · "+(c.self?"Start anytime":date(c.startDate)||"Next intake"));option.value=c.slug;}
      const preferredRow=available.find(c=>c.slug===preferred);
      const recommended=level!=="all"?available.find(c=>c.level===level):null;
      classes.value=preferredRow?.slug||recommended?.slug||"";
      unavailable.textContent=!available.length?"No published class is currently available for this language.":level!=="all"&&!recommended&&!preferredRow?"No class at your recommended level is currently published. Choose another class or contact admissions.":"";
      sync();
    }
    const name=field("Full name","input","text");name.required=true;name.maxLength=120;name.minLength=2;name.autocomplete="name";name.placeholder="Your full name";
    const phone=field("Phone / WhatsApp number","input","tel");phone.required=true;phone.maxLength=25;phone.autocomplete="tel";phone.placeholder="+233 20 123 4567";
    const email=field("Email address","input","email");email.required=true;email.maxLength=180;email.autocomplete="email";email.placeholder="you@example.com";
    const consentLabel=add(form,"label","uc-lead-consent");
    const consent=add(consentLabel,"input","");consent.type="checkbox";consent.required=true;
    add(consentLabel,"span","","I agree that Falowen may contact me by phone, WhatsApp or email about my selected class.");
    const trap=field("Leave this blank","input","text");trap.name="website";trap.tabIndex=-1;trap.autocomplete="off";trap.parentElement.hidden=true;
    const submit=add(form,"button","uc-button","Save my details & open brochure");submit.type="submit";
    const skip=add(form,"button","uc-lead-skip","Continue without submitting details");skip.type="button";
    const status=add(form,"p","uc-muted","");status.setAttribute("role","status");
    const support=add(form,"div","uc-lead-support");
    const test=link(support,"uc-back","Not sure of your level? Take the free placement test",placementUrl(lang.value));
    const contact=link(support,"uc-back","Contact admissions","https://wa.me/233241113054");contact.hidden=true;
    let busy=false,requestId="",lastPayload="";
    const selected=()=>rows.find(c=>c.language===lang.value&&c.slug===classes.value);
    function sync(){
      submit.disabled=busy||!selected();skip.disabled=busy||!selected();
      test.href=placementUrl(lang.value);contact.hidden=rows.some(c=>c.language===lang.value);
    }
    lang.addEventListener("change",()=>{level="all";populate();});
    classes.addEventListener("change",sync);
    skip.addEventListener("click",()=>{const c=selected();if(c&&!busy)location.assign(brochureUrl(c));});
    form.addEventListener("submit",async event=>{
      event.preventDefault();const c=selected();if(!c||busy||!form.reportValidity())return;
      const raw=phone.value.trim();
      if(!/^\+[0-9 ()-]{8,24}$/.test(raw)||!/^\+[1-9]\d{7,14}$/.test("+"+raw.replace(/\D/g,""))){
        status.textContent="Enter your phone number with its country code, for example +233.";phone.focus();return;
      }
      const payload={name:name.value.trim(),phone:"+"+raw.replace(/\D/g,""),email:email.value.trim(),consentToContact:consent.checked,language:c.language,classSlug:c.slug,classId:c.id||c.slug,className:c.title,level:c.level,startDate:c.startDate||"",endDate:c.endDate||"",website:trap.value};
      const signature=JSON.stringify(payload);
      if(signature!==lastPayload){requestId=typeof crypto.randomUUID==="function"?crypto.randomUUID():Date.now().toString(36)+"-"+Math.random().toString(36).slice(2)+"-"+Math.random().toString(36).slice(2);lastPayload=signature;}
      busy=true;sync();status.textContent="Saving your details…";
      try{
        const response=await fetch("/api/public/class-enquiries",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...payload,requestId})});
        const result=await response.json();
        if(!response.ok||result.ok!==true)throw Error(result.error||"Could not save your details.");
        // Store only the opaque lead ID, not contact details.
        try{localStorage.setItem("falowen:class-lead-id",result.id);}catch{}
        status.textContent="Details saved. Opening your brochure…";
        location.assign(brochureUrl(c));
      }catch(error){busy=false;sync();status.textContent=(error.message||"Could not save your details.")+" Please retry, or continue without submitting.";}
    });
    populate(requested?.slug||"");
    if(data.catalogSource!=="firestore")add(form,"small","uc-muted","Live class dates are temporarily unavailable. Only verified available options are shown.");
  }
  function showCatalogue(data,rows) {
    content.replaceChildren();
    document.title="Upcoming German and Kiswahili Classes | Falowen";canonical("/classes/");
    const filters=add(content,"div","uc-filters");
    const languages=add(filters,"div","uc-language-tabs");languages.setAttribute("aria-label","Filter by language");
    const buttons={};
    for(const lang of ["all","german","swahili"]){const b=add(languages,"button","",lang==="all"?"All languages":LABEL[lang]);b.type="button";buttons[lang]=b;b.addEventListener("click",()=>{language=lang;refresh(true);});}
    const levelField=add(filters,"label","uc-level","Level");
    const select=add(levelField,"select","");select.setAttribute("aria-label","Filter by level");select.addEventListener("change",()=>{level=select.value;refresh(true);});
    const status=add(content,"p","uc-muted");status.setAttribute("role","status");
    const grid=add(content,"div","uc-grid");
    const testArea=add(content,"div","");
    function refresh(updateUrl) {
      const available=[...new Set(rows.filter(c=>language==="all"||language===c.language).map(c=>c.level))].sort();
      // Retain the recommended placement level even if no class is currently available.
      if(level!=="all"&&!available.includes(level))available.push(level);
      select.replaceChildren();for(const value of ["all",...available.sort()]){const o=add(select,"option","",value==="all"?"All levels":value+" · "+LEVELS[value]);o.value=value;}select.value=level;
      for(const [lang,b] of Object.entries(buttons))b.setAttribute("aria-pressed",String(language===lang));
      const visible=filterRows(rows,language,level);
      status.textContent=visible.length+" class "+(visible.length===1?"option":"options")+(data.catalogSource!=="firestore"?" · Live dates temporarily unavailable":"");
      grid.replaceChildren(...visible.map(card));
      if(!visible.length){const empty=add(grid,"section","uc-card");add(empty,"h2","","No matching published class");add(empty,"p","","Ask admissions about the next intake, or change your filters.");link(empty,"uc-button","Contact admissions","https://wa.me/233241113054?text="+encodeURIComponent("Hello Falowen, I would like to enquire about "+(LABEL[language]||"language")+" "+(level==="all"?"":level)+" classes."));}
      testArea.replaceChildren();placement(testArea);
      if(updateUrl){const url=new URL(location.href);url.searchParams.delete("class");url.searchParams.delete("slug");url.hash="";if(language==="all")url.searchParams.delete("language");else url.searchParams.set("language",language);if(level==="all")url.searchParams.delete("level");else url.searchParams.set("level",level);history.replaceState(null,"",url);}
    }
    refresh(false);
    if(requestedSlug){const target=rows.find(c=>c.slug===requestedSlug);if(target){language=target.language;level=target.level;refresh(false);document.getElementById(target.language+"-"+target.slug)?.scrollIntoView?.({block:"start"});}}
  }
  window.FalowenLoadClassCatalog().then(data=>{
    const rows=publicRows(data);
    const match=rows.find(c=>c.language==="swahili"&&c.slug===requestedSlug);
    if(match&&(explicitDetail||location.hash||params.has("class"))){showDetail(match);return;}
    if(explicitDetail){content.replaceChildren();add(content,"h2","","Class unavailable");add(content,"p","","This class is not currently published for public enquiries.");link(content,"uc-button","Browse Kiswahili classes","/classes/?language=swahili");return;}
    if(params.get("browse")==="1")showCatalogue(data,rows);else showLeadFirst(data,rows);
  }).catch(()=>{loading.textContent="The class catalogue could not be loaded. Please refresh or contact admissions.";link(content,"uc-button","Contact admissions","https://wa.me/233241113054");placement(content);});
})();