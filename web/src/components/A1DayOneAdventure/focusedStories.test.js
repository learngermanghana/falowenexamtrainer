import {getFocusedA1Story} from "./focusedStories";
import {A1_GAME_MISSIONS} from "../../data/a1ChapterGames";
import {getChapterCards,nextCurriculumGame} from "../../data/curriculumGameCards";

test("all 23 A1 game routes have three distinct, bilingual, playable scenes",()=>{
 const cards=getChapterCards("A1");
 expect(cards).toHaveLength(23);
 expect(new Set(cards.map(c=>c.day)).size).toBe(22);
 expect(cards.filter(c=>c.day===16)).toHaveLength(2);
 expect(cards.map(c=>c.id)).toEqual(A1_GAME_MISSIONS.map(m=>m.id));
 for(const card of cards){
  const story=getFocusedA1Story(card.id);
  expect(story.episode.title).toBe(card.title);
  expect(story.scenes).toHaveLength(3);
  expect(story.recap).toHaveLength(3);
  expect(story.closing).toBeTruthy();
  expect(story.closingEn).toBeTruthy();
  for(const scene of story.scenes){
   expect(scene.choices).toHaveLength(2);
   expect(new Set(scene.choices.map(c=>c.text)).size).toBe(2);
   expect([0,1]).toContain(scene.answer);
   expect(scene.destination).toBeGreaterThan(scene.start);
   for(const field of ["title","place","situation","situationEn","line","lineEn","prompt","promptEn","reply","replyEn","retry","retryEn"]) expect(scene[field]).toBeTruthy();
   for(const option of scene.choices) expect(option.en).toBeTruthy();
  }
 }
 expect(nextCurriculumGame("A1",cards.at(-1).id)).toBeNull();
 expect(getFocusedA1Story("A2:1")).toBeNull();
});
