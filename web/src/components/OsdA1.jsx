import React, { useState, useEffect, useRef } from "react";
import OsdListening, { requestListening } from "./OsdListening";
import readingSets from "../data/osdA1Reading.json";
import a2Reading from "../data/osdA2Reading.json";
import a2Sets from "../data/osdA2.json";
import mockSets from "../data/osdA1.json";
import "./OsdA1.css";

const a1Modules = {
  lesen: ["Lesen", 25, 30],
  horen: ["Hören", null, 30],
  writing: ["Schreiben", 20, 15],
  speaking: ["Sprechen", 10, 25],
};
const a2Modules = {
  lesen: ["Lesen", 30, 30],
  horen: ["Hören", null, 30],
  writing: ["Schreiben", 30, 15],
  speaking: ["Sprechen", 15, 25],
};
const letters = "ABCDEF";
export function Timer({ start, minutes }) {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const left = Math.max(0, Math.ceil((start + minutes * 60000 - now) / 1000));
  return (
    <strong role="timer">
      {left
        ? Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0")
        : "Übungszeit vorbei · Sie können weiterarbeiten"}
    </strong>
  );
}

function Reading({ paper, answers, change, result }) {
  function question(label, i, options) {
    const solution = result?.expected[i];
    return (
      <label className="za-row" key={i}>
        <span>{label}</span>
        <select
          value={answers[i] || ""}
          disabled={!!result}
          onChange={(e) => change(i, e.target.value)}
        >
          <option value="">—</option>
          {options.map((v) => (
            <option key={v} value={v}>
              {v === "X" ? "X · Keine passende Anzeige" : v}
            </option>
          ))}
        </select>
        {solution && (
          <b>{solution === answers[i] ? "✓" : "Lösung: " + solution}</b>
        )}
      </label>
    );
  }
  return (
    <>
      <h3>Aufgabe 1 · Anzeigen zuordnen</h3>
      <p>
        Welche Anzeige passt? Verwenden Sie jede Nummer nur einmal.{" "}
        {paper.noMatch
          ? "Für eine Person passt keine Anzeige. Wählen Sie dann X."
          : "Eine Anzeige bleibt übrig."}
      </p>
      <div className="za-grid">
        {paper.ads.map((ad, i) => (
          <article key={i}>
            <b>Anzeige {i + 1}</b>
            <br />
            {ad}
          </article>
        ))}
      </div>
      {paper.sit.map((s, i) =>
        question(
          letters[i] + " · " + s,
          i,
          Array.from(paper.noMatch ? "123456X" : "123456"),
        ),
      )}
      {paper.article ? (
        <>
          <h3>Aufgabe 2 · Zeitungstext</h3>
          <p>Lesen Sie den Text und wählen Sie jeweils die richtige Antwort.</p>
          <article>{paper.article}</article>
          {paper.questions.map(([prompt, ...options], i) => (
            <fieldset key={i}>
              <legend>
                <strong>
                  {i + 1}. {prompt}
                </strong>
              </legend>
              {options.map((option, n) => {
                const letter = "abc"[n];
                return (
                  <label
                    key={letter}
                    style={{ display: "block", padding: "8px 0" }}
                  >
                    <input
                      name={"a2-" + i}
                      type="radio"
                      disabled={!!result}
                      checked={answers[5 + i] === letter}
                      onChange={() => change(5 + i, letter)}
                    />{" "}
                    {letter}) {option}
                    {result?.expected[5 + i] === letter && <b> ✓ Lösung</b>}
                  </label>
                );
              })}
            </fieldset>
          ))}
        </>
      ) : (
        <>
          <h3>Aufgabe 2 · Ja oder Nein?</h3>
          <p>Lesen Sie die Texte. Stimmen die Aussagen?</p>
          {paper.texts.map(([text, q1, q2], i) => (
            <div key={i}>
              <article>
                <b>Text {i + 1}</b>
                <br />
                {text}
              </article>
              {question(q1, 5 + 2 * i, ["JA", "NEIN"])}
              {question(q2, 6 + 2 * i, ["JA", "NEIN"])}
            </div>
          ))}
        </>
      )}
      <h3>Aufgabe 3 · Schilder</h3>
      <p>
        Welche Beschreibung passt zu welchem Schild?{" "}
        {paper.choices.length > paper.signs.length
          ? "Eine Beschreibung bleibt übrig."
          : "Verwenden Sie jeden Buchstaben nur einmal."}
      </p>
      <ol type="A">
        {paper.choices.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ol>
      {paper.signs.map((s, i) =>
        question(
          i + 1 + " · " + s,
          i + (paper.article ? 10 : 11),
          Array.from(letters.slice(0, paper.choices.length)),
        ),
      )}
    </>
  );
}

