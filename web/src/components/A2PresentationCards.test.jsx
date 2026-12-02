import React from "react";
import { render, screen, within, cleanup, fireEvent } from "@testing-library/react";
import SpeakingMindMap from "./SpeakingMindMap";
import SmallTalkWorkbook from "./A2Day2SmallTalkWorkbookEnhancedPage";
import CityWorkbook from "./A2Day10TourismusTraditionelleFesteWorkbookPage";
import RestaurantWorkbook from "./A2Day8RezepteUndEssenWorkbookPage";

jest.mock("./A2StandardTabbedWorkbookPage", () => ({ sprechenContent }) => <div>{sprechenContent}</div>);
import { A2_PRESENTATION_CARDS } from "../data/a2PresentationCards";
import { getA2SpeakingMindMap, validateSpeakingMindMapConfig } from "../data/speakingMindMaps/a2";

afterEach(cleanup);

const mindMapName = (day) => `${getA2SpeakingMindMap(day).title} interactive brain map`;
const getMindMap = (day) => screen.getByRole("region", { name: mindMapName(day) });

test.each(Array.from({ length: 28 }, (_, i) => i + 1))("Day %i displays its task and lets learners explore all four cues", (day) => {
  const config = getA2SpeakingMindMap(day);
  const card = A2_PRESENTATION_CARDS[day];
  expect(validateSpeakingMindMapConfig(config)).toBe(true);
  expect(card.keywords).toHaveLength(4);
  expect(new Set(card.keywords).size).toBe(4);
  expect(config.branches.map(b => b.label)).toEqual(card.keywords);
  render(<SpeakingMindMap config={config} />);
  const map = within(getMindMap(day));
  expect(map.getByTestId("mind-map-centre")).toHaveTextContent(card.prompt);
  const details = within(map.getByRole("article", { name: "Selected branch details" }));
  for (const [index, point] of card.branches.entries()) {
    const branch = map.getByRole("button", { name: new RegExp(`^${index + 1} `) });
    expect(branch).toHaveTextContent(card.keywords[index]);
    fireEvent.click(branch);
    expect(branch).toHaveAttribute("aria-pressed", "true");
    expect(details.getByText(point.question)).toBeVisible();
    expect(details.getByText(point.modelSentence)).toBeInTheDocument();
  }
  expect(card.prompt).not.toMatch(/^Kannst du/);
  config.branches.forEach(b => {
    expect(b.sentenceStarter).not.toMatch(/^Bei .* sage ich/);
    expect(b.modelSentence).not.toMatch(/einen einfachen Satz zum Thema/);
  });
});

test("Small Talk has a personal introduction rather than dialogue instructions", () => {
  const config = getA2SpeakingMindMap(1);
  expect(config.centralQuestion).toBe("Wer bist du?");
  expect(config.presentation.keywords).toEqual(["Name und Herkunft", "Familie und Wohnort", "Sprachen und Beruf", "Freizeit"]);
  render(<SpeakingMindMap config={config} />);
  expect(screen.queryByText(/Small Talk ist kein langer Vortrag/)).not.toBeInTheDocument();
});

test("the legacy Small Talk route uses the canonical presentation once", () => {
  render(<SmallTalkWorkbook />);
  expect(screen.getAllByRole("region", { name: /interactive brain map$/ })).toHaveLength(1);
  expect(screen.getByTestId("mind-map-centre")).toHaveTextContent("Wer bist du?");
  expect(screen.queryByText(/Kannst du ein kurzes Small-Talk-Gespräch/)).not.toBeInTheDocument();
  expect(screen.queryByText(/Small Talk ist kein langer Vortrag/)).not.toBeInTheDocument();
});

test("restaurant practice includes a presentation followed by a separate dialogue activity", () => {
  render(<RestaurantWorkbook />);
  expect(within(getMindMap(8)).getByText("Was machst du, wenn du ins Restaurant gehst?")).toBeVisible();
  expect(screen.getByText("Restaurant-Rollenspiel")).toBeInTheDocument();
  expect(screen.getByText(/Eine Person ist Gast/)).toBeInTheDocument();
});

test("Day 10 presentation page imports and renders without undefined style references", () => {
  render(<CityWorkbook />);
  expect(within(getMindMap(10)).getByText("Welche Stadt möchtest du kennenlernen?")).toBeVisible();
});
