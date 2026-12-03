import React from "react";
import {render,screen,fireEvent} from "@testing-library/react";
import {branchFor,B1Branch,B1AdventureReflection} from "./B1Branch";
jest.mock("./GameListen",()=>()=>null);
test("confirmed choice determines conversation path including ties",()=>{
 const labels=["Ruhe","Fairness","Gemeinschaft"];
 expect(branchFor(labels,null)).toBeNull();
 expect(branchFor(labels,["A",[3,-1,0],""])).toMatchObject({kind:"repair"});
 expect(branchFor(labels,["B",[3,1,1],""])).toMatchObject({kind:"negotiate"});
 expect(branchFor(labels,["C",[2,2,3],""])).toMatchObject({kind:"develop"});
});
test("branch answer can be changed and is reflected in final oral practice",()=>{
 const branch=branchFor(["Ruhe","Fairness"],["A",[3,0],""]);
 const choose=jest.fn();
 const {rerender}=render(<B1Branch branch={branch} answer={null} onChoose={choose}/>);
 fireEvent.click(screen.getByRole("button",{name:branch.options[1]}));
 expect(choose).toHaveBeenCalledWith(1);
 rerender(<B1Branch branch={branch} answer={1} onChoose={choose}/>);
 expect(screen.getByText(branch.replies[1])).toBeInTheDocument();
 rerender(<B1AdventureReflection history={[["A",[3,0],""]]} branches={[branch.replies[1]]}/>);
 expect(screen.getByText(branch.replies[1])).toBeInTheDocument();
});
