import React from "react";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import SwahiliA1PracticeWorkbook from "./SwahiliA1PracticeWorkbook";
import { SWAHILI_A1_PRACTICE_UNITS } from "../data/swahili/a1PracticeUnits";
jest.mock("../context/AuthContext", () => ({ useAuth: () => ({ user: null, studentProfile: null }) }));
const lesson = SWAHILI_A1_PRACTICE_UNITS[15];
test.each(["lesen","hoeren"])("Day 15 %s uses five multiple-choice questions", view => {
  expect(lesson.contentVersion).toBe(2);
  const section = view === "lesen" ? lesson.reading : lesson.listening;
  expect(section.questions.map(q=>q.id)).toEqual([1,2,3,4,5].map(n=>"daily-v2-"+(view==="lesen"?"read":"listen")+"-"+n));
  section.questions.forEach(q=>expect(q).not.toHaveProperty("answer"));
  render(<MemoryRouter initialEntries={[`/campus/course/swahili/day-15?view=${view}&radio=done`]}><SwahiliA1PracticeWorkbook lesson={lesson} preview /></MemoryRouter>);
  expect(screen.getAllByRole("radio")).toHaveLength(15);
  if (view === "lesen") expect(screen.getByText("Mazoea ya Asha")).toBeTruthy();
  else {
    expect(screen.getByRole("button",{name:/Load audio/})).toBeTruthy();
    expect(lesson.listening.audioUrlEndpoint).toBe("/api/course-media/swahili/a1/day-15/audio-url");
    expect(screen.queryByText(/Teacher-led listening/)).toBeNull();
  }
});
