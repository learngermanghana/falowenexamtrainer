import {newAdventure,restoreAdventure,selectAdventure,confirmAdventure,answerAdventure,dialogueFor,validOrder,validTrain,restaurantTotal,passportStamps} from "./falowenCityAdventures";
test("restaurant enforces one main dish, one drink and a 15 euro budget",()=>{
 let s=newAdventure("restaurant");
 expect(selectAdventure("restaurant",s,"pizza")).toBe(s);
 expect(answerAdventure("restaurant",s,2)).toBe(s);
 s=answerAdventure("restaurant",s,0);
 expect(confirmAdventure("restaurant",s)).toBe(s);
 s=selectAdventure("restaurant",s,"schnitzel");s=selectAdventure("restaurant",s,"kaffee");
 expect(validOrder(s.selection)).toBe(true);expect(restaurantTotal(s.selection)).toBe(1500);
 s=selectAdventure("restaurant",s,"pizza");expect(s.selection).toEqual(["kaffee","pizza"]);
 s=selectAdventure("restaurant",s,"wasser");expect(restaurantTotal(s.selection)).toBe(1000);
 s=confirmAdventure("restaurant",s);expect(dialogueFor("restaurant",s).choices[1]).toBe("Ich hätte gern eine Pizza und ein Wasser.");
 expect(answerAdventure("restaurant",s,0)).toBe(s);
 s=answerAdventure("restaurant",s,1);s=answerAdventure("restaurant",s,2);
 expect(s.stage).toBe("done");expect(s.best).toBe(true);
 expect(restoreAdventure("restaurant",JSON.stringify(s))).toEqual(s);
 expect(newAdventure("restaurant",s.best).best).toBe(true);
 expect(validOrder(["pizza","schnitzel"])).toBe(false);
 expect(validOrder(["pizza","pizza"])).toBe(false);
});
test("station has exactly one suitable ticket; wrong departures and answers cannot advance",()=>{
 expect(["ice1","re2","ic3","ice4"].filter(validTrain)).toEqual(["ic3"]);
 let s=answerAdventure("station",newAdventure("station"),1);
 for(const id of ["ice1","re2","ice4"]){s=selectAdventure("station",s,id);expect(confirmAdventure("station",s)).toBe(s);}
 s=selectAdventure("station",s,"ic3");s=confirmAdventure("station",s);
 expect(s.stage).toBe("ticket");expect(answerAdventure("station",s,2)).toBe(s);
 s=answerAdventure("station",s,0);
 expect(dialogueFor("station",s).line).toContain("Gleis 3");
 expect(answerAdventure("station",s,1)).toBe(s);
 s=answerAdventure("station",s,2);expect(s.stage).toBe("done");
 expect(restoreAdventure("station",JSON.stringify(s))).toEqual(s);
});
test("passport derives six non-stacking rewards from validated best completion states",()=>{
 expect(passportStamps(2,true,false,false).filter(s=>s.done)).toHaveLength(3);
 expect(passportStamps(3,true,true,true).filter(s=>s.done)).toHaveLength(6);
 expect(restoreAdventure("station",'{"stage":"done","selection":"ice1","best":true}')).toEqual(newAdventure("station"));
 expect(restoreAdventure("restaurant",'{"stage":"done","selection":["pizza","pizza"],"best":true}')).toEqual(newAdventure("restaurant"));
 expect(restoreAdventure("station","invalid")).toEqual(newAdventure("station"));
});
