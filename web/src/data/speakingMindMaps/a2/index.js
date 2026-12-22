import { validateSpeakingMindMapConfig as validateMultiLevelSpeakingMindMapConfig } from "../index";
import { A2_PRESENTATION_CARDS } from "../../a2PresentationCards";

// Topic-specific speaking cues in the same order as the canonical four presentation points.
const practicePhrasesByDay = {
  "1": [
    [
      "Name nennen",
      "aus Ghana kommen",
      "in Accra geboren sein"
    ],
    [
      "mit der Familie wohnen",
      "in einer Wohnung leben",
      "in Accra wohnen"
    ],
    [
      "Englisch sprechen",
      "Deutsch lernen",
      "als Verkäuferin arbeiten"
    ],
    [
      "Fußball spielen",
      "Musik hören",
      "Freunde treffen"
    ]
  ],
  "2": [
    [
      "meine Schwester",
      "ein guter Freund",
      "mir wichtig sein"
    ],
    [
      "groß oder klein sein",
      "kurze Haare haben",
      "eine Brille tragen"
    ],
    [
      "freundlich sein",
      "hilfsbereit sein",
      "geduldig sein"
    ],
    [
      "zusammen kochen",
      "spazieren gehen",
      "sich unterhalten"
    ]
  ],
  "3": [
    [
      "beide haben eine Kamera",
      "ähnlich aussehen",
      "einfach zu benutzen sein"
    ],
    [
      "schneller als",
      "größer als",
      "leichter als"
    ],
    [
      "mehr kosten",
      "günstiger sein",
      "lange halten"
    ],
    [
      "lieber benutzen",
      "gute Fotos machen",
      "praktisch sein"
    ]
  ],
  "4": [
    [
      "im Café",
      "im Park",
      "vor dem Kino"
    ],
    [
      "am Samstag",
      "um drei Uhr",
      "nach der Arbeit"
    ],
    [
      "Kaffee trinken",
      "etwas essen",
      "sich unterhalten"
    ],
    [
      "mit dem Bus",
      "zu Fuß",
      "mit dem Fahrrad"
    ]
  ],
  "5": [
    [
      "Fußball spielen",
      "Musik hören",
      "Bücher lesen"
    ],
    [
      "zweimal pro Woche",
      "am Wochenende",
      "nach der Arbeit"
    ],
    [
      "mit Freunden",
      "im Park",
      "auf dem Sportplatz"
    ],
    [
      "Spaß machen",
      "fit bleiben",
      "Stress abbauen"
    ]
  ],
  "6": [
    [
      "klein und hell",
      "groß und gemütlich",
      "viel Platz haben"
    ],
    [
      "ein Bett",
      "einen Schrank",
      "einen Tisch"
    ],
    [
      "neben dem Fenster",
      "an der Wand",
      "vor dem Bett"
    ],
    [
      "am Fenster lesen",
      "auf dem Sofa sitzen",
      "sich ausruhen"
    ]
  ],
  "7": [
    [
      "zwei Zimmer",
      "eine große Küche",
      "eine kleine Wohnung"
    ],
    [
      "in der Nähe der Arbeit",
      "im Stadtzentrum",
      "ruhig wohnen"
    ],
    [
      "pro Monat",
      "höchstens 500 Euro",
      "die Nebenkosten"
    ],
    [
      "einen Balkon haben",
      "einen Aufzug haben",
      "eine moderne Küche"
    ]
  ],
  "8": [
    [
      "einmal im Monat",
      "mit meiner Familie",
      "mit Freunden"
    ],
    [
      "Reis mit Gemüse",
      "eine Suppe",
      "Wasser bestellen"
    ],
    [
      "frisches Essen",
      "günstige Preise",
      "guter Service"
    ],
    [
      "mit Karte bezahlen",
      "bar bezahlen",
      "die Rechnung teilen"
    ]
  ],
  "9": [
    [
      "letzten Sommer",
      "im August",
      "nach Cape Coast reisen"
    ],
    [
      "mit dem Bus",
      "mit meiner Schwester",
      "mit dem Zug"
    ],
    [
      "am Strand spazieren gehen",
      "die Stadt besichtigen",
      "sonniges Wetter"
    ],
    [
      "sich gut erholen",
      "viel Spaß haben",
      "wieder hinfahren"
    ]
  ],
  "10": [
    [
      "Köln besuchen",
      "eine neue Stadt kennenlernen",
      "den Dom sehen"
    ],
    [
      "den Dom besichtigen",
      "am Rhein spazieren gehen",
      "ein Museum besuchen"
    ],
    [
      "im Café essen",
      "regionale Gerichte probieren",
      "Kaffee trinken"
    ],
    [
      "mit einer Freundin",
      "mit dem Zug",
      "gemeinsam reisen"
    ]
  ],
  "11": [
    [
      "mit dem Bus fahren",
      "zur Arbeit fahren",
      "zu Fuß gehen"
    ],
    [
      "wenig kosten",
      "günstiger als ein Taxi",
      "Geld sparen"
    ],
    [
      "dreißig Minuten brauchen",
      "unterwegs lesen",
      "bequem sein"
    ],
    [
      "besser als das Auto",
      "keinen Parkplatz suchen",
      "umweltfreundlich sein"
    ]
  ],
  "12": [
    [
      "Koch werden",
      "als Pflegekraft arbeiten",
      "Informatiker werden"
    ],
    [
      "im Restaurant arbeiten",
      "Gerichte zubereiten",
      "Kunden beraten"
    ],
    [
      "gut kochen",
      "im Team arbeiten",
      "zuverlässig sein"
    ],
    [
      "Deutsch lernen",
      "eine Ausbildung machen",
      "Erfahrung sammeln"
    ]
  ],
  "13": [
    [
      "eine Ausbildung machen",
      "im Verkauf lernen",
      "einen Kurs besuchen"
    ],
    [
      "in einem Geschäft arbeiten",
      "Kunden beraten",
      "Erfahrung sammeln"
    ],
    [
      "gut kommunizieren",
      "im Team arbeiten",
      "pünktlich sein"
    ],
    [
      "im Kundenservice arbeiten",
      "anderen helfen",
      "eine neue Stelle finden"
    ]
  ],
  "14": [
    [
      "einen Deutschkurs besuchen",
      "Deutsch lernen",
      "sich auf die Prüfung vorbereiten"
    ],
    [
      "sich für einen Kurs anmelden",
      "das Formular ausfüllen",
      "die Kursgebühr bezahlen"
    ],
    [
      "den Kurs wechseln",
      "vormittags arbeiten",
      "keine Zeit mehr haben"
    ],
    [
      "in den Abendkurs wechseln",
      "nach freien Plätzen fragen",
      "eine Bestätigung bekommen"
    ]
  ],
  "15": [
    [
      "Fußball spielen",
      "schwimmen",
      "joggen"
    ],
    [
      "seit zwei Jahren",
      "zweimal pro Woche",
      "regelmäßig trainieren"
    ],
    [
      "auf dem Sportplatz",
      "mit Freunden",
      "im Fitnessstudio"
    ],
    [
      "sich fit fühlen",
      "Spaß haben",
      "gesund bleiben"
    ]
  ],
  "16": [
    [
      "viel Arbeit haben",
      "wenig Zeit haben",
      "müde sein"
    ],
    [
      "Musik hören",
      "sich ausruhen",
      "ein Buch lesen"
    ],
    [
      "genug schlafen",
      "spazieren gehen",
      "Sport treiben"
    ],
    [
      "sich besser fühlen",
      "weniger Stress haben",
      "mehr Energie haben"
    ]
  ],
  "17": [
    [
      "Halsschmerzen haben",
      "Husten haben",
      "sich müde fühlen"
    ],
    [
      "in die Apotheke gehen",
      "Beschwerden beschreiben",
      "um Rat bitten"
    ],
    [
      "wie oft einnehmen",
      "vor dem Essen",
      "nach Nebenwirkungen fragen"
    ],
    [
      "sich ausruhen",
      "viel schlafen",
      "Tee trinken"
    ]
  ],
  "18": [
    [
      "Gehalt bekommen",
      "Miete bezahlen",
      "ein Konto benutzen"
    ],
    [
      "Geld abheben",
      "am Automaten",
      "bar bezahlen"
    ],
    [
      "Rechnungen bezahlen",
      "den Kontostand prüfen",
      "Geld überweisen"
    ],
    [
      "die Bank anrufen",
      "die Karte funktioniert nicht",
      "um Hilfe bitten"
    ]
  ],
  "19": [
    [
      "auf dem Markt",
      "im Supermarkt",
      "im Geschäft"
    ],
    [
      "Obst und Gemüse",
      "Reis",
      "Kleidung"
    ],
    [
      "Preise vergleichen",
      "gute Qualität",
      "günstig einkaufen"
    ],
    [
      "online bestellen",
      "im Geschäft einkaufen",
      "Produkte sehen"
    ]
  ],
  "20": [
    [
      "einen Wasserkocher kaufen",
      "im Geschäft kaufen",
      "online bestellen"
    ],
    [
      "kaputt sein",
      "nicht funktionieren",
      "ein Problem haben"
    ],
    [
      "den Kassenbon mitbringen",
      "das Problem erklären",
      "etwas reklamieren"
    ],
    [
      "ein neues Gerät bekommen",
      "Geld zurückbekommen",
      "umtauschen"
    ]
  ],
  "21": [
    [
      "einen Termin vereinbaren",
      "beim Zahnarzt anrufen",
      "einen Termin haben"
    ],
    [
      "sich entschuldigen",
      "den Termin absagen",
      "länger arbeiten"
    ],
    [
      "einen Termin verschieben",
      "einen anderen Tag vorschlagen",
      "nachmittags Zeit haben"
    ],
    [
      "Datum und Uhrzeit wiederholen",
      "den Termin bestätigen",
      "eine E-Mail schicken"
    ]
  ],
  "22": [
    [
      "lesen",
      "Fußball spielen",
      "Musik hören"
    ],
    [
      "am Wochenende trainieren",
      "auf dem Sportplatz",
      "joggen"
    ],
    [
      "mit Freunden",
      "mit der Familie",
      "mit dem Deutschkurs"
    ],
    [
      "nach der Arbeit",
      "abends",
      "am Vormittag"
    ]
  ],
  "23": [
    [
      "mit dem Bus fahren",
      "mit dem Fahrrad fahren",
      "zu Fuß gehen"
    ],
    [
      "um sieben Uhr losfahren",
      "dreißig Minuten brauchen",
      "früh aufstehen"
    ],
    [
      "zwei Euro kosten",
      "einmal umsteigen",
      "eine Haltestelle"
    ],
    [
      "zu spät kommen",
      "ein Taxi nehmen",
      "einen anderen Bus nehmen"
    ]
  ],
  "24": [
    [
      "im Sommer",
      "eine Woche",
      "nach Hamburg fahren"
    ],
    [
      "mit dem Zug",
      "ein Hotel buchen",
      "eine Ferienwohnung"
    ],
    [
      "den Hafen besuchen",
      "Fotos machen",
      "die Stadt besichtigen"
    ],
    [
      "Geld sparen",
      "früh buchen",
      "die Reise planen"
    ]
  ],
  "25": [
    [
      "um sechs Uhr aufstehen",
      "frühstücken",
      "duschen"
    ],
    [
      "zur Arbeit fahren",
      "zur Schule gehen",
      "bis fünf Uhr arbeiten"
    ],
    [
      "Freunde treffen",
      "einkaufen",
      "Sport treiben"
    ],
    [
      "kochen",
      "fernsehen",
      "schlafen gehen"
    ]
  ],
  "26": [
    [
      "sich freuen",
      "Freunde sehen",
      "glücklich sein"
    ],
    [
      "vor einer Prüfung",
      "nervös sein",
      "gute Noten bekommen"
    ],
    [
      "Stress haben",
      "spazieren gehen",
      "Musik hören"
    ],
    [
      "mit der Schwester sprechen",
      "um Hilfe bitten",
      "sich ruhiger fühlen"
    ]
  ],
  "27": [
    [
      "ein Handy benutzen",
      "WhatsApp",
      "Videoanrufe"
    ],
    [
      "Freunden schreiben",
      "mit der Familie telefonieren",
      "Kontakt halten"
    ],
    [
      "jeden Tag",
      "bei der Arbeit",
      "abends"
    ],
    [
      "praktisch sein",
      "langsames Internet",
      "Zeit sparen"
    ]
  ],
  "28": [
    [
      "Deutschkenntnisse verbessern",
      "einen Kurs besuchen",
      "eine Ausbildung machen"
    ],
    [
      "im Krankenhaus arbeiten",
      "einen neuen Beruf lernen",
      "eine Stelle finden"
    ],
    [
      "eine eigene Wohnung",
      "mehr reisen",
      "eine Familie gründen"
    ],
    [
      "jeden Tag lernen",
      "sich vorbereiten",
      "Ziele erreichen"
    ]
  ]
};

