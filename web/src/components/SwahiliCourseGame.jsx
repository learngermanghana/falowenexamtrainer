import React from "react";
import DecisionWorld from "./DecisionWorld";
import GameInstructions from "./GameInstructions";
import GameSoundFrame from "./GameSoundFrame";
import { SWAHILI_GAME_WORLDS } from "../data/swahili/gameWorlds";
import {getSwahiliLessonGame} from "../data/swahili/lessonGames";
import "./CampusGamesPage.css";

export default function SwahiliCourseGame({ uid, level, day, guest=false }) {
  const world=day?getSwahiliLessonGame(level,day):SWAHILI_GAME_WORLDS[level];
  if(!world)return <p>Hakuna mchezo wa somo hili bado. · Lesson game not yet available.</p>;
  return (
    <GameSoundFrame guest={guest} language="sw" level={level} day={day} className="curriculum-game-player city-games">
      <GameInstructions level={level} language="sw" />
      <DecisionWorld key={`${level}:${day||"general"}`} id={level + ":swahili"+(day?":"+day:"")} world={world}
        language="sw" storageKey={uid?"falowen:swahili-games:v1:"+uid:undefined} />
    </GameSoundFrame>
  );
}
