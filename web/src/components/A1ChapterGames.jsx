import React,{useEffect,useState} from "react";
import CityAvatar from "./CityAvatar";
import {A1_GAME_MISSIONS,missionById,restoreChapterProgress,chapterProgress,advanceChapter,replayChapter,shuffledCards,isCorrect} from "../data/a1ChapterGames";

const groupLabel=m=>"Day "+m.day+" · Kapitel "+m.chapter;
const relatedLabels={city:"City navigation",shop:"Supermarket adventure",restaurant:"Restaurant adventure",station:"Train station adventure"};

export default function A1ChapterGames({storageKey,character,onExplore}){
 const [progress,setProgress]=useState(()=>{try{return restoreChapterProgress(localStorage.getItem(storageKey));}catch{return {};}});
 const [active,setActive]=useState(null);
 const [group,setGroup]=useState("all");
 const [saveError,setSaveError]=useState(false);
 useEffect(()=>{try{localStorage.setItem(storageKey,JSON.stringify(progress));}catch{setSaveError(true);}},[progress,storageKey]);
 const completed=A1_GAME_MISSIONS.filter(m=>chapterProgress(progress,m.id).best).length;
 const recommended=A1_GAME_MISSIONS.find(m=>!chapterProgress(progress,m.id).best);
 const mission=missionById(active),p=mission?chapterProgress(progress,mission.id):null;
 function next(value){setProgress(prev=>advanceChapter(prev,mission.id,value));}
 function replay(){setProgress(prev=>replayChapter(prev,mission.id));}
 return <section className="a1-game-hub" aria-label="A1 chapter games">
  <header className="city-shop-header"><div><span className="city-eyebrow">DEUTSCH A1 · KAPITELSPIELE</span><h2>Deine A1-Spielreise</h2><p>Explore every teaching chapter. Build sentences, collect words, solve number puzzles and practise speaking.</p></div><CityAvatar character={character} size={64}/></header>
  <div className="a1-game-stats"><strong>{completed} / {A1_GAME_MISSIONS.length} chapter missions completed</strong><span>{completed*100} Chapter XP</span></div>
  <progress value={completed} max={A1_GAME_MISSIONS.length} aria-label="A1 chapter game progress"/>
  {saveError&&<p role="status">Local storage is unavailable. Progress may not survive reload.</p>}
  {mission?<div className="a1-active-mission">
   <button type="button" className="city-secondary" onClick={()=>setActive(null)}>← All A1 chapters</button>
   <div className="city-list"><span className="city-eyebrow">{groupLabel(mission)}</span><h3>{mission.icon} {mission.name}</h3><p>{mission.title}</p><p>{mission.scene}</p></div>
   {p.next===mission.steps.length?<div className="city-receipt"><h3>Sehr gut gemacht!</h3><p>Kapitel abgeschlossen · 100 Chapter XP</p><p>Speaking activities are self-practice, not assessed recordings.</p>{mission.related&&<button type="button" onClick={()=>onExplore(mission.related)}>Explore {relatedLabels[mission.related]}</button>}<button type="button" onClick={()=>setActive(null)}>Choose another chapter</button><button type="button" className="city-secondary" onClick={replay}>Play chapter again</button></div>:<>
    <p className="city-caption">Challenge {p.next+1} / {mission.steps.length} · {p.best?"Previously completed":"In progress"}</p>
    <ChapterChallenge key={mission.id+":"+p.next} step={mission.steps[p.next]} seed={mission.day*101+p.next*17+mission.chapter.length} onNext={next}/>
   </>}
  </div>:<>
   {recommended&&<section className="city-list"><span className="city-eyebrow">NEXT GAME TO TRY · GAME PROGRESS ONLY</span><h3>{recommended.icon} {recommended.name}</h3><p>{groupLabel(recommended)} · {recommended.title}</p><button type="button" onClick={()=>setActive(recommended.id)}>Play recommended chapter</button></section>}
   <div className="city-mode-picker" role="group" aria-label="Filter A1 chapters">{[["all","All chapters"],["1","A1.1 · Days 1–12"],["2","A1.2 · Days 13–22"]].map(([id,label])=><button type="button" key={id} className="city-secondary" aria-pressed={group===id} onClick={()=>setGroup(id)}>{label}</button>)}</div>
   <div className="a1-mission-grid">{A1_GAME_MISSIONS.filter(m=>group==="all"||(group==="1"?m.day<=12:m.day>=13)).map(m=>{
    const saved=chapterProgress(progress,m.id);
    return <button type="button" key={m.id} className="city-secondary a1-mission-card" aria-label={groupLabel(m)+": "+m.name} onClick={()=>setActive(m.id)}><span aria-hidden="true" className="a1-mission-icon">{m.icon}</span><span><small>{groupLabel(m)}</small><strong>{m.name}</strong><small>{m.title}</small><small className={saved.best?"a1-earned":""}>{saved.best?"Completed · 100 XP":saved.next?"Resume · "+saved.next+"/"+m.steps.length:"Play · "+m.steps.length+" challenges"}</small></span></button>;
   })}</div>
  </>}
  <footer><small>Optional revision · Progress stays on this device · Separate from city XP, official grades and workbook completion.</small></footer>
 </section>;
}

