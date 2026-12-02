import React, { useState } from "react";
import GuidedPresentationFields from "./GuidedPresentationFields";
import { A2_PRESENTATION_CARDS } from "../data/a2PresentationCards";
import { useAuth } from "../context/AuthContext";

async function request(user, body) {
  const token = await user.getIdToken();
  const res = await fetch("/api/class-presentation/preparation", {
    method: "POST", cache: "no-store",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.ok) throw new Error(data?.error || "Could not connect to presentation preparation. Please retry.");
  return data;
}

export default function PresentationPreparation({ level, day }) {
  const { user } = useAuth();
  if (!user?.uid || !["A2", "B1"].includes(level)) return null;
  return <PreparationEditor key={user.uid + ":" + level + ":" + day} user={user} level={level} day={Number(day)} />;
}

function PreparationEditor({ user, level, day }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(null);
  const [answer, setAnswer] = useState("");
  const [saved, setSaved] = useState("");
  const [answers,setAnswers] = useState(null);
  const [savedAnswers,setSavedAnswers] = useState(null);
  const combined=answers ? answers.map(x=>x.trim()).filter(Boolean).join("\n\n") : answer;
  const questions=data?.task?.questions;
  const guided=level==="A2" && questions?.length===4 && answers!==null;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dirty = guided ? JSON.stringify(answers)!==JSON.stringify(savedAnswers) : answer !== saved;
  async function load(choice) {
    if (busy) return;
    if (dirty && !window.confirm("Discard unsaved changes and switch presentation topic?")) return;
    setBusy(true); setError("");
    try {
      const result = await request(user, { action: "load", level, day, choice });
      setData(result); setAnswer(result.answer || ""); setSaved(result.answer || "");
      const fields=result.task?.questions?.length===4 && level==="A2" ? (result.answers || (!result.answer ? ["","","",""] : null)) : null;
      setAnswers(fields);setSavedAnswers(fields);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  async function save() {
    if (busy || !data?.task || !combined.trim() || combined.length>3000) return;
    setBusy(true); setError("");
    try {
      const result = await request(user, { action: "save", level, day, choice: data.task.choice, answer:combined, ...(guided?{answers}: {}) });
      setData(result); setAnswer(result.answer); setSaved(result.answer);
      setAnswers(result.answers||null);setSavedAnswers(result.answers||null);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  return <section aria-label="Classroom presentation preparation" style={{ border: "1px solid #ccd8e7", borderRadius: 12, padding: 16, display: "grid", gap: 10, minWidth: 0 }}>
    {open && <p style={{ margin: 0 }}>Prepare your points before class. Your teacher can display your saved text in the matching presentation slide. This is classroom practice, not a graded submission.</p>}
    {!open && <><h3 style={{ margin: 0 }}>Prepare for your class presentation</h3><p style={{ margin: 0 }}>Your teacher will use your saved points during class.</p><button type="button" style={{ width: "100%", minHeight: 54, padding: "14px 20px", background: "#1d4ed8", color: "#fff", border: 0, borderRadius: 10, fontSize: "1rem", fontWeight: 700, cursor: "pointer" }} onClick={() => { setOpen(true); load(); }}>Prepare my presentation →</button></>}
    {open && !data && <>{busy ? <p role="status">Loading your presentation…</p> : <button type="button" onClick={() => load()}>Retry loading</button>}</>}
    {open && data && <>
      {data.options.length > 1 && <label>Presentation topic
        <select style={{ display: "block", width: "100%", maxWidth: "100%" }} value={data.task.choice} disabled={busy} onChange={event => load(event.target.value)}>
          {data.options.map(option => <option key={option.choice} value={option.choice}>{option.prompt}</option>)}
        </select>
      </label>}
      <h3 style={{ margin: 0 }}>{data.task.prompt}</h3>
      {guided ? <GuidedPresentationFields questions={questions} points={data.task.points} answers={answers} onChange={setAnswers} disabled={busy} starters={day===22?[]:A2_PRESENTATION_CARDS[day]?.branches.map(b=>b.starter)}/> : <>
      <ul style={{ margin: 0, paddingLeft: 20 }}>{(questions||data.task.points).map((point, i) => <li key={i}>{point}</li>)}</ul>
      {level==="A2"&&questions?.length===4&&answer&&<p>Your earlier saved text is preserved. You can continue editing it here.</p>}
      <label>Meine Präsentation
        <textarea style={{ width: "100%", boxSizing: "border-box", display: "block", minHeight: 160, fontSize: 16, resize: "vertical" }} rows={8} maxLength={3000} value={answer} disabled={busy} onChange={event => setAnswer(event.target.value)} placeholder="Schreibe hier deine Stichpunkte oder Sätze …" />
      </label></>}
      <small>{combined.length}/3000</small>
      <button type="button" onClick={save} disabled={busy || !combined.trim() || combined.length>3000 || !dirty}>{busy ? "Saving…" : "Save presentation"}</button>
      <p role="status" style={{ margin: 0 }}>{dirty ? "Unsaved changes" : data.updatedAt ? "Saved. You can reopen and edit your presentation." : "Not saved yet."}</p>
      <button type="button" disabled={busy} onClick={() => { if (!dirty || window.confirm("Close without saving your changes?")) { setOpen(false); setData(null); setAnswer(""); setSaved(""); setAnswers(null);setSavedAnswers(null); setError(""); } }}>Close preparation</button>
    </>}
    {error && <p role="alert" style={{ margin: 0 }}>{error}</p>}
  </section>;
}
