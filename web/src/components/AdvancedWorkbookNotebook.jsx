import React from "react";
import { courseSchedules } from "../data/courseSchedule";
import { AdvancedLessonNotes } from "./RevisionNotes";

export function AdvancedWorkbookNotebook({ level, day, view }) {
  const entry = courseSchedules[level]?.find(lesson => Number(lesson.day) === Number(day));
  return <AdvancedLessonNotes level={level} day={day} view={view} title={entry?.topic || entry?.title || ""} />;
}
