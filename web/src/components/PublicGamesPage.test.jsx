import React from "react";
import {render,screen,fireEvent} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import PublicGamesPage from "./PublicGamesPage";
import {publicGamePages,gameCatalog,getPublicGamePage,gamePath} from "../data/publicGamePages";
import {A1_GAME_MISSIONS} from "../data/a1ChapterGames";
import {getTopicGame} from "../data/topicGames";
import {getSwahiliLessonGame} from "../data/swahili/lessonGames";
jest.mock("./PublicGamePlayer",()=>({__esModule:true,default:({game})=><p>Guest player: {game.slug}</p>}));
test("every public game maps to existing optional practice and has a unique canonical URL",()=>{
 expect(new Set(publicGamePages.map(p=>p.path)).size).toBe(publicGamePages.length);
 for(const game of gameCatalog){
  expect(getPublicGamePage(gamePath(game)).game).toEqual(game);
  expect(game.language==="kiswahili"?getSwahiliLessonGame(game.level.toUpperCase(),game.id):game.level==="a1"?A1_GAME_MISSIONS.find(m=>m.id===game.id):getTopicGame(game.level.toUpperCase(),game.id)).toBeTruthy();
 }
 expect(getPublicGamePage("/games/german/a1/unknown")).toBeUndefined();
});
test("public library and detail pages work without authentication",async()=>{
 const v=render(<MemoryRouter initialEntries={["/games"]}><PublicGamesPage/></MemoryRouter>);
 expect(screen.getByRole("heading",{level:1})).toHaveTextContent("Free German and Kiswahili");
 expect(screen.getByRole("link",{name:"German games"})).toHaveAttribute("href","/games/german");
 v.unmount();
 render(<MemoryRouter initialEntries={["/games/german/a1/supermarket"]}><PublicGamesPage/></MemoryRouter>);
 expect(screen.queryByText("Guest player: supermarket")).not.toBeInTheDocument();
 fireEvent.click(screen.getByRole("button",{name:"Start game"}));
 expect(await screen.findByText("Guest player: supermarket")).toBeVisible();
});
