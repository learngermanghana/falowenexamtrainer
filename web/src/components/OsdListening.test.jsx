import React from "react";
import {render,screen,fireEvent,waitFor} from "@testing-library/react";
import OsdRoom from "./OsdRoom";

test("standalone and mock 1 share all three parts but keep independent results",async()=>{
 const original=global.fetch;
 const calls=[];
 global.fetch=jest.fn(async(_,opts)=>{
  const body=JSON.parse(opts.body);
  calls.push(body);
  return {ok:true,json:async()=>body.action==="audio"?{url:"https://example.org/test.mp3"}:
    {points:30,correct:Array(15).fill(true),items:Array(15).fill({answer:"0",evidence:"Text"})}};
 });
 try {
 const room=section=><OsdRoom section={section} key={section} level="A1" uid="audio" idToken="test"/>;
 const {rerender}=render(room("horen"));
 const click=text=>fireEvent.click(screen.getByText(text));
 click("Hören");
 for(let part=1;part<=3;part++){
  click(/Audio starten/);
  await waitFor(()=>expect(screen.getByLabelText("Aufgabe "+part).src).toContain("test.mp3"));
  if(part===2)screen.getAllByRole("textbox").forEach(el=>fireEvent.change(el,{target:{value:"Text"}}));
  else screen.getAllByRole("radio").filter((_,i)=>i%3===0).forEach(el=>fireEvent.click(el));
  if(part<3)click(/Weiter zu Aufgabe/);
 }
 click(/Hören abschließen/);
 expect(await screen.findByText(/Hörübung abgeschlossen/)).toBeTruthy();
 expect(calls.map(c=>c.part)).toEqual([1,2,3,undefined]);
 expect(calls[3].answers).toHaveLength(15);
 rerender(room("mocks"));
 expect(screen.getByText(/MODELLSATZ 1 · 0 \/ 4/)).toBeTruthy();
 expect(screen.getByText(/MODELLSATZ 2 · 0 \/ 3/)).toBeTruthy();
 click("Hören");
 expect(screen.getByText("Alltag in der Stadt")).toBeTruthy();
 expect(screen.getAllByRole("radio").every(el=>!el.checked)).toBe(true);
 }finally{global.fetch=original}
});

test("A2 practice plays the three A2 tracks and keeps selections separate from mock 1",async()=>{
 const original=global.fetch;
 const calls=[];
 global.fetch=jest.fn(async(url,opts)=>{
  calls.push([url,JSON.parse(opts.body).part]);
  return {ok:true,json:async()=>({url:"https://example.org/test.mp3"})};
 });
 try {
  const room=section=><OsdRoom section={section} level="A2" uid="audio2" idToken="test"/>;
  const {rerender}=render(room("horen"));
  const click=text=>fireEvent.click(screen.getByText(text));
  click("Hören");
  fireEvent.click(screen.getAllByRole("checkbox")[0]);
  for(let part=1;part<=3;part++){
   click(/Audio starten/);
   await screen.findByLabelText("Aufgabe "+part);
   expect(calls[part-1]).toEqual([expect.stringMatching(/course-media\/a2\/osd-listening$/),part]);
   if(part<3) click(/Weiter zu Aufgabe/);
  }
  rerender(room("mocks"));
  expect(screen.getByText(/MODELLSATZ 2 · 0 \/ 3/)).toBeTruthy();
  click("Hören");
  expect(screen.getAllByRole("checkbox")[0]).not.toBeChecked();
  rerender(room("horen"));
  click(/Hören · Weiter/);
  expect(screen.getAllByRole("checkbox")[0]).toBeChecked();
 }finally{global.fetch=original}
});
