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

export default function FalowenLive({ location, token }) {
  const route = parseLessonRoute(location);
  if (
    route?.level !== "A2" ||
    route.day !== 21 ||
    window.location.origin !== "http://localhost:5173"
  )
    return null;
  return <Practice token={token} />;
}

function Practice({ token }) {
  const [pilot, setPilot] = useState(null);
  const [state, set] = useState(null);
  const [note, say] = useState("");
  const mouth = useRef(),
    preview = useRef(),
    call = useRef(),
    dialog = useRef();
  useEffect(() => {
    let current = true;
    requestLive(token, "check")
      .then((x) => {
        if (current) setPilot(x);
      })
      .catch(() => setPilot(null));
    return () => {
      current = false;
      call.current?.end();
    };
  }, [token]);
  const open = !!state;
  useEffect(() => {
    if (open) dialog.current.showModal();
  }, [open]);
  if (!pilot) return null;
  function start() {
    if (call.current) return;
    set({ line: "Praxis Falowen, hier ist Mira. Guten Tag!" });
    call.current = liveCall({
      token,
      mock: pilot.mock,
      mouth,
      preview,
      update: (patch) => set((old) => old && { ...old, ...patch }),
      finished: (message) => {
        call.current = null;
        set(null);
        say(message);
      },
    });
    call.current.start();
  }
  return (
    <section className="fl-invite">
      <strong>Falowen Live · A2 · AI receptionist</strong>
      <div>
        {pilot.mock
          ? "Mock · scripted, no media"
          : "Microphone to OpenAI · camera optional"}{" "}
        · {pilot.seconds}s max
      </div>
      <button type="button" onClick={start}>
        Start live practice
      </button>
      <span role="status">{note}</span>
      {open &&
        createPortal(
          <dialog
            className="fl-call"
            ref={dialog}
            aria-label="Falowen Live"
            onCancel={() => call.current?.end()}
          >
            <div>FALOWEN LIVE · A2 · {state.seconds ?? "…"} s</div>
            <Mira mouth={mouth} />
            <strong>Mira · AI receptionist</strong>
            <p>
              Move your Tuesday 10 am dental appointment. Try “Ich möchte meinen
              Termin verschieben.”
            </p>
            <video
              ref={preview}
              hidden={!state.sharing}
              autoPlay
              playsInline
              muted
            />
            {!state.connected ? (
              <p>Connecting…</p>
            ) : pilot.mock ? (
              <>
                <p role="status">Mock · {state.line}</p>
                {[
                  "Geht es am Freitag?",
                  "Können Sie das wiederholen?",
                  "Ja, das passt.",
                ].map((text, i) => (
                  <button
                    type="button"
                    key={text}
                    onClick={() =>
                      set({
                        ...state,
                        line: [
                          "Geht es am Freitag um vierzehn Uhr?",
                          "Freitag, um zwei Uhr nachmittags. Passt das?",
                          "Gut, dann bis Freitag um zwei. Auf Wiedersehen!",
                        ][i],
                      })
                    }
                  >
                    {text}
                  </button>
                ))}
              </>
            ) : (
              <>
                <button
                  type="button"
                  aria-pressed={!!state.muted}
                  onClick={() => call.current.mute(!state.muted)}
                >
                  {state.muted ? "Unmute" : "Mute microphone"}
                </button>
                <button
                  type="button"
                  disabled={state.busy}
                  aria-pressed={!!state.sharing}
                  onClick={() => call.current.toggleCamera()}
                >
                  {state.sharing ? "Stop sharing" : "Show my exercise"}
                </button>
                <small>
                  Share only the exercise with OpenAI. Keep personal details out
                  of view.
                </small>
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
