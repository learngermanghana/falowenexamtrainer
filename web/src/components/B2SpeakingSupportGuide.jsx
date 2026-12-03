import React, { useMemo, useState } from "react";


const MODE = {
  FULL: "full",
  LIGHT: "light",
  EXAM: "exam",
};

const listStyle = { margin: 0, paddingLeft: 22, lineHeight: 1.7 };

const normalizeQuestion = (lesson) =>
  lesson?.speakingBuilder?.question || String(lesson?.speakingTopic || lesson?.topic || "").replace(/^Sprechen:\s*/i, "");

const fallbackBranches = (lesson) => {
  const questions = Array.isArray(lesson?.topicQuestions) ? lesson.topicQuestions : [];
  const phrases = Array.isArray(lesson?.phrases) ? lesson.phrases : [];
  const vocabulary = Array.isArray(lesson?.vocabulary) ? lesson.vocabulary : [];
  return questions.slice(0, 5).map((question, index) => ({
    id: `fallback-${index}`,
    title: `Punkt ${index + 1}`,
    prompt: question,
    keywords: vocabulary.slice(index, index + 4),
    example: `Entwickle diesen Punkt mit einem Grund und einem konkreten Beispiel aus Alltag, Schule, Beruf oder Gesellschaft.`,
    starter: phrases[index] || "Ein wichtiger Punkt ist, dass ...",
  }));
};

const normalizeBranches = (lesson) => {
  const raw = lesson?.speakingBuilder?.branches;
  const branches = Array.isArray(raw) && raw.length ? raw : fallbackBranches(lesson);
  return branches.map((branch, index) => ({
    ...branch,
    id: branch.id || `${index}-${branch.title || "punkt"}`,
    title: branch.title || `Punkt ${index + 1}`,
    prompt: branch.prompt || branch.question || branch.leitfrage || `Was kannst du zu „${branch.title || `Punkt ${index + 1}`}“ sagen?`,
    example: branch.example || branch.model || branch.development || "Erkläre zuerst deine Aussage, begründe sie und gib danach ein konkretes Beispiel.",
    starter: branch.starter || branch.sentenceStarter || "Ein wichtiger Aspekt besteht darin, dass ...",
  }));
};

export default function B2SpeakingSupportGuide({ lesson }) {
  const [mode, setMode] = useState(MODE.FULL);
  const question = normalizeQuestion(lesson);
  const branches = useMemo(() => normalizeBranches(lesson), [lesson]);
  const plan = lesson?.speakingBuilder?.plan || [];
  const starters = lesson?.speakingBuilder?.starters || [];

  const showPlan = mode === MODE.FULL && (plan.length > 0 || starters.length > 0);

  return (
    <div className={showPlan ? "workbook-speaking-layout workbook-speaking-layout--with-plan" : "workbook-speaking-layout"}>
      <div className="workbook-speaking-main">
        <div className="workbook-speaking-question"><strong>Sprechfrage:</strong> {question}</div>

        <div className="workbook-support-tabs" role="group" aria-label="Sprechhilfe">
          <button type="button" onClick={() => setMode(MODE.FULL)} aria-pressed={mode === MODE.FULL}>Mit Hilfe</button>
          <button type="button" onClick={() => setMode(MODE.LIGHT)} aria-pressed={mode === MODE.LIGHT}>Weniger Hilfe</button>
          <button type="button" onClick={() => setMode(MODE.EXAM)} aria-pressed={mode === MODE.EXAM}>Prüfungsmodus</button>
        </div>

        {mode !== MODE.EXAM ? (
          <div className="workbook-task-points">
            <div><strong>So baust du einen B2-Punkt:</strong><div>Aussage → Grund → konkretes Beispiel → Folge / Bewertung</div></div>
            {branches.map((branch) => (
              <article key={branch.id}>
                <h3>{branch.title}</h3>
                <div><strong>Leitfrage:</strong> {branch.prompt}</div>
                {(branch.keywords || []).length ? <div><strong>Ideen:</strong> {(branch.keywords || []).join(" · ")}</div> : null}
                {mode === MODE.FULL ? <>
                  <div><strong>So kannst du den Punkt entwickeln:</strong> {branch.example}</div>
                  <div><strong>Satzanfang:</strong> {branch.starter}</div>
                </> : null}
              </article>
            ))}
          </div>
        ) : (
          <div className="workbook-speaking-question">
            <strong>Jetzt ohne Hilfe:</strong>
            <p style={{ margin: 0 }}>Sprich 2–3 Minuten. Beantworte die Aufgabe selbstständig und entwickle mindestens drei Punkte mit Gründen und Beispielen.</p>
          </div>
        )}
      </div>

      {showPlan && (
        <aside className="workbook-speaking-plan" aria-label="Sprechplan und Redemittel">
          {plan.length > 0 && (
            <div><strong>Aufbau deiner Antwort</strong><ol style={listStyle}>{plan.map((item) => <li key={item}>{item}</li>)}</ol></div>
          )}
          {starters.length > 0 && (
            <div><strong>Nützliche Satzanfänge</strong><ul style={listStyle}>{starters.map((item) => <li key={item}>{item}</li>)}</ul></div>
          )}
        </aside>
      )}
    </div>
  );
}
