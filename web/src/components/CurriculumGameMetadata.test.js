import {getChapterCards} from "./CampusGamesPage";
import {getTopicGame,TOPIC_GAME_LEVELS} from "../data/topicGames";
import {CHAPTER_ADVENTURES,WORLDS,getDecisionWorld} from "../data/curriculumGameMetadata";
test("canonical game cards have unique identifiers and valid routes across levels",()=>{
 for(const level of ["A1",...TOPIC_GAME_LEVELS]){
  const cards=getChapterCards(level);
  expect(cards.length).toBeGreaterThan(0);
  expect(new Set(cards.map(c=>c.id)).size).toBe(cards.length);
  for(const c of cards){
   expect(c.day).toBeGreaterThan(0);
   if(level==="A1")expect(c.mission.id).toBe(c.id);
   else expect(getTopicGame(level,c.day)).toBeTruthy();
  }
 }
});
test("specialized game identifiers map to published chapter cards",()=>{
 const cards=["A1",...TOPIC_GAME_LEVELS].flatMap(getChapterCards).map(c=>c.id);
 for(const id of [...Object.keys(CHAPTER_ADVENTURES),...Object.keys(WORLDS),"A2:8","A2:13","B1:4","B1:27","B2:4","B2:10","C1:3","C1:17"])expect(cards).toContain(id);
 expect(getDecisionWorld("C1:3").title).toBe("Die Schlagzeilenredaktion");
});
