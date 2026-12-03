import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getMuted, subscribeToGameReaction, getSoundRevision, playGameSound, setMuted, subscribeToMute } from "./gameAudio.js";

import GameSoundtrack from "./GameSoundtrack.jsx";
import "./GameExperience.css";

export default function GameSoundFrame({ as: Element = "div", children, language = "de", level, day, ...props }) {
  const swahili = language === "sw";
  const muted = useSyncExternalStore(subscribeToMute, getMuted, () => false);
  const clickRevision = useRef(null);
  const frame = useRef(null);
  const [reaction, setReaction] = useState(null);
  useEffect(() => subscribeToGameReaction((kind, revision) => {
    if (frame.current?.contains(document.activeElement)) setReaction({kind, revision});
  }), []);

  function captureClick(event) {
    clickRevision.current = null;
    const button = event.target.closest?.("button, summary");
    if (!button || button.matches(":disabled, [aria-disabled=true], [data-game-silent]")) return;
    if (button.closest("[data-game-audio]") !== event.currentTarget) return;
    clickRevision.current = getSoundRevision();
  }

  function handleClick() {
    if (clickRevision.current === getSoundRevision()) playGameSound("click");
  }

  return (
    <Element
      {...props}
      ref={frame}
      data-game-audio=""
      onClickCapture={captureClick}
      onClick={handleClick}
    >
      <div style={{ display: "flex", justifyContent: "flex-end", marginBlockEnd: 8 }}>
        <button
          type="button"
          className="city-secondary"
          data-game-silent=""
          lang={language}
          aria-label={swahili ? "Sauti ya mchezo" : "Spielton"}
          aria-pressed={!muted}
          onClick={() => { setMuted(!muted); if (muted) playGameSound("click"); }}
        >
          {swahili ? (muted ? "Washa sauti" : "Zima sauti") : `Spielton ${muted ? "aus" : "an"}`}
        </button>
      </div>
      {level && day && <GameSoundtrack level={level} day={day} language={language} />}
      {reaction && <span key={reaction.revision} aria-hidden="true" className={"game-reaction game-reaction-"+reaction.kind}>{reaction.kind === "retry" ? "↻" : reaction.kind === "complete" ? "★ ✨ ★" : "✦"}</span>}
      {children}
    </Element>
  );
}
