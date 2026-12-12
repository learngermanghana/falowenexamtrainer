import { GameCompletionContext } from "./GameCompletion";
import { nextCurriculumGame } from "../data/curriculumGameCards";
import storyCatalog from "../data/a1StoryCatalog.js";
import StoryAdventure from "./StoryAdventure.jsx";
import B1StoryAdventure from "./B1StoryAdventure.jsx";
import { getB1Story } from "../data/b1StoryCatalog.js";
import GameCompletion from "./GameCompletion.jsx";
import { A1_STORY_SERIES } from "../data/storySeries.js";
import { getFocusedA2Story } from "../data/a2FocusedStories";
import { getFocusedA1Story } from "./A1DayOneAdventure/focusedStories";
import { getA1PracticePath } from "../data/a1Practice";
import GameInstructions from "./GameInstructions";
import GameSoundFrame from "./GameSoundFrame.jsx";
import React,{lazy,Suspense} from "react";
import {CHAPTER_ADVENTURES,WORLDS,getDecisionWorld} from "../data/curriculumGameMetadata";
import {A1_STARTER} from "../data/a1StarterWorlds";
import {A2_PLANNING} from "../data/a2PlanningMissions";
import {A2_VISUAL} from "../data/a2VisualMissions";
import {VISUAL_GAMES} from "../data/a1VisualGames";
import {getCharacter} from "../data/falowenSupermarket";
import "./CampusGamesPage.css";
import "./CurriculumGames.css";

const B1FocusedAdventure=lazy(()=>import("./B1FocusedAdventure/B1FocusedAdventure"));
const A2FocusedAdventure=lazy(()=>import("./A2FocusedAdventure/A2FocusedAdventure"));
const A1DayOneAdventure=lazy(()=>import("./A1DayOneAdventure/A1DayOneAdventure"));
const A1StarterWorld=lazy(()=>import("./A1StarterWorld"));
const A2PlanningMission=lazy(()=>import("./A2PlanningMission"));
const A2VisualMission=lazy(()=>import("./A2VisualMission"));
const A1ChapterGames=lazy(()=>import("./A1ChapterGames"));
const ChapterAdventure=lazy(()=>import("./ChapterAdventure"));
const TopicGame=lazy(()=>import("./TopicGame"));
const DecisionWorld=lazy(()=>import("./DecisionWorld"));
const RestaurantServiceGame=lazy(()=>import("./RestaurantServiceGame"));
const RailwayJourney=lazy(()=>import("./RailwayJourney"));
const JobInterviewGame=lazy(()=>import("./JobInterviewGame"));
const WorldMission=lazy(()=>import("./WorldMission"));

const instructionsByGame = new Map([
  [A1StarterWorld, "Follow the prompt in each round. Tap a picture, put the words in order, or set the clock as shown. Use the feedback to try again, then select Next round."],
  [A2PlanningMission, "Read each request and choose an item that fits the plan. Check the remaining time or budget if shown. Select Zum Plan hinzufügen to add your choice."],
  [A2VisualMission, "Read what you are looking for, then tap the picture that matches. Compare the visible details if you need to try again, and continue once you find the match."],
  [RailwayJourney, "Check the destination, time and budget. Select a train from the timetable and follow the prompts to complete the journey."],
  [ChapterAdventure, "Pick a character, then select Abenteuer starten. Follow the mission prompts to choose items, locations or directions in the scene."],
  [WorldMission, "Read the task and choose an answer. Select Hinweis for a hint if needed. After a correct answer, select Weiter to move on."],
  [JobInterviewGame, "Read the interviewer's request and choose the document or response that fits. Use the feedback to try again, then continue to the next part of the interview."],
  [RestaurantServiceGame, "Read each table’s order and use the plus and minus buttons to fill your tray. Serve the order, enter the total when asked and move on to the next table."],
  [A1ChapterGames, "Follow the prompt to select an answer, arrange words, collect items or enter a number. When Check answer appears, use it to check your work. Continue when ready."],
  [TopicGame, "Read the situation and choose a response. If you see a word bank, tap the words in order to build a sentence. Follow the feedback to finish the activity."],
]);

