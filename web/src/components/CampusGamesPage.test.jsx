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
 expect(screen.queryByRole("heading",{name:"Falowen City"})).not.toBeInTheDocument();
});

test("opens the requested A1 chapter for a learner enrolled above A1", () => {
  useAuth.mockReturnValue({ user: { uid: "one" }, studentProfile: { level: "B1" } });
  render(<MemoryRouter initialEntries={["/campus/games?chapter=A1-10"]}><CampusGamesPage /></MemoryRouter>);
  expect(screen.getByRole("button", { name: /All A1 chapters/ })).toBeVisible();
  expect(screen.getByText("Day 16 · Kapitel 10")).toBeVisible();
  expect(screen.getByRole("heading", { name: "Café Counter" })).toBeVisible();
});

test("opens a specific topic and can switch level and day", () => {
  render(<MemoryRouter initialEntries={["/campus/games?level=C1&day=17"]}><CampusGamesPage /></MemoryRouter>);
  expect(screen.getByRole("heading", { name: "Scham am Fluss" })).toBeVisible();
  fireEvent.change(screen.getByLabelText("Level"), { target: { value: "A2" } });
  fireEvent.change(screen.getByLabelText("Lesson"), { target: { value: "8" } });
  expect(screen.getByRole("heading", { name: "Eine Bestellung retten" })).toBeVisible();
});
