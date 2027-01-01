import React, { useEffect, useRef, useState } from "react";
import { helpAllowed, selectedLessonText } from "../services/workbookHelp";
import { subscribeAssessmentRestrictions } from "../utils/assessmentRestrictions";

export default function WorkbookSelection({ location, compose }) {
  const [text, show] = useState("");
  const [notice, say] = useState("");
  const panel = useRef();
  useEffect(() => {
    const reset = () => {
      show("");
      say("");
    };
    const update = () => {
      const selected = selectedLessonText(location);
      if (selected) {
        show(selected);
        say("");
      }
    };
    const outside = (event) => {
      if (!panel.current?.contains(event.target)) reset();
    };
    const check = () => {
      if (panel.current && !helpAllowed(location)) reset();
    };
    const observer = new MutationObserver(check);
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributeFilter: ["data-timed-assignment-state", "data-buddy-section"],
    });
    const unsubscribe = subscribeAssessmentRestrictions(check);
    document.addEventListener("selectionchange", update);
    document.addEventListener("pointerdown", outside);
    return () => {
      unsubscribe();
      observer.disconnect();
      document.removeEventListener("selectionchange", update);
      document.removeEventListener("pointerdown", outside);
    };
  }, [location]);
  if (!text) return null;
  function pronounce() {
    const engine = window.speechSynthesis;
    const voice = engine
      ?.getVoices()
      .find((v) => v.localService && /^de(-|$)/i.test(v.lang));
    if (!voice) return say("No on-device German voice available.");
    const speech = new SpeechSynthesisUtterance(text);
    speech.voice = voice;
    speech.lang = voice.lang;
    speech.rate = 0.85;
    engine.speak(speech);
  }
  return (
    <aside
      ref={panel}
      className="buddy-selection"
      aria-label="Selected lesson text"
    >
      <q>{text}</q>
      {[
        ["Translate", "Translate into English"],
        ["Explain grammar", "Explain the German grammar"],
        ["Pronounce", ""],
        ["Ask Study Buddy", "Help me understand"],
      ].map(([label, prompt]) => (
        <button
          key={label}
          type="button"
          onClick={() => {
            if (!helpAllowed(location)) return show("");
            if (!prompt) return pronounce();
            compose(prompt + " “" + text + "”");
          }}
        >
          {label}
        </button>
      ))}
      <button
        type="button"
        aria-label="Dismiss selection"
        onClick={() => show("")}
      >
        ×
      </button>
      {notice && <small role="status">{notice}</small>}
    </aside>
  );
}
