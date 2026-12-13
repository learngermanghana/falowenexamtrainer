import { ExamLibraryHeader, ExamLibraryCard, examLibraryListStyle } from "./ExamLibraryLayout";
import { styles } from "../styles";
import ExamsOverviewPage from "./ExamsOverviewPage";
import OsdB2Mock from "./OsdB2Mock";
import OsdB1Mocks from "./OsdB1Mocks";
import OsdB1Practice from "./OsdB1Practice";
import OsdA2Speaking from "./OsdA2Speaking";
import OsdA1Speaking from "./OsdA1Speaking";
import React, { useState } from "react";

import OsdPractice from "./OsdA1";
export const resources = {
  A1: "oesd-zertifikat-a1-za1",
  A2: "osd-zertifikat-a2-za2",
  B1: "osd-zertifikat-b1-zb1",
  B2: "osd-zertifikat-b2-zb2",
  C1: "osd-zertifikat-c1-zc1",
  C2: "osd-zertifikat-c2-zc2",
};

export function useLocalChoice(key, fallback) {
  const [choice, setChoice] = useState(null);
  let value = fallback;
  if (choice?.key === key) value = choice.value;
  else if (key) {
    try {
      value = localStorage.getItem(key) || fallback;
    } catch {}
  }
  return [
    value,
    (next) => {
      setChoice({ key, value: next });
      try {
        if (key) localStorage.setItem(key, next);
      } catch {}
    },
  ];
}

const skills = {
  lesen: [
    "Reading",
    "Read the notice and underline the sentence that supports each decision.",
  ],
  horen: [
    "Listening",
    "Listen for changes to times, places and plans. Check your notes against the transcript.",
  ],
  writing: [
    "Writing",
    "Draft your response and check the register, word order and coverage of every point.",
  ],
  speaking: [
    "Speaking",
    "Practise with a partner. Ask a follow-up question and respond to their suggestion.",
  ],
};

// Provider-specific browser progress. Never combine ÖSD self-checks with Goethe scores.
const overviewSkillKeys = { lesen: "lesen", horen: "hoeren", writing: "schreiben", speaking: "sprechen" };

export function readOsdOverviewProgress(uid, level, checkedSkills = [], storage) {
  if (storage === undefined) {
    try { storage = typeof window !== "undefined" ? window.localStorage : null; }
    catch { storage = null; }
  }
  const covered = new Set(checkedSkills.filter(skill => Object.hasOwn(overviewSkillKeys, skill)));
  let reviewCount = 0;
  const read = suffix => {
    if (!uid || !storage) return [];
    try { return Object.values(JSON.parse(storage.getItem("falowen:osd:" + level + ":" + suffix + uid)) || {}); }
    catch { return []; }
  };
  const record = skill => { covered.add(skill); reviewCount += 1; };
  if (level === "A1" || level === "A2") {
    const a2 = level === "A2";
    const groups = a2 ? ["mock:v1:", "reading:v2:", "horen:v1:", "writing:v1:"] : ["mock:v1:", "reading:v1:", "listening:v1:"];
    groups.forEach(group => read(group).forEach(attempt => {
      Object.keys(overviewSkillKeys).forEach(skill => { if (attempt?.[skill]?.result) record(skill); });
    }));
    read(a2 ? "speaking:v2:" : "speaking:v1:").forEach(entry => {
      if (a2 ? typeof entry === "number" && Number.isFinite(entry) : Boolean(entry?.completedAt)) record("speaking");
    });
  } else if (level === "B1" || level === "B2") {
    ["lesen", "writing", "speaking"].forEach(skill => {
      (level === "B1" ? [skill + ":v1:", "mock:" + skill + ":v1:"] : ["mock:" + skill + ":v1:"])
        .forEach(group => read(group).forEach(attempt => { if (attempt?.result) record(skill); }));
    });
  }
  return { completedSkills: [...covered].map(skill => overviewSkillKeys[skill]), reviewCount };
}

