import React from "react";
import {render,screen,fireEvent} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import CampusGamesPage from "./CampusGamesPage";
import {useAuth} from "../context/AuthContext";
jest.mock("../context/AuthContext",()=>({useAuth:jest.fn()}));
beforeEach(()=>{localStorage.clear();useAuth.mockReturnValue({user:{uid:"one"},studentProfile:{level:"A1"}});});
const mount=()=>render(<MemoryRouter><CampusGamesPage/></MemoryRouter>);
const click=name=>fireEvent.click(screen.getByRole("button",{name}));
test("A1 opens the chapter hub; complete a greeting and sentence game, resume after reload",()=>{
 const view=mount();
 expect(screen.getByRole("heading",{name:"Deine A1-Spielreise"})).toBeInTheDocument();
 expect(screen.getByText("0 / 23 chapter missions completed")).toBeInTheDocument();
 click("Play recommended chapter");click("Gute Nacht!");click("Check answer");
 expect(screen.getByRole("status")).toHaveTextContent("Noch nicht richtig");
 click("Guten Morgen!");click("Check answer");click("Continue");
 view.unmount();mount();click("Play recommended chapter");
 expect(screen.getByText(/Challenge 2 \/ 3/)).toBeInTheDocument();
 for(const word of ["Wie","geht","es","dir?"])click(word);
 click("Check answer");click("Continue");
 click("Mir geht es gut, danke.");click("Check answer");click("Continue");
 expect(screen.getByText("1 / 23 chapter missions completed")).toBeInTheDocument();
 click("Play chapter again");expect(screen.getByText("1 / 23 chapter missions completed")).toBeInTheDocument();
 click(/All A1 chapters/);click("Browse all chapters");
 expect(screen.getByRole("button",{name:"Day 16 · Kapitel 9: Nein, danke!"})).toBeInTheDocument();
 expect(screen.getByRole("button",{name:"Day 16 · Kapitel 10: Essen bestellen"})).toBeInTheDocument();
});
test("number keypad, word collection, and oral self-practice are available",()=>{
 mount();click("Browse all chapters");click("Day 4 · Kapitel 2: Zahlenjagd");click("2");click("7");click("Check answer");click("Continue");
 expect(screen.getByText("Hausnummer: zweiundvierzig.")).toBeInTheDocument();
 click(/All A1 chapters/);click("Day 10 · Kapitel 6: Farben im Zimmer");
 click("rot");click("blau");click("grün");click("Check answer");click("Continue");
 expect(screen.getByText("Welche Farbe hat 🍌?")).toBeInTheDocument();
 click(/All A1 chapters/);click("Day 15 · Kapitel 4.7: Sprechstudio");
 click("Show example answer");expect(screen.getByText(/Ich heiße Lukas/)).toBeInTheDocument();
 click("I practised · Continue");expect(screen.getByText(/Challenge 2 \/ 3/)).toBeInTheDocument();
});
test("chapter progress is account-scoped and original city remains accessible",()=>{
 localStorage.setItem("falowen:city:v1:one:a1-chapters:v1",JSON.stringify({"A1-0.1":{next:3,best:true}}));
 const view=mount();expect(screen.getByText("1 / 23 chapter missions completed")).toBeInTheDocument();
 click("City map");expect(screen.getByRole("heading",{name:"Gehe drei Felder nach links und zwei Felder nach oben."})).toBeInTheDocument();
 useAuth.mockReturnValue({user:{uid:"two"},studentProfile:{level:"A1"}});
 view.rerender(<MemoryRouter><CampusGamesPage/></MemoryRouter>);
 expect(screen.getByText("0 / 23 chapter missions completed")).toBeInTheDocument();
});

test("six familiar game families are visible by default, all chapters are one click away",()=>{
 mount();
 for(const name of ["Falowen City","Supermarkt & Restaurant","Zimmer-Detektiv","Familienbaum","Kleiderladen","Satzmeister"])expect(screen.getByRole("heading",{name})).toBeInTheDocument();
 expect(screen.queryByRole("button",{name:"Day 4 · Kapitel 2: Zahlenjagd"})).not.toBeInTheDocument();
 click("Browse Supermarkt & Restaurant chapters");
 expect(screen.getByRole("button",{name:"Day 4 · Kapitel 2: Zahlenjagd"})).toBeInTheDocument();
 expect(screen.queryByRole("button",{name:"Day 18 · Kapitel 12.1: Wo ist mein Schlüssel?"})).not.toBeInTheDocument();
 click("Show all chapters");
 expect(screen.getByRole("button",{name:"Day 18 · Kapitel 12.1: Wo ist mein Schlüssel?"})).toBeInTheDocument();
 click("Hide chapter browser");expect(screen.queryByRole("region",{name:"Chapter browser"})).not.toBeInTheDocument();
});
