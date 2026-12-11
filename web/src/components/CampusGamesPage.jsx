import storyCatalog from "../data/a1StoryCatalog.js";
import React,{lazy,Suspense,useState} from "react";
import {useAuth} from "../context/AuthContext";
import {Link,useSearchParams} from "react-router-dom";
import {getChapterCards,gameSearchParams} from "../data/curriculumGameCards";
export {getChapterCards} from "../data/curriculumGameCards";
import {getTopicGame,TOPIC_GAME_LEVELS} from "../data/topicGames";
import {missionById,restoreChapterProgress,chapterProgress} from "../data/a1ChapterGames";
import {normalizeCourseLevel} from "../utils/levelAccess";
import CurriculumGame from "./CurriculumGame";
import {restoreVisualProgress,visualProgress} from "../data/a1VisualGames";
import {restoreCity,MISSIONS} from "../data/falowenCity";
import {restoreShop} from "../data/falowenSupermarket";
import {restoreAdventure} from "../data/falowenCityAdventures";
import "./CurriculumGames.css";
import {A1_STARTER} from "../data/a1StarterWorlds";
import {A2_PLANNING} from "../data/a2PlanningMissions";
import {A2_VISUAL} from "../data/a2VisualMissions";
import GameScene,{sceneKind} from "./GameScene";
import {readGameStars,summarizeRewards} from "../data/gameRewards";
import {WORLDS,readWorldBest,readRestaurantBest,readRailBest} from "../data/curriculumGameMetadata";

import {C1_STORY_ID,C1_STORY_PATH,C1_STORY_TITLE} from "../data/c1StoryAdventure";

