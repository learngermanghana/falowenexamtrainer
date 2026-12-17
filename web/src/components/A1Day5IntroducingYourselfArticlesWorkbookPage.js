import React, { useMemo, useState } from "react";
import AppBackButton from "./navigation/AppBackButton";
import PersonalInformationContributionBox from "./PersonalInformationContributionBox";
import { getDiscussionLesson } from "../utils/discussionLessons";
import { styles } from "../styles";

const pageWrap = {
  ...styles.container,
  display: "grid",
  gap: 12,
  paddingBottom: 32,
};

const cardStyle = {
  ...styles.card,
  display: "grid",
  gap: 12,
  padding: 16,
  marginBottom: 0,
};

const boxBase = {
  border: "1px solid #e5e7eb",
  borderRadius: 14,
  padding: 14,
  display: "grid",
  gap: 10,
  background: "#fff",
};

const infoBoxStyle = {
  ...boxBase,
  border: "1px solid #bfdbfe",
  background: "#eff6ff",
};

const successBoxStyle = {
  ...boxBase,
  border: "1px solid #bbf7d0",
  background: "#f0fdf4",
};

const genderOptions = ["masculine", "feminine", "neuter"];

const articleWords = [
  { noun: "Tisch", article: "der", english: "table", gender: "masculine" },
  { noun: "Auto", article: "das", english: "car", gender: "neuter" },
  { noun: "Lampe", article: "die", english: "lamp", gender: "feminine" },
  { noun: "Apfel", article: "der", english: "apple", gender: "masculine" },
  { noun: "Buch", article: "das", english: "book", gender: "neuter" },
];

const adjectivePairs = [
  ["groß", "klein", "big / tall", "small / short"],
  ["alt", "neu", "old", "new"],
  ["lang", "kurz", "long", "short"],
  ["schön", "hässlich", "beautiful", "ugly"],
  ["heiß", "kalt", "hot", "cold"],
  ["schnell", "langsam", "fast", "slow"],
  ["laut", "leise", "loud", "quiet"],
  ["teuer", "billig", "expensive", "cheap"],
  ["glücklich", "traurig", "happy", "sad"],
  ["sauber", "schmutzig", "clean", "dirty"],
];

const wWordQuestions = [
  { stem: "1. ___ heißt du?", options: ["Wer", "Wie", "Was", "Wo", "Woher"], answer: "Wie", explanation: "Use Wie to ask about a name.", englishHint: "What is your name?" },
  { stem: "2. ___ ist das Buch?", options: ["Wer", "Wie", "Was", "Wo", "Woher"], answer: "Wo", explanation: "Use Wo to ask about a place.", englishHint: "Where is the book?" },
  { stem: "3. ___ kommst du?", options: ["Wer", "Wie", "Was", "Wo", "Woher"], answer: "Woher", explanation: "Use Woher for origin.", englishHint: "Where do you come from?" },
  { stem: "4. ___ ist dein Lehrer?", options: ["Wer", "Wie", "Was", "Wo", "Woher"], answer: "Wer", explanation: "Use Wer for a person.", englishHint: "Who is your teacher?" },
  { stem: "5. ___ machst du am Wochenende?", options: ["Wer", "Wie", "Was", "Wo", "Woher"], answer: "Was", explanation: "Use Was for an action or thing.", englishHint: "What do you do at the weekend?" },
];

const SectionCard = ({ title, subtitle, children }) => (
  <section style={cardStyle}>
    <div style={{ display: "grid", gap: 6 }}>
      <h2 style={{ margin: 0, fontSize: 22 }}>{title}</h2>
      {subtitle ? <p style={{ margin: 0, lineHeight: 1.7, color: "#4b5563" }}>{subtitle}</p> : null}
    </div>
    {children}
  </section>
);

const RevealAnswer = ({ children, buttonLabel = "Show answer" }) => {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ display: "grid", gap: 10 }}>
      <button
        type="button"
        style={{ ...styles.secondaryButton, width: "100%", minHeight: 48, borderRadius: 12 }}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? "Hide answer" : buttonLabel}
      </button>
      {open ? <div style={successBoxStyle}>{children}</div> : null}
    </div>
  );
};

