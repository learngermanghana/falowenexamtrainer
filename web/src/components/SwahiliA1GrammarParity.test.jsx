import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import MgahawaniGrammar from "./MgahawaniGrammar";
import { A1StudyGrammar } from "./SwahiliA1StudySupport";
import { A1_GRAMMAR_NOTES } from "../data/swahili/a1GrammarNotes";

jest.mock("./SwahiliDictionary", () => () => null);

test.each(Object.keys(A1_GRAMMAR_NOTES).map(Number))("Day %i renders every shared classroom grammar rule, model and answer reveal", day => {
 render(<A1StudyGrammar day={day} />);
 const region = screen.getByRole("region",{name:"Classroom grammar notes"});
 const headings=within(region).getAllByRole("heading",{level:3});
 expect(headings.map(el=>el.textContent)).toEqual(A1_GRAMMAR_NOTES[day].map(n=>n.title));
 for(const note of A1_GRAMMAR_NOTES[day]){
  expect(Array.from(region.querySelectorAll("p")).some(el=>el.textContent===note.rule)).toBe(true);
  expect(Array.from(region.querySelectorAll("strong")).some(el=>el.textContent===note.body.split("\n")[0])).toBe(true);
 }
 expect(region.querySelectorAll("details")).toHaveLength(A1_GRAMMAR_NOTES[day].length);
});

test("the actual Day 6 grammar accordion renders the same seven shared pages and source tables", () => {
 render(<MgahawaniGrammar />);
 const navigation=screen.getByRole("navigation",{name:"Lesson grammar topics"});
 const buttons=within(navigation).getAllByRole("button");
 expect(buttons).toHaveLength(7);
 for(const [index,note] of A1_GRAMMAR_NOTES[6].entries()){
  if(index>0)fireEvent.click(buttons[index]);
  const chapter=document.getElementById("mgahawani-grammar-"+note.reference.id);
  expect(chapter.open).toBe(true);
  expect(chapter.querySelector(".mgahawani-grammar__model").textContent).toBe(note.body);
  expect(chapter.textContent).toContain(note.rule);
  expect(chapter.textContent).toContain(note.english);
  expect(chapter.querySelector("table")).toBeTruthy();
 }
});
