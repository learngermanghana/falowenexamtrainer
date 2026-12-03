import React from "react";
import {render,screen} from "@testing-library/react";
import {B1Roleplay,B1Outcome,outcomeProfile} from "./B1Roleplay";
jest.mock("./GameListen",()=>()=>null);
test("roles react to simulated consequences and reset when choice is reconsidered",()=>{
 const props={id:"B1:21",labels:["Ruhe","Fairness","Gemeinschaft"]};
 const {container,rerender}=render(<B1Roleplay {...props}/>);
 expect(container.querySelectorAll('[data-delta="pending"]')).toHaveLength(2);
 rerender(<B1Roleplay {...props} selected={["Option",[2,-1,0],"Folge"]}/>);
 expect(container.querySelectorAll('[data-delta="1"]')).toHaveLength(1);
 expect(container.querySelectorAll('[data-delta="-1"]')).toHaveLength(1);
 expect(screen.getByText("Ein Kompromiss?")).toBeInTheDocument();
 rerender(<B1Roleplay {...props}/>);
 expect(screen.queryByText("Ein Kompromiss?")).not.toBeInTheDocument();
});
test("ending reflects actual totals including ties and negative values",()=>{
 const labels=["Ruhe","Fairness","Gemeinschaft"];
 expect(outcomeProfile(labels,[2,2,1]).balanced).toBe(true);
 expect(outcomeProfile(labels,[3,-2,3])).toEqual({balanced:false,highest:["Ruhe","Gemeinschaft"],lowest:["Fairness"]});
 const {container,rerender}=render(<B1Outcome labels={labels} totals={[3,-2,3]}/>);
 expect(container.querySelector(".b1-outcome")).toHaveAttribute("data-ending","priority");
 rerender(<B1Outcome labels={labels} totals={[0,0,0]}/>);
 expect(container.querySelector(".b1-outcome")).toHaveAttribute("data-ending","balanced");
});
