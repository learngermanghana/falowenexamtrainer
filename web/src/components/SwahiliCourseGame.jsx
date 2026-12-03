import React, { lazy, Suspense } from "react";
import { A1_IMMERSIVE_SW } from "../data/swahili/immersiveA1";
const SwahiliA1Immersive = lazy(() => import("./SwahiliA1Immersive"));
import DecisionWorld from "./DecisionWorld";
import GameInstructions from "./GameInstructions";
import GameSoundFrame from "./GameSoundFrame";
import { SWAHILI_GAME_WORLDS } from "../data/swahili/gameWorlds";
import {getSwahiliLessonGame} from "../data/swahili/lessonGames";
import "./CampusGamesPage.css";

export default function SwahiliCourseGame({ uid, level, day }) {
  const world=day?getSwahiliLessonGame(level,day):SWAHILI_GAME_WORLDS[level];
  if(!world)return <p>Hakuna mchezo wa somo hili bado. · Lesson game not yet available.</p>;
  const immersive = level === "A1" && Boolean(A1_IMMERSIVE_SW[day]);
  return (
    <GameSoundFrame language="sw" level={level} day={day} className="curriculum-game-player city-games">
      <GameInstructions level={level} language="sw">{immersive ? "Read or listen to the instruction, choose a matching item, and retry if needed. Correct choices appear in the scene. Continue to the next step and complete the mission. This is optional practice." : undefined}</GameInstructions>
      {immersive ? <Suspense fallback={<p role="status">Inapakia mchezo…</p>}><SwahiliA1Immersive key={`${uid}:${day}`} day={day} uid={uid}/></Suspense> : <DecisionWorld key={`${level}:${day||"general"}`} id={level + ":swahili"+(day?":"+day:"")} world={world}
        language="sw" storageKey={uid?"falowen:swahili-games:v1:"+uid:undefined} />}
    </GameSoundFrame>
  );
}
