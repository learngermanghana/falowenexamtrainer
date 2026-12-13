// Shared by practice editors and cheat sheets. Not used to prefill timed mocks.
const section = (phrase, meaning, example) => ({ phrase, meaning, example });

export const GUIDED_WRITING_TEMPLATES = {
  A2: {
    informal: [
      section("Anrede", "Hallo [write your friend's first name],", "Hallo Lena,"),
      section("Einleitung", "wie geht es dir? Ich schreibe dir, weil [say why you are writing; put the verb last].", "wie geht es dir? Ich schreibe dir, weil ich dich einladen möchte."),
      section("Aufgabenpunkte", "[answer the first task point in a short sentence]. [give the detail the next task point asks for].", "Meine Party ist am Samstag. Sie beginnt um 18 Uhr."),
      section("Frage oder Bitte", "[answer the last task point: ask a question, make a request, or give another detail].", "Kannst du einen Salat mitbringen?"),
      section("Schluss", "Ich freue mich auf deine Antwort.\nViele Grüße\n[write your first name]", "Ich freue mich auf deine Antwort.\nViele Grüße\nMia"),
    ],
    formal: [
      section("Anrede", "Sehr geehrte Damen und Herren,", "Sehr geehrte Damen und Herren,"),
      section("Einleitung", "ich schreibe Ihnen, weil [say why you are writing; put the verb last].", "ich schreibe Ihnen, weil ich mich für Ihren Deutschkurs interessiere."),
      section("Aufgabenpunkte", "[answer the first task point in a short sentence]. [give the detail the next task point asks for].", "Ich lerne seit vier Monaten Deutsch. Ich kann nur abends zum Kurs kommen."),
      section("Frage oder Bitte", "[answer the last task point: ask a polite question, make a request, or give another detail].", "Wann beginnt der nächste Abendkurs?"),
      section("Schluss", "Vielen Dank für Ihre Hilfe.\nMit freundlichen Grüßen\n[write your full name]", "Vielen Dank für Ihre Hilfe.\nMit freundlichen Grüßen\nMia Weber"),
    ],
  },
  B1: {
    informal: [
      section("Anrede", "Hallo [write your friend's first name],", "Hallo Paul,"),
      section("Einleitung", "wie geht es dir? Ich schreibe dir, weil [explain why you are writing; put the verb last].", "wie geht es dir? Ich schreibe dir, weil ich am Samstag nicht mitkommen kann."),
      section("Punkt 1", "[answer the first task point and add a reason if asked].", "Ich muss am Samstag arbeiten, weil eine Kollegin krank ist."),
      section("Punkt 2", "[answer the second task point and add a useful detail].", "Die Eintrittskarte habe ich schon bezahlt. Du kannst sie gerne meiner Schwester geben."),
      section("Punkt 3", "[answer the last task point; suggest something or ask a question if the task asks].", "Hast du am Sonntag Zeit? Dann könnten wir zusammen ins Kino gehen."),
      section("Schluss", "Ich freue mich auf deine Antwort.\nLiebe Grüße\n[write your first name]", "Ich freue mich auf deine Antwort.\nLiebe Grüße\nMia"),
    ],
    formal: [
      section("Anrede", "Sehr geehrte Damen und Herren,", "Sehr geehrte Frau Weber,"),
      section("Einleitung", "ich schreibe Ihnen, weil [explain the purpose of the message; put the verb last].", "ich schreibe Ihnen, weil ich unseren Termin verschieben muss."),
      section("Punkt 1", "[answer the first task point and add a reason if asked].", "Leider kann ich am Dienstag nicht kommen, weil ich einen Arzttermin habe."),
      section("Punkt 2", "[answer the second task point and give a specific detail].", "Am Donnerstag bin ich ab 14 Uhr frei."),
      section("Punkt 3", "[answer the last task point; make a polite request or suggestion if asked].", "Könnten wir uns am Donnerstag um 15 Uhr treffen?"),
      section("Schluss", "Ich freue mich auf Ihre Antwort.\nMit freundlichen Grüßen\n[write your full name]", "Ich freue mich auf Ihre Antwort.\nMit freundlichen Grüßen\nMia Hoffmann"),
    ],
    opinion: [
      section("Einleitung", "Heutzutage ist das Thema [name the topic] für viele Menschen wichtig.", "Heutzutage ist das Thema Online-Unterricht für viele Menschen wichtig."),
      section("Eigene Meinung", "Ich bin der Meinung, dass [state your opinion; put the verb last], weil [give one reason; put the verb last].", "Ich bin der Meinung, dass Online-Unterricht sinnvoll ist, weil man dadurch Zeit sparen kann."),
      section("Vorteil und Beispiel", "Einerseits [give one advantage; start with the verb]. Zum Beispiel [show who benefits or how; start with the verb].", "Einerseits spart man den Weg zur Schule. Zum Beispiel können Eltern nach der Arbeit direkt von zu Hause am Kurs teilnehmen."),
      section("Nachteil und Beispiel", "Andererseits [give one disadvantage; start with the verb]. Zum Beispiel [give a concrete example; start with the verb].", "Andererseits fehlt manchmal der persönliche Kontakt. Zum Beispiel fällt es manchen Lernenden schwer, in einem Videokurs neue Leute kennenzulernen."),
      section("Schluss", "Zusammenfassend lässt sich sagen, dass [sum up your view or recommend something; put the verb last].", "Zusammenfassend lässt sich sagen, dass eine Mischung aus Online- und Präsenzunterricht sinnvoll ist."),
    ],
  },
  B2: {
    opinion: [
      section("Einleitung", "Das Thema [name the topic] gewinnt heutzutage zunehmend an Bedeutung. Meines Erachtens [state your position; start with the conjugated verb].", "Das Thema Einwegverpackungen gewinnt heutzutage zunehmend an Bedeutung. Meines Erachtens sollten Geschäfte häufiger Mehrwegverpackungen anbieten."),
      section("Begründung und Beispiel", "Ein wichtiger Grund dafür ist, dass [explain why you take this position; put the verb last]. Das lässt sich an folgendem Beispiel zeigen: [give a concrete example].", "Ein wichtiger Grund dafür ist, dass Einwegverpackungen viel Abfall verursachen. Das lässt sich an folgendem Beispiel zeigen: Wer sich jeden Mittag Essen liefern lässt, wirft jede Woche mehrere Schalen weg."),
      section("Weitere Perspektive", "Dabei darf nicht außer Acht gelassen werden, dass [answer another task point: explain a cause, drawback or contrasting perspective; put the verb last].", "Dabei darf nicht außer Acht gelassen werden, dass nicht alle Geschäfte Platz für ein eigenes Mehrwegsystem haben."),
      section("Alternative und Nutzen", "Eine mögliche Alternative wäre, [describe a specific alternative using zu + infinitive]. Das hätte den Vorteil, dass [explain who benefits and how; put the verb last].", "Eine mögliche Alternative wäre, ein gemeinsames Pfandsystem einzuführen. Das hätte den Vorteil, dass Kundinnen und Kunden ihre Behälter in verschiedenen Geschäften zurückgeben könnten."),
      section("Schluss", "Zusammenfassend lässt sich sagen, dass [weigh your main points and give a justified recommendation; put the verb last].", "Zusammenfassend lässt sich sagen, dass ein gemeinsames Pfandsystem Abfall reduzieren kann, ohne jedes Geschäft mit der Organisation allein zu lassen."),
    ],
    formal: [
      section("Betreff", "Betreff: [name the issue briefly]", "Betreff: Bitte um Änderung des Praktikumszeitraums"),
      section("Anrede", "Sehr geehrte Damen und Herren,", "Sehr geehrte Frau Weber,"),
      section("Einleitung", "ich wende mich an Sie, weil [explain why you are writing; put the verb last].", "ich wende mich an Sie, weil ich den Zeitraum meines Praktikums ändern möchte."),
      section("Hauptteil", "[address the first task point and add a relevant detail]. [address the second task point and explain why it matters].", "Das Praktikum soll am 4. Mai beginnen. An diesem Tag muss ich jedoch eine wichtige Prüfung an der Universität ablegen."),
      section("Vorschlag oder Bitte", "[address the third task point, such as a practical proposal]. [address the fourth task point, such as a polite request for confirmation].", "Ich könnte stattdessen am 11. Mai anfangen und bei Bedarf eine Woche länger bleiben. Könnten Sie mir bitte mitteilen, ob dieser Vorschlag für Ihr Team möglich wäre?"),
      section("Schluss", "Vielen Dank für Ihre Unterstützung. Ich freue mich auf Ihre Rückmeldung.\nMit freundlichen Grüßen\n[write your full name]", "Vielen Dank für Ihre Unterstützung. Ich freue mich auf Ihre Rückmeldung.\nMit freundlichen Grüßen\nMia Hoffmann"),
    ],
  },
};

export function getGuidedWritingTemplate(level, format, greeting) {
  return (GUIDED_WRITING_TEMPLATES[level]?.[format] || [])
    .map(({ phrase, meaning }) => phrase === "Anrede" && greeting ? greeting : meaning)
    .join("\n\n");
}
