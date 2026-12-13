import React, { useState } from "react";
import a2Parts from "../data/osdA2Listening.json";
import a1Parts from "../data/osdA1Listening.json";
import { getBackendUrl } from "../services/backendUrl";

export async function requestListening(idToken, payload, level = "A1") {
  const response = await fetch(
    getBackendUrl() + `/course-media/${level.toLowerCase()}/osd-listening`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + idToken,
      },
      body: JSON.stringify(payload),
    },
  );
  if (!response.ok) throw new Error("Hören unavailable");
  return response.json();
}

function Player({ idToken, part, level }) {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  async function load() {
    setLoading(true);
    setError(false);
    try {
      const track = await requestListening(idToken, { action: "audio", part }, level);
      if (!track.url) throw new Error();
      setUrl(track.url);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }
  return url ? (
    <audio
      aria-label={"Aufgabe " + part}
      controls
      autoPlay
      style={{ width: "100%" }}
      src={url}
      onError={() => {
        setError(true);
        setUrl("");
      }}
    />
  ) : (
    <div>
      {error && (
        <p role="alert">
          Audio nicht verfügbar. Bitte versuchen Sie es erneut.
        </p>
      )}
      <button type="button" disabled={!idToken || loading} onClick={load}>
        {loading ? "Laden …" : error ? "Erneut laden" : "▶ Audio starten"}
      </button>
    </div>
  );
}

export default function OsdListening({ answers, change, result, idToken, level }) {
  const multi = level === "A2";
  const parts = multi ? a2Parts : a1Parts;
  const offset = i => parts.slice(0, i).reduce((sum, p) => sum + p.questions.length, 0);
  const [active, setActive] = useState(0);
  const part = parts[active];
  return (
    <>
      <div className="za-actions">
        {parts.map((item, i) => (
          <button
            key={i}
            aria-pressed={active === i}
            style={active === i ? { background: "#922238" } : {}}
            onClick={() => setActive(i)}
          >
            Aufgabe {i + 1} ·{" "}
            {answers.slice(offset(i), offset(i+1)).filter(v => Array.isArray(v) ? v.length : v?.trim()).length}/{item.questions.length}
          </button>
        ))}
      </div>
      <h3>{part.title}</h3>
      <p>
        {active === 1
          ? "Hören Sie die Nachricht und ergänzen Sie die fünf Angaben."
          : multi ? "Hören Sie zu und wählen Sie alle passenden Antworten." : "Hören Sie zu und wählen Sie jeweils die richtige Antwort."}
      </p>
      <Player level={level} key={active} part={active + 1} idToken={idToken} />
      {part.questions.map(({ question, options }, j) => {
        const i = offset(active) + j;
        const selected = answers[i] || [];
        const item = result?.items[i];
        return (
          <article key={i}>
            {options ? (
              <fieldset>
                <legend>
                  <strong>
                    {i + 1}. {question}
                  </strong>
                </legend>
                {options.map((option, n) => (
                  <label key={n} style={{ display: "block", padding: "8px 0" }}>
                    <input
                      type={multi ? "checkbox" : "radio"}
                      disabled={!!result}
                      name={"osd-listening-" + i}
                      checked={multi ? selected.includes(n) : answers[i] === String(n)}
                      onChange={() => {
                        if (!multi) return change(i, String(n));
                        const next = selected.includes(n) ? selected.filter(x => x !== n) : [...selected, n];
                        change(i, next.length ? next : null);
                      }}
                    />{" "}
                    {option}
                  </label>
                ))}
              </fieldset>
            ) : (
              <label className="za-row">
                {i + 1}. {question}
                <input
                  readOnly={!!result}
                  autoComplete="off"
                  maxLength={100}
                  value={answers[i] || ""}
                  onChange={(e) => change(i, e.target.value)}
                />
              </label>
            )}
            {item && (
              <div>
                <b>
                  {result.correct[i]
                    ? "✓ Richtig"
                    : "Lösung: " +
                      (Array.isArray(item.answer) ? item.answer.map(n => options[n]).join(", ") : options ? options[Number(item.answer)] : item.answer)}
                </b>
                <br />„{item.evidence}“
              </div>
            )}
          </article>
        );
      })}
      {active < 2 && (
        <button onClick={() => setActive(active + 1)}>
          Weiter zu Aufgabe {active + 2} →
        </button>
      )}
    </>
  );
}
