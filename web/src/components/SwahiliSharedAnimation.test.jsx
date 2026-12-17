import React from "react";
import {render,screen,fireEvent,within} from "@testing-library/react";
import DecisionWorld from "./DecisionWorld";
import {getLocalVoice} from "./GameListen";
import {SWAHILI_LESSON_GAMES} from "../data/swahili/lessonGames";
import {SWAHILI_GAME_WORLDS} from "../data/swahili/gameWorlds";

test("Kiswahili speech never selects a German or remote voice",()=>{
 const german={lang:"de-DE",localService:true};
 const remote={lang:"sw-KE",localService:false};
 const local={lang:"sw-TZ",localService:true};
 expect(getLocalVoice([german,remote],"sw")).toBeNull();
 expect(getLocalVoice([german,remote,local],"sw")).toBe(local);
 expect(getLocalVoice([local,german],"de")).toBe(german);
});
const worlds=[...Object.entries(SWAHILI_LESSON_GAMES),...Object.entries(SWAHILI_GAME_WORLDS).map(([level,world])=>[level+":general",world])];
test.each(worlds.map(([id,world])=>[id,world]))("%s uses localized scene and unchanged choice consequence",(id,world)=>{
 const {container}=render(<DecisionWorld id={id} language="sw" world={world}/>);
 expect(container.querySelector(".advanced-game-scene")).toHaveAttribute("data-phase","ready");
 expect(screen.getByText("Hatua ya sasa")).toBeInTheDocument();
 const choice=world.rounds[0].choices[0];
 fireEvent.click(screen.getByRole("button",{name:choice[0]}));
 expect(container.querySelector(".advanced-game-scene")).toHaveAttribute("data-phase","selected");
 expect(within(screen.getByRole("status",{name:"Matokeo ya uamuzi wako"})).getByText(choice[2])).toBeInTheDocument();
 expect(container.querySelector("[data-story-outcome=dialogue]")).toHaveTextContent(choice[2]);
 expect(container.querySelector(".game-npc-dialogue[data-reply=true] p")).toHaveAttribute("lang","sw");
});
