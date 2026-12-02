import React from "react";
import {render,screen,fireEvent} from "@testing-library/react";
import WorldMission,{readWorldBest} from "./WorldMission";
beforeEach(()=>localStorage.clear());
test("bank mission calculates fictional balances and stores completion only for the active account",()=>{
 render(<WorldMission id="A2:18" storageKey="one"/>);
 const click=name=>fireEvent.click(screen.getByRole("button",{name}));
 click("Ausweis");click("Weiter");click("100 Euro");click("Weiter");click("70 Euro");click("Weiter");
 expect(screen.getByText("Mission geschafft!")).toBeVisible();
 expect(readWorldBest("one","A2:18")).toBe(true);
 expect(readWorldBest("two","A2:18")).toBe(false);
 click("Erneut spielen");expect(readWorldBest("one","A2:18")).toBe(true);
});
test("pharmacy mission directs learners to professional advice",()=>{
 render(<WorldMission id="A2:17" storageKey="one"/>);
 fireEvent.click(screen.getByRole("button",{name:"Beratungstheke"}));
 expect(screen.getByRole("status")).toHaveTextContent("Beschwerden sprechen");
});