function ChapterChallenge({step,seed,onNext}){
 const [selection,setSelection]=useState([]);
 const [typed,setTyped]=useState("");
 const [answer,setAnswer]=useState(null);
 const [checked,setChecked]=useState(false);
 const [reveal,setReveal]=useState(false);
 const cards=shuffledCards(step.type==="order"?step.answer:step.options||[],seed);
 const value=step.type==="order"?selection.map(i=>step.answer[i]):step.type==="collect"?selection:step.type==="number"?typed:step.type==="oral"?reveal:answer;
 const correct=checked&&isCorrect(step,value);
 const disabled=step.type==="order"?selection.length!==step.answer.length:step.type==="collect"?selection.length===0:step.type==="number"?!typed:step.type==="pick"?answer===null:false;
 function change(fn){fn();setChecked(false);}
 function toggleWord(id){change(()=>setSelection(old=>old.includes(id)?old.filter(i=>i!==id):[...old,id]));}
 return <div className="city-dialogue a1-challenge">
  <span className="city-eyebrow">{{pick:"DIALOG / WORTWAHL",order:"SATZMEISTER",collect:"WORTSAMMLER",number:"ZAHLENJAGD",oral:"SPRECHSTUDIO · SELF-PRACTICE"}[step.type]}</span>
  <h3>{step.prompt}</h3>
  {step.type==="pick"&&cards.map(c=><button key={c.index} type="button" className={"city-option "+(answer===c.text?"a1-chosen":"")} aria-pressed={answer===c.text} disabled={correct} onClick={()=>change(()=>setAnswer(c.text))}>{c.text}</button>)}
  {step.type==="order"&&<>
   <div className="a1-sentence-tray" aria-label="Your sentence">{selection.length?selection.map(i=><button type="button" key={i} className="city-secondary" aria-label={"Remove "+step.answer[i]} disabled={correct} onClick={()=>toggleWord(i)}>{step.answer[i]}</button>):<span>Tap the words in the correct order.</span>}</div>
   <div className="a1-word-bank">{cards.map(c=><button key={c.index} type="button" className="city-secondary" disabled={correct||selection.includes(c.index)} onClick={()=>toggleWord(c.index)}>{c.text}</button>)}</div>
   <button type="button" className="city-secondary" disabled={correct||!selection.length} onClick={()=>change(()=>setSelection([]))}>Clear sentence</button>
  </>}
  {step.type==="collect"&&<div className="a1-word-bank">{cards.map(c=><button type="button" key={c.index} className="city-secondary" aria-pressed={selection.includes(c.text)} disabled={correct} onClick={()=>toggleWord(c.text)}>{c.text}</button>)}</div>}
  {step.type==="number"&&<><output aria-label="Your number" className="a1-number-display">{typed||"—"}</output><div className="a1-number-pad">{["1","2","3","4","5","6","7","8","9","Clear","0","⌫"].map(d=><button key={d} type="button" className="city-secondary" disabled={correct} aria-label={d==="⌫"?"Delete digit":d} onClick={()=>change(()=>setTyped(v=>d==="Clear"?"":d==="⌫"?v.slice(0,-1):v.length<5?v+d:v))}>{d}</button>)}</div></>}
  {step.type==="oral"?<>
   <p>Say your answer aloud first. No microphone, recording or automatic speaking score is used.</p>
   <button type="button" className="city-secondary" aria-expanded={reveal} onClick={()=>setReveal(v=>!v)}>{reveal?"Hide example":"Show example answer"}</button>
   {reveal&&<><div className="city-npc" lang="de">{step.model}</div><p>{step.feedback}</p><button type="button" onClick={()=>onNext(true)}>I practised · Continue</button></>}
  </>:<>
   {!correct&&<button type="button" disabled={disabled} onClick={()=>setChecked(true)}>Check answer</button>}
   {checked&&<p role="status">{correct?"Richtig! "+step.feedback:"Noch nicht richtig. Versuche es noch einmal."}</p>}
   {correct&&<button type="button" onClick={()=>onNext(value)}>Continue</button>}
  </>}
 </div>;
}
