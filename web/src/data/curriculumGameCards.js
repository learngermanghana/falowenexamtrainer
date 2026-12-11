import {getLessonsByLevel} from "./lessonCatalog";
import {getTopicGame} from "./topicGames";
import {getB1Story} from "./b1StoryCatalog.js";
import {A1_GAME_MISSIONS} from "./a1ChapterGames";
import {A1_STARTER} from "./a1StarterWorlds";
import {A1_DAY_ONE_EPISODE} from "./storySeries";
import {A2_PLANNING} from "./a2PlanningMissions";
import {A2_VISUAL} from "./a2VisualMissions";
import {WORLDS,getDecisionWorld} from "./curriculumGameMetadata";

const themes=[[/restaurant|essen|food|café|trinken/i,"🍽️"],[/verkehr|bahnhof|travel|reise|transport/i,"🚆"],[/arbeit|beruf|job|bewerb|interview/i,"💼"],[/wohnung|zimmer|housing|home/i,"🏠"],[/umwelt|klima|natur|environment/i,"🌱"],[/familie|family|freunde/i,"👥"],[/digital|medien|internet/i,"💻"],[/film|kino|kultur/i,"🎬"]];
const iconFor=s=>themes.find(([r])=>r.test(s))?.[1]||"🧩";
const interactive=new Set(["A2:8","A2:11","A2:13","A2:17","A2:18","B1:4"]);
const titles={"A1-2.3":"Familienbaum","A1-12.1":"Zimmer-Detektiv","A1-4.7":"Sprechstudio","A1-5.9":"Sprech-Challenge","A1-3":"Supermarkt-Abenteuer","A1-8":"Am Bahnhof","A1-11":"Finde den Weg","A2:11":"Bahnreise","A2:13":"Job Challenge"};
export function getChapterCards(level){
 if(level==="A1")return A1_GAME_MISSIONS.map(m=>({id:m.id,day:m.day,chapter:m.chapter,topic:m.title,title:m.id===A1_DAY_ONE_EPISODE.lessonId?A1_DAY_ONE_EPISODE.title:A1_STARTER[m.id]?.name||titles[m.id]||m.name,icon:m.icon,mission:m,practice:!A1_STARTER[m.id]&&!["A1-2","A1-2.3","A1-3","A1-5","A1-6","A1-8","A1-10","A1-11","A1-12.1","A1-4.7","A1-5.9"].includes(m.id)}));
 return [...new Map(getLessonsByLevel(level).filter(l=>getTopicGame(level,l.day)).map(l=>[l.day,l])).values()].sort((a,b)=>a.day-b.day).map(l=>{
  const topic=getTopicGame(level,l.day),id=level+":"+l.day;
  const story=getB1Story(id);
  if(story)return {id,day:l.day,chapter:l.chapter,topic:l.title,title:story.title,icon:iconFor(l.title),scenario:topic,practice:false};
  return {id,day:l.day,chapter:l.chapter,topic:l.title,title:A2_PLANNING[id]?.title||A2_VISUAL[id]?.title||getDecisionWorld(id)?.title||WORLDS[id]?.title||titles[id]||(topic.environment?"Scham am Fluss":topic.title),icon:iconFor(l.title+" "+topic.title),scenario:topic,practice:!A2_PLANNING[id]&&!A2_VISUAL[id]&&!interactive.has(id)&&!getDecisionWorld(id)&&!topic.environment};
 });
}

export function gameSearchParams(level, card) {
 return card.mission ? {chapter:card.id} : {level,day:String(card.day)};
}

export function nextCurriculumGame(level, identity) {
 const cards = getChapterCards(level);
 const index = cards.findIndex(card => card.id === identity);
 const next = index >= 0 ? cards[index + 1] : undefined;
 if (!next) return null;
 return {day:next.day,title:next.title,path:"/campus/games?" + new URLSearchParams(gameSearchParams(level,next))};
}
