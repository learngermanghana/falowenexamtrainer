import { useTranslation } from "react-i18next";
import React, { useEffect, useState } from "react";
import { collection, db, getDocs } from "../firebase";
import { isCourseTestingOwner } from "../utils/ownerCourseTesting";
import { ownerTestingClassOptions } from "../utils/ownerTestingClassOptions";
import FullClassCalendarPage from "./FullClassCalendarPage";

function ClassPreview({ program, level }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [directory, setDirectory] = useState({ status: "idle", classes: [] });
  const [selectedId, setSelectedId] = useState("");
  const [attempt, retry] = useState(0);
  const selected = directory.classes.find(klass => klass.id === selectedId);

  useEffect(() => {
    if (!open) return undefined;
    let stopped = false;
    setDirectory({ status: "loading", classes: [] });
    Promise.resolve().then(() => getDocs(collection(db, "classes"))).then(snapshot => {
      if (!stopped) setDirectory({ status: "ready", classes: ownerTestingClassOptions(snapshot.docs, { program, level }) });
    }).catch(() => {
      if (!stopped) setDirectory({ status: "error", classes: [] });
    });
    return () => { stopped = true; };
  }, [open, program, level, attempt]);

  function toggle() {
    if (open) setSelectedId("");
    setOpen(!open);
  }

  return <div>
    <button type="button" aria-expanded={open} onClick={toggle}>{open ? t("courseBookUi.testing.classClose", { defaultValue: "Close class preview" }) : t("courseBookUi.testing.classOpen", { defaultValue: "Preview a class timetable" })}</button>
    {open && <div>
      <p>Preview another class’s dates and lesson plan without changing your enrollment or joining the class.</p>
      {directory.status === "loading" && <p role="status">Loading classes…</p>}
      {directory.status === "error" && <p role="status">Could not load the class list. <button type="button" onClick={() => retry(value => value + 1)}>Try again</button></p>}
      {directory.status === "ready" && (directory.classes.length ? <label>
        Testing class <select value={selectedId} onChange={event => setSelectedId(event.target.value)}>
          <option value="">Choose a class</option>
          {directory.classes.map(klass => <option key={klass.id} value={klass.id}>{klass.name}</option>)}
        </select>
      </label> : <p role="status">No classes found{level ? ` for ${level}` : ""}.</p>)}
      {selected && <FullClassCalendarPage key={selected.id} previewClass={selected} />}
    </div>}
  </div>;
}

export default function OwnerClassPreview({ user, program, level }) {
  return isCourseTestingOwner(user) ? <ClassPreview program={program} level={level} /> : null;
}
