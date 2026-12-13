// Shared C1 Stellungnahme scaffold. The editable essay contains only fillable
// sentences; the cheat sheet also explains case government and gives examples.
export const C1_OPINION_TEMPLATE_SECTIONS = [
  {
    "phrase": "Einleitung",
    "template": "Das Thema [name the topic] gewinnt im öffentlichen Diskurs zunehmend an Bedeutung, da es tiefgreifende Auswirkungen auf [name the first area affected] sowie [name the second area affected] hat. Vor diesem Hintergrund vertrete ich die Auffassung, dass [state your own position in a clause, with the verb at the end].",
    "example": "Das Thema KI-Fortbildungen für Lehrkräfte gewinnt im öffentlichen Diskurs zunehmend an Bedeutung, da es sich sowohl auf die Unterrichtsqualität als auch auf die Chancengleichheit auswirkt. Vor diesem Hintergrund vertrete ich die Auffassung, dass Schulen ihren Lehrkräften eine praxisnahe Fortbildung anbieten sollten."
  },
  {
    "phrase": "1. Erklären (Bedeutung / Relevanz)",
    "template": "In Anbetracht [name the situation or factor you are considering, in the genitive] lässt sich festhalten, dass [state what you think is essential, as a singular noun phrase] von zentraler Bedeutung ist, da [explain why, with the verb at the end].",
    "grammar": "In Anbetracht + Genitiv; da + Nebensatz",
    "example": "In Anbetracht der zunehmenden Nutzung von KI im Schulalltag lässt sich festhalten, dass die kritische Prüfung KI-generierter Inhalte von zentraler Bedeutung ist, da solche Inhalte überzeugend wirken können, obwohl sie Fehler enthalten."
  },
  {
    "phrase": "2. Argumentieren (Beispiel)",
    "template": "Diese Entwicklung lässt sich anschaulich am Beispiel [name a person, organisation or case that illustrates your point, in the genitive] verdeutlichen: [describe what happens in this specific example].",
    "grammar": "am Beispiel + Genitiv. Use Dieser Nutzen instead of Diese Entwicklung if you are illustrating a benefit, not a trend.",
    "example": "Dieser Nutzen lässt sich anschaulich am Beispiel einer Deutschlehrerin verdeutlichen: Sie lässt sich von einer KI einen Lesetext auf B1-Niveau erstellen, prüft dessen Wortschatz und korrigiert sachliche Fehler, bevor sie den Text im Unterricht einsetzt."
  },
  {
    "phrase": "3. Gegenargumente (Einwände)",
    "template": "Ungeachtet [name the benefit you acknowledge, in the genitive] sprechen gewichtige Gründe gegen [name the proposal you are arguing against, in the accusative], da [explain your objection, with the verb at the end].",
    "grammar": "Ungeachtet + Genitiv; gegen + Akkusativ",
    "example": "Ungeachtet dieser Vorteile sprechen gewichtige Gründe gegen eine pauschale Einführung kostenpflichtiger KI-Abonnements, da die monatlichen Gebühren kleinere Schulen finanziell belasten können."
  },
  {
    "phrase": "4. Erläutern (Lösung / Alternative)",
    "template": "Eine erfolgversprechende Möglichkeit zur [name the goal with a feminine noun in the dative; add a genitive phrase if needed] besteht darin, [say what should be done, using zu + infinitive].",
    "grammar": "zur = zu der + Dativ (feminin), z. B. zur Senkung der Kosten. Use zum for a masculine or neuter noun; place zu with the infinitive.",
    "example": "Eine erfolgversprechende Möglichkeit zur Senkung der Kosten besteht darin, zunächst kostenlose Werkzeuge in einer kleinen Pilotgruppe zu erproben und nur bei nachgewiesenem Nutzen Lizenzen zu erwerben."
  },
  {
    "phrase": "Schluss (Fazit)",
    "template": "Zusammenfassend lässt sich sagen, dass dieses Thema aus verschiedenen Perspektiven betrachtet werden sollte. [name the key takeaway as a singular noun or noun phrase] ist von großer Bedeutung. Jedoch sollten [name who should decide, using a plural subject] die Vorteile und Nachteile [specify which option they should weigh, e.g. with a genitive phrase] sorgfältig abwägen, um eine fundierte Entscheidung zu treffen.",
    "grammar": "sollten + Subjekt im Plural + Infinitiv (abwägen); um … zu + Infinitiv.",
    "example": "Zusammenfassend lässt sich sagen, dass dieses Thema aus verschiedenen Perspektiven betrachtet werden sollte. Weiterbildung ist von großer Bedeutung. Jedoch sollten Schulen die Vorteile und Nachteile kostenpflichtiger KI-Werkzeuge sorgfältig abwägen, um eine fundierte Entscheidung zu treffen."
  }
];

export const C1_APPROVED_OPINION_ESSAY_TEMPLATE = C1_OPINION_TEMPLATE_SECTIONS.map(({ template }) => template).join("\n\n");

export const C1_OPINION_TEMPLATE_CHEAT_SHEET_ITEMS = C1_OPINION_TEMPLATE_SECTIONS.map(({ phrase, template, grammar, example }) => ({
  phrase,
  meaning: template,
  ...(grammar ? { grammar } : {}),
  ...(example ? { example } : {}),
}));

export default C1_APPROVED_OPINION_ESSAY_TEMPLATE;
