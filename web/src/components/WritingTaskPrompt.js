import React from "react";

const listStyle = { margin: 0, paddingLeft: 22, lineHeight: 1.75 };

const cleanWritingTitle = (value = "") => {
  const text = String(value || "").replace(/^Schreiben:\s*/i, "").trim();
  if (!text) return "Schreibaufgabe";
  const firstSentence = text.match(/^.*?[.!?](?:\s|$)/)?.[0]?.trim();
  return firstSentence || text;
};

const getLeadInstruction = (value = "", title = "") => {
  const text = String(value || "").replace(/^Schreiben:\s*/i, "").trim();
  const remainder = text.slice(title.length).trim();
  if (!remainder) return "";
  return remainder.split(/Bearbeiten Sie (?:alle|folgende|diese) Punkte\s*:/i)[0].trim();
};

export default function WritingTaskPrompt({ lesson }) {
  const rawTopic = lesson?.writingTopic || `Schreibe einen Text zum Thema „${lesson?.title || "das Lektionsthema"}“.`;
  const title = cleanWritingTitle(rawTopic);
  const isC1 = String(lesson?.level || "").toUpperCase() === "C1";
  const rawLead = getLeadInstruction(rawTopic, title);
  const lead = isC1 ? rawLead.replace(/Verfassen Sie[^.!?]*[.!?]\s*/gi, "").replace(/Bearbeiten Sie[^.!?]*[.!?]\s*/gi, "").trim() : rawLead;
  const wordRange = isC1 ? rawLead.match(/\d+\s*[–-]\s*\d+\s*Wörtern|(?:etwa|ca\.)\s*\d+\s*Wörtern/i)?.[0] : null;
  const bullets = Array.isArray(lesson?.writingPromptBullets)
    ? lesson.writingPromptBullets.filter(Boolean)
    : [];
  const taskNote = String(lesson?.writingTaskNote || "").trim();

  return (
    <div className="workbook-writing-prompt" style={{ border: "1px solid #bfdbfe", borderRadius: 14, padding: 14, background: "#eff6ff", color: "#1e3a8a", display: "grid", gap: 10, lineHeight: 1.65 }}>
      <div style={{ display: "grid", gap: 4 }}>
        <strong style={{ fontSize: "0.82rem", letterSpacing: ".04em", textTransform: "uppercase" }}>Schreibaufgabe</strong>
        <strong style={{ fontSize: "1.05rem" }}>{title}</strong>
      </div>
      {wordRange ? <span>Wortumfang: {wordRange.replace(/Wörtern/i, 'Wörter')}</span> : null}
      {lead ? <p style={{ margin: 0 }}>{lead}</p> : null}
      {bullets.length ? (
        <div style={{ display: "grid", gap: 6 }}>
          <strong>{isC1 ? 'Inhaltspunkte:' : 'Bearbeiten Sie diese Punkte:'}</strong>
          <ul style={listStyle}>
            {bullets.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}
          </ul>
        </div>
      ) : null}
      {taskNote ? <p data-writing-task-note="true" style={{ margin: 0, color: "#334155" }}>{taskNote}</p> : null}
    </div>
  );
}

export const __TESTING__ = { cleanWritingTitle, getLeadInstruction };
