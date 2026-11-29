import { C1_DAY2_WRITING_TITLE, C1_DAY2_WRITING_POINTS } from "../c1Day2WritingTask.js";

const c1Day2QuestionWritingBuilder = {
  level: "C1",
  day: 2,
  title: C1_DAY2_WRITING_TITLE,
  taskType: "C1 Stellungnahme",
  targetWords: 200,
  questions: [
    { id: "introduction", section: "Einleitung", question: "Warum ist kulturelle Identität im Zeitalter der Globalisierung ein aktuelles Thema?", help: "Führen Sie in das Thema ein und nennen Sie den gesellschaftlichen Kontext.", starter: "Angesichts der zunehmenden weltweiten Vernetzung ...", minimumWords: 30 },
    { id: "role", section: "Bedeutung kultureller Identität", question: C1_DAY2_WRITING_POINTS[0], help: "Begründen Sie den Wert von Sprache, Traditionen, Zugehörigkeit oder Selbstverständnis.", starter: "Von besonderer Bedeutung ist, dass ...", minimumWords: 40 },
    { id: "example", section: "Folgen der Globalisierung", question: C1_DAY2_WRITING_POINTS[1], help: "Beschreiben Sie ein konkretes Beispiel und leiten Sie eine nachvollziehbare Folge ab.", starter: "Ein anschauliches Beispiel hierfür ist ...", minimumWords: 45 },
    { id: "objection", section: "Einwände gegen Vereinheitlichung", question: C1_DAY2_WRITING_POINTS[2], help: "Begründen Sie, warum kulturelle Unterschiede und lokale Traditionen erhaltenswert sind.", starter: "Gegen eine kulturelle Vereinheitlichung spricht, dass ...", minimumWords: 40 },
    { id: "alternative", section: "Förderung kultureller Vielfalt", question: C1_DAY2_WRITING_POINTS[3], help: "Erläutern Sie eine konkrete Maßnahme und wie sie kulturelle Vielfalt fördern kann.", starter: "Eine Möglichkeit bestünde darin, ...", minimumWords: 45 },
  ],
  checklist: [
    "Die Einleitung führt verständlich in das Thema ein.",
    "Die Bedeutung der eigenen kulturellen Identität wird erklärt.",
    "Die Folgen kultureller Globalisierung werden anhand eines Beispiels erörtert.",
    "Gründe gegen kulturelle Vereinheitlichung werden genannt.",
    "Eine konkrete Maßnahme zur Erhaltung und Förderung kultureller Vielfalt wird erläutert.",
  ],
};
export default c1Day2QuestionWritingBuilder;
