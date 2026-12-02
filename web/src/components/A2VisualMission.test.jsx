import React from "react";
import {render,screen,fireEvent} from "@testing-library/react";
import A2VisualMission from "./A2VisualMission";
import {A2_VISUAL} from "../data/a2VisualMissions";
import {getChapterCards} from "./CampusGamesPage";
import {readGameStars} from "../data/gameRewards";
beforeEach(()=>localStorage.clear());
test("backpack mission requires the right product and saves completion",()=>{
 render(<A2VisualMission id="A2:3" storageKey="one"/>);
 const click=name=>fireEvent.click(screen.getByRole("button",{name}));
 click(/Rucksack B/);expect(screen.getByRole("status")).toHaveTextContent("Noch nicht ganz");
 click(/Rucksack C/);expect(screen.getByRole("status")).toHaveTextContent("günstiger");
 click("Weiter");click(/Rucksack A/);click("Mission beenden");
 expect(screen.getByText("Mission geschafft!")).toBeVisible();
 expect(readGameStars("one","A2:3")).toBe(2);
 expect(readGameStars("two","A2:3")).toBe(0);
 click("Erneut spielen");expect(screen.getByText(/mindestens 20 Liter/)).toBeVisible();
});
test("all seven authored missions are mapped and quick practice remains separate",()=>{
 const cards=getChapterCards("A2");
 for(const [id,mission] of Object.entries(A2_VISUAL)){
  expect(cards.find(c=>c.id===id)).toEqual(expect.objectContaining({practice:false,title:mission.title}));
  for(const round of mission.rounds)expect(round[1][round[2]]).toBeDefined();
 }
 expect(cards.find(c=>c.id==="A2:19").practice).toBe(true);
});
