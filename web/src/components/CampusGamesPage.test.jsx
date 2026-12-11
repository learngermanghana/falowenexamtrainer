import React from "react";
import {render,screen,fireEvent,within} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import CampusGamesPage,{getChapterCards} from "./CampusGamesPage";
import {LessonGamePanel} from "./LessonActivityNavigation";
import {nextCurriculumGame} from "../data/curriculumGameCards";
import {ReadingStudentContext} from "../services/savedReadingPhrases";
import {useAuth} from "../context/AuthContext";
jest.mock("../context/AuthContext",()=>({useAuth:jest.fn()}));
beforeEach(()=>{localStorage.clear();useAuth.mockReturnValue({user:{uid:"one"},studentProfile:{level:"A2"}});});
const mount=(url="/campus/games")=>render(<MemoryRouter initialEntries={[url]}><CampusGamesPage/></MemoryRouter>);
const click=name=>fireEvent.click(screen.getByRole("button",{name}));
async function enterStory(answer, hasCharacterPicker = false) {
 fireEvent.click(await screen.findByRole("button",{name:"Abenteuer starten"}));
 const decision=await screen.findByRole("region",{name:"Story decision"});
 fireEvent.click(within(decision).getByRole("button",{name:answer}));
 fireEvent.click(within(decision).getByRole("button",{name:"Weiter zur Mission"}));
 if(hasCharacterPicker) fireEvent.click(await screen.findByRole("button",{name:"Abenteuer starten"}));
}
test("defaults to enrolled level, shows chapter days and no standalone city modes",async()=>{
 mount();expect(screen.getByRole("button",{name:"A2"})).toHaveAttribute("aria-pressed","true");
 expect(screen.getByText("A2 · Day 13")).toBeVisible();expect(screen.getByText("Chapter 5.13")).toBeVisible();
 expect(screen.queryByText(/Missionspass|Falowen City/)).not.toBeInTheDocument();
 fireEvent.change(screen.getByLabelText("Lesson day"),{target:{value:"13"}});
 expect(screen.getAllByRole("article")).toHaveLength(1);click("Play Job Challenge");
 expect(await screen.findByRole("heading",{name:"Job Challenge"})).toBeVisible();
 const help = screen.getByText("How to play · English").closest("details");
 expect(help).not.toHaveAttribute("open");
 fireEvent.click(within(help).getByText("How to play · English"));
 expect(help).toHaveAttribute("open");
 expect(within(help).getByText(/choose the document or response/)).toBeVisible();
 click(/All chapter games/);click("A1");
 expect(getChapterCards("A1").filter(c=>c.day===16)).toHaveLength(2);
});
test("directions map is attached to A1-11 and preserves account-scoped movement",async()=>{
 const url="/campus/games?chapter=A1-11";const view=mount(url);await enterStory("← links", true);
 for(let i=0;i<3;i++)click("Links");for(let i=0;i<2;i++)click("Oben");
 click("Ich hätte gern ein Brot.");click("Next question");
 click("Kann ich mit Karte bezahlen?");click("Next mission");
 expect(screen.getByRole("heading",{name:"Gehe sechs Felder nach rechts zum Bahnhof."})).toBeVisible();
 view.unmount();const resumed=mount(url);await enterStory("← links", true);
 expect(screen.getByRole("heading",{name:"Gehe sechs Felder nach rechts zum Bahnhof."})).toBeVisible();
 useAuth.mockReturnValue({user:{uid:"two"},studentProfile:{level:"A1"}});
 resumed.rerender(<MemoryRouter initialEntries={[url]}><CampusGamesPage/></MemoryRouter>);await enterStory("← links", true);
 expect(screen.getByRole("heading",{name:"Gehe drei Felder nach links und zwei Felder nach oben."})).toBeVisible();
});
test("job mission changes the dialogue after each relevant document and is identical in the workbook",async()=>{
 const backToStudy = jest.fn();
 render(<MemoryRouter><ReadingStudentContext.Provider value="one"><LessonGamePanel level="A2" day={13} onBackToStudy={backToStudy}/></ReadingStudentContext.Provider></MemoryRouter>);
 expect(screen.getByRole("heading",{name:"Job Challenge"})).toBeVisible();
 click(/Kinokarte/);expect(screen.getByRole("status")).toHaveTextContent("Dokument mit Ihrer Ausbildung");
 click(/Lebenslauf/);click("Weiter zum Gespräch");
 expect(screen.getByText(/Warum arbeiten Sie gut im Team/)).toBeVisible();
 click(/Teamprojekt/);click("Weiter zum Gespräch");click(/Deutschkurs/);click("Weiter zum Gespräch");
 click(/Ich arbeite gern mit Kunden/);click("Weiter zum Gespräch");
 click(/Ja, am Samstag habe ich Zeit/);click("Weiter zum Gespräch");
 click(/Wie sieht ein typischer Arbeitstag/);click("Ergebnis ansehen");
 expect(screen.getByRole("status")).toHaveTextContent("Einladung zur nächsten Runde");
 expect(screen.getByRole("img", { name: "2 out of 3 stars" })).toBeVisible();
 click("Back to study");
 expect(backToStudy).toHaveBeenCalledTimes(1);
 click("Erneut spielen");expect(screen.getByText(/Haben Sie Ihren Lebenslauf dabei/)).toBeVisible();
});
test("A1 deep links remain accessible above A1 and no unauthenticated library is rendered",async()=>{
 useAuth.mockReturnValue({user:{uid:"one"},studentProfile:{level:"B1"}});
 const view=mount("/campus/games?chapter=A1-10");await enterStory("Das ist kein Kaffee.");expect(await screen.findByRole("heading",{name:"Café Counter"})).toBeVisible();
 useAuth.mockReturnValue({user:null});view.rerender(<MemoryRouter><CampusGamesPage/></MemoryRouter>);
 expect(screen.queryByRole("heading",{name:"Café Counter"})).not.toBeInTheDocument();
});
test("C1 topic deep link returns to the selected level library",async()=>{
 mount("/campus/games?level=C1&day=17");
 expect(screen.getByRole("link", {name:"Back to lesson"})).toHaveAttribute("href", "/campus/course/lesson/C1/17");
 expect(await screen.findByRole("heading",{name:"Scham am Fluss"})).toBeVisible();
 expect(screen.queryByText("How to play · English")).toBeNull();
 expect(screen.queryByText("Spieleinstellungen")).toBeNull();
 expect(screen.getByRole("button",{name:"Antwort bestätigen"})).toBeDisabled();
 click(/All chapter games/);
 expect(screen.getByRole("button",{name:"C1"})).toHaveAttribute("aria-pressed","true");
});
test("completing parcel delivery awards stars, preserves retries on reload, and waits for Next level", async () => {
 const url = "/campus/games?chapter=A1-2";
 const run = mount(url);
 await enterStory("27");
 await screen.findByRole("button", { name: "Door 72" });
 expect(screen.queryByRole("link", { name: "Next level" })).not.toBeInTheDocument();
 click("Door 72");
 click("Door 27");
 click("Next round");
 run.unmount();

 mount(url);
 await enterStory("27");
 await screen.findByRole("button", { name: "Door 42" });
 click("Door 42");
 click("Next round");
 click("Door 15");
 click("Finish game");

 expect(screen.getByRole("img", { name: "2 out of 3 stars" })).toBeVisible();
 expect(localStorage.getItem("falowen:city:v1:one:rewards:v1:A1-2")).toBe("2");
 expect(screen.getByRole("link", { name: "Back to study" })).toHaveAttribute("href", "/campus/course/lesson/A1/4?chapter=2");
 const next = screen.getByRole("link", { name: "Next level" });
 expect(next).toHaveAttribute("href", "/campus/games?chapter=A1-1.3");
 fireEvent.click(next);
 expect(screen.queryByRole("link", { name: "Next level" })).not.toBeInTheDocument();
 expect(await screen.findByText(/A1 · Day 5 ·/)).toBeVisible();
});

