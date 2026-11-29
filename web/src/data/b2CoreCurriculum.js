// Canonical B2 core completion map. Source days are immutable lesson/assessment/media identities.
// Core chapter numbers are NEW presentation labels; never use them as route day or assignment IDs.
// Only core source days count toward Course Book completion; supporting days remain accessible.
const rows = [
  [
    "Müllvermeidung und Recycling",
    1,
    2
  ],
  [
    "Nachhaltiger Konsum und Lebensmittelverschwendung",
    3,
    4
  ],
  [
    "Nachhaltige Mobilität und öffentlicher Verkehr",
    5
  ],
  [
    "Klimaschutz und erneuerbare Energien",
    6,
    7
  ],
  [
    "Bildungsgerechtigkeit und Schulsystem",
    8,
    9
  ],
  [
    "Digitale Bildung und künstliche Intelligenz",
    11,
    21
  ],
  [
    "Studium und lebenslanges Lernen",
    12
  ],
  [
    "Wissenschaft und Informationskompetenz",
    13,
    14
  ],
  [
    "Wohnraummangel und bezahlbares Wohnen",
    15
  ],
  [
    "Stadt oder Land – Lebensqualität",
    16
  ],
  [
    "Familie, Kinderbetreuung und Beruf",
    17,
    10
  ],
  [
    "Arbeitswelt und Fachkräftemangel",
    18
  ],
  [
    "Homeoffice und Work-Life-Balance",
    19
  ],
  [
    "Soziale Medien und Privatsphäre",
    20
  ],
  [
    "Künstliche Intelligenz und Automatisierung",
    22
  ],
  [
    "Datenschutz und personalisierte Werbung",
    23
  ],
  [
    "Gesundheit und moderne Medizin",
    24
  ],
  [
    "Reisen und nachhaltiger Tourismus",
    25
  ],
  [
    "Migration, Integration und Sprache",
    26
  ],
  [
    "Gleichstellung und gesellschaftlicher Zusammenhalt",
    27
  ]
];
export const B2_CORE_CHAPTERS = Object.freeze(rows.map(([topic, coreDay, ...supportingDays], index) => Object.freeze({
  key: "b2-core-" + (index + 1),
  number: index + 1,
  topic,
  title: "Kapitel " + (index + 1) + " – " + topic,
  coreDay,
  supportingDays: Object.freeze(supportingDays),
  sourceDays: Object.freeze([coreDay, ...supportingDays]),
  days: supportingDays.length ? "Core + Vertiefung" : "Core",
})));
export const B2_EXAM_PREPARATION = Object.freeze({
  key: "b2-exam-preparation", title: "Prüfungsvorbereitung", days: "Existing exam practice",
  sourceDays: Object.freeze([28]),
});
export const B2_COURSE_BOOK_SECTIONS = Object.freeze([...B2_CORE_CHAPTERS, B2_EXAM_PREPARATION]);
export const getB2CourseBookSection = (entry) => {
  const day = Number(entry?.day);
  return B2_COURSE_BOOK_SECTIONS.find(section => section.sourceDays.includes(day));
};
export const B2_EXAM_TRAINING_PLAN = Object.freeze([
  "Intensives Lesetraining", "Intensives Hörtraining", "Intensives Schreibtraining",
  "Intensives Sprechtraining", "Prüfungssimulation", "Fehleranalyse und Wiederholung",
  "Gezieltes Prüfungstraining", "Abschlussprüfung",
].map((title, index) => Object.freeze({ session: 21 + index, title })));

export const B2_REQUIRED_SOURCE_DAYS = Object.freeze(B2_CORE_CHAPTERS.map(chapter => chapter.coreDay));
export const isB2RequiredSourceDay = day => B2_REQUIRED_SOURCE_DAYS.includes(Number(day));
export const getB2CoreNavigation = day => {
  const section = getB2CourseBookSection({ day });
  const index = B2_CORE_CHAPTERS.indexOf(section);
  if (section === B2_EXAM_PREPARATION) return { previousDay: B2_REQUIRED_SOURCE_DAYS.at(-1), nextDay: null };
  if (index < 0) return { previousDay: null, nextDay: null };
  return {
    previousDay: Number(day) === section.coreDay ? B2_CORE_CHAPTERS[index - 1]?.coreDay ?? null : section.coreDay,
    nextDay: B2_CORE_CHAPTERS[index + 1]?.coreDay ?? null,
  };
};
