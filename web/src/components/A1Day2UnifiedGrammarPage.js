import React from "react";
import AppBackButton from "./navigation/AppBackButton";
import { styles } from "../styles";

const section = { ...styles.card, display: "grid", gap: 12 };
const tableCell = { padding: "10px 12px", textAlign: "left", borderBottom: "1px solid #e2e8f0" };

const pronouns = [
  ["ich", "I", "Ich bin Ama.", "I am Ama."],
  ["du", "you (informal, one person)", "Du bist Kojo.", "You are Kojo."],
  ["er", "he", "Er ist Paul.", "He is Paul."],
  ["sie", "she", "Sie ist Maria.", "She is Maria."],
  ["es", "it", "Es ist ein Buch.", "It is a book."],
  ["Sie", "you (formal)", "Wie heißen Sie?", "What is your name?"],
];

export default function A1Day2UnifiedGrammarPage() {
  return (
    <main style={{ ...styles.container, display: "grid", gap: 16 }}>
      <header style={section}>
        <AppBackButton label="Back to Day 2" fallbackPath="/campus/course/lesson/A1/2?chapter=0.2" />
        <p style={{ margin: 0, color: "#475569", fontWeight: 700 }}>A1.1 · Foundations · Day 2</p>
        <h1 style={{ ...styles.title, margin: 0 }}>Personalpronomen · Personal Pronouns</h1>
        <p style={{ margin: 0, lineHeight: 1.6 }}>Personal pronouns can replace nouns and names. They help you say who or what you are talking about.</p>
        <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 12, padding: 12 }}>
          <strong>Today's goal:</strong> I can recognize and choose the correct personal pronoun for one person or thing and address someone politely.
        </div>
      </header>

      <section style={section}>
        <h2 style={{ margin: 0 }}>Personalpronomen im Singular</h2>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
            <thead><tr>{["Deutsch", "English", "Beispiel", "Translation"].map(h => <th key={h} scope="col" style={tableCell}>{h}</th>)}</tr></thead>
            <tbody>{pronouns.map(([pronoun, meaning, example, translation]) => (
              <tr key={pronoun}>
                <th scope="row" style={tableCell}>{pronoun}</th>
                <td style={tableCell}>{meaning}</td>
                <td style={tableCell}>{example}</td>
                <td style={tableCell}>{translation}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </section>

      <section style={section}>
        <h2 style={{ margin: 0 }}>du oder Sie?</h2>
        <p style={{ margin: 0 }}><strong>du</strong> is informal. Use it with a friend or family member.</p>
        <p style={{ margin: 0 }}><strong>Sie</strong> is formal. Use it when addressing someone politely, for example a customer.</p>
        <p style={{ margin: 0 }}><strong>Remember:</strong> Formal <strong>Sie</strong> is always capitalized. The pronoun <strong>sie</strong> meaning “she” is lowercase except at the beginning of a sentence.</p>
        <div style={{ background: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: 12, padding: 12 }}>
          <p style={{ margin: "0 0 6px" }}>Wie heißt du? — What is your name? (informal)</p>
          <p style={{ margin: 0 }}>Wie heißen Sie? — What is your name? (formal)</p>
        </div>
      </section>

      <section style={section}>
        <h2 style={{ margin: 0 }}>Namen ersetzen · Replace names</h2>
        <p style={{ margin: 0 }}>Paul → <strong>er</strong></p>
        <p style={{ margin: 0 }}>Maria → <strong>sie</strong></p>
        <p style={{ margin: 0 }}>das Buch → <strong>es</strong></p>
        <p style={{ margin: 0, color: "#475569" }}>Review the pronouns, then continue to the Day 2 assignment.</p>
      </section>
    </main>
  );
}
