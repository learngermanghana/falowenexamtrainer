import { NotesButton } from "./RevisionNotes";
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { loadWritingAttempts } from "../services/writingProgressService";
import { groupFeedback, improved, markedLabel } from "../lib/lessonFeedback";
import WritingFeedbackCard from "./WritingFeedbackCard";

function Attempt({ item }) {
  const text = item.originalLetter || item.originalText;
  return <>
    <p>{markedLabel(item)} {item.score != null && <strong> · {item.score}{item.maxScore ? "/" + item.maxScore : ""}</strong>}</p>
    {text && <details><summary>Your text</summary><p lang="de" style={{whiteSpace:"pre-wrap"}}>{text}</p></details>}
    <details><summary>View feedback</summary>
      <WritingFeedbackCard feedback={item.feedback || item.summary} level={item.level || item.courseLevel}
        draft={text} rubric={item.rubricScores} corrections={item.corrections} structuredFeedback={item.structuredFeedback} />
    </details>
  </>;
}

function Notes({ storageKey }) {
  const [note, setNote] = useState(() => {
    try { return localStorage.getItem(storageKey) || ""; } catch { return ""; }
  });
  const [error, setError] = useState(false);
  return <label>My notes (this device)
    <textarea value={note} style={{display:"block",width:"100%",boxSizing:"border-box"}} onChange={event => {
      setNote(event.target.value);
      try { localStorage.setItem(storageKey, event.target.value); setError(false); } catch { setError(true); }
    }} />
    {error && <span role="alert">Notes could not be saved.</span>}
  </label>;
}

export default function LessonFeedback({ user, level }) {
  const { studentProfile } = useAuth();
  const uid = user.uid;
  const studentCode = studentProfile?.studentCode || studentProfile?.studentcode || uid;
  const [groups, setGroups] = useState(null);
  const [filter, setFilter] = useState("All assignments");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    const refresh = ({ detail }) => {
      if (detail?.userId === uid && detail.level === level) setRetry(n => n + 1);
    };
    window.addEventListener("falowen:writing-marked", refresh);
    setGroups(null);
    loadWritingAttempts({ userId: uid, studentCode, mode: "course", level, pageSize: 50, allPages: true })
      .then(items => { if (active) setGroups(groupFeedback(items, uid, level)); })
      .catch(() => { if (active) setGroups(false); });
    return () => { active = false; window.removeEventListener("falowen:writing-marked", refresh); };
  }, [uid, studentCode, level, retry]);

  const visible = (groups || []).filter(({attempts}) => {
    if (filter === "Improved") return improved(attempts);
    if (filter === "Needs revision") {
      const item = attempts[0];
      return item.corrections?.length || item.areasToImprove?.length || item.structuredFeedback?.mainIssues?.length;
    }
    return true;
  });
  return <section className="lesson-feedback">
    <h2>My Notes</h2>
    <NotesButton level={level} />
    <p>Your marked {level} writing, feedback and personal notes across all lessons.</p>
    {groups === null && <p role="status">Loading marked drafts…</p>}
    {groups === false && <p role="alert">Could not load feedback. <button type="button" onClick={() => setRetry(n => n + 1)}>Retry</button></p>}
    {groups && <>
      <label>Show <select value={filter} onChange={event => setFilter(event.target.value)}>
        <option>All assignments</option><option>Needs revision</option><option>Improved</option>
      </select></label>
      {!visible.length && <p>{groups.length ? "No matching assignments." : "Mark a draft in Write to see your feedback here."}</p>}
      {visible.map(({key, day, attempts}) => {
        const [latest, ...older] = attempts;
        return <article key={key} data-feedback-day={day}>
          <h3>Day {day} · {latest.taskTitle || "Writing"}</h3>
          <strong>Latest marked draft · Attempt {attempts.length}</strong>
          <Attempt item={latest} />
          {older.length > 0 && <details><summary>Previous drafts ({older.length})</summary>
            {older.map((item, index) => <details key={item.id || index}><summary>Attempt {older.length - index} · {markedLabel(item)}</summary><Attempt item={item} /></details>)}
          </details>}
          <Notes storageKey={JSON.stringify(["lesson-feedback", uid, level, key])} />
          <Link to={`/campus/course/lesson/${level}/${day}?view=write`}>Practise again</Link>
        </article>;
      })}
    </>}
  </section>;
}
