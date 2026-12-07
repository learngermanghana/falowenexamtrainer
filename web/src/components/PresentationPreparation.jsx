import React, { useState } from "react";
import GuidedPresentationFields, {speakingNoteIssue} from "./GuidedPresentationFields";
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
  const [answers,setAnswers] = useState([]);
  const [savedAnswers,setSavedAnswers] = useState([]);
  const [legacy,setLegacy]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const dirty=JSON.stringify(answers)!==JSON.stringify(savedAnswers);
  const valid=answers.some(x=>x.trim())&&answers.every(x=>!speakingNoteIssue(x,level));
  async function load(choice) {
    if (busy) return;
    if (dirty && !window.confirm("Discard unsaved changes and switch presentation topic?")) return;
    setBusy(true); setError("");
    try {
      const result = await request(user, { action: "load", level, day, choice });
      setData(result);setLegacy(result.legacyAnswer||(!result.notes?result.answer:"")||"");
      const fields=result.notes||result.task.points.map(()=>"");
      setAnswers(fields);setSavedAnswers(fields);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  async function save() {
    if (busy || !data?.task || !valid) return;
    setBusy(true); setError("");
    try {
      const result = await request(user, { action: "save", level, day, choice: data.task.choice, notes:answers });
      setData(result);
      const fields=result.notes||answers.map(x=>x.trim());setAnswers(fields);setSavedAnswers(fields);
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  return <section aria-label="Classroom presentation preparation" style={{ border: "1px solid #ccd8e7", borderRadius: 12, padding: 16, display: "grid", gap: 10, minWidth: 0 }}>
    {open && <p style={{ margin: 0 }}>Prepare keywords before class. Your teacher can display your saved notes; make your own sentences when speaking. This is classroom practice, not a graded submission.</p>}
    {!open && <><h3 style={{ margin: 0 }}>Prepare for your class presentation</h3><p style={{ margin: 0 }}>Your teacher will use your saved points during class.</p><button type="button" style={{ width: "100%", minHeight: 54, padding: "14px 20px", background: "#1d4ed8", color: "#fff", border: 0, borderRadius: 10, fontSize: "1rem", fontWeight: 700, cursor: "pointer" }} onClick={() => { setOpen(true); load(); }}>Prepare my presentation →</button></>}
    {open && !data && <>{busy ? <p role="status">Loading your presentation…</p> : <button type="button" onClick={() => load()}>Retry loading</button>}</>}
    {open && data && <>
      {data.options.length > 1 && <label>Presentation topic
        <select style={{ display: "block", width: "100%", maxWidth: "100%" }} value={data.task.choice} disabled={busy} onChange={event => load(event.target.value)}>
          {data.options.map(option => <option key={option.choice} value={option.choice}>{option.prompt}</option>)}
        </select>
      </label>}
      <h3 style={{ margin: 0 }}>{data.task.prompt}</h3>
      <GuidedPresentationFields level={level} questions={data.task.questions||[]} points={data.task.points} answers={answers} onChange={setAnswers} disabled={busy} starters={level==="A2"&&day!==22?A2_PRESENTATION_CARDS[day]?.branches.map(b=>b.starter):[]}/>
      {legacy&&<details><summary>Earlier saved script (reference only)</summary><p>Convert this into short notes. Your original is preserved and will not be displayed during speaking.</p><p style={{whiteSpace:"pre-wrap"}}>{legacy}</p></details>}
      <button type="button" onClick={save} disabled={busy || !valid || !dirty}>{busy ? "Saving…" : "Save speaking notes"}</button>
      <p role="status" style={{ margin: 0 }}>{dirty ? "Unsaved changes" : data.notes ? "Saved. Your teacher can display your speaking notes." : "No speaking notes saved yet."}</p>
      <button type="button" disabled={busy} onClick={() => { if (!dirty || window.confirm("Close without saving your changes?")) { setOpen(false); setData(null); setAnswers([]);setSavedAnswers([]);setLegacy(""); setError(""); } }}>Close preparation</button>
    </>}
    {error && <p role="alert" style={{ margin: 0 }}>{error}</p>}
  </section>;
}
