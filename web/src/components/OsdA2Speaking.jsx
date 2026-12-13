import React, { useState } from "react";
import cards from "../data/osdA2Speaking.json";
import { Playback } from "./OsdA1Speaking";
import { Timer } from "./OsdA1";
import "./SpeakingExamDesign.css";

const parts = [
  "Sich vorstellen",
  "Ein Thema präsentieren",
  "Gemeinsam etwas planen",
];
const points = [6, 9, 10];

function Prompts({ items }) {
  return (
    <ol>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ol>
  );
}

function Dialogue({ lines }) {
  const [role, setRole] = useState(0);
  const [turn, advance] = useState(0);
  const partner = role === 0 ? turn - 1 : turn;
  return (
    <article>
      <label>
        Ihre Rolle{" "}
        <select
          value={role}
          onChange={(e) => {
            setRole(Number(e.target.value));
            advance(0);
          }}
        >
          <option value={0}>Partner A</option>
          <option value={1}>Partner B</option>
        </select>
      </label>
      <p aria-live="polite">{partner < 0 ? "Sie beginnen." : lines[partner]}</p>
      {turn < lines.length ? (
        <div key={turn}>
          <details>
            <summary>Beispiel für Ihre Antwort</summary>
            {lines[turn + role]}
          </details>
          <button onClick={() => advance(turn + 2)}>Nächster Beitrag →</button>
        </div>
      ) : (
        <button onClick={() => advance(0)}>Dialog wiederholen</button>
      )}
    </article>
  );
}

export default function OsdA2Speaking({ uid }) {
  const key = "falowen:osd:A2:speaking:v2:" + uid;
  const [done, setDone] = useState(() => {
    try {
      return (uid && JSON.parse(localStorage.getItem(key))) || {};
    } catch {
      return {};
    }
  });
  const [index, choose] = useState(null);
  const [step, setStep] = useState(-1);
  const [start, setStart] = useState(0);
  const [busy, lock] = useState(false);
  const [warn, setWarn] = useState(false);
  const [scores, setScores] = useState([]);
  const card = cards[index];
  const prep = step === -1;
  function begin(i) {
    choose(i);
    setStep(-1);
    setStart(Date.now());
    setScores([]);
  }
  function finish() {
    if (step < 2) {
      setStep(step + 1);
      return;
    }
    const next = {
      ...done,
      [index]: scores.reduce((a, b) => a + Number(b), 0),
    };
    setDone(next);
    try {
      if (uid) localStorage.setItem(key, JSON.stringify(next));
    } catch {
      setWarn(true);
    }
    setStep(3);
  }
  return (
    <section className="speaking-exam-page" lang="de">
      <div className="speaking-practice-home">
        <span className="speaking-eyebrow">ÖSD A2 · SPRECHEN</span>
        {warn && <p role="alert">Speichern im Browser nicht möglich.</p>}
        {!card ? (
          <>
            <header>
              <h2>8 Sprechübungen</h2>
              <p>10 Min. Vorbereitung · 10–15 Min. Sprechen · 25 Punkte</p>
              <p>
                {Object.keys(done).length} von 8 abgeschlossen · Selbstbewertung
                in diesem Browser
              </p>
            </header>
            <div className="speaking-part-cards">
              {cards.map((c, i) => (
                <button key={c.title} onClick={() => begin(i)}>
                  <span>{i + 1}</span>
                  <span>
                    <strong>{c.title}</strong>
                    <small>{c.plan}</small>
                    {done[i] != null && <small>✓ {done[i]} / 25 Punkte</small>}
                  </span>
                  <span>→</span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <button disabled={busy} onClick={() => choose(null)}>
              ← Alle Sprechübungen
            </button>
            <header>
              <h2>{card.title}</h2>
            </header>
            {step === 3 ? (
              <>
                <h3>Selbstbewertung · {done[index]} / 25 Punkte</h3>
                {parts.map((name, i) => (
                  <p key={name}>
                    {name} · {scores[i]} / {points[i]}
                  </p>
                ))}
                <p>
                  Übungsziel: 12 Punkte. Die Punktzahl ist Ihre eigene
                  Einschätzung.
                </p>
                <button
                  className="speaking-start-part"
                  onClick={() => begin(index)}
                >
                  Noch einmal üben
                </button>
              </>
            ) : (
              <>
                <div>
                  {prep ? "Vorbereitung" : "Sprechzeit"} ·{" "}
                  <Timer key={start} start={start} minutes={prep ? 10 : 15} />
                </div>
                {prep ? (
                  <>
                    <h3>Teil 2 · Präsentation</h3>
                    <Prompts items={card.questions} />
                    <h3>Teil 3 · {card.plan}</h3>
                    <p>{card.context}</p>
                    <Prompts items={card.cues} />
                    <button
                      className="speaking-start-part"
                      onClick={() => {
                        setStart(Date.now());
                        setStep(0);
                      }}
                    >
                      Sprechen starten →
                    </button>
                  </>
                ) : (
                  <div key={step}>
                    <h3>
                      Teil {step + 1} · {parts[step]}
                    </h3>
                    {step === 0 ? (
                      <>
                        <Prompts items={card.intro} />
                        <details>
                          <summary>Zwei Prüferfragen aufdecken</summary>
                          <Prompts items={card.follow} />
                        </details>
                      </>
                    ) : step === 1 ? (
                      <>
                        <p>
                          Sprechen Sie 1½ bis 2 Minuten über „{card.title}“.
                        </p>
                        <Prompts items={card.questions} />
                      </>
                    ) : (
                      <>
                        <h4>{card.plan}</h4>
                        <p>{card.context}</p>
                        <Prompts items={card.cues} />
                        <details>
                          <summary>Redemittel</summary>
                          <p>
                            Ich schlage vor, dass … · Was hältst du davon, wenn
                            …? · Einverstanden! · Wie wäre es stattdessen am …?
                            · Gut, dann treffen wir uns am Samstag um 14 Uhr vor
                            dem Bahnhof!
                          </p>
                        </details>
                        <Dialogue lines={card.dialog} />
                      </>
                    )}
                    <Playback onBusy={lock} />
                    <details>
                      <summary>
                        {
                          [
                            "Muster-Selbstvorstellung",
                            "Muster-Präsentation",
                            "Musterdialog",
                          ][step]
                        }
                      </summary>
                      {step === 0
                        ? card.model
                        : step === 1
                          ? card.speech
                          : card.dialog.map((line, i) => (
                              <p key={i}>
                                <b>Partner {i % 2 ? "B" : "A"}</b> {line}
                              </p>
                            ))}
                    </details>
                    <p>
                      <label>
                        Selbstbewertung · Punkte von {points[step]}{" "}
                        <select
                          disabled={busy}
                          value={scores[step] ?? ""}
                          onChange={(e) =>
                            setScores([
                              ...scores.slice(0, step),
                              e.target.value,
                            ])
                          }
                        >
                          <option value="">—</option>
                          {Array.from({ length: points[step] + 1 }, (_, i) => (
                            <option key={i}>{i}</option>
                          ))}
                        </select>
                      </label>
                    </p>
                    <button
                      className="speaking-start-part"
                      disabled={busy || !scores[step]}
                      onClick={finish}
                    >
                      {step === 2
                        ? "Übung abschließen"
                        : "Weiter zu Teil " + (step + 2)}
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}