test("a legacy completion offers navigation without inventing an accuracy score", async () => {
 localStorage.setItem("falowen:city:v1:one:a1-chapters:v1", JSON.stringify({"A1-2": { next: 3, best: true }}));
 mount("/campus/games?chapter=A1-2");
 await enterStory("27");
 expect(await screen.findByRole("link", { name: "Next level" })).toBeVisible();
 expect(screen.queryByRole("img", { name: /out of 3 stars/ })).not.toBeInTheDocument();
 expect(localStorage.getItem("falowen:city:v1:one:rewards:v1:A1-2")).toBeNull();
});

test("recommendations preserve both chapters on A1 Day 16 and stop at the last activity", () => {
 const cards = getChapterCards("A1");
 const [first, second] = cards.filter(card => card.day === 16);
 expect(nextCurriculumGame("A1", first.id)).toMatchObject({ day: 16, path: "/campus/games?chapter=" + second.id });
 expect(nextCurriculumGame("A1", cards.at(-1).id)).toBeNull();
});

test("C1 library launches the story, completes the route and offers a local replay", async () => {
 mount("/campus/games?level=C1");
 const storyLink = screen.getByRole("link", {name:"Spielen: Die zweite Seite"});
 expect(storyLink).toHaveAttribute("href", "/campus/games?level=C1&story=die-zweite-seite");
 fireEvent.click(storyLink);

 expect(await screen.findByRole("heading", {name:"Ein Gerücht macht die Runde"})).toBeVisible();
 click("English help");
 expect(screen.getByText(/The neighborhood chat claims/)).toBeVisible();
 click(/Zu Frau Demir gehen/);
 await screen.findByRole("heading", {name:"Was weiß sie wirklich?"});
 click(/Was davon können Sie aus eigener Kenntnis/);
 expect(screen.getByRole("heading", {name:"Frau Demir fasst Vertrauen"})).toHaveFocus();
 click(/Weiter zur nächsten Szene/);
 expect(screen.getByText(/Frau Demir hat dir die Seite/)).toBeVisible();
 click(/Zum Protokoll gehen/);
 await screen.findByRole("heading", {name:"Beschluss oder Möglichkeit?"});
 click(/Beschlossen ist sie bislang nicht/);
 click(/Weiter zur nächsten Szene/);
 click(/Zum Mikrofon gehen/);
 await screen.findByRole("heading", {name:"Die Debatte braucht einen Ausweg"});
 click(/So nachvollziehbar die Haushaltsbedenken/);
 click(/Zum Spielende/);

 expect(screen.getByRole("heading", {name:"Die Tür bleibt vorerst offen"})).toBeVisible();
 expect(screen.getByRole("progressbar", {name:"Spielfortschritt"})).toHaveAttribute("aria-valuenow", "3");
 expect(localStorage.getItem("falowen:city:v1:one:rewards:v1:die-zweite-seite")).toBe("1");

 click(/Noch einmal spielen/);
 expect(screen.getByRole("heading", {name:"Ein Gerücht macht die Runde"})).toBeVisible();
 expect(screen.getByRole("progressbar", {name:"Spielfortschritt"})).toHaveAttribute("aria-valuenow", "0");
 fireEvent.click(screen.getByRole("link", {name:"Zurück zu den C1-Spielen"}));
 expect(screen.getByRole("link", {name:"Erneut spielen: Die zweite Seite"})).toBeVisible();
}, 10000);

