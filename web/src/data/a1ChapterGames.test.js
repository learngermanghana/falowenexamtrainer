import {getLessonsByLevel} from "./lessonCatalog";
import {A1_GAME_MISSIONS,advanceChapter,chapterProgress,replayChapter,restoreChapterProgress,isCorrect,shuffledCards} from "./a1ChapterGames";

test("every canonical A1 teaching chapter has exactly one original mission, with both day 16 entries",()=>{
 const expected=getLessonsByLevel("A1").filter(l=>l.day>=1&&l.day<=22).map(l=>l.id);
 expect(A1_GAME_MISSIONS.map(m=>m.id)).toEqual(expected);
 expect(A1_GAME_MISSIONS).toHaveLength(23);
 expect(A1_GAME_MISSIONS.filter(m=>m.day===16).map(m=>m.chapter)).toEqual(["9","10"]);
 expect(new Set(A1_GAME_MISSIONS.map(m=>m.id)).size).toBe(23);
 for(const m of A1_GAME_MISSIONS){
  expect(m.steps).toHaveLength(3);expect(m.scene).toBeTruthy();
  for(const step of m.steps){
   if(step.type==="pick")expect(step.options.filter(x=>x===step.answer)).toHaveLength(1);
   if(step.type==="collect")expect(step.answer.every(x=>step.options.includes(x))).toBe(true);
   expect(isCorrect(step,step.type==="oral"?true:step.answer)).toBe(true);
  }
 }
});
test("all missions are completable; wrong answers do not advance or inflate best XP",()=>{
 let p={};
 for(const m of A1_GAME_MISSIONS){
  for(const step of m.steps){
   expect(advanceChapter(p,m.id,"definitely wrong")).toBe(p);
   p=advanceChapter(p,m.id,step.type==="oral"?true:step.answer);
  }
  expect(chapterProgress(p,m.id)).toEqual({next:3,best:true});
  expect(advanceChapter(p,m.id,true)).toBe(p);
 }
 expect(restoreChapterProgress(JSON.stringify(p))).toEqual(p);
 const first=A1_GAME_MISSIONS[0].id;
 const replay=replayChapter(p,first);
 expect(chapterProgress(replay,first)).toEqual({next:0,best:true});
 expect(Object.values(replay).filter(x=>x.best)).toHaveLength(23);
});
test("reject malformed progress, unknown IDs and invalid word or collection answers",()=>{
 const first=A1_GAME_MISSIONS[0].id;
 expect(restoreChapterProgress("broken")).toEqual({});
 expect(restoreChapterProgress(JSON.stringify({[first]:{next:3,best:false},unknown:{next:1,best:true}}))).toEqual({});
 expect(restoreChapterProgress(JSON.stringify({[first]:{next:2,best:false}}))).toEqual({[first]:{next:2,best:false}});
 const order=A1_GAME_MISSIONS[0].steps[1];
 expect(isCorrect(order,[...order.answer].reverse())).toBe(false);
 const collect=A1_GAME_MISSIONS.find(m=>m.id==="A1-1.3").steps[1];
 expect(isCorrect(collect,[collect.answer[0],collect.answer[0]])).toBe(false);
 expect(shuffledCards(["A","M","A"],17).map(x=>x.index).sort()).toEqual([0,1,2]);
 expect(shuffledCards(["A","M","A"],17)).toEqual(shuffledCards(["A","M","A"],17));
});
