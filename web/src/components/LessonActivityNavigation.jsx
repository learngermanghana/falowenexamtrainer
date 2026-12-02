import React, { lazy, Suspense, useEffect, useRef } from "react";
import TopicGame from "./TopicGame";
import { getTopicGame } from "../data/topicGames";
import { missionById } from "../data/a1ChapterGames";
import "./LessonActivityNavigation.css";

const InlineA1ChapterGame = lazy(() => import("./InlineA1ChapterGame"));

function ActivityRow({ label, tabs, activeKey, onSelect, isLocked, primary = false }) {
  const rowRef = useRef(null);
  useEffect(() => {
    const row = rowRef.current;
    const selected = row.querySelector('[aria-pressed="true"]');
    if (!selected || row.scrollWidth <= row.clientWidth) return;
    const rowBounds = row.getBoundingClientRect();
    const buttonBounds = selected.getBoundingClientRect();
    if (buttonBounds.right > rowBounds.right) row.scrollLeft += buttonBounds.right - rowBounds.right;
    else if (buttonBounds.left < rowBounds.left) row.scrollLeft -= rowBounds.left - buttonBounds.left;
  }, [activeKey]);

  return (
    <div
      ref={rowRef}
      className={primary ? "lesson-activity-row lesson-activity-primary" : "lesson-activity-row"}
      role="group"
      aria-label={label}
    >
      {tabs.map(({ key, label: tabLabel, description }) => {
        const locked = isLocked(key);
        return (
          <button
            key={key}
            type="button"
            aria-pressed={key === activeKey}
            aria-label={description ? `${tabLabel} · ${description}` : undefined}
            disabled={locked}
            title={locked ? "Locked until timed work starts" : undefined}
            onClick={() => onSelect(key)}
          >
            {tabLabel}
          </button>
        );
      })}
    </div>
  );
}

export function LessonActivityNavigation({
  label, primary, workbook, activeKey, onSelect, isLocked = () => false,
  workbookNavigation = false, navigationRef,
}) {
  const unlocked = workbook.find(({ key }) => !isLocked(key));
  const workbookOpen = workbook.some(({ key }) => key === activeKey);
  const primaryTabs = [
    ...primary,
    { key: "workbook", label: "Workbook" },
    { key: "game", label: "Game" },
  ];

  return (
    <nav
      ref={navigationRef}
      className="lesson-activity-navigation"
      aria-label={label}
      data-workbook-tab-navigation={workbookNavigation ? "" : undefined}
    >
      <ActivityRow
        label={label}
        primary
        tabs={primaryTabs}
        activeKey={workbookOpen ? "workbook" : activeKey}
        isLocked={(key) => key === "workbook" ? !unlocked : isLocked(key)}
        onSelect={(key) => {
          if (key !== "workbook") onSelect(key);
          else if (!workbookOpen && unlocked) onSelect(unlocked.key);
        }}
      />
      {workbookOpen && (
        <ActivityRow label="Workbook sections" tabs={workbook} activeKey={activeKey} onSelect={onSelect} isLocked={isLocked} />
      )}
    </nav>
  );
}

export function LessonGamePanel({ assignmentKey, level, day }) {
  const game = getTopicGame(level, day);
  if (game) return <div className="lesson-inline-game"><TopicGame key={level + ":" + day} game={game} /></div>;

  const mission = assignmentKey ? missionById(assignmentKey) : null;
  if (mission) return <Suspense fallback={<p role="status">Loading chapter game…</p>}><InlineA1ChapterGame key={mission.id} mission={mission}/></Suspense>;
  return <section className="lesson-activity-panel" aria-label="Game"><h2>Game practice</h2><p>No chapter game is published for this lesson yet.</p></section>;
}
