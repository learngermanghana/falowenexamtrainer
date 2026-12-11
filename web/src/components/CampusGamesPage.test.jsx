import React from "react";
import {render,screen,fireEvent,within} from "@testing-library/react";
import {MemoryRouter,Route,Routes} from "react-router-dom";
import CampusGamesPage,{getChapterCards} from "./CampusGamesPage";
import {LessonGamePanel} from "./LessonActivityNavigation";
import {nextCurriculumGame} from "../data/curriculumGameCards";
import {B1_FOCUSED_HELP} from "../data/b1FocusedHelp";
import {getB1Story} from "../data/b1StoryCatalog";
import {newShop} from "../data/falowenSupermarket";
import {newAdventure} from "../data/falowenCityAdventures";
import {newGame,MISSIONS} from "../data/falowenCity";
import {VISUAL_GAMES} from "../data/a1VisualGames";
import {ReadingStudentContext} from "../services/savedReadingPhrases";
import {useAuth} from "../context/AuthContext";
jest.mock("../context/AuthContext",()=>({useAuth:jest.fn()}));
beforeEach(()=>{localStorage.clear();useAuth.mockReturnValue({user:{uid:"one"},studentProfile:{level:"A2"}});});
const mount=(url="/campus/games")=>render(<MemoryRouter initialEntries={[url]}><CampusGamesPage/></MemoryRouter>);
const click=name=>fireEvent.click(screen.getByRole("button",{name}));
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
test("directions story preserves account-scoped movement and retries",async()=>{
 const url="/campus/games?chapter=A1-11";const view=mount(url);
 await screen.findByRole("button",{name:"Biegen Sie links ab."});
 click("Biegen Sie rechts ab.");click("Noch einmal versuchen");click("Biegen Sie links ab.");click("Weiter");
 expect(screen.getByRole("button",{name:"Rauchen verboten."})).toBeVisible();
 view.unmount();const resumed=mount(url);
 expect(await screen.findByRole("button",{name:"Rauchen verboten."})).toBeVisible();
 useAuth.mockReturnValue({user:{uid:"two"},studentProfile:{level:"A1"}});
 resumed.rerender(<MemoryRouter initialEntries={[url]}><CampusGamesPage/></MemoryRouter>);
 expect(await screen.findByRole("button",{name:"Biegen Sie links ab."})).toBeVisible();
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
 const view=mount("/campus/games?chapter=A1-10");expect(await screen.findByRole("heading",{name:"Ein Besuch im Café"})).toBeVisible();
 useAuth.mockReturnValue({user:null});view.rerender(<MemoryRouter><CampusGamesPage/></MemoryRouter>);
 expect(screen.queryByRole("heading",{name:"Ein Besuch im Café"})).not.toBeInTheDocument();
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
 await screen.findByRole("button", {name:"72"});
 expect(screen.queryByRole("link", {name:"Next level"})).not.toBeInTheDocument();
 click("72");click("Noch einmal versuchen");click("27");click("Weiter");
 run.unmount();
 mount(url);
 await screen.findByRole("button", {name:"42"});
 click("42");click("Weiter");click("15");click("Abenteuer abschließen");
 expect(screen.getByRole("img", {name:"2 out of 3 stars"})).toBeVisible();
 expect(localStorage.getItem("falowen:city:v1:one:rewards:v1:A1-2")).toBe("2");
 expect(screen.getByRole("link", {name:"Back to study"})).toHaveAttribute("href", "/campus/course/lesson/A1/4?chapter=2");
 const next=screen.getByRole("link", {name:"Next level"});
 expect(next).toHaveAttribute("href", "/campus/games?chapter=A1-1.3");
 fireEvent.click(next);
 expect(screen.queryByRole("link", {name:"Next level"})).not.toBeInTheDocument();
 expect(await screen.findByText(/A1 · Day 5 ·/)).toBeVisible();
});

test("a legacy completion offers navigation without inventing an accuracy score", async () => {
 localStorage.setItem("falowen:city:v1:one:a1-chapters:v1", JSON.stringify({"A1-2": { next: 3, best: true }}));
 mount("/campus/games?chapter=A1-2");
 expect(await screen.findByRole("link", { name: "Next level" })).toBeVisible();
 expect(screen.queryByRole("img", { name: /out of 3 stars/ })).not.toBeInTheDocument();
 expect(localStorage.getItem("falowen:city:v1:one:rewards:v1:A1-2")).toBeNull();
});

