import React from "react";
import { createRoot } from "react-dom/client";
import CurriculumGame from "../src/components/CurriculumGame";
import AdvancedGameScene from "../src/components/AdvancedGameScene";
import { missionById } from "../src/data/a1ChapterGames";

function AdvancedScenes() {
  const [step, setStep] = React.useState(0);
  return React.createElement(
    React.Fragment,
    null,
    React.createElement("button", { onClick: () => setStep(value => value + 1) }, "Advance scenes"),
    ...["de:A2", "de:B1", "de:B2", "de:C1", "sw:A1"].map(id => {
      const [language, level] = id.split(":");
      return React.createElement(AdvancedGameScene, { key: id, level, language, step, total: 3 });
    }),
  );
}

const advanced = new URLSearchParams(location.search).has("advanced");
createRoot(document.querySelector("#root")).render(
  advanced
    ? React.createElement(AdvancedScenes)
    : React.createElement(CurriculumGame, {
      chapter: missionById("A1-3"),
      a1Practice: true,
      storageKey: "browser-test:supermarket",
    }),
);
