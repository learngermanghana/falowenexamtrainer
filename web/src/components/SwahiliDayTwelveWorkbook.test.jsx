import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import SwahiliA1PracticeWorkbook from "./SwahiliA1PracticeWorkbook";
import { SWAHILI_A1_PRACTICE_UNITS } from "../data/swahili/a1PracticeUnits";
jest.mock("../context/AuthContext", () => ({ useAuth: () => ({ user: null, studentProfile: null }) }));
test.each([12,13])("Day %i has versioned calendar/routine exercises and recorded listening", day => {
 const lesson=SWAHILI_A1_PRACTICE_UNITS[day];
 expect(lesson.contentVersion).toBe(day === 13 ? 4 : 3);
 expect(lesson.reading.questions).toHaveLength(5);
 expect(lesson.listening.questions).toHaveLength(5);
 expect(lesson.listening.teacherLed).toBe(false);
 expect(lesson.listening.audioUrlEndpoint).toBe(`/api/course-media/swahili/a1/day-${day}/audio-url`);
 for(const section of [lesson.reading,lesson.listening]) for(const q of section.questions) expect(q).not.toHaveProperty("answer");
 render(<MemoryRouter initialEntries={[`/campus/course/swahili/day-${day}?view=hoeren&radio=done`]}><SwahiliA1PracticeWorkbook lesson={lesson} preview /></MemoryRouter>);
 expect(screen.getByRole('button', {name:/Load audio/})).toBeTruthy();
 expect(screen.queryByText(/Teacher-led listening/)).toBeNull();
 expect(screen.getAllByRole('radio')).toHaveLength(15);
});

test("Day 12 exposes the song lyrics and all seven optional questions from the workbook", async () => {
 const track = { id: "swahili-a1-day-12", title: "Angalia Kalenda", level: "A1", day: 12,
  language: "Swahili", coursebook: true, objectKey: "swahili/music/A1/day-12/Angalia Kalenda.mp3.mpeg",
  audioUrl: "https://www.falowen.app/api/music?track=swahili-a1-day-12" };
 const practiceQuestions = require("../../../server/data/swahili-a1-day-12-music-practice.json");
 const previousFetch = global.fetch;
 global.fetch = jest.fn(async url => ({ok:true, json:async () => {
  if (url.includes("swahili-catalog")) return { tracks: [track] };
  if (url.includes("music-lyrics")) return {objectKey:track.objectKey, lyrics:"Jumamosi, Jumapili,", cues:[{start:1,end:3,text:"Jumamosi, Jumapili,"}], practiceQuestions};
  return {};
 }}));
 try {
  render(<MemoryRouter initialEntries={["/campus/course/swahili/day-12?radio=done"]}>
   <SwahiliA1PracticeWorkbook lesson={SWAHILI_A1_PRACTICE_UNITS[12]} preview />
  </MemoryRouter>);
  const lecture = screen.getByTitle("Video ya AI · Siku, Miezi na Tarehe");
  expect(lecture.getAttribute("src")).toBe("https://www.youtube-nocookie.com/embed/xYwrJxRhVn8");
  expect(lecture.compareDocumentPosition(screen.getByRole("navigation", {name:"Somo la 12 workbook sections"})) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  fireEvent.click(screen.getByRole("button", {name:/Angalia Kalenda · Maneno ya wimbo na maswali/}));
  expect(screen.queryByTitle(/Falowen Radio:.*Siku, Miezi na Tarehe/)).toBeNull();
  expect(screen.queryByText("Sikiliza na ukamilishe taarifa hizi.")).toBeNull();
  const summary = await screen.findByText("Swahili lyrics · Soma pamoja");
  expect(summary.closest("details").open).toBe(true);
  const line = screen.getByText("Jumamosi, Jumapili,").closest("[data-lyric-pair]");
  const player = screen.getByLabelText("Play Angalia Kalenda", {selector:"audio"});
  player.currentTime = 2;
  fireEvent.timeUpdate(player);
  expect(line.getAttribute("aria-current")).toBe("true");
  const answers = screen.getAllByText("Onyesha jibu");
  expect(answers).toHaveLength(7);
  expect(answers.every(answer => !answer.closest("details").open)).toBe(true);
  expect(screen.queryByRole("button", {name:/Load audio/})).toBeNull();
 } finally {
  global.fetch = previousFetch;
 }
});

 test("Day 13 uses the revised routine reading and distinct question IDs",()=>{
 const lesson=SWAHILI_A1_PRACTICE_UNITS[13];
 expect(lesson.reading.title).toBe("Ratiba yangu ya kila siku");
 expect(lesson.reading.text).toContain("ninaenda chuo kikuu kwa basi");
 expect(lesson.reading.questions.map(q=>q.id)).toEqual([1,2,3,4,5].map(n=>"routine-v4-read-"+n));
 render(<MemoryRouter initialEntries={["/campus/course/swahili/day-13?view=lesen&radio=done"]}><SwahiliA1PracticeWorkbook lesson={lesson} preview /></MemoryRouter>);
 expect(screen.getByText("Ratiba yangu ya kila siku")).toBeTruthy();
 expect(screen.getAllByRole("radio")).toHaveLength(15);
 });

test("Day 13 opens the new song and its lyrics without loading the graded recording", async () => {
  const track = require("../../public/music/swahili-catalog.json").tracks.find(row => row.id === "swahili-a1-day-13");
  const pack = require("../../public/music/approved-recording-lyrics.json").recordings.find(row => row.trackId === track.id);
  const previousFetch = global.fetch;
  global.fetch = jest.fn(async url => ({ok:true, json:async () => {
    if (url.includes("swahili-catalog")) return { tracks: [track] };
    if (url.includes("music-lyrics")) return {...pack, cues:[]};
    return {};
  }}));
  try {
    render(<MemoryRouter initialEntries={["/campus/course/swahili/day-13?radio=done"]}>
      <SwahiliA1PracticeWorkbook lesson={SWAHILI_A1_PRACTICE_UNITS[13]} preview />
    </MemoryRouter>);
    fireEvent.click(screen.getByRole("button", {name:"Tunasoma Saa Pamoja · Maneno ya wimbo"}));
    const player = await screen.findByLabelText("Play Tunasoma Saa Pamoja", {selector:"audio"});
    expect(player).toHaveAttribute("src", track.audioUrl);
    fireEvent.click(await screen.findByText("Swahili lyrics · Soma pamoja"));
    expect(screen.getByText("Habari gani rafiki!")).toBeVisible();
    expect(screen.queryByRole("button", {name:/Load audio/})).toBeNull();
    expect(global.fetch.mock.calls.map(([url]) => url)).not.toContain("/api/course-media/swahili/a1/day-13/audio-url");
  } finally { global.fetch = previousFetch; }
});
