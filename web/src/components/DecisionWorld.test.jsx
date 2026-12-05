import React from "react";
import {render,screen,fireEvent,within} from "@testing-library/react";
import DecisionWorld,{getDecisionWorld,decisionTotals} from "./DecisionWorld";
import {getTopicGame} from "../data/topicGames";
import {getChapterCards} from "./CampusGamesPage";
import {readGameStars} from "../data/gameRewards";
beforeEach(()=>localStorage.clear());
test("decision worlds map to existing curriculum days",()=>{
 for(const id of ["B1:1","B1:2","B1:3","B1:4","B1:5","B1:6","B1:7","B1:27","B2:4","B2:10","C1:3","C1:17"]){
  const [level,day]=id.split(":");expect(getTopicGame(level,day)).toBeTruthy();expect(getDecisionWorld(id).rounds).toHaveLength(3);
 }
 expect(getDecisionWorld("A2:1")).toBeNull();
});
test("housing choices produce consequences and participation reward without grading opinions",()=>{
 const world=getDecisionWorld("B1:4");
 expect(decisionTotals([world.rounds[0].choices[1]],3)).toEqual([3,1,3]);
 render(<DecisionWorld id="B1:4" storageKey="one"/>);
 const click=name=>fireEvent.click(screen.getByRole("button",{name}));
 click(/Wohnung B:/);expect(screen.getByRole("status", {name:"Folge deiner Entscheidung"})).toHaveTextContent("690 €");
 click("Weiter");click(/ruhigen Arbeitsplatz/);click("Weiter");click(/Vertrag und die Nebenkosten/);click("Bilanz ansehen");
 expect(screen.getByRole("heading",{name:"Deine Bilanz"})).toBeVisible();expect(readGameStars("one","B1:4")).toBe(1);expect(readGameStars("two","B1:4")).toBe(0);
 click("Erneut spielen");expect(screen.getByRole("heading",{name:"Besichtigung"})).toBeVisible();expect(readGameStars("one","B1:4")).toBe(1);
});

test("first seven B1 chapters are interactive, with valid consequence dimensions",()=>{
 const cards=getChapterCards("B1").filter(c=>c.day>=1&&c.day<=7);
 expect(cards.map(c=>c.day)).toEqual([1,2,3,4,5,6,7]);
 for(const c of cards){const w=getDecisionWorld(c.id);expect(c.practice).toBe(false);expect(c.title).toBe(w.title);for(const r of w.rounds){expect(r.choices).toHaveLength(3);for(const choice of r.choices)expect(choice[1]).toHaveLength(w.labels.length);}}
});
test("dream planning records choices and gives a participation reward",()=>{
 render(<DecisionWorld id="B1:1" storageKey="one"/>);
 const click=name=>fireEvent.click(screen.getByRole("button",{name}));
 click(/zwei Wochen eine Stadt besuchen/);expect(screen.getByRole("status", {name:"Folge deiner Entscheidung"})).toHaveTextContent("Ersparnisse");click("Weiter");
 expect(screen.getByText("Bisherige Entscheidungen")).not.toBeVisible();
 fireEvent.click(screen.getByText("Materialien und freiwillige Vertiefung"));
 expect(screen.getByText("Bisherige Entscheidungen")).toBeVisible();click(/Teilzeit arbeiten/);click("Weiter");click(/Abreise verschieben/);click("Bilanz ansehen");
 expect(screen.getByRole("heading",{name:"Deine Bilanz"})).toBeVisible();fireEvent.click(screen.getByText("Entscheidungen und Auswertung"));expect(screen.getByText(/Wenn ich die Möglichkeit hätte/)).toBeVisible();expect(readGameStars("one","B1:1")).toBe(1);expect(readGameStars("two","B1:1")).toBe(0);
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
 expect(screen.getByRole("heading",{name:"Deine Bilanz"})).toBeVisible();fireEvent.click(screen.getByText("Entscheidungen und Auswertung"));expect(screen.getByText(/Eine meiner Stärken ist/)).toBeVisible();expect(readGameStars("one","B1:19")).toBe(1);expect(readGameStars("two","B1:19")).toBe(0);
});

test("all 27 regular B1 days are interactive and speaking mock remains excluded",()=>{
 const cards=getChapterCards("B1");expect(cards.map(c=>c.day)).toEqual(Array.from({length:28},(_,i)=>i+1).filter(d=>d!==23));
 expect(cards.every(c=>!c.practice)).toBe(true);for(const c of cards){const world=getDecisionWorld(c.id);expect(world).toBeTruthy();expect(world.rounds).toHaveLength(3);for(const round of world.rounds){for(const choice of round.choices)expect(choice[1]).toHaveLength(world.labels.length);}}
 expect(getDecisionWorld("B1:23")).toBeNull();expect(getDecisionWorld("B1:27").title).toBe("Scham am Fluss");
});
test("travel disruption choices can be revised and earn a local completion reward",()=>{
 render(<DecisionWorld id="B1:26" storageKey="one"/>);const click=name=>fireEvent.click(screen.getByRole("button",{name}));
 click(/Bus um 14:20/);expect(screen.getByRole("status", {name:"Folge deiner Entscheidung"})).toHaveTextContent("später");click("Andere Entscheidung ausprobieren");click(/Direktzug um 14:30/);click("Weiter");click(/Gilt meine bisherige Fahrkarte/);click("Weiter");click(/voraussichtliche Ankunft/);click("Bilanz ansehen");expect(screen.getByRole("heading",{name:"Deine Bilanz"})).toBeVisible();expect(readGameStars("one","B1:26")).toBe(1);expect(readGameStars("two","B1:26")).toBe(0);
});

