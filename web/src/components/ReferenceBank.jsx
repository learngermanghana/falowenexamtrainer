import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { buildReferenceBankPdf } from "../lib/referenceBankPdf";
import { referenceSections, quickReferenceSections, revisionStatus, TRANSFER_PROMPTS } from "../lib/referenceBank";
import { loadReferenceBank, reviewReferenceEntry } from "../services/referenceBank";
import { styles } from "../styles";
import "./ReferenceBank.css";

const dateLabel = time => new Date(time).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
const searchKey = value => value.toLocaleLowerCase("de").normalize("NFD").replace(/\p{M}/gu, "").replaceAll("ß", "ss");

function Materials({ entry, argumentsOnly = false, quick = false }) {
  const sections = quick ? quickReferenceSections(entry.materials) : referenceSections(entry.materials);
  return (argumentsOnly ? sections.slice(0, 2) : sections).map(([heading, lines]) => (
    <div key={heading}>
      <h4>{heading}</h4>
      {lines.length ? <ul>{lines.map((line, index) => <li key={index}>{line}</li>)}</ul> :
        <p>{heading === "Typische Fehler" ? "Keine persönlichen Fehler für diese Übersicht erfasst." : "Keine Einträge in diesem Abschnitt."}</p>}
    </div>
  ));
}

