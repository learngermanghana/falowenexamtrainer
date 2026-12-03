import React from "react";
import {render,screen,fireEvent} from "@testing-library/react";
import SwahiliA1Immersive from "./SwahiliA1Immersive";
import {A1_IMMERSIVE_SW} from "../data/swahili/immersiveA1";
import {readCheckpoint,writeCheckpoint,validVisual,validMarket} from "../data/swahili/gameCheckpoint";
import {marketTotal} from "./SwahiliMarketGame";
import {readGameStars} from "../data/gameRewards";
jest.mock("./GameListen",()=>()=>null);
jest.mock("./gameAudio",()=>({playAnswer:jest.fn(),playAdvance:jest.fn()}));
beforeEach(()=>localStorage.clear());
test("all twenty optional lessons have playable mission definitions",()=>{
 expect(Object.keys(A1_IMMERSIVE_SW).map(Number).sort((a,b)=>a-b)).toEqual(Array.from({length:20},(_,i)=>i+1));
 for(const mission of Object.values(A1_IMMERSIVE_SW)){
  if(mission.mode==="market"){expect(marketTotal(mission.products,mission.target)).toBeLessThanOrEqual(mission.budget);continue;}
  expect(mission.steps.length).toBeGreaterThan(1);
  for(const step of mission.steps)if(step.options)expect(step.options.filter(o=>o.id===step.expected)).toHaveLength(1);
 }
});
test("reopens a solved round without duplicating answers, and isolates accounts",()=>{
 const {unmount}=render(<SwahiliA1Immersive day={2} uid="learner-a"/>);
 fireEvent.click(screen.getByRole("button",{name:"Nzuri, asante."}));
 unmount();
 const {unmount:close}=render(<SwahiliA1Immersive day={2} uid="learner-a"/>);
 expect(screen.getByRole("button",{name:"Endelea"})).toBeEnabled();
 fireEvent.click(screen.getByRole("button",{name:"Endelea"}));
 expect(screen.getByText("Hatua 2 / 3")).toBeInTheDocument();
 close();
 render(<SwahiliA1Immersive day={2} uid="learner-b"/>);
 expect(screen.getByText("Hatua 1 / 3")).toBeInTheDocument();
});
test("invalid checkpoints are discarded",()=>{
 const mission=A1_IMMERSIVE_SW[2];
 writeCheckpoint("u",2,{index:1,items:[],errors:0});
 expect(readCheckpoint("u",2,v=>validVisual(v,mission))).toBeNull();
 expect(validMarket({phase:"pay",quantities:{orange:1},discount:500,errors:0},A1_IMMERSIVE_SW[10])).toBe(false);
});
test("adjustable clock accepts the correct Swahili time",()=>{
 render(<SwahiliA1Immersive day={13} uid="u"/>);
 fireEvent.change(screen.getByLabelText("Saa (00–23)"),{target:{value:"8"}});
 fireEvent.click(screen.getByRole("button",{name:"Kagua saa"}));
 expect(screen.getByRole("button",{name:"Endelea"})).toBeEnabled();
});
test("market resumes a basket, validates checkout and saves completion",()=>{
 const m=A1_IMMERSIVE_SW[10];
 const {unmount}=render(<SwahiliA1Immersive day={10} uid="u"/>);
 fireEvent.click(screen.getByRole("button",{name:"Ongeza machungwa"}));
 unmount();
 const {unmount:close}=render(<SwahiliA1Immersive day={10} uid="u"/>);
 expect(screen.getByLabelText("Idadi ya machungwa")).toHaveTextContent("1");
 for(const p of m.products){for(let i=(p.id==="orange"?1:0);i<m.target[p.id];i++)fireEvent.click(screen.getByRole("button",{name:"Ongeza "+p.label}));}
 fireEvent.click(screen.getByRole("button",{name:"Kagua kikapu"}));
 fireEvent.click(screen.getByRole("button",{name:"Unaweza kupunguza bei kidogo, tafadhali?"}));
 close();
 render(<SwahiliA1Immersive day={10} uid="u"/>);
 fireEvent.change(screen.getByLabelText("Andika kiasi cha kulipa (TSh)"),{target:{value:"7500"}});
 fireEvent.click(screen.getByRole("button",{name:"Lipa"}));
 expect(screen.getByText("Hongera! Umelipa.")).toBeInTheDocument();
 expect(readGameStars("falowen:swahili-games:v1:u","A1:swahili:10")).toBe(3);
});
