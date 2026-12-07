import fs from "node:fs/promises";
import path from "node:path";
import { professionalCatalogue } from "../src/data/professionalIndustries.js";
import { professionalSlug } from "../src/utils/professionalRoutes.js";

const escape = value => String(value ?? "").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const labels = {healthcare:"Healthcare", hospitality:"Hospitality & Gastronomy", it:"Information Technology", engineering:"Engineering & Technical Trades", business:"Business & Administration", logistics:"Logistics & Transport", ausbildung:"Career & Ausbildung"};
const icons = {healthcare:"✚",hospitality:"♨",it:"⌘",engineering:"⚙",business:"▤",logistics:"⇄",ausbildung:"◇"};
const nav = '<header class="top"><a class="brand" href="/"><img src="/logo192.png" width="38" height="38" alt="">falowen<span>.</span></a><nav aria-label="Main navigation"><a href="/courses/" aria-current="page">Courses</a><a href="/classes/">Live classes</a><a href="https://exams.falowen.app/">Exams</a><a href="/learn-german-with-games">Games</a><a class="button" href="/login/">Sign in</a></nav></header>';
const footer = '<footer><a href="/courses/">All courses</a> · <a href="/classes/">Live classes</a> · <a href="/about-us">About Falowen</a> · <a href="/privacy-policy">Privacy</a><p>Learn Language Education Academy · Falowen</p></footer>';
const link = (href,label,cls="") => '<a class="'+escape(cls)+'" href="'+escape(href)+'">'+escape(label)+'</a>';
function card({title,meta,description,href,action="Explore course",symbol="↗",category}) {
 return '<article class="course-card" data-course-category="'+escape(category)+'"><div class="art" aria-hidden="true"><span>'+escape(symbol)+'</span></div><div class="card-content"><p class="eyebrow">'+escape(meta)+'</p><h3>'+escape(title)+'</h3><p>'+escape(description)+'</p>'+link(href,action,"card-link")+'</div></article>';
}
function shell({title,description,canonical,body,items=[]}) {
 const structured={"@context":"https://schema.org","@type":"ItemList",name:title,itemListElement:items.map((item,i)=>({"@type":"ListItem",position:i+1,name:item.title,url:item.url}))};
 return '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+escape(title)+' | Falowen</title><meta name="description" content="'+escape(description)+'"><meta name="robots" content="index,follow"><link rel="canonical" href="'+escape(canonical)+'"><meta property="og:title" content="'+escape(title)+' | Falowen"><meta property="og:description" content="'+escape(description)+'"><meta property="og:url" content="'+escape(canonical)+'"><meta property="og:type" content="website"><link rel="stylesheet" href="/courses/discovery.css"><script type="application/ld+json">'+JSON.stringify(structured).replaceAll("<","\\u003c")+'</script><script defer src="/courses/discovery.js"></script></head><body>'+nav+'<main class="wrap">'+body+'</main>'+footer+'</body></html>';
}
const hero=(kicker,title,description,extra="")=>'<section class="hero"><p class="eyebrow">'+escape(kicker)+'</p><h1>'+escape(title)+'</h1><p>'+escape(description)+'</p>'+extra+'</section>';
const section=(id,title,description,cards)=>'<section class="collection" id="'+id+'"><h2>'+escape(title)+'</h2><p>'+escape(description)+'</p><div class="grid">'+cards.join("")+'</div></section>';
export async function writeDiscoveryPages({coursesDir,catalogue,baseUrl}) {
 const urls=[];
 async function write(file,route,title,description,body,items=[]) {
  const canonical=baseUrl+route;urls.push(canonical);
  await fs.writeFile(path.join(coursesDir,file),shell({title,description,canonical,body,items}),"utf8");
 }
 const german = catalogue.map(level=>({title:level.label,meta:"GERMAN · "+level.key,description:({A1:"Start with everyday German and basic conversations.",A2:"Build confidence in everyday communication.",B1:"Express opinions and manage independent situations.",B2:"Develop more fluent, detailed communication.",C1:"Communicate effectively in academic and professional contexts.",C2:"Refine advanced comprehension and expression."})[level.key],href:"/courses/"+level.slug+".html",action:"View course schedule",symbol:level.key,category:"german"}));
 const professional=professionalCatalogue.map(course=>{const slug=professionalSlug(course);return {...course,slug,title:"German for "+labels[slug],meta:"PROFESSIONAL · "+course.level,description:course.preparedChapters+" prepared chapter"+(course.preparedChapters===1?"":"s")+" · "+course.syllabus[0]+". Availability is confirmed in Campus.",href:"/courses/professional/"+slug,category:"professional",symbol:icons[slug]};});
 const swahili={title:"Learn Kiswahili",meta:"KISWAHILI · A1",description:"Explore practical Kiswahili for everyday conversations, vocabulary and grammar. Higher levels depend on programme availability.",href:"/courses/swahili",symbol:"SW",category:"swahili"};
 const exam={title:"German exam preparation",meta:"EXAM PRACTICE · A1–C2",description:"Explore Goethe-style practice and mock examination options.",href:"https://exams.falowen.app/",symbol:"✓",category:"exams"};
 const items=cards=>cards.map(c=>({title:c.title,url:c.href.startsWith("https:")?c.href:baseUrl+c.href}));
 const filters='<div class="finder"><label for="course-search">Find your next course</label><input id="course-search" type="search" placeholder="Search German, Kiswahili, IT…"><div class="filters" role="group" aria-label="Filter courses">'+[["all","All courses"],["german","German"],["swahili","Kiswahili"],["professional","Professional German"],["exams","Exam preparation"]].map(([key,label])=>'<button type="button" data-filter="'+key+'" aria-pressed="'+(key==="all")+'">'+label+'</button>').join("")+'</div><p id="course-count" role="status"></p></div>';
 await write("index.html","/courses/","Explore language and professional courses","Discover German A1–C2, Kiswahili, professional German and exam preparation at Falowen.",
 hero("YOUR LANGUAGE. YOUR FUTURE.","Discover your next learning adventure.","Learn a language, build career communication skills or prepare for an examination.",link("/classes/","View live classes","button light"))+filters+
 section("german","German language courses","From your first conversation to advanced German. "+ "",german.map(card))+
 '<p class="browse">'+link("/courses/german","Explore the German learning pathway")+'</p>'+
 section("swahili","Kiswahili courses","Learn practical East African communication.",[card(swahili)])+
 section("professional","Professional German","Career-focused German. Prepared chapters do not imply public release or purchase availability.",professional.map(card))+
 '<p class="browse">'+link("/courses/professional","Explore all professional programmes")+'</p>'+
 section("exams","Exam preparation","Practise the skills you need for German examinations.",[card(exam)])+
 '<section class="live"><h2>Prefer learning with a teacher?</h2><p>Find current class dates, schedules, fees and registration options directly from Falowen Classes.</p>'+link("/classes/","View upcoming classes","button")+'</section>',items([...german,swahili,...professional,exam]));
 await write("german.html","/courses/german","German language courses A1–C2","Explore all six German levels, course schedules and learning pathways.",
 hero("GERMAN","Find your German level","Explore the curriculum from A1 to C2, or take a placement test.",link("/placement-test","Free placement test","button light"))+section("german","All German levels","View the existing official day-by-day curriculum.",german.map(card))+'<p>'+link("/classes/","Live classes and registration","button")+'</p>',items(german));
 await write("swahili.html","/courses/swahili","Kiswahili courses","Discover Falowen Kiswahili lessons and enquire about available classes.",
 hero("KISWAHILI","Learn Kiswahili","Develop everyday communication through structured lessons and practical exercises.",link("/swahili","Explore the public A1 course","button light"))+
 '<section class="live"><h2>Choose your learning pathway</h2><p>Start with the A1 preview. Ask about other levels and availability before enrolling. Private university cohorts are not open for public registration.</p>'+link("/learn-swahili","Read about Kiswahili learning","button")+' '+link("/classes/","View class options")+'</section>',items([{title:"Kiswahili A1 preview",href:"/swahili"}]));
 await write("professional.html","/courses/professional","Professional German courses","Explore seven career-focused German programmes and their prepared syllabuses.",
 hero("CAREER LANGUAGE","German for your profession","Explore workplace vocabulary and communication by industry. Programme release and payment availability are confirmed inside Campus.")+
 section("professional","All professional programmes","Language practice, not professional qualifications or job placement.",professional.map(card)),items(professional));
 for(const course of professional) {
  const syllabus=course.syllabus.map(title=>"<li>"+escape(title)+"</li>").join("");
  await write("professional-"+course.slug+".html",course.href,course.title,course.title+" ("+course.level+"): explore the prepared Falowen professional German syllabus.",
   '<p class="breadcrumbs">'+link("/courses/","Courses")+' / '+link("/courses/professional","Professional German")+'</p>'+
   hero(course.meta,course.title,course.description,link("/campus/professional","Sign in to check availability","button light"))+
   '<section class="live"><h2 lang="de">'+escape(course.syllabus[0])+'</h2><p>'+escape(course.preparedChapters)+' prepared chapter'+(course.preparedChapters===1?"":"s")+'. This is a public syllabus overview, not an unlocked lesson.</p><h3>Prepared syllabus</h3><ol>'+syllabus+'</ol><p>Access, pricing and release status remain controlled by Falowen Campus. No free trial or checkout is promised here.</p>'+link("/campus/professional","Open Professional Campus","button")+' '+link("/book-appointment","Ask about this programme")+'</section>');
 }
 return urls;
}