export default function A1Day5IntroducingYourselfArticlesWorkbookPage() {
  const [articleGenderSelections, setArticleGenderSelections] = useState({});
  const [wWordSelections, setWWordSelections] = useState(() =>
    wWordQuestions.reduce((answers, _, index) => ({ ...answers, [index]: "" }), {})
  );

  const discussionLesson = useMemo(
    () => getDiscussionLesson({ level: "A1", day: 5, chapter: "1.3" }),
    []
  );

  const articleScore = useMemo(
    () => articleWords.filter((item) => articleGenderSelections[item.noun] === item.gender).length,
    [articleGenderSelections]
  );

  const wWordScore = useMemo(
    () => wWordQuestions.filter((question, index) => wWordSelections[index] === question.answer).length,
    [wWordSelections]
  );

  return (
    <div style={pageWrap}>
      <header style={{ ...cardStyle }}>
        <div style={{ display: "grid", gap: 8 }}>
          <AppBackButton label="Back to Course Book" fallbackPath="/campus/course" />
          <div style={{ fontSize: 13, fontWeight: 700, color: "#1d4ed8", textTransform: "uppercase" }}>A1 · Day 5</div>
          <h1 style={{ ...styles.title, margin: 0, lineHeight: 1.25 }}>Self-Introduction Practice with Articles</h1>
          <p style={{ ...styles.subtitle, margin: 0 }}>Chapter 1.3 · Interactive workbook</p>
          <p style={{ margin: 0, color: "#4b5563" }}>Core focus: self-introduction and articles · Review: adjectives, W-questions and dialogues</p>
          <div data-a1-pdf-hide-ui="day5-live-progress" style={{ ...infoBoxStyle, padding: 10, gap: 6 }}>
            <strong>Progress</strong>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 16px", color: "#334155" }}>
              <span>Articles: {articleScore}/{articleWords.length}</span>
              <span>W-words: {wWordScore}/{wWordQuestions.length}</span>
            </div>
          </div>
        </div>
      </header>

      <SectionCard title="Teil 1 · Articles" subtitle="Choose whether each noun is masculine, feminine, or neuter.">
        <div style={infoBoxStyle}>
          <strong>Quick guide</strong>
          <div style={{ lineHeight: 1.8 }}>
            <div><strong>der</strong> = masculine</div>
            <div><strong>die</strong> = feminine</div>
            <div><strong>das</strong> = neuter</div>
          </div>
        </div>

        <div style={{ display: "grid", gap: 12 }}>
          {articleWords.map((item, index) => {
            const selectedGender = articleGenderSelections[item.noun];
            const isCorrect = selectedGender === item.gender;

            return (
              <div key={item.noun} style={boxBase}>
                <strong style={{ fontSize: 17 }}>
                  {index + 1}. {item.article} {item.noun} <span style={{ color: "#64748b", fontWeight: 500 }}>({item.english})</span>
                </strong>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {genderOptions.map((gender) => {
                    const isSelected = selectedGender === gender;
                    const selectedCorrectly = isSelected && gender === item.gender;
                    const selectedIncorrectly = isSelected && gender !== item.gender;

                    return (
                      <button
                        key={gender}
                        type="button"
                        onClick={() => setArticleGenderSelections((current) => ({ ...current, [item.noun]: gender }))}
                        style={{
                          ...styles.secondaryButton,
                          padding: "9px 12px",
                          borderRadius: 999,
                          background: selectedCorrectly ? "#dcfce7" : selectedIncorrectly ? "#fee2e2" : isSelected ? "#eff6ff" : "#fff",
                          borderColor: selectedCorrectly ? "#22c55e" : selectedIncorrectly ? "#ef4444" : "#cbd5e1",
                          color: selectedCorrectly ? "#166534" : selectedIncorrectly ? "#991b1b" : "#0f172a",
                          fontWeight: 700,
                        }}
                      >
                        {gender}
                      </button>
                    );
                  })}
                </div>
                {selectedGender ? (
                  <div
                    role="status"
                    style={{
                      padding: "9px 11px",
                      borderRadius: 10,
                      background: isCorrect ? "#f0fdf4" : "#fff7ed",
                      color: isCorrect ? "#166534" : "#9a3412",
                      fontWeight: 700,
                    }}
                  >
                    {isCorrect
                      ? `✓ Correct — ${item.article} means ${item.gender}.`
                      : `Try again. Look at the article “${item.article}”.`}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard title="Teil 2 · Adjectives" subtitle="Use simple adjectives to describe people and things.">
        <div style={boxBase}>
          <strong>Adjective pairs</strong>
          <div style={{ display: "grid", gap: 8 }}>
            {adjectivePairs.map(([left, right, leftEnglish, rightEnglish]) => (
              <div key={`${left}-${right}`}><strong>{left}</strong> ({leftEnglish}) – <strong>{right}</strong> ({rightEnglish})</div>
            ))}
          </div>
        </div>
        <div style={boxBase}>
          <strong>Examples</strong>
          <div style={{ lineHeight: 1.8 }}>
            <div>Der Baum ist groß.</div>
            <div>Das Haus ist klein.</div>
            <div>Die Blume ist schön.</div>
          </div>
        </div>
        <p style={{ margin: 0, color: "#4b5563" }}>Say 3–5 short adjective sentences aloud.</p>
      </SectionCard>

      <SectionCard title="Teil 3 · Personal Information" subtitle="Schreibe eine kurze Vorstellung mit 6–8 Sätzen.">
        <PersonalInformationContributionBox
          lessonId={discussionLesson.id}
          lessonLabel={discussionLesson.label}
        />
      </SectionCard>

      <SectionCard title="Teil 4 · W-Fragen" subtitle="Practise W-question word order, the model dialogue, and the correct question words.">
        <div style={infoBoxStyle}>
          <strong>W-question rule</strong>
          <div>W-word + verb + subject</div>
        </div>
        <RevealAnswer buttonLabel="Show model dialogue">
          <div style={{ lineHeight: 1.9 }}>
            <div><strong>A:</strong> Wie heißt du?</div>
            <div><strong>B:</strong> Ich heiße Ama.</div>
            <div><strong>A:</strong> Woher kommst du?</div>
            <div><strong>B:</strong> Ich komme aus Ghana.</div>
            <div><strong>A:</strong> Wo wohnst du?</div>
            <div><strong>B:</strong> Ich wohne in Accra.</div>
            <div><strong>A:</strong> Wie alt bist du?</div>
            <div><strong>B:</strong> Ich bin 24 Jahre alt.</div>
          </div>
        </RevealAnswer>

        <div style={{ ...boxBase, padding: 12 }}>
          <div style={{ display: "grid", gap: 4 }}>
            <h3 style={{ margin: 0, fontSize: 18 }}>W-Words practice</h3>
            <p style={{ margin: 0, color: "#4b5563" }}>Choose the correct question word.</p>
          </div>
        </div>
        <div style={infoBoxStyle}>
          <strong>Wer · Wie · Was · Wo · Woher</strong>
          <div>Who · How · What · Where · Where from</div>
        </div>
        <div style={{ display: "grid", gap: 14 }}>
          {wWordQuestions.map((question, index) => (
            <div key={question.stem} style={boxBase}>
              <strong>{question.stem}</strong>
              <div style={{ color: "#4b5563" }}><strong>English hint:</strong> {question.englishHint}</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                {question.options.map((option) => (
                  <label key={option} style={{ display: "inline-flex", alignItems: "center", gap: 8, border: "1px solid #e5e7eb", borderRadius: 999, padding: "10px 14px" }}>
                    <input
                      type="radio"
                      name={`wq-${index}`}
                      checked={wWordSelections[index] === option}
                      onChange={() => setWWordSelections((current) => ({ ...current, [index]: option }))}
                    />
                    {option}
                  </label>
                ))}
              </div>
              <RevealAnswer>
                <div><strong>Correct answer:</strong> {question.answer}</div>
                <div>{question.explanation}</div>
              </RevealAnswer>
            </div>
          ))}
        </div>

        <div style={successBoxStyle}>
          <h3 style={{ margin: 0, fontSize: 18 }}>Self-check</h3>
          <div style={{ lineHeight: 1.9 }}>
            <div>□ I can identify masculine, feminine and neuter nouns.</div>
            <div>□ I can describe things with simple adjectives.</div>
            <div>□ I can answer basic personal questions in German.</div>
            <div>□ I can use Wer, Wie, Was, Wo and Woher.</div>
            <div>□ I can write a short self-introduction.</div>
            <div>□ I can build statements and W-questions in the correct order.</div>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
