import React from "react";
import {render,screen,fireEvent} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import CampusGamesPage from "./CampusGamesPage";
import {useAuth} from "../context/AuthContext";
jest.mock("../context/AuthContext",()=>({useAuth:jest.fn()}));
beforeEach(()=>{localStorage.clear();useAuth.mockReturnValue({user:{uid:"one"}});});
function mount(){return render(<MemoryRouter><CampusGamesPage/></MemoryRouter>);}
test("play on touch controls, answer correctly and resume saved progress",()=>{
 const view=mount();
 for(let i=0;i<3;i++)fireEvent.click(screen.getByRole("button",{name:"Links"}));
 for(let i=0;i<2;i++)fireEvent.click(screen.getByRole("button",{name:"Oben"}));
 fireEvent.click(screen.getByRole("button",{name:"Ich fahre mit dem Zug."}));
 expect(screen.getByText(/Nicht ganz richtig/)).toBeInTheDocument();
 fireEvent.click(screen.getByRole("button",{name:"Ich hätte gern ein Brot."}));
 fireEvent.click(screen.getByRole("button",{name:"Next question"}));
 fireEvent.click(screen.getByRole("button",{name:"Kann ich mit Karte bezahlen?"}));
 fireEvent.click(screen.getByRole("button",{name:"Next mission"}));
 expect(screen.getByText("100 XP")).toBeInTheDocument();
 view.unmount();mount();
 expect(screen.getByText("100 XP")).toBeInTheDocument();
 expect(screen.getByRole("heading",{name:"Gehe sechs Felder nach rechts zum Bahnhof."})).toBeInTheDocument();
});
test("progress is isolated between users and unauthenticated users cannot play",()=>{
 localStorage.setItem("falowen:city:v1:one",JSON.stringify({position:[0,0],mission:1,question:0,best:1}));
 const view=mount();expect(screen.getByText("100 XP")).toBeInTheDocument();
 useAuth.mockReturnValue({user:{uid:"two"}});
 view.rerender(<MemoryRouter><CampusGamesPage/></MemoryRouter>);
 expect(screen.getByText("0 XP")).toBeInTheDocument();
 useAuth.mockReturnValue({user:null});view.rerender(<MemoryRouter><CampusGamesPage/></MemoryRouter>);
 expect(screen.queryByRole("heading",{name:"Falowen Games"})).not.toBeInTheDocument();
});

test("hint updates after walking away from the original route",()=>{
 mount();
 fireEvent.click(screen.getByRole("button",{name:"Rechts"}));
 fireEvent.click(screen.getByRole("button",{name:"I need a hint"}));
 expect(screen.getByText("Nächster Schritt: links")).toBeInTheDocument();
 expect(screen.getByText(/6 steps remaining/)).toBeInTheDocument();
 fireEvent.click(screen.getByRole("button",{name:"Links"}));
 expect(screen.getByText(/5 steps remaining/)).toBeInTheDocument();
});
