import { missionById } from "./a1ChapterGames";
import { A1_DAY_ONE_EPISODE } from "./storySeries";

export function getA1PracticePath(identity) {
  if (identity === A1_DAY_ONE_EPISODE.lessonId || !missionById(identity)) return null;
  const params = new URLSearchParams({ chapter: identity, mode: "practice" });
  return "/campus/games?" + params;
}
