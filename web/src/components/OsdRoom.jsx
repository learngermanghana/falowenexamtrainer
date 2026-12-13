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
    <section className="osd-room">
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
      ) : section === "file" && !locked ? (
        <>
          <h2>Exam file and date</h2>
          <label>
            ÖSD {level} exam date{" "}
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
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
