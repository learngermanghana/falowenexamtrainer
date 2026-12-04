import React, { lazy, Suspense, useState } from "react";
import { useAuth } from "../context/AuthContext";
const ReferenceBank = lazy(() => import("./ReferenceBank"));
import { styles } from "../styles";

export default function LessonRevisionPanel({ lesson, embedded = false }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  if (lesson?.level !== "C1" || !["", "german", "de", "deutsch"].includes(String(lesson.program || lesson.language || "").toLowerCase())) return null;
  if (!user?.uid) return embedded ? <p>Sign in to view your saved revision materials.</p> : null;
  if (embedded) return <Suspense fallback={<p role="status">Loading revision…</p>}><ReferenceBank user={user} /></Suspense>;
  return <section>
    <button type="button" style={styles.secondaryButton} aria-expanded={open} onClick={() => setOpen(value => !value)}>{open ? "Close Revision" : "Revision — all days"}</button>
    {open && <Suspense fallback={<p role="status">Loading revision…</p>}><ReferenceBank user={user} /></Suspense>}
  </section>;
}
