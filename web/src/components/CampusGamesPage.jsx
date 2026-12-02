import React,{useState} from "react";
import {useAuth} from "../context/AuthContext";
import {Link,useSearchParams} from "react-router-dom";
import {getLessonsByLevel} from "../data/lessonCatalog";
import {getTopicGame,TOPIC_GAME_LEVELS} from "../data/topicGames";
import {A1_GAME_MISSIONS,missionById,restoreChapterProgress,chapterProgress} from "../data/a1ChapterGames";
import {normalizeCourseLevel} from "../utils/levelAccess";
import CurriculumGame from "./CurriculumGame";
import {restoreVisualProgress,visualProgress} from "../data/a1VisualGames";
import {restoreCity,MISSIONS} from "../data/falowenCity";
import {restoreShop} from "../data/falowenSupermarket";
import {restoreAdventure} from "../data/falowenCityAdventures";
import "./CurriculumGames.css";
import {readGameStars,summarizeRewards} from "../data/gameRewards";
import {WORLDS,readWorldBest} from "./WorldMission";
import {readRestaurantBest} from "./RestaurantServiceGame";
import {readRailBest} from "./RailwayJourney";
import {getDecisionWorld} from "./DecisionWorld";

const LEVELS=["A1",...TOPIC_GAME_LEVELS];
const themes=[[/restaurant|essen|food|café|trinken/i,"🍽️"],[/verkehr|bahnhof|travel|reise|transport/i,"🚆"],[/arbeit|beruf|job|bewerb|interview/i,"💼"],[/wohnung|zimmer|housing|home/i,"🏠"],[/umwelt|klima|natur|environment/i,"🌱"],[/familie|family|freunde/i,"👥"],[/digital|medien|internet/i,"💻"],[/film|kino|kultur/i,"🎬"]];
const iconFor=s=>themes.find(([r])=>r.test(s))?.[1]||"🧩";
const interactive=new Set(["A2:8","A2:11","A2:13","A2:17","A2:18","B1:4"]);
const titles={"A1-2.3":"Familienbaum","A1-12.1":"Zimmer-Detektiv","A1-3":"Supermarkt-Abenteuer","A1-8":"Am Bahnhof","A1-11":"Finde den Weg","A2:11":"Bahnreise","A2:13":"Job Challenge"};
export function getChapterCards(level){
 if(level==="A1")return A1_GAME_MISSIONS.map(m=>({id:m.id,day:m.day,chapter:m.chapter,topic:m.title,title:titles[m.id]||m.name,icon:m.icon,mission:m}));
 return [...new Map(getLessonsByLevel(level).filter(l=>getTopicGame(level,l.day)).map(l=>[l.day,l])).values()].sort((a,b)=>a.day-b.day).map(l=>{
  const topic=getTopicGame(level,l.day),id=level+":"+l.day;
  return {id,day:l.day,chapter:l.chapter,topic:l.title,title:getDecisionWorld(id)?.title||WORLDS[id]?.title||titles[id]||(topic.environment?"Scham am Fluss":topic.title),icon:iconFor(l.title+" "+topic.title),scenario:topic,practice:!interactive.has(id)&&!getDecisionWorld(id)&&!topic.environment};
 });
}
function GameLibrary({level,storageKey,onLevel,onPlay}){
 const [filter,setFilter]=useState("");
 const read=key=>{try{return localStorage.getItem(key);}catch{return null;}};
 const progress=restoreChapterProgress(read(storageKey+":a1-chapters:v1"));
 const visual=restoreVisualProgress(read(storageKey+":a1-chapters:v1:visual:v1"));
 function isComplete(c){
  if(readGameStars(storageKey,c.id))return true;
  if(c.id==="A2:8")return readRestaurantBest(storageKey);
  if(WORLDS[c.id])return readWorldBest(storageKey,c.id);
  if(c.id==="A1-3")return restoreShop(read(storageKey+":shop:v1")).best;
  if(c.id==="A1-8")return restoreAdventure("station",read(storageKey+":station:v1")).best;
  if(c.id==="A1-11")return restoreCity(read(storageKey)).best===MISSIONS.length;
  if(c.id==="A2:11")return readRailBest(storageKey)||restoreAdventure("station",read(storageKey+":A2:11:station:v1")).best;
  if(c.id==="A2:13")return read(storageKey+":A2:13:best")==="true";
  if(["A1-2.3","A1-12.1"].includes(c.id))return visualProgress(visual,c.id).best;
  return Boolean(c.mission&&chapterProgress(progress,c.id).best);
 }
 const all=getChapterCards(level);
 const {completed,xp,stars}=summarizeRewards(all,storageKey,isComplete);
 const recommended=all.find(c=>!c.practice&&!isComplete(c));
 const cards=all.filter(c=>!filter||String(c.day)===filter);
 return <section className="curriculum-library" aria-label="Falowen Games">
  <header><small>FALOWEN SPIELWELT</small><h1>Spielen. Lernen. Entdecken.</h1><p>Choose a chapter and practise its German. All activities are optional and ungraded.</p></header>
  <div className="curriculum-levels" role="group" aria-label="Course level">{LEVELS.map(l=><button type="button" key={l} aria-pressed={level===l} onClick={()=>{setFilter("");onLevel(l);}}>{l}</button>)}</div>
  <div className="curriculum-library-toolbar"><h2>{level} · Chapter games</h2><label>Lesson day <select value={filter} onChange={e=>setFilter(e.target.value)}><option value="">All days</option>{[...new Set(all.map(c=>c.day))].map(d=><option value={d} key={d}>Day {d}</option>)}</select></label></div>
  {!filter&&<div className="world-library-summary"><div><strong>{completed} / {all.length} activities with saved completion</strong><progress aria-label="Saved game completions" value={completed} max={all.length||1}/><small>On this device · not course progress</small><div className="game-reward-stats"><strong>{xp} XP</strong><strong>{stars} best stars</strong></div><small>100 XP per completed chapter. Replays never add duplicate XP. Older games may not have stars.</small></div>{recommended&&<div><small>Recommended mission · Day {recommended.day}</small><h3>{recommended.title}</h3><button type="button" onClick={()=>onPlay(recommended)}>Start recommended mission</button></div>}</div>}
  <div className="curriculum-game-grid">{cards.map((c,i)=><article key={c.id} className="curriculum-game-card">
   <div className={"curriculum-game-art tone-"+(i%4)}><span>{level} · Day {c.day}</span><svg viewBox="0 0 240 110" aria-hidden="true"><rect x="15" y="12" width="210" height="85" rx="12" fill="#ffffff" opacity=".45"/><path d="M0 90L65 60 130 90 195 60 240 85V110H0Z" fill="#647b99" opacity=".22"/><rect x="70" y="20" width="100" height="75" rx="10" fill="#fff" opacity=".8"/><text x="120" y="73" textAnchor="middle" fontSize="44">{c.icon}</text></svg></div>
   <div className="curriculum-game-details"><small>Chapter {c.chapter}</small><h3>{c.title}</h3><p>{c.topic}</p>
   {c.practice?<small>Scenario practice</small>:isComplete(c)?<small>Completed on this device</small>:<small>Optional activity</small>}
   {readGameStars(storageKey,c.id)>0&&<small aria-label={readGameStars(storageKey,c.id)+" best stars"}>{"★".repeat(readGameStars(storageKey,c.id))+"☆".repeat(3-readGameStars(storageKey,c.id))}</small>}
   <button type="button" onClick={()=>onPlay(c)} aria-label={"Play "+c.title}>{isComplete(c)?"Replay":"Play"} <span aria-hidden="true">→</span></button></div>
  </article>)}</div>
  {!cards.length&&<p>No activities for this lesson.</p>}
 </section>;
}
export default function CampusGamesPage(){
 const {user,studentProfile}=useAuth();
 const [search,setSearch]=useSearchParams();
 const chapter=missionById(search.get("chapter"));
 const topic=getTopicGame(search.get("level"),search.get("day"));
 const enrolled=normalizeCourseLevel(studentProfile?.level);
 const level=chapter?"A1":topic?.level||(LEVELS.includes(search.get("level"))?search.get("level"):LEVELS.includes(enrolled)?enrolled:"A1");
 if(!user?.uid)return null;
 const storageKey="falowen:city:v1:"+user.uid;
 return <div key={user.uid} className="curriculum-games-shell">
 {chapter||topic?<><div className="curriculum-library-toolbar"><button type="button" onClick={()=>setSearch({level})}>← All chapter games</button><Link to="/campus/course">Course Book</Link></div>
 <p className="curriculum-game-context">{level} · Day {chapter?.day||topic.day} · {chapter?.title||getChapterCards(level).find(c=>c.day===topic.day)?.topic}</p>
 <CurriculumGame chapter={chapter} topic={topic} storageKey={storageKey}/></>:
 <GameLibrary key={level} level={level} storageKey={storageKey} onLevel={l=>setSearch({level:l})} onPlay={c=>setSearch(c.mission?{chapter:c.id}:{level,day:String(c.day)})}/>}
 </div>;
}
