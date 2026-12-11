import React, {useEffect, useRef, useState} from "react";
import {Link} from "react-router-dom";
import {C1_STORY_ID, C1_STORY_TITLE} from "../../data/c1StoryAdventure";
import {saveGameStars} from "../../data/gameRewards";
import {getEnding, scenes} from "./story";
import lukas from "./assets/lukas.webp";
import "./C1StoryAdventure.css";

const HELP_KEY = "falowen-c1-english";
const INITIAL_GAME = {phase: "intro", index: 0, decisions: []};

function prefersEnglish() {
  try { return localStorage.getItem(HELP_KEY) === "on"; }
  catch { return false; }
}

function EnglishHelp({children}) {
  return <p className="english-copy" lang="en"><strong>EN</strong>{children}</p>;
}

function Action({children, english, onClick, marker, moving = false}) {
  return <button
    type="button"
    className={marker ? "command" : "command command-primary"}
    onClick={onClick}
    aria-disabled={moving || undefined}
  >
    {marker && <span className="command-icon" aria-hidden="true">{marker}</span>}
    <span className="command-label">
      {children}
      {english && <span className="command-help" lang="en">{english}</span>}
    </span>
  </button>;
}

export default function C1StoryAdventure({storageKey}) {
  const [game, setGame] = useState(INITIAL_GAME);
  const [english, setEnglish] = useState(prefersEnglish);
  const [saveFailed, setSaveFailed] = useState(false);
  const heading = useRef(null);
  const played = useRef(false);

  const {phase, index, decisions} = game;
  const scene = scenes[index];
  const lastScene = index === scenes.length - 1;
  const complete = phase === "complete";
  const moving = phase === "walking";
  const arrived = phase !== "intro";
  const intro = scene.intro;
  const decision = scene.decision;
  const choice = decisions[index];
  const ending = complete ? getEnding(decisions) : null;
  const clue = intro.clue && decisions[index - 1]?.strong;

  useEffect(() => {
    if (!moving) return undefined;
    const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => {
      setGame(current => ({...current, phase: "choice"}));
    }, reduceMotion ? 0 : 720);
    return () => window.clearTimeout(timer);
  }, [moving]);

  useEffect(() => {
    const title = heading.current;
    if (!played.current || moving || !title) return;
    title.focus({preventScroll: true});
    const bounds = title.getBoundingClientRect();
    if (bounds.top < 10 || bounds.bottom > window.innerHeight - 42) {
      title.scrollIntoView?.({block: "center"});
    }
  }, [phase, index, moving]);

  function toggleEnglish() {
    const next = !english;
    setEnglish(next);
    try { localStorage.setItem(HELP_KEY, next ? "on" : "off"); } catch {}
  }

  function approach() {
    if (phase !== "intro") return;
    played.current = true;
    setGame(current => ({...current, phase: "walking"}));
  }

  function choose(option) {
    setGame(current => current.phase === "choice"
      ? {...current, phase: "feedback", decisions: [...current.decisions, option]}
      : current);
  }

  function advance() {
    if (phase !== "feedback") return;
    if (lastScene) {
      setSaveFailed(Boolean(storageKey) && !saveGameStars(storageKey, C1_STORY_ID, 1));
      setGame(current => ({...current, phase: "complete"}));
      return;
    }
    setGame(current => ({...current, phase: "intro", index: index + 1}));
  }

  function restart() {
    setSaveFailed(false);
    setGame(INITIAL_GAME);
  }

  const title = ending?.title || (phase === "feedback" ? choice.response : phase === "choice" ? decision.title : intro.title);
  const kicker = complete ? "Abenteuer abgeschlossen" : phase === "feedback" ? "Deine Entscheidung" : `Szene ${index + 1} · ${scene.area}`;

  return <section className="c1-library-adventure" lang="de" aria-labelledby="c1-adventure-title">
    <header className="site-header">
      <div className="header-inner">
        <Link className="adventure-back" to="/campus/games?level=C1">Zurück zu den C1-Spielen</Link>
        <button type="button" className="language" aria-pressed={english} aria-label="English help" lang="en" onClick={toggleEnglish}>
          <span className="language-icon" aria-hidden="true" />
          <span>English help</span>
          <span className="switch" aria-hidden="true" />
        </button>
      </div>
    </header>

    <div className="game">
      <div className="masthead">
        <div>
          <p className="eyebrow"><span className="level">C1</span><span>Story Adventures</span></p>
          <h1 id="c1-adventure-title">{C1_STORY_TITLE}</h1>
        </div>
        <div className="progress">
          <p>{complete ? `${scenes.length} von ${scenes.length} Szenen` : `Szene ${index + 1} von ${scenes.length}`}</p>
          <div className="progress-track" role="progressbar" aria-label="Spielfortschritt"
            aria-valuemin={0} aria-valuemax={scenes.length} aria-valuenow={decisions.length}>
            {scenes.map(({zone}, number) => <span key={zone} className="progress-step" aria-hidden="true"
              data-state={complete || number < index ? "done" : number === index ? "current" : undefined} />)}
          </div>
        </div>
      </div>

      <div className="game-grid">
        <figure className={`world${moving ? " walking" : ""}${arrived ? " arrived" : ""}`}
          data-location={complete ? "outside" : scene.zone} aria-label={complete ? "Leipzig nach der Versammlung" : scene.place}>
          <div className="world-image" />
          <div className="world-shading" />
          <div className="world-top" aria-hidden="true">
            <span className="placard"><span className="place-icon" />{complete ? "Leipzig · Nach der Versammlung" : scene.place}</span>
            <span className="world-time">{complete ? "20:18" : scene.time}</span>
          </div>
          <div className="target" aria-hidden="true" />
          <div className="lukas" aria-hidden="true">
            <div className="lukas-shadow" />
            <img src={lukas} alt="" width="205" height="570" draggable={false} />
          </div>
          <figcaption className="world-caption">
            <span className="caption-icon" aria-hidden="true" />
            <span><strong>Lukas Weber</strong><small>Deine Spielfigur</small></span>
          </figcaption>
        </figure>

        <section className="story" aria-labelledby="c1-adventure-scene">
          <div>
            <p className="story-kicker">{kicker}</p>
            <h2 id="c1-adventure-scene" ref={heading} tabIndex={-1}>{title}</h2>
            {(phase === "intro" || moving) && <>
              <p className="story-copy">{intro.copy}</p>
              {clue && <p className="story-brief">{intro.clue}</p>}
              {english && <EnglishHelp>{clue ? `${intro.help} ${intro.clueEn}` : intro.help}</EnglishHelp>}
            </>}
            {phase === "choice" && <>
              <p className="story-copy">{decision.copy}</p>
              {decision.quote && <blockquote className="feedback-quote">{decision.quote}</blockquote>}
              <p className="story-brief">{decision.prompt}</p>
              {english && <EnglishHelp>{decision.help}</EnglishHelp>}
            </>}
            {phase === "feedback" && <>
              <p className="story-copy">{choice.effect}</p>
              <p className="response-note"><strong className="reference">Sprachfeedback. </strong>{choice.note}</p>
              {english && <EnglishHelp>{choice.help}</EnglishHelp>}
            </>}
            {complete && <>
              <p className="story-copy">{ending.copy}</p>
              <ul className="results" aria-label="Deine Entscheidungen">
                {scenes.map((item, number) => <li key={item.zone}><span>{item.skill}</span><strong>{decisions[number].summary}</strong></li>)}
              </ul>
              {english && <EnglishHelp>{ending.help}</EnglishHelp>}
              {saveFailed && <p className="response-note" role="status">Der Abschluss konnte auf diesem Gerät nicht gespeichert werden.</p>}
            </>}
          </div>
          <div className="actions">
            {(phase === "intro" || moving) && <Action onClick={approach} moving={moving}
              english={english && (moving ? "Lukas is walking…" : intro.actionEn)}>
              {moving ? "Lukas geht los …" : intro.action}
            </Action>}
            {phase === "choice" && scene.choices.map((option, number) => <Action
              key={option.summary} marker={["A", "B", "C"][number]} english={english && option.en} onClick={() => choose(option)}>
              {option.text}
            </Action>)}
            {phase === "feedback" && <Action onClick={advance}
              english={english && (lastScene ? "See how it ends" : "Continue to the next scene")}>
              {lastScene ? "Zum Spielende" : "Weiter zur nächsten Szene"}
            </Action>}
            {complete && <Action onClick={restart} english={english && "Play again"}>Noch einmal spielen</Action>}
          </div>
        </section>
      </div>
      <p className="play-guide">Wähle eine Aktion, um Lukas zu bewegen und für ihn zu entscheiden.</p>
    </div>
  </section>;
}