class GameLoadBoundary extends React.Component {
 constructor(props){super(props);this.state={failed:false};}
 static getDerivedStateFromError(){return {failed:true};}
 render(){return this.state.failed?<div role="alert"><p>The game could not load. Your saved progress has not been reset.</p><button type="button" onClick={()=>window.location.reload()}>Reload page</button></div>:this.props.children;}
}
export function getGameIdentity(chapter,topic){
 return chapter?.id || (topic ? topic.level+":"+topic.day : "");
}
export default function CurriculumGame({chapter,topic,storageKey,onBackToStudy,a1Practice=false,b1Practice=false,a2LegacyForTest=false}){
 const identity=getGameIdentity(chapter,topic);
 const b1Story=getB1Story(identity);
 const focusedA2Story=Boolean(!a2LegacyForTest && getFocusedA2Story(identity));
 const focusedB1Story=Boolean(b1Story && !b1Practice);
 const practicePath=storageKey && getA1PracticePath(chapter?.id);
 const focusedA1Story=Boolean(getFocusedA1Story(identity)) && !(a1Practice && practicePath);
 const kind=CHAPTER_ADVENTURES[identity];
 let character="kwame";
 if(storageKey)try{character=getCharacter(localStorage.getItem(storageKey+":character")).id;}catch{}
 let game;
 if(focusedA2Story)game=<A2FocusedAdventure identity={identity} storageKey={storageKey}/>;
 else if(focusedA1Story)game=<A1DayOneAdventure identity={identity} storageKey={storageKey}/>;
 else if(focusedB1Story)game=<B1FocusedAdventure episode={b1Story} characters={storyCatalog.characters} storageKey={storageKey}/>;
 else if(b1Story)game=<B1StoryAdventure episode={b1Story} characters={storyCatalog.characters} storageKey={storageKey} storage={typeof window!=="undefined"?window.localStorage:undefined} completion={<GameCompletion participation/>}/>;
 else if(A1_STARTER[identity])game=<A1StarterWorld id={identity} storageKey={storageKey}/>;
 else if(A2_PLANNING[identity])game=<A2PlanningMission id={identity} storageKey={storageKey}/>;
 else if(A2_VISUAL[identity])game=<A2VisualMission id={identity} storageKey={storageKey}/>;
 else if(identity==="A2:11")game=<RailwayJourney storageKey={storageKey}/>;
 else if(kind&&storageKey)game=<ChapterAdventure kind={kind} storageKey={storageKey} identity={identity}/>;
 else if(WORLDS[identity])game=<WorldMission key={storageKey+":"+identity} id={identity} storageKey={storageKey}/>;
 else if(identity==="A2:13")game=<JobInterviewGame storageKey={storageKey}/>;
 else if(identity==="A2:8")game=<RestaurantServiceGame storageKey={storageKey}/>;
 else if(getDecisionWorld(identity))game=<DecisionWorld id={identity} storageKey={storageKey}/>;
 else if(chapter&&storageKey)game=<A1ChapterGames storageKey={storageKey+":a1-chapters:v1"} character={character} initialChapter={chapter.id} initialVisual={Boolean(VISUAL_GAMES[chapter.id]&&["A1-2.3","A1-12.1"].includes(chapter.id))} embedded/>;
 else if(topic)game=<TopicGame game={topic}/>;
 else return null;
 const level = chapter ? "A1" : topic.level;
 const episode=chapter&&storyCatalog.episodes.find(e=>e.lessonId===identity||e.aliases.includes(identity));
 const day = chapter?.day ?? topic.day;
 const studyPath = `/campus/course/lesson/${level}/${day}${chapter ? `?chapter=${encodeURIComponent(chapter.chapter)}` : ""}`;
 const completion = {identity,storageKey,studyPath,onBackToStudy,next:nextCurriculumGame(level,identity)};
 const panel = (
   <GameLoadBoundary key={storageKey + ":" + identity}>
     <GameCompletionContext.Provider value={completion}>
       <Suspense fallback={<p role="status">Loading game…</p>}>
         {episode && !focusedA1Story
           ? <StoryAdventure series={A1_STORY_SERIES} episode={episode} characters={storyCatalog.characters}>{game}</StoryAdventure>
           : game}
       </Suspense>
     </GameCompletionContext.Provider>
   </GameLoadBoundary>
 );
 if (focusedA1Story || focusedB1Story || focusedA2Story) return panel;
 return (
   <GameSoundFrame className="curriculum-game-player city-games" level={topic?.level || (chapter ? "A1" : null)} day={chapter?.day || topic?.day} streamlined={["A2", "B1", "B2", "C1"].includes(level)} key={storageKey + ":" + identity}>
     {!b1Story && !["B2","C1"].includes(level) && <GameInstructions level={level}>{instructionsByGame.get(game.type)}</GameInstructions>}
     {panel}
   </GameSoundFrame>
 );
}
