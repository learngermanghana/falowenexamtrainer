import React from "react";
import {render,screen,fireEvent} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import ProfessionalWorkspace from "./ProfessionalWorkspace";
const course={id:"healthcare-de",title:"Deutsch im Gesundheitswesen",level:"B1–B2",syllabus:["Aufnahme"],chapters:[{id:"c1",title:"Aufnahme",vocabulary:[["die Aufnahme","admission"]],tasks:[{id:"t"}]}],finalAssessment:{id:"final",title:"Final",description:"Practice",sections:[{id:"w",label:"Writing",task:{id:"w",type:"text"}}]}};
const stub=()=>null;
beforeEach(()=>localStorage.clear());
function open(preview=false){render(<MemoryRouter><ProfessionalWorkspace uid="u" course={course} preview={preview} ChapterComponent={stub} TaskComponent={stub} GrammarComponent={stub}/></MemoryRouter>);}
test("home displays actual progress and dictionary search, no Exams Room",()=>{open();expect(screen.getByText("0 of 1 chapters reviewed")).toBeInTheDocument();expect(screen.queryByText("Exams Room")).not.toBeInTheDocument();fireEvent.click(screen.getByRole("button",{name:"Dictionary",exact:true}));fireEvent.change(screen.getByRole("searchbox"),{target:{value:"admission"}});expect(screen.getByText("die Aufnahme")).toBeInTheDocument();fireEvent.change(screen.getByRole("searchbox"),{target:{value:"nothing"}});expect(screen.getByText("No matching vocabulary.")).toBeInTheDocument();});
test("paid learner cannot open final assessment before chapter review",()=>{open();fireEvent.click(screen.getByRole("button",{name:"Final Assessment",exact:true}));expect(screen.getByText(/Review all chapter tasks first/)).toBeInTheDocument();});
test("owner can inspect final assessment before completion",()=>{open(true);fireEvent.click(screen.getByRole("button",{name:"Final Assessment",exact:true}));expect(screen.getByText(/assessment completion gate bypassed/)).toBeInTheDocument();});
