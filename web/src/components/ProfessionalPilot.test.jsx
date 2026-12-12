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

test("enriched IT lesson renders the workplace document, dialogue and grammar support without new tabs",()=>{
 const course=require("../../../functions/functionz/professionalContent.json").courses.find(c=>c.id==="it-de");
 render(<ProfessionalChapter uid="content-preview-user" course={course} chapterIndex={0} setChapterIndex={jest.fn()} production/>);
 expect(screen.getByRole("heading",{name:"IT-Service-Desk"})).toBeInTheDocument();
 expect(screen.getByRole("heading",{name:"Helpdesk · Ticket 218"})).toBeInTheDocument();
 expect(screen.getByRole("heading",{name:/Model conversation/})).toBeInTheDocument();
 fireEvent.click(screen.getByRole("button",{name:"Grammar",exact:true}));
 expect(screen.getAllByText("Sentence pattern:").length).toBeGreaterThan(0);
 expect(screen.getAllByText("Common mistake:").length).toBeGreaterThan(0);
 expect(screen.getAllByRole("button",{name:"Pronounce die Fehlermeldung"}).length).toBeGreaterThan(0);
 expect(screen.getByRole("navigation",{name:"Professional lesson sections"}).querySelectorAll("button")).toHaveLength(3);
});

test("Healthcare Day 1 exposes one combined AI assignment without mandatory grammar boxes",()=>{
 const course=require("../../../functions/functionz/professionalContent.json").courses.find(c=>c.id==="healthcare-de");
 render(<ProfessionalChapter embedded uid="healthcare-assessment-preview" course={course} chapterIndex={0} setChapterIndex={jest.fn()} previewMarkingRequest={jest.fn()}/>);
 fireEvent.click(screen.getByRole("button",{name:"Review & mark with AI"}));
 expect(screen.getByRole("heading",{name:"Aufnahmevermerk"})).toBeInTheDocument();
 expect(screen.queryByRole("region",{name:"Applied grammar"})).not.toBeInTheDocument();
 expect(screen.getByRole("button",{name:"Test AI marking (owner only)"})).toBeDisabled();
 expect(screen.getByText(/Five workplace responses/)).toBeInTheDocument();
 expect(screen.getByText(/Owner test: real AI feedback/)).toBeInTheDocument();
 fireEvent.click(screen.getByRole("button",{name:"Grammar",exact:true}));
 expect(screen.getByText("Optional applied grammar practice")).toBeInTheDocument();
});

test("complete workplace assignment submits one request without optional grammar answers",async()=>{
 const course=require("../../../functions/functionz/professionalContent.json").courses.find(c=>c.id==="healthcare-de");
 const ch=course.chapters[0],uid="complete-workplace";
 const answers=Object.fromEntries(ch.tasks.map(t=>[t.id,t.type==="speaking"?{turns:t.speaking.turns.map(turn=>({transcript:turn.hint,receipt:"a".repeat(64)}))}:t.model]));
 localStorage.setItem("falowen:professional-preview:v2:"+[uid,course.id,ch.id].map(encodeURIComponent).join(":"),JSON.stringify({answers}));
 const req=jest.fn().mockResolvedValue({result:{unitId:ch.id,score:80,passed:true,number:1,parts:[]}});
 render(<ProfessionalChapter embedded uid={uid} course={course} chapterIndex={0} setChapterIndex={jest.fn()} previewMarkingRequest={req}/>);
 fireEvent.click(screen.getByRole("button",{name:"Review & mark with AI"}));
 fireEvent.click(screen.getByRole("button",{name:"Test AI marking (owner only)"}));
 expect(req).toHaveBeenCalledTimes(1);
 expect(req).toHaveBeenCalledWith("/professional/preview-mark-chapter",{courseId:course.id,unitId:ch.id,answers,grammarAnswers:{}});
 expect(await screen.findByRole("heading",{name:"Preview passed"})).toBeInTheDocument();
});

test.each(require("../../../functions/functionz/professionalContent.json").courses.map(c=>[c.id,c]))(
 "%s restores paid work and sends a single complete chapter for marking",async(id,course)=>{
  const ch=course.chapters[2];
  const answers=Object.fromEntries(ch.tasks.map(t=>[t.id,t.type==="speaking"?{
   version:t.speaking.version||1,turns:t.speaking.turns.map(turn=>({transcript:turn.hint,receipt:"a".repeat(64)}))
  }:t.model]));
  const request=jest.fn(async path=>path.startsWith("/professional/draft/")?
   {revision:1,draft:{answers,reviewed:{},grammarAnswers:{},grammarReviewed:{}}}:
   {result:{unitId:ch.id,score:82,passed:true,number:1,parts:[]}});
  render(<ProfessionalChapter production embedded uid="sync-test" course={course} chapterIndex={2} setChapterIndex={jest.fn()} markingRequest={request} onMarked={jest.fn()}/>);
  await screen.findByText("Saved to your account");
  fireEvent.click(screen.getByRole("button",{name:"Review & mark with AI"}));
  expect(screen.getByLabelText("Your response in German")).toHaveValue(ch.tasks[4].model);
  fireEvent.click(screen.getByRole("button",{name:"Mark with AI"}));
  expect(request).toHaveBeenLastCalledWith("/professional/mark-chapter",{courseId:id,unitId:ch.id,answers,grammarAnswers:{}});
  expect(request).toHaveBeenCalledTimes(2);
  await screen.findByRole("button",{name:"Mark with AI"});
 });