test("C1 story deep link requires the authenticated Games entry point", () => {
 useAuth.mockReturnValue({user:null});
 mount("/campus/games?level=C1&story=die-zweite-seite");
 expect(screen.queryByRole("heading", {name:"Die zweite Seite"})).not.toBeInTheDocument();
 expect(screen.queryByRole("status")).not.toBeInTheDocument();
});

test("A1 Day 1 launches from Games, gives retries and records a chapter completion", async () => {
 mount("/campus/games?level=A1");
 click("Play Lukas' erster Schultag");
 expect(await screen.findByRole("heading", {name:"Lukas' erster Schultag"})).toBeVisible();
 expect(screen.queryByText("Spieleinstellungen")).not.toBeInTheDocument();
 click("English help");
 expect(screen.getByText(/How do you greet Ms. Hoffmann/)).toBeVisible();
 click(/Gute Nacht!/);
 expect(screen.getByRole("heading", {name:"Versuch es noch einmal"})).toHaveFocus();
 expect(screen.getByRole("progressbar", {name:"Spielfortschritt"})).toHaveAttribute("aria-valuenow", "0");
 click(/Noch einmal versuchen/);
 click(/Guten Morgen!/);
 expect(screen.getByRole("heading", {name:"Richtig!"})).toBeVisible();
 click(/^Weiter/);
 click(/Ich heiße Lukas Weber/);
 click(/^Weiter/);
 click(/Gut, danke. Wie heißt du/);
 click(/Abenteuer abschließen/);

 expect(screen.getByRole("heading", {name:"Geschafft, Lukas!"})).toBeVisible();
 expect(screen.getByRole("progressbar", {name:"Spielfortschritt"})).toHaveAttribute("aria-valuenow", "3");
 expect(screen.getByRole("link", {name:"Next level"})).toHaveAttribute("href", "/campus/games?chapter=A1-0.2_1.1");
 expect(localStorage.getItem("falowen:city:v1:one:rewards:v1:A1-0.1")).toBe("2");

 click(/Noch einmal spielen/);
 expect(screen.getByRole("heading", {name:"Guten Morgen!"})).toBeVisible();
 expect(screen.getByRole("progressbar", {name:"Spielfortschritt"})).toHaveAttribute("aria-valuenow", "0");
 expect(screen.queryByRole("link", {name:"Next level"})).not.toBeInTheDocument();
});

test("the Day 1 workbook Game tab opens the same focused adventure", async () => {
 const onBackToStudy = jest.fn();
 render(<MemoryRouter><ReadingStudentContext.Provider value="one">
    <LessonGamePanel level="A1" day={1} assignmentKey="A1-0.1" onBackToStudy={onBackToStudy}/>
 </ReadingStudentContext.Provider></MemoryRouter>);
 expect(await screen.findByRole("heading", {name:"Lukas' erster Schultag"})).toBeVisible();
 click("Guten Morgen!");
 click("Weiter");
 click("Ich heiße Lukas Weber.");
 click("Weiter");
 click("Gut, danke. Wie heißt du?");
 click("Abenteuer abschließen");
 click("Back to study");
 expect(onBackToStudy).toHaveBeenCalledTimes(1);
});
