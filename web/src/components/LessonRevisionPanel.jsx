import React, { lazy, Suspense, useContext, useState } from "react";
import { NotesOwner } from "./RevisionNotes";
import { useAuth } from "../context/AuthContext";
const LessonFeedback = lazy(() => import("./LessonFeedback"));
const ReferenceBank = lazy(() => import("./ReferenceBank"));
import { styles } from "../styles";

export function MarkedWritingHistory({ level }) {
  const uid = useContext(NotesOwner);
  const [open, setOpen] = useState(false);
  if (!uid) return null;
  return <details className="marked-writing-history" onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>Marked writing history</summary>
    {open && <Suspense fallback={<p role="status">Loading writing history…</p>}>
      <LessonFeedback key={uid + level} user={{ uid }} level={level} />
    </Suspense>}
  </details>;
}

export default function LessonRevisionPanel({ lesson }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  if (!["B2", "C1"].includes(lesson?.level) || !["", "german", "de", "deutsch"].includes(String(lesson.program || lesson.language || "").toLowerCase())) return null;
  if (!user?.uid) return null;
  if (lesson.level !== "C1") return null;
  return <section>
    <button type="button" style={styles.secondaryButton} aria-expanded={open} onClick={() => setOpen(value => !value)}>{open ? "Close Revision" : "Revision — all days"}</button>
    {open && <Suspense fallback={<p role="status">Loading revision…</p>}><ReferenceBank user={user} /></Suspense>}
  </section>;
}
