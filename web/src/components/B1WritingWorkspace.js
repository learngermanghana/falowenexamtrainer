import React, { useEffect, useMemo, useRef, useState } from "react";
import { getWritingCheatSheet } from "../data/writingCheatSheets";
import { styles } from "../styles";
import B1InlineWritingAnalyser from "./B1InlineWritingAnalyser";
import LowerWritingSupportTabs, { LowerWritingIdeas } from "./LowerWritingSupportTabs";
import { a2WritingIdeas } from "../data/a2WritingIdeas";
import { b1WritingIdeas, b1NativeWritingIdeaPoints } from "../data/b1WritingIdeas";
import { b1CleanupWritingIdeas } from "../data/b1CleanupWritingIdeas";
import { getA2WritingFormat } from "../data/a2WritingSchedule";
import { getA2GoetheWritingTask } from "../data/a2GoetheWritingTasks";
import { getB1WritingTask } from "../data/b1WritingTasks";
import { suggestWritingStyle } from "../data/consistentWritingPatterns";
import { getGuidedWritingTemplate } from "../data/guidedWritingTemplates";

const textareaStyle = {
  width: "100%",
  boxSizing: "border-box",
  border: "1px solid #cbd5e1",
  borderRadius: 12,
  background: "#fff",
  color: "#111827",
  font: "inherit",
  lineHeight: 1.7,
  padding: 12,
  resize: "vertical",
};

const cardStyle = {
  ...styles.card,
  display: "grid",
  gap: 12,
  border: "1px solid #bfdbfe",
  background: "#f8fafc",
  boxShadow: "none",
};

const templateLabels = {
  formal: "Formal letter",
  informal: "Informal letter",
  opinion: "Opinion essay",
};
const templateFormats = {
  A2: ["formal", "informal"],
  B1: ["formal", "informal", "opinion"],
};

function getLetterGreeting(style, prompt) {
  if (style === "formal") {
    const name = prompt.match(/\b(Frau|Herrn?) ([A-ZÄÖÜ][a-zäöüß-]+)(?: ([A-ZÄÖÜ][a-zäöüß-]+))?/);
    if (!name) return "Sehr geehrte Damen und Herren,";
    return name[1] === "Frau"
      ? `Sehr geehrte Frau ${name[3] || name[2]},`
      : `Sehr geehrter Herr ${name[3] || name[2]},`;
  }

  const name = prompt.match(/\b(?:E-Mail|Brief) an ([A-ZÄÖÜ][a-zäöüß-]+):/)
    || prompt.match(/\b(?:Freund(?:in)?|Schwester|Bruder) ([A-ZÄÖÜ][a-zäöüß-]+)\b/);
  return `Hallo ${name?.[1] || "[write your friend's first name]"},`;
}

function getTemplateText(level, style, prompt) {
  const greeting = style === "opinion" ? undefined : getLetterGreeting(style, prompt);
  return getGuidedWritingTemplate(level, style, greeting);
}

function WritingTemplateControl({ level, prompt, taskFormat, onInsert }) {
  const [selected, setSelected] = useState(() => taskFormat || suggestWritingStyle(prompt, level));
  return (
    <div data-a2-b1-template-insert-controls="true" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
      <select aria-label="Writing template" style={{ minHeight: 44, maxWidth: "100%" }} value={selected} onChange={(event) => setSelected(event.target.value)}>
        {templateFormats[level].map((format) => <option key={format} value={format}>{templateLabels[format]}</option>)}
      </select>
      <button type="button" style={{ ...styles.primaryButton, minHeight: 44 }} onClick={() => onInsert(getTemplateText(level, selected, prompt))}>
        Insert template
      </button>
    </div>
  );
}