test("C1 first seven games contain fictional evidence dossiers and three rounds",()=>{
 for(let d=1;d<=7;d++){const w=getDecisionWorld("C1:"+d);expect(w.evidence.length).toBeGreaterThanOrEqual(2);expect(w.rounds).toHaveLength(3);for(const r of w.rounds){expect(r.choices).toHaveLength(3);for(const c of r.choices)expect(c[1]).toHaveLength(w.labels.length);}}
});
test("C1 media dossier separates claim from evidence",()=>{
  const world = getDecisionWorld("C1:3");
 render(<DecisionWorld id="C1:3" storageKey="one"/>);
 expect(screen.getByText(/Prüfe die Belege/)).toBeVisible();
 const dossier = screen.getByText("Belegakte · fiktive Informationen");
 expect(dossier.closest("details")).not.toHaveAttribute("open");
 fireEvent.click(dossier);
 expect(within(screen.getByRole("region", { name: "Quellenanalyse" })).getByText(/Keine Vergleichsgruppe; alternative Erklärungen/)).toBeVisible();
 const choose = round => fireEvent.click(screen.getByRole("button", { name: world.rounds[round].choices[0][0] }));
 choose(0);
 expect(screen.getByRole("status", { name: "Folge deiner Entscheidung" })).toHaveFocus();
 fireEvent.click(screen.getByRole("button", { name: "Andere Entscheidung ausprobieren" }));
 expect(screen.getByRole("button", { name: world.rounds[0].choices[0][0] })).toBeEnabled();
 for (const round of [0, 1, 2]) {
   choose(round);
   fireEvent.click(screen.getByRole("button", { name: round === 2 ? "Bilanz ansehen" : "Weiter" }));
 }
 expect(screen.getByRole("heading", { name: "Deine Bilanz" })).toHaveFocus();
 expect(within(screen.getByRole("heading", { name: "Deine Bilanz" }).parentElement).getByRole("status")).toHaveTextContent("Mission abgeschlossen");
 const recap = screen.getByText("Entscheidungen und Auswertung");
 expect(recap.closest("details")).not.toHaveAttribute("open");
 expect(readGameStars("one", "C1:3")).toBe(1);
 fireEvent.click(screen.getByRole("button", { name: "Erneut spielen" }));
 expect(screen.getByText("C1 · Runde 1 von 3")).toBeVisible();
});

test("C1 days 8–14 contain evidence dossiers and three decision rounds",()=>{
 for(let d=8;d<=14;d++){const w=getDecisionWorld("C1:"+d);expect(w.evidence.length).toBeGreaterThanOrEqual(2);expect(w.rounds).toHaveLength(3);for(const r of w.rounds){expect(r.choices).toHaveLength(3);for(const c of r.choices)expect(c[1]).toHaveLength(w.labels.length);}}
});
test("advertising evidence distinguishes clicks from purchasing outcomes",()=>{
 render(<DecisionWorld id="C1:9" storageKey="one"/>);fireEvent.click(screen.getByText("Belegakte · fiktive Informationen"));expect(within(screen.getByRole("region",{name:"Quellenanalyse"})).getByText(/Kaufabschlüsse und Zufriedenheit wurden nicht erhoben/)).toBeVisible();fireEvent.click(screen.getByRole("button",{name:/B weist eine höhere Klickrate/}));expect(screen.getByRole("status", {name:"Folge deiner Entscheidung"})).toHaveTextContent("10 Prozent gegenüber 6 Prozent");fireEvent.click(screen.getByRole("button",{name:"Andere Entscheidung ausprobieren"}));expect(screen.getByRole("button",{name:/B weist eine höhere Klickrate/})).toBeEnabled();
});

test("C1 days 1–21 retain all evidence dossiers and three rounds",()=>{
 for(let d=1;d<=21;d++){const w=getDecisionWorld("C1:"+d);expect(w.evidence.length).toBeGreaterThanOrEqual(2);expect(w.rounds).toHaveLength(3);for(const r of w.rounds){expect(r.choices).toHaveLength(3);for(const c of r.choices)expect(c[1]).toHaveLength(w.labels.length);}}
 expect(getDecisionWorld("C1:17").title).toBe("Scham am Fluss");
 expect(getDecisionWorld("B1:27").title).toBe("Scham am Fluss");
});
test("C1 lifelong learning game distinguishes completion rate from causes",()=>{
 render(<DecisionWorld id="C1:15" storageKey="one"/>);fireEvent.click(screen.getByText("Belegakte · fiktive Informationen"));expect(within(screen.getByRole("region",{name:"Quellenanalyse"})).getByText(/40 Personen meldeten sich/)).toBeVisible();fireEvent.click(screen.getByRole("button",{name:/Die Abschlussquote beträgt 60 Prozent/}));expect(screen.getByRole("status", {name:"Folge deiner Entscheidung"})).toHaveTextContent("Ursachenbehauptung");fireEvent.click(screen.getByRole("button",{name:"Andere Entscheidung ausprobieren"}));expect(screen.getByRole("button",{name:/Die Abschlussquote beträgt 60 Prozent/})).toBeEnabled();
});

 test("B1 story commits only confirmed choices and clears on replay",()=>{
 const {container}=render(<DecisionWorld id="B1:10" storageKey="one"/>);
 const click=name=>fireEvent.click(screen.getByRole("button",{name}));
 const count=()=>container.querySelectorAll('.b1-story [data-state="confirmed"]').length;
 click(/Chats stumm/);expect(count()).toBe(0);expect(screen.getByLabelText("Auswirkungen dieser Wahl")).toBeInTheDocument();
 click("Andere Entscheidung ausprobieren");expect(count()).toBe(0);expect(screen.queryByLabelText("Auswirkungen dieser Wahl")).not.toBeInTheDocument();
 click(/vertrauten Person/);click("Weiter");expect(count()).toBe(1);
 });
