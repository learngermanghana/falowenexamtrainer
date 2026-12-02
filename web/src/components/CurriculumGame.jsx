import React from "react";
import A1ChapterGames from "./A1ChapterGames";
import ChapterAdventure,{CHAPTER_ADVENTURES} from "./ChapterAdventure";
import TopicGame from "./TopicGame";
import DecisionWorld,{getDecisionWorld} from "./DecisionWorld";
import RestaurantServiceGame from "./RestaurantServiceGame";
import RailwayJourney from "./RailwayJourney";
import JobInterviewGame from "./JobInterviewGame";
import WorldMission,{WORLDS} from "./WorldMission";
import {VISUAL_GAMES} from "../data/a1VisualGames";
import {getCharacter} from "../data/falowenSupermarket";
import "./CampusGamesPage.css";
import "./CurriculumGames.css";

export function getGameIdentity(chapter,topic){
 return chapter?.id || (topic ? topic.level+":"+topic.day : "");
}
export default function CurriculumGame({chapter,topic,storageKey}){
 const identity=getGameIdentity(chapter,topic);
 const kind=CHAPTER_ADVENTURES[identity];
 let character="kwame";
 if(storageKey)try{character=getCharacter(localStorage.getItem(storageKey+":character")).id;}catch{}
 let game;
 if(identity==="A2:11")game=<RailwayJourney storageKey={storageKey}/>;
 else if(kind&&storageKey)game=<ChapterAdventure kind={kind} storageKey={storageKey} identity={identity}/>;
 else if(WORLDS[identity])game=<WorldMission key={storageKey+":"+identity} id={identity} storageKey={storageKey}/>;
 else if(identity==="A2:13")game=<JobInterviewGame storageKey={storageKey}/>;
 else if(identity==="A2:8")game=<RestaurantServiceGame storageKey={storageKey}/>;
 else if(getDecisionWorld(identity))game=<DecisionWorld id={identity} storageKey={storageKey}/>;
 else if(chapter&&storageKey)game=<A1ChapterGames storageKey={storageKey+":a1-chapters:v1"} character={character} initialChapter={chapter.id} initialVisual={Boolean(VISUAL_GAMES[chapter.id]&&["A1-2.3","A1-12.1"].includes(chapter.id))} embedded/>;
 else if(topic)game=<TopicGame game={topic}/>;
 else return null;
 return <div className="curriculum-game-player city-games" key={storageKey+":"+identity}>{game}</div>;
}
