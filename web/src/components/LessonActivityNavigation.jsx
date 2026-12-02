import React, { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import TopicGame from "./TopicGame";
import { getTopicGame } from "../data/topicGames";
import { missionById } from "../data/a1ChapterGames";
import "./LessonActivityNavigation.css";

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
  workbookNavigation = false, navigationRef, compact = false,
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
      className={compact ? "lesson-activity-navigation lesson-activity-navigation--compact" : "lesson-activity-navigation"}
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
  if (game) return <TopicGame game={game} />;

  const mission = assignmentKey ? missionById(assignmentKey) : null;
  return (
    <section className="lesson-activity-panel" aria-label="Game">
      <h2>{mission ? mission.name : "Falowen Games"}</h2>
      <p>{mission ? "Practise the German from this chapter." : "Practise German with an adventure in Falowen City."} Game practice is optional.</p>
      <Link to={mission ? `/campus/games?chapter=${encodeURIComponent(mission.id)}` : "/campus/games"}>
        {mission ? "Play chapter game" : "Open Falowen Games"}
      </Link>
    </section>
  );
}
