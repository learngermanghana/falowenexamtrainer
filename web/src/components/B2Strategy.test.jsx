import React from "react";
import {render,screen,fireEvent,within} from "@testing-library/react";
import DecisionWorld,{getDecisionWorld} from "./DecisionWorld";
import {strategyChallenge} from "./B2Strategy";
jest.mock("./GameListen",()=>()=>null);
test("strategy challenge depends on confirmed totals",()=>{
 const h=[["A",[1,2],"Folge"]];
 expect(strategyChallenge(["A","B"],[],[0,0])).toBeNull();
 expect(strategyChallenge(["A","B"],h,[3,-1]).kind).toBe("repair");
 expect(strategyChallenge(["A","B"],h,[3,1]).kind).toBe("tradeoff");
 expect(strategyChallenge(["A","B"],h,[2,2]).kind).toBe("test");
});
test("revising the last confirmed strategy restores totals and removes its challenge",()=>{
 const world=getDecisionWorld("B2:4");
 render(<DecisionWorld id="B2:4" storageKey="test"/>);
 fireEvent.click(screen.getByRole("button",{name:world.rounds[0].choices[0][0]}));
 fireEvent.click(screen.getByRole("button",{name:"Weiter"}));
 expect(screen.getByRole("meter",{name:"Entwicklung"})).toHaveAttribute("value","3");
 expect(screen.getByLabelText("Neue Verhandlungsbedingung")).toBeInTheDocument();
 fireEvent.click(screen.getByRole("button",{name:"Letzte Strategie überarbeiten"}));
 expect(screen.getByRole("meter",{name:"Entwicklung"})).toHaveAttribute("value","0");
 expect(screen.queryByLabelText("Neue Verhandlungsbedingung")).not.toBeInTheDocument();
});