const B1_DAY4_OPINION_STRUCTURE = [
  ["Einleitung", "Das Thema Wohnungssuche ist in vielen Städten besonders wichtig."],
  ["Eigene Meinung", "Meiner Meinung nach sollte man sowohl Online-Portale als auch persönliche Kontakte nutzen."],
  ["Vorteil + Einschränkung", "Online-Portale bieten zwar viele Anzeigen, aber die Konkurrenz ist häufig sehr groß."],
  ["Zweiter Vorteil", "Persönliche Empfehlungen sind nicht nur direkter, sondern oft auch vertrauenswürdiger."],
  ["Schluss", "Deshalb ist eine Kombination aus beiden Methoden am sinnvollsten."],
];

const B1_DAY4_CONNECTORS = [
  "sowohl … als auch",
  "nicht nur … sondern auch",
  "zwar … aber",
  "einerseits … andererseits",
  "entweder … oder",
  "weder … noch",
];

const B1_DAY5_EMAIL_STRUCTURE = [
  ["Betreff", "Anfrage wegen eines Besichtigungstermins"],
  ["Anrede", "Sehr geehrte Frau … / Sehr geehrter Herr …"],
  ["Grund", "Ich interessiere mich für Ihre Wohnung und würde sie gern besichtigen."],
  ["Termin", "Wäre Samstag um 14 Uhr möglich?"],
  ["Bestätigung", "Könnten Sie mir den Termin bitte per E-Mail bestätigen?"],
  ["Kontakt", "Sie erreichen mich unter …"],
  ["Schluss", "Mit freundlichen Grüßen"],
];

const B1_DAY5_PHRASE_GROUPS = [
  {
    title: "Interesse zeigen",
    items: [
      "Ich interessiere mich sehr für die Wohnung.",
      "Ihre Anzeige hat mein Interesse geweckt.",
      "Ich würde die Wohnung gern besichtigen.",
    ],
  },
  {
    title: "Termin vorschlagen",
    items: [
      "Wäre Samstag um 14 Uhr möglich?",
      "Alternativ könnte ich am Montagabend kommen.",
      "Welcher Termin würde Ihnen passen?",
    ],
  },
  {
    title: "Informationen erfragen",
    items: [
      "Sind Haustiere erlaubt?",
      "Wie hoch sind die Nebenkosten?",
      "Welche Unterlagen soll ich mitbringen?",
    ],
  },
  {
    title: "Bestätigung erbitten",
    items: [
      "Bitte bestätigen Sie mir den Termin per E-Mail.",
      "Sie erreichen mich unter …",
      "Vielen Dank im Voraus.",
    ],
  },
];

const B1_DAY5_CHECKLIST = [
  "Höfliche Anrede und passenden Schluss verwenden.",
  "Mindestens eine Konjunktiv-II-Form benutzen.",
  "In indirekten Fragen das Verb ans Ende setzen.",
  "Einen konkreten Termin oder eine Alternative nennen.",
  "Um Bestätigung bitten und Kontaktdaten angeben.",
];

