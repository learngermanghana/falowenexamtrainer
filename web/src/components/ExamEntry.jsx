import React from "react";
import "./ExamEntry.css";

export function ExamEntry({onChoose,onBack,children}) {
  return <section className="exam-entry" aria-labelledby="exam-entry-title">
    <button className="exam-entry-back" type="button" onClick={onBack}>← Home</button>
    <header>
      <small>GERMAN · EXAMS ROOM</small>
      <h1 id="exam-entry-title">Which exam are you preparing for?</h1>
      <p>Choose your exam, then select a level. You can switch exams at any time.</p>
    </header>
    <div className="exam-entry-options">
      {[
        ["goethe","Goethe-Zertifikat","Practise individual skills or take a mock exam."],
        ["osd","ÖSD Zertifikat","Try A1 and A2 mock exams or explore preparation materials for other levels."],
      ].map(([id,title,description])=><button key={id} type="button" aria-label={title} onClick={()=>onChoose(id)}>
        <strong>{title}</strong><span>{description}</span>
        <b>Open {id==="osd"?"ÖSD":"Goethe"} <span aria-hidden="true">→</span></b>
      </button>)}
    </div>
    {children}
  </section>;
}

export function ExamTesting({level,onChange}) {
  return <aside className="exam-testing">
    <label>Developer testing access · Both exams
      <select aria-label="Developer exam level" value={level} onChange={event=>onChange(event.target.value)}>
        <option value="">Off · My enrollment</option>
        {["A1","A2","B1","B2","C1","C2"].map(value=><option key={value}>{value}</option>)}
      </select>
    </label>
    {level && <small>Previewing {level}. Submissions use your live account. Reload or select Off to exit.</small>}
  </aside>;
}
