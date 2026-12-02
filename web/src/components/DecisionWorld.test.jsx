import React from "react";
import {render,screen,fireEvent} from "@testing-library/react";
import DecisionWorld,{getDecisionWorld,decisionTotals} from "./DecisionWorld";
import {getTopicGame} from "../data/topicGames";
import {getChapterCards} from "./CampusGamesPage";
import {readGameStars} from "../data/gameRewards";
beforeEach(()=>localStorage.clear());
test("decision worlds map to existing curriculum days",()=>{
 for(const id of ["B1:1","B1:2","B1:3","B1:4","B1:5","B1:6","B1:7","B1:27","B2:1","B2:3","B2:5","B2:6","B2:18","C1:3","C1:17"]){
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

test("first seven B1 chapters are interactive, with valid consequence dimensions",()=>{
 const cards=getChapterCards("B1").filter(c=>c.day>=1&&c.day<=7);
 expect(cards.map(c=>c.day)).toEqual([1,2,3,4,5,6,7]);
 for(const c of cards){const w=getDecisionWorld(c.id);expect(c.practice).toBe(false);expect(c.title).toBe(w.title);for(const r of w.rounds){expect(r.choices).toHaveLength(3);for(const choice of r.choices)expect(choice[1]).toHaveLength(w.labels.length);}}
});
test("dream planning records choices and gives a participation reward",()=>{
 render(<DecisionWorld id="B1:1" storageKey="one"/>);
 const click=name=>fireEvent.click(screen.getByRole("button",{name}));
 click(/zwei Wochen eine Stadt besuchen/);expect(screen.getByRole("status")).toHaveTextContent("Ersparnisse");click("Weiter");
 expect(screen.getByText("Bisherige Entscheidungen")).toBeVisible();click(/Teilzeit arbeiten/);click("Weiter");click(/Abreise verschieben/);click("Bilanz ansehen");
 expect(screen.getByText("Deine Bilanz")).toBeVisible();expect(screen.getByText(/Wenn ich die Möglichkeit hätte/)).toBeVisible();expect(readGameStars("one","B1:1")).toBe(1);expect(readGameStars("two","B1:1")).toBe(0);
});

test("B1 days 8–14 map to interactive worlds with three rounds",()=>{
 const cards=getChapterCards("B1").filter(c=>c.day>=8&&c.day<=14);
 expect(cards.map(c=>c.day)).toEqual([8,9,10,11,12,13,14]);
 for(const c of cards){expect(c.practice).toBe(false);const w=getDecisionWorld(c.id);expect(w.rounds).toHaveLength(3);for(const r of w.rounds){expect(r.choices).toHaveLength(3);for(const choice of r.choices)expect(choice[1]).toHaveLength(w.labels.length);}}
});
test("a tentative choice can be reconsidered without double counting",()=>{
 render(<DecisionWorld id="B1:10" storageKey="one"/>);
 const click=name=>fireEvent.click(screen.getByRole("button",{name}));
 click(/Chats stumm/);expect(screen.getByRole("meter",{name:"Ruhe"})).toHaveAttribute("value","3");
 click("Andere Entscheidung ausprobieren");expect(screen.getByRole("meter",{name:"Ruhe"})).toHaveAttribute("value","0");
 click(/vertrauten Person/);expect(screen.getByRole("meter",{name:"Ruhe"})).toHaveAttribute("value","2");click("Weiter");expect(screen.getByRole("meter",{name:"Ruhe"})).toHaveAttribute("value","2");
 expect(readGameStars("one","B1:10")).toBe(0);
});

test("B1 days 15–22 map to eight interactive decision worlds",()=>{
 const cards=getChapterCards("B1").filter(c=>c.day>=15&&c.day<=22);
 expect(cards.map(c=>c.day)).toEqual([15,16,17,18,19,20,21,22]);
 for(const c of cards){expect(c.practice).toBe(false);const w=getDecisionWorld(c.id);expect(w.rounds).toHaveLength(3);for(const r of w.rounds){expect(r.choices).toHaveLength(3);for(const choice of r.choices)expect(choice[1]).toHaveLength(w.labels.length);}}
});
test("interview decisions preserve history and earn participation only at completion",()=>{
 render(<DecisionWorld id="B1:19" storageKey="one"/>);const click=name=>fireEvent.click(screen.getByRole("button",{name}));
 click(/Termine organisiert/);click("Weiter");expect(readGameStars("one","B1:19")).toBe(0);
 click(/Fehler und wie/);click("Weiter");click(/Einarbeitung/);click("Bilanz ansehen");
 expect(screen.getByText("Deine Bilanz")).toBeVisible();expect(screen.getByText(/Eine meiner Stärken ist/)).toBeVisible();expect(readGameStars("one","B1:19")).toBe(1);expect(readGameStars("two","B1:19")).toBe(0);
});

test("all 27 regular B1 days are interactive and speaking mock remains excluded",()=>{
 const cards=getChapterCards("B1");expect(cards.map(c=>c.day)).toEqual(Array.from({length:28},(_,i)=>i+1).filter(d=>d!==23));
 expect(cards.every(c=>!c.practice)).toBe(true);for(const c of cards){const world=getDecisionWorld(c.id);expect(world).toBeTruthy();expect(world.rounds).toHaveLength(3);for(const round of world.rounds){for(const choice of round.choices)expect(choice[1]).toHaveLength(world.labels.length);}}
 expect(getDecisionWorld("B1:23")).toBeNull();expect(getDecisionWorld("B1:27").title).toBe("Scham am Fluss");
});
test("travel disruption choices can be revised and earn a local completion reward",()=>{
 render(<DecisionWorld id="B1:26" storageKey="one"/>);const click=name=>fireEvent.click(screen.getByRole("button",{name}));
 click(/Bus um 14:20/);expect(screen.getByRole("status")).toHaveTextContent("später");click("Andere Entscheidung ausprobieren");click(/Direktzug um 14:30/);click("Weiter");click(/Gilt meine bisherige Fahrkarte/);click("Weiter");click(/voraussichtliche Ankunft/);click("Bilanz ansehen");expect(screen.getByText("Deine Bilanz")).toBeVisible();expect(readGameStars("one","B1:26")).toBe(1);expect(readGameStars("two","B1:26")).toBe(0);
});

test("B2 library uses exactly 20 core chapters with immutable source days",()=>{
 const cards=getChapterCards("B2");
 expect(cards.map(c=>c.day)).toEqual([1,3,5,6,8,11,12,13,15,16,17,18,19,20,22,23,24,25,26,27]);
 expect(cards.map(c=>c.chapter)).toEqual(Array.from({length:20},(_,i)=>i+1));
 expect(cards.slice(0,4).every(c=>!c.practice)).toBe(true);
 expect(cards[0].topic).toBe("Müllvermeidung und Recycling");
 expect(cards[1].title).toBe("Lebensmittelrettung");
 expect(getDecisionWorld("B2:18").title).toBe("Karriere-Verhandlung");
});

test("B2 core chapters 5–10 use canonical source identities and three rounds",()=>{
 const cards=getChapterCards("B2").slice(4,10);expect(cards.map(c=>c.day)).toEqual([8,11,12,13,15,16]);expect(cards.every(c=>!c.practice)).toBe(true);
 for(const c of cards){const w=getDecisionWorld(c.id);expect(w.rounds).toHaveLength(3);for(const round of w.rounds){expect(round.choices).toHaveLength(3);for(const choice of round.choices)expect(choice[1]).toHaveLength(w.labels.length);}}
});
test("B2 evidence mission earns only a local participation star",()=>{
 render(<DecisionWorld id="B2:13" storageKey="one"/>);const click=name=>fireEvent.click(screen.getByRole("button",{name}));
 click(/Stichprobe, Auswahlverfahren/);click("Weiter");click(/App-Nutzung steht/);click("Weiter");expect(readGameStars("one","B2:13")).toBe(0);click(/kontrollierte Untersuchung/);click("Bilanz ansehen");expect(screen.getByText("Deine Bilanz")).toBeVisible();expect(readGameStars("one","B2:13")).toBe(1);expect(readGameStars("two","B2:13")).toBe(0);
});

test("B2 core chapters 11–15 use the existing source days and three decision rounds",()=>{
 const cards=getChapterCards("B2").slice(10,15);expect(cards.map(c=>c.day)).toEqual([17,18,19,20,22]);expect(cards.every(c=>!c.practice)).toBe(true);
 for(const c of cards){const w=getDecisionWorld(c.id);expect(w.rounds).toHaveLength(3);for(const round of w.rounds){expect(round.choices).toHaveLength(3);for(const choice of round.choices)expect(choice[1]).toHaveLength(w.labels.length);}}
 expect(getDecisionWorld("B2:18").reflection).toContain("Gegenangebot");
});
test("automation mission supports reconsideration and awards participation only after completion",()=>{
 render(<DecisionWorld id="B2:22" storageKey="one"/>);const click=name=>fireEvent.click(screen.getByRole("button",{name}));
 click(/Pilotprojekt mit menschlicher Prüfung/);click("Andere Entscheidung ausprobieren");click(/stufenweiser Einsatz/);click("Weiter");click(/stoppen den betroffenen Ablauf/);click("Weiter");expect(readGameStars("one","B2:22")).toBe(0);click(/Befristete Einführung/);click("Bilanz ansehen");expect(screen.getByText("Deine Bilanz")).toBeVisible();expect(readGameStars("one","B2:22")).toBe(1);expect(readGameStars("two","B2:22")).toBe(0);
});

test("all 20 B2 core chapters are interactive with three rounds",()=>{
 const cards=getChapterCards("B2");expect(cards.map(c=>c.chapter)).toEqual(Array.from({length:20},(_,i)=>i+1));expect(cards.every(c=>!c.practice)).toBe(true);
 expect(cards.slice(15).map(c=>c.day)).toEqual([23,24,25,26,27]);
 for(const c of cards){const w=getDecisionWorld(c.id);expect(w.rounds).toHaveLength(3);for(const round of w.rounds){expect(round.choices).toHaveLength(3);for(const choice of round.choices)expect(choice[1]).toHaveLength(w.labels.length);}}
});
test("tourism mission supports reconsideration and rewards completion locally",()=>{
 render(<DecisionWorld id="B2:25" storageKey="one"/>);const click=name=>fireEvent.click(screen.getByRole("button",{name}));
 click(/verteilen Veranstaltungen/);click("Andere Entscheidung ausprobieren");click(/öffentlichen Verkehr/);click("Weiter");click(/zeitlich begrenzte Maßnahmen/);click("Weiter");expect(readGameStars("one","B2:25")).toBe(0);click(/Besucherzahlen, lokale Belastungen/);click("Bilanz ansehen");expect(screen.getByText("Deine Bilanz")).toBeVisible();expect(readGameStars("one","B2:25")).toBe(1);expect(readGameStars("two","B2:25")).toBe(0);
});
