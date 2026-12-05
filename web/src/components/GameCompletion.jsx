import React, { createContext, useContext, useEffect, useState } from "react";
import { Link, useInRouterContext } from "react-router-dom";
import { playAnswer } from "./gameAudio.js";
import { saveGameStars, starsForErrors } from "../data/gameRewards";

export const GameCompletionContext = createContext(null);

export function useGameRetries({ resumed = false, slot } = {}) {
  const { storageKey, identity } = useContext(GameCompletionContext) || {};
  const key = slot && storageKey ? storageKey + ":game-retries:v1:" + identity + ":" + slot : null;
  const [errors, setErrors] = useState(() => {
    if (key) {
      try {
        const saved = localStorage.getItem(key);
        if (saved !== null && /^\d+$/.test(saved)) return Number(saved);
      } catch {}
    }
    return resumed ? null : 0;
  });
  useEffect(() => {
    if (!key || errors === null) return;
    try { localStorage.setItem(key, String(errors)); } catch {}
  }, [key, errors]);

  function recordError() {
    setErrors(previous => previous === null ? null : previous + 1);
  }

  function checkAnswer(correct) {
    if (!correct) recordError();
    playAnswer(correct);
  }

  return { errors, recordError, checkAnswer, reset: () => setErrors(0) };
}

export function GameStars({ stars }) {
  return <span className="game-completion-stars" role="img" aria-label={stars + " out of 3 stars"}>
    {"★".repeat(stars)}{"☆".repeat(3 - stars)}
  </span>;
}

export default function GameCompletion({ errors, participation = false }) {
  const context = useContext(GameCompletionContext);
  const inRouter = useInRouterContext();
  const stars = participation ? 1 : Number.isInteger(errors) ? starsForErrors(errors) : 0;
  const { identity, storageKey, next, studyPath, onBackToStudy } = context || {};
  useEffect(() => {
    if (stars && storageKey) saveGameStars(storageKey, identity, stars);
  }, [identity, stars, storageKey]);

  if (!context) return null;
  const swahili = context.language === "sw";
  const NavigationLink = inRouter ? Link : "a";
  const destination = path => inRouter ? { to: path } : { href: path };
  return (
    <section className="game-completion" lang={swahili ? "sw" : "en"}>
      {stars > 0 && <p><GameStars stars={stars}/>{participation && " · 1 participation star"}</p>}
      {next && <p>{swahili ? "Inayofuata · Somo la" : "Up next · Day"} {next.day} · {next.title}</p>}
      <div className="game-completion-actions">
        {next && <NavigationLink className="game-completion-next" {...destination(next.path)}>{swahili ? "Mchezo unaofuata" : "Next level"}</NavigationLink>}
        {onBackToStudy
          ? <button type="button" onClick={onBackToStudy}>{swahili ? "Rudi kwenye somo" : "Back to study"}</button>
          : <NavigationLink {...destination(studyPath)}>{swahili ? "Rudi kwenye somo" : "Back to study"}</NavigationLink>}
      </div>
    </section>
  );
}
