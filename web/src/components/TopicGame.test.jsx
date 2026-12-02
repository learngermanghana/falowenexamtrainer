import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { getLessonsByLevel } from "../data/lessonCatalog";
import { getTopicGame, RIVER_ROUNDS, TOPIC_GAME_LEVELS } from "../data/topicGames";
import TopicGame from "./TopicGame";

test.each(TOPIC_GAME_LEVELS)("%s has a scenario for every regular published lesson", (level) => {
  const exceptions = { A2: 22, B1: 23 };
  const titles = new Set();
  for (const { day } of getLessonsByLevel(level)) {
    const game = getTopicGame(level, day);
    if (day === 0 || day === exceptions[level]) {
      expect(game).toBeNull();
      continue;
    }
    expect(game).toMatchObject({ day, level });
    expect(game.alternative).not.toBe(game.suggested);
    titles.add(game.title);
  }
  expect(titles.size).toBe(exceptions[level] ? 27 : 28);
});

test("A2 retries a decision and builds a sentence before replay", () => {
  const game = getTopicGame("A2", 8);
  render(<TopicGame game={game} />);
  fireEvent.click(screen.getByRole("button", { name: game.alternative }));
  expect(screen.getByRole("status")).toHaveTextContent("noch offen");
  fireEvent.click(screen.getByRole("button", { name: game.suggested }));
  const tiles = within(screen.getByRole("group", { name: "Satzteile" })).getAllByRole("button");
  tiles.reverse().forEach((tile) => fireEvent.click(tile));
  expect(screen.getByLabelText("Dein Satz")).toHaveTextContent(game.suggested);
  fireEvent.click(screen.getByRole("button", { name: "Erneut spielen" }));
  expect(screen.queryByRole("heading", { name: "Satzwerkstatt" })).not.toBeInTheDocument();
});

test("Umwelt decisions track harm and repair independently of trust", () => {
  render(<TopicGame game={getTopicGame("C1", 17)} />);
  expect(screen.getByRole("heading", { name: "Scham am Fluss" })).toBeVisible();
  [1, 1, 0].forEach((choice, index) => {
    const move = RIVER_ROUNDS[index].choices[choice];
    fireEvent.click(screen.getByRole("button", { name: move.label }));
    expect(screen.getByRole("status")).toHaveTextContent(move.result);
    fireEvent.click(screen.getByRole("button", { name: index < 2 ? "Weiter" : "Bilanz ansehen" }));
  });
  expect(screen.getByText("Fluss +3")).toBeVisible();
  expect(screen.getByText("Vertrauen +1")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Erneut spielen" }));
  expect(screen.getByText("Fluss 0")).toBeVisible();
});