const lessons = [
  [
    1,
    "a2-day-1-small-talk",
    "Small Talk"
  ],
  [
    2,
    "a2-day-2-personen-beschreiben",
    "Deine Beschreibung"
  ],
  [
    3,
    "a2-day-3-vergleichen",
    "Dinge und Personen vergleichen"
  ],
  [
    4,
    "a2-day-4-treffen",
    "Wo möchten wir uns treffen?"
  ],
  [
    5,
    "a2-day-5-freizeit",
    "Freizeit"
  ],
  [
    6,
    "a2-day-6-moebel-raeume",
    "Möbel und Räume"
  ],
  [
    7,
    "a2-day-7-wohnung-suchen",
    "Eine Wohnung suchen"
  ],
  [
    8,
    "a2-day-8-rezepte-essen",
    "Rezepte und Essen"
  ],
  [
    9,
    "a2-day-9-urlaub",
    "Urlaub"
  ],
  [
    10,
    "a2-day-10-stadt-entdecken",
    "Eine Stadt entdecken und etwas erleben"
  ],
  [
    11,
    "a2-day-11-verkehrsmittel",
    "Verkehrsmittel vergleichen"
  ],
  [
    12,
    "a2-day-12-traumberuf",
    "Mein Traumberuf"
  ],
  [
    13,
    "a2-day-13-vorstellungsgespraech",
    "Ein Vorstellungsgespräch"
  ],
  [
    14,
    "a2-day-14-beruf-karriere",
    "Sich für einen Kurs anmelden und den Kurs wechseln"
  ],
  [
    15,
    "a2-day-15-lieblingssport",
    "Mein Lieblingssport"
  ],
  [
    16,
    "a2-day-16-wohlbefinden",
    "Wohlbefinden und Entspannung"
  ],
  [
    17,
    "a2-day-17-apotheke",
    "In die Apotheke gehen"
  ],
  [
    18,
    "a2-day-18-bank-anrufen",
    "Die Bank anrufen"
  ],
  [
    19,
    "a2-day-19-einkaufen",
    "Einkaufen: wo und wie?"
  ],
  [
    20,
    "a2-day-20-reklamation",
    "Reklamationssituationen"
  ],
  [
    21,
    "a2-day-21-wochenende",
    "Termine vereinbaren, verschieben und absagen"
  ],
  [
    22,
    "a2-day-22-woche",
    "Die Woche planen"
  ],
  [
    23,
    "a2-day-23-schulweg-arbeitsweg",
    "Weg zur Schule oder Arbeit"
  ],
  [
    24,
    "a2-day-24-urlaub-planen",
    "Einen Urlaub planen"
  ],
  [
    25,
    "a2-day-25-tagesablauf",
    "Tagesablauf"
  ],
  [
    26,
    "a2-day-26-gefuehle",
    "Gefühle in Situationen"
  ],
  [
    27,
    "a2-day-27-digitale-kommunikation",
    "Digitale Kommunikation"
  ],
  [
    28,
    "a2-day-28-zukunft",
    "Über die Zukunft sprechen"
  ]
];