const B1_CLEANED_TASK_POINTS = {
  6: [
    "Vergleichen Sie das Leben in der Stadt mit dem Leben auf dem Land und nennen Sie wichtige Vor- oder Nachteile.",
    "Sagen Sie, wo Sie lieber leben würden.",
    "Begründen Sie Ihre Meinung mit einem konkreten Beispiel.",
  ],
  7: [
    "Sagen Sie, ob Fertiggerichte für eine gesunde Ernährung geeignet sind.",
    "Nennen Sie einen Vorteil und einen Nachteil von Fertiggerichten.",
    "Erklären Sie, wie Sie sich im Alltag möglichst gesund ernähren.",
  ],
  8: [
    "Sagen Sie, wie wichtig regelmäßiger Sport für ein gesundes Leben ist.",
    "Nennen Sie Vorteile von Bewegung und erklären Sie die Rolle der Ernährung.",
    "Beschreiben Sie, was Sie persönlich für Ihre Gesundheit tun oder verbessern möchten.",
  ],
  9: [
    "Erklären Sie einen Vorteil und einen Nachteil moderner Arbeitsmodelle für die Work-Life-Balance.",
    "Beschreiben Sie, welche Rolle flexible Arbeitszeiten oder Homeoffice spielen.",
    "Geben Sie ein Beispiel und formulieren Sie Ihre eigene Meinung.",
  ],
  10: [
    "Nennen Sie zwei Vorteile einer digitalen Auszeit.",
    "Erklären Sie eine Schwierigkeit und nennen Sie konkrete Strategien für weniger Bildschirmzeit.",
    "Geben Sie ein persönliches Beispiel und formulieren Sie Ihre eigene Meinung.",
  ],
  11: [
    "Nennen Sie zwei Vorteile der Teamkooperation.",
    "Erklären Sie eine Herausforderung und eine mögliche Lösung.",
    "Geben Sie ein Beispiel und begründen Sie Ihre eigene Meinung.",
  ],
  12: [
    "Begrüßen Sie Felix und erzählen Sie, welches Abenteuer Sie erlebt haben und wo es war.",
    "Beschreiben Sie wichtige Erlebnisse sowie eine Schwierigkeit und wie Sie sie gelöst haben.",
    "Erklären Sie, warum das Erlebnis besonders war, und beenden Sie den Brief freundlich.",
  ],
  13: [
    "Sagen Sie, ob Sie spannende oder ruhige Filme lieber mögen.",
    "Vergleichen Sie beide Filmarten und nennen Sie jeweils einen Vorteil oder Nachteil.",
    "Begründen Sie Ihre Meinung mit einem konkreten Filmbeispiel.",
  ],
  14: [
    "Bedanken Sie sich für das Angebot und sagen Sie höflich, dass Sie nicht teilnehmen können.",
    "Erklären Sie den Grund für Ihre Absage.",
    "Bitten Sie um Verständnis und beenden Sie die E-Mail mit einem passenden formellen Gruß.",
  ],
  15: [
    "Erklären Sie, wie digitale Medien das Arbeiten im Homeoffice erleichtern können.",
    "Nennen Sie mindestens ein Problem oder Risiko digitaler Medien im Homeoffice.",
    "Schlagen Sie eine Lösung vor und formulieren Sie Ihre eigene Meinung.",
  ],
  16: [
    "Sagen Sie, ob man Prüfungsangst mit guter Stressbewältigung reduzieren kann.",
    "Nennen Sie mindestens zwei Strategien gegen Prüfungsangst.",
    "Erklären Sie, warum diese Strategien helfen, und geben Sie ein Beispiel.",
  ],
  17: [
    "Nennen Sie zwei Lernmethoden, die für Sie gut funktionieren.",
    "Erklären Sie, warum Ziele, Pausen oder Wiederholung beim Lernen wichtig sind.",
    "Sagen Sie, wie Sie persönlich am besten lernen, und begründen Sie Ihre Meinung.",
  ],
  18: [
    "Nennen Sie verschiedene Wege zum Wunschberuf, zum Beispiel Ausbildung, Studium, Praktikum oder Weiterbildung.",
    "Erklären Sie, warum unterschiedliche Menschen unterschiedliche Wege brauchen.",
    "Sagen Sie, welchen Weg Sie sinnvoll finden, und begründen Sie Ihre Meinung.",
  ],
  19: [
    "Sagen Sie, ob Vorstellungsgespräche schwierig oder stressig sind, und begründen Sie Ihre Meinung.",
    "Erklären Sie, wie man sich auf ein Vorstellungsgespräch vorbereiten kann.",
    "Nennen Sie, was für ein erfolgreiches Gespräch besonders wichtig ist.",
  ],
  20: [
    "Sagen Sie, ob Ausbildung und Qualifikationen für den Beruf wichtig sind.",
    "Vergleichen Sie Ausbildung und praktische Erfahrung und erklären Sie, was für Sie wichtiger ist.",
    "Geben Sie ein konkretes Beispiel und begründen Sie Ihre Meinung.",
  ],
  21: [
    "Vergleichen Sie Familie, Wohngemeinschaft und Singleleben und nennen Sie wichtige Vor- oder Nachteile.",
    "Sagen Sie, welche Lebensform für Sie am besten passt.",
    "Begründen Sie Ihre Meinung mit einem persönlichen Beispiel oder der Situation in Ihrem Heimatland.",
  ],
  22: [
    "Nennen Sie einen Vorteil und einen Nachteil der Partnersuche im Internet.",
    "Vergleichen Sie Online-Kontakt mit persönlichem Kennenlernen.",
    "Geben Sie ein Beispiel und begründen Sie Ihre eigene Meinung.",
  ],
  23: [
    "Sagen Sie, wie wichtig der erste Eindruck bei einem ersten Date sein kann.",
    "Erklären Sie, warum ein erstes Date auch täuschen kann.",
    "Geben Sie ein Beispiel und begründen Sie Ihre eigene Meinung.",
  ],
  24: [
    "Erklären Sie, warum nachhaltiger Konsum wichtig sein kann.",
    "Nennen Sie eine Schwierigkeit und konkrete Beispiele für nachhaltigen Konsum.",
    "Begründen Sie Ihre eigene Meinung und formulieren Sie einen klaren Schluss.",
  ],
  25: [
    "Erklären Sie, wann Sie das Handy gekauft haben und was bei der Lieferung kaputt war.",
    "Beschreiben Sie, wann und wie Sie das Handy zurückgeschickt haben.",
    "Sagen Sie, welche Lösung Sie erwarten, und bitten Sie höflich um eine schnelle Antwort.",
  ],
  26: [
    "Geben Sie Ihr Interesse an der 5-tägigen Städtereise nach Wien an.",
    "Fragen Sie nach den Reisedaten, der Hotelkategorie und den Ausflügen.",
    "Bitten Sie um ein verbindliches Angebot.",
  ],
  27: [
    "Äußern Sie Ihre Meinung zum umweltfreundlichen Leben im Alltag.",
    "Nennen Sie Gründe, warum Umweltschutz im Alltag wichtig ist.",
    "Nennen Sie weitere Möglichkeiten, wie man im Alltag die Umwelt schonen kann.",
    "Nennen Sie Vor- oder Nachteile von umweltfreundlichem Verhalten.",
  ],
  28: [
    "Meinung: Äußern Sie Ihre Meinung zum umweltfreundlichen Leben im Alltag.",
    "Gründe: Nennen Sie Gründe, warum Umweltschutz im Alltag wichtig ist.",
    "Möglichkeiten: Nennen Sie weitere Möglichkeiten, wie man im Alltag umweltbewusst handeln kann.",
    "Vor- und Nachteile: Nennen Sie Vor- oder Nachteile einer nachhaltigen Lebensweise.",
  ],
};