function Recall({ entry, onReview, onClose }) {
  const [answer, setAnswer] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [prompt, setPrompt] = useState(0);
  const [transfer, setTransfer] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const due = revisionStatus(entry.revision) === "Due for revision";
  const record = async recalled => {
    setBusy(true);
    setError("");
    try { await onReview(entry, recalled); onClose(); }
    catch (error) { setError(error.message || "Could not save revision progress."); }
    finally { setBusy(false); }
  };

  return (
    <div className="reference-recall">
      <div className="reference-actions">
        <button type="button" style={styles.secondaryButton} disabled={busy} aria-pressed={transfer} onClick={() => {
          setTransfer(!transfer);
          setAnswer("");
          setRevealed(false);
        }}>{transfer ? "Back to recall" : "Practise on a new topic"}</button>
        <button type="button" style={styles.secondaryButton} disabled={busy} onClick={onClose}>Close practice</button>
      </div>
      {transfer ? (
        <div className="reference-actions">
          <strong lang="de">{TRANSFER_PROMPTS[prompt][1]}</strong>
          <button type="button" style={styles.secondaryButton} onClick={() => {
            setPrompt((prompt + 1) % TRANSFER_PROMPTS.length);
            setAnswer("");
            setRevealed(false);
          }}>Try another topic</button>
        </div>
      ) : null}
      <label>
        {transfer
          ? "Adapt an argument from this entry. Explain why it applies and give a new example in German."
          : "Recall at least one argument in German. Include a reason and an example."}
        <textarea rows={4} value={answer} onChange={event => setAnswer(event.target.value)} disabled={revealed} />
      </label>
      {!revealed ? <div className="reference-actions">
        <button type="button" style={styles.primaryButton} disabled={!answer.trim()} onClick={() => setRevealed(true)}>
          {transfer ? "Compare with reference arguments" : "Reveal reference arguments"}
        </button>
        {!transfer ? <button type="button" style={styles.secondaryButton} onClick={() => setRevealed(true)}>I couldn’t recall an argument</button> : null}
      </div> : null}
      {revealed ? <>
        <section lang="de"><Materials entry={entry} argumentsOnly /></section>
        {transfer && <p>Check whether your reasoning fits the new question and whether your example supports it.</p>}
        {!transfer && !due && <p>This practice leaves your next review date as scheduled.</p>}
        {!transfer && due && <div className="reference-actions">
          <button type="button" style={styles.primaryButton} disabled={busy || !answer.trim()} onClick={() => record(true)}>I remembered it</button>
          <button type="button" style={styles.secondaryButton} disabled={busy} onClick={() => record(false)}>I need more practice</button>
        </div>}
      </> : null}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

export default function ReferenceBank({ user }) {
  const [load, setLoad] = useState({ status: "loading", entries: [] });
  const [retry, setRetry] = useState(0);
  const [search, setSearch] = useState("");
  const [topic, setTopic] = useState("");
  const [day, setDay] = useState("");
  const [mistakesOnly, setMistakesOnly] = useState(false);
  const [dueOnly, setDueOnly] = useState(false);
  const [selected, setSelected] = useState([]);
  const [includeDetails, setIncludeDetails] = useState(false);
  const [recalling, setRecalling] = useState(null);
  const [message, setMessage] = useState("");
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    let active = true;
    loadReferenceBank(user.uid).then(entries => {
      if (active) setLoad({ status: "ready", entries });
    }).catch(() => {
      if (active) setLoad({ status: "error", entries: [] });
    });
    return () => { active = false; };
  }, [user.uid, retry]);

  useEffect(() => {
    const refreshDate = () => { if (document.visibilityState === "visible") setNow(Date.now()); };
    document.addEventListener("visibilitychange", refreshDate);
    window.addEventListener("focus", refreshDate);
    return () => {
      document.removeEventListener("visibilitychange", refreshDate);
      window.removeEventListener("focus", refreshDate);
    };
  }, []);

  const { entries, status } = load;
  const topics = [...new Set(entries.map(entry => entry.topic))];
  const searchTerms = searchKey(search).split(/\s+/).filter(Boolean);
  const visible = entries.filter(entry => {
    if (mistakesOnly && !entry.materials.mistakes.length) return false;
    if (day && Number(day) !== entry.day) return false;
    if (dueOnly && revisionStatus(entry.revision, now) !== "Due for revision") return false;
    if (topic && topic !== entry.topic) return false;
    if (!searchTerms.length) return true;
    const text = searchKey(`Day ${entry.day} Tag ${entry.day} ${entry.topic} ${referenceSections(entry.materials).flat(2).join(" ")}`);
    return searchTerms.every(term => text.includes(term));
  });

  const download = chosen => {
    setMessage("");
    try {
      buildReferenceBankPdf(chosen, { detailed: includeDetails }).save("Falowen-C1-Reference-Bank.pdf");
      setMessage("Revision book prepared.");
    } catch {
      setMessage("Could not create the PDF. Try again.");
    }
  };

  const review = async (entry, recalled) => {
    const revision = await reviewReferenceEntry(user, entry, recalled);
    setLoad(old => ({ ...old, entries: old.entries.map(item =>
      item.assignmentKey === entry.assignmentKey ? { ...item, revision } : item) }));
    setMessage("Revision progress saved.");
  };

  return (
    <section className="reference-bank" aria-labelledby="reference-bank-title">
      <div>
        <h2 id="reference-bank-title">Reference Bank</h2>
        <p>Build arguments you can adapt to new exam topics. Save revision material after marking a German C1 writing assignment.</p>
      </div>
      {status === "loading" && <p role="status">Loading your Reference Bank…</p>}
      {status === "error" && <div><p role="alert">Could not load your Reference Bank. Check your connection and try again.</p>
        <button type="button" style={styles.secondaryButton} onClick={() => {
          setLoad({ status: "loading", entries: [] });
          setRetry(value => value + 1);
        }}>Try again</button></div>}
      {status === "ready" && !entries.length && <p>Nothing saved yet. Open a Day 1–28 writing lesson, mark your draft and save the revision material.</p>}
      {entries.length > 0 && <>
        <div className="reference-actions"><button type="button" style={styles.secondaryButton} aria-pressed={!mistakesOnly} onClick={() => setMistakesOnly(false)}>All revision materials</button><button type="button" style={styles.secondaryButton} aria-pressed={mistakesOnly} onClick={() => { setMistakesOnly(true); setRecalling(null); }}>My mistakes</button></div>
        <div className="reference-filters">
          <label>Search<input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Day, topic or word" /></label>
          <label>Day<select value={day} onChange={event => setDay(event.target.value)}><option value="">All days</option>{Array.from({ length: 28 }, (_, i) => i + 1).map(value => <option key={value} value={value}>Day {value}{entries.some(entry => entry.day === value) ? "" : " (not saved)"}</option>)}</select></label>
          <label className="reference-check"><input type="checkbox" checked={dueOnly} onChange={event => setDueOnly(event.target.checked)} /> Due for revision</label>
          <label>Topic<select value={topic} onChange={event => setTopic(event.target.value)}>
            <option value="">All topics</option>
            {topics.map(value => <option key={value}>{value}</option>)}
          </select></label>
        </div>
        <div className="reference-actions">
          <label className="reference-check"><input type="checkbox" checked={includeDetails} onChange={event => setIncludeDetails(event.target.checked)} /> Include detailed explanations in PDF</label>
          <button type="button" style={styles.secondaryButton} disabled={!selected.length}
            onClick={() => download(entries.filter(entry => selected.includes(entry.assignmentKey)))}>Export selected topics ({selected.length})</button>
          <button type="button" style={styles.secondaryButton} onClick={() => download(entries)}>Export complete bank</button>
        </div>
        {!visible.length && <p>No entries match your filters.</p>}
        {visible.map(entry => {
          const reviewing = recalling === entry.assignmentKey;
          const status = revisionStatus(entry.revision, now);
          return (
            <article key={entry.assignmentKey} className="reference-entry">
              <header>
                <p>Day {entry.day} · {status} · {entry.revision.step}/4 reviews{entry.revision.dueAt ? ` · Review ${dateLabel(entry.revision.dueAt)}` : ""}</p>
                <h3 lang="de">{entry.topic}</h3>
              </header>
              <div className="reference-actions">
                {!mistakesOnly && !reviewing && <button type="button" style={styles.primaryButton} onClick={() => { setNow(Date.now()); setRecalling(entry.assignmentKey); }}>Test my memory</button>}
                <button type="button" style={styles.secondaryButton} onClick={() => download([entry])}>Export Day {entry.day}</button>
                <label className="reference-check">
                  <input type="checkbox" checked={selected.includes(entry.assignmentKey)} onChange={event =>
                    setSelected(old => event.target.checked ? [...old, entry.assignmentKey] : old.filter(key => key !== entry.assignmentKey))}
                  /> Select Day {entry.day}
                </label>
                <Link to={`/campus/course/lesson/C1/${entry.day}?view=write`}>Open writing lesson</Link>
              </div>
              {mistakesOnly ? <div lang="de"><h4>My mistakes and corrections</h4><ul>{entry.materials.mistakes.map((item, index) => <li key={index}>{item.wrong} → {item.correct} — {item.reason}</li>)}</ul></div> : reviewing
                ? <Recall entry={entry} onReview={review} onClose={() => setRecalling(null)} />
                : <><div lang="de" className="reference-materials"><h4>Quick Revision</h4><Materials entry={entry} quick /></div><details><summary>View revision materials</summary><div lang="de" className="reference-materials"><Materials entry={entry} /></div></details></>}
            </article>
          );
        })}
      </>}
      <div role="status">{message}</div>
    </section>
  );
}
