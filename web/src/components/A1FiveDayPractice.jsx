import React, { useState } from "react";

const activities = {
  5: {
    title: "Sich vorstellen und Artikel",
    questions: [
      ["___ Name ist Ama.", ["Mein", "Meine", "Meinung"], 0],
      ["Ich ___ aus Ghana.", ["kommt", "komme", "kommen"], 1],
      ["___ wohnst du? – In Accra.", ["Wer", "Wo", "Wie"], 1],
      ["___ Tisch", ["der", "die", "das"], 0],
      ["___ Buch", ["der", "die", "das"], 2],
    ],
    task: "Stellen Sie sich vor: Name, Land, Wohnort und Sprache. Fragen Sie danach eine andere Person: Wie heißen Sie? Woher kommen Sie?",
    model: "Ich heiße Ama. Ich komme aus Ghana. Ich wohne in Accra. Ich spreche Englisch und Deutsch.",
  },
  6: {
    title: "Familie und Hobbys",
    questions: [
      ["Das ist ___ Mutter.", ["mein", "meine", "meinen"], 1],
      ["Das ist ___ Bruder.", ["mein", "meine", "meinen"], 0],
      ["Ich höre ___ Musik.", ["gern", "Name", "wo"], 0],
      ["___ du Geschwister?", ["Hast", "Hat", "Haben"], 0],
      ["Meine Schwester ___ Fußball.", ["spiele", "spielt", "spielen"], 1],
    ],
    task: "Schreiben Sie drei kurze Sätze über Ihre Familie oder eine erfundene Familie. Sagen Sie auch, was eine Person gern macht.",
    model: "Das ist meine Schwester. Sie heißt Abena. Sie spielt gern Fußball.",
  },
  13: {
    title: "Zahlen, Uhrzeit und Sätze",
    questions: [
      ["Wie schreibt man 42?", ["vierzehn", "zweiundvierzig", "vierundzwanzig"], 1],
      ["Der Kurs beginnt um 18:00 Uhr. Das ist ...", ["acht Uhr", "sechzehn Uhr", "achtzehn Uhr"], 2],
      ["Das Brot kostet 3 Euro. Wie viel kostet es?", ["Drei Euro", "Dreizehn Euro", "Drei Uhr"], 0],
      ["Welche Aussage ist richtig?", ["Heute ich lerne Deutsch.", "Heute lerne ich Deutsch.", "Heute Deutsch ich lerne."], 1],
      ["Welche Frage ist richtig?", ["Wo du wohnst?", "Wo wohnst du?", "Wo wohnen du?"], 1],
    ],
    task: "Schreiben Sie einen Satz über Ihren Deutschkurs: Tag und Uhrzeit. Fragen Sie eine Person nach dem Preis eines Buches.",
    model: "Der Kurs beginnt am Montag um 18 Uhr. Wie viel kostet das Buch?",
  },
  14: {
    title: "Modalverben im Alltag",
    questions: [
      ["Ich ___ Deutsch sprechen.", ["kann", "kannst", "können"], 0],
      ["Du ___ heute arbeiten.", ["muss", "musst", "müssen"], 1],
      ["Wir ___ einen Kaffee trinken.", ["möchte", "möchtest", "möchten"], 2],
      ["Welche Aussage ist richtig?", ["Ich kann heute kommen.", "Ich kann komme heute.", "Ich heute kann kommen."], 0],
      ["Sie möchte früh ___.", ["aufstehen", "steht auf", "aufsteht"], 0],
    ],
    task: "Sagen Sie, was Sie gut können, was Sie heute machen müssen und was Sie am Wochenende machen möchten.",
    model: "Ich kann Englisch sprechen. Ich muss heute arbeiten. Am Wochenende möchte ich Musik hören.",
  },
  15: {
    title: "Höflich bitten und antworten",
    questions: [
      ["Sie möchten frische Luft. Was sagen Sie höflich?", ["Können Sie bitte das Fenster öffnen?", "Das Fenster ich öffnen.", "Fenster ist geöffnet?"], 0],
      ["Wie antworten Sie freundlich auf eine Bitte?", ["Ja, gern.", "Ich Name Ama.", "Am Montag."], 0],
      ["Sie brauchen einen Stift. Was fragen Sie?", ["Können Sie mir bitte einen Stift geben?", "Woher Stift kommen?", "Ich bin einen Stift."], 0],
      ["Welche Form ist eine höfliche Bitte?", ["Geben Sie mir bitte das Buch.", "Gibst Buch ich.", "Sie Buch geben ich."], 0],
      ["Was können Sie sagen, wenn Sie nicht helfen können?", ["Entschuldigung, leider kann ich nicht.", "Ich komme aus Ghana.", "Es ist drei Euro."], 0],
    ],
    task: "Arbeiten Sie zu zweit: Bitten Sie um ein Glas Wasser, einen Stift und das Öffnen einer Tür. Die andere Person antwortet. Tauschen Sie die Rollen.",
    model: "Können Sie mir bitte ein Glas Wasser geben? – Ja, gern. Hier bitte.",
  },
};

export default function A1FiveDayPractice({ day }) {
  const [answers, setAnswers] = useState({});
  const [checked, setChecked] = useState(false);
  const activity = activities[day];
  if (!activity) return null;
  const complete = activity.questions.every((_, index) => answers[index] !== undefined);
  const score = activity.questions.reduce((sum, question, index) => sum + (answers[index] === question[2] ? 1 : 0), 0);
  return <section lang="de" style={{ margin: 18, padding: 20, border: "1px solid #93c5fd", borderRadius: 14, background: "#eff6ff" }}>
    <h2>Zusatzübung · {activity.title}</h2>
    <p>Üben Sie selbst. Diese freiwillige Übung wird nicht abgegeben oder benotet.</p>
    {activity.questions.map(([question, choices, correct], index) => <fieldset key={question} style={{ margin: "12px 0", border: "1px solid #cbd5e1", borderRadius: 8 }}>
      <legend>{index + 1}. {question}</legend>
      {choices.map((choice, choiceIndex) => <label key={choice} style={{ display: "block", padding: 4 }}>
        <input type="radio" name={`a1-practice-${day}-${index}`} checked={answers[index] === choiceIndex} onChange={() => { setAnswers({ ...answers, [index]: choiceIndex }); setChecked(false); }} /> {choice}
      </label>)}
      {checked && <p>{answers[index] === correct ? "Richtig!" : `Lösung: ${choices[correct]}`}</p>}
    </fieldset>)}
    <button type="button" disabled={!complete} onClick={() => setChecked(true)}>Antworten prüfen</button>
    {checked && <p role="status">{score} von {activity.questions.length} richtig. Versuchen Sie es gern noch einmal.</p>}
    <h3>Sprechen oder Schreiben</h3><p>{activity.task}</p>
    <details><summary>Beispiel ansehen</summary><p>{activity.model}</p></details>
  </section>;
}
