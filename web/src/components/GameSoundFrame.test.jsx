import React from "react";
import {render,fireEvent,screen} from "@testing-library/react";
import GameSoundFrame from "./GameSoundFrame";
import {playAnswer,setMuted} from "./gameAudio";

afterEach(()=>setMuted(false));

test("muted answers still trigger repeated scene reactions",()=>{
  setMuted(true);
  const {container}=render(<GameSoundFrame><button onClick={()=>playAnswer(true)}>Answer</button><button onClick={()=>playAnswer(false)}>Retry</button></GameSoundFrame>);
  const frame=container.querySelector("[data-game-audio]");
  fireEvent.click(screen.getByRole("button",{name:"Answer"}));
  expect(frame).toHaveAttribute("data-game-reaction","success");
  const cycle=frame.getAttribute("data-game-reaction-cycle");
  fireEvent.click(screen.getByRole("button",{name:"Answer"}));
  expect(frame.getAttribute("data-game-reaction-cycle")).not.toBe(cycle);
  fireEvent.click(screen.getByRole("button",{name:"Answer"}));
  expect(frame.querySelector(".game-reaction")).toHaveTextContent("3×");
  fireEvent.click(screen.getByRole("button",{name:"Retry"}));
  expect(frame).toHaveAttribute("data-game-reaction","retry");
});
