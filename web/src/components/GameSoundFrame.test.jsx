import React from "react";
import {render,fireEvent,screen} from "@testing-library/react";
import GameSoundFrame from "./GameSoundFrame";
import {playAnswer,setMuted,getSoundRevision} from "./gameAudio";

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

test("choice and evidence clicks emit one sound event without grading",()=>{
 setMuted(true);
 const {container}=render(<GameSoundFrame><div className="decision-options"><button>Choose</button></div><div className="c1-evidence-card"><button>Evidence</button></div></GameSoundFrame>);
 const before=getSoundRevision();
 fireEvent.click(screen.getByRole("button",{name:"Choose"}));
 fireEvent.click(screen.getByRole("button",{name:"Evidence"}));
 expect(getSoundRevision()).toBe(before+2);
 expect(container.querySelector("[data-game-audio]")).not.toHaveAttribute("data-game-reaction");
});
test("expanded view preserves mounted game and closes with Escape",()=>{
 const {container}=render(<GameSoundFrame><input aria-label="Game draft" defaultValue=""/></GameSoundFrame>);
 fireEvent.change(screen.getByLabelText("Game draft"),{target:{value:"Mein Plan"}});
 fireEvent.click(screen.getByRole("button",{name:"Großansicht"}));
 expect(screen.getByRole("dialog",{name:"Spielansicht"})).toBeInTheDocument();
 fireEvent.keyDown(document,{key:"Escape"});
 expect(container.querySelector("[data-game-audio]")).not.toHaveAttribute("data-game-focus");
 expect(screen.getByLabelText("Game draft")).toHaveValue("Mein Plan");
});