test.each([
 ["A1-3",":shop:v1",()=>newShop(true)],
 ["A1-8",":station:v1",()=>newAdventure("station",true)],
 ["A1-11","",()=>({...newGame(),best:MISSIONS.length})],
 ["A1-2.3",":a1-chapters:v1:visual:v1",()=>({"A1-2.3":{next:VISUAL_GAMES["A1-2.3"].rounds.length,best:true}})],
 ["A1-12.1",":a1-chapters:v1:visual:v1",()=>({"A1-12.1":{next:0,best:true}})],
 ["A1-2",":a1-chapters:v1",()=>({"A1-2":{next:0,best:true}})]
])("restores %s from its historical completion store without awarding stars",async(identity,suffix,fixture)=>{
 const key="falowen:city:v1:one";
 localStorage.setItem(key+suffix,JSON.stringify(fixture()));
 const view=mount("/campus/games?chapter="+identity);
 expect(await screen.findByRole("heading",{name:"Geschafft, Lukas!"})).toBeVisible();
 expect(screen.getByRole("link",{name:"Next level"})).toBeVisible();
 expect(screen.queryByRole("img",{name:/out of 3 stars/})).not.toBeInTheDocument();
 expect(localStorage.getItem(key+":rewards:v1:"+identity)).toBeNull();
 click("Noch einmal spielen");
 expect(screen.getByRole("progressbar",{name:"Spielfortschritt"})).toHaveAttribute("aria-valuenow","0");
 view.unmount();
 mount("/campus/games?chapter="+identity);
 expect(await screen.findByRole("progressbar",{name:"Spielfortschritt"})).toHaveAttribute("aria-valuenow","0");
 expect(screen.queryByRole("heading",{name:"Geschafft, Lukas!"})).not.toBeInTheDocument();
});

