import React from "react";
import {render,screen,fireEvent,within} from "@testing-library/react";
import {C1EvidenceLab,C1Presentation,expertQuestion} from "./C1AcademicLab";
import {getDecisionWorld} from "../data/curriculumGameMetadata";
jest.mock("./GameListen",()=>()=>null);
test("C1 evidence annotations can be selected and reflected in final presentation",()=>{
 const world=getDecisionWorld("C1:3"),annotate=jest.fn();
 const {rerender}=render(<C1EvidenceLab world={world} annotations={{}} onAnnotate={annotate}/>);
 fireEvent.click(within(screen.getByRole("group",{name:"Einordnung Auszug 1"})).getByRole("button",{name:"Angabe aus der Akte"}));
 expect(annotate).toHaveBeenCalledWith(0,"evidence");
 rerender(<C1Presentation world={world} history={[world.rounds[0].choices[0]]} annotations={{0:"evidence"}}/>);
 expect(screen.getByText("Akademische Abschlusspräsentation")).toBeInTheDocument();
 expect(screen.getByText(world.rounds[0].choices[0][0])).toBeInTheDocument();
});
test("expert question reflects tradeoffs without assigning language grades",()=>{
 expect(expertQuestion(["A","B"],["Wahl",[3,0],"Folge"])).toContain("B");
 expect(expertQuestion(["A","B"],["Wahl",[2,2],"Folge"])).toContain("Einschränkung");
});
