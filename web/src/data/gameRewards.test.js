import {readGameStars,saveGameStars,summarizeRewards,starsForErrors} from "./gameRewards";
beforeEach(()=>localStorage.clear());
test("best stars never decrease and XP is counted once per chapter",()=>{
 saveGameStars("one","A2:8",2);saveGameStars("one","A2:8",1);
 expect(readGameStars("one","A2:8")).toBe(2);
 saveGameStars("one","A2:8",3);
 expect(readGameStars("two","A2:8")).toBe(0);
 expect(summarizeRewards([{id:"A2:8"},{id:"A2:11"},{id:"A2:13"}],"one",c=>c.id==="A2:11")).toEqual({completed:2,xp:200,stars:3});
 expect(saveGameStars("one","A2:8",9)).toBe(false);
 expect(starsForErrors(0)).toBe(3);expect(starsForErrors(2)).toBe(2);expect(starsForErrors(3)).toBe(1);
});
