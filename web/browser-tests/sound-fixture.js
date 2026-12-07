import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { ToastProvider, useToast } from "../src/context/ToastContext";
import { LessonActivityNavigation } from "../src/components/LessonActivityNavigation";
import GameSoundFrame from "../src/components/GameSoundFrame";
import { playAdvance, playAnswer, playGameSound } from "../src/components/gameAudio";

history.replaceState(null, "", "/campus/course/feedback-audit");
const element = React.createElement;
const button = (name, onClick) => element("button", { type: "button", onClick }, name);

function Fixture() {
  const { showToast } = useToast();
  const [tab, setTab] = useState("draft");
  return element(React.Fragment, null,
    element(LessonActivityNavigation, {
      label: "Test workbook", primary: [{ key: "overview", label: "Overview" }],
      workbook: [{ key: "draft", label: "Draft" }], activeKey: tab, onSelect: setTab,
    }),
    element("label", null, "Example answer ", element("textarea")),
    button("Save workbook", () => setTimeout(() => showToast("Workbook saved", "success"), 150)),
    element(GameSoundFrame, null,
      element("div", { className: "decision-options" }, button("Pick an object")),
      button("Correct answer", () => playAnswer(true)),
      button("Incorrect answer", () => playAnswer(false)),
      button("Finish mission", () => playAdvance(true)),
      button("Interrupt and protect completion cue", () => {
        playGameSound("select");
        playAdvance(true);
        playGameSound("select");
      }),
    ),
  );
}

createRoot(document.querySelector("#root")).render(element(ToastProvider, null, element(Fixture)));
