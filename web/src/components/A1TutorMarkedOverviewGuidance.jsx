import React from "react";
import { styles } from "../styles";

const music = "Listen to the lesson song, when available, and practise your pronunciation and vocabulary.";
const grammar = "Read the notes and examples to understand today's topic.";
const workbook = "Complete every required Teil in Workbook. Select answers beside the questions or type in the answer fields.";
const game = "Practise what you have learned through interactive German games.";
const submit = "Your answers are saved as drafts. Open Review & Submit, check your answers and press Submit Assignment.";
const optional = "Music and Game are optional learning activities and do not affect your assignment marks.";

export const A1_TUTOR_MARKED_OVERVIEW_GUIDANCE = [
  "Music: " + music,
  "Grammar: " + grammar,
  "Workbook: " + workbook,
  "Game: " + game,
  "Review & Submit: " + submit,
  optional,
].join(" ");

export default function A1TutorMarkedOverviewGuidance({
  hasGrammar = true,
  firstWorkbook = false,
  groupedAssignment = false,
  submitLabel = "Review & Submit",
}) {
  const workbookCopy = firstWorkbook
    ? "Open Workbook, then Reading + Questions. Read the short text and answer the questions on the same page."
    : groupedAssignment
      ? "Open Workbook and complete the Assignment. Follow any timed instructions shown there."
      : workbook;
  const submitCopy = groupedAssignment
    ? "Follow the assignment's submission instructions and review your answers. If the task is timed, follow its submission deadline."
    : submit.replace("Review & Submit", submitLabel);
  const activities = [
    ["Music", music],
    ...(hasGrammar ? [["Grammar", grammar]] : []),
    ["Workbook", workbookCopy],
    ["Game", game],
    [submitLabel, submitCopy],
  ];

  return (
    <section
      aria-label="How to use this lesson"
      data-a1-tutor-marked-grammar-guidance="true"
      data-a1-day1-combined-guidance={firstWorkbook ? "true" : undefined}
      style={{
        ...styles.card,
        margin: 0,
        border: "1px solid #bfdbfe",
        background: "#f8fbff",
        display: "grid",
        gap: 10,
      }}
    >
      <strong>How to use this lesson</strong>
      <dl style={{ display: "grid", gap: 8, margin: 0 }}>
        {activities.map(([label, description]) => (
          <div key={label} style={{ display: "grid", gap: 2, paddingBottom: 8, borderBottom: "1px solid #e2e8f0" }}>
            <dt style={{ fontWeight: 700, color: "#1e3a8a" }}>{label}</dt>
            <dd style={{ margin: 0, color: "#334155", lineHeight: 1.6 }}>{description}</dd>
          </div>
        ))}
      </dl>
      <p style={{ margin: 0, color: "#475569", fontSize: ".875rem", lineHeight: 1.6 }}>{optional}</p>
    </section>
  );
}
