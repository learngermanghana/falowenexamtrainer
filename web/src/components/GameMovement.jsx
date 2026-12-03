import React from "react";
import {AvatarArt} from "./CityAvatar";
import "./GameMovement.css";

// Decorative only: game state, scoring and controls never wait for animation.
export default function GameMovement({character, position=50, action="idle", item="", revision=0, scene=false, trolley=false, children}) {
  return <div className={scene?"game-motion-track game-motion-scene":"game-motion-track"} aria-hidden="true">
    {children}
    <MovementActor character={character} position={position} action={action} item={item} revision={revision} trolley={trolley}/>
  </div>;
}

export function MovementActor({character,position=50,action="idle",item="",revision=0,trolley=false}) {
  const x = Math.max(10, Math.min(90, Number.isFinite(position) ? position : 50));
  return <div className="game-motion-position" aria-hidden="true" style={{left:x+"%"}}>
      <div key={revision+":"+action} className="game-motion-actor" data-action={action}>
        <svg width="64" height="64" viewBox="-20 -20 40 40"><AvatarArt character={character} walking /></svg>
        {trolley && <span className="game-motion-trolley">🛒</span>}
        {item && <span className="game-motion-item">{item}</span>}
      </div>
    </div>;
}
