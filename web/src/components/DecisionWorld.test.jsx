import React from "react";
import {render,screen,fireEvent} from "@testing-library/react";
import DecisionWorld,{getDecisionWorld,decisionTotals} from "./DecisionWorld";
import {getTopicGame} from "../data/topicGames";
import {readGameStars} from "../data/gameRewards";
beforeEach(()=>localStorage.clear());
test("decision worlds map to existing curriculum days",()=>{
 for(const id of ["B1:4","B1:27","B2:4","B2:10","C1:3","C1:17"]){
  const [level,day]=id.split(":");expect(getTopicGame(level,day)).toBeTruthy();expect(getDecisionWorld(id).rounds).toHaveLength(3);
 }
 expect(getDecisionWorld("A2:1")).toBeNull();
});
test("housing choices produce consequences and participation reward without grading opinions",()=>{
 const world=getDecisionWorld("B1:4");
 expect(decisionTotals([world.rounds[0].choices[1]],3)).toEqual([3,1,3]);
 render(<DecisionWorld id="B1:4" storageKey="one"/>);
 const click=name=>fireEvent.click(screen.getByRole("button",{name}));
 click(/Wohnung B:/);expect(screen.getByRole("status")).toHaveTextContent("690 €");
 click("Weiter");click(/ruhigen Arbeitsplatz/);click("Weiter");click(/Vertrag und die Nebenkosten/);click("Bilanz ansehen");
 expect(screen.getByText("Deine Bilanz")).toBeVisible();expect(readGameStars("one","B1:4")).toBe(1);expect(readGameStars("two","B1:4")).toBe(0);
 click("Erneut spielen");expect(screen.getByText("Besichtigung")).toBeVisible();expect(readGameStars("one","B1:4")).toBe(1);
});