export const a2SpeakingMindMaps = lessons.map(([day, lessonId, title]) => {
  const card = A2_PRESENTATION_CARDS[day];
  const branches = card.branches.map((point, index) => ({
    id: point.id,
    label: point.label,
    type: ["topic", "detail", "example", "opinion", "closing"][index],
    keywords: [point.label],
    practicePhrases: practicePhrasesByDay[day][index],
    guidingQuestion: point.question,
    sentenceStarter: point.starter,
    modelSentence: point.modelSentence,
  }));
  return {
    level: "A2", branchTypeSet: "A2", day, lessonId, title,
    centralQuestion: card.centralQuestion,
    presentation: card,
    branches,
    speakingRoute: branches.map((point) => point.id),
    targetDurationSeconds: 60,
    extraHelp: {
      title: "Präsentation vorbereiten · Von sich erzählen",
      instructions: [card.instruction, card.instructionEn, "Die Beispielsätze sind nur Ideen. Benutze eigene Informationen; lerne keinen fertigen Text auswendig."],
      phraseGroups: card.branches.map((point) => ({ title: point.label, items: [point.starter, point.modelSentence] })),
      vocabulary: card.keywords,
      modelAnswer: card.branches.map((point) => point.modelSentence).join(" "),
    },
  };
});

export const a2SpeakingMindMapsByDay = Object.fromEntries(a2SpeakingMindMaps.map((config) => [config.day, config]));
export const getA2SpeakingMindMap = (day) => a2SpeakingMindMapsByDay[Number(day)] || null;
export const validateSpeakingMindMapConfig = (config) => validateMultiLevelSpeakingMindMapConfig(config, { requiredLevel: "A2" });
