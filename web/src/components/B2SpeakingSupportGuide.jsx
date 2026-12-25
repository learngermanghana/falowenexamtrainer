import React from "react";
import { getB2TopicCollocations } from "../data/b2TopicCollocations";

const DAY_3_POINTS = [
  "Einkäufe und Mahlzeiten im Voraus planen",
  "Nur die Mengen kaufen, die man braucht",
  "Reste verwerten oder einfrieren",
  "Krummes Obst und Gemüse nutzen",
  "Überschüssige Lebensmittel weitergeben",
];

export function getB2SpeakingPractice(lesson) {
  const day = Number(lesson?.day);
  const question = lesson?.speakingBuilder?.question ||
    String(lesson?.speakingTopic || lesson?.topic || "").replace(/^Sprechen:\s*/i, "");
  const entries = getB2TopicCollocations(day)?.entries || [];
  const points = day === 3 ? DAY_3_POINTS : [...new Set(
    entries.map(([phrase]) => phrase.replace(/\s*\+\s*(?:Akk|Dat|Gen|Nom)\.?\s*$/i, "").trim()).filter(Boolean),
  )].slice(0, 5);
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
              {points.map((point) => <li key={point}>{point}</li>)}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
