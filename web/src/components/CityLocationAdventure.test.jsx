import React from "react";
import {render,screen,fireEvent} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import CampusGamesPage from "./CampusGamesPage";
import {useAuth} from "../context/AuthContext";
jest.mock("../context/AuthContext",()=>({useAuth:jest.fn()}));
beforeEach(()=>{localStorage.clear();useAuth.mockReturnValue({user:{uid:"one"}});});
const mount=()=>render(<MemoryRouter><CampusGamesPage/></MemoryRouter>);
const click=name=>fireEvent.click(screen.getByRole("button",{name}));
const play=name=>{click(name);click("Start game");};
test("restaurant menu, ordering and receipt earn a passport stamp, preserved on replay and reload",()=>{
 const view=mount();play("Play Im Restaurant");
 click("Ja, die Speisekarte, bitte.");click("Speisekarte öffnen");click("Bestellen");
 expect(screen.getByRole("alert")).toHaveTextContent("Bestelle ein Hauptgericht");
 click(/Pizza/);click(/Wasser/);click("Bestellen");
 click("Ich hätte gern eine Pizza und ein Wasser.");click("Weiter zur Rechnung");
 click("Ja, sehr gut. Die Rechnung, bitte.");click("Finish mission");
 expect(screen.getByRole("heading",{name:"Rechnung"})).toBeInTheDocument();
 expect(screen.getByText("Missionspass · 1 / 6 stamps")).toBeInTheDocument();
 click("Play mission again");expect(screen.getByText("Missionspass · 1 / 6 stamps")).toBeInTheDocument();
 view.unmount();mount();play("Play Im Restaurant");expect(screen.getByText("Missionspass · 1 / 6 stamps")).toBeInTheDocument();
});
test("train timetable and ticket mission earn a stamp without modifying city state",()=>{
 mount();play("Play Am Bahnhof");click("Eine Fahrkarte nach Berlin, bitte.");click("Fahrplan öffnen");
 click(/ICE 704/);click("Fahrkarte auswählen");expect(screen.getByRole("alert")).toBeInTheDocument();
 click(/IC 208/);click("Fahrkarte auswählen");click("Eine einfache Fahrt, bitte.");click("Zum Gleis");
 click("Gleis 4");expect(screen.getByText(/Nicht ganz richtig/)).toBeInTheDocument();
 click("Gleis 3");click("Finish mission");
 expect(screen.getByRole("heading",{name:"Fahrkarte"})).toBeInTheDocument();
 expect(screen.getByText("Missionspass · 1 / 6 stamps")).toBeInTheDocument();
 click("Back to games");play("Play Find your way");expect(screen.getByRole("heading",{name:"Gehe drei Felder nach links und zwei Felder nach oben."})).toBeInTheDocument();
});
test("passport credits previous city and shop progress and is account-isolated",()=>{
 localStorage.setItem("falowen:city:v1:one",JSON.stringify({position:[0,0],mission:1,question:0,best:2}));
 localStorage.setItem("falowen:city:v1:one:shop:v1",JSON.stringify({stage:"done",items:[1,2,1,0,0,0],best:true}));
 const view=mount();play("Play Find your way");expect(screen.getByText("Missionspass · 3 / 6 stamps")).toBeInTheDocument();
 useAuth.mockReturnValue({user:{uid:"two"}});view.rerender(<MemoryRouter><CampusGamesPage/></MemoryRouter>);click("Start game");
 expect(screen.getByText("Missionspass · 0 / 6 stamps")).toBeInTheDocument();
});
