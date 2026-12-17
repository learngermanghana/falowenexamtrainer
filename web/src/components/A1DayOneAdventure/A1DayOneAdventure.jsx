import {useGameToast} from "../GameToast";
import React, {useEffect, useId, useRef, useState} from "react";
import GameCompletion from "../GameCompletion";
import {AdventureAction, AdventureEnglishHelp, AdventureEnglishToggle, AdventureProgress, AdventureWorld} from "../FocusedStoryAdventure";
import {A1_STORY_SERIES} from "../../data/storySeries";
import {LanguageSceneVisual} from "../StorySceneVisuals";
import {A1_BEATS} from "../storyVisualBeats";
import {playAdvance, playAnswer} from "../gameAudio";
import {getFocusedA1Story} from "./focusedStories";
import {hasA1LegacyCompletion} from "../../data/a1LegacyCompletion";
import "./A1DayOneAdventure.css";

const START = {index: 0, result: null, errors: 0};

function restoreGame(key, storageKey, identity, total) {
  if (!key) return START;
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const saved = JSON.parse(raw);
      if (Number.isInteger(saved.index) && saved.index >= 0 && saved.index <= total &&
          (saved.errors === null || Number.isInteger(saved.errors) && saved.errors >= 0) &&
          [null, "correct", "retry"].includes(saved.result) &&
          (saved.index !== total || saved.result === null)) return saved;
    }
  } catch {}
  if (hasA1LegacyCompletion(storageKey, identity))
    return {index:total, result:null, errors:null};
  return START;
}

export default function A1DayOneAdventure({identity = "A1-0.1", storageKey}) {
  const [toast, notify] = useGameToast();
  const {episode, scenes, recap, closing, closingEn} = getFocusedA1Story(identity);
  const key = storageKey ? storageKey + ":focused-a1:v1:" + identity : null;
  const [game, setGame] = useState(() => restoreGame(key, storageKey, identity, scenes.length));
  useEffect(() => {
    if (key) try { localStorage.setItem(key, JSON.stringify(game)); } catch {}
  }, [key, game]);
  const [english, setEnglish] = useState(false);
  const titleId = useId();
  const taskId = useId();
  const heading = useRef(null);
  const played = useRef(false);

  const {index, result, errors} = game;
  const finished = index === scenes.length;
  const scene = scenes[Math.min(index, scenes.length - 1)];
  const beats = A1_BEATS[identity];
  const firstDay = identity === "A1-0.1";
  const stageIndex = Math.min(index, scenes.length - 1);
  const travels = firstDay && stageIndex < 2;
  const correct = result === "correct";
  const wrong = result === "retry";
  const lastScene = index === scenes.length - 1;

  useEffect(() => {
    const title = heading.current;
    if (!played.current || !title) return;
    title.focus({preventScroll: true});
    const bounds = title.getBoundingClientRect();
    if (bounds.top < 10 || bounds.bottom > window.innerHeight - 42) {
      title.scrollIntoView?.({block: "center"});
    }
  }, [index, result]);

  function choose(option) {
    if (result || finished) return;
    played.current = true;
    const isCorrect = option === scene.answer;
    notify(isCorrect ? "success" : "retry");
    playAnswer(isCorrect);
    setGame(current => current.result ? current : {
      ...current, result: isCorrect ? "correct" : "retry",
      errors: current.errors === null ? null : current.errors + Number(!isCorrect),
    });
  }

  function advance() {
    if (!result || finished) return;
    notify(correct && lastScene ? "complete" : null);
    if (correct) playAdvance(lastScene);
    setGame(current => ({...current, index: index + Number(correct), result: null}));
  }

  return <section className="focused-story-adventure a1-day-one" data-a1-day-one={identity === "A1-0.1" ? "" : undefined} data-focused-a1={identity} lang="de" aria-labelledby={titleId}>
    {toast}
    <header className="site-header">
      <div className="header-inner">
        <p className="eyebrow"><span className="level">A1</span><span>{A1_STORY_SERIES.title}</span></p>
        <AdventureEnglishToggle enabled={english} onToggle={() => setEnglish(value => !value)} />
      </div>
    </header>
    <div className="game">
      <div className="masthead">
        <h2 className="adventure-title" id={titleId}>{episode.title}</h2>
        <AdventureProgress total={scenes.length} index={index} completed={index + Number(correct)} finished={finished} />
      </div>
      <div className="game-grid">
        <AdventureWorld place={scene.place} time={scene.time || `Tag ${episode.day}`} zone={scene.zone}
          start={firstDay ? scene.start : 24} destination={travels ? scene.destination : firstDay ? scene.start : 24}
          arrived={correct || finished} walking={correct && travels} anchored={!travels}>
          <LanguageSceneVisual beats={beats} index={stageIndex} correct={correct} wrong={wrong} finished={finished} scene={scene} firstDay={firstDay} physicalScene={identity === "A1-7" ? "clock" : firstDay ? "door" : undefined} />
        </AdventureWorld>
        <section className="story" aria-labelledby={taskId}>
          <div>
            <p className="story-kicker">{finished ? "Abenteuer abgeschlossen" : `Szene ${index + 1} · ${scene.place}`}</p>
            <h3 className="task-title" id={taskId} ref={heading} tabIndex={-1}>
              {finished ? "Geschafft, Lukas!" : correct ? "Richtig!" : wrong ? "Versuch es noch einmal" : scene.title}
            </h3>

            {finished ? <>
              <p className="story-copy">{closing}</p>
              <ul className="a1-story-recap" aria-label="Deine Sätze">
                {recap.map(line => <li key={line.de}>{line.de}{english && <span lang="en">{line.en}</span>}</li>)}
              </ul>
              {english && <AdventureEnglishHelp>{closingEn}</AdventureEnglishHelp>}
            </> : correct ? <>
              <p className="story-copy">{scene.choices[scene.answer].text}</p>
              <p className="feedback-quote"><strong>{scene.replySpeaker || scene.speaker}</strong> · {scene.reply}</p>
              {english && <AdventureEnglishHelp>{scene.replyEn}</AdventureEnglishHelp>}
            </> : wrong ? <>
              <p className="story-copy">{scene.retry}</p>
              {english && <AdventureEnglishHelp>{scene.retryEn}</AdventureEnglishHelp>}
            </> : <>
              <p className="story-copy">{scene.situation}</p>
              <p className="feedback-quote"><strong>{scene.speaker}</strong> · {scene.line}</p>
              <p className="story-brief">{scene.prompt}</p>
              {english && <AdventureEnglishHelp>{scene.situationEn} {scene.lineEn} {scene.promptEn}</AdventureEnglishHelp>}
            </>}
          </div>

          <div className="actions">
            {finished ? <>
              <AdventureAction onClick={() => { notify(null); setGame(START); }} english={english && "Play again"}>Noch einmal spielen</AdventureAction>
              <GameCompletion errors={errors} />
            </> : result ? <AdventureAction onClick={advance}
              english={english && (wrong ? "Try again" : lastScene ? "Finish the adventure" : "Continue")}>
              {wrong ? "Noch einmal versuchen" : lastScene ? "Abenteuer abschließen" : "Weiter"}
            </AdventureAction> : scene.choices.map((option, number) => <AdventureAction key={option.text}
              marker={number === 0 ? "A" : "B"} onClick={() => choose(number)} english={english && option.en}>
              {option.text}
            </AdventureAction>)}
          </div>
        </section>
      </div>
    </div>
  </section>;
}
