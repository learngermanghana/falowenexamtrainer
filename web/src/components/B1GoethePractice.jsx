import React from "react";
import { getB1GoethePractice } from "../data/b1GoethePractice";

export default function B1GoethePractice({ day, expanded = false }) {
  const practice = getB1GoethePractice(day);
  if (!practice) return null;
  return (
    <details lang="de" open={expanded || [17, 23].includes(Number(day))} style={{ padding: 16, border: "1px solid #bfdbfe", borderRadius: 14 }}>
      <summary>Goethe B1 üben · {practice.title}</summary>
      <p>Übung zur Vorbereitung. Ihre reguläre Abgabe finden Sie im Workbook.</p>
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
