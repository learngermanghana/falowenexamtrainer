import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { parseLessonRoute } from "../services/studyBuddyLessonContext";
import { liveCall, requestLive } from "./liveCall";
import "./FalowenLive.css";

function Mira({ mouth }) {
  return (
    <svg viewBox="0 0 180 165" aria-hidden="true" className="fl-mira">
      <circle cx="90" cy="83" r="80" fill="#c2f5dd" />
      <path d="M30 155 Q40 116 90 116 T150 155" fill="#097964" />
      <path d="M65 125 L90 150 115 125" fill="#ffce76" />
      <g fill="#142844">
        <circle cx="90" cy="66" r="55" />
        <circle cx="61" cy="29" r="27" />
      </g>
      <rect x="48" y="35" width="84" height="96" rx="42" fill="#ad5a39" />
      <path
        d="M43 65 Q88 56 102 33 Q115 54 137 56 Q116 2 68 25Z"
        fill="#142844"
      />
      <g fill="#211c2c">
        <circle cx="72" cy="76" r="5" />
        <circle cx="108" cy="76" r="5" />
        <ellipse ref={mouth} cx="90" cy="103" rx="11" ry="2" />
      </g>
      <path
        d="M38 77 C27 -10 153 -10 142 77 M143 78 Q150 112 112 110"
        fill="none"
        stroke="#faf6ee"
        strokeWidth="5"
      />
      <g fill="#f6bb56">
        <rect x="30" y="63" width="17" height="33" rx="8" />
        <rect x="133" y="63" width="17" height="33" rx="8" />
        <circle cx="112" cy="110" r="6" />
      </g>
    </svg>
  );
}

const topics = new Map([
  ["schreiben", "Writing · SMS to Mia"],
  ["grammar", "Grammar · wenn, falls, ob"],
  ["sprechen", "Speaking · reschedule an appointment"],
  ["lesen", "Reading · appointments"],
  ["hoeren", "Listening · appointments"],
]);

function currentSection() {
  if (
    document.querySelector(
      '[data-timed-assignment-state="active"],[data-timed-assignment-state="loading"]',
    )
  )
    return "locked";
  return document.querySelector("[data-live-a2-day21]")?.dataset.liveA2Day21;
}

export default function FalowenLive({ location, token }) {
  const route = parseLessonRoute(location);
  const [tab, setTab] = useState(currentSection);
  useEffect(() => {
    const sync = () => setTab(currentSection());
    const observer = new MutationObserver(sync);
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributeFilter: ["data-live-a2-day21", "data-timed-assignment-state"],
    });
    sync();
    return () => observer.disconnect();
  }, []);
  if (
    !route?.day ||
    tab === "locked" ||
    /mock|exam|submission/i.test(location.pathname)
  )
    return (
      <p className="buddy-notice" role="status">
        {tab === "locked"
          ? "Calls are unavailable during timed work."
          : "Open a German lesson or workbook to call Mira."}
      </p>
    );
  const section =
    tab ||
    (/grammar/.test(location.pathname) ? "grammar" : null) ||
    { write: "schreiben", speak: "sprechen" }[route.view] ||
    route.view;
  const chapter =
    route.chapter ||
    (route.level === "A1" && route.day === 16
      ? location.pathname.includes("kapitel-10")
        ? "10"
        : "9"
      : "");
  const lesson = { level: route.level, day: route.day, chapter };
  return (
    <Practice
      key={JSON.stringify([lesson, section])}
      section={section}
      lesson={lesson}
      token={token}
    />
  );
}

function scriptedReply(text, appointment) {
  if (!appointment)
    return "Scripted demo · Choose a sentence from the lesson and try saying it in your own words.";
  if (/meinen|akkusativ/i.test(text))
    return "Der Termin is masculine. As the direct object it takes the accusative: Ich verschiebe meinen Termin.";
  if (/wenn|falls|\bob\b/i.test(text))
    return "Use wenn or falls for a condition. Use ob for an indirect yes/no question: Weißt du, ob Mia Zeit hat?";
  if (/mia|treffen|sms/i.test(text))
    return "Use du with Mia. Try a new time: Hast du am Freitag um zwei Zeit?";
  return "Scripted demo · Try asking about meinen Termin, wenn or ob.";
}