const overviewContent = {
  A1: { mock: "Eight ÖSD practice sets; listening is included in the first set.", descriptions: ["Eight reading tests", "A1 listening practice", "Writing tasks and model answers", "Speaking practice and self-checks"] },
  A2: { mock: "Eight ÖSD practice sets; listening is included in the first set.", descriptions: ["Eight reading tests", "A2 listening practice", "Eight writing exercises", "Speaking practice and self-checks"] },
  B1: { mock: "Eight practice sets with Lesen, Schreiben and Sprechen. Hören uses the official model set.", descriptions: ["Eight reading practice sets", "Official ÖSD listening materials", "Eight writing practice sets", "Eight speaking practice sets"] },
  B2: { mock: "One practice set with Lesen, Schreiben and Sprechen. Hören uses the official model set.", descriptions: ["Official ÖSD reading materials", "Official ÖSD listening materials", "Official ÖSD writing materials", "Official ÖSD speaking materials"] },
};
export function osdOverviewContent(level) {
  const content = overviewContent[level];
  const descriptions = content?.descriptions || ["Official ÖSD reading materials", "Official ÖSD listening materials", "Official ÖSD writing materials", "Official ÖSD speaking materials"];
  return {
    mock: { available: Boolean(content), description: content?.mock || "Open the official ÖSD model exam materials." },
    descriptions: Object.fromEntries(Object.values(overviewSkillKeys).map((skill, index) => [skill, descriptions[index]])),
  };
}

