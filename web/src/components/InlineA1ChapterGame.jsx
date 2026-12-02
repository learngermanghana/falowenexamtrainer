import React from "react";
import { useAuth } from "../context/AuthContext";
import A1ChapterGames from "./A1ChapterGames";
import CharacterGame from "./CharacterGame";
import GameFeedback from "./GameFeedback";
import "./CampusGamesPage.css";

export default function InlineA1ChapterGame({ mission }) {
  const { user } = useAuth() || {};
  if (!user?.uid) return <p>Sign in to play and save your chapter game.</p>;
  const storageKey = "falowen:city:v1:" + user.uid;
  return <section className="city-games lesson-inline-game" aria-label={mission.name}>
    <GameFeedback key={user.uid + ":" + mission.id}>
      <CharacterGame storageKey={storageKey}>{character =>
        <A1ChapterGames embedded character={character} storageKey={storageKey + ":a1-chapters:v1"} initialChapter={mission.id}/>
      }</CharacterGame>
    </GameFeedback>
  </section>;
}
