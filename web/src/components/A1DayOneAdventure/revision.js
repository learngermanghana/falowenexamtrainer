import {A1_GAME_MISSIONS} from "../../data/a1ChapterGames";
import {getFocusedA1Story} from "./focusedStories";

// Use the previous teaching day, not the previous array slot (Day 16 has two).
export function revisionFor(identity) {
  const day = A1_GAME_MISSIONS.find(item => item.id === identity)?.day;
  if (!day || day === 1) return [];
  const prior = A1_GAME_MISSIONS.filter(item => item.day === day - 1);
  const older = A1_GAME_MISSIONS.filter(item => item.day < day - 1);
  const questions = [];
  function add(item, index) {
    const scene = getFocusedA1Story(item.id).scenes[index];
    // Reverse some choices so remembering the old button position isn't enough.
    const flip = (day + questions.length) % 2 === 0;
    questions.push({...scene, sourceId:item.id, sourceDay:item.day, sourceIndex:index,
      choices:flip ? [...scene.choices].reverse() : scene.choices,
      answer:flip ? 1 - scene.answer : scene.answer});
  }
  for (let i=0; i<3; i++) add(prior[i % prior.length], i);
  if (older.length) {
    add(older[older.length - 1], day % 3);
    add(older[Math.floor((older.length - 1) / 2)], (day + 1) % 3);
  }
  return questions;
}