export default function OsdRoom({
  uid,
  level,
  section,
  navigate,
  locked,
  idToken,
}) {
  const key = uid && "falowen:osd:" + uid + ":" + level;
  const [done, save] = useLocalChoice(key && key + ":skills", "");
  const [date, setDate] = useLocalChoice(key && key + ":date", "");
  const completed = done.split(",").filter((id) => Object.hasOwn(skills, id));
  const skill = Object.hasOwn(skills, section) && !locked ? section : null;
  if (section === "overview") {
    const progress = locked ? { completedSkills: [], reviewCount: 0 } : readOsdOverviewProgress(uid, level, completed);
    return <ExamsOverviewPage osdOverview={{ level, locked, date, setDate, ...progress, ...osdOverviewContent(level) }} />;
  }
  if (section === "file" && !locked) {
    const progress = readOsdOverviewProgress(uid, level, completed);
    const completedTitles = Object.fromEntries(Object.keys(overviewSkillKeys).map((key, index) => [overviewSkillKeys[key], ["Lesen", "Hören", "Schreiben", "Sprechen"][index]]));
    return <section style={examLibraryListStyle}>
      <ExamLibraryHeader eyebrow="Exams Room practice history" title={level + " ÖSD practice history"}
        description="Your ÖSD practice and self-checks are separate from Goethe results and are saved on this device only." />
      <ExamLibraryCard title="Your progress" description={progress.reviewCount + " reviewed practices · " + progress.completedSkills.length + "/4 skills practised"}>
        <div className="exam-room-coverage" style={{marginTop: 12}}>
          <div className="exam-room-coverage-heading"><span>Skill coverage</span><strong>{progress.completedSkills.length * 25}%</strong></div>
          <div className="exam-room-coverage-track" role="progressbar" aria-label="ÖSD skill practice coverage" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.completedSkills.length * 25}>
            <div className="exam-room-coverage-fill" style={{width: progress.completedSkills.length * 25 + "%"}} />
          </div>
        </div>
        <div style={{display:"flex",flexWrap:"wrap",gap:8,marginTop:12}}>
          {Object.entries(completedTitles).map(([skill,title]) => <span key={skill} style={styles.badge}>{title} · {progress.completedSkills.includes(skill) ? "Practised" : "Not yet practised"}</span>)}
        </div>
        <p style={styles.helperText}>Coverage records practice, not an exam pass or official grade.</p>
      </ExamLibraryCard>
      <ExamLibraryHeader eyebrow="ÖSD exam hub" title="Registration and exam structure"
        description="Find the official model set and record your booked exam date. Official dates, fees and registration are confirmed by ÖSD or the exam centre.">
        <div className="exam-room-date-control" style={{marginTop:12}}>
          <label>ÖSD {level} exam date <input type="date" value={date} onChange={event=>setDate(event.target.value)} /></label>
          {date && <button type="button" className="exam-room-text-action" onClick={()=>setDate("")}>Clear date</button>}
        </div>
        <p style={styles.helperText}>Personal reminder · saved on this device only, not a booking.</p>
        <a style={{...styles.primaryButton,...styles.primaryButtonLink}} href={"https://osd.at/en/portfolio-item/" + resources[level] + "/"} target="_blank" rel="noreferrer">Open official ÖSD {level} materials ↗</a>
      </ExamLibraryHeader>
    </section>;
  }
  if (level === "B2" && uid && !locked && section === "mocks")
    return <OsdB2Mock key={uid} uid={uid} idToken={idToken} />;
  if (level === "B1" && !locked && section === "mocks")
    return <OsdB1Mocks key={uid} uid={uid} idToken={idToken}
      onComplete={s=>save([...new Set([...completed,s])].join(","))}/>;
  if (level === "B1" && !locked && ["lesen", "writing", "speaking"].includes(section))
    return <OsdB1Practice key={uid + section} uid={uid} section={section} idToken={idToken} onComplete={() => save([...new Set([...completed,section])].join(","))} />;
  if (level === "A2" && !locked && section === "speaking") return <OsdA2Speaking key={uid} uid={uid} />;
  if (level === "A1" && !locked && section === "speaking") return <OsdA1Speaking key={uid} uid={uid} />;
  if ((level === "A1" || level === "A2") && !locked)
    return (
      <OsdPractice level={level} key={uid+":"+level+":"+section}
        uid={uid}
        section={section}
        navigate={navigate}
        idToken={idToken}
        date={date}
        setDate={setDate}
      />
    );
  const link = (
    <a
      href={"https://osd.at/en/portfolio-item/" + resources[level] + "/"}
      target="_blank"
      rel="noreferrer"
    >
      Open official ÖSD {level} materials ↗
    </a>
  );
  return (
    <section className="osd-room" style={{...styles.card,margin:0}}>
      <small>ÖSD Zertifikat {level} · Independent preparation</small>
      {skill ? (
        <>
          <h2>{skills[skill][0]}</h2>
          <p>{skills[skill][1]}</p>
          <p>
            Use the {skills[skill][0]} section of the official model set below.
          </p>
          <label>
            <input
              type="checkbox"
              checked={completed.includes(skill)}
              onChange={(e) =>
                save(
                  (e.target.checked
                    ? [...completed, skill]
                    : completed.filter((id) => id !== skill)
                  ).join(","),
                )
              }
            />{" "}
            I practised this skill
          </label>
        </>
      ) : section === "mocks" ? (
        <>
          <h2>Official model exam</h2>
          <p>
            Open the ÖSD page and choose Model Set for the sample paper and
            audio. Check your answers there and return here to record your
            practice.
          </p>
        </>
      ) : (
        <>
          <h2>Prepare for ÖSD Zertifikat {level}</h2>
          <p>{level === "B1" && !locked ? "Choose Reading, Writing or Speaking for eight practice sets each. Use the official model set for Listening." : "Work through the official model set and track each skill here."}</p>
          {!locked && (
            <div className="osd-skills">
              {Object.entries(skills).map(([id, [title]]) => (
                <button key={id} onClick={() => navigate("/exams/" + id)}>
                  {completed.includes(id) ? "✓ " : ""}
                  {title} →
                </button>
              ))}
            </div>
          )}
        </>
      )}
      <p>{link}</p>
      {!locked && (
        <footer>
          {completed.length}/4 skills practised {date && " · Exam on " + date}
          <br />
          Self-check only. Progress and date are local to this browser. No
          grades are submitted.
        </footer>
      )}
    </section>
  );
}
