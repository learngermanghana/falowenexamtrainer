import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { loadWritingAttempts } from "../services/writingProgressService";
import { Link } from "react-router-dom";
import { buildReferenceBankPdf } from "../lib/referenceBankPdf";
import { referenceSections, quickReferenceSections, revisionStatus, TRANSFER_PROMPTS, REVISION_THEMES, revisionThemes, dailyRevisionEntries, latestMarkedReferenceEntries } from "../lib/referenceBank";
import { loadReferenceBank, reviewReferenceEntry, savePersonalNotes, saveReferenceEntry } from "../services/referenceBank";
import { styles } from "../styles";
import "./ReferenceBank.css";

const dateLabel = time => new Date(time).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
const markedDateLabel = time => new Date(time).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
const searchKey = value => value.toLocaleLowerCase("de").normalize("NFD").replace(/\p{M}/gu, "").replaceAll("ß", "ss");

function Materials({ entry, argumentsOnly = false, quick = false }) {
  const sections = (quick ? quickReferenceSections(entry.materials) : referenceSections(entry.materials)).filter(([heading]) => heading !== "Typische Fehler");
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
  const { studentProfile } = useAuth();
  const [recovering, setRecovering] = useState(false);
  const [load, setLoad] = useState({ status: "loading", entries: [] });
  const [retry, setRetry] = useState(0);
  const [search, setSearch] = useState("");
  const [topic, setTopic] = useState("");
  const [theme, setTheme] = useState("");
  const [mode, setMode] = useState("all");
  const [revealedDays, setRevealedDays] = useState([]);
  const [editing, setEditing] = useState(null);
  const [note, setNote] = useState("");
  const [noteBusy, setNoteBusy] = useState(false);
  const [day, setDay] = useState("");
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
  const daily = dailyRevisionEntries(entries, now);
  const visible = entries.filter(entry => {
    if (mode === "daily" && !daily.some(item => item.assignmentKey === entry.assignmentKey)) return false;
    if (theme && !revisionThemes(entry).includes(theme)) return false;
    if (day && Number(day) !== entry.day) return false;
    if (dueOnly && revisionStatus(entry.revision, now) !== "Due for revision") return false;
    if (topic && topic !== entry.topic) return false;
    if (!searchTerms.length) return true;
    const text = searchKey(`Day ${entry.day} Tag ${entry.day} ${entry.topic} ${referenceSections(entry.materials).filter(([heading]) => heading !== "Typische Fehler").flat(2).join(" ")}`);
    return searchTerms.every(term => text.includes(term));
  });

  const saveNote = async entry => {
    setNoteBusy(true);
    setMessage("");
    try {
      const personalNotes = await savePersonalNotes(user, entry, note);
      setLoad(old => ({...old, entries: old.entries.map(item => item.assignmentKey === entry.assignmentKey ? {...item, personalNotes} : item)}));
      setEditing(null);
      setMessage("Personal notes saved.");
    } catch (error) { setMessage(error.message || "Could not save notes."); }
    finally { setNoteBusy(false); }
  };
  const recover = async () => {
    setRecovering(true); setMessage("");
    try {
      const attempts = await loadWritingAttempts({userId:user.uid,studentCode:studentProfile?.studentCode || studentProfile?.studentcode || user.uid,mode:"course",level:"C1",pageSize:50,allPages:true});
      let count = 0;
      for (const entry of latestMarkedReferenceEntries(attempts)) {
        const result = await saveReferenceEntry(user,entry);
        if (result === "saved" || result === "updated") count++;
      }
      setLoad({status:"ready",entries:await loadReferenceBank(user.uid)});
      setMessage(count ? `${count} revision ${count === 1 ? "entry updated" : "entries updated"} from marked writing.` : "No newer usable marked writing found.");
    } catch(error) { setMessage(error.message || "Recovery failed. Try again."); }
    finally { setRecovering(false); }
  };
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
        <p>Revise short key arguments from your own writing, useful vocabulary and expressions. AI suggestions are shown separately. Find your corrections on the Write page.</p>
      </div>
      {status === "loading" && <p role="status">Loading your Reference Bank…</p>}
      {status === "error" && <div><p role="alert">Could not load your Reference Bank. Check your connection and try again.</p>
        <button type="button" style={styles.secondaryButton} onClick={() => {
          setLoad({ status: "loading", entries: [] });
          setRetry(value => value + 1);
        }}>Try again</button></div>}
      {status === "ready" && <button type="button" style={styles.secondaryButton} disabled={recovering} onClick={recover}>{recovering ? "Syncing…" : "Sync latest marked work"}</button>}
      {status === "ready" && !entries.length && <p>No revision summaries saved yet. Sync latest marked work or analyse a new draft.</p>}
      {entries.length > 0 && <>
        <div className="reference-actions">
          {[["all","All revision"],["daily","Five-minute revision"],["exam","Exam preparation"]].map(([key,label]) => <button key={key} type="button" style={styles.secondaryButton} aria-pressed={mode === key} onClick={() => { setMode(key); setRevealedDays([]); setRecalling(null); setDay(""); setTopic(""); setTheme(""); setSearch(""); setDueOnly(false); }}>{label}</button>)}
        </div>
        {mode === "daily" && <p>{daily.length ? "Recall the key arguments from up to three due lessons." : "No lessons are due today. Use All revision for extra practice."}</p>}
        {mode === "exam" && <p>Recall each topic before revealing its key points.</p>}
        <div className="reference-filters">
          <label>Theme<select value={theme} onChange={event => setTheme(event.target.value)}><option value="">All themes</option>{REVISION_THEMES.map(([name]) => <option key={name}>{name}</option>)}</select></label>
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
                {entry.sourceMarkedAt && <p>Latest marked work: {markedDateLabel(entry.sourceMarkedAt)}</p>}
                {entry.recovered && <p>Recovered excerpts from your marked text (not an AI summary).</p>}
                {revisionThemes(entry).length > 0 && <p>Related themes: {revisionThemes(entry).map(name => <button key={name} type="button" style={styles.secondaryButton} onClick={() => {setTheme(name); setDay(""); setTopic(""); setMode("all");}}>{name}</button>)}</p>}
              </header>
              <div className="reference-actions">
                {!reviewing && <button type="button" style={styles.primaryButton} onClick={() => { setNow(Date.now()); setRecalling(entry.assignmentKey); }}>Test my memory</button>}
                <button type="button" style={styles.secondaryButton} onClick={() => download([entry])}>Export Day {entry.day}</button>
                <label className="reference-check">
                  <input type="checkbox" checked={selected.includes(entry.assignmentKey)} onChange={event =>
                    setSelected(old => event.target.checked ? [...old, entry.assignmentKey] : old.filter(key => key !== entry.assignmentKey))}
                  /> Select Day {entry.day}
                </label>
                <Link to={`/campus/course/lesson/C1/${entry.day}?view=write`}>Open writing lesson</Link>
              </div>
              {mode === "exam" && !revealedDays.includes(entry.assignmentKey) && !reviewing ? <button type="button" style={styles.secondaryButton} onClick={() => setRevealedDays(old => [...old, entry.assignmentKey])}>Reveal key points</button> : reviewing
                ? <Recall entry={entry} onReview={review} onClose={() => setRecalling(null)} />
                : <><div lang="de" className="reference-materials"><h4>Quick Revision</h4><Materials entry={entry} quick /></div><details><summary>View revision materials</summary><div lang="de" className="reference-materials"><Materials entry={entry} /></div></details></>}
              {(mode !== "exam" || revealedDays.includes(entry.assignmentKey)) && <div>
                {editing === entry.assignmentKey ? <><label>Personal notes<textarea maxLength={1000} rows={3} value={note} onChange={event => setNote(event.target.value)} /></label><button type="button" disabled={noteBusy} onClick={() => saveNote(entry)}>Save notes</button><button type="button" disabled={noteBusy} onClick={() => setEditing(null)}>Cancel</button></> : <>{entry.personalNotes && <p style={{whiteSpace:"pre-wrap"}}>{entry.personalNotes}</p>}<button type="button" style={styles.secondaryButton} disabled={noteBusy} onClick={() => {setEditing(entry.assignmentKey); setNote(entry.personalNotes || "");}}>Edit personal notes</button></>}
              </div>}
            </article>
          );
        })}
      </>}
      <div role="status">{message}</div>
    </section>
  );
}