function Writing({ paper, answers, change, result }) {
  const mail = answers[5] || "";
  return (
    <>
      <h3>Aufgabe 1 · Formular ausfüllen · 5 Punkte</h3>
      <article>{paper.form}</article>
      <p>Verwenden Sie nur die Angaben aus der Aufgabe.</p>
      {paper.fields.map((f, i) => (
        <label className="za-row" key={i}>
          {f}
          <input
            autoComplete="off"
            maxLength={120}
            readOnly={!!result}
            value={answers[i] || ""}
            onChange={(e) => change(i, e.target.value)}
          />
          {result && <b>Muster: {result.form[i]}</b>}
        </label>
      ))}
      <h3>Aufgabe 2 · E-Mail · 10 Punkte</h3>
      {paper.mail.split(/•|\(\d\)/).map((v, i) => (
        <p key={i}>
          {i ? i + ". " : ""}
          {v}
        </p>
      ))}
      <label>
        Ihre E-Mail (ca. {paper.article ? "40–50" : "30"} Wörter)
        <textarea
          maxLength={3000}
          readOnly={!!result}
          rows="8"
          value={mail}
          onChange={(e) => change(5, e.target.value)}
        />
      </label>
      <small>{mail.trim().split(/\s+/).filter(Boolean).length} Wörter</small>
      {result && (
        <article>
          <b>Musterlösung</b>
          <p style={{ whiteSpace: "pre-line" }}>{result.example}</p>Haben Sie
          alle drei Punkte, eine Anrede und einen Gruß geschrieben?
        </article>
      )}
    </>
  );
}

function Speaking({ paper, index, answers, change, result }) {
  const tasks = [
    "Sich vorstellen · 4 Punkte",
    "Bildbeschreibung · 7 Punkte",
    "Rollenspiel · 8 Punkte",
  ];
  return (
    <>
      <p>
        Sprechen Sie laut, allein oder mit einer zweiten Person. Wortschatz und
        Grammatik zählen zusätzlich 6 Punkte.
      </p>
      {tasks.map((task, i) => (
        <article key={task}>
          <h3>
            Teil {i + 1} · {task}
          </h3>
          {i === 0 && (
            <>
              <p>
                {index === 0
                  ? "Wählen Sie vier Themen."
                  : "Stellen Sie sich mit diesen Angaben vor."}
              </p>
              {paper.topics}
            </>
          )}
          {i === 1 && (
            <>
              <p>Was sehen Sie? Wo sind die Personen? Was machen sie?</p>
              <div
                role="img"
                aria-label={"Bild " + (index + 1) + " zur Beschreibung"}
                className="za-picture"
                style={{
                  backgroundPosition:
                    (index % 2) * 100 +
                    "% " +
                    (Math.floor(index / 2) * 100) / 3 +
                    "%",
                }}
              />
              {result && <p>{result.pic}</p>}
            </>
          )}
          {i === 2 && (
            <>
              <p>{paper.role}</p>
              {result && <p>{result.dialog}</p>}
            </>
          )}
          <label>
            <input
              type="checkbox"
              disabled={!!result}
              checked={!!answers[i]}
              onChange={(e) => change(i, e.target.checked)}
            />{" "}
            Teil {i + 1} gesprochen
          </label>
        </article>
      ))}
    </>
  );
}

