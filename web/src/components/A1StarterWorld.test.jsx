import React from "react";
import {render,screen,fireEvent,within} from "@testing-library/react";
import A1StarterWorld from "./A1StarterWorld";
import {A1_STARTER} from "../data/a1StarterWorlds";
import {getChapterCards} from "./CampusGamesPage";
import {readGameStars} from "../data/gameRewards";
beforeEach(()=>localStorage.clear());
test("greeting scene changes dialogue and saves account-local best stars",()=>{
 render(<A1StarterWorld id="A1-0.1" storageKey="one"/>);
 const click=name=>fireEvent.click(screen.getByRole("button",{name}));
 click("Gute Nacht!");expect(screen.getByRole("status")).toHaveTextContent("Try again");
 click("Guten Morgen!");expect(screen.getByRole("status")).toHaveTextContent("Wie geht es dir?");
 click("Next round");click("Mir geht es gut, danke.");click("Next round");
 expect(screen.getByRole("img",{name:/19:00/})).toBeVisible();
 click("Guten Abend!");click("Finish mission");
 expect(readGameStars("one","A1-0.1")).toBe(2);expect(readGameStars("two","A1-0.1")).toBe(0);
 click("Play again");expect(screen.getByRole("img",{name:/08:00/})).toBeVisible();
});
test("letter tray supports repeated letters and undo",()=>{
 render(<A1StarterWorld id="A1-0.2_1.1" storageKey="one"/>);
 const letters=screen.getAllByRole("button",{name:"A"});
 fireEvent.click(letters[0]);fireEvent.click(screen.getByRole("button",{name:"Remove A"}));
 fireEvent.click(letters[0]);fireEvent.click(screen.getByRole("button",{name:"M"}));fireEvent.click(letters[1]);fireEvent.click(screen.getByRole("button",{name:"Check"}));
 expect(screen.getByRole("status")).toHaveTextContent("Hallo, Ama!");
});
test("all seven canonical days have interactive entries without replacing legacy engines",()=>{
 const cards=getChapterCards("A1").filter(c=>c.day<=7);
 expect(cards.map(c=>c.day)).toEqual([1,2,3,4,5,6,7]);
 expect(cards.every(c=>!c.practice)).toBe(true);
 expect(Object.keys(A1_STARTER)).toHaveLength(12);
 for(const id of ["A1-2","A1-2.3","A1-3"])expect(A1_STARTER[id]).toBeUndefined();
});

test("clock hands respond to hour and quarter-hour controls",()=>{
 render(<A1StarterWorld id="A1-7" storageKey="one"/>);
 const click=name=>fireEvent.click(screen.getByRole("button",{name}));
 click("Check clock");expect(screen.getByText(/Try again/, {selector:"p[role=status]"})).toBeVisible();
 for(let i=0;i<3;i++)click("Next hour");
 expect(screen.getByRole("img",{name:"Clock showing 3:00"})).toBeVisible();
 click("Check clock");expect(screen.getByText("Richtig! Es ist drei Uhr.", {selector:"p[role=status]"})).toBeVisible();
 click("Next round");for(let i=0;i<3;i++)click("Next hour");click("Next quarter hour");click("Next quarter hour");
 expect(screen.getByRole("img",{name:"Clock showing 3:30"})).toBeVisible();click("Check clock");expect(screen.getByText("Richtig! Es ist halb vier.", {selector:"p[role=status]"})).toBeVisible();
});
test("days 8 through 14 are interactive and existing special engines are unchanged",()=>{
 const cards=getChapterCards("A1").filter(c=>c.day>=8&&c.day<=14);
 expect(cards.map(c=>c.day)).toEqual([8,9,10,11,12,13,14]);expect(cards.every(c=>!c.practice)).toBe(true);
 for(const id of ["A1-5","A1-6","A1-8"])expect(A1_STARTER[id]).toBeUndefined();
});

test("all 22 teaching days have interactive activities and day 16 retains both chapters",()=>{
 const cards=getChapterCards("A1");expect([...new Set(cards.map(c=>c.day))]).toEqual(Array.from({length:22},(_,i)=>i+1));expect(cards.every(c=>!c.practice)).toBe(true);expect(cards.filter(c=>c.day===16)).toHaveLength(2);
});
test("weather mission gives contextual feedback and saves completion",()=>{
 render(<A1StarterWorld id="A1-13" storageKey="one"/>);const click=name=>fireEvent.click(screen.getByRole("button",{name}));click("Sonne");expect(screen.getByRole("status")).toHaveTextContent("Try again");click("Regen");click("Next round");click("Regenschirm");click("Next round");click("Schnee");click("Finish mission");expect(readGameStars("one","A1-13")).toBe(2);
});
