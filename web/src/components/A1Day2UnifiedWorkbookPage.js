import React from "react";
import A1TutorMarkedWorkbookShell from "./A1TutorMarkedWorkbookShell";
import { styles } from "../styles";

const block = { ...styles.card, display: "grid", gap: 12 };
const question = { border: "1px solid #e2e8f0", background: "#fff", borderRadius: 10, padding: 12, display: "grid", gap: 6 };
// Keep these items in the same order as the registered Day 2 marking key.
const quiz = [
  ["1. Which German word is spelled ha – uh – en – day?", ["A) Hase", "B) Hund", "C) Heiß", "D) Hagel"]],
  ["2. Which German word is spelled es – ah – el – tset?", ["A) Sauer", "B) Sitz", "C) Scharf", "D) Salz"]],
  ["3. Which German word is spelled kah – ah – tay – tset – ay?", ["A) Katze", "B) Käse", "C) Kaffee", "D) Kamin"]],
  ["4. Which character represents a double 's' sound and is called scharfes S?", ["A) Ä", "B) Ö", "C) Ü", "D) ß"]],
];
const formalityQuiz = [
  ["1. You are speaking formally to a teacher or business partner. Which pronoun do you use?", ["A) du", "B) ihr", "C) Sie"]],
  ["2. You are talking to your best friend at university. Which pronoun do you use?", ["A) du", "B) ihr", "C) Sie"]],
  ["3. You are addressing a group of three close friends. Which pronoun do you use?", ["A) du", "B) ihr", "C) Sie"]],
  ["4. Guten Tag, Frau Müller! Wie heißen _____?", ["A) du", "B) Sie", "C) sie"]],
  ["5. You are asking two customers politely: Woher kommen _____?", ["A) ihr", "B) du", "C) Sie"]],
];
const pronounQuiz = [
  ["1. Which German personal pronoun means I?", ["A) ich", "B) du", "C) er", "D) wir"]],
  ["2. Which pronoun replaces Peter (he)?", ["A) sie", "B) er", "C) es", "D) ihr"]],
  ["3. Which pronoun replaces Anna (she)?", ["A) wir", "B) du", "C) sie", "D) er"]],
  ["4. Which pronoun replaces Peter und ich (we)?", ["A) er", "B) ihr", "C) sie", "D) wir"]],
  ["5. Which pronoun replaces das Kind (it)?", ["A) du", "B) es", "C) er", "D) ich"]],
];
const spellingQuiz = [
  ["1. Which sequence spells Haus?", ["A) H-A-U-S", "B) H-U-A-S", "C) H-A-S-U", "D) A-H-U-S"]],
  ["2. Which sequence spells Lina?", ["A) L-N-I-A", "B) L-I-N-A", "C) L-I-A-N", "D) I-L-N-A"]],
  ["3. Which letter is O-Umlaut?", ["A) Ä", "B) Ü", "C) Ö", "D) ß"]],
  ["4. Which sequence spells Name?", ["A) N-M-A-E", "B) M-A-N-E", "C) N-A-E-M", "D) N-A-M-E"]],
  ["5. Which letter has the German letter name veh?", ["A) W", "B) V", "C) F", "D) U"]],
];

const MultipleChoice = ({ items }) => (
  <div style={{ display: "grid", gap: 10 }}>
    {items.map(([stem, options]) => (
      <div key={stem} style={question}>
        <strong>{stem}</strong>
        {options.map(option => <span key={option}>{option}</span>)}
      </div>
    ))}
  </div>
);

export default function A1Day2UnifiedWorkbookPage() {
  return (
    <A1TutorMarkedWorkbookShell
      fallbackAssignmentKey="A1-0.2_1.1"
      title="A1 · Day 2 · Alphabet and Personal Pronouns"
      subtitle="One combined assignment · Five sections · 100 marks"
      assignmentIntro="Complete every section and use Review & Submit once. Each of the five parts is worth 20 marks. Verb conjugation is taught on Day 3. Earlier submissions keep their original marking key. If you started an older draft, answer the updated Teil 3 and Teil 4 again."
      submitTitle="Submit A1 · Day 2 Combined Assignment"
      submitDescription="Include all five parts in your submission: Teil 1 (1–5), Teil 2 formality (1–5), Teil 3 (1–5), Teil 4 (1–5), then your Teil 5 guided introduction. This is a new assignment; previous chapter scores are not transferred."
    >
      <section style={block}>
        <h2 style={{ margin: 0 }}>Teil 1 · Alphabet und Buchstabieren — 20 Punkte</h2>
        <p style={{ margin: 0 }}>Übung 1 · Phonetisches Wörter-Rätsel. Read the German letter names in the sequence and identify the spelled word.</p>
        <MultipleChoice items={quiz} />
        <div style={question}><strong>5. Which letter is A with two dots above it (as in Apfel → Äpfel)?</strong><span>Write the German letter or its name (A-Umlaut) in your answer box below.</span></div>
      </section>
      <section style={block}>
        <h2 style={{ margin: 0 }}>Teil 2 · du, ihr oder Sie? — 20 Punkte</h2>
        <p style={{ margin: 0 }}>Übung 4 · Formality & Context Choice. Choose du, ihr, or Sie for each situation. Use formal Sie when speaking politely, including to more than one customer.</p>
        <MultipleChoice items={formalityQuiz} />
      </section>
      <section style={block}>
        <h2 style={{ margin: 0 }}>Teil 3 · Personalpronomen — 20 Punkte</h2>
        <p style={{ margin: 0 }}>Choose the pronoun that matches the person or English meaning. You do not need to conjugate verbs.</p>
        <MultipleChoice items={pronounQuiz} />
      </section>
      <section style={block}>
        <h2 style={{ margin: 0 }}>Teil 4 · Buchstabieren — 20 Punkte</h2>
        <p style={{ margin: 0 }}>Choose the correctly spelled word or German letter.</p>
        <MultipleChoice items={spellingQuiz} />
      </section>
      <section style={block}>
        <h2 style={{ margin: 0 }}>Teil 5 · Erste Sätze — 20 Punkte</h2>
        <p style={{ margin: 0 }}>Answer each prompt using the ready-made phrases below. Full verb conjugation is not required yet.</p>
        <ol style={{ margin: 0, paddingLeft: 24, lineHeight: 1.8 }}>
          <li>Begrüßen Sie Ihren Lehrer. (Greet your teacher.)</li>
          <li>Wie heißen Sie? (What is your name?)</li>
          <li>Wo wohnen Sie? (Where do you live?)</li>
          <li>Welche Sprache lernen Sie? (Which language are you learning?)</li>
          <li>Buchstabieren Sie Ihren Namen. (Spell your name.)</li>
        </ol>
        <div style={{ ...question, background: "#eff6ff" }}>Example structure only: Hallo! Ich heiße … / Ich wohne … / Ich lerne … Do not copy this example as your full response.</div>
      </section>
    </A1TutorMarkedWorkbookShell>
  );
}
