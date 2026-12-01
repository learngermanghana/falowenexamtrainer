import { C1_DAY1_WRITING_TITLE, C1_DAY1_WRITING_POINTS } from "../c1Day1WritingTask.js";

const c1Day1ZieleUndLernweg = {
  level: "C1",
  day: 1,
  title: C1_DAY1_WRITING_TITLE,
  taskType: "C1 Stellungnahme",
  targetWords: 230,
  questions: [
    { id: "introduction", section: "Einleitung", question: "Warum sind wissenschaftliches Lernen und wirksame Lernstrategien heute wichtig?", help: "Führen Sie in die Fragestellung ein.", starter: "Angesichts der zunehmenden Informationsflut ...", minimumWords: 30 },
    { id: "criteria", section: "Wissenschaftliche Lernstrategien", question: C1_DAY1_WRITING_POINTS[0], help: "Erläutern Sie den Nutzen methodischen Lernens im akademischen Alltag.", starter: "Von besonderer Bedeutung ist, dass ...", minimumWords: 40 },
    { id: "example", section: "Digitale Lernmedien", question: C1_DAY1_WRITING_POINTS[1], help: "Nennen Sie ein digitales Lernmedium und erklären Sie seinen Nutzen anhand eines Beispiels.", starter: "Ein Beispiel dafür ist ...", minimumWords: 40 },
    { id: "objection", section: "Grenzen des Selbststudiums", question: C1_DAY1_WRITING_POINTS[2], help: "Erklären Sie, wann Rückmeldung oder Austausch beim Lernen nötig sind.", starter: "Gegen ein rein autonomes Selbststudium spricht ...", minimumWords: 40 },
    { id: "alternative", section: "Begründete Empfehlung", question: C1_DAY1_WRITING_POINTS[3], help: "Empfehlen Sie eine Verbindung aus selbstständigem und begleitetem Lernen und begründen Sie diese.", starter: "Studierenden empfehle ich ..., weil ...", minimumWords: 40 },
  ],
  checklist: [
    "Die Bedeutung methodischer Lernstrategien wird erklärt.",
    "Ein konkretes Beispiel zeigt den Nutzen digitaler Lernmedien.",
    "Einwände gegen rein autonomes Selbststudium werden begründet.",
    "Eine ausgewogene Lernstrategie wird empfohlen und begründet.",
    "Die Stellungnahme ist klar gegliedert und sprachlich angemessen.",
  ],
};
export default c1Day1ZieleUndLernweg;
