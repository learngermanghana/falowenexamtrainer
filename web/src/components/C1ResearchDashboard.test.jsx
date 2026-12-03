import React from "react";
import {render,screen,fireEvent,within} from "@testing-library/react";
import {C1ResearchDashboard,C1FocusedPresentation} from "./C1ResearchDashboard";
import {getDecisionWorld} from "../data/curriculumGameMetadata";
const world=getDecisionWorld("C1:3");
test("dashboard reflects annotations and relationships independently of grades",()=>{
 const props={world,history:[],annotations:{0:"evidence"},links:{0:"supports",1:"limits"},claim:"Meine These",response:null,kind:"media",done:false};
 const {rerender}=render(<C1ResearchDashboard {...props}/>);
 expect(screen.getByRole("progressbar",{name:"Auszüge eingeordnet"})).toHaveAttribute("aria-valuenow","1");
 expect(screen.getByRole("progressbar",{name:"Thesenbezüge"})).toHaveAttribute("aria-valuenow","2");
 expect(screen.getByText("Auszug 1")).toBeInTheDocument();
 rerender(<C1ResearchDashboard {...props} annotations={{}} links={{}}/>);
 expect(screen.getByRole("progressbar",{name:"Thesenbezüge"})).toHaveAttribute("aria-valuenow","0");
});
test("presentation mode shows one point at a time and closes on Escape",()=>{
 render(<C1FocusedPresentation world={world} history={[]} claim="Meine These" links={{}} response={null}/>);
 fireEvent.click(screen.getByRole("button",{name:"Präsentationsmodus starten"}));
 expect(screen.getByRole("heading",{name:"Einordnung"})).toBeInTheDocument();
 fireEvent.click(screen.getByRole("button",{name:"Nächster Punkt"}));
 expect(screen.getByRole("heading",{name:"These"})).toBeInTheDocument();
 expect(screen.getByText("Meine These")).toBeInTheDocument();
 fireEvent.keyDown(screen.getByRole("heading",{name:"These"}),{key:"Escape"});
 expect(screen.queryByRole("heading",{name:"These"})).not.toBeInTheDocument();
});
