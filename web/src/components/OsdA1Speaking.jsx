import React, { useEffect, useRef, useState } from "react";
import SpeakingPracticeHome from "./SpeakingPracticeHome";
import SpeakingRecorder from "./SpeakingRecorder";
import {
  buildRecordedAudioBlob,
  createSpeakingMediaRecorder,
  revokeObjectUrl,
} from "../lib/speakingAudio";
import { guides, topics, prompts, scenes } from "../data/osdSpeaking";
import "./SpeakingExamDesign.css";

export function Playback({ onBusy }) {
  const session = useRef(null);
  const [stream, setStream] = useState(null);
  const [pending, wait] = useState(false);
  const [url, play] = useState("");
  const [error, fail] = useState(false);
  useEffect(
    () => () => {
      const active = session.current;
      session.current = null;
      active?.release?.();
    },
    [],
  );
  useEffect(
    () => () => {
      if (url) revokeObjectUrl(url);
    },
    [url],
  );
  async function record() {
    const active = {};
    session.current = active;
    fail(false);
    wait(true);
    onBusy(true);
    play("");
    function finish() {
      active.release?.();
      if (session.current !== active) return;
      session.current = null;
      setStream(null);
      wait(false);
      onBusy(false);
    }
    try {
      const input = await navigator.mediaDevices.getUserMedia({ audio: true });
      active.release = () => {
        clearTimeout(active.timer);
        input.getTracks().forEach((track) => track.stop());
      };
      if (session.current !== active) {
        active.release();
        return;
      }
      const recorder = createSpeakingMediaRecorder(input);
      const chunks = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onerror = () => {
        if (session.current === active) fail(true);
        finish();
      };
      recorder.onstop = () => {
        if (session.current !== active) return;
        try {
          play(URL.createObjectURL(buildRecordedAudioBlob(chunks, recorder)));
        } catch {
          fail(true);
        }
        finish();
      };
      active.stop = () => {
        if (recorder.state === "recording") recorder.stop();
      };
      recorder.start();
      active.timer = setTimeout(active.stop, 120000);
      setStream(input);
      wait(false);
    } catch {
      if (session.current === active) fail(true);
      finish();
    }
  }
  return (
    <div>
      <SpeakingRecorder
        recording={!!stream}
        disabled={pending}
        onRecord={record}
        onStop={() => session.current?.stop?.()}
        stream={stream}
        stopLabel="Stop recording for playback"
      />
      <small>
        Optional · 2 minutes maximum. Listen before continuing. Audio stays on
        this device and is discarded when you leave this step.
      </small>
      {url && (
        <audio controls src={url} style={{ display: "block", width: "100%" }} />
      )}
      {error && (
        <p role="alert">
          Recording unavailable. Check microphone permissions or practise aloud.
        </p>
      )}
    </div>
  );
}
function Picture({ scene }) {
  const [i, name] = scene;
  return (
    <span
      role="img"
      aria-label={name}
      style={{
        display: "block",
        aspectRatio: "1",
        width: "100%",
        maxWidth: 360,
        margin: "auto",
        borderRadius: 12,
        backgroundImage:
          i < 8 ? "url(/osd-a1.webp)" : "url(/osd-speaking.webp)",
        backgroundSize: i < 8 ? "200% 400%" : "200% 200%",
        backgroundPosition:
          (i % 2) * 100 +
          "% " +
          (i < 8
            ? (Math.floor(i / 2) * 100) / 3
            : Math.floor((i - 8) / 2) * 100) +
          "%",
      }}
    />
  );
}
function Hint({ text }) {
  return (
    <details>
      <summary>Beispiel anzeigen</summary>
      <p>{text}</p>
    </details>
  );
}
export default function OsdA1Speaking({ uid }) {
  const storage = "falowen:osd:A1:speaking:v1:" + uid;
  const [history, save] = useState(() => {
    try {
      return (uid && JSON.parse(localStorage.getItem(storage))) || {};
    } catch {
      return {};
    }
  });
  const [part, choose] = useState("1");
  const [step, go] = useState(0);
  const [full, setFull] = useState(false);
  const [selected, pick] = useState([]);
  const [group, rotate] = useState(0);
  const [scene, show] = useState(null);
  const [turn, advance] = useState(0);
  const [busy, lock] = useState(false);
  const [score, rate] = useState("");
  const [results, setResults] = useState([]);
  const [failed, warn] = useState(false);
  const guide = guides[step];
  const ready =
    step === 1
      ? selected.length === 4
      : step === 2
        ? !!scene
        : scene && turn === scene[3].length - 1;
  function start(all) {
    setFull(all);
    go(all ? 1 : Number(part));
    pick([]);
    show(null);
    advance(0);
    rate("");
    setResults([]);
  }
  function complete() {
    const topic =
      step === 1 ? selected.map((i) => topics[i][0]).join(", ") : scene[1];
    const entry = {
      level: "A1",
      teil: "Teil " + step,
      topic,
      taskId: step + "-" + topic,
      completedAt: new Date().toISOString(),
      feedback:
        "Self-assessment · " + score + " / " + guide.max + " · " + guide.check,
      points: Number(score),
      max: guide.max,
    };
    const next = { ...history, [entry.taskId]: entry };
    save(next);
    try {
      if (uid) localStorage.setItem(storage, JSON.stringify(next));
    } catch {
      warn(true);
    }
    setResults([...results, entry]);
    rate("");
    advance(0);
    go(full ? step + 1 : 4);
  }
  return (
    <div className="speaking-exam-page">
      {failed && (
        <p role="alert">Progress could not be saved in this browser.</p>
      )}
      {step === 0 ? (
        <SpeakingPracticeHome
          provider="ÖSD"
          level="A1"
          teil={part}
          guides={guides}
          ready
          history={history}
          onSelectPart={choose}
          onStart={start}
        />
      ) : step === 4 ? (
        <section className="speaking-run-results">
          <h2>ÖSD A1 · Selbstbewertung</h2>
          <strong>
            {results.reduce((a, r) => a + r.points, 0)} /{" "}
            {results.reduce((a, r) => a + r.max, 0)} Punkte
          </strong>
          {results.map((r) => (
            <p key={r.teil}>
              {r.teil} · {r.topic} · {r.points}/{r.max}
            </p>
          ))}
          <p>Your own practice estimate. No official grade is submitted.</p>
          <button className="speaking-start-part" onClick={() => start(full)}>
            Practise again
          </button>
          <button onClick={() => go(0)}>Back to speaking practice</button>
        </section>
      ) : (
        <section className="speaking-practice-home" key={step}>
          <header>
            <button
              onClick={() => {
                lock(false);
                go(0);
              }}
            >
              ← Choose practice
            </button>
            <p className="speaking-eyebrow">
              ÖSD A1 · TEIL {step} · {guide.max} PUNKTE
            </p>
            <h2 lang="de">{guide.title}</h2>
          </header>
          {step === 1 ? (
            <div lang="de">
              <p>
                Wählen Sie vier Themen und sprechen Sie darüber. (
                {selected.length}/4)
              </p>
              <div className="speaking-part-cards">
                {topics.map(([name, q, a], i) => {
                  const checked = selected.includes(i);
                  return (
                    <div key={name}>
                      <button
                        disabled={busy || (!checked && ready)}
                        aria-pressed={checked}
                        onClick={() =>
                          pick(
                            checked
                              ? selected.filter((v) => v !== i)
                              : [...selected, i],
                          )
                        }
                      >
                        {checked ? "✓ " : ""}
                        {name}
                      </button>
                      {checked && (
                        <>
                          <p>{q}</p>
                          <Hint text={a} />
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : !scene ? (
            <div lang="de">
              <p>Wählen Sie ein Bild aus.</p>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(auto-fit,minmax(min(150px,100%),1fr))",
                  gap: 12,
                }}
              >
                {scenes.slice(group * 3, group * 3 + 3).map((item) => (
                  <button
                    style={{
                      background: "white",
                      padding: 6,
                      border: "1px solid #acc2b6",
                      borderRadius: 14,
                      cursor: "pointer",
                    }}
                    key={item[0]}
                    onClick={() => show(item)}
                  >
                    <Picture scene={item} />
                    {item[1]}
                  </button>
                ))}
              </div>
              <button onClick={() => rotate((group + 1) % 3)}>
                Andere Bilder →
              </button>
            </div>
          ) : (
            <div lang="de">
              <Picture scene={scene} />
              <h3>{scene[1]}</h3>
              {step === 2 ? (
                <>
                  {prompts.map(([name, q, a]) => (
                    <div key={name}>
                      <p>
                        <b>{name}</b> · {q}
                      </p>
                      <Hint text={a} />
                    </div>
                  ))}
                </>
              ) : (
                <div key={turn}>
                  <p>{scene[2]}</p>
                  <p aria-live="polite">
                    <b>{turn + 1}/3 · </b>
                    {scene[3][turn][0]
                      ? "Prüfer: " + scene[3][turn][0]
                      : "Sie beginnen."}
                  </p>
                  <Hint text={scene[3][turn][1]} />
                </div>
              )}
              {!(full && step === 3) && (
                <button
                  disabled={busy}
                  onClick={() => {
                    show(null);
                    advance(0);
                    rate("");
                  }}
                >
                  Bild wechseln
                </button>
              )}
            </div>
          )}
          {(step === 1 ? ready : scene) && (
            <Playback key={step + "-" + turn} onBusy={lock} />
          )}
          {step === 3 && scene && !ready && (
            <button
              className="speaking-start-part"
              disabled={busy}
              onClick={() => advance(turn + 1)}
            >
              Nächste Frage →
            </button>
          )}
          {ready && (
            <>
              <p>{guide.check}</p>
              <label>
                Self-assessment · points out of {guide.max}{" "}
                <select
                  disabled={busy}
                  value={score}
                  onChange={(e) => rate(e.target.value)}
                >
                  <option value="">—</option>
                  {Array.from({ length: guide.max + 1 }, (_, i) => (
                    <option key={i}>{i}</option>
                  ))}
                </select>
              </label>
              <button
                className="speaking-start-part"
                disabled={busy || score === ""}
                onClick={complete}
              >
                {full && step < 3
                  ? "Weiter zu Teil " + (step + 1)
                  : "Finish practice"}
              </button>
            </>
          )}
        </section>
      )}
    </div>
  );
}
