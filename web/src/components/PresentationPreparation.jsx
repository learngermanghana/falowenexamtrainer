import React, { useState } from "react";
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
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dirty = answer !== saved;
  async function load(choice) {
    if (busy) return;
    if (dirty && !window.confirm("Discard unsaved changes and switch presentation topic?")) return;
    setBusy(true); setError("");
    try {
      const result = await request(user, { action: "load", level, day, choice });
      setData(result); setAnswer(result.answer || ""); setSaved(result.answer || "");
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  async function save() {
    if (busy || !data?.task || !answer.trim()) return;
    setBusy(true); setError("");
    try {
      const result = await request(user, { action: "save", level, day, choice: data.task.choice, answer });
      setData(result); setAnswer(result.answer); setSaved(result.answer);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  return <section aria-label="Classroom presentation preparation" style={{ border: "1px solid #ccd8e7", borderRadius: 12, padding: 16, display: "grid", gap: 10, minWidth: 0 }}>
    <strong>Prepare your presentation</strong>
    <p style={{ margin: 0 }}>Prepare your points before class. Your teacher can display your saved text in the matching presentation slide. This is classroom practice, not a graded submission.</p>
    {!open && <button type="button" onClick={() => { setOpen(true); load(); }}>Prepare your presentation</button>}
    {open && !data && <>{busy ? <p role="status">Loading your presentation…</p> : <button type="button" onClick={() => load()}>Retry loading</button>}</>}
    {open && data && <>
      {data.options.length > 1 && <label>Presentation topic
        <select style={{ display: "block", width: "100%", maxWidth: "100%" }} value={data.task.choice} disabled={busy} onChange={event => load(event.target.value)}>
          {data.options.map(option => <option key={option.choice} value={option.choice}>{option.prompt}</option>)}
        </select>
      </label>}
      <h3 style={{ margin: 0 }}>{data.task.prompt}</h3>
      <ul style={{ margin: 0, paddingLeft: 20 }}>{data.task.points.map((point, i) => <li key={i}>{point}</li>)}</ul>
      <label>Meine Präsentation
        <textarea style={{ width: "100%", boxSizing: "border-box", display: "block", minHeight: 160, fontSize: 16, resize: "vertical" }} rows={8} maxLength={3000} value={answer} disabled={busy} onChange={event => setAnswer(event.target.value)} placeholder="Schreibe hier deine Stichpunkte oder Sätze …" />
      </label>
      <small>{answer.length}/3000</small>
      <button type="button" onClick={save} disabled={busy || !answer.trim() || !dirty}>{busy ? "Saving…" : "Save presentation"}</button>
      <p role="status" style={{ margin: 0 }}>{dirty ? "Unsaved changes" : data.updatedAt ? "Saved. You can reopen and edit your presentation." : "Not saved yet."}</p>
      <button type="button" disabled={busy} onClick={() => { if (!dirty || window.confirm("Close without saving your changes?")) { setOpen(false); setData(null); setAnswer(""); setSaved(""); setError(""); } }}>Close preparation</button>
    </>}
    {error && <p role="alert" style={{ margin: 0 }}>{error}</p>}
  </section>;
}
