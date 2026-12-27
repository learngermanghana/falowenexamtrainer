import {revisionFor} from "../components/A1DayOneAdventure/revision";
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

test("A1 revision only draws earlier days and covers both Day 16 chapters",()=>{
 for(const {day,id} of A1_GAME_MISSIONS) {
  const round=revisionFor(id);
  expect(round).toHaveLength(day===1?0:day===2?3:5);
  expect(round.slice(0,3).every(q=>q.sourceDay===day-1)).toBe(true);
  expect(round.slice(3).every(q=>q.sourceDay<day-1)).toBe(true);
  expect(new Set(round.map(q=>q.sourceId+":"+q.sourceIndex)).size).toBe(round.length);
  if(day===17) expect(new Set(round.slice(0,3).map(q=>q.sourceId))).toEqual(new Set(["A1-9","A1-10"]));
 }
});
