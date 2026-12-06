import React from "react";
import {render,screen,fireEvent} from "@testing-library/react";
import {ProfessionalChapter} from "./ProfessionalPilot";
const chapter={id:"test",title:"Test chapter",lecture:{title:"Test lecture",url:"",notes:["Lecture notes"]},grammar:[],vocabulary:[],tasks:[{id:"task",type:"text",title:"Write",instruction:"Write an answer",model:"Guten Tag",checklist:[],grammar:{title:"Practice",items:[{prompt:"Complete",accepted:["Hallo"]}]}}]};
test("professional chapter opens in Lecture and has exactly three sections",()=>{
 render(<ProfessionalChapter uid="test-user" course={{id:"test-course",title:"Test course",level:"B1",syllabus:["Test chapter"],chapters:[chapter]}} chapterIndex={0} setChapterIndex={jest.fn()} production/>);
 const nav=screen.getByRole("navigation",{name:"Professional lesson sections"});
 expect(Array.from(nav.querySelectorAll("button")).map(button=>button.textContent)).toEqual(["Lecture","Grammar","Task"]);
 expect(screen.getByRole("button",{name:"Lecture"})).toHaveAttribute("aria-pressed","true");
 expect(screen.getByText("Lecture notes")).toBeInTheDocument();
 fireEvent.click(screen.getByRole("button",{name:"Grammar"}));
 expect(screen.getByText("Professional vocabulary")).toBeInTheDocument();
 fireEvent.click(screen.getByRole("button",{name:"Task"}));
 expect(screen.getByText("Write an answer")).toBeInTheDocument();
});
