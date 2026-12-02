import React from "react";
import {fireEvent,render,screen} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import A1ChapterGames from "./A1ChapterGames";
function TestChapterHub(){const {user}=useAuth();return <A1ChapterGames key={user.uid} storageKey={"falowen:city:v1:"+user.uid+":a1-chapters:v1"} character="kwame" onExplore={()=>{}}/>;}
import {useAuth} from "../context/AuthContext";
jest.mock("../context/AuthContext",()=>({useAuth:jest.fn()}));
beforeEach(()=>{localStorage.clear();useAuth.mockReturnValue({user:{uid:"one"},studentProfile:{level:"A1"}});});
const mount=()=>render(<MemoryRouter><TestChapterHub/></MemoryRouter>);
const click=name=>fireEvent.click(screen.getByRole("button",{name}));
function place(person,slot){click("Select "+person);click("Place at "+slot);}
function check(next="Nächste Runde"){click("Überprüfen");click(next);}
test("family game uses actual placement, and restores completed rounds",()=>{
 const view=mount();click("Play Familienbaum");
 expect(screen.getByText("Day 6 · Kapitel 2.3")).toBeInTheDocument();
 place("Paul","Mutter");place("Anna","Vater");click("Überprüfen");
 expect(screen.getByRole("status")).toHaveTextContent("Noch nicht richtig");
 place("Anna","Mutter");place("Paul","Vater");check();
 view.unmount();mount();click("Play Familienbaum");
 expect(screen.getByText("RUNDE 2 / 3")).toBeInTheDocument();
 place("Lina","Schwester");place("Ben","Bruder");check();
 click(/Fußball/);click("Place at Lina");click(/Lesen/);click("Place at Ben");check("Finish visual game");
 expect(screen.getByText("1 / 3 visual badges")).toBeInTheDocument();
 click("Play visual game again");expect(screen.getByText("1 / 3 visual badges")).toBeInTheDocument();
 click("Back to chapter");expect(screen.getByText(/Challenge 1 \/ 3/)).toBeInTheDocument();
});
test("dress-up game updates the character and requires the requested colors",()=>{
 mount();click("Play Kleiderladen");
 expect(screen.getByText("Day 10 · Kapitel 6")).toBeInTheDocument();
 click("T-Shirt blau");click("Hose blau");click("Schuhe schwarz");click("Überprüfen");
 expect(screen.getByRole("status")).toHaveTextContent("Noch nicht richtig");
 click("T-Shirt rot");check();
 click("T-Shirt grün");click("Hose schwarz");click("Schuhe braun");check();
 click("T-Shirt gelb");click("Hose grau");click("Schuhe weiß");check("Finish visual game");
 expect(screen.getByText("1 / 3 visual badges")).toBeInTheDocument();
 expect(screen.getByText("0 / 23 chapter missions completed")).toBeInTheDocument();
});
test("room game finds objects and moves them to real scene destinations",()=>{
 mount();click("Play Zimmer-Detektiv");
 expect(screen.getByText("Day 18 · Kapitel 12.1")).toBeInTheDocument();
 click("Select Buch");click("Überprüfen");expect(screen.getByRole("status")).toHaveTextContent("Noch nicht richtig");
 click("Select Schlüssel");check();
 click("Select Buch");click("Place at Sofa");click("Überprüfen");
 expect(screen.getByRole("status")).toHaveTextContent("Noch nicht richtig");
 click("Place at Tisch");check();
 click("Select Tasche");click("Place at Schrank");check("Finish visual game");
 expect(screen.getByText("1 / 3 visual badges")).toBeInTheDocument();
});
test("visual badges are account scoped, and previous chapter completion remains intact",()=>{
 localStorage.setItem("falowen:city:v1:one:a1-chapters:v1",JSON.stringify({"A1-6":{next:3,best:true}}));
 localStorage.setItem("falowen:city:v1:one:a1-chapters:v1:visual:v1",JSON.stringify({"A1-6":{next:3,best:true}}));
 const view=mount();expect(screen.getByText("1 / 3 visual badges")).toBeInTheDocument();expect(screen.getByText("1 / 23 chapter missions completed")).toBeInTheDocument();
 useAuth.mockReturnValue({user:{uid:"two"},studentProfile:{level:"A1"}});
 view.rerender(<MemoryRouter><TestChapterHub/></MemoryRouter>);
 expect(screen.getByText("0 / 3 visual badges")).toBeInTheDocument();
});
