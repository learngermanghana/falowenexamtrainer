import React from "react";
import { getLessonsByLevel } from "../data/lessonCatalog";
import { getTopicGame, TOPIC_GAME_LEVELS } from "../data/topicGames";
import TopicGame from "./TopicGame";
import GameSoundFrame from "./GameSoundFrame.jsx";

export default function TopicGameLibrary({ level, day, onSelect }) {
  const lessons = getLessonsByLevel(level).filter((lesson) => getTopicGame(level, lesson.day));
  const game = getTopicGame(level, day) || getTopicGame(level, lessons[0]?.day);
  if (!game) return null;

  return (
    <section aria-label="Topic games">
      <div className="topic-game-picker">
        <label>
          Level
          <select value={level} onChange={(event) => onSelect(event.target.value, 1)}>
            {TOPIC_GAME_LEVELS.map((option) => <option key={option}>{option}</option>)}
          </select>
        </label>
        <label>
          Lesson
          <select value={game.day} onChange={(event) => onSelect(level, Number(event.target.value))}>
            {lessons.map((lesson) => <option key={lesson.id} value={lesson.day}>{lesson.day} · {lesson.title}</option>)}
          </select>
        </label>
      </div>
      <GameSoundFrame><TopicGame game={game} /></GameSoundFrame>
    </section>
  );
}
