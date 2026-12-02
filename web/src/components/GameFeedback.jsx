import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import "./GameFeedback.css";

const FeedbackContext = createContext(null);
const noop = () => {};
const tones = {
  tap: [[440, 0, .045]],
  correct: [[523.25, 0, .11], [659.25, .10, .11], [783.99, .20, .16]],
  retry: [[330, 0, .12], [261.63, .12, .16]],
  complete: [[523.25, 0, .12], [659.25, .11, .12], [783.99, .22, .12], [1046.5, .33, .24]],
};
const defaultMessages = { correct: "Richtig! Gut gemacht!", retry: "Versuch es noch einmal.", complete: "Sehr gut! Spiel abgeschlossen." };

export const useGameFeedback = () => useContext(FeedbackContext) || noop;

export default function GameFeedback({ children }) {
  const parent = useContext(FeedbackContext);
  return parent ? children : <FeedbackSurface>{children}</FeedbackSurface>;
}

function FeedbackSurface({ children }) {
  const [muted, setMuted] = useState(() => {
    try { return localStorage.getItem("falowen:games:muted") === "1"; } catch { return false; }
  });
  const [toast, setToast] = useState(null);
  const context = useRef(null);
  const timeout = useRef(null);
  const active = useRef(true);
  const notes = useRef(new Set());
  const lastFeedback = useRef(0);
  const play = useCallback(kind => {
    if (muted || !active.current || typeof window === "undefined" || document.hidden) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      const ctx = context.current || (context.current = new Audio());
      const schedule = () => {
        if (!active.current || context.current !== ctx || ctx.state !== "running" || document.hidden) return;
        const now = ctx.currentTime;
        for (const [frequency, delay, duration] of tones[kind] || tones.tap) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine"; osc.frequency.value = frequency;
          const t = now + delay;
          gain.gain.setValueAtTime(.001, t);
          gain.gain.exponentialRampToValueAtTime(kind === "tap" ? .025 : .075, t + .012);
          gain.gain.exponentialRampToValueAtTime(.001, t + duration);
          osc.connect(gain); gain.connect(ctx.destination);
          notes.current.add(osc);
          osc.onended = () => { notes.current.delete(osc); osc.disconnect(); gain.disconnect(); };
          osc.start(t); osc.stop(t + duration + .02);
        }
      };
      if (ctx.state === "running") schedule();
      else ctx.resume().then(schedule).catch(noop);
    } catch { /* Unsupported audio must never interrupt play. */ }
  }, [muted]);
  const stop = useCallback(() => {
    notes.current.forEach(note => { try { note.stop(); } catch { /* already ended */ } });
    notes.current.clear();
    const ctx = context.current;
    context.current = null;
    if (ctx) { try { ctx.close().catch(noop); } catch { /* already closed */ } }
  }, []);
  useEffect(() => {
    active.current = true;
    const hide = () => { if (document.hidden) stop(); };
    document.addEventListener("visibilitychange", hide);
    return () => {
      active.current = false;
      clearTimeout(timeout.current);
      document.removeEventListener("visibilitychange", hide);
      stop();
    };
  }, [stop]);
  const notify = useCallback((kind, message) => {
    lastFeedback.current = Date.now();
    play(kind);
    if (kind === "tap") return;
    clearTimeout(timeout.current);
    setToast({ kind, message: message || defaultMessages[kind] });
    timeout.current = setTimeout(() => setToast(null), 2300);
  }, [play]);
  function tap(event) {
    const button = event.target.closest?.("button");
    if (!button || button.disabled || button.dataset.gameSilent !== undefined || button.closest(".a1-speaking-studio")) return;
    // Explicit answer handlers supply their own cue; ordinary buttons get a quiet tap.
    if (Date.now() - lastFeedback.current > 80) play("tap");
  }
  function toggle() {
    if (!muted) stop();
    try { localStorage.setItem("falowen:games:muted", muted ? "0" : "1"); } catch { /* optional */ }
    setMuted(!muted);
  }
  return <FeedbackContext.Provider value={notify}>
    <div className="game-feedback-surface" onClick={tap}>
      <div className="game-feedback-controls"><button type="button" className="game-sound-toggle" data-game-silent aria-pressed={!muted} onClick={toggle}>{muted ? "🔇 Sound off" : "🔊 Sound on"}</button></div>
      {toast && <div className={"game-feedback-toast " + toast.kind} aria-hidden="true"><span>{toast.kind === "retry" ? "↻" : toast.kind === "complete" ? "✦" : "✓"}</span> {toast.message}</div>}
      {children}
    </div>
  </FeedbackContext.Provider>;
}
