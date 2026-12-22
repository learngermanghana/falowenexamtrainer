import React from "react";
import AppBackButton from "./navigation/AppBackButton";
import A2MiniLearningBlock from "./A2MiniLearningBlock";
import { styles } from "../styles";
const box = { ...styles.card, display: "grid", gap: 12 };
const examples = [
  "Wenn ich später komme, rufe ich an.",
  "Falls Freitag nicht geht, kann ich am Montag kommen.",
  "Könnten Sie mir sagen, ob noch ein Termin frei ist?",
  "Ich würde gern einen Termin vereinbaren.",
];

export default function A2Day21EinWochenendePlanenWennObFallsGrammarPage({ embedded = false }) {
  return (
    <div style={{ ...styles.container, display: "grid", gap: 16 }}>
      {!embedded && <AppBackButton label="Back to Course Book" fallbackPath="/campus/course" />}
      <header style={box}>
        <h1 style={styles.title}>A2 Day 21 · Termine vereinbaren, verschieben und absagen</h1>
        <p lang="en">English uses if in both cases. German uses <strong>wenn / falls</strong> for a condition and <strong>ob</strong> for an indirect yes/no question.</p>
      </header>
      <section style={box}>
        <h2>1. Wenn und falls</h2>
        <p>Wenn ich später <strong>komme</strong>, <strong>rufe</strong> ich an. — If I’m running late, I’ll call.</p>
        <p>Falls Freitag nicht <strong>geht</strong>, <strong>kann</strong> ich am Montag kommen. — If Friday doesn’t work, I can come on Monday.</p>
        <p lang="en">The verb comes last in the condition. When the condition comes first, put the main verb directly after the comma.</p>
      </section>
      <section style={box}>
        <h2>2. Höflich fragen mit ob</h2>
        <p>Ist noch ein Termin frei? → Könnten Sie mir sagen, <strong>ob</strong> noch ein Termin frei <strong>ist</strong>?</p>
        <p lang="en">Could you tell me whether an appointment is still available? Use ob and move ist to the end.</p>
      </section>
      <section style={box}>
        <h2>3. Am Telefon</h2>
        <p><strong>Vereinbaren · Book</strong> — Ich würde gern einen Termin vereinbaren.</p>
        <p><strong>Absagen · Cancel</strong> — Es tut mir leid. Ich muss meinen Termin am Montag absagen.</p>
        <p><strong>Verschieben · Reschedule</strong> — Könnten wir den Termin von Montag auf Freitag verschieben?</p>
        <p><strong>Bestätigen · Confirm</strong> — Ja, Freitag um 15 Uhr passt mir. Vielen Dank!</p>
        <p lang="en">Absagen separates in a normal statement. Ich sage den Termin ab. After müssen, use the whole infinitive at the end. Ich muss den Termin absagen.</p>
      </section>
      <A2MiniLearningBlock
        title="Knowledge Test · wenn, falls oder ob?"
        rule="Wenn und falls nennen eine Bedingung. Ob leitet eine indirekte Ja/Nein-Frage ein."
        examples={examples}
        questions={[
          { stem: "___ ich später komme, rufe ich an.", options: ["Wenn", "Ob", "Denn"], answer: 0, explanation: "Wenn nennt eine Bedingung." },
          { stem: "Wissen Sie, ___ der Arzt Zeit hat?", options: ["falls", "ob", "wenn"], answer: 1, explanation: "Hat der Arzt Zeit? Die indirekte Frage beginnt mit ob." },
          { stem: "Falls Montag nicht geht, ...", options: ["ich komme am Dienstag.", "komme ich am Dienstag.", "am Dienstag ich komme."], answer: 1, explanation: "Das Verb steht direkt nach dem Komma." },
          { stem: "Ich sage den Termin ___.", options: ["an", "aus", "ab"], answer: 2, explanation: "Absagen ist trennbar." },
          { stem: "Sie möchten einen anderen Tag. Was sagen Sie?", options: ["Ich bestätige den Termin.", "Können wir den Termin verschieben?", "Ich bin pünktlich."], answer: 1, explanation: "Verschieben bedeutet, einen neuen Zeitpunkt zu wählen." },
          { stem: "Welcher Satz ist höflich und richtig?", options: ["Könnten Sie mir sagen, ob ist Freitag frei?", "Könnten Sie mir sagen, ob Freitag frei ist?", "Ob Freitag ist frei?"], answer: 1, explanation: "Nach ob steht ist am Ende." },
        ]}
        outputPrompt="Sagen Sie Ihren Termin ab. Nennen Sie einen Grund und fragen Sie mit ob nach einer Alternative."
        starters={["Es tut mir leid, ...", "Ich muss ...", "Könnten Sie mir sagen, ob ...", "Falls das nicht geht, ...", "Vielen Dank für ..."]}
      />
    </div>
  );
}
