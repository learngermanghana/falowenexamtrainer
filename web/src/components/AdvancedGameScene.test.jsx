import React from "react";
import {render,screen} from "@testing-library/react";
import AdvancedGameScene,{sceneMotion} from "./AdvancedGameScene";
test("selection gestures match the scenario and preserve neutral decision feedback",()=>{
 expect(sceneMotion({kind:"shop",phase:"selected"})).toMatchObject({action:"pickup",gesture:"pickup"});
 expect(sceneMotion({kind:"media",phase:"selected"})).toMatchObject({expression:"neutral",gesture:"talk"});
});
test("a preview stays between consecutive stops even in long missions",()=>{
 for(let step=0;step<12;step++){
  const ready=sceneMotion({step,total:12}).position;
  const preview=sceneMotion({step,total:12,phase:"selected"}).position;
  expect(preview).toBeGreaterThan(ready);
  expect(preview).toBeLessThan(sceneMotion({step:step+1,total:12}).position);
 }
});
test("scene progress updates without replacing the shared actor position container",()=>{
 const {container,rerender}=render(<AdvancedGameScene step={0} total={3} location="Empfang"/>);
 const actor=container.querySelector(".game-motion-position");
 expect(actor).toHaveStyle({left:"15%"});
 rerender(<AdvancedGameScene step={3} total={3} phase="done" location="Ankunft"/>);
 expect(container.querySelector(".game-motion-position")).toBe(actor);
 expect(actor).toHaveStyle({left:"85%"});
 expect(screen.getByText("Ankunft")).toBeInTheDocument();
});
