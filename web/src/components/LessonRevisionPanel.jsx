import React, { lazy, Suspense, useState } from "react";
import { useAuth } from "../context/AuthContext";
const ReferenceBank = lazy(() => import("./ReferenceBank"));
import { styles } from "../styles";

export default function LessonRevisionPanel({ lesson }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  if (lesson?.level !== "C1" || !user?.uid || !["", "german", "de", "deutsch"].includes(String(lesson.program || lesson.language || "").toLowerCase())) return null;
  return <section>
    <button type="button" style={styles.secondaryButton} aria-expanded={open} onClick={() => setOpen(value => !value)}>{open ? "Close Revision" : "Revision — all days"}</button>
    {open && <Suspense fallback={<p role="status">Loading revision…</p>}><ReferenceBank user={user} /></Suspense>}
  </section>;
}
