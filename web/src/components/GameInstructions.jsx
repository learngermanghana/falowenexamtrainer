import React from "react";
import "./GameInstructions.css";

const decisionControls = {
  de: ["Andere Entscheidung ausprobieren", "Weiter", "Bilanz ansehen"],
  sw: ["Jaribu chaguo jingine", "Endelea", "Ona muhtasari"],
};

export default function GameInstructions({ level, language = "de", children }) {
  const [retry, next, finish] = decisionControls[language];
  return (
    <details className="game-instructions" lang="en" open={level === "A1" || level === "A2"}>
      <summary data-game-silent="">How to play · English</summary>
      <p>{children ?? <>
        Choose a response and read what happens. Select <strong lang={language}>{retry}</strong> to try
        another response, or <strong lang={language}>{next}</strong> to move on. In the final round,
        select <strong lang={language}>{finish}</strong> to review your decisions. Then explain your
        decision aloud using the prompt. Your response is ungraded and is never recorded.
      </>}</p>
    </details>
  );
}
