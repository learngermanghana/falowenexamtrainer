import React from "react";
import { GameCompletionContext } from "./GameCompletion";
import { SWAHILI_CURRICULUM } from "../data/swahili/curriculumRegistry";
import DecisionWorld from "./DecisionWorld";
import SwahiliMarketGame from "./SwahiliMarketGame";
import GameInstructions from "./GameInstructions";
import GameSoundFrame from "./GameSoundFrame";
import { SWAHILI_GAME_WORLDS } from "../data/swahili/gameWorlds";
import {getSwahiliLessonGame} from "../data/swahili/lessonGames";
import "./CampusGamesPage.css";
import "./CurriculumGames.css";

export default function SwahiliCourseGame({ uid, level, day }) {
  const world=day?getSwahiliLessonGame(level,day):SWAHILI_GAME_WORLDS[level];
  if(!world)return <p>Hakuna mchezo wa somo hili bado. · Lesson game not yet available.</p>;
  const market = level === "A1" && Number(day) === 10;
  const identity = level + ":swahili" + (day ? ":" + day : "");
  const storageKey = uid ? "falowen:swahili-games:v1:" + uid : undefined;
  const lessons = (SWAHILI_CURRICULUM[level] || []).filter(lesson => lesson.published);
  const current = lessons.find(lesson => lesson.day === Number(day));
  const following = lessons.find(lesson => lesson.day > (Number(day) || 0) && getSwahiliLessonGame(level, lesson.day));
  const lessonPath = lesson => "/campus/course/swahili" + lesson.route;
  const studyPath = current ? lessonPath(current) + "?view=grammar&radio=done" : "/campus/course";
  const next = following && { day: following.day, title: following.title, path: lessonPath(following) + "?view=game&radio=done" };
  return (
    <GameSoundFrame language="sw" level={level} day={day} className="curriculum-game-player city-games">
      <GameInstructions level={level} language="sw">{market ? "Use the plus and minus buttons (or drag products into the basket). Match the shopping list, check your basket, ask politely for a discount and enter the final amount. This practice is not graded." : undefined}</GameInstructions>
      <GameCompletionContext.Provider value={{ identity, storageKey, next, studyPath, language: "sw" }}>
        {market ? <SwahiliMarketGame key={identity} /> : <DecisionWorld key={identity} id={identity} world={world} language="sw" storageKey={storageKey} />}
      </GameCompletionContext.Provider>
    </GameSoundFrame>
  );
}
