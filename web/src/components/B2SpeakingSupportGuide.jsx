import React from "react";
import { B2_SPEAKING_NOTES } from "../data/b2SpeakingNotes";

export function getB2SpeakingPractice(lesson) {
  const day = Number(lesson?.day);
  const question = lesson?.speakingBuilder?.question ||
    String(lesson?.speakingTopic || lesson?.topic || "").replace(/^Sprechen:\s*/i, "");
  const points = B2_SPEAKING_NOTES[day] || [];
  return { question, points };
}

export default function B2SpeakingSupportGuide({ lesson }) {
  const { question, points } = getB2SpeakingPractice(lesson);
  return (
    <div className="workbook-speaking-layout">
      <div className="workbook-speaking-main">
        <div className="workbook-speaking-question"><strong>Sprechfrage:</strong> {question}</div>
        {points.length > 0 && (
          <div className="workbook-task-points">
            <strong>Ideen für deine Antwort</strong>
            <ul style={{ margin: 0, paddingInlineStart: 20, lineHeight: 1.7 }}>
              {points.map(([label, cue]) => <li key={label}><strong>{label}:</strong> {cue}</li>)}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
