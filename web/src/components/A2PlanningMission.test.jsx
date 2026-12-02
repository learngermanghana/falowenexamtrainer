import React from "react";
import {render,screen,fireEvent,within} from "@testing-library/react";
import A2PlanningMission,{canAdd} from "./A2PlanningMission";
import {A2_PLANNING} from "../data/a2PlanningMissions";
import {getChapterCards} from "./CampusGamesPage";
import {readGameStars} from "../data/gameRewards";
beforeEach(()=>localStorage.clear());
test("hotel plan validates budget and supports undo without double counting",()=>{
 render(<A2PlanningMission id="A2:9" storageKey="one"/>);
 const click=name=>fireEvent.click(screen.getByRole("button",{name}));
 click(/Komfortzimmer/);click("Zum Plan hinzufügen");
 expect(screen.getByRole("status")).toHaveTextContent("zu teuer");
 click(/Einzelzimmer/);click("Zum Plan hinzufügen");
 expect(screen.getByText("40 €",{exact:true})).toBeVisible();
 click("Letzten Schritt ändern");
 expect(screen.getByText("170 €",{exact:true})).toBeVisible();
 click(/Einzelzimmer/);click("Zum Plan hinzufügen");
 click(/^Frühstück 12/);click("Zum Plan hinzufügen");
 expect(screen.getByText("16 €",{exact:true})).toBeVisible();
 click(/Späte Anreise anmelden/);click("Plan abschließen");
 expect(screen.getByText("Mission geschafft!")).toBeVisible();
 expect(readGameStars("one","A2:9")).toBe(2);
 expect(readGameStars("two","A2:9")).toBe(0);
});
test("all six planning missions map to existing chapter cards with at least one feasible path",()=>{
 const cards=getChapterCards("A2");
 for(const [id,m] of Object.entries(A2_PLANNING)){
  expect(cards.find(c=>c.id===id)).toEqual(expect.objectContaining({practice:false,title:m.title}));
  let money=m.budget??null,time=m.minutes??null;
  for(const step of m.steps){
   const choice=step.items.find(i=>canAdd(step,i,money,time));
   expect(choice).toBeDefined();
   if(money!==null)money-=choice[3];
   if(time!==null)time-=choice[4];
  }
 }
 expect(A2_PLANNING["A2:11"]).toBeUndefined();
 expect(A2_PLANNING["A2:13"]).toBeUndefined();
});