export const resolveWritingSupportItems = (writingContext = {}, level = "B1") => {
  const normalizedLevel = String(level || "B1").toUpperCase();
  const cleanedPoints = normalizedLevel === "B1"
    ? B1_CLEANED_TASK_POINTS[Number(writingContext.day)]
    : null;

  if (cleanedPoints?.length) return cleanedPoints;
  if (writingContext.supportStructure?.length) return writingContext.supportStructure;
  return writingContext.taskPoints || [];
};

export const normalizeWritingStarterText = (value = "") =>
  String(value || "")
    .replace(/\r\n?/g, "\n")
    .replace(/\\n/g, "\n")
    .trim();


const B1Day4WritingCheatSheet = () => (
  <div
    data-testid="b1-day4-writing-cheat-sheet"
    data-b1-day4-writing-cheat-sheet="true"
    style={{ border: "1px solid #93c5fd", borderRadius: 14, padding: 12, background: "#fff", display: "grid", gap: 12 }}
  >
    <div>
      <strong style={{ color: "#1e3a8a" }}>Day 4 · Wohnung suchen</strong>
      <p style={{ margin: "4px 0 0", color: "#475569", lineHeight: 1.6 }}>
        Use this structure in Teil 2 Schreiben. The Grammar tab should contain the connector rules only.
      </p>
    </div>

    <div style={{ border: "1px solid #dbeafe", borderRadius: 12, padding: 10, background: "#f8fafc" }}>
      <strong>Meinungsbeitrag-Struktur</strong>
      <ol style={{ margin: "7px 0 0", paddingLeft: 22, lineHeight: 1.7 }}>
        {B1_DAY4_OPINION_STRUCTURE.map(([label, example]) => (
          <li key={label}><strong>{label}:</strong> {example}</li>
        ))}
      </ol>
    </div>

    <div style={{ border: "1px solid #dbeafe", borderRadius: 12, padding: 10, background: "#f8fafc" }}>
      <strong>Useful paired connectors</strong>
      <p style={{ margin: "7px 0 0", lineHeight: 1.7 }}>{B1_DAY4_CONNECTORS.join(" · ")}</p>
    </div>

    <div style={{ border: "1px solid #bbf7d0", borderRadius: 12, padding: 10, background: "#f0fdf4" }}>
      <strong>Day 4 target</strong>
      <p style={{ margin: "7px 0 0", lineHeight: 1.65 }}>
        Use at least two different paired connectors and connect your ideas logically instead of only listing them.
      </p>
    </div>
  </div>
);

