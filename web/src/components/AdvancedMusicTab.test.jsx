import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AdvancedSelfLearningTabNav } from "./StandardWorkbookComponents";
import { normalizeAdvancedSectionView } from "../utils/lessonSectionDeepLinks";
import catalog from "../../public/music/catalog.json";

jest.mock("./C1StudyPartner", () => () => null);
const song = catalog.tracks.find(track => track.objectKey === "music/c1/day-01/Lernen mit Verstand.mp3");
const mockJson = data => ({ ok: true, json: async () => data });
afterEach(() => jest.restoreAllMocks());

test.each(["B2", "C1", "C2"])("%s offers optional lesson music and the available game tab", async level => {
  global.fetch = jest.fn(url => Promise.resolve(mockJson(
    String(url).includes("catalog.json") ? { tracks: [song] } :
    String(url).includes("music-library") ? { ok: true, tracks: [] } :
    String(url).includes("english-translations") ? { recordings: [] } : { lessons: {} }
  )));
  const onChange = jest.fn();
  render(<MemoryRouter><AdvancedSelfLearningTabNav level={level} day={1} activeTab="music" onChange={onChange} /></MemoryRouter>);
  expect(screen.getByRole("tab", { name: /Music · Optional/ })).toBeTruthy();
  if (level === "C2") expect(screen.getByRole("tab", { name: /Ref · Notes/ })).toBeTruthy();
  else {
    expect(screen.queryByRole("tab", { name: /Ref · Notes/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /Game · Optional/ }));
    expect(onChange).toHaveBeenCalledWith("game");
  }
  expect(screen.getByText(/NOT AN ASSIGNMENT/)).toBeTruthy();
  fireEvent.click(screen.getByRole("tab", { name: /Music · Optional/ }));
  expect(onChange).toHaveBeenCalledWith("music");
  if (level === "C1") await waitFor(() => expect(screen.getByRole("heading", { name: "Lernen mit Verstand" })).toBeTruthy());
  else await waitFor(() => expect(screen.getByText(/No song published/)).toBeTruthy());
});

test("advanced music deep links open the music tab", () => {
  expect(normalizeAdvancedSectionView("music")).toBe("music");
  expect(normalizeAdvancedSectionView("game")).toBe("game");
  expect(normalizeAdvancedSectionView("ref")).toBe("references");
});

test.each([
  [6, "Gesundheit zählt auch morgen", "Gesundheit ist mehr als ein Termin im Kalender,"],
  [7, "Reis mit Maß", "Am Hafen zählt man Betten, nicht die Stimmen vor dem Haus,"],
])("C1 Day %s displays its uploaded song and exact reference lyrics", async (day, name, line) => {
  const track = catalog.tracks.find(row => row.level === "C1" && row.day === day);
  const lyrics = "[Verse 1]\n" + line;
  global.fetch = jest.fn(url => Promise.resolve(mockJson(
    String(url).includes("/api/music-lyrics") ? { objectKey: track.objectKey, lyrics, cues: [], referenceOnly: true } :
    String(url).includes("/music/catalog.json") ? { tracks: [song, track] } :
    String(url).includes("/api/music-library") ? { ok: true, tracks: [] } :
    String(url).includes("english-translations") ? { recordings: [] } : { lessons: {} }
  )));
  const { container } = render(<MemoryRouter><AdvancedSelfLearningTabNav level="C1" day={day} activeTab="music" onChange={() => {}} /></MemoryRouter>);
  expect(await screen.findByRole("heading", { name })).toBeInTheDocument();
  expect(container.querySelector("audio")).toHaveAttribute("src", track.audioUrl);
  fireEvent.click(await screen.findByText("German lyrics · Mitlesen"));
  expect(await screen.findByText(line)).toBeInTheDocument();
});
