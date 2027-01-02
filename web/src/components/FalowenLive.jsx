import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { parseLessonRoute } from "../services/studyBuddyLessonContext";
import { workbookEnabled, workbookSection, writingField, currentSentence, helpAllowed } from "../services/workbookHelp";
import { isAssessmentRestricted, subscribeAssessmentRestrictions } from "../utils/assessmentRestrictions";
import { liveCall, requestLive } from "./liveCall";
import "./FalowenLive.css";

function TutorPortrait({ portrait }) {
  return <img ref={portrait} className="fl-portrait" src="/study-buddy-portrait.webp" alt="" />;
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
  if (workbookEnabled()) {
    if (isAssessmentRestricted() || document.querySelector('[data-buddy-section="submit"],[data-workbook-panel="submit"]:not([hidden])')) return "locked";
    if (workbookSection()) return workbookSection();
  }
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
      attributeFilter: ["hidden", "data-buddy-section", "data-live-a2-day21", "data-timed-assignment-state"],
    });
    sync();
    const unsubscribe = subscribeAssessmentRestrictions(sync);
    return () => { observer.disconnect(); unsubscribe(); };
  }, []);
  if (
    !route?.day ||
    tab === "locked" ||
    (workbookEnabled() && !helpAllowed(location)) ||
    /mock|exam|submission/i.test(location.pathname)
  )
    return (
      <p className="buddy-notice" role="status">
        {tab === "locked"
          ? "Calls are unavailable during timed work."
          : "Open a German lesson or workbook to call Study Buddy."}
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
  function previewSentence() {
    const excerpt = currentSentence(writingField(lesson.level));
    if (!excerpt) return notify("Write a sentence in the workbook first.");
    edit(excerpt);
    notify("Check the excerpt. Only Ask Study Buddy sends it.");
  }
  function copyDraft() {
    const field = workbookEnabled() ? writingField(lesson.level) : document.querySelector(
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
          notify("Sent to Study Buddy.");
        }
      }}
    >
      {workbookEnabled() && section === "schreiben" && !text && (
        <button type="button" onClick={previewSentence}>Preview current sentence</button>
      )}
      {section === "schreiben" && !text && (
        <button type="button" onClick={copyDraft}>
          Preview my draft
        </button>
      )}
      <textarea
        aria-label="Question for Study Buddy"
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
        Ask Study Buddy
      </button>
    </form>
  );
}

function durationLabel(seconds) {
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return [minutes && minutes + " min", rest && rest + " sec"].filter(Boolean).join(" ");
}

