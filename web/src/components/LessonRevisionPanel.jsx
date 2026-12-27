import React, { lazy, Suspense, useState } from "react";
import { useAuth } from "../context/AuthContext";
const LessonFeedback = lazy(() => import("./LessonFeedback"));
const ReferenceBank = lazy(() => import("./ReferenceBank"));
import { styles } from "../styles";

export default function LessonRevisionPanel({ lesson, embedded = false }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  if (!["B2", "C1"].includes(lesson?.level) || !["", "german", "de", "deutsch"].includes(String(lesson.program || lesson.language || "").toLowerCase())) return null;
  if (!user?.uid) return embedded ? <p>Sign in to view your saved revision materials.</p> : null;
  if (embedded) return <Suspense fallback={<p role="status">Loading feedback…</p>}>
    <LessonFeedback key={user.uid + lesson.level} user={user} level={lesson.level} />
    {lesson.level === "C1" && <details>
      <summary>Reference Bank · saved revision summaries and notes</summary>
      <ReferenceBank key={user.uid} user={user} />
    </details>}
  </Suspense>;
  if (lesson.level !== "C1") return null;
  return <section>
    <button type="button" style={styles.secondaryButton} aria-expanded={open} onClick={() => setOpen(value => !value)}>{open ? "Close Revision" : "Revision — all days"}</button>
    {open && <Suspense fallback={<p role="status">Loading revision…</p>}><ReferenceBank user={user} /></Suspense>}
  </section>;
}
