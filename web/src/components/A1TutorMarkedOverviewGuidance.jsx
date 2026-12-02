import React from "react";
import { styles } from "../styles";

export const A1_TUTOR_MARKED_OVERVIEW_GUIDANCE =
  "Use Music to practise pronunciation and vocabulary with the lesson song, when available. Read the notes and examples in Grammar, then open Workbook and complete every required Teil. Select your answers or type them in the answer fields. Use Game to practise what you have learned. Music and Game are optional and do not affect your assignment marks. Your answers are saved as drafts. Open Review & Submit, check your answers and press Submit Assignment.";

export default function A1TutorMarkedOverviewGuidance() {
  return (
    <div
      data-a1-tutor-marked-grammar-guidance="true"
      style={{
        ...styles.card,
        margin: 0,
        border: "1px solid #bfdbfe",
        background: "#eff6ff",
        display: "grid",
        gap: 8,
      }}
    >
      <strong>How to complete this assignment</strong>
      <p style={{ margin: 0, lineHeight: 1.7 }}>{A1_TUTOR_MARKED_OVERVIEW_GUIDANCE}</p>
    </div>
  );
}