function Practice({ token, section, lesson }) {
  const appointment = lesson.level === "A2" && lesson.day === 21;
  const [pilot, setPilot] = useState(undefined);
  const [state, set] = useState(null);
  const [note, say] = useState("");
  const [revision, refresh] = useState(0);
  const [conflict, setConflict] = useState(false);
  const [limitReached, setLimitReached] = useState(false);
  const [buying, setBuying] = useState(false);
  const [ended, setEnded] = useState(false);
  const retries = useRef(0);
  const mounted = useRef(false);
  const portrait = useRef(),
    call = useRef(),
    dialog = useRef();
  useEffect(() => {
    let current = true;
    mounted.current = true;
    requestLive(token, "check", undefined, undefined, section, lesson)
      .then((x) => {
        if (!current) return;
        if (typeof x.busy === "boolean") setConflict(false);
        if (x.callsLeft === 0) setLimitReached(false);
        setPilot(x);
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
  // Poll only while shutdown is pending. Never initiate a call from a timer.
  useEffect(() => {
    if (!pilot?.busy || pilot.replace || retries.current >= 10) return;
    const timer = setTimeout(() => {
      retries.current++;
      refresh((n) => n + 1);
    }, 2000);
    return () => clearTimeout(timer);
  }, [pilot]);
  const [writing, setWriting] = useState(false);
  const open = !!state;
  useEffect(() => {
    if (!open) { setWriting(false); return; }
    const node = dialog.current;
    if (writing) node.show();
    else node.showModal();
    return () => { if (node.open) node.close?.(); };
  }, [open, writing]);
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
  const { pack, balance } = pilot;
  const busy = pilot.busy || conflict;
  const replacing = busy && Boolean(pilot.replace);
  const remainingBalance = pack ? balance + (pilot.reclaimable || 0) : 0;
  const trial = Boolean(pack && pilot.trialSeconds > 0);
  const available = pack
    ? Math.min(trial ? pilot.trialSeconds : remainingBalance, pilot.seconds)
    : pilot.seconds;
  const canCall = !limitReached && (!busy || replacing) && available > 0 && pilot.callsLeft !== 0;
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
    say("");
    set({
      line: "Hallo! Hast du eine Grammatikfrage oder möchtest du ein Gespräch üben?",
    });
    call.current = liveCall({
      token,
      lesson: { ...lesson, useTrial: trial, useCredit: Boolean(pack) && !trial, replace: pilot.replace },
      mock: pilot.mock,
      portrait,
      section,
      update: (patch) => set((old) => old && { ...old, ...patch }),
      finished: (message, shutdown) => {
        call.current = null;
        set(null);
        setEnded(true);
        retries.current = 0;
        const denied = message === "A call is already open.";
        setConflict(denied);
        const exhausted = message === "Pilot allowance used.";
        setLimitReached(exhausted);
        say(denied || exhausted ? "" : message);
        if (mounted.current && !pilot.mock) {
          setPilot(undefined);
          Promise.resolve(shutdown).catch(() => {}).then(() => {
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
        <TutorPortrait />
        <div>
          <strong>Study Buddy · AI tutor</strong>
          <div>
            {lesson.level} · <span>{topic}</span>
          </div>
        </div>
      </div>
      {trial && (
        <p role="status">Free trial · {durationLabel(pilot.trialSeconds)} remaining. Your call stops when the free time ends.</p>
      )}
      {pack && (!trial || remainingBalance > 0) && (
        <div className="buddy-balance">
          <span>{trial ? "Paid voice time remaining" : "Voice time remaining"}</span>
          <strong>
            {Math.floor(remainingBalance / 60)} min {remainingBalance % 60} sec
          </strong>
        </div>
      )}
      {busy && !replacing ? (
        <p role="status">Finishing your last call…</p>
      ) : limitReached || (!available && !pack) ? (
        <p role="status">The pilot limit has been reached. You can still type a question.</p>
      ) : pilot.callsLeft === 0 ? (
        <p>Your pilot calls are used up. You can still type a question.</p>
      ) : (
        canCall && (
          <>
            <p>
              {pilot.mock && "Scripted demo · No microphone · "}
              {replacing
                ? "Starting a new call ends your previous call first. Your remaining time applies."
                : <>Up to {durationLabel(available)} per call.</>}
            </p>
            {pack && !trial && (
              <p>
                Time is counted from connection setup, by the second. Minimum{" "}
                {pack.minimum}s or your remaining balance if lower.
              </p>
            )}
            <button type="button" disabled={buying} onClick={start}>
              {trial ? (replacing || ended || pilot.trialSeconds < 60 ? "Resume free trial" : "Try 1 minute free") : replacing || ended ? "Start new call" : "Start live practice"}
            </button>
          </>
        )
      )}
      {pack && !busy && pilot.trialSeconds === 0 && !remainingBalance && (
        <p role="status">Your free minute is over. Buy voice minutes to keep calling, or keep typing for free.</p>
      )}
      {pack && !trial && !busy && (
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
          onClick={() => {
            // Older pilot servers omit busy. A manual recheck lets the
            // learner retry, but the server always arbitrates the next start.
            setConflict(false);
            setPilot(undefined);
            refresh((n) => n + 1);
          }}
        >
          {busy ? "Check call status" : "Refresh balance"}
        </button>
      )}
      <span role="status">{note}</span>
      {open &&
        createPortal(
          <dialog
            className={writing ? "fl-call fl-writing" : "fl-call"}
            ref={dialog}
            aria-label="Falowen Live"
            onCancel={() => call.current?.end()}
          >
            <div>
              FALOWEN LIVE · {lesson.level} · Day {lesson.day} ·{" "}
              {state.seconds ?? "…"} s left in this call
            </div>
            {state.endingSoon && <p role="status">One minute or less remaining.</p>}
            {workbookEnabled() && state.connected && section === "schreiben" && (
              <button type="button" onClick={() => {
                if (!writing) {
                  setWriting(true);
                  requestAnimationFrame(() => writingField(lesson.level)?.focus());
                } else setWriting(false);
              }}>{writing ? "Return to tutor" : "Write while talking"}</button>
            )}
            <TutorPortrait portrait={portrait} />
            <strong>Study Buddy · AI German tutor</strong>
            <p>{topic}</p>
            {state.playbackBlocked && (
              <button type="button" onClick={() => call.current?.playAudio()}>
                Tap to hear Study Buddy
              </button>
            )}
            {!state.connected ? (
              <p>{replacing ? "Ending the previous call and connecting…" : "Connecting…"}</p>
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
