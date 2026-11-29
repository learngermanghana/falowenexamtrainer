// Shared C1 Stellungnahme scaffold. The editable essay contains only fillable
// sentences; the cheat sheet also explains case government and gives examples.
export const C1_OPINION_TEMPLATE_SECTIONS = [
  {
    "phrase": "Einleitung",
    "template": "Das Thema [Thema] gewinnt im öffentlichen Diskurs zunehmend an Bedeutung, da es tiefgreifende Auswirkungen auf [Bereich 1] sowie [Bereich 2] hat. Vor diesem Hintergrund vertrete ich die Auffassung, dass [eigene Position]."
  },
  {
    "phrase": "1. Erklären (Bedeutung / Relevanz)",
    "template": "In Anbetracht [Nomen im Genitiv] lässt sich festhalten, dass [Nomen] von zentraler Bedeutung ist, da [Begründung].",
    "grammar": "In Anbetracht + Genitiv",
    "example": "In Anbetracht der aktuellen Lage lässt sich festhalten, dass kulturelle Identität von zentraler Bedeutung ist, da …"
  },
  {
    "phrase": "2. Argumentieren (Beispiel)",
    "template": "Diese Entwicklung lässt sich anschaulich am Beispiel [Nomen im Genitiv] verdeutlichen: [konkretes Beispiel].",
    "grammar": "am Beispiel + Genitiv",
    "example": "Diese Entwicklung lässt sich anschaulich am Beispiel der globalen Medien verdeutlichen: …"
  },
  {
    "phrase": "3. Gegenargumente (Einwände)",
    "template": "Ungeachtet [Nomen im Genitiv] sprechen gewichtige Gründe gegen [Nomen im Akkusativ], da [Begründung].",
    "grammar": "Ungeachtet + Genitiv; gegen + Akkusativ",
    "example": "Ungeachtet vermeintlicher Vorteile sprechen gewichtige Gründe gegen eine einheitliche Weltkultur, da …"
  },
  {
    "phrase": "4. Erläutern (Lösung / Alternative)",
    "template": "Eine erfolgversprechende Möglichkeit zur [Nomen im Dativ mit optionalem Genitivattribut] besteht darin, [Maßnahme mit zu + Infinitiv].",
    "grammar": "zur = zu der + Dativ (feminin); ein Genitivattribut kann folgen, z. B. zur Bewahrung der Vielfalt. Zu steht beim Infinitiv.",
    "example": "Eine erfolgversprechende Möglichkeit zur Bewahrung der Vielfalt besteht darin, lokale Bildungsprojekte gezielt zu fördern."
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
