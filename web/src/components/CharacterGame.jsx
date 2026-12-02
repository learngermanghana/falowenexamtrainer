import React, { useState } from "react";
import { CHARACTERS, getCharacter } from "../data/falowenSupermarket";
import CityAvatar from "./CityAvatar";
import "./GameLibrary.css";

export default function CharacterGame({ storageKey, children }) {
  const [character, setCharacter] = useState(() => {
    try { return getCharacter(localStorage.getItem(storageKey + ":character")).id; }
    catch { return "kwame"; }
  });
  const [started, setStarted] = useState(false);
  function choose(id) {
    setCharacter(id);
    try { localStorage.setItem(storageKey + ":character", id); } catch { /* optional local preference */ }
  }
  return started ? children(character) : (
    <section className="game-library-setup" aria-label="Choose your character">
      <h2>Choose your character</h2>
      <p>Pick the actor you want to play with.</p>
      <div className="city-character-picker"><div>
        {CHARACTERS.map(c => <button type="button" key={c.id} className="city-character city-secondary" aria-pressed={character === c.id} onClick={() => choose(c.id)}><CityAvatar character={c.id}/><span>{c.name}</span></button>)}
      </div></div>
      <button type="button" onClick={() => setStarted(true)}>Start game</button>
    </section>
  );
}

