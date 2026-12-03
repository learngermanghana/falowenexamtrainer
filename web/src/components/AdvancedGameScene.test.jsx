import React from "react";
import {render,screen} from "@testing-library/react";
import AdvancedGameScene,{sceneMotion} from "./AdvancedGameScene";
test("A2 selection carries an item while advanced choices remain neutral",()=>{
 expect(sceneMotion({level:"A2",phase:"selected"}).action).toBe("pickup");
 for(const level of ["B1","B2","C1"]){
  expect(sceneMotion({level,phase:"selected"})).toMatchObject({expression:"neutral",gesture:"deliver"});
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