function A2Speaking({ paper, answers, change, result }) {
  return (
    <>
      <p>Sprechen Sie laut. Üben Sie die Planung mit einer zweiten Person.</p>
      {paper.speaking.map(([topic, prompt], i) => (
        <article key={topic}>
          <h3>
            Teil {i + 1} · {topic} · {[6, 9, 10][i]} Punkte
          </h3>
          {prompt.split("•").map((line, j) => (
            <p key={j}>
              {j > 0 ? "• " : ""}
              {line}
            </p>
          ))}
          <label>
            <input
              type="checkbox"
              disabled={!!result}
              checked={!!answers[i]}
              onChange={(e) => change(i, e.target.checked)}
            />{" "}
            Teil {i + 1} gesprochen
          </label>
        </article>
      ))}
      {result && (
        <article>
          <b>Redemittel für Teil 3</b>
          <p>{result.dialog}</p>
        </article>
      )}
    </>
  );
}

export default function OsdPractice({
  uid,
  idToken,
  section,
  date,
  setDate,
  level = "A1",
}) {
  const a2 = level === "A2";
  const modules = a2 ? a2Modules : a1Modules;
  const sections = Object.keys(modules);
  const individual = a2 && sections.includes(section);
  const skillsFor = (index) =>
    index === 0 ? sections : sections.filter((s) => s !== "horen");
  const doneCount = (record, index) =>
    skillsFor(index).filter((s) => record?.[s]?.result).length;
  const readingOnly = section === "lesen";
  const sets = readingOnly
    ? a2
      ? a2Reading
      : readingSets
    : a2
      ? a2Sets
      : mockSets;
  const listeningOnly = section === "horen";
  const key =
    uid &&
    (a2
      ? readingOnly
        ? "falowen:osd:A2:reading:v2:"
        : "falowen:osd:A2:" + (individual ? section : "mock") + ":v1:"
      : listeningOnly
        ? "falowen:osd:A1:listening:v1:"
        : readingOnly
          ? "falowen:osd:A1:reading:v1:"
          : "falowen:osd:A1:mock:v1:") + uid;
  const [records, setRecords] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) || {};
    } catch {
      return {};
    }
  });
  const [active, select] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [storageError, warn] = useState(false);
  const heading = useRef(null);
  const index = active?.index,
    skill = active?.skill;
  const attempt = records[index]?.[skill] || {};
  const { answers = [], result } = attempt;
  const count = doneCount(records[index], index);
  const total = skillsFor(index).length;
  const required = { lesen: a2 ? 15 : 16, horen: a2 ? 9 : 15, writing: 6, speaking: 3 }[
    skill
  ];
  const filled = answers.filter((v) =>
    typeof v === "string" ? v.trim() : v,
  ).length;
  function save(n, s, value) {
    const next = { ...records, [n]: { ...records[n], [s]: value } };
    setRecords(next);
    try {
      if (key) localStorage.setItem(key, JSON.stringify(next));
    } catch {
      warn(true);
    }
  }
  function open(n, s, reset = false) {
    if (reset || !records[n]?.[s])
      save(n, s, { start: Date.now(), answers: [] });
    select({ index: n, skill: s });
    setError("");
    heading.current?.focus();
  }
  function change(i, value) {
    const updated = answers.slice();
    updated[i] = value;
    save(index, skill, { ...attempt, answers: updated });
  }
  async function finish() {
    setBusy(true);
    setError("");
    try {
      if (skill === "horen") {
        const feedback = await requestListening(idToken, {
          action: "score",
          answers,
        }, level);
        save(index, skill, { ...attempt, result: feedback });
        heading.current?.focus();
        return;
      }
      const response = await fetch(
        a2 ? "/api/osd-a2/review" : "/api/osd-a1/review",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + idToken,
          },
          body: JSON.stringify({
            index,
            section: readingOnly ? "reading-only" : skill,
            answers: skill === "lesen" ? answers : [],
          }),
        },
      );
      if (!response.ok) throw new Error();
      const feedback = await response.json();
      save(index, skill, { ...attempt, result: feedback });
      heading.current?.focus();
    } catch {
      setError(
        "Die Lösungen konnten nicht geladen werden. Bitte prüfen Sie Ihre Verbindung und versuchen Sie es erneut.",
      );
    } finally {
      setBusy(false);
    }
  }
  const list = sections.includes(section) ? [section] : sections;
  const nextSkill =
    !individual &&
    !readingOnly &&
    !listeningOnly &&
    skillsFor(index).find((s) => !records[index]?.[s]?.result);
  return (
    <section className="osd-room za" lang="de">
      <header ref={heading} tabIndex={-1}>
        <small>FALOWEN &nbsp; / &nbsp; ÖSD ZERTIFIKAT {level}</small>
        <h2>
          {active
            ? listeningOnly
              ? "Hören · Übung 1"
              : (readingOnly ? "Lesetest " : "Modellsatz ") +
                (index + 1) +
                " · " +
                sets[index].title
            : listeningOnly
              ? "Hören · Einzeltraining"
              : readingOnly
                ? "Lesen · 8 Einzeltests"
                : section === "file"
                  ? "Prüfungstermin & Fortschritt"
                  : individual
                    ? modules[section][0] + " · 8 Einzelübungen"
                    : "8 Modellsätze · " +
                      (modules[section]?.[0] || "Prüfungstraining")}
        </h2>
        {!active && (
          <p>
            {a2 && listeningOnly ? "3 Aufgaben · 9 Fragen · 30 Punkte" : a2 && readingOnly
              ? "3 Aufgaben · 30 Minuten · 30 Punkte · Übungsziel 15 Punkte"
              : a2
                ? individual
                  ? modules[section][1] +
                    " Min. · " +
                    modules[section][2] +
                    " Punkte · Aufgaben aus den Modellsätzen, separater Fortschritt"
                  : "Lesen 30 Min. · Schreiben 30 Min. · Sprechen ca. 10–15 Min. · Hören in Modellsatz 1"
                : listeningOnly
                  ? "3 Aufgaben · 15 Fragen · 30 Punkte"
                  : readingOnly
                    ? "3 Aufgaben · 25 Minuten · 30 Punkte · Übungsziel 15 Punkte"
                    : "Lesen 25 Min. · Schreiben 20 Min. · Sprechen ca. 10 Min. · Hören in Modellsatz 1"}
          </p>
        )}
      </header>
      {storageError && (
        <p role="alert">
          Speichern im Browser nicht möglich. Bitte bleiben Sie auf dieser
          Seite.
        </p>
      )}
      {!active ? (
        <>
          {section === "file" && (
            <label>
              Prüfungstermin{" "}
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
          )}
          {listeningOnly ? (
            <p>
              Dieselben Aufnahmen wie in Modellsatz 1. Ihr Übungsergebnis wird
              separat in diesem Browser gespeichert.
            </p>
          ) : (
            <p>
              {
                sets.filter((_, i) =>
                  individual
                    ? records[i]?.[section]?.result
                    : readingOnly
                      ? records[i]?.lesen?.result
                      : doneCount(records[i], i) === skillsFor(i).length,
                ).length
              }{" "}
              von 8{" "}
              {readingOnly
                ? "Lesetests"
                : individual
                  ? "Übungen"
                  : "Modellsätzen"}{" "}
              abgeschlossen. Antworten und Fortschritt bleiben in diesem
              Browser.
            </p>
          )}
          <div className="za-grid">
            {(listeningOnly ? sets.slice(0, 1) : sets).map((paper, i) => (
              <article key={i}>
                <small>
                  {listeningOnly
                    ? "ÜBUNG"
                    : readingOnly
                      ? "LESETEST"
                      : "MODELLSATZ"}{" "}
                  {i + 1} ·{" "}
                  {listeningOnly
                    ? records[i]?.horen?.result
                      ? "✓ " + records[i].horen.result.points + " / 30 Punkte"
                      : a2 ? "9 Fragen" : "15 Fragen"
                    : readingOnly
                      ? records[i]?.lesen?.result
                        ? "✓ " + records[i].lesen.result.points + " / 30 Punkte"
                        : a2
                          ? "30 Min."
                          : "25 Min."
                      : individual
                        ? records[i]?.[section]?.result
                          ? "✓ Abgeschlossen"
                          : modules[section][1] + " Min."
                        : doneCount(records[i], i) === skillsFor(i).length
                          ? "✓ Abgeschlossen"
                          : doneCount(records[i], i) +
                            " / " +
                            skillsFor(i).length}
                </small>
                <h3>
                  {listeningOnly
                    ? a2 ? "Freizeitprogramm am Wochenende · Ein gemeinsamer Ausflug · Freizeit in der Nachbarschaft" : "Alltag in der Stadt · Wohnungsbesichtigung · Lieblingsorte"
                    : paper.title}
                </h3>
                <div className="za-actions">
                  {list
                    .filter((s) => skillsFor(i).includes(s))
                    .map((s) => (
                      <button key={s} onClick={() => open(i, s)}>
                        {modules[s][0]}
                        {records[i]?.[s]?.result
                          ? " ✓"
                          : records[i]?.[s]
                            ? " · Weiter"
                            : ""}
                      </button>
                    ))}
                </div>
              </article>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="za-actions">
            <button disabled={busy} onClick={() => select(null)}>
              ← Übersicht
            </button>
            <b>
              {modules[skill][0]} · {modules[skill][2]} Punkte
            </b>
            {!result && skill !== "horen" && (
              <Timer
                key={skill}
                start={attempt.start}
                minutes={modules[skill][1]}
              />
            )}
          </div>
          {result && (
            <article role="status">
              <strong>
                ✓{" "}
                {listeningOnly
                  ? "Hörübung abgeschlossen"
                  : readingOnly
                    ? "Lesetest abgeschlossen"
                    : individual
                      ? modules[skill][0] + " abgeschlossen"
                      : count === total
                        ? "Modellsatz abgeschlossen"
                        : modules[skill][0] +
                          " abgeschlossen · " +
                          count +
                          "/" +
                          total}
              </strong>
              <p>
                {skill === "horen"
                  ? result.points +
                    " / 30 Übungspunkte · " +
                    result.correct.filter(Boolean).length +
                    " von " + required + " richtig"
                  : skill === "lesen"
                    ? result.points +
                      " / 30 Übungspunkte · Jede Aufgabe zählt 10 Punkte."
                    : "Vergleichen Sie Ihre Antworten mit den Beispielen. Keine automatische Benotung."}
              </p>
              {(readingOnly || (a2 && skill === "lesen")) && (
                <p>
                  {result.points >= 15
                    ? "Übungsziel erreicht"
                    : "Übungsziel: 15 Punkte"}{" "}
                  · {result.expected.filter((v, i) => v === answers[i]).length}{" "}
                  von {a2 ? 15 : 16} richtig
                </p>
              )}
              {nextSkill && (
                <button onClick={() => open(index, nextSkill)}>
                  Weiter zu {modules[nextSkill][0]} →
                </button>
              )}
            </article>
          )}
          <fieldset disabled={busy}>
            {React.createElement(
              {
                lesen: Reading,
                horen: OsdListening,
                writing: Writing,
                speaking: a2 ? A2Speaking : Speaking,
              }[skill],
              { paper: sets[index], index, answers, change, result, idToken, level },
            )}
          </fieldset>
          {error && <p role="alert">{error}</p>}
          <div className="za-actions">
            {!result ? (
              <button disabled={busy || filled !== required} onClick={finish}>
                {modules[skill][0]} abschließen ({filled}/{required})
              </button>
            ) : (
              <>
                <button onClick={() => select(null)}>
                  {listeningOnly
                    ? "Zur Hörübung"
                    : readingOnly
                      ? "Alle Lesetests"
                      : individual
                        ? "Alle Übungen"
                        : "Alle Modellsätze"}
                </button>
                <button
                  onClick={() => {
                    if (
                      window.confirm(
                        "Antworten und Ergebnis für diesen Teil löschen und neu beginnen?",
                      )
                    )
                      open(index, skill, true);
                  }}
                >
                  Teil wiederholen
                </button>
              </>
            )}
          </div>
        </>
      )}
    </section>
  );
}
