import React from "react";
import CurriculumGame from "./CurriculumGame";
import SwahiliCourseGame from "./SwahiliCourseGame";
import {A1_GAME_MISSIONS} from "../data/a1ChapterGames";
import {getTopicGame} from "../data/topicGames";
export default function PublicGamePlayer({game}){
 if(game.language==="kiswahili")return <SwahiliCourseGame level={game.level.toUpperCase()} day={game.id} guest/>;
 const chapter=game.level==="a1"?A1_GAME_MISSIONS.find(m=>m.id===game.id):null;
 const topic=chapter?null:getTopicGame(game.level.toUpperCase(),game.id);
 if(!chapter&&!topic)return <p role="alert">This game is currently unavailable.</p>;
 return <CurriculumGame chapter={chapter} topic={topic} storageKey={"falowen:public-games:v1:"+game.language+":"+game.slug+":"+game.level} guest/>;
}
