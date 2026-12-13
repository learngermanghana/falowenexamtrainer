import React from "react";
import {render,screen,fireEvent} from "@testing-library/react";
import OsdRoom from "./OsdRoom";
const room=(section,locked=false,uid="learner")=><OsdRoom uid={uid} level="B1" section={section} locked={locked} idToken="test"/>;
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
  expect(screen.getByText(/1\/4 skills/)).toBeTruthy();
  rerender(room(section,false,"other"));
  expect(screen.queryByText(/Auswertung/)).toBeNull();
  rerender(room(section,true));
  expect(screen.queryByText(label+" starten")).toBeNull();
  rerender(room("mocks"));
  expect(screen.getByText("Official model exam")).toBeTruthy();
 }finally{global.fetch=original}
});
