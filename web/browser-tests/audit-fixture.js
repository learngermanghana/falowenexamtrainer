import React from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import C1StoryAdventure from "../src/components/C1StoryAdventure/C1StoryAdventure.jsx";
import CityLocationAdventure from "../src/components/CityLocationAdventure.jsx";
import { VISUAL_GAMES } from "../src/data/a1VisualGames.js";
import CurriculumGame from "../src/components/CurriculumGame.jsx";
import SwahiliCourseGame from "../src/components/SwahiliCourseGame.jsx";
import { A1_GAME_MISSIONS } from "../src/data/a1ChapterGames.js";
import { TOPIC_GAME_LEVELS, getTopicGame } from "../src/data/topicGames.js";
import { getLessonsByLevel } from "../src/data/lessonCatalog.js";
import { SWAHILI_CURRICULUM, SWAHILI_LEVELS } from "../src/data/swahili/curriculumRegistry.js";
import { getSwahiliLessonGame } from "../src/data/swahili/lessonGames.js";
import { SWAHILI_GAME_WORLDS } from "../src/data/swahili/gameWorlds.js";

const german = (id, level, day, title, props) => ({
  id, level, day, title, language: "de",
  render: (practice) => React.createElement(CurriculumGame, { ...props, a1Practice:practice, b1Practice:practice, a2LegacyForTest:practice, storageKey: "audit:" + id }),
});
const swahili = (level, day, world) => ({
  id: "sw:" + level + ":" + (day ?? "general"), level, day, title: world.title, language: "sw",
  render: () => React.createElement(SwahiliCourseGame, { level, day }),
});
const games = [
  ...A1_GAME_MISSIONS.map(chapter => german(chapter.id, "A1", chapter.day, chapter.name, { chapter })),
  ...TOPIC_GAME_LEVELS.flatMap(level =>
    [...new Set(getLessonsByLevel(level).map(lesson => lesson.day))]
      .map(day => getTopicGame(level, day))
      .filter(Boolean)
      .map(topic => german(level + ":" + topic.day, level, topic.day, topic.title, { topic }))),
  ...SWAHILI_LEVELS.flatMap(level => [
    ...(SWAHILI_GAME_WORLDS[level] ? [swahili(level, null, SWAHILI_GAME_WORLDS[level])] : []),
    ...SWAHILI_CURRICULUM[level].filter(lesson => lesson.published && getSwahiliLessonGame(level, lesson.day))
      .map(lesson => swahili(level, lesson.day, getSwahiliLessonGame(level, lesson.day))),
  ]),
];

// The clothing game is an optional branch inside the room chapter.
const clothingChapter = games.find(game => game.id === "A1-6");
if (clothingChapter) games.push({
  ...clothingChapter, id: "A1-6:clothing", title: VISUAL_GAMES["A1-6"].name,
});
const root = createRoot(document.querySelector("#root"));
window.gameAudit = {
  openC1Story() {
    root.render(React.createElement(MemoryRouter, { key: "c1-story" },
      React.createElement("article", { className: "curriculum-games-shell" },
        React.createElement(C1StoryAdventure, { storageKey: "audit:c1-story" }))));
  },
  openCityLayout() {
    root.render(React.createElement("article", { className: "city-games", key: "city-layout", style: { width: "100%", maxWidth: 860, padding: 8 } }, React.createElement(CityLocationAdventure, {kind:"station",storageKey:"audit:responsive-station",character:"kwame",onBest:()=>{}})));
  },
  inventory: games.map(({ render, ...metadata }) => metadata),
  open(id, practice = id.endsWith(":clothing")) {
    const game = games.find(entry => entry.id === id);
    if (!game) throw new Error("Unknown game " + id);
    root.render(React.createElement("article", { key: id, "data-game": id }, game.render(practice)));
  },
};
