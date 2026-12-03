import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getMuted, subscribeToGameReaction, getSoundRevision, playGameSound, setMuted, subscribeToMute } from "./gameAudio.js";

import GameSoundtrack from "./GameSoundtrack.jsx";
import "./GameExperience.css";
import "./CompactGameLayout.css";

export default function GameSoundFrame({ as: Element = "div", children, language = "de", level, day, ...props }) {
  const swahili = language === "sw";
  const muted = useSyncExternalStore(subscribeToMute, getMuted, () => false);
  const clickRevision = useRef(null);
  const clickSound = useRef("click");
  const [focused,setFocused]=useState(false);
  const focusButton=useRef(null);
  useEffect(()=>{
    if(!focused)return undefined;
    const previous=document.body.style.overflow;
    document.body.style.overflow="hidden";
    const onKey=e=>{if(e.key==="Escape"){setFocused(false);focusButton.current?.focus();}};
    document.addEventListener("keydown",onKey);
    return ()=>{document.body.style.overflow=previous;document.removeEventListener("keydown",onKey);};
  },[focused]);
  const frame = useRef(null);
  const interaction = useRef(false);
  const [reaction, setReaction] = useState(null);
  useEffect(() => subscribeToGameReaction((kind, revision) => {
    if (interaction.current || frame.current?.contains(document.activeElement)) setReaction(previous => ({kind, revision, streak: kind === "success" ? (previous?.streak || 0) + 1 : 0}));
  }), []);

  function captureClick(event) {
    interaction.current = true;
    queueMicrotask(() => { interaction.current = false; });
    clickRevision.current = null;
    const button = event.target.closest?.("button, summary");
    if (!button || button.matches(":disabled, [aria-disabled=true], [data-game-silent]")) return;
    if (button.closest("[data-game-audio]") !== event.currentTarget) return;
    clickSound.current = button.closest(".c1-evidence-card,.b2-evidence-grid,.c1-research-map") ? "evidence" : button.closest(".decision-options,.visual-mission-grid,.b1-roleplay,.b2-strategy") ? "select" : "click";
    clickRevision.current = getSoundRevision();
  }

  function handleClick() {
    if (clickRevision.current === getSoundRevision()) playGameSound(clickSound.current);
  }

  return (
    <Element
      {...props}
      ref={frame}
      onDropCapture={() => { interaction.current = true; queueMicrotask(() => { interaction.current = false; }); }}
      data-game-audio=""
      data-game-compact=""
      data-game-focus={focused ? "true" : undefined}
      data-game-reaction={reaction?.kind}
      data-game-reaction-cycle={reaction ? reaction.revision % 2 : undefined}
      onClickCapture={captureClick}
      onClick={handleClick}
    >
      <div className="game-compact-toolbar">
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
        <button ref={focusButton} type="button" className="city-secondary" data-game-silent="" aria-pressed={focused} onClick={()=>setFocused(v=>!v)}>{focused?"Ansicht schließen":"Großansicht"}</button>
        {level && day && <GameSoundtrack level={level} day={day} language={language} />}
      </div>
      {reaction && <span key={reaction.revision} aria-hidden="true" className={"game-reaction game-reaction-"+reaction.kind}>{reaction.kind === "retry" ? "↻" : reaction.kind === "complete" ? "★ ✨ ★" : reaction.streak >= 3 && reaction.streak % 3 === 0 ? `✦ ${reaction.streak}×` : "✦"}</span>}
      {children}
    </Element>
  );
}
