import React from "react";
import {render,screen,fireEvent,within} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import CityLocationAdventure from "./CityLocationAdventure";
import CurriculumGame from "./CurriculumGame";
import {missionById} from "../data/a1ChapterGames";
// Legacy engines are covered directly; student routes now always open focused games.
function LegacyGameFixture(){
 const {user}=useAuth();
 return <CurriculumGame key={user.uid} chapter={missionById("A1-8")} storageKey={"falowen:city:v1:"+user.uid} a1Practice/>;
}
import {useAuth} from "../context/AuthContext";
jest.mock("../context/AuthContext",()=>({useAuth:jest.fn()}));
beforeEach(()=>{localStorage.clear();useAuth.mockReturnValue({user:{uid:"one"}});});
const mount=()=>render(<MemoryRouter initialEntries={["/campus/games?chapter=A1-8&mode=practice"]}><LegacyGameFixture/></MemoryRouter>);
const click=name=>fireEvent.click(screen.getByRole("button",{name}));
async function enterStationStory() {
 fireEvent.click(await screen.findByRole("button",{name:"Abenteuer starten"}));
 const decision=await screen.findByRole("region",{name:"Story decision"});
 fireEvent.click(within(decision).getByRole("button",{name:"14:30"}));
 fireEvent.click(within(decision).getByRole("button",{name:"Weiter zur Mission"}));
 fireEvent.click(await screen.findByRole("button",{name:"Abenteuer starten"}));
}
test("restaurant engine preserves its local completion on replay and reload",async()=>{
 const restaurant=()=>render(<CityLocationAdventure kind="restaurant" storageKey="falowen:city:v1:one:restaurant:v1" character="kwame" onBest={()=>{}}/>);
 const view=restaurant();
 expect(document.querySelector(".a1-restaurant-world")).toHaveAttribute("data-stage","greeting");
 click("Ja, die Speisekarte, bitte.");click("Speisekarte öffnen");expect(document.querySelector(".game-location-shell")).toHaveAttribute("data-location","dining");expect(document.querySelector(".game-motion-scene .game-motion-position")).toHaveStyle({left:"40%"});click("Bestellen");
 expect(screen.getByRole("alert")).toHaveTextContent("Bestelle ein Hauptgericht");
 click(/Pizza/);click(/Wasser/);click("Bestellen");
 click("Ich hätte gern eine Pizza und ein Wasser.");click("Weiter zur Rechnung");expect(document.querySelector(".a1-restaurant-world")).toHaveAttribute("data-stage","bill");expect(document.querySelector(".a1-restaurant-plate")).toHaveTextContent("🍕");
 click("Ja, sehr gut. Die Rechnung, bitte.");click("Finish mission");
 expect(screen.getByRole("heading",{name:"Rechnung"})).toBeInTheDocument();expect(document.querySelector(".game-motion-scene .game-motion-position")).toHaveStyle({left:"90%"});
 expect(JSON.parse(localStorage.getItem("falowen:city:v1:one:restaurant:v1")).best).toBe(true);
 click("Play mission again");expect(JSON.parse(localStorage.getItem("falowen:city:v1:one:restaurant:v1")).best).toBe(true);
 view.unmount();restaurant();expect(JSON.parse(localStorage.getItem("falowen:city:v1:one:restaurant:v1")).best).toBe(true);
});
test("train timetable and ticket mission is embedded in its A1 chapter without modifying map state",async()=>{
 mount();await enterStationStory();click("Eine Fahrkarte nach Berlin, bitte.");click("Fahrplan öffnen");
 click(/ICE 704/);click("Fahrkarte auswählen");expect(screen.getByRole("alert")).toBeInTheDocument();
 click(/IC 208/);click("Fahrkarte auswählen");click("Eine einfache Fahrt, bitte.");click("Zum Gleis");expect(document.querySelector(".game-location-shell")).toHaveAttribute("data-location","platform");
 expect(document.querySelector(".a1-station-world")).toHaveAttribute("data-stage","platform");
 expect(document.querySelector(".a1-station-vehicle")).toHaveAttribute("data-arrived","true");
 expect(document.querySelector(".a1-station-vehicle-door")).toHaveAttribute("data-open","true");
 expect(document.querySelector(".game-motion-scene .game-motion-position")).toHaveStyle({left:"68%"});
 click("Gleis 4");expect(screen.getByText(/Nicht ganz richtig/)).toBeInTheDocument();
 click("Gleis 3");click("Finish mission");
 expect(document.querySelector(".a1-station-vehicle")).toHaveAttribute("data-departed","true");
 expect(document.querySelector(".a1-station-onboard")).toBeInTheDocument();
 expect(screen.getByRole("heading",{name:"Fahrkarte"})).toBeInTheDocument();
 expect(JSON.parse(localStorage.getItem("falowen:city:v1:one:station:v1")).best).toBe(true);
 expect(screen.queryByRole("button",{name:"Back to city map"})).not.toBeInTheDocument();
 expect(localStorage.getItem("falowen:city:v1:one")).toBeNull();
});
test("station progress is account scoped",async()=>{
 localStorage.setItem("falowen:city:v1:one:station:v1",JSON.stringify({stage:"done",selection:"ic208",best:true}));
 const view=mount();await enterStationStory();
 useAuth.mockReturnValue({user:{uid:"two"}});view.rerender(<MemoryRouter initialEntries={["/campus/games?chapter=A1-8&mode=practice"]}><LegacyGameFixture/></MemoryRouter>);await enterStationStory();
 expect(screen.getByRole("button",{name:"Eine Fahrkarte nach Berlin, bitte."})).toBeVisible();
});
