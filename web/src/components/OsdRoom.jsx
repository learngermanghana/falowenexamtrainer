import React, { useEffect, useState } from "react";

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

const sets = [
  {
    title: "Im Stadtteil",
    lesen: [
      "Der Gartenverein sucht Helfer für das Sommerfest. Wer beim Aufbau hilft, kommt am Freitag um 16 Uhr. Für den Kuchenverkauf am Samstag sind schon genug Leute angemeldet. Für den Abbau am Sonntag fehlen noch zwei Personen. Auch Nichtmitglieder dürfen mitmachen. Bitte melden Sie sich bis Mittwoch per E-Mail.",
      "Wann können Sie noch helfen? Müssen Sie Mitglied sein?",
      "Freitag beim Aufbau oder Sonntag beim Abbau. Auch Nichtmitglieder sind willkommen.",
    ],
    horen: [
      "Hier ist die Stadtbibliothek Wien. Der Lesekreis trifft sich morgen wie gewohnt um achtzehn Uhr. Wegen der Bauarbeiten können wir den großen Saal nicht nutzen. Kommen Sie bitte direkt ins Café im Erdgeschoss. Sie brauchen diesmal kein Buch mitzubringen. Wir verteilen Kopien.",
      "Was ändert sich am Treffpunkt? Was sollen Sie mitbringen?",
      "Das Treffen findet im Café statt. Sie brauchen kein Buch.",
    ],
    writing: [
      "Schreiben Sie einer Freundin, die das Sommerfest verpasst hat. Beschreiben Sie das Fest, erklären Sie, was Ihnen besonders gefallen hat, und schlagen Sie ein Treffen vor. Schreiben Sie circa 80 Wörter.",
      "Haben Sie alle drei Punkte behandelt und persönlich gegrüßt?",
    ],
    speaking: [
      "Planen Sie mit einem Partner einen Büchertausch im Viertel. Einigen Sie sich auf Ort, Termin, Werbung und Aufgaben.",
      "Haben Sie einen Gegenvorschlag gemacht und die Vereinbarung zusammengefasst?",
    ],
  },
  {
    title: "Unterwegs",
    lesen: [
      "Seit Mai fahren wir im Betrieb gemeinsam zur Arbeit. Anfangs hatte ich Angst, meine Kolleginnen warten zu lassen. Inzwischen klappt die Absprache gut. Nur mittwochs nehme ich weiterhin den Bus, weil ich nach Feierabend direkt zum Sprachkurs fahre. Das gesparte Benzingeld lege ich für eine Reise zurück.",
      "Warum nimmt die Person mittwochs den Bus? Was macht sie mit dem gesparten Geld?",
      "Sie fährt direkt zum Sprachkurs und spart für eine Reise.",
    ],
    horen: [
      "Eine Durchsage für die Reisenden nach Salzburg. Der Zug um neun Uhr zehn fährt heute von Gleis sieben statt von Gleis drei. Die Abfahrt verzögert sich um zwanzig Minuten. Ihre Fahrkarten gelten auch im nächsten Zug um zehn Uhr.",
      "Von welchem Gleis fährt der erste Zug und wann? Müssen Sie für den nächsten Zug neu bezahlen?",
      "Gleis sieben um 9.30 Uhr. Die Fahrkarte bleibt gültig.",
    ],
    writing: [
      "Im Forum schreibt Jan: „Für kurze Wege braucht niemand ein Auto.“ Schreiben Sie Ihre Meinung dazu. Begründen Sie Ihre Position mit einem Beispiel. Schreiben Sie circa 80 Wörter.",
      "Ist Ihre Meinung klar? Haben Sie auf Jan reagiert und ein Beispiel genannt?",
    ],
    speaking: [
      "Präsentieren Sie das Thema „Autofrei in der Innenstadt“. Beschreiben Sie eigene Erfahrungen, die Situation in Ihrem Heimatland, Vor- und Nachteile und Ihre Meinung. Bitten Sie Ihren Partner um eine Frage.",
      "Haben Sie das Thema eingeführt, Ihre Meinung begründet und auf die Frage reagiert?",
    ],
  },
];

function Drill({ skill, item }) {
  const [error, setError] = useState(false);
  const [notes, setNotes] = useState("");
  useEffect(
    () => () => {
      if (skill === "horen") window.speechSynthesis?.cancel();
    },
    [skill],
  );
  function play() {
    try {
      const speech = new SpeechSynthesisUtterance(item[0]);
      speech.lang = "de-DE";
      speech.onerror = (e) => {
        if (!["interrupted", "canceled"].includes(e.error)) setError(true);
      };
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(speech);
    } catch {
      setError(true);
    }
  }
  return (
    <div lang="de">
      {skill === "horen" ? (
        <>
          <button type="button" onClick={play}>
            ▶ Anhören · Computerstimme
          </button>
          {error && <p>Audio nicht verfügbar. Bitte öffnen Sie den Text.</p>}
          <details>
            <summary>Hörtext anzeigen</summary>
            {item[0]}
          </details>
        </>
      ) : (
        <p>{item[0]}</p>
      )}
      {item[2] && <p>{item[1]}</p>}
      <label>
        {skill === "writing" ? "Ihr Text" : "Ihre Notizen"} (nur für diese
        Ansicht)
        <textarea
          rows={skill === "writing" ? 9 : 3}
          style={{ width: "100%", boxSizing: "border-box", font: "inherit" }}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </label>
      <p>{notes.trim().split(/\s+/).filter(Boolean).length} Wörter</p>
      <details>
        <summary>Selbstkontrolle</summary>
        <p>{item[item.length - 1]}</p>
      </details>
    </div>
  );
}

export default function OsdRoom({ uid, level, section, navigate, locked }) {
  const key = uid && "falowen:osd:" + uid + ":" + level;
  const [done, save] = useLocalChoice(key && key + ":skills", "");
  const [date, setDate] = useLocalChoice(key && key + ":date", "");
  const completed = done.split(",").filter((id) => Object.hasOwn(skills, id));
  const skill = Object.hasOwn(skills, section) && !locked ? section : null;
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
          {level === "B1" ? (
            sets.map((set) => (
              <article key={set.title}>
                <h3>{set.title}</h3>
                <Drill skill={skill} item={set[skill]} />
              </article>
            ))
          ) : (
            <p>
              Use the {skills[skill][0]} section of the official model set
              below.
            </p>
          )}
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
          <p>
            {level === "B1"
              ? "Practise all four skills with short Falowen exercises, then try the official ZB1 model exam."
              : "Work through the official model set and track each skill here."}
          </p>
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
