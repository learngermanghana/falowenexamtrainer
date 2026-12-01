import {VISUAL_GAMES,correctVisualAnswer,restoreVisualProgress,visualProgress,advanceVisual,replayVisual,visualRounds,CLOTHES,COLORS,FAMILY_PEOPLE} from "./a1VisualGames";
import {A1_GAME_MISSIONS} from "./a1ChapterGames";
test("visual games are keyed to the intended real A1 chapters",()=>{
 expect(Object.keys(VISUAL_GAMES).map(id=>A1_GAME_MISSIONS.find(m=>m.id===id).day)).toEqual([6,10,18]);
 expect(Object.values(VISUAL_GAMES).map(g=>g.rounds.length)).toEqual([3,3,3]);
 for(const round of VISUAL_GAMES["A1-6"].rounds)for(const [part,color] of Object.entries(round.answer)){
  expect(CLOTHES[part].colors).toContain(color);expect(COLORS[color]).toBeTruthy();
 }
 expect(FAMILY_PEOPLE.map(p=>p.id)).toEqual(["anna","paul","lina","ben"]);
});
test("every round validates exact answers; replay preserves a single earned badge",()=>{
 let progress={};
 for(const [id,game] of Object.entries(VISUAL_GAMES)){
  game.rounds.forEach((round,i)=>{
   expect(correctVisualAnswer(id,i,round.answer)).toBe(true);
   expect(advanceVisual(progress,id,{})).toBe(progress);
   expect(correctVisualAnswer(id,i,{...round.answer,extra:true})).toBe(false);
   progress=advanceVisual(progress,id,round.answer);
  });
  expect(visualProgress(progress,id)).toEqual({next:3,best:true});
  expect(advanceVisual(progress,id,{})).toBe(progress);
 }
 expect(restoreVisualProgress(JSON.stringify(progress))).toEqual(progress);
 const replay=replayVisual(progress,"A1-6");
 expect(replay["A1-6"]).toEqual({next:0,best:true,variant:1});
 expect(Object.values(replay).filter(p=>p.best)).toHaveLength(3);
});
test("rejects corrupt or unknown saved data",()=>{
 expect(restoreVisualProgress('{"A1-6":{"next":3,"best":false},"A1-2.3":{"next":9,"best":true},"other":{"next":1,"best":true}}')).toEqual({});
 expect(restoreVisualProgress("broken")).toEqual({});
 expect(restoreVisualProgress('{"A1-12.1":{"next":2,"best":false}}')).toEqual({"A1-12.1":{next:2,best:false}});
});

test("alternate scenarios use the same controls and remain valid after reload",()=>{
 for(const id of Object.keys(VISUAL_GAMES)){
  let p=replayVisual({[id]:{next:3,best:true}},id);
  expect(visualRounds(id,1)).toHaveLength(3);
  for(const round of visualRounds(id,1)){
   p=advanceVisual(p,id,round.answer);
  }
  expect(p[id]).toEqual({next:3,best:true,variant:1});
  expect(restoreVisualProgress(JSON.stringify(p))).toEqual(p);
  expect(replayVisual(p,id)[id]).toEqual({next:0,best:true});
 }
 expect(correctVisualAnswer("A1-6",0,VISUAL_GAMES["A1-6"].rounds[0].answer,1)).toBe(false);
 for(const round of visualRounds("A1-6",1))for(const [part,color] of Object.entries(round.answer))expect(CLOTHES[part].colors).toContain(color);
});
