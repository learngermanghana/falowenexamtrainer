import React from "react";
import {render,screen,fireEvent} from "@testing-library/react";
import OsdRoom from "./OsdRoom";

test("A2 runs four sections in mock 1 and separates practice, levels and trial access",async()=>{
 const previous=global.fetch;
 global.fetch=jest.fn(async(url,opts)=>{
  if(url.endsWith("/course-media/a2/osd-listening")){
   const {answers}=JSON.parse(opts.body);
   return {ok:true,json:async()=>({points:30,correct:answers.map(()=>true),items:answers.map(answer=>({answer}))})};
  }
  if(url!=="/api/osd-a2/review")throw new Error(url);
  const {section,answers}=JSON.parse(opts.body);
  return {ok:true,json:async()=>({lesen:{expected:answers,points:30},writing:{form:["Carlos"],example:"Liebe Frau Sommer"},speaking:{dialog:"Ich schlage vor …"}}[section])};
 });
 try{
 const room=(section,level="A2",locked=false)=><OsdRoom section={section} uid="a2-test" level={level} locked={locked}/>;
 const {rerender}=render(room("mocks"));
 expect(screen.getAllByText("Lesen")).toHaveLength(8);
 expect(screen.getAllByText("Hören")).toHaveLength(1);
 fireEvent.click(screen.getAllByText("Lesen")[0]);
 expect(screen.getByRole("timer")).toHaveTextContent("30:00");
 const selects=screen.getAllByRole("combobox");
 expect(selects).toHaveLength(10);
 selects.forEach(el=>fireEvent.change(el,{target:{value:el.options[1].value}}));
 const options=screen.getAllByRole("radio");
 expect(options).toHaveLength(15);
 options.filter((_,i)=>i%3===0).forEach(el=>fireEvent.click(el));
 fireEvent.click(screen.getByText(/Lesen abschließen/));
 fireEvent.click(await screen.findByText(/Weiter zu Hören/));
 fireEvent.click(screen.getAllByRole("checkbox")[0]);
 fireEvent.click(screen.getByText(/Weiter zu Aufgabe 2/));
 screen.getAllByRole("textbox").forEach(el=>fireEvent.change(el,{target:{value:"Text"}}));
 fireEvent.click(screen.getByText(/Weiter zu Aufgabe 3/));
 screen.getAllByRole("checkbox").filter((_,i)=>i%5===0).forEach(el=>fireEvent.click(el));
 fireEvent.click(screen.getByText(/Hören abschließen/));
 fireEvent.click(await screen.findByText(/Weiter zu Schreiben/));
 expect(screen.getByLabelText(/Ihre E-Mail .*40–50/)).toBeTruthy();
 screen.getAllByRole("textbox").forEach(el=>fireEvent.change(el,{target:{value:"Text"}}));
 fireEvent.click(screen.getByText(/Schreiben abschließen/));
 fireEvent.click(await screen.findByText(/Weiter zu Sprechen/));
 expect(screen.getByText(/Mein Arbeitsalltag/)).toBeTruthy();
 screen.getAllByRole("checkbox").forEach(el=>fireEvent.click(el));
 fireEvent.click(screen.getByText(/Sprechen abschließen/));
 expect(await screen.findByText(/Modellsatz abgeschlossen/)).toBeTruthy();
 rerender(room("lesen"));
 expect(screen.getByText(/0 von 8 Lesetests/)).toBeTruthy();
 rerender(room("mocks","A1"));
 expect(screen.getByText(/0 von 8 Modellsätzen/)).toBeTruthy();
 rerender(room("mocks","A2",true));
 expect(screen.queryByText(/Arbeit, Beruf/)).toBeNull();
 rerender(room("mocks"));
 expect(screen.getByText(/1 von 8 Modellsätzen/)).toBeTruthy();
 }finally{global.fetch=previous}
});
