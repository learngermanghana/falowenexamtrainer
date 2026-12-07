import React from "react";
import C1AcademicExamPractice from "./C1AcademicExamPractice";
import GuidedWritingWorkspace from "./GuidedWritingWorkspace";
import { getC1Phase2Lesson } from "../data/c1Phase2Lessons";
import { getStandardLessonStorageKey, getStandardWritingCloudField } from "../data/standardLessonJourney";

export const getC1DirectWritingTask = (day) => {
  const task = getC1Phase2Lesson(day);
  return task?.skill === "Schreiben" ? task : null;
};

export const getC1DirectWritingConfig = (day) => {
  const task = getC1DirectWritingTask(day);
  if (!task) return null;
  return {
    level: "C1", day: Number(day),
    taskType: task.part === 2 ? "Formelle E-Mail" : "Forumsbeitrag / Stellungnahme",
    title: task.title,
    topic: [task.instruction, ...task.prompts].join("\n"),
    targetWords: task.part === 2 ? 120 : 230,
    questions: [],
  };
};

export default function C1DirectWriting({ lesson, onStatusChange }) {
  const config = getC1DirectWritingConfig(lesson.day);
  if (!config) return null;
  return <>
    <C1AcademicExamPractice day={lesson.day} tab="write" directWriting />
    <GuidedWritingWorkspace compact config={config}
      storageKey={getStandardLessonStorageKey(lesson, "writing")}
      cloudField={getStandardWritingCloudField(lesson)}
      onStatusChange={onStatusChange} />
  </>;
}
