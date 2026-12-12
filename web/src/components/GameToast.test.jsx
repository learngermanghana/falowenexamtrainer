import React from "react";
import {act, fireEvent, render, screen} from "@testing-library/react";
import GameSoundFrame from "./GameSoundFrame";
import B1FocusedAdventure from "./B1FocusedAdventure/B1FocusedAdventure";
import {getB1Story} from "../data/b1StoryCatalog";
import {playAnswer, playAdvance, setMuted} from "./gameAudio";

beforeEach(() => { jest.useFakeTimers(); setMuted(true); });
afterEach(() => { jest.useRealTimers(); setMuted(false); });

test("B1 Wohnungssuche acknowledges a clue without grading it", () => {
  render(<B1FocusedAdventure episode={getB1Story("B1:4")} characters={{}} />);
  fireEvent.click(screen.getByRole("button", {name: /^Wohnung$/}));
  expect(screen.getByText("Hinweis entdeckt")).toBeVisible();
  act(() => jest.advanceTimersByTime(2400));
  expect(screen.queryByText("Hinweis entdeckt")).toBeNull();
});

test.each(["A1","A2","B1","B2","C1","C2"])("%s replaces muted feedback and resets dismissal", level => {
  render(<GameSoundFrame level={level}>
    <button onClick={() => playAnswer(false)}>Miss</button>
    <button onClick={() => playAnswer(true)}>Hit</button>
    <button onClick={() => playAdvance(true)}>End</button>
  </GameSoundFrame>);
  fireEvent.click(screen.getByText("Miss"));
  expect(screen.getByRole("status")).toHaveTextContent("Noch nicht ganz");
  act(() => jest.advanceTimersByTime(2000));
  fireEvent.click(screen.getByText("Hit"));
  act(() => jest.advanceTimersByTime(500));
  expect(screen.getByRole("status")).toHaveTextContent("Gut gemacht!");
  fireEvent.click(screen.getByText("End"));
  expect(screen.getByRole("status")).toHaveTextContent("Abenteuer geschafft!");
});

test("Kiswahili feedback uses the game language", () => {
  render(<GameSoundFrame language="sw"><button onClick={() => playAnswer(true)}>Hit</button></GameSoundFrame>);
  fireEvent.click(screen.getByText("Hit"));
  expect(screen.getByRole("status")).toHaveTextContent("Hongera!");
});