const B1Day5WritingCheatSheet = () => (
  <div
    data-testid="b1-day5-writing-cheat-sheet"
    data-b1-day5-writing-cheat-sheet="true"
    style={{ border: "1px solid #93c5fd", borderRadius: 14, padding: 12, background: "#fff", display: "grid", gap: 12 }}
  >
    <div>
      <strong style={{ color: "#1e3a8a" }}>Day 5 · Der Besichtigungstermin</strong>
      <p style={{ margin: "4px 0 0", color: "#475569", lineHeight: 1.6 }}>
        Use this exact support for Teil 2 Schreiben. Keep the Grammar tab for grammar rules and exercises only.
      </p>
    </div>

    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
      {B1_DAY5_PHRASE_GROUPS.map((group) => (
        <div key={group.title} style={{ border: "1px solid #dbeafe", borderRadius: 12, padding: 10, background: "#f8fafc" }}>
          <strong>{group.title}</strong>
          <ul style={{ margin: "7px 0 0", paddingLeft: 20, lineHeight: 1.65 }}>
            {group.items.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </div>
      ))}
    </div>

    <div style={{ border: "1px solid #dbeafe", borderRadius: 12, padding: 10, background: "#f8fafc" }}>
      <strong>E-Mail-Struktur</strong>
      <ol style={{ margin: "7px 0 0", paddingLeft: 22, lineHeight: 1.7 }}>
        {B1_DAY5_EMAIL_STRUCTURE.map(([label, example]) => (
          <li key={label}><strong>{label}:</strong> {example}</li>
        ))}
      </ol>
    </div>

    <div style={{ border: "1px solid #bbf7d0", borderRadius: 12, padding: 10, background: "#f0fdf4" }}>
      <strong>Final check</strong>
      <ul style={{ margin: "7px 0 0", paddingLeft: 20, lineHeight: 1.65 }}>
        {B1_DAY5_CHECKLIST.map((item) => <li key={item}>{item}</li>)}
      </ul>
    </div>
  </div>
);

const B1WritingSupport = ({ day }) => {
  const normalizedDay = Number(day) || 1;
  const sections = getWritingCheatSheet("B1", normalizedDay);
  const quickSections = sections.filter((section) =>
    ["b1-connectors", "b1-message-phrases"].includes(section.id),
  );
  return (
    <section data-b1-writing-cheat-sheet="always-visible" aria-label="B1 Writing Cheat Sheet" style={{ border: "1px solid #dbeafe", borderRadius: 12, background: "#f8fafc", padding: 10, display: "grid", gap: 12 }}>
      <div style={{ border: "1px solid #bfdbfe", borderRadius: 14, padding: 12, background: "#eff6ff", display: "grid", gap: 10 }}>
        <div>
          <strong style={{ color: "#1e3a8a" }}>Connectors and phrases</strong>
        </div>

        {normalizedDay === 4 ? <B1Day4WritingCheatSheet /> : null}
        {normalizedDay === 5 ? <B1Day5WritingCheatSheet /> : null}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 10 }}>
          {quickSections.map((section) => (
            <div key={section.id} style={{ border: "1px solid #dbeafe", borderRadius: 12, padding: 10, background: "#fff", display: "grid", gap: 6 }}>
              <strong>{section.title.replace(/^B1 vocabulary group · /, "")}</strong>
              {section.items.map((item) => (
                <div key={`${section.id}-${item.phrase}`} style={{ lineHeight: 1.55 }}>
                  <strong>{item.phrase}</strong>
                  <span style={{ color: "#64748b" }}> — {item.meaning}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

const A2WritingSupport = ({ format }) => {
  const examples = format === "sms" ? [
    ["Nachricht beginnen", "Hallo …,"],
    ["Direkt fragen oder Bescheid sagen", "Kannst du …? / Ich komme später, weil …"],
    ["Kurz abschließen", "Bis später!"],
  ] : format === "formal" ? [
    ["Höfliche Anrede", "Sehr geehrte Damen und Herren,"],
    ["Das Anliegen nennen", "Ich schreibe Ihnen, weil …"],
    ["Höflich um etwas bitten", "Könnten Sie bitte …?"],
    ["Gruß", "Mit freundlichen Grüßen"],
  ] : [
    ["Freundliche Anrede", "Hallo …, / Liebe …, / Lieber …,"],
    ["Grund nennen", "Ich schreibe dir, weil …"],
    ["Nachfragen", "Wie geht es dir? / Kannst du mir …?"],
    ["Gruß", "Liebe Grüße"],
  ];

  return <section aria-label="A2 Writing Cheat Sheet" lang="de" style={{ ...cardStyle, gap: 8 }}>
    {examples.map(([label, example]) => (
      <div key={label}><strong>{label}</strong><p style={{ margin: "2px 0 0" }}>{example}</p></div>
    ))}
  </section>;
};

export const getLowerWritingIdeas = (level, day, task, visiblePoints, presentedPrompt) => {
  if (level === "B1" && presentedPrompt?.points?.length) {
    const groups = b1CleanupWritingIdeas[Number(day)];
    return groups?.length === presentedPrompt.points.length ? { headings: presentedPrompt.points, groups } : null;
  }
  const groups = (level === "A2" ? a2WritingIdeas : b1WritingIdeas)[Number(day)];
  const canonical = level === "A2" ? task?.points : task?.taskPoints;
  const preferred = level === "B1" ? b1NativeWritingIdeaPoints[Number(day)] : undefined;
  const points = (visiblePoints?.length ? visiblePoints : (preferred || canonical))?.filter(Boolean) || [];
  const headings = points.length === groups?.length ? points : (preferred || points);
  return groups?.length && headings.length === groups.length ? { headings, groups } : null;
};

export default function B1WritingWorkspace({ writingContext = {}, presentedPrompt, taskContent, supportEnabled = true }) {
  const starterTaskRef = useRef("");
  const starterText = useMemo(
    () => normalizeWritingStarterText(writingContext.draftPlaceholder || ""),
    [writingContext.draftPlaceholder],
  );
  const taskIdentity = String(
    writingContext.writingTaskId ||
      writingContext.workbookId ||
      [writingContext.level || writingContext.courseLevel, writingContext.day].filter(Boolean).join("-") ||
      "course-writing",
  );
  const [germanDraft, setGermanDraft] = useState(() => starterText);
  const level = String(writingContext.level || writingContext.courseLevel || "B1").toUpperCase() === "A2" ? "A2" : "B1";
  const task = level === "A2" ? getA2GoetheWritingTask(writingContext.day) : getB1WritingTask(writingContext.day);
  const format = level === "A2" ? getA2WritingFormat(writingContext.day) : null;
  const isSms = format === "sms";
  const min = isSms ? 20 : 30;
  const count = germanDraft.replace(/\[[^\]]*\]/g, " ").split(/\s+/).filter(word => /[\p{L}\p{N}]/u.test(word)).length;
  const prompt = [
    presentedPrompt?.title,
    writingContext.taskTitle,
    writingContext.question,
    writingContext.instructions,
    task?.title,
    task?.situation || task?.instructions,
  ].filter(Boolean).join("\n");

  function insertTemplate(template) {
    setGermanDraft((current) => {
      const isUntouchedTemplate = templateFormats[level].some((format) => current === getTemplateText(level, format, prompt));
      if (!current.trim() || current === starterText || isUntouchedTemplate) return template;
      if (current.includes(template)) return current;
      return `${current}\n\n${template}`;
    });
  }


  useEffect(() => {
    if (starterTaskRef.current === taskIdentity) return;
    starterTaskRef.current = taskIdentity;
    setGermanDraft(starterText);
  }, [starterText, taskIdentity]);

  const ideas = getLowerWritingIdeas(level, writingContext.day, task, writingContext.taskPoints, presentedPrompt);
  const guidance = level === "B1" ? <B1WritingSupport day={writingContext.day} /> : <A2WritingSupport format={format} />;

  return (
    <div data-a2-b1-writing-workspace="standard" style={{ display: "grid", gap: 12 }}>
      <LowerWritingSupportTabs
        key={taskIdentity}
        enabled={supportEnabled}
        cheatSheet={guidance}
        ideas={ideas ? <LowerWritingIdeas {...ideas} /> : null}
      >
      {taskContent}
      <section style={cardStyle} aria-label={`${level} German writing`}>
        <h3 style={{ margin: 0 }}>Write your German text</h3>

        {format ? (
          <div style={{ display: "grid", gap: 8 }}>
            <strong>{isSms ? "SMS · du" : format === "formal" ? "Formelle E-Mail · Sie" : "Informelle E-Mail · du"}</strong>
            <span>{isSms ? "Write one short message. A full email greeting and sign-off are optional." : format === "formal" ? "Start politely and close with Mit freundlichen Grüßen." : "Address your friend by name and finish with a friendly greeting."}</span>
            <output aria-live="polite">{count} / {min}–{min + 10} Wörter · {count < min ? "Noch " + (min - count) + " Wörter" : count > min + 10 ? "Bitte kürzen" : "Länge passt"}</output>
          </div>
        ) : null}
        {!isSms && (supportEnabled || !format) ? (
          <WritingTemplateControl key={`${level}:${taskIdentity}:${prompt}`} level={level}
            taskFormat={format} prompt={prompt} onInsert={insertTemplate} />
        ) : null}
        <textarea
          aria-label={`${level} German writing draft`}
          value={germanDraft}
          onChange={(event) => setGermanDraft(event.target.value)}
          placeholder={isSms ? "Hallo …" : format === "formal" ? "Sehr geehrte Damen und Herren, …" : format === "informal" ? "Hallo …, …" : "Write your complete German text here..."}
          style={{ ...textareaStyle, minHeight: isSms ? 135 : 260, whiteSpace: "pre-wrap" }}
        />

        <B1InlineWritingAnalyser
          text={germanDraft}
          level={level}
          taskTitle={format && task ? [task.title, task.situation, ...task.points].join(" ") : writingContext.taskTitle || `${level} writing task`}
        />
      </section>
      </LowerWritingSupportTabs>
    </div>
  );
}
