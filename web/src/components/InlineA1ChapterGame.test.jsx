import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { LessonGamePanel } from "./LessonActivityNavigation";
import { useAuth } from "../context/AuthContext";
jest.mock("../context/AuthContext", () => ({useAuth: jest.fn()}));
const key = "falowen:city:v1:learner:a1-chapters:v1";
function LocationProbe(){return <output data-testid="path">{useLocation().pathname + useLocation().search}</output>;}
function mount(){
  return render(<MemoryRouter initialEntries={["/campus/course/lesson/A1/9?view=game"]}>
    <LessonGamePanel assignmentKey="A1-5" level="A1" day={9}/><LocationProbe/>
  </MemoryRouter>);
}
const click = name => fireEvent.click(screen.getByRole("button", {name}));
beforeEach(()=>{localStorage.clear();useAuth.mockReturnValue({user:{uid:"learner"}});});
test("A1 Day 9 plays inside the lesson, provides feedback and resumes the same saved chapter", async () => {
  const view=mount();
  await screen.findByRole("button",{name:"Start game"});
  expect(screen.queryByRole("link",{name:"Play chapter game"})).not.toBeInTheDocument();
  click("Ama");click("Start game");
  expect(screen.getByRole("heading",{name:/Kasus-Werkstatt/})).toBeVisible();
  click("Den");click("Check answer");
  expect(screen.getByRole("status")).toHaveTextContent("Noch nicht richtig");
  expect(view.container.querySelector(".game-feedback-toast.retry")).toBeVisible();
  click("Der");click("Check answer");
  expect(view.container.querySelector(".game-feedback-toast.correct")).toBeVisible();
  click("Continue");
  expect(JSON.parse(localStorage.getItem(key))["A1-5"].next).toBe(1);
  expect(screen.getByTestId("path")).toHaveTextContent("/campus/course/lesson/A1/9?view=game");
  click(/Sound on/);expect(localStorage.getItem("falowen:games:muted")).toBe("1");
  view.unmount();mount();
  await screen.findByRole("button",{name:"Start game"});
  expect(screen.getByRole("button",{name:"Ama"})).toHaveAttribute("aria-pressed","true");
  expect(screen.getByRole("button",{name:/Sound off/})).toBeVisible();
  click("Start game");expect(screen.getByText("Ich sehe ___ Hund.")).toBeVisible();
  expect(screen.queryByRole("button",{name:/All A1 chapters/})).not.toBeInTheDocument();
});
test("an unauthenticated viewer cannot create a shared progress save", async () => {
  useAuth.mockReturnValue({user:null});
  mount();
  expect(await screen.findByText("Sign in to play and save your chapter game.")).toBeVisible();
  expect(localStorage.getItem(key)).toBeNull();
});
