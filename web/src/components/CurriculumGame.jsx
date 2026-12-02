import React from "react";
import A1ChapterGames from "./A1ChapterGames";
import ChapterAdventure,{CHAPTER_ADVENTURES} from "./ChapterAdventure";
import TopicGame from "./TopicGame";
import PilotMission from "./PilotMission";
import JobInterviewGame from "./JobInterviewGame";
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
 try{character=getCharacter(localStorage.getItem(storageKey+":character")).id;}catch{}
 let game;
 if(kind&&storageKey)game=<ChapterAdventure kind={kind} storageKey={storageKey} identity={identity}/>;
 else if(identity==="A2:13")game=<JobInterviewGame/>;
 else if(identity==="A1-12.1"||identity==="A2:8"||identity==="B1:4")game=<PilotMission id={identity==="A2:8"?"A2-3.8":identity==="B1:4"?"B1-2.4":identity}/>;
 else if(chapter&&storageKey)game=<A1ChapterGames storageKey={storageKey+":a1-chapters:v1"} character={character} initialChapter={chapter.id} initialVisual={Boolean(VISUAL_GAMES[chapter.id]&&chapter.id==="A1-2.3")} embedded/>;
 else if(topic)game=<TopicGame game={topic}/>;
 else return null;
 return <div className="curriculum-game-player city-games" key={identity}>{game}</div>;
}
