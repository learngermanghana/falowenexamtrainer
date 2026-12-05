import React from "react";
import { Link } from "react-router-dom";
import { getB1GoethePractice } from "../data/b1GoethePractice";

export default function B1GoethePractice({ day, expanded = false }) {
  const practice = getB1GoethePractice(day);
  if (Number(day) === 1 || !practice) return null;
  return (
    <details lang="de" open={expanded || [17, 23].includes(Number(day))} style={{ padding: 16, border: "1px solid #bfdbfe", borderRadius: 14 }}>
      <summary>Goethe B1 üben · {practice.title}</summary>
      {Number(day) === 17 ? <p>Neues Lernmaterial · Behörden und Formulare. Die Übungen sind unbewertet. Frühere Aufgaben und Ergebnisse bleiben unverändert. <Link to="/campus/course/lesson/B1/17?view=workbook&legacy=1">Bisheriges Workbook · Lernstrategien öffnen</Link>.</p> : Number(day) === 23 ? <p>Unbewertete Vorbereitung auf den digitalen Sprechmock. Der bewertete Versuch beginnt separat.</p> : <p>Übung zur Vorbereitung. Ihre reguläre Abgabe finden Sie im Workbook.</p>}
      {practice.focus && <p>{practice.focus}</p>}
      {practice.tasks.map(({label, prompt}) => (
        <section key={label}>
          <h3>{label}</h3>
          <p>{prompt}</p>
        </section>
      ))}
    </details>
  );
}
