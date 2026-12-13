export const guides = {
  1: {
    title: "Sich vorstellen",
    english: "Choose 4 of 6 topics · 6 points",
    max: 6,
    check: "Did you cover four topics in clear sentences and spell your name?",
  },
  2: {
    title: "Situationen beschreiben",
    english: "Choose 1 of 3 pictures · 9 points",
    max: 9,
    check:
      "Did you describe the place, people, actions and objects in full sentences?",
  },
  3: {
    title: "Miteinander sprechen",
    english: "Respond to your partner · 10 points",
    max: 10,
    check: "Did you make your request, ask a question and respond politely?",
  },
};
export const topics = [
  [
    "Name",
    "Wie heißen Sie? Wie ist Ihr Name? Wie schreibt man das?",
    "Ich heiße Max. Mein Name ist Max. Ich buchstabiere: M–A–X.",
  ],
  [
    "Herkunft",
    "Woher kommen Sie?",
    "Ich komme aus Ghana. / Ich komme aus der Türkei.",
  ],
  [
    "Wohnort / Wohnen",
    "Wo wohnen Sie? Wie wohnen Sie?",
    "Ich wohne in Wien. Ich habe eine Zweizimmerwohnung.",
  ],
  [
    "Beruf / Ausbildung",
    "Was sind Sie von Beruf? Was machen Sie?",
    "Ich bin Verkäuferin. Ich arbeite bei einer Bäckerei.",
  ],
  [
    "Sprachen",
    "Welche Sprachen sprechen Sie?",
    "Meine Muttersprache ist Englisch. Ich spreche auch Deutsch und ein bisschen Französisch.",
  ],
  [
    "Familie & Hobbys",
    "Haben Sie Familie? Was sind Ihre Hobbys?",
    "Ich bin verheiratet und habe zwei Kinder. In meiner Freizeit spiele ich Fußball und lese Bücher.",
  ],
];
export const prompts = [
  ["Ort", "Wo sind die Personen?", "Auf dem Bild sehe ich ein Café."],
  ["Personen", "Wen sehen Sie?", "Ich sehe zwei Frauen."],
  [
    "Aktionen",
    "Was machen die Personen?",
    "Sie trinken Kaffee und sprechen miteinander.",
  ],
  [
    "Gegenstände",
    "Welche Dinge sehen Sie?",
    "Auf dem Tisch stehen Tassen und Gläser.",
  ],
];
// Image number, title, task, then examiner cue and optional candidate example.
export const scenes = [
  [
    0,
    "Im Restaurant",
    "Bestellen Sie etwas zu essen und zu trinken. Fragen Sie nach dem Preis.",
    [
      [
        "Guten Tag! Was möchten Sie bestellen?",
        "Ich hätte gerne einen Kaffee und ein Stück Apfelkuchen, bitte.",
      ],
      ["Gerne. Sonst noch etwas?", "Nein, danke. Wie viel kostet das?"],
      [
        "Das macht sechs Euro fünfzig.",
        "Hier bitte, sieben Euro. Der Rest ist für Sie.",
      ],
    ],
  ],
  [
    3,
    "Am Bahnhof",
    "Kaufen Sie eine Fahrkarte nach Salzburg und fragen Sie nach der Abfahrt.",
    [
      ["", "Grüß Gott! Eine Fahrkarte nach Salzburg, bitte."],
      [
        "Einfach oder hin und zurück?",
        "Hin und zurück, bitte. Wann fährt der nächste Zug?",
      ],
      ["Um 10:15 Uhr von Gleis 3.", "Danke! Kann ich mit Karte bezahlen?"],
    ],
  ],
  [
    8,
    "Beim Arzt",
    "Vereinbaren Sie telefonisch einen Termin für Freitag.",
    [
      [
        "",
        "Guten Tag, hier ist Anna. Ich möchte einen Termin beim Arzt ausmachen.",
      ],
      [
        "Haben Sie am Donnerstag um 14 Uhr Zeit?",
        "Am Donnerstag kann ich leider nicht. Geht es auch am Freitagvormittag?",
      ],
      [
        "Ja, Freitag um zehn Uhr. Passt das für Sie?",
        "Ja, das passt gut. Vielen Dank! Auf Wiederhören.",
      ],
    ],
  ],
  [
    10,
    "Nach dem Weg fragen",
    "Fragen Sie nach der nächsten Apotheke und der Entfernung.",
    [
      ["", "Entschuldigung, wo ist die Apotheke?"],
      [
        "Gehen Sie geradeaus und dann die erste Straße links.",
        "Ist das weit von hier?",
      ],
      [
        "Nein, nur fünf Minuten zu Fuß.",
        "Danke für Ihre Hilfe. Auf Wiedersehen!",
      ],
    ],
  ],
  [
    2,
    "Im Supermarkt",
    "Kaufen Sie Obst und fragen Sie nach einer Tüte.",
    [
      ["Guten Tag, was darf es sein?", "Ein Kilo Äpfel, bitte."],
      ["Das macht drei Euro.", "Kann ich bitte eine Tüte haben?"],
      [
        "Natürlich. Möchten Sie bar bezahlen?",
        "Ja, hier sind drei Euro. Danke!",
      ],
    ],
  ],
  [
    9,
    "Zu Hause",
    "Planen Sie einen Fernsehabend mit Ihrer Familie.",
    [
      ["Was machen wir heute Abend?", "Wollen wir einen Film sehen?"],
      ["Gerne. Wann fängt der Film an?", "Um acht Uhr. Machst du Popcorn?"],
      ["Ja, und was möchtest du trinken?", "Ein Glas Wasser, bitte."],
    ],
  ],
  [
    7,
    "Im Park",
    "Verabreden Sie sich zum Sport im Park.",
    [
      ["Hast du am Samstag Zeit?", "Ja. Wollen wir zusammen joggen?"],
      ["Gern. Wo treffen wir uns?", "Am Eingang zum Park. Passt dir neun Uhr?"],
      ["Ja, das passt.", "Prima, bis Samstag!"],
    ],
  ],
  [
    1,
    "Im Café",
    "Bestellen Sie Kaffee und Kuchen und bezahlen Sie.",
    [
      ["Was möchten Sie trinken?", "Einen Kaffee, bitte."],
      [
        "Darf es auch Kuchen sein?",
        "Ja, ein Stück Apfelkuchen. Was kostet alles zusammen?",
      ],
      ["Sechs Euro fünfzig, bitte.", "Hier bitte. Vielen Dank!"],
    ],
  ],
  [
    11,
    "Beim Fahrradverleih",
    "Mieten Sie ein Fahrrad und fragen Sie nach einem Helm.",
    [
      [
        "Wie lange brauchen Sie das Rad?",
        "Für zwei Stunden. Wie viel kostet das?",
      ],
      ["Acht Euro.", "Haben Sie auch einen Helm?"],
      ["Ja, der ist kostenlos.", "Prima, dann nehme ich beides."],
    ],
  ],
];
