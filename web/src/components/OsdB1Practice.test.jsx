import React from "react";
import {render,screen,fireEvent} from "@testing-library/react";
import OsdRoom from "./OsdRoom";
import { MemoryRouter } from "react-router-dom";
jest.mock("../context/ExamContext", () => ({ useExam: () => ({ level: "B1" }) }));
jest.mock("../context/AuthContext", () => ({ useAuth: () => ({}) }));
jest.mock("./PersonalExamCountdown", () => () => null);
const room=(section,locked=false,uid="learner")=><MemoryRouter><OsdRoom key={uid + ":" + section} uid={uid} level="B1" section={section} locked={locked} idToken="test"/></MemoryRouter>;
beforeEach(()=>localStorage.clear());
test.each([["lesen","Lesen",5],["writing","Schreiben",3],["speaking","Sprechen",3]])("%s is independent with eight sets",async(section,label,parts)=>{
 const original=global.fetch;
 global.fetch=jest.fn(async(url,opts)=>{
   const data=JSON.parse(opts.body);
   return {ok:true,json:async()=>section==="lesen"?{expected:data.answers,correct:29,points:30}:{models:["Beispieltext","Zwei","Drei"]}};
 });
 try{
  const {rerender}=render(room(section));
  const start=screen.getAllByText(label+" starten");
  expect(start).toHaveLength(8);
  fireEvent.click(start[0]);
  for(let part=0;part<parts;part++){
    if(section==="lesen") screen.getAllByRole("combobox").forEach(el=>fireEvent.change(el,{target:{value:el.options[1].value}}));
    else if(section==="writing") fireEvent.change(screen.getByRole("textbox"),{target:{value:"Hallo Michael"}});
    else fireEvent.click(screen.getByRole("checkbox"));
    if(part<parts-1)fireEvent.click(screen.getByText("Weiter →"));
  }
  fireEvent.click(screen.getByText(/abschließen/));
  expect(await screen.findByText(section==="lesen"?/29 von 29/:/Beispieltext/)).toBeTruthy();
  expect(global.fetch).toHaveBeenCalledWith("/api/osd-b1/review",expect.anything());
  rerender(room("overview"));
  expect(screen.getByRole("heading",{name:"Your ÖSD B1 exam room"})).toBeInTheDocument();
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow","25");
  expect(screen.getByText("1/4")).toBeInTheDocument();
  rerender(room(section,false,"other"));
  expect(screen.queryByText(/Auswertung/)).toBeNull();
  rerender(room(section,true));
  expect(screen.queryByText(label+" starten")).toBeNull();
  rerender(room("mocks"));
  expect(screen.getByText("8 Modellsätze")).toBeTruthy();
 }finally{global.fetch=original}
});

test("B1 mock 1 progresses across three modules independently of individual work",async()=>{
 const original=global.fetch;
 global.fetch=jest.fn(async(_,opts)=>{
   const {section,answers}=JSON.parse(opts.body);
   return {ok:true,json:async()=>section==="mock-lesen"?{expected:answers,correct:29,points:30}:{models:["Text","Zwei","Drei"]}};
 });
 try{
  const {rerender}=render(room("mocks"));
  expect(screen.getAllByText("Lesen")).toHaveLength(8);
  fireEvent.click(screen.getAllByText("Lesen")[0]);
  for(let n=0;n<5;n++){
    screen.getAllByRole("combobox").forEach(el=>fireEvent.change(el,{target:{value:el.options[1].value}}));
    if(n<4)fireEvent.click(screen.getByText("Weiter →"));
  }
  fireEvent.click(screen.getByText(/Lesen abschließen/));
  fireEvent.click(await screen.findByText(/Weiter zu Schreiben/));
  for(const label of ["Schreiben","Sprechen"]){
    for(let n=0;n<3;n++){
      if(label==="Schreiben")fireEvent.change(screen.getByRole("textbox"),{target:{value:"Liebe Maria"}});
      else fireEvent.click(screen.getByRole("checkbox"));
      if(n<2)fireEvent.click(screen.getByText("Weiter →"));
    }
    fireEvent.click(screen.getByText(new RegExp(label+" abschließen")));
    if(label==="Schreiben")fireEvent.click(await screen.findByText(/Weiter zu Sprechen/));
  }
  expect(await screen.findByText(/Modellsatz abgeschlossen/)).toBeTruthy();
  expect(global.fetch.mock.calls.map(c=>JSON.parse(c[1].body).section)).toEqual(["mock-lesen","mock-writing","mock-speaking"]);
  rerender(room("lesen"));
  expect(screen.getAllByText("Lesen starten")).toHaveLength(8);
  rerender(room("mocks"));
  expect(screen.getByText(/MODELLSATZ 1 · ✓ Abgeschlossen/)).toBeTruthy();
  rerender(room("mocks",true));
  expect(screen.queryByText("8 Modellsätze")).toBeNull();
 } finally {global.fetch=original}
});

test("ÖSD exam file uses its own learner and level records and date", () => {
  localStorage.setItem("falowen:osd:B1:lesen:v1:learner", JSON.stringify({0:{result:{points:12}}}));
  const {rerender}=render(room("file"));
  expect(screen.getByRole("heading",{name:"B1 ÖSD practice history"})).toBeInTheDocument();
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow","25");
  expect(screen.getByText("1 reviewed practices · 1/4 skills practised")).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText("ÖSD B1 exam date"),{target:{value:"2027-01-15"}});
  expect(localStorage.getItem("falowen:osd:learner:B1:date")).toBe("2027-01-15");
  rerender(room("overview"));
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow","25");
  rerender(room("file",false,"other"));
  expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow","0");
  expect(screen.getByLabelText("ÖSD B1 exam date")).toHaveValue("");
});
