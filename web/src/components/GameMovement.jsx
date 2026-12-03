import React, {useRef} from "react";
import {AvatarArt} from "./CityAvatar";
import "./GameMovement.css";

// Decorative only: game state, scoring and controls never wait for animation.
export default function GameMovement({character, position=50, action="idle", item="", revision=0}) {
  const x = Math.max(10, Math.min(90, Number.isFinite(position) ? position : 50));
  const track = useRef(null);
  return <div ref={track} className="game-motion-track" aria-hidden="true">
    <div className="game-motion-position" style={{left:x+"%"}}>
      <div key={revision+":"+action} className="game-motion-actor" data-action={action}>
        <svg width="64" height="64" viewBox="-20 -20 40 40"><AvatarArt character={character} walking /></svg>
        {item && <span className="game-motion-item">{item}</span>}
      </div>
    </div>
  </div>;
}
