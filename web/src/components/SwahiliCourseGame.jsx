import React from "react";
import DecisionWorld from "./DecisionWorld";
import GameInstructions from "./GameInstructions";
import GameSoundFrame from "./GameSoundFrame";
import { SWAHILI_GAME_WORLDS } from "../data/swahili/gameWorlds";
import "./CampusGamesPage.css";

export default function SwahiliCourseGame({ uid, level }) {
  return (
    <GameSoundFrame language="sw" className="curriculum-game-player city-games">
      <GameInstructions level={level} language="sw" />
      <DecisionWorld id={level + ":swahili"} world={SWAHILI_GAME_WORLDS[level]}
        language="sw" storageKey={"falowen:swahili-games:v1:" + uid} />
    </GameSoundFrame>
  );
}
