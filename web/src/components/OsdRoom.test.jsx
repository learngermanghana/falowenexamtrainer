import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import OsdRoom from "./OsdRoom";

test("practice stays with the learner and level", () => {
  const room = (uid, level, locked = false) => (
    <OsdRoom uid={uid} level={level} section="horen" locked={locked} />
  );
  const { rerender } = render(room("a", "B1"));
  expect(screen.queryByText("Im Stadtteil")).toBeNull();
  fireEvent.click(screen.getByRole("checkbox"));
  for (const args of [
    ["b", "B1"],
    ["a", "B2"],
  ]) {
    rerender(room(...args));
    expect(screen.getByRole("checkbox").checked).toBe(false);
  }
  rerender(room("a", "B1", true));
  expect(screen.queryByRole("checkbox")).toBeNull();
  expect(screen.queryByText("Im Stadtteil")).toBeNull();
  rerender(room("a", "B1"));
  expect(screen.getByRole("checkbox").checked).toBe(true);
});

test("A1 mock 2 completes after three sections, persists and isolates learners",async()=>{
 const original=global.fetch;
 global.fetch=jest.fn(async(_,opts)=>{
  const {section,answers}=JSON.parse(opts.body);
  return {ok:true,json:async()=>({lesen:{expected:answers,points:30},writing:{form:["Ricardo"],example:"Liebe Rafaela"},speaking:{pic:"Restaurant",dialog:"Bitte"}}[section])};
 });
 try {
 const room=uid=><OsdRoom key={uid} uid={uid} level="A1" section="mocks"/>;
 const {rerender}=render(room("alice"));
 expect(screen.getAllByText("Hören")).toHaveLength(1);
 expect(screen.getAllByText("Lesen")).toHaveLength(8);
 fireEvent.click(screen.getAllByText("Lesen")[1]);
 const selectors=screen.getAllByRole("combobox");
 expect(selectors).toHaveLength(16);
 selectors.forEach(el=>fireEvent.change(el,{target:{value:el.options[1].value}}));
 fireEvent.click(screen.getByText(/Lesen abschließen/));
 fireEvent.click(await screen.findByText(/Weiter zu Schreiben/));
 expect(screen.queryByText("Liebe Rafaela")).toBeNull();
 screen.getAllByRole("textbox").forEach(el=>fireEvent.change(el,{target:{value:"Beispiel"}}));
 fireEvent.click(screen.getByText(/Schreiben abschließen/));
 fireEvent.click(await screen.findByText(/Weiter zu Sprechen/));
 expect(screen.getByRole("img")).toBeTruthy();
 screen.getAllByRole("checkbox").forEach(el=>fireEvent.click(el));
 fireEvent.click(screen.getByText(/Sprechen abschließen/));
 expect(await screen.findByText(/Modellsatz abgeschlossen/)).toBeTruthy();
 rerender(room("bob"));
 expect(screen.getByText(/0 von 8/)).toBeTruthy();
 rerender(room("alice"));
 expect(screen.getByText(/1 von 8/)).toBeTruthy();
 }finally{global.fetch=original}
});

test("the Reading tab runs a standalone test without affecting full mocks",async()=>{
 const original=global.fetch;
 global.fetch=jest.fn(async(_,opts)=>{
  const {answers,section}=JSON.parse(opts.body);
  if(section!=="reading-only")throw new Error(section);
  return {ok:true,json:async()=>({expected:answers,points:30})};
 });
 try{
 const room=section=><OsdRoom key={section} uid="reader" level="A1" section={section}/>;
 const {rerender}=render(room("lesen"));
 expect(screen.getByText("Alltag & Freizeit")).toBeTruthy();
 fireEvent.click(screen.getAllByText("Lesen")[0]);
 const fields=screen.getAllByRole("combobox");
 expect(fields).toHaveLength(16);
 expect(fields[15].options.length).toBe(6);
 fields.forEach(el=>fireEvent.change(el,{target:{value:el.options[1].value}}));
 fireEvent.click(screen.getByText(/Lesen abschließen/));
 expect(await screen.findByText(/Lesetest abgeschlossen/)).toBeTruthy();
 expect(screen.queryByText(/Weiter zu Schreiben/)).toBeNull();
 rerender(room("mocks"));
 expect(screen.getByText(/0 von 8/)).toBeTruthy();
 expect(screen.queryByText("Alltag & Freizeit")).toBeNull();
 rerender(room("lesen"));
 expect(screen.getByText(/1 von 8 Lesetests/)).toBeTruthy();
 }finally{global.fetch=original}
});
