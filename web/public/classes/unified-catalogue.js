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
  let usdRate=0;
  let activeDetail=null;
  function tuition(c) {return c.language==="swahili"&&c.level==="A1"?3000:Number(c.tuitionGhs);}
  function fee(c) {return tuition(c)>0?"GHS "+tuition(c).toLocaleString("en-GH"):"Fee on enquiry";}
  function usd(c) {return usdRate&&tuition(c)>0?"≈ "+new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(tuition(c)/usdRate)+" USD (indicative)":"";}
  function showFee(parent,c) {
    add(parent,"strong","uc-fee",fee(c));
    const estimate=add(parent,"small","uc-muted uc-usd",usd(c));
    estimate.dataset.tuition=String(tuition(c));
    estimate.hidden=!usd(c);
  }
  if(typeof window.FalowenLoadBrochureFx==="function") window.FalowenLoadBrochureFx().then(quote=>{
    const rate=Number(quote?.usdToGhs);
    if(!Number.isFinite(rate)||rate<=0)return;
    usdRate=rate;
    document.querySelectorAll(".uc-usd").forEach(el=>{
      el.textContent=usd({tuitionGhs:Number(el.dataset.tuition)});
      el.hidden=!el.textContent;
    });
    if(activeDetail) syncHero(activeDetail);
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
  function syncHero(c) {
    window.dispatchEvent(new CustomEvent("falowen:brochure-rendered",{detail:{course:{...c,language:"Kiswahili",tuitionGhs:tuition(c),indicativeUsd:usd(c)}}}));
  }
  function showDetail(c) {
    activeDetail=c;
    content.replaceChildren();headline.textContent=c.title;intro.textContent="Kiswahili · "+c.level+" "+LEVELS[c.level];
    document.title=c.title+" | Kiswahili class dates & fees | Falowen";
    canonical(brochureUrl(c));
    document.querySelector('meta[name="description"]')?.setAttribute("content",c.title+". Published Kiswahili class schedule, GHS and indicative USD tuition, registration and downloadable brochure.");
    link(content,"uc-back","← All Kiswahili classes","/classes/?language=swahili");
    const details=add(content,"section","uc-card uc-detail");
    add(details,"h2","","Class overview");
    add(details,"p","uc-date",dates(c));
    showFee(details,c);
    if(c.format)add(details,"p","",c.format);
    if(c.location)add(details,"p","","Location: "+c.location);
    if(c.totalSessions>0)add(details,"p","",c.totalSessions+" sessions");
    if(c.sessionMinutes>0)add(details,"p","",c.sessionMinutes+" minutes per session");
    const timetableHeading=add(details,"h2","","Weekly timetable");timetableHeading.id="meeting-times-section";
    add(details,"p","uc-muted","Class time zone: "+zone(c)+". Weekly times follow the class time zone; local times may change with daylight saving.");
    add(details,"p","uc-schedule",meetings(c));
    const local=window.FalowenBrochureLocalTimes?.(c);
    if(local)add(details,"p","uc-muted","Your local time: "+local);
    if(Array.isArray(c.highlights)&&c.highlights.length){add(details,"h2","","Course highlights");const list=add(details,"ul","");c.highlights.forEach(item=>add(list,"li","",String(item)));}
    if(c.teacherName)add(details,"p","","Teacher: "+c.teacherName);
    const actions=add(details,"div","uc-actions");
    const register=link(actions,"uc-button","Register",registrationUrl(c));register.id="mainSignupCta";
    link(actions,"uc-button uc-outline","Enquire on WhatsApp",enquiryUrl(c));
    const download=add(actions,"button","uc-button uc-outline","Download brochure");download.type="button";download.id="downloadBrochureButton";
    window.FalowenPublicBrochureData=()=>({language:"Kiswahili",level:c.level,classTitle:c.title,full:fee(c),usd:usd(c),dates:dates(c),timezone:zone(c),location:c.location||"",mode:c.format||"Live class",teacher:c.teacherName||"",sessions:c.totalSessions||0,sessionMinutes:c.sessionMinutes||0,meetings:(c.meetingDays||[]).filter(s=>s.day&&s.startTime&&s.endTime).map(s=>({day:s.day,time:s.startTime+"–"+s.endTime})),highlights:Array.isArray(c.highlights)?c.highlights:[],signupUrl:new URL(registrationUrl(c),location.origin).href});
    link(actions,"uc-button uc-outline","Preview Day 1","/swahili/day-1");
    const share=add(actions,"button","uc-button uc-outline","Share class");share.type="button";
    const copy=add(actions,"button","uc-button uc-outline","Copy class details");copy.type="button";
    const notice=add(details,"p","uc-muted","");notice.setAttribute("role","status");
    share.addEventListener("click",async()=>{const url=new URL(brochureUrl(c),location.origin).href;try{if(navigator.share){await navigator.share({title:c.title,url});}else{await navigator.clipboard.writeText(url);notice.textContent="Class link copied.";}}catch(error){if(error.name!=="AbortError")notice.textContent="Share this link: "+url;}});
    copy.addEventListener("click",async()=>{try{await navigator.clipboard.writeText([c.title,dates(c),meetings(c)+" ("+zone(c)+")",fee(c),usd(c),new URL(brochureUrl(c),location.origin).href].join("\n"));notice.textContent="Class details copied.";}catch{notice.textContent="Please copy the class details manually.";}});
    add(details,"p","uc-muted","Register for Kiswahili through the Falowen signup page. All fees are in Ghana cedis; USD is an indicative conversion. After registration, open Account & Billing to pay in full or begin with GH₵2,000. The remaining GH₵1,000 is due within one month. Confirmed payment activates your course contract.");
    const teacher=add(content,"section","uc-card uc-teacher");
    add(teacher,"h2","","Meet our Kiswahili instructor");
    const profile=add(teacher,"div","uc-teacher-profile");
    const portrait=add(profile,"img","uc-teacher-portrait");portrait.src="/classes/media/ruth-ndekiro-shao.webp";portrait.alt="Dr. Ruth Ndekiro Shao";portrait.loading="lazy";
    const bio=add(profile,"div","");
    add(bio,"h3","","Dr. Ruth Ndekiro Shao");
    add(bio,"strong","","Kiswahili Language Instructor & Researcher");
    add(bio,"p","","PhD in Kiswahili, University of Dar es Salaam. Over eight years of experience, including teaching at the University of Ghana and the University of Hamburg.");
    add(bio,"p","uc-muted","Expertise in linguistics, translation, second language acquisition and curriculum development.");
    link(bio,"uc-back","Meet the academy team","/about-us/");
    const benefits=add(content,"section","uc-card uc-benefits");
    add(benefits,"h2","","What your course includes");
    const grid=add(benefits,"div","uc-benefit-grid");
    for(const [title,description] of [["Live classes","Structured lessons with a teacher."],["Interactive workbooks","Practise reading, writing, grammar and vocabulary."],["Story Adventures","Explore everyday language through interactive situations."],["Learning through music","Review language through songs and listening."],["Speaking practice","Build confidence with guided practice."],["Tutor support","Get guidance on course assignments."]]){
      const item=add(grid,"article","uc-benefit");add(item,"strong","",title);add(item,"p","uc-muted",description);
    }
    const schema=node("script");schema.type="application/ld+json";schema.id="uc-course-schema";
    schema.textContent=JSON.stringify({"@context":"https://schema.org","@type":"Course",name:c.title,description:"Kiswahili "+c.level+" language course",inLanguage:"sw",provider:{"@type":"EducationalOrganization",name:"Learn Language Education Academy",url:"https://www.falowen.app/"},offers:{"@type":"Offer",price:tuition(c),priceCurrency:"GHS",url:new URL(brochureUrl(c),location.origin).href}});
    document.head.querySelector("#uc-course-schema")?.remove();document.head.append(schema);
    language="swahili";placement(content);syncHero(c);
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
    showCatalogue(data,rows);
  }).catch(()=>{loading.textContent="The class catalogue could not be loaded. Please refresh or contact admissions.";link(content,"uc-button","Contact admissions","https://wa.me/233241113054");placement(content);});
})();