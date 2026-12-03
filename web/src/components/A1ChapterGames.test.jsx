import React from "react";
import {render,screen,fireEvent} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import A1ChapterGames from "./A1ChapterGames";
function TestChapterHub({initialChapter}){const {user}=useAuth();return <A1ChapterGames key={user.uid} storageKey={"falowen:city:v1:"+user.uid+":a1-chapters:v1"} character="kwame" initialChapter={initialChapter} onExplore={()=>{}}/>;}
import {useAuth} from "../context/AuthContext";
jest.mock("../context/AuthContext",()=>({useAuth:jest.fn()}));
beforeEach(()=>{localStorage.clear();useAuth.mockReturnValue({user:{uid:"one"},studentProfile:{level:"A1"}});});
const mount=()=>render(<MemoryRouter><TestChapterHub/></MemoryRouter>);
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
 click(/All A1 chapters/);
 expect(screen.getByRole("button",{name:"Day 16 · Kapitel 9: Nein, danke!"})).toBeInTheDocument();
 expect(screen.getByRole("button",{name:"Day 16 · Kapitel 10: Essen bestellen"})).toBeInTheDocument();
});
test("room clues and parcel deliveries advance by interacting with their scenes", () => {
 mount();
 click("Day 4 · Kapitel 2: Zahlenjagd");
 click("Door 72");
 expect(screen.getByRole("button",{name:"Door 72"})).toHaveAttribute("data-missed","true");
 expect(screen.getByRole("status")).toHaveTextContent("ones before und");
 click("Door 27");
 expect(screen.getByRole("button",{name:"Door 27"})).toHaveAttribute("data-delivered","true");
 click("Next round");
 expect(screen.getByText("Hausnummer zweiundvierzig")).toBeInTheDocument();
 click("Door 42");
 click("Next round");
 click("Door 15");
 click("Finish game");

 click(/All A1 chapters/);
 click("Day 10 · Kapitel 6: Farben im Zimmer");
 click("Buch, grün");
 expect(screen.getByRole("status")).toHaveTextContent("object and its colour");
 click("Lampe, rot");
 expect(screen.getByRole("button", { name: "Lampe, rot" })).toHaveAttribute("data-found", "true");
 click("Next round");
 click("Buch, grün");
 click("Next round");
 click("Tasche, blau");
 click("Finish game");
 expect(screen.getByText("2 / 23 chapter missions completed")).toBeInTheDocument();
});

test("Café Counter takes orders through drag and tap", () => {
 render(<MemoryRouter initialEntries={["/campus/games?chapter=A1-10"]}><TestChapterHub initialChapter="A1-10" /></MemoryRouter>);
 click("Brot");
 expect(screen.getByRole("status")).toHaveTextContent("not on this order");
 const transfer = { setData: jest.fn(), getData: jest.fn(() => transfer.setData.mock.calls[0][1]) };
 fireEvent.dragStart(screen.getByRole("button", { name:"Wasser" }), { dataTransfer: transfer });
 fireEvent.drop(screen.getByLabelText("Order tray"), { dataTransfer: transfer });
 expect(screen.getByLabelText("Wasser")).toHaveAttribute("data-filled","true");
 click("Tee");
 click("Next round");
 click("Pizza");
 click("Wasser");
 click("Next round");
 click("Rechnung");
 click("Finish game");
 expect(screen.getByText("1 / 23 chapter missions completed")).toBeInTheDocument();
});

test("oral self-practice is available", () => {
 mount();
 click("Day 15 · Kapitel 4.7: Sprechstudio");
 click("Show example answer");expect(screen.getByText(/Ich heiße Lukas/)).toBeInTheDocument();
 click("I practised · Continue");expect(screen.getByText(/Challenge 2 \/ 3/)).toBeInTheDocument();
});
test("chapter progress is account-scoped",()=>{
 localStorage.setItem("falowen:city:v1:one:a1-chapters:v1",JSON.stringify({"A1-0.1":{next:3,best:true}}));
 const view=mount();expect(screen.getByText("1 / 23 chapter missions completed")).toBeInTheDocument();
 useAuth.mockReturnValue({user:{uid:"two"},studentProfile:{level:"A1"}});
 view.rerender(<MemoryRouter><TestChapterHub/></MemoryRouter>);
 expect(screen.getByText("0 / 23 chapter missions completed")).toBeInTheDocument();
});

test("Kasus-Werkstatt advances the dog with drag and tap and resumes the walk", () => {
 const open = () => render(<MemoryRouter initialEntries={["/campus/games?chapter=A1-5"]}><TestChapterHub initialChapter="A1-5" /></MemoryRouter>);
 const view = open();
 expect(screen.getByRole("img", { name: "Dog at the Gate" })).toBeInTheDocument();
 click("Den");
 expect(screen.getByRole("status")).toHaveTextContent("The dog is the subject");
 const transfer = { setData: jest.fn(), getData: jest.fn(() => transfer.setData.mock.calls[0][1]) };
 fireEvent.dragStart(screen.getByRole("button", { name: "Der" }), { dataTransfer: transfer });
 fireEvent.drop(view.container.querySelector(".kasus-sentence"), { dataTransfer: transfer });
 expect(screen.getByRole("img", { name: "Dog at the Pond" })).toBeInTheDocument();
 click("Next checkpoint");
 view.unmount();
 open();
 expect(screen.getByText("Checkpoint 2")).toBeInTheDocument();
 click("den");
 expect(screen.getByRole("img", { name: "Dog at the Woods" })).toBeInTheDocument();
 click("Next checkpoint");
 click("Hund.");
 expect(screen.getByRole("status")).toHaveTextContent("Start with Ich habe");
 for (const word of ["Ich", "habe", "einen", "Hund."]) click(word);
 click("Finish the walk");
 expect(screen.getByRole("img", { name: "Dog at the Finish" })).toBeInTheDocument();
 expect(screen.getByText("1 / 23 chapter missions completed")).toBeInTheDocument();
 click("Play chapter again");
 expect(screen.getByRole("img", { name: "Dog at the Gate" })).toBeInTheDocument();
 expect(screen.getByText("1 / 23 chapter missions completed")).toBeInTheDocument();
});
