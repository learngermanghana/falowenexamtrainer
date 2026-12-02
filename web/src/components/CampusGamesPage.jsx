import React,{useCallback,useEffect,useState} from "react";
import {useAuth} from "../context/AuthContext";
import {Link,useSearchParams} from "react-router-dom";
import {PLACES,MISSIONS,newGame,restoreCity,moveCity,completeAnswer,arrived,targetFor} from "../data/falowenCity";
import {CHARACTERS,getCharacter,restoreShop} from "../data/falowenSupermarket";
import CityAvatar,{AvatarArt} from "./CityAvatar";
import CitySupermarket from "./CitySupermarket";
import CityLocationAdventure from "./CityLocationAdventure";
import A1ChapterGames from "./A1ChapterGames";
import TopicGameLibrary from "./TopicGameLibrary";
import { getTopicGame, TOPIC_GAME_LEVELS } from "../data/topicGames";
import {missionById} from "../data/a1ChapterGames";
import {normalizeCourseLevel} from "../utils/levelAccess";
import {restoreAdventure,passportStamps} from "../data/falowenCityAdventures";
import "./CampusGamesPage.css";

export default function CampusGamesPage() {
  const { user, studentProfile } = useAuth();
  const [search, setSearch] = useSearchParams();
  const chapter = missionById(search.get("chapter"));
  if (!user?.uid) return null;

  const enrolledLevel = normalizeCourseLevel(studentProfile?.level);
  const topic = getTopicGame(search.get("level"), search.get("day"));
  const topicLevel = topic?.level || (TOPIC_GAME_LEVELS.includes(enrolledLevel) ? enrolledLevel : "A2");
  const initialMode = topic ? "topics" : chapter || enrolledLevel === "A1" ? "chapters" : "city";
  return (
    <CityGame
      key={`${user.uid}:${chapter?.id || ""}:${topic ? "topics" : ""}`}
      storageKey={`falowen:city:v1:${user.uid}`}
      initialMode={initialMode}
      initialChapter={chapter?.id}
      topicLevel={topicLevel}
      topicDay={topic?.day}
      onSelectTopic={(level, day) => setSearch({ level, day: String(day) }, { replace: true })}
    />
  );
}
function CityGame({storageKey,initialMode,initialChapter,topicLevel,topicDay,onSelectTopic}){
 const [state,setState]=useState(()=>{try{return restoreCity(localStorage.getItem(storageKey));}catch{return newGame();}});
 const [character,setCharacter]=useState(()=>{try{return getCharacter(localStorage.getItem(storageKey+":character")).id;}catch{return "kwame";}});
 const [mode,setMode]=useState(initialMode||"city");
 const [step,setStep]=useState(0);
 const [best,setBest]=useState(()=>{try{return {shop:restoreShop(localStorage.getItem(storageKey+":shop:v1")).best,restaurant:restoreAdventure("restaurant",localStorage.getItem(storageKey+":restaurant:v1")).best,station:restoreAdventure("station",localStorage.getItem(storageKey+":station:v1")).best};}catch{return {shop:false,restaurant:false,station:false};}});
 const markBest=useCallback(kind=>setBest(old=>old[kind]?old:{...old,[kind]:true}),[]);
 const stamps=passportStamps(state.best,best.shop,best.restaurant,best.station);
 const stampCount=stamps.filter(s=>s.done).length;
 const [choice,setChoice]=useState(null);
 const [hint,setHint]=useState(false);
 const [notice,setNotice]=useState("");
 const [storageFailed,setStorageFailed]=useState(false);
 const finished=state.mission===MISSIONS.length;
 const mission=MISSIONS[state.mission];
 const question=mission?.questions[state.question];
 const atTarget=arrived(state);
 const target=targetFor(state);
 useEffect(()=>{try{localStorage.setItem(storageKey,JSON.stringify(state));}catch{setStorageFailed(true);}},[state,storageKey]);
 useEffect(()=>{try{localStorage.setItem(storageKey+":character",character);}catch{setStorageFailed(true);}},[storageKey,character]);
 function move(dx,dy){
  if(finished||atTarget)return;
  const next=moveCity(state,dx,dy);setNotice(next===state?"Dieser Weg ist gesperrt!":"");if(next!==state)setStep(n=>n+1);setState(next);
 }
 function advance(){
  const next=completeAnswer(state,choice);
  if(next===state)return;
  setState(next);setChoice(null);setHint(false);setNotice("");
 }
 function restart(){
  if(!finished&&!window.confirm("Restart this adventure? Your best XP will be kept."))return;
  setState({...newGame(),best:state.best});setChoice(null);setHint(false);setNotice("");
 }
 function onKeyDown(e){
  const dirs={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
  if(e.target!==e.currentTarget||!dirs[e.key]||finished||atTarget)return;
  e.preventDefault();move(...dirs[e.key]);
 }
 return <section className="city-games" aria-label="Falowen Games">
  {mode === "topics" ? (
    <header className="city-games-heading"><h1>Falowen Topic Games</h1></header>
  ) : (
    <>
  <header className="city-games-heading"><div><span className="city-eyebrow">FALOWEN SPIELWELT · A1–A2</span><h1>Falowen City</h1><p>Deutsch erleben · Explore the city, follow directions and speak German in everyday situations.</p></div><div className="city-xp"><strong>{state.best*100} XP</strong><small>City best · on this device</small></div></header>
  <section className="city-character-picker" aria-label="Choose your character"><strong>Wähle deine Spielfigur</strong><div>{CHARACTERS.map(c=><button type="button" key={c.id} className="city-character city-secondary" aria-pressed={character===c.id} onClick={()=>setCharacter(c.id)}><CityAvatar character={c.id}/><span>{c.name}</span></button>)}</div></section>
    </>
  )}
  <div className="city-mode-picker" role="group" aria-label="Game mode"><button type="button" className="city-secondary" aria-pressed={mode==="topics"} onClick={()=>setMode("topics")}>Topic games</button><button type="button" className="city-secondary" aria-pressed={mode==="chapters"} onClick={()=>setMode("chapters")}>A1 chapter games</button><button type="button" className="city-secondary" aria-pressed={mode==="city"} onClick={()=>setMode("city")}>City map</button><button type="button" className="city-secondary" aria-label="Supermarket adventure" aria-pressed={mode==="shop"} onClick={()=>setMode("shop")}>🛒 Supermarket adventure</button><button type="button" className="city-secondary" aria-pressed={mode==="restaurant"} onClick={()=>setMode("restaurant")}>Restaurant adventure</button><button type="button" className="city-secondary" aria-pressed={mode==="station"} onClick={()=>setMode("station")}>Train station adventure</button></div>
  {mode !== "topics" && <details className="city-passport"><summary>Missionspass · {stampCount} / {stamps.length} stamps</summary><p>Collect one stamp for each completed mission. Best rewards do not stack on replay.</p><div className="city-stamps">{stamps.map(s=><div key={s.id} className={"city-stamp "+(s.done?"earned":"")}><span aria-hidden="true">{s.icon}</span><strong>{s.name}</strong><small>{s.done?"Gesammelt":"Noch offen"}</small></div>)}</div><p>Gesamt-XP: {stampCount*100} / 600</p></details>}
  {mode==="topics"?<TopicGameLibrary level={topicLevel} day={topicDay} onSelect={onSelectTopic}/>:mode==="chapters"?<A1ChapterGames storageKey={storageKey+":a1-chapters:v1"} character={character} onExplore={setMode} initialChapter={initialChapter}/>:mode==="shop"?<CitySupermarket storageKey={storageKey+":shop:v1"} character={character} onBack={()=>setMode("city")} onBest={markBest}/>:mode==="restaurant"||mode==="station"?<CityLocationAdventure key={mode} kind={mode} storageKey={storageKey+":"+mode+":v1"} character={character} onBack={()=>setMode("city")} onBest={markBest}/>:<>
  <div className="city-progress"><span style={{width:(state.mission/MISSIONS.length*100)+"%"}}/></div>
  <p className="city-caption">{state.mission} of {MISSIONS.length} missions completed · Optional practice, not graded.</p>
  <div className="city-layout">
   <div className="city-map-panel">
    <svg viewBox="0 0 400 320" className="city-map" role="img" aria-label={"City map. Your position is column "+(state.position[0]+1)+", row "+(state.position[1]+1)+"."}>
     <rect width="400" height="320" rx="16" fill="#b9d9a5"/>
     {[35,200,365].map(x=><g key={x}><rect x={x-17} y="26" width="34" height="256" rx="8" fill="#798a91"/><path d={"M"+x+" 28 V280"} stroke="#f6e6ac" strokeDasharray="7 9" strokeWidth="2"/></g>)}
     {[43,153,263].map(y=><g key={y}><rect x="17" y={y-17} width="366" height="34" rx="8" fill="#798a91"/><path d={"M18 "+y+" H382"} stroke="#f6e6ac" strokeDasharray="7 9" strokeWidth="2"/></g>)}
     {Array.from({length:7},(_,x)=>Array.from({length:5},(_,y)=>(x%3===0||y%2===0)?<circle key={x+"-"+y} cx={35+x*55} cy={43+y*55} r="3" fill="#e4e8ea"/>:null))}
     {[[118,95,"Wohnhaus","#bd674b"],[282,95,"Schule","#487895"],[282,205,"Hotel","#be8051"]].map(([x,y,label,color])=><g key={label}><rect x={x-28} y={y-16} width="56" height="37" rx="3" fill="#f7dfb5"/><path d={"M"+(x-34)+" "+(y-15)+" L"+x+" "+(y-35)+" L"+(x+34)+" "+(y-15)+" Z"} fill={color}/><rect x={x-6} y={y+3} width="12" height="18" fill="#75563a"/><rect x={x-21} y={y-7} width="12" height="10" fill="#acd9e5"/><rect x={x+9} y={y-7} width="12" height="10" fill="#acd9e5"/><text x={x} y={y+34} textAnchor="middle" fontSize="11" fill="#284632">{label}</text></g>)}
     <ellipse cx="118" cy="205" rx="26" ry="17" fill="#64b4ce"/><ellipse cx="118" cy="203" rx="19" ry="11" fill="#9cdeea"/><text x="118" y="234" textAnchor="middle" fontSize="11" fill="#284632">Park</text>
     {[[79,80],[157,116],[244,79],[320,116],[80,191],[157,226],[244,226],[320,191]].map(([x,y])=><g key={x+"-"+y}><rect x={x-2} y={y} width="4" height="14" fill="#825b36"/><circle cx={x} cy={y-2} r="10" fill="#43834d"/><circle cx={x-3} cy={y-5} r="6" fill="#73a85b"/></g>)}
     {PLACES.map(p=><g key={p.id} transform={"translate("+(35+p.x*55)+","+(43+p.y*55)+")"}><rect x="-22" y="-21" width="44" height="42" rx="10" fill="white" stroke="#607c65"/><text y="7" textAnchor="middle" fontSize="23">{p.icon}</text><rect x="-32" y="24" width="64" height="16" rx="4" fill="white"/><text y="35" textAnchor="middle" fontSize="10" fontWeight="700" fill="#243f32">{p.name}</text></g>)}
     {hint&&target&&<circle cx={35+target.x*55} cy={43+target.y*55} r="28" fill="none" stroke="#ffbc32" strokeWidth="5"/>}
     <g className="city-walker" style={{transform:"translate("+(35+state.position[0]*55)+"px,"+(43+state.position[1]*55)+"px)"}}><g key={step} className={step?"city-walk-step":""}><AvatarArt character={character} walking={step>0}/></g><rect x="-22" y="-36" width="44" height="14" rx="5" fill="#173f72"/><text y="-26" fontSize="9" fontWeight="700" textAnchor="middle" fill="white">{getCharacter(character).name}</text></g>
    </svg>
    {!finished&&!atTarget&&<div className="city-controls" tabIndex={0} onKeyDown={onKeyDown} aria-label="Movement controls, use arrow keys or buttons">
     <button className="city-up" onClick={()=>move(0,-1)} aria-label="Oben">↑ Oben</button>
     <button className="city-left" onClick={()=>move(-1,0)} aria-label="Links">← Links</button>
     <button className="city-right" onClick={()=>move(1,0)} aria-label="Rechts">Rechts →</button>
     <button className="city-down" onClick={()=>move(0,1)} aria-label="Unten">↓ Unten</button>
    </div>}
    <p role="status" className="city-caption">{notice||"Follow the roads. Use the buttons or focus the controls and use arrow keys."}</p>
   </div>
   <div className="city-task">
    {finished?<><span className="city-eyebrow">ABENTEUER ABGESCHLOSSEN</span><h2>Sehr gut gemacht!</h2><p>Du hast alle drei Missionen abgeschlossen.</p><strong>300 XP · All locations completed</strong><button onClick={restart}>Play again</button></>:<>
     <span className="city-eyebrow">MISSION {state.mission+1} / {MISSIONS.length} · {target.name}</span>
     {!atTarget?<><h2>{mission.directions}</h2><button className="city-secondary" onClick={()=>setHint(v=>!v)} aria-expanded={hint}>{hint?"Hide hint":"I need a hint"}</button>{hint&&<p>{mission.hint}</p>}</>:<>
      {mission.place==="train"&&<button type="button" className="city-secondary" onClick={()=>setMode("station")}>Enter train station · Ticket adventure</button>}
      {mission.place==="shop"&&<button type="button" className="city-secondary" onClick={()=>setMode("shop")}>Enter supermarket · Shopping adventure</button>}
      <p className="city-caption">Angekommen! · Question {state.question+1} of {mission.questions.length}</p>
      <h2>{question.prompt}</h2>
      {question.choices.map((option,i)=><button key={i} className={"city-option "+(choice===i?(i===question.correct?"correct":"incorrect"):"")} disabled={choice===question.correct} onClick={()=>setChoice(i)}>{option}</button>)}
      <div role="status">{choice!==null&&(choice===question.correct?<p>Richtig! {question.feedback}</p>:<p>Nicht ganz richtig. Versuch es noch einmal!</p>)}</div>
      {choice===question.correct&&<button onClick={advance}>{state.question+1===mission.questions.length?(state.mission===MISSIONS.length-1?"Finish game":"Next mission"):"Next question"}</button>}
     </>}
    </>}
    {storageFailed&&<p role="status">Local storage is unavailable. You can play, but progress may not survive a reload.</p>}
   </div>
  </div>
  <footer><Link to="/campus/course">← Course Book</Link>{!finished&&<button className="city-secondary" onClick={restart}>Restart adventure</button>}<small>Progress stays on this browser and does not count toward course grades.</small></footer></>}
 </section>;
}
