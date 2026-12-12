import React from "react";
import {render,screen,fireEvent} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import CurriculumGame from "./CurriculumGame";
import {missionById} from "../data/a1ChapterGames";
// Legacy engines are covered directly; student routes now always open focused games.
function LegacyGameFixture(){
 const {user}=useAuth();
 return <CurriculumGame key={user.uid} chapter={missionById("A1-3")} storageKey={"falowen:city:v1:"+user.uid} a1Practice/>;
}
import {useAuth} from "../context/AuthContext";
jest.mock("../context/AuthContext",()=>({useAuth:jest.fn()}));
beforeEach(()=>{localStorage.clear();useAuth.mockReturnValue({user:{uid:"one"}});});
const mount=()=>render(<MemoryRouter initialEntries={["/campus/games?chapter=A1-3&mode=practice"]}><LegacyGameFixture/></MemoryRouter>);
const click=name=>fireEvent.click(screen.getByRole("button",{name}));
async function openShopStory(){
 await screen.findByRole("button",{name:"Abenteuer starten"});
 click("Abenteuer starten");
 click("5 Euro");
 click("Weiter zur Mission");
}
test("character selection, shopping basket, checkout and receipt resume without changing map progress",async()=>{
 const view=mount();
 await openShopStory();
 await screen.findByRole("button",{name:"Ama"});
 click("Ama");expect(screen.getByRole("button",{name:"Ama"})).toHaveAttribute("aria-pressed","true");
 click("Abenteuer starten");click(/Supermarkt betreten/);expect(screen.getByText(/Help Ama shop/)).toBeInTheDocument();
 click("Ich habe Kopfschmerzen.");expect(screen.getByText(/Nicht ganz richtig/)).toBeInTheDocument();
 click("Guten Tag! Wo finde ich die Milch, bitte?");click("Zum Regal gehen");expect(document.querySelector(".game-location-shell")).toHaveAttribute("data-location","aisles");
 click("Zur Kasse gehen");expect(screen.getByRole("alert")).toHaveTextContent("Überprüfe deine Einkaufsliste");
 click("Brot hinzufügen");expect(document.querySelector(".game-motion-scene .game-motion-actor")).toHaveAttribute("data-action","pickup");expect(document.querySelector(".game-motion-scene .game-motion-position")).toHaveStyle({left:"24%"});click("Milch hinzufügen");click("Milch hinzufügen");click("Äpfel hinzufügen");
 click("Käse hinzufügen");click("Zur Kasse gehen");expect(screen.getByRole("alert")).toBeInTheDocument();
 click("Käse entfernen");
 view.unmount();mount();await openShopStory();await screen.findByRole("button",{name:"Ama"});
 expect(screen.getByRole("button",{name:"Ama"})).toHaveAttribute("aria-pressed","true");
 click("Abenteuer starten");
 expect(screen.getByLabelText("Milch Menge")).toHaveTextContent("2");
 click("Zur Kasse gehen");expect(document.querySelector(".a1-market-world")).toHaveAttribute("data-stage","checkout");expect(document.querySelector(".game-motion-scene .game-motion-position")).toHaveStyle({left:"77%"});click("Ja, danke. Das ist alles.");click("Bezahlen");
 click("12,50 Euro");expect(screen.getByText(/Nicht ganz richtig/)).toBeInTheDocument();
 click("11,50 Euro");click("Finish shopping");
 expect(screen.getByRole("heading",{name:"Kassenbon"})).toBeInTheDocument();expect(document.querySelector(".game-location-shell")).toHaveAttribute("data-location","exit");
 expect(screen.getByText("Wechselgeld")).toBeInTheDocument();
 expect(JSON.parse(localStorage.getItem("falowen:city:v1:one:shop:v1")).best).toBe(true);
 click("Play shopping again");expect(JSON.parse(localStorage.getItem("falowen:city:v1:one:shop:v1")).best).toBe(true);
 expect(localStorage.getItem("falowen:city:v1:one")).toBeNull();
});
test("shopping saves stay isolated by account",async()=>{
 localStorage.setItem("falowen:city:v1:one:shop:v1",JSON.stringify({stage:"basket",items:[1,2,1,0,0,0],best:false}));
 const view=mount();await openShopStory();click("Abenteuer starten");expect(screen.getByLabelText("Milch Menge")).toHaveTextContent("2");
 useAuth.mockReturnValue({user:{uid:"two"}});view.rerender(<MemoryRouter initialEntries={["/campus/games?chapter=A1-3&mode=practice"]}><LegacyGameFixture/></MemoryRouter>);
 await openShopStory();click("Abenteuer starten");click(/Supermarkt betreten/);expect(screen.getByText("Guten Tag! Kann ich Ihnen helfen?")).toBeInTheDocument();
});
