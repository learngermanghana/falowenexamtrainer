import React, { useState } from "react";
import OsdB1Practice, { readRecords, recordKey } from "./OsdB1Practice";
import mockSets from "../data/osdB2Mock.json";

const practice = {
  level: "B2",
  endpoint: "/api/osd-b2/review",
  modules: {
    lesen: { label: "Lesen", minutes: 65 },
    writing: { label: "Schreiben", minutes: 75 },
    speaking: { label: "Sprechen", minutes: 15 },
  },
  details: {
    lesen: "· 5 Teile · 30 Aufgaben · 30 Übungspunkte",
    writing: "· 2 Aufgaben · Selbstkontrolle",
    speaking: "Vorbereitung · ca. 15 Minuten Gespräch · Selbstkontrolle",
  },
  tips: {
    writing: [
      "Meines Erachtens … Ein wichtiger Grund dafür ist … Zusammenfassend lässt sich sagen, dass …",
      "Ich wende mich an Sie, weil … Angesichts dieser Mängel bitte ich Sie um … Ich freue mich auf Ihre Rückmeldung.",
    ],
    speaking: [
      "Mein Thema lautet … Ein Vorteil besteht darin, dass … Zusammenfassend …",
      "Ich verstehe deinen Einwand. Allerdings … Wie wäre es als Kompromiss mit …?",
      "Für diese Möglichkeit spricht … Wenn wir beide Optionen vergleichen, würde ich …",
    ],
  },
  finishedLabel: "✓ Alle drei verfügbaren Fertigkeiten geübt",
};

const skills = Object.keys(practice.modules);

export default function OsdB2Mock({ uid, idToken }) {
  const [section, setSection] = useState(null);
  const [records, setRecords] = useState(() => Object.fromEntries(
    skills.map(skill => [skill, readRecords(recordKey(uid, skill, true, practice.level))]),
  ));
  const completed = skill => Boolean(records[skill]?.[0]?.result);
  if (section) {
    const next = skills.find(skill => skill !== section && !completed(skill));
    return <OsdB1Practice
      key={section}
      variant={practice}
      section={section}
      uid={uid}
      idToken={idToken}
      initialRecords={records[section]}
      mockIndex={0}
      mockSets={mockSets}
      onBack={() => setSection(null)}
      onSave={value => setRecords(previous => ({ ...previous, [section]: value }))}
      next={next ? { label: practice.modules[next].label, open: () => setSection(next) } : null}
    />;
  }
  return <section className="osd-room za" lang="de">
    <header>
      <small>FALOWEN / ÖSD B2 TRAINING</small>
      <h2>B2-Übungsprüfung 1</h2>
      <h3>{mockSets[0].title}</h3>
      <p>Lesen 65 Min. · Schreiben 75 Min. · Sprechen ca. 15 Min.</p>
      <p>Dieser Falowen-Übungssatz weicht vom offiziellen ÖSD-Format ab. Die Zeiten sind Richtwerte.</p>
    </header>
    <div className="za-actions">{skills.map(skill => (
      <button type="button" key={skill} onClick={() => setSection(skill)}>
        {practice.modules[skill].label}{completed(skill) ? " ✓" : records[skill]?.[0] ? " · Weiter" : ""}
      </button>
    ))}</div>
    <p role="status">{skills.filter(completed).length} / 3 verfügbare Fertigkeiten geübt</p>
    <p><strong>Hören ist in diesem Übungssatz nicht enthalten.</strong>{" "}
      <a href="https://osd.at/portfolio-item/osd-zertifikat-b2-zb2/" target="_blank" rel="noreferrer">
        Offiziellen ÖSD-Modellsatz mit Audio öffnen ↗
      </a>
    </p>
  </section>;
}