test("restores a reward-only legacy completion without altering existing stars",async()=>{
 const key="falowen:city:v1:one:rewards:v1:A1-0.1";
 localStorage.setItem(key,"2");
 mount("/campus/games?chapter=A1-0.1");
 expect(await screen.findByRole("heading",{name:"Geschafft, Lukas!"})).toBeVisible();
 expect(localStorage.getItem(key)).toBe("2");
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

test("Vertiefung opens the original directions mission and returns to the focused story progress", async () => {
 mount("/campus/games?chapter=A1-11");
 await screen.findByRole("button",{name:"Biegen Sie links ab."});
 click("Biegen Sie links ab.");
 click("Weiter");

 const practice=screen.getByRole("link",{name:"Vertiefung spielen"});
 expect(practice).toHaveAttribute("href","/campus/games?chapter=A1-11&mode=practice");
 fireEvent.click(practice);
 fireEvent.click(await screen.findByRole("button",{name:"Abenteuer starten"}));
 click("← links");
 click("Weiter zur Mission");
 fireEvent.click(await screen.findByRole("button",{name:"Abenteuer starten"}));
 expect(await screen.findByRole("button",{name:"Links",exact:true})).toBeVisible();

 fireEvent.click(screen.getByRole("link",{name:"Zurück zum Abenteuer"}));
 expect(await screen.findByRole("button",{name:"Rauchen verboten."})).toBeVisible();
 expect(screen.getByRole("progressbar",{name:"Spielfortschritt"})).toHaveAttribute("aria-valuenow","1");
});

test("the workbook link opens the same Vertiefung route and keeps the canonical lesson return link", async () => {
 render(<MemoryRouter initialEntries={["/campus/course/lesson/A1/12?chapter=8"]}>
  <Routes>
   <Route path="/campus/course/lesson/A1/12" element={<ReadingStudentContext.Provider value="one">
    <LessonGamePanel level="A1" day={12} assignmentKey="A1-8"/>
   </ReadingStudentContext.Provider>}/>
   <Route path="/campus/games" element={<CampusGamesPage/>}/>
  </Routes>
 </MemoryRouter>);
 expect(await screen.findByRole("link",{name:"Vertiefung spielen"})).toHaveAttribute("href","/campus/games?chapter=A1-8&mode=practice");
 fireEvent.click(screen.getByRole("link",{name:"Vertiefung spielen"}));
 expect(await screen.findByRole("button",{name:"Abenteuer starten"})).toBeVisible();
 expect(screen.getByRole("link",{name:"Back to lesson"})).toHaveAttribute("href","/campus/course/lesson/A1/12?chapter=8");
});

test("practice mode keeps Day 1 focused and requires the ordinary Campus sign-in", async () => {
 const view=mount("/campus/games?chapter=A1-0.1&mode=practice");
 expect(await screen.findByRole("heading",{name:"Guten Morgen!"})).toBeVisible();
 expect(screen.queryByRole("link",{name:"Vertiefung spielen"})).not.toBeInTheDocument();
 view.unmount();
 useAuth.mockReturnValue({user:null});
 mount("/campus/games?chapter=A1-3&mode=practice");
 expect(screen.queryByRole("link",{name:"Zurück zum Abenteuer"})).not.toBeInTheDocument();
 expect(screen.queryByRole("button",{name:"Abenteuer starten"})).not.toBeInTheDocument();
});

test("the B1 game library matches the focused story content and leaves the speaking mock on its existing route", () => {
 const cards=getChapterCards("B1");
 expect(cards).toHaveLength(27);
 expect(cards.map(card=>card.day)).not.toContain(23);
 expect(cards.map(card=>card.day)).toEqual(Object.keys(B1_FOCUSED_HELP).map(Number));
 for (const card of cards) {
  const episode=getB1Story(card.id);
  const english=B1_FOCUSED_HELP[card.day];
  expect(episode.objects).toHaveLength(3);
  expect(english.clues).toHaveLength(episode.objects.length);
  expect(english.replies).toHaveLength(episode.choices.length);
  expect(english.plans).toHaveLength(3);
  expect(episode.plan.length).toBeGreaterThanOrEqual(3);
 }
});

test("the focused B1 story records its choices and awards participation at the diary", async () => {
 mount("/campus/games?level=B1&day=1");
 expect(await screen.findByRole("heading",{name:"Ein Traum, der alles verändert"})).toBeVisible();
 click("Handy");
 expect(screen.getByText("Anna möchte über eure Zukunft sprechen.")).toBeVisible();
 click("Weiter");
 click("Ich würde zuerst selbstständiger werden.");
 expect(screen.getByText("Eine eigene Wohnung wäre ein guter Anfang.")).toBeVisible();
 click("Weiter");
 click("Eigene Wohnung");
 expect(localStorage.getItem("falowen:city:v1:one:rewards:v1:B1:1")).toBeNull();
 click("Zum Tagebuch");
 expect(screen.getByRole("heading",{name:"Dein Tagebuch"})).toBeVisible();
 expect(screen.getByRole("list",{name:"Deine Entscheidungen"})).toHaveTextContent("Eigene Wohnung");
 expect(localStorage.getItem("falowen:city:v1:one:rewards:v1:B1:1")).toBe("1");
 expect(screen.getByRole("link",{name:"Next level"})).toHaveAttribute("href","/campus/games?level=B1&day=2");
});

test("B1 Vertiefung restores the existing budget mission and returns to the saved story scene", async () => {
 const storageKey="falowen:city:v1:one";
 localStorage.setItem(storageKey+":b1-story:v1:B1:4",JSON.stringify({stage:3,seen:[0,1,2],choice:1,plan:[0,1],basket:[1]}));
 mount("/campus/games?level=B1&day=4");
 await screen.findByRole("button",{name:"WG",exact:true});
 click("WG");
 click("Weiter");
 const practice=screen.getByRole("link",{name:"Vertiefung spielen"});
 expect(practice).toHaveAttribute("href","/campus/games?level=B1&day=4&mode=practice");
 fireEvent.click(practice);
 expect(await screen.findByRole("heading",{name:"Wohnbudget"})).toBeVisible();
 expect(screen.getByRole("button",{name:/WG-Zimmer · 430/})).toHaveAttribute("aria-pressed","true");
 fireEvent.click(screen.getByRole("link",{name:"Zurück zum Abenteuer"}));
 expect(await screen.findByRole("heading",{name:"Das Gespräch"})).toBeVisible();
 expect(screen.getByRole("progressbar",{name:"Spielfortschritt"})).toHaveAttribute("aria-valuenow","1");
});

test("B1 workbook games open the focused episode with the matching practice link", async () => {
 render(<MemoryRouter><ReadingStudentContext.Provider value="one">
  <LessonGamePanel level="B1" day={2} assignmentKey="B1-1.2"/>
 </ReadingStudentContext.Provider></MemoryRouter>);
 expect(await screen.findByRole("heading",{name:"Ein Freund in Not"})).toBeVisible();
 expect(screen.getByRole("link",{name:"Vertiefung spielen"})).toHaveAttribute("href","/campus/games?level=B1&day=2&mode=practice");
});
