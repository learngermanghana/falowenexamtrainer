import React, { useContext, useEffect, useRef, useSyncExternalStore } from "react";
import CurriculumGame from "./CurriculumGame";
import { ReadingStudentContext } from "../services/savedReadingPhrases";
import { getTopicGame } from "../data/topicGames";
import { missionById } from "../data/a1ChapterGames";
import { getMuted, playSound, prepareStoryAudio, setMuted, subscribeToMute } from "../services/feedbackAudio";
import { NotesButton } from "./RevisionNotes";
import "./LessonActivityNavigation.css";

export function ActivityRow({ label, tabs, activeKey, onSelect, isLocked, primary = false, detailed = false, accessory }) {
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
            {detailed ? <><span>{tabLabel}</span>{description && <small>{description}</small>}</> : tabLabel}
          </button>
        );
      })}
      {accessory}
    </div>
  );
}

export function LessonActivityNavigation({
  label, primary, workbook, activeKey, onSelect, isLocked = () => false,
  workbookNavigation = false, navigationRef, compact = false, showGame = true, notes,
}) {
  const muted = useSyncExternalStore(subscribeToMute, getMuted, () => false);
  const unlocked = workbook.find(({ key }) => !isLocked(key));
  const workbookOpen = workbook.some(({ key }) => key === activeKey);
  const primaryTabs = [
    ...primary,
    { key: "workbook", label: compact ? "Assignment" : "Workbook" },
    ...(showGame ? [{ key: "game", label: "Game" }] : []),
  ];

  return (
    <nav
      ref={navigationRef}
      className={["lesson-activity-navigation", compact && "lesson-activity-navigation--compact", notes && "lesson-activity-navigation--with-notes"].filter(Boolean).join(" ")}
      data-feedback-silent={notes ? "" : undefined}
      aria-label={label}
      data-workbook-tab-navigation={workbookNavigation ? "" : undefined}
    >
      <ActivityRow
        label={label}
        primary
        accessory={notes && <NotesButton {...notes} />}
        tabs={primaryTabs}
        activeKey={workbookOpen ? "workbook" : activeKey}
        isLocked={(key) => key === "workbook" ? !unlocked : isLocked(key)}
        onSelect={(key) => {
          if (key === "game" && activeKey !== key) prepareStoryAudio();
          if (key !== "workbook") onSelect(key);
          else if (!workbookOpen && unlocked) onSelect(unlocked.key);
        }}
      />
      {workbookOpen && (
        <ActivityRow label={compact ? "Assignment sections" : "Workbook sections"} detailed={compact} tabs={workbook} activeKey={activeKey} onSelect={onSelect} isLocked={isLocked} />
      )}
      {!notes && activeKey !== "game" && (
        <button
          type="button"
          className="lesson-feedback-toggle"
          aria-label="Feedback sounds"
          aria-pressed={!muted}
          data-feedback-silent=""
          onClick={() => {
            setMuted(!muted);
            if (muted) playSound("click");
          }}
        >
          {muted ? "Feedback sounds off" : "Feedback sounds on"}
        </button>
      )}
    </nav>
  );
}

export function LessonGamePanel({ assignmentKey, level, day, onBackToStudy }) {
  const uid = useContext(ReadingStudentContext);
  const game = getTopicGame(level, day);
  const mission = assignmentKey ? missionById(assignmentKey) : null;
  const storageKey = uid ? "falowen:city:v1:" + uid : undefined;
  if (game || (mission && storageKey)) return <CurriculumGame chapter={mission} topic={game} storageKey={storageKey} onBackToStudy={onBackToStudy} />;
  return <section className="lesson-activity-panel" aria-label="Game"><p>{mission ? "Sign in to play this chapter game." : "No game is available for this lesson."}</p></section>;
}
