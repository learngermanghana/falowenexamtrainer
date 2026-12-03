import React from "react";
import {render,screen,fireEvent} from "@testing-library/react";
import {C1ResearchLab,C1NewFinding,C1ResearchSummary,hypotheticalFinding} from "./C1ResearchLab";
import {getDecisionWorld} from "../data/curriculumGameMetadata";
jest.mock("./GameListen",()=>()=>null);
test("chapter-specific hypothetical findings are distinct",()=>{
 expect(hypotheticalFinding("C1:3")).toContain("ohne die Reform");
 expect(hypotheticalFinding("C1:3")).not.toBe(hypotheticalFinding("C1:4"));
});
test("argument mapping and source checks are interactive",()=>{
 const world=getDecisionWorld("C1:3"),onLink=jest.fn(),onCheck=jest.fn();
 render(<C1ResearchLab world={world} claim="" links={{}} checks={{}} onClaim={()=>{}} onLink={onLink} onCheck={onCheck}/>);
 fireEvent.change(screen.getAllByLabelText("Beziehung zur These")[0],{target:{value:"limits"}});
 expect(onLink).toHaveBeenCalledWith(0,"limits");
 fireEvent.click(screen.getAllByLabelText("Methode und Datengrundlage")[0]);
 expect(onCheck).toHaveBeenCalledWith(0,"method");
});
test("new finding response appears in research summary",()=>{
 const world=getDecisionWorld("C1:3"),onResponse=jest.fn();
 const {rerender}=render(<C1NewFinding id="C1:3" response={null} onResponse={onResponse}/>);
 const button=screen.getByRole("button",{name:/Ich revidiere die These/});fireEvent.click(button);
 const response=onResponse.mock.calls[0][0];
 rerender(<C1ResearchSummary world={world} claim="Vorläufige These" links={{0:"limits"}} checks={{0:["method"]}} response={response}/>);
 expect(screen.getByText(/Ich revidiere die These/)).toBeInTheDocument();
 expect(screen.getByText("Schränkt meine These ein")).toBeInTheDocument();
});
