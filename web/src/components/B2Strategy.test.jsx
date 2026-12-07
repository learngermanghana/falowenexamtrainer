import React from "react";
import {render,screen,fireEvent,within} from "@testing-library/react";
import DecisionWorld,{getDecisionWorld} from "./DecisionWorld";
import {strategyChallenge,B2Dashboard} from "./B2Strategy";
jest.mock("./GameListen",()=>()=>null);
test("strategy challenge depends on confirmed totals",()=>{
 const h=[["A",[1,2],"Folge"]];
 expect(strategyChallenge(["A","B"],[],[0,0])).toBeNull();
 expect(strategyChallenge(["A","B"],h,[3,-1]).kind).toBe("repair");
 expect(strategyChallenge(["A","B"],h,[3,1]).kind).toBe("tradeoff");
 expect(strategyChallenge(["A","B"],h,[2,2]).kind).toBe("test");
});
test("B2 decisions use a single confirmation action without strategy worksheets",()=>{
 const world=getDecisionWorld("B2:4");
 const {container}=render(<DecisionWorld id="B2:4" storageKey="test"/>);
 expect(container.querySelector("details,textarea,input,select")).toBeNull();
 fireEvent.click(screen.getByRole("button",{name:world.rounds[0].choices[0][0]}));
 fireEvent.click(screen.getByRole("button",{name:"Antwort bestätigen"}));
 expect(screen.getByRole("status",{name:"Folge deiner Entscheidung"})).toBeVisible();
 expect(container.querySelectorAll("button")).toHaveLength(1);
 fireEvent.click(screen.getByRole("button",{name:"Weiter"}));
 expect(screen.getByText("Seite 2/4")).toBeVisible();
});

test("dashboard preview does not confirm a round",()=>{
 const world=getDecisionWorld("B2:4"),choice=world.rounds[0].choices[0];
 const {container,rerender}=render(<B2Dashboard labels={world.labels} confirmed={[0,0,0]} preview={choice[1]} history={[]} rounds={world.rounds} kind="office" done={false}/>);
 expect(container.querySelectorAll('[data-state="confirmed"]')).toHaveLength(0);
 expect(container.querySelector(".b2-dashboard-preview").style.width).not.toBe("0%");
 rerender(<B2Dashboard labels={world.labels} confirmed={choice[1]} preview={choice[1]} history={[choice]} rounds={world.rounds} kind="office" done={false}/>);
 expect(container.querySelectorAll('[data-state="confirmed"]')).toHaveLength(1);
 expect(container.querySelector(".b2-dashboard-preview").style.width).toBe("0%");
});
