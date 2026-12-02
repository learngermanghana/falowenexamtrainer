import React, { useState } from "react";
import { getLessonsByLevel } from "../data/lessonCatalog";
import { getTopicGame } from "../data/topicGames";
import { A1_GAME_MISSIONS, restoreChapterProgress, chapterProgress } from "../data/a1ChapterGames";
import { VISUAL_GAMES, restoreVisualProgress, visualProgress } from "../data/a1VisualGames";
import "./GameLibrary.css";

const levelNames = { A1: "Beginner", A2: "Elementary", B1: "Intermediate", B2: "Upper intermediate", C1: "Advanced", C2: "Proficiency" };
const adventures = [
  { id: "city", icon: "🏙️", title: "Find your way", description: "Follow directions and explore the city." },
  { id: "shop", icon: "🛒", title: "Beim Einkaufen", description: "Shop for groceries and pay at the checkout." },
  { id: "restaurant", icon: "🍽️", title: "Im Restaurant", description: "Order a meal and ask for the bill." },
  { id: "station", icon: "🚆", title: "Am Bahnhof", description: "Choose a ticket and find your platform." },
];
const icons = [
  [/umwelt|klima|natur|fluss|environment/i, "🌱"],
  [/restaurant|essen|trinken|bestellung|food|café|kochen/i, "🍽️"],
  [/reisen|reise|verkehr|bahnhof|transport|travel/i, "🚆"],
  [/familie|freunde|personen|beziehung|family/i, "👥"],
  [/wohnung|wohnen|haus|zimmer|housing/i, "🏠"],
  [/arbeit|beruf|job|karriere|bewerb/i, "💼"],
  [/lernen|schule|bildung|studium|education/i, "📚"],
  [/gesund|apotheke|sport|health/i, "💚"],
  [/digital|medien|technik|internet/i, "💻"],
  [/kultur|kunst|film|musik/i, "🎭"],
];
const iconFor = value => icons.find(([pattern]) => pattern.test(value))?.[1] || "💬";
function read(key, restore) {
  try { return restore(localStorage.getItem(key)); } catch { return restore(null); }
}
function Card({ level, icon, title, description, meta, status, tone, onPlay, onVisual, visualTitle }) {
  return <article className="game-library-card">
    <div className={"game-library-art tone-" + tone}>
      <span className="game-library-level">{level}</span>
      <span className="game-library-illustration" aria-hidden="true">{icon}</span>
    </div>
    <div className="game-library-card-body">
      <small>{meta}</small><h3>{title}</h3><p>{description}</p>
      {status && <small className="game-library-status">{status}</small>}
      <button type="button" onClick={onPlay} aria-label={"Play " + title}>Let's play <span aria-hidden="true">→</span></button>
      {onVisual && <button type="button" className="game-library-visual" onClick={onVisual} aria-label={"Play " + visualTitle}>Play visual game <span aria-hidden="true">→</span></button>}
    </div>
  </article>;
}
export default function GameLibrary({ level, levels, storageKey, onLevel, onChapter, onTopic, onAdventure }) {
  const [lesson, setLesson] = useState("all");
  const [filter, setFilter] = useState("all");
  const progress = read(storageKey + ":a1-chapters:v1", restoreChapterProgress);
  const visual = read(storageKey + ":a1-chapters:v1:visual:v1", restoreVisualProgress);
  const topics = [...new Map(getLessonsByLevel(level).filter(l => getTopicGame(level, l.day)).map(l => [l.day, l])).values()];
  const lessons = level === "A1" ? A1_GAME_MISSIONS : topics;
  const lessonValue = l => level === "A1" ? l.id : String(l.day);
  const filtered = lessons.filter(l => {
    if (lesson !== "all" && lessonValue(l) !== lesson) return false;
    if (level !== "A1" || filter === "all") return true;
    const complete = chapterProgress(progress, l.id).best;
    return filter === "completed" ? complete : !complete;
  });
  return <div className="game-library">
    <header className="game-library-heading">
      <small>LEARN THROUGH PLAY</small>
      <h1>Find your words. Have some fun.</h1>
      <p>Practise German at your level. Pick a lesson and let's play.</p>
    </header>
    <div className="game-library-hero"><div><h2>Less memorizing. More confidence.</h2><p>Little challenges for everyday German. No pressure, just practice.</p></div><span aria-hidden="true">✦ 🎮</span></div>
    <div className="game-library-filters">
      <label>Level <select value={level} onChange={e => { setLesson("all"); setFilter("all"); onLevel(e.target.value); }}>
        {levels.map(l => <option key={l} value={l}>{l} · {levelNames[l]}</option>)}
      </select></label>
      <label>Lesson <select value={lesson} onChange={e => setLesson(e.target.value)}>
        <option value="all">All lessons</option>
        {lessons.map(l => <option key={lessonValue(l)} value={lessonValue(l)}>Day {l.day} · {l.title}</option>)}
      </select></label>
    </div>
    <div className="game-library-section-heading"><h2>{level} · Your topic games</h2><small>{filtered.length} {filtered.length === 1 ? "game" : "games"} to explore</small></div>
    {level === "A1" && <div className="a1-game-stats"><strong>{A1_GAME_MISSIONS.filter(m => chapterProgress(progress, m.id).best).length} / {A1_GAME_MISSIONS.length} chapter missions completed</strong><span>{Object.keys(VISUAL_GAMES).filter(id => visualProgress(visual, id).best).length} / {Object.keys(VISUAL_GAMES).length} visual badges</span></div>}
    {level === "A1" && <div className="game-library-status-filter" role="group" aria-label="Filter chapter games">
      {[["all","All topics"],["unfinished","Not completed"],["completed","Completed"]].map(([id,label]) => <button key={id} type="button" className="city-secondary" aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>)}
    </div>}
    {!filtered.length && <p role="status" className="game-library-empty">{lessons.length ? "No games match these filters." : "No published games for this level yet. Choose another level to practise."}</p>}
    <div className="game-library-grid">{filtered.map((l, i) => {
      if (level === "A1") {
        const saved = chapterProgress(progress, l.id);
        const v = VISUAL_GAMES[l.id];
        return <Card key={l.id} level={level} icon={l.icon} title={l.name} description={l.title}
          meta={"Day " + l.day + " · " + l.steps.length + " challenges"} tone={i % 4}
          status={saved.best ? "Completed" : saved.next ? "Continue game" : v && visualProgress(visual, l.id).best ? "Visual badge earned" : ""}
          onPlay={() => onChapter(l.id, false)} visualTitle={v?.name} onVisual={v ? () => onChapter(l.id, true) : undefined}/>;
      }
      const game = getTopicGame(level, l.day);
      return <Card key={l.day} level={level} icon={iconFor(l.title + " " + game.title)} title={game.environment ? "Scham am Fluss" : game.title}
        description={l.title} meta={"Day " + l.day + " · " + (game.environment ? "Decision game" : "Topic practice")} tone={i % 4} onPlay={() => onTopic(l.day)}/>;
    })}</div>
    {["A1","A2"].includes(level) && lesson === "all" && filter === "all" && <>
      <div className="game-library-section-heading"><h2>Everyday adventures</h2><small>Optional practice</small></div>
      <div className="game-library-grid">{adventures.map((a, i) => <Card key={a.id} level={level} icon={a.icon} title={a.title} description={a.description} meta="Interactive adventure" tone={i % 4} onPlay={() => onAdventure(a.id)}/>)}</div>
    </>}
    <footer><small>Optional practice · Your game progress is separate from official course grades.</small></footer>
  </div>;
}