function Questions({ section, submit, lesson }) {
  const [text, edit] = useState("");
  const [notice, notify] = useState("");
  function copyDraft() {
    const field = document.querySelector(
      `textarea[aria-label="${lesson.level} German writing draft"]`,
    );
    const excerpt =
      field &&
      (field.value.slice(field.selectionStart, field.selectionEnd) ||
        field.value);
    if (!excerpt?.trim())
      return notify("No draft found. Type your question here.");
    edit(excerpt.slice(0, 300));
    notify("Review this excerpt and remove personal details before sending.");
  }
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (submit(text.trim())) {
          edit("");
          notify("Sent to Mira.");
        }
      }}
    >
      {section === "schreiben" && !text && (
        <button type="button" onClick={copyDraft}>
          Preview my draft
        </button>
      )}
      <textarea
        aria-label="Question for Mira"
        rows={2}
        maxLength={300}
        value={text}
        placeholder="Ask a grammar question or type a sentence…"
        onChange={(event) => {
          edit(event.target.value);
          notify("");
        }}
      />
      <small role="status">{notice}</small>
      <button type="submit" disabled={!text.trim()}>
        Ask Mira
      </button>
    </form>
  );
}

function Practice({ token, section, lesson }) {
  const appointment = lesson.level === "A2" && lesson.day === 21;
  const [pilot, setPilot] = useState(undefined);
  const [state, set] = useState(null);
  const [note, say] = useState("");
  const [revision, refresh] = useState(0);
  const [buying, setBuying] = useState(false);
  const mounted = useRef(false);
  const mouth = useRef(),
    call = useRef(),
    dialog = useRef();
  useEffect(() => {
    let current = true;
    mounted.current = true;
    requestLive(token, "check", undefined, undefined, section, lesson)
      .then((x) => {
        if (current) setPilot(x);
      })
      .catch(() => {
        if (current) setPilot(null);
      });
    return () => {
      current = false;
      mounted.current = false;
      call.current?.end();
    };
  }, [token, revision]);
  const open = !!state;
  useEffect(() => {
    if (open) dialog.current.showModal();
  }, [open]);
  if (!pilot)
    return (
      <p role="status" className="buddy-notice">
        {pilot === undefined
          ? "Checking your call access…"
          : "Voice practice is unavailable for this lesson or account. You can still type a question."}
      </p>
    );
  const topic =
    (appointment && topics.get(section)) || pilot.title || "German practice";
  const { pack, balance, busy } = pilot;
  const available = pack ? Math.min(balance, pilot.seconds) : pilot.seconds;
  const canCall = !busy && available > 0 && pilot.callsLeft !== 0;
  async function buy() {
    if (buying || !pack) return;
    setBuying(true);
    try {
      const result = await requestLive(
        token,
        "checkout",
        undefined,
        undefined,
        section,
        lesson,
      );
      const url = new URL(result.url);
      if (url.origin !== "https://checkout.paystack.com") throw Error();
      if (mounted.current) window.location.assign(url.href);
    } catch {
      say("Checkout unavailable. Your minutes haven’t changed.");
      setBuying(false);
    }
  }
  function start() {
    if (call.current || !canCall || buying) return;
    set({
      line: "Hallo! Hast du eine Grammatikfrage oder möchtest du ein Gespräch üben?",
    });
    call.current = liveCall({
      token,
      lesson: { ...lesson, useCredit: Boolean(pack) },
      mock: pilot.mock,
      mouth,
      section,
      update: (patch) => set((old) => old && { ...old, ...patch }),
      finished: (message, shutdown) => {
        call.current = null;
        set(null);
        say(message);
        if (mounted.current && !pilot.mock) {
          setPilot(undefined);
          Promise.resolve(shutdown).then(() => {
            if (mounted.current) refresh((n) => n + 1);
          });
        }
      },
    });
    call.current.start();
  }
  return (
    <section className="fl-invite">
      <div className="buddy-tutor">
        <Mira />
        <div>
          <strong>Mira · AI tutor</strong>
          <div>
            {lesson.level} · <span>{topic}</span>
          </div>
        </div>
      </div>
      {pack && (
        <div className="buddy-balance">
          <span>Voice balance</span>
          <strong>
            {Math.floor(balance / 60)} min {balance % 60} sec
          </strong>
        </div>
      )}
      {busy ? (
        <p>A call is already open. Check again after it ends.</p>
      ) : pilot.callsLeft === 0 ? (
        <p>Your pilot calls are used up. You can still type a question.</p>
      ) : (
        canCall && (
          <>
            <p>
              {pilot.mock
                ? "Scripted demo · No microphone"
                : "Your voice and text go to OpenAI."}{" "}
              · Up to {available}s per call.
            </p>
            {pack && (
              <p>
                Time is counted from connection setup, by the second. Minimum{" "}
                {pack.minimum}s or your remaining balance if lower.
              </p>
            )}
            <button type="button" disabled={buying} onClick={start}>
              Start live practice
            </button>
          </>
        )
      )}
      {pack && !busy && (
        <>
          <button
            type="button"
            className={canCall ? "buddy-secondary" : ""}
            disabled={buying}
            onClick={buy}
          >
            {buying
              ? "Opening Paystack…"
              : `Buy ${pack.seconds / 60} minutes · GH₵${pack.pesewas / 100}`}
          </button>
          <small>
            One-time purchase. No automatic renewal. Type without using voice
            minutes.
          </small>
        </>
      )}
      {(pack || busy) && (
        <button
          className="buddy-refresh"
          type="button"
          disabled={buying}
          onClick={() => refresh((n) => n + 1)}
        >
          Refresh balance
        </button>
      )}
      <span role="status">{note}</span>
      {open &&
        createPortal(
          <dialog
            className="fl-call"
            ref={dialog}
            aria-label="Falowen Live"
            onCancel={() => call.current?.end()}
          >
            <div>
              FALOWEN LIVE · {lesson.level} · Day {lesson.day} ·{" "}
              {state.seconds ?? "…"} s
            </div>
            <Mira mouth={mouth} />
            <strong>Mira · AI German tutor</strong>
            <p>{topic}</p>
            {!state.connected ? (
              <p>Connecting…</p>
            ) : (
              <>
                {pilot.mock ? (
                  <>
                    <p role="status">Mock · {state.line}</p>
                    {appointment && (
                      <button
                        type="button"
                        onClick={() =>
                          set((old) => ({
                            ...old,
                            line: "Geht es am Freitag um vierzehn Uhr?",
                            offered: true,
                          }))
                        }
                      >
                        Geht es am Freitag?
                      </button>
                    )}
                    {state.offered && (
                      <button
                        type="button"
                        onClick={() =>
                          set((old) => ({
                            ...old,
                            line: "Gut, dann bis Freitag um zwei. Auf Wiedersehen!",
                            offered: false,
                          }))
                        }
                      >
                        Ja, das passt.
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <p>
                      Speak or type. Ask for an explanation in English anytime.
                    </p>
                    <button
                      type="button"
                      aria-pressed={!!state.muted}
                      onClick={() => call.current.mute(!state.muted)}
                    >
                      {state.muted ? "Unmute" : "Mute microphone"}
                    </button>
                  </>
                )}
                <Questions
                  lesson={lesson}
                  section={section}
                  submit={(text) => {
                    if (!text) return false;
                    if (!pilot.mock) return call.current.ask(text);
                    set((old) => ({
                      ...old,
                      line: scriptedReply(text, appointment),
                    }));
                    return true;
                  }}
                />
              </>
            )}
            <button
              type="button"
              className="fl-end"
              onClick={() => call.current.end()}
            >
              End call
            </button>
          </dialog>,
          document.body,
        )}
    </section>
  );
}
