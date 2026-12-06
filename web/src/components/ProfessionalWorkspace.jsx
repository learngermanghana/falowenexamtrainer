import React,{useCallback,useMemo,useState,useEffect} from "react";
import {Link,useLocation,useNavigate} from "react-router-dom";
import {parseProfessionalPage,professionalPagePath} from "../utils/professionalRoutes";
import {professionalProgress,professionalAssessmentKey,readProfessionalAssessment,professionalAssessmentResult} from "../data/professionalHealthcare";
import "./ProfessionalWorkspace.css";

const NAV=[["home","Home"],["book","Course Book"],["dictionary","Dictionary"],["progress","My Progress"],["assessment","Final Assessment"],["account","Account"]];
const formatDate=value=>Number.isFinite(value)?new Date(value).toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"}):"Not available";
export default function ProfessionalWorkspace({uid,course,preview=false,expiresAtMs,email,onLogout,regularAccount,ChapterComponent,TaskComponent,GrammarComponent}){
 const location=useLocation(),navigate=useNavigate();
 const {view,chapterIndex}=parseProfessionalPage(location.pathname,course,preview);
 const [revision,setRevision]=useState(0),[search,setSearch]=useState("");
 const updateProgress=useCallback(()=>setRevision(v=>v+1),[]);
 const progress=useMemo(()=>professionalProgress(uid,course),[uid,course,revision]);
 const done=progress.filter(p=>p.complete).length,total=progress.length;
 const reviewed=progress.reduce((sum,p)=>sum+p.reviewed,0),taskTotal=progress.reduce((sum,p)=>sum+p.total,0);
 const nextIndex=progress.findIndex(p=>!p.complete);
 const resume=nextIndex===-1?Math.max(0,total-1):nextIndex;
 const eligible=total>0&&done===total&&total===course.syllabus.length;
 const assessment=course.finalAssessment;
 const result=assessment?professionalAssessmentResult(assessment,readProfessionalAssessment(uid,course.id,assessment.id)):null;
 const pagePath=(next,index=0)=>professionalPagePath(course,next,index,preview);
 const go=next=>navigate(pagePath(next));
 const openChapter=index=>navigate(pagePath("lesson",index));
 useEffect(()=>{if(typeof window!=="undefined"&&typeof window.scrollTo==="function"&& !/jsdom/i.test(window.navigator?.userAgent||""))window.scrollTo(0,0);},[location.pathname]);
 const vocabulary=useMemo(()=>{const rows=[];const seen=new Set();for(const ch of course.chapters)for(const [de,en] of ch.vocabulary||[]){const key=de+"|"+en;if(!seen.has(key)){seen.add(key);rows.push({de,en,chapter:ch.title,key});}}return rows.sort((a,b)=>a.de.localeCompare(b.de,"de"));},[course]);
 const filtered=vocabulary.filter(v=>(v.de+" "+v.en+" "+v.chapter).toLocaleLowerCase("de").includes(search.trim().toLocaleLowerCase("de")));
 return <main className="professional-workspace professional-pilot">
 <header className="professional-workspace-header"><div><p className="professional-kicker">{preview?"OWNER PREVIEW · Not a paid enrollment":"FALOWEN PROFESSIONAL"}</p><h1>Professional Campus</h1><p>{course.title} · {course.level}</p></div>{preview?<Link to="/campus/course">Back to Course Book</Link>:onLogout?<button type="button" onClick={onLogout}>Sign out</button>:null}</header>
 <nav className="professional-workspace-nav" aria-label="Professional campus navigation">{NAV.map(([id,label])=><button key={id} type="button" aria-current={(view===id||(id==="book"&&view==="lesson"))?"page":undefined} onClick={()=>go(id)}>{label}</button>)}</nav>
 {view==="not-found"&&<section role="alert"><h2>Page not available</h2><p>This chapter or professional course is not available in your current enrollment.</p><button onClick={()=>go("book")}>Open Course Book</button><button onClick={()=>go("home")}>Campus Home</button></section>}
 {view==="home"&&<><section className="professional-hero"><p className="professional-kicker">MY PROFESSIONAL COURSE</p><h2>{course.title}</h2><p>{course.level} · Self-paced learning · {total} chapters prepared{!preview?" and available":""}</p><div className="professional-progress-line"><strong>{done} of {total} chapters reviewed</strong><span>{total?Math.round(done/total*100):0}%</span></div><progress aria-label="Chapters reviewed" max={total||1} value={done}/><p>{nextIndex<0?"All available chapters reviewed.":"Next: Kapitel "+(resume+1)+" – "+course.chapters[resume]?.title}</p><button type="button" className="professional-primary" disabled={!total} onClick={()=>openChapter(resume)}>{nextIndex<0?"Review course":"Continue learning"}</button></section>
 <div className="professional-home-grid">{[["book","Course Book",total+" chapters · Lecture, Grammar, Task"],["dictionary","Dictionary",vocabulary.length+" bilingual entries"],["assessment","Final Assessment",assessment?(eligible?"Ready to review":preview?"Preview available":"Unlock after reviewing every chapter"):"In preparation"],["progress","My Progress",reviewed+" of "+taskTotal+" tasks reviewed"]].map(([id,title,detail])=><button className="professional-home-card" type="button" key={id} onClick={()=>go(id)}><strong>{title}</strong><span>{detail}</span><span aria-hidden="true">→</span></button>)}</div>
 {course.releaseNotice&&<section><h2>Course format</h2><p>{course.releaseNotice}</p></section>}<section><h2>Course access</h2><p>{preview?"Developer testing only. No payment or enrollment change.":"Active enrollment until "+formatDate(expiresAtMs)+". No automatic renewal."}</p><button onClick={()=>go("account")}>My Account</button></section></>}
 {view==="book"&&<section><h2>Course Book</h2><p>Choose a chapter. Review both the workplace situation and grammar for each task to record completion.</p><ol className="professional-chapter-list">{progress.map((p,i)=><li key={p.id}><button onClick={()=>openChapter(i)}><span><strong>{i+1}. {p.title}</strong><small>{p.reviewed}/{p.total} tasks reviewed</small></span><span>{p.complete?"Reviewed":"Open"}</span></button></li>)}</ol></section>}
 {view==="lesson"&&<><button onClick={()=>go("book")}>← All chapters</button><ChapterComponent key={course.id+":"+chapterIndex} uid={uid} course={course} chapterIndex={chapterIndex} setChapterIndex={openChapter} production={!preview} embedded onProgressChange={updateProgress}/><div className="professional-pagination"><button disabled={chapterIndex===0} onClick={()=>openChapter(chapterIndex-1)}>Previous chapter</button><button onClick={()=>chapterIndex+1<total?openChapter(chapterIndex+1):go("assessment")}>{chapterIndex+1<total?"Next chapter":"Final Assessment"}</button></div></>}
 {view==="dictionary"&&<section><h2>Professional Dictionary</h2><label>Search German or English<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="e.g. Aufnahme or admission"/></label><p role="status">{filtered.length} entries</p><dl className="professional-dictionary">{filtered.map(v=><div key={v.key}><dt lang="de">{v.de}</dt><dd>{v.en}<small>{v.chapter}</small></dd></div>)}</dl>{!filtered.length&&<p>No matching vocabulary.</p>}</section>}
 {view==="progress"&&<section><h2>My Progress</h2><p>Saved on this device only. Reviewed tasks measure practice completion, not language proficiency.</p><div className="professional-progress-line"><strong>{done}/{total} chapters reviewed</strong><span>{reviewed}/{taskTotal} tasks</span></div><progress aria-label="Total tasks reviewed" max={taskTotal||1} value={reviewed}/><ol className="professional-chapter-list">{progress.map((p,i)=><li key={p.id}><button onClick={()=>openChapter(i)}><span><strong>{p.title}</strong><small>{p.reviewed} / {p.total} tasks reviewed</small></span><span>{p.complete?"Reviewed":"Continue"}</span></button></li>)}</ol><p>Final Assessment: {result?.complete?"Completed · "+result.correct+"/"+result.total+" objective answers matched; writing self-reviewed":result?.reviewed?"In progress":"Not completed"}</p></section>}
 {view==="assessment"&&<>{!assessment?<section><h2>Final Assessment</h2><p>Course-specific assessment is in preparation.</p></section>:!eligible&&!preview?<section><h2>Final Assessment</h2><p>Review all chapter tasks first. {done}/{course.syllabus.length} chapters reviewed on this device.</p><button onClick={()=>openChapter(resume)}>Continue learning</button></section>:<ProfessionalFinalAssessment key={assessment.id} uid={uid} course={course} assessment={assessment} preview={preview} TaskComponent={TaskComponent} GrammarComponent={GrammarComponent} onProgressChange={updateProgress}/>}</>}
 {view==="account"&&<section><h2>My Account</h2>{email&&<p>{email}</p>}<p>{course.title} · {course.level}</p><p>{preview?"Owner preview · no real enrollment":"Access expires "+formatDate(expiresAtMs)}</p><p>One-time payment per industry · no automatic renewal · no free trial.</p><p>Learning progress and assessment responses are saved on this device, not synchronized between devices.</p>{regularAccount&&<Link to="/campus/account?tab=upgrade">Manage Falowen account and courses</Link>}{onLogout&&<button onClick={onLogout}>Sign out</button>}</section>}
 </main>;
}
function ProfessionalFinalAssessment({uid,course,assessment,preview,TaskComponent,GrammarComponent,onProgressChange}){
 const key=professionalAssessmentKey(uid,course.id,assessment.id);
 const [draft,setDraft]=useState(()=>readProfessionalAssessment(uid,course.id,assessment.id));
 const [index,setIndex]=useState(0),[saveError,setSaveError]=useState(false);
 const result=professionalAssessmentResult(assessment,draft),section=assessment.sections[index];
 useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(draft));setSaveError(false);onProgressChange?.();}catch{setSaveError(true);}},[draft,key,onProgressChange]);
 const answer=draft.answers?.[section.id],isReviewed=draft.reviewed?.[section.id]===true;
 const update=value=>setDraft(old=>({...old,answers:{...old.answers,[section.id]:value},reviewed:{...old.reviewed,[section.id]:false}}));
 const review=()=>setDraft(old=>({...old,reviewed:{...old.reviewed,[section.id]:true}}));
 return <div className="professional-assessment"><section><h2>Final Assessment</h2><p>{assessment.title}</p><p>{assessment.description}</p>{preview&&<p>Owner preview · assessment completion gate bypassed for testing.</p>}<p>{result.reviewed}/{assessment.sections.length} sections reviewed</p><progress aria-label="Assessment progress" value={result.reviewed} max={assessment.sections.length}/>{saveError&&<p role="alert">Device storage unavailable. Assessment progress may not survive reload.</p>}<nav aria-label="Assessment sections" className="professional-assessment-nav">{assessment.sections.map((s,i)=><button key={s.id} aria-pressed={index===i} onClick={()=>setIndex(i)}>{i+1}. {s.label}{draft.reviewed?.[s.id]?" ✓":""}</button>)}</nav></section>
 {section.grammar?<GrammarComponent key={section.id} exercise={section.grammar} answers={answer||{}} reviewed={isReviewed} onAnswer={update} onReview={review}/>:<TaskComponent key={section.id} task={section.task} answer={answer} reviewed={isReviewed} onAnswer={update} onReview={review}/>}
 <div className="professional-pagination"><button disabled={index===0} onClick={()=>setIndex(i=>i-1)}>Previous</button><button disabled={index===assessment.sections.length-1} onClick={()=>setIndex(i=>i+1)}>Next</button></div>
 {result.complete&&<section role="status"><h2>Assessment reviewed</h2><p><strong>{result.correct}/{result.total} objective answers matched the model.</strong></p><p>Writing is self-reviewed and is not included in this score. This is a practice result, not a pass/fail decision or official certificate.</p></section>}
 <button onClick={()=>{if(window.confirm("Reset this device’s assessment answers?")){setDraft({});setIndex(0);}}}>Reset assessment</button>
 </div>;
}