const C1StoryAdventure = lazy(() => import("./C1StoryAdventure/C1StoryAdventure"));
const LEVELS=["A1",...TOPIC_GAME_LEVELS];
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
 const storyAction=readGameStars(storageKey,C1_STORY_ID) ? "Erneut spielen" : "Spielen";
 return <section className="curriculum-library" aria-label="Falowen Games">
  <header><small>FALOWEN SPIELWELT</small><h1>Spielen. Lernen. Entdecken.</h1><p>Choose a chapter and practise its German. All activities are optional and ungraded.</p></header>
  <div className="curriculum-levels" role="group" aria-label="Course level">{LEVELS.map(l=><button type="button" key={l} aria-pressed={level===l} onClick={()=>{setFilter("");onLevel(l);}}>{l}</button>)}</div>
  <div className="curriculum-library-toolbar"><h2>{level} · Chapter games</h2><label>Lesson day <select value={filter} onChange={e=>setFilter(e.target.value)}><option value="">All days</option>{[...new Set(all.map(c=>c.day))].map(d=><option value={d} key={d}>Day {d}</option>)}</select></label></div>
  {!filter&&<div className="world-library-summary"><div><strong>{completed} / {all.length} activities with saved completion</strong><progress aria-label="Saved game completions" value={completed} max={all.length||1}/><small>On this device · not course progress</small><div className="game-reward-stats"><strong>{xp} XP</strong><strong>{stars} best stars</strong></div><small>100 XP per completed chapter. Replays never add duplicate XP. Older games may not have stars.</small></div>{recommended&&<div><small>Recommended mission · Day {recommended.day}</small><h3>{recommended.title}</h3><button type="button" onClick={()=>onPlay(recommended)}>Start recommended mission</button></div>}</div>}
  {level==="C1" && !filter && <article className="c1-story-library-card" lang="de">
    <div><small>Story Adventures · C1</small><h2>{C1_STORY_TITLE}</h2><p>Begleite Lukas Weber durch drei Szenen und entscheide, was mit der Stadtteilbibliothek geschieht.</p></div>
    <Link to={C1_STORY_PATH} aria-label={`${storyAction}: ${C1_STORY_TITLE}`}>{storyAction}</Link>
  </article>}
  {[[false,"Interactive Games"],[true,"Quick Practice"]].map(([practice,label])=>{const group=cards.filter(c=>Boolean(c.practice)===practice);return group.length?<section className="game-library-group" key={label}><h2>{label} <small>{group.length}</small></h2><p>{practice?"Short chapter exercises for grammar and vocabulary.":"Explore objects, solve missions and practise German in context."}</p><div className={practice?"quick-practice-grid":"curriculum-game-grid"}>{group.map((c,i)=><article key={c.id} className="curriculum-game-card">
   {practice?<div className="quick-practice-day">{level} · Day {c.day}</div>:<div className={"curriculum-game-art tone-"+(i%4)}><span>{level} · Day {c.day}</span>{A1_STARTER[c.id]?<div className="visual-cover-symbol" aria-hidden="true">{A1_STARTER[c.id].icon}</div>:A2_PLANNING[c.id]?<div className="visual-cover-symbol" aria-hidden="true">{A2_PLANNING[c.id].icon}</div>:A2_VISUAL[c.id]?<div className="visual-cover-symbol" aria-hidden="true">{({"A2:1":"👥","A2:2":"🔎","A2:3":"🎒","A2:4":"☕","A2:5":"🧗","A2:6":"🛋️","A2:7":"🏠"})[c.id]}</div>:<GameScene kind={sceneKind(c.id+" "+c.title+" "+c.topic)} compact/>}</div>}
   <div className="curriculum-game-details"><small>Chapter {c.chapter}</small><h3>{c.title}</h3><p>{c.topic}</p>
   {c.practice?<small>Scenario practice</small>:isComplete(c)?<small>Completed on this device</small>:<small>Optional activity</small>}
   {readGameStars(storageKey,c.id)>0&&<small aria-label={readGameStars(storageKey,c.id)+" best stars"}>{"★".repeat(readGameStars(storageKey,c.id))+"☆".repeat(3-readGameStars(storageKey,c.id))}</small>}
   <button type="button" onClick={()=>onPlay(c)} aria-label={"Play "+c.title}>{isComplete(c)?"Replay":practice?"Practise":"Play"} <span aria-hidden="true">→</span></button></div>
  </article>)}</div></section>:null;})}
  {!cards.length&&<p>No activities for this lesson.</p>}
 </section>;
}
export default function CampusGamesPage(){
 const {user,studentProfile}=useAuth();
 const [search,setSearch]=useSearchParams();
 const chapter=missionById(search.get("chapter"));
 const topic=getTopicGame(search.get("level"),search.get("day"));
 const enrolled=normalizeCourseLevel(studentProfile?.level);
 const lessonDay=chapter?.day ?? topic?.day;
 const level=chapter?"A1":topic?.level||(LEVELS.includes(search.get("level"))?search.get("level"):LEVELS.includes(enrolled)?enrolled:"A1");
 if(!user?.uid)return null;
 const storageKey="falowen:city:v1:"+user.uid;
 if (search.get("level")==="C1" && search.get("story")===C1_STORY_ID) {
  return <div key={user.uid} className="curriculum-games-shell">
   <Suspense fallback={<p role="status">Abenteuer wird geladen …</p>}><C1StoryAdventure storageKey={storageKey}/></Suspense>
  </div>;
 }
 return <div key={user.uid} className="curriculum-games-shell">
 {chapter||topic?<><div className="curriculum-library-toolbar"><button type="button" onClick={()=>setSearch({level})}>← All chapter games</button><Link to={`/campus/course/lesson/${level}/${lessonDay}${chapter ? `?chapter=${encodeURIComponent(chapter.chapter)}` : ""}`}>Back to lesson</Link></div>
 <p className="curriculum-game-context">{level} · Day {chapter?.day||topic.day} · {chapter?.title||getChapterCards(level).find(c=>c.day===topic.day)?.topic}</p>
 <CurriculumGame chapter={chapter} topic={topic} storageKey={storageKey}/></>:
 <GameLibrary key={level} level={level} storageKey={storageKey} onLevel={l=>setSearch({level:l})} onPlay={c=>setSearch(gameSearchParams(level,c))}/>}
 </div>;
}
