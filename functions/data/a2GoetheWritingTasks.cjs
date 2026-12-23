// Generated from the learner-facing A2 writing tasks. Kept inside functions/
// because Firebase deploy only uploads that source tree.
// Refresh from web/src/data/a2GoetheWritingTasks.js whenever tasks change.
const rows = [
  [1, "A2-1.1", "E-Mail an Felix: Arbeit und Familie", "Sie schreiben eine E-Mail an Ihren Freund Felix. Sie möchten ihm von Ihrer Arbeit oder Ihrem Studium und von Ihrer Familie erzählen. Schreiben Sie eine informelle E-Mail (30–40 Wörter, du-Form).", [
    "Schreiben Sie, warum Sie Felix schreiben.",
    "Erzählen Sie von Ihrer Arbeit oder Ihrem Studium und von Ihrer Familie.",
    "Fragen Sie Felix, wie es ihm geht und was bei ihm neu ist.",
  ]],
  [2, "A2-1.2", "E-Mail an Felix: Mein Chef / Meine Chefin", "Sie schreiben eine E-Mail an Ihren Freund Felix und möchten Ihren Chef oder Ihre Chefin beschreiben.", [
    "Beschreiben Sie das Aussehen Ihres Chefs oder Ihrer Chefin.",
    "Beschreiben Sie die Persönlichkeit und das Verhalten bei der Arbeit.",
    "Sagen Sie, was Ihnen gefällt oder was besser sein könnte, und fragen Sie Felix nach seinem Chef oder seiner Chefin.",
  ]],
  [3, "A2-1.3", "E-Mail an Felix: Meine Eltern vergleichen", "Sie schreiben eine E-Mail an Ihren Freund Felix und möchten Ihre Mutter und Ihren Vater vergleichen. Schreiben Sie eine informelle E-Mail (30–40 Wörter, du-Form).", [
    "Vergleichen Sie das Aussehen Ihrer Mutter und Ihres Vaters.",
    "Vergleichen Sie ihren Charakter.",
    "Sagen Sie, was Sie an beiden besonders mögen, und fragen Sie Felix nach seinen Eltern.",
  ]],
  [4, "A2-2.4", "SMS an Anna: Neuer Treffpunkt", "Sie sind mit Anna am Bahnhof verabredet. Der Eingang ist gesperrt. Schreiben Sie Anna eine SMS. Schreiben Sie 20–30 Wörter und benutzen Sie du.", [
    "Erklären Sie das Problem.",
    "Schlagen Sie einen anderen Treffpunkt vor.",
    "Fragen Sie, ob die Uhrzeit noch passt.",
  ]],
  [5, "A2-2.5", "E-Mail an Alex: Freizeit planen", "Sie möchten mit Ihrem Freund Alex am Wochenende etwas unternehmen. Schreiben Sie Alex eine E-Mail.", [
    "Sagen Sie, dass Sie am Wochenende Zeit haben und etwas zusammen machen möchten.",
    "Fragen Sie, ob Alex am Wochenende frei ist und wann er Zeit hat.",
    "Schlagen Sie eine konkrete Aktivität vor und fragen Sie, was Alex davon hält.",
  ]],
  [6, "A2-3.6", "E-Mail über Ihr neues Zimmer", "Sie sind vor Kurzem umgezogen und möchten einer Freundin oder einem Freund von Ihrem neuen Zimmer erzählen. Schreiben Sie eine E-Mail. Schreiben Sie eine informelle E-Mail (30–40 Wörter, du-Form).", [
    "Schreiben Sie, warum Sie schreiben oder dass Sie umgezogen sind.",
    "Beschreiben Sie Ihr Zimmer und die wichtigsten Möbel.",
    "Sagen Sie, was Ihnen an Ihrem Zimmer besonders gefällt, und erklären Sie warum.",
  ]],
  [7, "A2-3.7", "E-Mail an einen Vermieter", "Sie möchten eine Wohnung in einer bestimmten Stadt mieten. Schreiben Sie eine E-Mail an den Vermieter. Schreiben Sie eine formelle E-Mail (30–40 Wörter, Sie-Form).", [
    "Fragen Sie nach einer verfügbaren Wohnung.",
    "Nennen Sie wichtige Kriterien, zum Beispiel Größe, Lage oder Preis.",
    "Fragen Sie nach den Mietbedingungen und nach einem Besichtigungstermin.",
  ]],
  [8, "A2-3.8", "E-Mail an ein Restaurant", "Sie möchten einen Tisch in einem Restaurant reservieren. Schreiben Sie eine E-Mail an das Restaurant.", [
    "Fragen Sie nach einem freien Tisch.",
    "Nennen Sie Datum, Uhrzeit und Anzahl der Personen.",
    "Fragen Sie nach dem Menü und den Preisen.",
  ]],
  [9, "A2-4.9", "SMS an Ben: Ankunft im Urlaub", "Ihr Freund Ben holt Sie im Urlaub vom Bahnhof ab. Ihr Zug hat Verspätung. Schreiben Sie Ben eine SMS. Schreiben Sie 20–30 Wörter und benutzen Sie du.", [
    "Entschuldigen Sie sich.",
    "Nennen Sie die neue Ankunftszeit.",
    "Sagen Sie, wo Sie auf Ben warten.",
  ]],
  [10, "A2-4.10", "E-Mail an einen Freund / eine Freundin: Gemeinsam die Stadt entdecken", "Sie möchten mit einem Freund oder einer Freundin einen Tag in einer Stadt oder in einem neuen Viertel verbringen. Schreiben Sie eine E-Mail. Schreiben Sie eine informelle E-Mail (30–40 Wörter, du-Form).", [
    "Sagen Sie, welchen Ort Sie gemeinsam entdecken möchten und warum.",
    "Schlagen Sie zwei Aktivitäten oder Orte vor, zum Beispiel einen Markt, einen Park, ein Café oder eine Sehenswürdigkeit.",
    "Nennen Sie einen konkreten Tag und Treffpunkt und fragen Sie, was die Person lieber machen möchte.",
  ]],
  [11, "A2-4.11", "E-Mail an eine Autovermietung", "Sie sind in Deutschland und möchten für das Wochenende ein Auto mieten. Schreiben Sie eine E-Mail an eine Autovermietung.", [
    "Fragen Sie, ob für das Wochenende noch ein Auto verfügbar ist.",
    "Fragen Sie, welche Dokumente benötigt werden.",
    "Fragen Sie nach dem Preis und ob eine Versicherung enthalten ist.",
  ]],
  [12, "A2-5.12", "E-Mail an ein Unternehmen: Bewerbung", "Sie sind in Deutschland und möchten sich um eine Arbeitsstelle bewerben. Schreiben Sie eine E-Mail an ein Unternehmen. Schreiben Sie eine formelle E-Mail (30–40 Wörter, Sie-Form).", [
    "Fragen Sie, ob es noch offene Stellen gibt.",
    "Beschreiben Sie Ihre Fähigkeiten und Fertigkeiten für die Stelle.",
    "Fragen Sie nach den Arbeitszeiten und dem Gehalt.",
  ]],
  [13, "A2-5.13", "Bewerbung bei CityMall", "Sie möchten sich bei CityMall um eine Stelle als Verkäufer/in oder Kundenservice-Mitarbeiter/in bewerben. Schreiben Sie eine formelle E-Mail. Schreiben Sie eine formelle E-Mail (30–40 Wörter, Sie-Form).", [
    "Erklären Sie, warum Sie sich um die Stelle bewerben.",
    "Beschreiben Sie Ihre Erfahrungen und Stärken.",
    "Fragen Sie nach den Arbeitszeiten, den Aufgaben oder den Weiterbildungsmöglichkeiten.",
  ]],
  [14, "A2-5.14", "E-Mail an die Sprachschule: Kurswechsel", "Sie besuchen einen Deutschkurs am Vormittag. Ab nächster Woche müssen Sie vormittags arbeiten. Schreiben Sie an das Kursbüro. Schreiben Sie eine formelle E-Mail (30–40 Wörter, Sie-Form).", [
    "Erklären Sie, warum Sie vormittags nicht mehr kommen können.",
    "Bitten Sie um einen Wechsel in den Abendkurs.",
    "Fragen Sie nach der Anfangszeit und bitten Sie um eine Bestätigung.",
  ]],
  [15, "A2-6.15", "SMS an Jan: Training absagen", "Sie können heute nicht mit Jan zum Fußballtraining gehen. Schreiben Sie ihm eine SMS. Schreiben Sie 20–30 Wörter und benutzen Sie du.", [
    "Sagen Sie das Training für heute ab.",
    "Nennen Sie einen Grund.",
    "Schlagen Sie einen neuen Trainingstag vor.",
  ]],
  [16, "A2-6.16", "E-Mail an Markus: Entspannung am Wochenende", "Ihr Freund Markus hat Sie gefragt, was Sie nach einer stressigen Arbeitswoche machen, um sich zu entspannen. Schreiben Sie eine kurze informelle E-Mail an Markus. Schreiben Sie eine informelle E-Mail (30–40 Wörter, du-Form).", [
    "Sagen Sie, was Sie zur Entspannung machen (z. B. Sauna, Spaziergang, Yoga).",
    "Erklären Sie, warum Ihnen diese Aktivität guttut.",
    "Laden Sie Markus ein, nächstes Wochenende gemeinsam etwas zur Entspannung zu machen.",
  ]],
  [17, "A2-6.17", "E-Mail an eine Apotheke", "Sie möchten ein bestimmtes Medikament kaufen. Schreiben Sie eine E-Mail an eine Apotheke.", [
    "Erklären Sie kurz, warum Sie das Medikament benötigen.",
    "Fragen Sie nach den Kosten und ob die Versicherung das Medikament übernimmt.",
    "Fragen Sie nach der richtigen Dosierung oder möglichen Nebenwirkungen.",
  ]],
  [18, "A2-7.18", "E-Mail an Ihre Bank", "Sie sind in Ghana und Ihre Bankkarte wurde gesperrt. Schreiben Sie eine E-Mail an Ihre Bank. Schreiben Sie eine formelle E-Mail (30–40 Wörter, Sie-Form).", [
    "Fragen Sie, ob Ihre Karte entsperrt werden kann.",
    "Fragen Sie, welche Dokumente oder Informationen benötigt werden.",
    "Fragen Sie, wie lange der Vorgang dauern wird.",
  ]],
  [19, "A2-7.19", "E-Mail an einen Freund / eine Freundin: Einkaufen", "Sie möchten mit einem Freund oder einer Freundin Möbel für Ihre neue Wohnung einkaufen. Schreiben Sie eine E-Mail.", [
    "Laden Sie die Person zum Einkaufen ein und erklären Sie den Grund.",
    "Schlagen Sie vor, wann und wo Sie sich treffen können.",
    "Fragen Sie nach der Meinung der Person.",
  ]],
  [20, "A2-7.20", "Formelle E-Mail: Reklamation", "Sie haben ein Produkt gekauft, aber es ist defekt oder nicht wie bestellt. Schreiben Sie eine formelle Reklamation. Schreiben Sie eine formelle E-Mail (30–40 Wörter, Sie-Form).", [
    "Erklären Sie, was Sie gekauft haben und warum Sie schreiben.",
    "Beschreiben Sie das Problem genau.",
    "Bitten Sie höflich um Umtausch, Reparatur oder Rückerstattung.",
  ]],
  [21, "A2-8.21", "SMS an Mia: Treffen verschieben", "Sie haben sich für heute mit Mia verabredet. Leider können Sie nicht kommen. Schreiben Sie Mia eine SMS. Schreiben Sie 20–30 Wörter und benutzen Sie du.", [
    "Entschuldigen Sie sich und sagen Sie das Treffen ab.",
    "Erklären Sie kurz den Grund.",
    "Schlagen Sie einen neuen Tag und eine Uhrzeit vor.",
  ]],
  [22, "A2-8.22", "E-Mail an einen Freund / eine Freundin: Meine Woche", "Sie möchten einem Freund oder einer Freundin von Ihrer kommenden Woche erzählen und ein Treffen planen. Schreiben Sie eine E-Mail.", [
    "Nennen Sie mindestens drei Termine oder Aktivitäten in Ihrer Woche.",
    "Schreiben Sie, wann Sie Zeit haben.",
    "Schlagen Sie ein Treffen mit einem konkreten Termin vor.",
  ]],
  [23, "A2-9.23", "E-Mail über Ihren Weg zur Schule oder Arbeit", "Sie schreiben einem Freund oder einer Freundin über Ihren Weg zur Schule oder zur Arbeit.", [
    "Beschreiben Sie, welche Verkehrsmittel Sie benutzen.",
    "Schreiben Sie, wie lange der Weg dauert, und nennen Sie einen Vor- oder Nachteil.",
    "Fragen Sie, wie die andere Person zur Schule oder zur Arbeit kommt.",
  ]],
  [24, "A2-9.24", "E-Mail an Sandra: Urlaub planen", "Sie möchten zusammen mit Sandra einen Urlaub planen. Schreiben Sie ihr eine E-Mail. Schreiben Sie eine informelle E-Mail (30–40 Wörter, du-Form).", [
    "Laden Sie Sandra zur gemeinsamen Urlaubsplanung ein.",
    "Schlagen Sie einen Termin und einen Treffpunkt für die Planung vor.",
    "Fragen Sie nach ihrer Meinung zu Reiseziel, Transport oder Unterkunft.",
  ]],
  [25, "A2-9.25", "E-Mail über Ihren Tagesablauf", "Sie möchten einem Freund oder einer Freundin von Ihrem Tagesablauf erzählen. Schreiben Sie eine E-Mail.", [
    "Beschreiben Sie Ihren Morgen und Ihren Arbeits- oder Schultag.",
    "Erklären Sie, was Sie am Abend machen.",
    "Fragen Sie nach dem Tagesablauf der anderen Person.",
  ]],
  [26, "A2-10.26", "SMS an Lena: Vor der Prüfung", "Morgen haben Sie eine Prüfung. Schreiben Sie Ihrer Freundin Lena eine SMS. Schreiben Sie 20–30 Wörter und benutzen Sie du.", [
    "Beschreiben Sie, wie Sie sich fühlen.",
    "Erklären Sie den Grund dafür.",
    "Bitten Sie Lena um Hilfe.",
  ]],
  [27, "A2-10.27", "SMS an Tom: Auf eine Einladung antworten", "Tom hat Sie per Nachricht zu seiner Party eingeladen. Schreiben Sie ihm eine SMS. Schreiben Sie 20–30 Wörter und benutzen Sie du.", [
    "Bedanken Sie sich für die Einladung.",
    "Sagen Sie, ob Sie kommen können.",
    "Bitten Sie Tom, Ihnen die Adresse zu schicken.",
  ]],
  [28, "A2-10.28", "E-Mail über Ihre Zukunftspläne", "Sie möchten einem Freund oder einer Freundin von Ihren Zukunftsplänen erzählen. Schreiben Sie eine E-Mail. Schreiben Sie eine informelle E-Mail (30–40 Wörter, du-Form).", [
    "Beschreiben Sie Ihre beruflichen, schulischen oder Ausbildungsziele.",
    "Nennen Sie einen weiteren persönlichen Wunsch für die Zukunft.",
    "Fragen Sie nach den Zukunftsplänen der anderen Person.",
  ]],
];

const A2_GOETHE_WRITING_TASKS = Object.freeze(Object.fromEntries(
  rows.map(([day, assignmentKey, title, situation, points]) => [
    day,
    Object.freeze({
      day,
      assignmentKey,
      title,
      situation,
      points: Object.freeze([...points]),
    }),
  ]),
));

function getA2GoetheWritingTask(day) {
  return A2_GOETHE_WRITING_TASKS[Number(day)] || null;
}

function getA2GoetheWritingTasks() {
  return Object.values(A2_GOETHE_WRITING_TASKS);
}

module.exports = { getA2GoetheWritingTasks, getA2GoetheWritingTask };
