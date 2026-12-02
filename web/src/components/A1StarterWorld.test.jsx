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
 expect(Object.keys(A1_STARTER)).toHaveLength(4);
 for(const id of ["A1-2","A1-2.3","A1-3"])expect(A1_STARTER[id]).toBeUndefined();
});
