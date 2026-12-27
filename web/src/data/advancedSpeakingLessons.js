import { getC1ContentProfile } from "./c1ContentRefresh";

// Source day IDs stay fixed even when the B2 core chapter order changes.
// Each point pairs a recall cue with an English gloss and a spoken sentence.
// The first sentence also opens the worked argument.
const lessons = {
  B2: {
    1: {
      question: "Wie lässt sich im Alltag Müll vermeiden?",
      points: [
        ["Mehrweg nutzen", "use reusables", "Ich würde häufiger Mehrwegbecher benutzen."],
        ["Reparaturen", "repairs", "Ein kaputter Reißverschluss ist kein Grund, die ganze Tasche wegzuwerfen."],
        ["Einkaufsplanung", "shopping plans", "Mit einer Liste kaufe ich nur das, was ich brauche."],
        ["Rückgabe", "returns", "Mehrweg funktioniert besser, wenn viele Läden die Becher zurücknehmen."],
      ],
      development: [
        "So landet nach dem Kaffee weniger Müll im Abfalleimer.",
        "In der Mensa könnte man einen Becher ausleihen und ihn am nächsten Tag zurückgeben.",
      ],
    },
    2: {
      question: "Wie können wir mehr Wertstoffe wiederverwenden?",
      points: [
        ["Mülltrennung", "waste sorting", "Ich finde getrennte Sammelstellen im Haus sinnvoll."],
        ["Verpackungen", "packaging", "Bei einem Joghurtbecher trenne ich den Deckel vom Becher."],
        ["Wiederverwendung", "reuse", "Leere Gläser eignen sich gut für Vorräte."],
        ["Aufklärung", "public information", "Bilder auf den Tonnen helfen auch Menschen mit geringen Sprachkenntnissen."],
      ],
      development: [
        "Wenn der Weg kurz ist, fällt das Sortieren leichter.",
        "In unserem Hof könnten Tonnen für Papier und Glas direkt nebeneinander stehen.",
      ],
    },
    3: {
      question: "Wie können wir weniger Lebensmittel wegwerfen?",
      points: [
        ["Portionsgrößen", "portion sizes", "Restaurants sollten kleinere Portionen anbieten."],
        ["Einkaufszettel", "shopping list", "Vor dem Einkauf prüfe ich, was noch im Kühlschrank liegt."],
        ["Resteverwertung", "using leftovers", "Aus übrigem Reis lässt sich am nächsten Tag eine Gemüsepfanne machen."],
        ["Weitergabe", "sharing", "Bäckereien könnten Brot kurz vor Ladenschluss günstiger verkaufen."],
      ],
      development: [
        "Nicht jeder Gast hat gleich viel Hunger.",
        "In einer Kantine könnte man zuerst eine kleine Portion wählen und bei Bedarf nachholen.",
      ],
    },
    4: {
      question: "Wie lässt sich beim Einkauf Plastik sparen?",
      points: [
        ["Lose Ware", "unpackaged goods", "Ich kaufe Obst am liebsten lose."],
        ["Nachfüllen", "refilling", "Waschmittel könnte man im eigenen Behälter nachfüllen."],
        ["Hygiene", "hygiene", "Bei empfindlichen Lebensmitteln hat die Verpackung auch Vorteile."],
        ["Kosten", "costs", "Plastikfreie Produkte sollten für alle bezahlbar sein."],
      ],
      development: [
        "So kann ich die Menge selbst bestimmen und spare Verpackung.",
        "Für einen Kuchen kaufe ich drei Äpfel statt eines ganzen Beutels.",
      ],
    },
    5: {
      question: "Wann würden mehr Menschen auf Bus und Bahn umsteigen?",
      points: [
        ["Zuverlässigkeit", "reliability", "Busse sollten häufiger und pünktlicher fahren."],
        ["Fahrpreise", "fares", "Ein günstiges Monatsabo entlastet Menschen, die täglich pendeln."],
        ["Anschlüsse", "connections", "Auf dem Land muss der Bus zum Fahrplan der Bahn passen."],
        ["Radwege", "cycle lanes", "Sichere Radwege erleichtern den Weg zum Bahnhof."],
      ],
      development: [
        "Wer zur Arbeit fährt, muss seine Ankunft planen können.",
        "Wenn alle zehn Minuten ein Bus kommt, ist ein verpasster Bus kein großes Problem.",
      ],
    },
    6: {
      question: "Wie können Haushalte Energie sparen?",
      points: [
        ["Stromverbrauch", "electricity use", "Ich würde zuerst den eigenen Stromverbrauch prüfen."],
        ["Beleuchtung", "lighting", "Sparsame Lampen lohnen sich besonders in häufig genutzten Räumen."],
        ["Sonnenenergie", "solar energy", "Solaranlagen auf Mietshäusern könnten auch Mietern zugutekommen."],
        ["Anschaffungskosten", "upfront costs", "Neue Geräte sind für viele Familien zunächst zu teuer."],
      ],
      development: [
        "Dann weiß ich, wo sich eine Änderung wirklich lohnt.",
        "Ein Messgerät zeigt mir, wie viel Strom mein alter Kühlschrank verbraucht.",
      ],
    },
    7: {
      question: "Was macht ein Wohnviertel klimafreundlich?",
      points: [
        ["Schatten", "shade", "Ich wünsche mir mehr Bäume an Haltestellen."],
        ["Dämmung", "insulation", "Gut gedämmte Häuser verlieren im Winter weniger Wärme."],
        ["Kurze Wege", "short journeys", "Liegen Geschäfte in der Nähe, kann man zu Fuß einkaufen."],
        ["Mietkosten", "rent costs", "Nach einer Sanierung müssen die Wohnungen bezahlbar bleiben."],
      ],
      development: [
        "An heißen Tagen ist das Warten in der Sonne unangenehm.",
        "Vor meiner Schule könnte eine Baumreihe den Wartebereich beschatten.",
      ],
    },
    8: {
      question: "Wie bekommen alle Kinder faire Bildungschancen?",
      points: [
        ["Lernmittel", "learning materials", "Schulen sollten Lernmaterial kostenlos verleihen."],
        ["Nachhilfe", "tutoring", "Kostenlose Lerngruppen können teure Nachhilfe ersetzen."],
        ["Schulweg", "journey to school", "Auch Kinder aus kleinen Dörfern brauchen eine gute Busverbindung."],
        ["Lernort", "study space", "Eine offene Bibliothek bietet einen ruhigen Platz für Hausaufgaben."],
      ],
      development: [
        "Nicht alle Eltern können jedes Jahr neue Bücher bezahlen.",
        "Eine Schule könnte gebrauchte Lehrbücher sammeln und an die nächste Klasse weitergeben.",
      ],
    },
    9: {
      question: "Woran sollte eine Schule gute Leistungen erkennen?",
      points: [
        ["Lernfortschritt", "progress", "Ich finde den persönlichen Fortschritt genauso wichtig wie die Note."],
        ["Anwesenheit", "attendance", "Regelmäßiger Unterricht hilft dabei, den Anschluss zu behalten."],
        ["Projektarbeit", "project work", "Bei Projekten zeigen Schüler, wie sie Probleme gemeinsam lösen."],
        ["Rückmeldung", "feedback", "Eine konkrete Rückmeldung erklärt, was noch fehlt."],
      ],
      development: [
        "Eine einzelne Prüfung zeigt nur einen kleinen Teil der Arbeit.",
        "Eine Schülerin kann ihren ersten Aufsatz mit der überarbeiteten Fassung vergleichen.",
      ],
    },
    10: {
      question: "Warum ist der Kindergarten wichtig?",
      points: [
        ["Sprache", "language", "Im Kindergarten lernen Kinder beim Spielen neue Wörter."],
        ["Sozialverhalten", "social skills", "Kinder üben, Spielzeug zu teilen und Streit zu lösen."],
        ["Betreuungszeiten", "childcare hours", "Verlässliche Öffnungszeiten helfen berufstätigen Eltern."],
        ["Zugang", "access", "Auch Familien mit wenig Geld brauchen einen Platz in der Nähe."],
      ],
      development: [
        "Im Spiel können sie die Wörter sofort benutzen.",
        "Im Kaufladen fragen sie nach Preisen und benennen Obstsorten.",
      ],
    },
    11: {
      question: "Wann helfen digitale Medien im Unterricht?",
      points: [
        ["Anschaulichkeit", "visual clarity", "Ein kurzes Video kann ein schwieriges Thema verständlicher machen."],
        ["Ablenkung", "distraction", "Nachrichten auf dem Handy stören die Konzentration."],
        ["Ausstattung", "equipment", "Schulen sollten Geräte für den Unterricht bereitstellen."],
        ["Austausch", "discussion", "Ein Gespräch in der Klasse bleibt für mich wichtig."],
      ],
      development: [
        "Bewegungen sind auf einem Bild oft schwer zu erkennen.",
        "Im Erdkundeunterricht zeigt ein Film, wie ein Vulkan ausbricht.",
      ],
    },
    12: {
      question: "Wie lässt sich ein Studium für mehr Menschen öffnen?",
      points: [
        ["Studiengebühren", "tuition fees", "Ich bin für niedrige Studiengebühren."],
        ["Stipendien", "scholarships", "Ein Stipendium kann die Miete während des Studiums sichern."],
        ["Teilzeitstudium", "part-time study", "Flexible Kurse helfen Studierenden mit Kindern."],
        ["Weiterbildung", "further education", "Auch Berufstätige sollten einzelne Seminare besuchen können."],
      ],
      development: [
        "Hohe Gebühren schrecken Menschen ohne finanzielle Unterstützung ab.",
        "Wer schon die eigene Miete bezahlt, kann sich zusätzliche Gebühren oft kaum leisten.",
      ],
    },
    13: {
      question: "Wo begegnet uns Forschung im Alltag?",
      points: [
        ["Wettervorhersage", "weather forecast", "Ich nutze Forschungsergebnisse schon bei der Tagesplanung."],
        ["Produktprüfung", "product testing", "Tests helfen mir, Geräte vor dem Kauf zu vergleichen."],
        ["Verkehrsplanung", "transport planning", "Zählungen zeigen, wo zusätzliche Busse gebraucht werden."],
        ["Grenzen", "limits", "Auch eine gute Vorhersage kann falsch sein."],
      ],
      development: [
        "Messdaten helfen mir, mich auf das Wetter einzustellen.",
        "Bei starkem Regen nehme ich den Bus statt des Fahrrads.",
      ],
    },
    14: {
      question: "Wie erkennt man verlässliche Informationen?",
      points: [
        ["Originalquelle", "original source", "Ich suche zuerst nach der ursprünglichen Quelle."],
        ["Datum", "date", "Alte Nachrichten können heute einen falschen Eindruck vermitteln."],
        ["Vergleich", "comparison", "Ich prüfe, ob mehrere unabhängige Medien dasselbe berichten."],
        ["Interessen", "interests", "Bei einer Studie möchte ich wissen, wer sie bezahlt hat."],
      ],
      development: [
        "Eine Überschrift lässt oft wichtige Einzelheiten weg.",
        "Bei einer Umfrage schaue ich nach, wer überhaupt befragt wurde.",
      ],
    },
    15: {
      question: "Was hilft gegen hohe Mieten?",
      points: [
        ["Sozialwohnungen", "social housing", "Städte sollten mehr günstige Wohnungen bauen."],
        ["Leerstand", "vacant property", "Leere Bürohäuser lassen sich manchmal in Wohnungen umwandeln."],
        ["Mieterschutz", "tenant protection", "Mieter brauchen Beratung, wenn ihre Miete stark steigt."],
        ["Verkehrsanbindung", "transport links", "Auch günstige Viertel brauchen gute Busverbindungen."],
      ],
      development: [
        "Familien mit niedrigem Einkommen finden auf dem freien Markt oft wenig Auswahl.",
        "Auf einem städtischen Grundstück könnten Wohnungen mit festen Mietgrenzen entstehen.",
      ],
    },
    16: {
      question: "Wo lebt es sich besser, in der Stadt oder auf dem Land?",
      points: [
        ["Nahversorgung", "local services", "Ich würde einen Ort mit Geschäften in der Nähe wählen."],
        ["Ruhe", "peace and quiet", "Auf dem Land genieße ich die Ruhe nach der Arbeit."],
        ["Arbeitsweg", "commute", "Ein langer Arbeitsweg kostet Zeit und Geld."],
        ["Nachbarschaft", "neighbourhood", "Manchmal kennt man in einem kleinen Dorf mehr Nachbarn."],
      ],
      development: [
        "Dann brauche ich für kleine Einkäufe kein Auto.",
        "In meinem Viertel erreiche ich den Markt in fünf Minuten zu Fuß.",
      ],
    },
    17: {
      question: "Was hilft Familien, Beruf und Kinderbetreuung zu verbinden?",
      points: [
        ["Flexible Arbeitszeiten", "flexible hours", "Eltern sollten den Arbeitsbeginn mitbestimmen können."],
        ["Kita-Plätze", "childcare places", "Ohne einen Betreuungsplatz ist der Wiedereinstieg schwierig."],
        ["Aufgabenteilung", "sharing duties", "Beide Eltern können sich beim Abholen abwechseln."],
        ["Notfälle", "emergencies", "Bei Krankheit eines Kindes braucht die Familie kurzfristige Lösungen."],
      ],
      development: [
        "Die Arbeitszeit passt sonst oft nicht zu den Öffnungszeiten der Kita.",
        "Ein Vater könnte nach dem Bringen um neun Uhr anfangen und dafür später aufhören.",
      ],
    },
    18: {
      question: "Wie können Betriebe Fachkräfte gewinnen?",
      points: [
        ["Ausbildung", "vocational training", "Betriebe sollten selbst mehr junge Menschen ausbilden."],
        ["Weiterbildung", "further training", "Kurse helfen dem Team, neue Maschinen zu bedienen."],
        ["Arbeitsbedingungen", "working conditions", "Verlässliche Schichtpläne machen eine Stelle attraktiver."],
        ["Anerkennung", "recognition", "Ausländische Abschlüsse sollten zügig geprüft werden."],
      ],
      development: [
        "Wer im Betrieb lernt, kennt später schon die Abläufe.",
        "Eine Werkstatt könnte nach einem Praktikum einen Ausbildungsplatz anbieten.",
      ],
    },
    19: {
      question: "Welche Regeln brauchen wir im Homeoffice?",
      points: [
        ["Feierabend", "end of work", "Ich finde feste Zeiten für die Erreichbarkeit wichtig."],
        ["Arbeitsplatz", "workspace", "Ein ruhiger Arbeitsplatz erleichtert die Konzentration."],
        ["Teamkontakt", "team contact", "Regelmäßige Treffen verhindern, dass der persönliche Kontakt verloren geht."],
        ["Zeitgewinn", "time saved", "Ohne Arbeitsweg bleibt mehr Zeit für die Familie."],
      ],
      development: [
        "Sonst verschwimmen die Grenzen zwischen Arbeit und Freizeit.",
        "Nach 18 Uhr beantworte ich berufliche Nachrichten erst am nächsten Morgen.",
      ],
    },
    20: {
      question: "Wie privat sollte man in sozialen Medien bleiben?",
      points: [
        ["Zielgruppe", "audience", "Ich entscheide vor jedem Beitrag, wer ihn sehen darf."],
        ["Einwilligung", "consent", "Vor dem Teilen eines Gruppenfotos frage ich alle Beteiligten."],
        ["Selbstbild", "self-image", "Perfekte Bilder zeigen oft nur einen kleinen Teil des Lebens."],
        ["Datenspuren", "digital footprint", "Auch gelöschte Beiträge können als Kopie weiterbestehen."],
      ],
      development: [
        "Nicht jede persönliche Nachricht gehört an die Öffentlichkeit.",
        "Urlaubsbilder teile ich nur mit engen Freunden.",
      ],
    },
    21: {
      question: "Wie dürfen Lernende KI beim Lernen einsetzen?",
      points: [
        ["Übungsfragen", "practice questions", "Ich würde KI zur Prüfungsvorbereitung nutzen."],
        ["Eigenleistung", "independent work", "Den ersten Entwurf schreibe ich selbst."],
        ["Fehlerkontrolle", "error checking", "Antworten vergleiche ich mit dem Lehrbuch."],
        ["Transparenz", "transparency", "Bei einer Hausarbeit sollte ich die verwendeten Hilfsmittel nennen."],
      ],
      development: [
        "Mit zusätzlichen Fragen erkenne ich Lücken in meinem Wissen.",
        "Ich lasse mir fünf Fragen zu einem Lesetext stellen und antworte ohne Hilfe.",
      ],
    },
    22: {
      question: "Wie verändert KI unsere Arbeit?",
      points: [
        ["Routineaufgaben", "routine tasks", "KI kann einfache Aufgaben im Büro übernehmen."],
        ["Neue Fähigkeiten", "new skills", "Mitarbeiter müssen lernen, Ergebnisse kritisch zu prüfen."],
        ["Arbeitsplätze", "jobs", "Manche Tätigkeiten könnten ganz wegfallen."],
        ["Verantwortung", "responsibility", "Über eine Bewerbung sollte am Ende ein Mensch entscheiden."],
      ],
      development: [
        "So bleibt mehr Zeit für persönliche Gespräche.",
        "Ein Programm sortiert Anfragen und das Team berät die Kunden.",
      ],
    },
    23: {
      question: "Wie sollte personalisierte Werbung geregelt werden?",
      points: [
        ["Wahlfreiheit", "freedom of choice", "Ich möchte selbst entscheiden, ob ich persönliche Werbung bekomme."],
        ["Datensammlung", "data collection", "Viele Menschen wissen kaum, welche Daten gesammelt werden."],
        ["Empfehlungen", "recommendations", "Passende Angebote können die Suche erleichtern."],
        ["Kaufdruck", "pressure to buy", "Ständige Angebote verleiten zu unnötigen Käufen."],
      ],
      development: [
        "Meine Interessen gehen nicht jedes Unternehmen etwas an.",
        "Ein Onlineshop könnte eine gut sichtbare Taste zum Ablehnen anbieten.",
      ],
    },
    24: {
      question: "Wann ist eine Videosprechstunde sinnvoll?",
      points: [
        ["Anfahrt", "travel time", "Bei langen Wegen kann ein Videotermin praktisch sein."],
        ["Untersuchung", "examination", "Manche Fragen lassen sich nur vor Ort klären."],
        ["Privatsphäre", "privacy", "Für ein vertrauliches Gespräch braucht man einen ruhigen Raum."],
        ["Technik", "technology", "Eine schlechte Verbindung erschwert die Verständigung."],
      ],
      development: [
        "Wer weit entfernt wohnt, spart sich unter Umständen eine lange Fahrt.",
        "Eine Praxis könnte ein Gespräch über bereits vorliegende Unterlagen per Video anbieten.",
      ],
    },
    25: {
      question: "Wie können Reiseziele mit vielen Gästen umgehen?",
      points: [
        ["Nebensaison", "off-season", "Ich würde Reisen außerhalb der Hauptsaison fördern."],
        ["Nahverkehr", "public transport", "Gästekarten mit Busticket können den Autoverkehr verringern."],
        ["Unterkünfte", "accommodation", "Ferienwohnungen dürfen den Einheimischen nicht den Wohnraum nehmen."],
        ["Lokale Betriebe", "local businesses", "Beim Einkauf auf dem Markt bleibt mehr Geld im Ort."],
      ],
      development: [
        "Dann verteilen sich die Besucher besser über das Jahr.",
        "Ein Museum könnte im November günstigere Eintrittskarten anbieten.",
      ],
    },
    26: {
      question: "Was erleichtert das Ankommen in einem neuen Land?",
      points: [
        ["Sprachpraxis", "language practice", "Gespräche im Alltag helfen beim Sprachenlernen."],
        ["Orientierung", "guidance", "Mehrsprachige Informationen erleichtern die ersten Behördengänge."],
        ["Arbeit", "employment", "Ein Praktikum kann den Einstieg in den Beruf erleichtern."],
        ["Begegnungen", "social contact", "Vereine bringen neue und alte Nachbarn zusammen."],
      ],
      development: [
        "Im Gespräch merkt man sofort, welche Wörter noch fehlen.",
        "Bei einem Sprachtandem üben zwei Nachbarn jede Woche miteinander.",
      ],
    },
    27: {
      question: "Wie lässt sich Diskriminierung im Alltag abbauen?",
      points: [
        ["Faire Auswahl", "fair selection", "Bei Bewerbungen sollten für alle dieselben Kriterien gelten."],
        ["Barrierefreiheit", "accessibility", "Ein Aufzug ermöglicht mehr Menschen den Zugang."],
        ["Zivilcourage", "civic courage", "Bei einer abwertenden Bemerkung kann ich widersprechen."],
        ["Beratung", "support", "Betroffene brauchen eine vertrauliche Anlaufstelle."],
      ],
      development: [
        "Persönliche Vorurteile beeinflussen sonst die Entscheidung.",
        "Im Vorstellungsgespräch könnten alle dieselben fachlichen Fragen beantworten.",
      ],
    },
    28: {
      question: "Wie kann gesellschaftlicher Wandel allen zugutekommen?",
      points: [
        ["Mitbestimmung", "participation", "Bei Veränderungen sollten die Betroffenen mitentscheiden."],
        ["Bildung", "education", "Neue Aufgaben erfordern passende Lernangebote."],
        ["Kosten", "costs", "Veränderungen dürfen Menschen mit wenig Geld nicht ausschließen."],
        ["Zusammenhalt", "solidarity", "Gemeinsame Projekte stärken den Kontakt zwischen Generationen."],
      ],
      development: [
        "Menschen vor Ort kennen Probleme, die bei der Planung leicht übersehen werden.",
        "Vor einer neuen Buslinie könnte die Stadt Pendler und Schüler nach ihren Wegen fragen.",
      ],
    },
  },
  C1: {
    1: {
      points: [
        ["Etappenziele", "milestones", "Ein Lernziel sollte anhand einer konkreten Leistung überprüfbar sein."],
        ["Zeitpuffer", "spare time", "Ein freier Abend pro Woche fängt unerwartete Verzögerungen auf."],
        ["Fehleranalyse", "error analysis", "Wiederkehrende Fehler verraten, welche Übungen sich lohnen."],
        ["Anpassung", "adjustment", "Bei Zeitdruck würde ich den Umfang reduzieren, die Routine aber beibehalten."],
      ],
      development: [
        "Die reine Lernzeit sagt wenig darüber aus, was man tatsächlich beherrscht.",
        "Wer jeden Freitag denselben Vorgang frei erklärt, kann die Aufnahmen vergleichen.",
        "Dadurch wird hörbar, ob die Erklärung präziser und flüssiger geworden ist.",
      ],
    },
    2: {
      points: [
        ["Mehrfachzugehörigkeit", "multiple identities", "Ein Mensch kann sich mehreren Kulturen zugleich zugehörig fühlen."],
        ["Familiensprache", "family language", "Die Sprache der Großeltern kann Erinnerungen wachhalten, die im Alltag kaum Raum finden."],
        ["Ortswechsel", "relocation", "Ein Umzug verändert, welche Gewohnheiten uns selbstverständlich erscheinen."],
        ["Zuschreibungen", "stereotyping", "Wer Herkunft mit Haltung gleichsetzt, übersieht individuelle Erfahrungen."],
      ],
      development: [
        "Zugehörigkeit entsteht auch durch Beziehungen, die wir an unterschiedlichen Orten pflegen.",
        "Eine Studentin aus Accra kann in Wien einen Chor leiten und zugleich zu Hause ein Familienfest mitorganisieren.",
        "Eine einzige nationale Bezeichnung würde beiden Erfahrungen kaum gerecht.",
      ],
    },
    3: {
      points: [
        ["Quellenprüfung", "source checking", "Redaktionen sollten ihre Belege möglichst offenlegen."],
        ["Reichweite", "reach", "Plattformen können besonders aufsehenerregende Meldungen stärker verbreiten."],
        ["Korrekturen", "corrections", "Eine Richtigstellung sollte ebenso sichtbar sein wie die ursprüngliche Meldung."],
        ["Medienkompetenz", "media literacy", "Leser sollten zwischen einer Beobachtung und ihrer Deutung unterscheiden."],
      ],
      development: [
        "Ohne Einblick in die Quelle lässt sich eine zugespitzte Aussage schwer beurteilen.",
        "Berichtet eine Zeitung über steigende Mieten, könnte sie die zugrunde liegende Statistik verlinken.",
        "So ließe sich prüfen, ob die Zahlen die ganze Stadt oder nur einzelne Viertel betreffen.",
      ],
    },
    4: {
      points: [
        ["Zuständigkeiten", "responsibilities", "Ein Team sollte früh klären, wer welche Entscheidung trifft."],
        ["Arbeitslast", "workload", "Auch unsichtbare Aufgaben wie die Einarbeitung neuer Kollegen kosten Zeit."],
        ["Konfliktgespräch", "conflict discussion", "Kritik lässt sich leichter annehmen, wenn sie sich auf ein konkretes Verhalten bezieht."],
        ["Vertrauen", "trust", "Ein offener Umgang mit Fehlern erleichtert es, rechtzeitig um Hilfe zu bitten."],
      ],
      development: [
        "Unklare Befugnisse führen leicht dazu, dass alle aufeinander warten.",
        "Bei einer Kundenanfrage kann eine Person die Antwort entwerfen und eine zweite sie freigeben.",
        "Damit bleibt die Verantwortung auch dann nachvollziehbar, wenn die Antwort verspätet eintrifft.",
      ],
    },
    5: {
      points: [
        ["Lernzeit", "time for training", "Arbeitgeber sollten für notwendige Fortbildungen Arbeitszeit einplanen."],
        ["Eigeninitiative", "personal initiative", "Beschäftigte können frühzeitig benennen, welche Kenntnisse ihnen fehlen."],
        ["Praxistransfer", "applying skills", "Neu erworbenes Wissen verfestigt sich, wenn es zeitnah zum Einsatz kommt."],
        ["Bindung", "retention", "Entwicklungsmöglichkeiten können Fachkräfte zum Bleiben bewegen."],
      ],
      development: [
        "Wer Angehörige betreut, kann Abendkurse oft nur schwer besuchen.",
        "Ein Betrieb könnte vor der Einführung einer Software zwei bezahlte Übungsstunden pro Woche anbieten.",
        "Davon würden auch Beschäftigte profitieren, die außerhalb der Arbeitszeit wenig Spielraum haben.",
      ],
    },
    6: {
      points: [
        ["Arbeitsbedingungen", "working conditions", "Prävention sollte bereits bei der Gestaltung des Arbeitsalltags ansetzen."],
        ["Eigenverantwortung", "personal responsibility", "Individuelle Vorsätze setzen voraus, dass man sie im Alltag umsetzen kann."],
        ["Zugänglichkeit", "access", "Hohe Teilnahmegebühren können ausgerechnet Haushalte mit wenig Geld ausschließen."],
        ["Anreize", "incentives", "Freiwillige Angebote respektieren unterschiedliche Lebensumstände."],
      ],
      development: [
        "Wer seine Pausen kaum planen kann, hat wenig Einfluss auf den Tagesablauf.",
        "Ein Schichtbetrieb könnte feste Übergabezeiten und eine verlässliche Pausenvertretung einführen.",
        "Damit ließen sich Erholungsphasen tatsächlich einhalten, auch wenn viel zu tun ist.",
      ],
    },
    7: {
      points: [
        ["Bahnverbindungen", "rail connections", "Attraktive Bahnverbindungen könnten Kurzstreckenflüge teilweise ersetzen."],
        ["Reisekosten", "travel costs", "Steigende Preise schränken die Reisemöglichkeiten einkommensschwacher Haushalte besonders ein."],
        ["Besucherlenkung", "visitor management", "Zeitfenster können überfüllte Sehenswürdigkeiten entlasten."],
        ["Lokale Wertschöpfung", "local economic benefit", "Bei familiengeführten Unterkünften bleibt ein größerer Teil der Einnahmen in der Region."],
      ],
      development: [
        "Für viele Reisende zählt die gesamte Reisezeit einschließlich der Umstiege.",
        "Ein Nachtzug könnte zwei Großstädte ohne zusätzlichen Urlaubstag verbinden.",
        "Eine solche Alternative wäre allerdings nur dann breit zugänglich, wenn auch günstige Plätze verfügbar wären.",
      ],
    },
    8: {
      points: [
        ["Leerstand nutzen", "repurpose vacant buildings", "Städte sollten den Umbau leer stehender Büros zu Wohnungen fördern."],
        ["Mietpreisbindung", "rent restrictions", "Öffentliche Zuschüsse könnten an langfristig bezahlbare Mieten geknüpft werden."],
        ["Grünflächen", "green spaces", "Wer jeden Innenhof bebaut, nimmt dem Viertel wichtige Erholungsräume."],
        ["Verdrängung", "displacement", "Steigen nach einer Aufwertung die Mieten, müssen bisherige Bewohner womöglich wegziehen."],
      ],
      development: [
        "So könnte zusätzlicher Wohnraum entstehen, ohne weitere Grünflächen zu versiegeln.",
        "Ein ehemaliges Verwaltungsgebäude am Bahnhof ließe sich etwa zu kleinen Mietwohnungen umbauen.",
        "Ob davon auch Menschen mit geringem Einkommen profitieren, hängt allerdings von der späteren Miethöhe ab.",
      ],
    },
    9: {
      points: [
        ["Kennzeichnung", "disclosure", "Bezahlte Empfehlungen sollten auf den ersten Blick erkennbar sein."],
        ["Kaufdruck", "pressure to buy", "Künstliche Verknappung erschwert es, Angebote in Ruhe zu vergleichen."],
        ["Zielgruppen", "target groups", "Bei Werbung für Kinder ist besondere Zurückhaltung geboten."],
        ["Verbraucherschutz", "consumer protection", "Verständliche Preisangaben erleichtern eine selbstbestimmte Entscheidung."],
      ],
      development: [
        "Persönliche Erfahrungsberichte wirken oft glaubwürdiger als klassische Anzeigen.",
        "Erhält eine Reisebloggerin eine kostenlose Übernachtung, könnte sie das zu Beginn ihres Beitrags erwähnen.",
        "Ihr Publikum könnte die Empfehlung dann unter Berücksichtigung dieses Vorteils einordnen.",
      ],
    },
    10: {
      points: [
        ["Sprachzugang", "language access", "Integrationsangebote sollten sich an den Lebensumständen der Teilnehmenden orientieren."],
        ["Eigeninitiative", "personal initiative", "Wer Kontakte vor Ort knüpft, kann seine Sprachkenntnisse unmittelbar anwenden."],
        ["Öffnung der Vereine", "inclusive clubs", "Vereine können den Einstieg durch persönliche Ansprechpartner erleichtern."],
        ["Vorurteile", "prejudice", "Auch gute Sprachkenntnisse schützen nicht vor Benachteiligung."],
      ],
      development: [
        "Ein kostenloser Kurs bleibt unerreichbar, wenn er stets während der Arbeitszeit stattfindet.",
        "Eine Gemeinde könnte denselben Kurs vormittags und abends anbieten.",
        "Dadurch könnten auch Beschäftigte im Schichtdienst regelmäßig teilnehmen.",
      ],
    },
    11: {
      points: [
        ["Verlässlichkeit", "reliability", "Öffentliche Grundversorgung sollte auf dauerhaft finanzierten Stellen beruhen."],
        ["Gestaltungsspielraum", "autonomy", "Freiwillige bringen eigene Ideen ein, wenn sie das Projekt mitgestalten dürfen."],
        ["Überlastung", "overload", "Wer ständig einspringen muss, verliert womöglich die Freude am Engagement."],
        ["Anerkennung", "recognition", "Die Erstattung von Fahrtkosten erleichtert Menschen mit wenig Geld die Teilnahme."],
      ],
      development: [
        "Ehrenamtliche müssen ihr Engagement aus persönlichen Gründen unterbrechen können.",
        "Eine Bibliothek könnte feste Öffnungszeiten mit Fachpersonal sichern und zusätzlich freiwillige Lesepaten einsetzen.",
        "So bliebe die Ausleihe auch dann möglich, wenn eine Lesepatin kurzfristig ausfällt.",
      ],
    },
    12: {
      points: [
        ["Eintrittspreise", "admission fees", "Öffentlich geförderte Kultur sollte auch mit kleinem Budget zugänglich sein."],
        ["Erreichbarkeit", "accessibility", "Ein günstiges Konzert nützt wenig, wenn danach kein Bus mehr fährt."],
        ["Kulturelle Vielfalt", "cultural diversity", "Ein vielfältiges Programm spricht Menschen mit unterschiedlichen Erfahrungen an."],
        ["Finanzierung", "funding", "Dauerhafte Preisnachlässe erfordern einen verlässlichen finanziellen Ausgleich."],
      ],
      development: [
        "Für Familien summieren sich selbst moderate Eintrittspreise schnell.",
        "Ein Stadttheater könnte unverkaufte Plätze kurz vor Beginn vergünstigt anbieten.",
        "So ließe sich der Zuschauerkreis erweitern, ohne sämtliche Karten günstiger abzugeben.",
      ],
    },
    13: {
      points: [
        ["Erstsprachen", "first languages", "Schulen sollten vorhandene Sprachkenntnisse beim Lernen gezielt nutzen."],
        ["Sprachwechsel", "language switching", "Je nach Gesprächspartner die Sprache zu wechseln, verlangt ein feines Gespür für Situationen."],
        ["Bildungssprache", "academic language", "Alltagssicherheit allein reicht für komplexe Fachtexte häufig nicht aus."],
        ["Wertschätzung", "recognition", "Die Anerkennung aller Familiensprachen stärkt das Zugehörigkeitsgefühl."],
      ],
      development: [
        "Wer ein Konzept bereits versteht, kann sich stärker auf die neue Fachsprache konzentrieren.",
        "Eine Schülerin könnte einen Versuch zunächst auf Kiswahili erklären und anschließend auf Deutsch zusammenfassen.",
        "Dabei würde sichtbar, ob ihr Sachwissen oder lediglich ein deutscher Fachbegriff fehlt.",
      ],
    },
    14: {
      points: [
        ["Pilotprojekte", "pilot projects", "Bei unsicheren Folgen empfiehlt sich eine zeitlich begrenzte Erprobung."],
        ["Nutzenverteilung", "distribution of benefits", "Es ist zu prüfen, wer von einer Neuerung profitiert und wer die Risiken trägt."],
        ["Aufsicht", "oversight", "Unabhängige Stellen sollten unerwünschte Folgen untersuchen können."],
        ["Umkehrbarkeit", "reversibility", "Je schwerer eine Entscheidung rückgängig zu machen ist, desto sorgfältiger sollte sie geprüft werden."],
      ],
      development: [
        "In kleinem Rahmen lassen sich unerwartete Auswirkungen früher erkennen.",
        "Eine Stadt könnte eine intelligente Ampelsteuerung zunächst an einer einzigen Kreuzung testen.",
        "Verlängern sich die Wartezeiten für Fußgänger erheblich, ließe sich das System vor einer Ausweitung anpassen.",
      ],
    },
    15: {
      points: [
        ["Bildungsurlaub", "study leave", "Lebenslanges Lernen setzt einen verlässlichen Anspruch auf Lernzeit voraus."],
        ["Kursgebühren", "course fees", "Gestaffelte Gebühren könnten finanzielle Hürden senken."],
        ["Lernberatung", "learning guidance", "Eine unabhängige Beratung erleichtert die Auswahl geeigneter Angebote."],
        ["Teilhabe", "inclusion", "Barrierefreie Materialien ermöglichen eine selbstständigere Teilnahme."],
      ],
      development: [
        "Gerade Beschäftigte mit wechselnden Arbeitszeiten können langfristige Kurse schwer einplanen.",
        "Ein Weiterbildungszentrum könnte denselben Abschluss in einzeln buchbare Module gliedern.",
        "So müsste eine vorübergehende Unterbrechung nicht zum Abbruch der gesamten Weiterbildung führen.",
      ],
    },
    16: {
      points: [
        ["Analoge Alternativen", "offline alternatives", "Unverzichtbare Dienstleistungen sollten auch ohne Smartphone zugänglich bleiben."],
        ["Zeitgewinn", "time savings", "Online-Buchungen ersparen vielen Menschen lange Warteschlangen."],
        ["Abhängigkeit", "dependence", "Bei einem technischen Ausfall kann ein rein digitales Angebot vollständig ausfallen."],
        ["Datensparsamkeit", "data minimisation", "Für einen einfachen Fahrkartenkauf sollte kein umfassendes Nutzerprofil nötig sein."],
      ],
      development: [
        "Wer kein aktuelles Gerät besitzt, wäre sonst von alltäglichen Angeboten ausgeschlossen.",
        "Ein Verkehrsunternehmen könnte neben der App weiterhin Fahrkartenautomaten betreiben.",
        "Damit bliebe der Zugang zum Nahverkehr unabhängig vom Besitz eines Smartphones.",
      ],
    },
    17: {
      points: [
        ["Herstellerpflichten", "manufacturer responsibilities", "Umweltverantwortung beginnt bereits bei der Produktgestaltung."],
        ["Konsumverhalten", "consumer habits", "Wer Geräte länger nutzt, kann die Nachfrage nach Neuprodukten senken."],
        ["Infrastruktur", "infrastructure", "Ohne verlässliche Sammelstellen bleibt fachgerechtes Recycling schwierig."],
        ["Artenschutz", "biodiversity protection", "Bei Bauprojekten sollten zusammenhängende Lebensräume erhalten bleiben."],
      ],
      development: [
        "Verbraucher können ein Gerät nur reparieren lassen, wenn passende Ersatzteile erhältlich sind.",
        "Ein Hersteller könnte Akkus so einbauen, dass eine Werkstatt sie einzeln austauschen kann.",
        "Dadurch müsste wegen eines verschlissenen Akkus kein funktionsfähiges Gerät entsorgt werden.",
      ],
    },
    18: {
      points: [
        ["Begegnungsräume", "shared spaces", "Öffentliche Treffpunkte können den Zusammenhalt im Viertel fördern."],
        ["Verteilungsgerechtigkeit", "fair distribution", "Als unfair empfundene Entscheidungen untergraben das Vertrauen in Institutionen."],
        ["Streitkultur", "constructive disagreement", "Unterschiedliche Positionen lassen sich aushalten, wenn alle zu Wort kommen."],
        ["Ausgrenzung", "exclusion", "Hohe Mitgliedsbeiträge können soziale Gruppen voneinander trennen."],
      ],
      development: [
        "Viele Menschen begegnen außerhalb ihres eigenen Umfelds nur selten anderen Lebensrealitäten.",
        "In einer offenen Nachbarschaftswerkstatt könnten Jugendliche und Rentner gemeinsam Fahrräder reparieren.",
        "Aus regelmäßiger Zusammenarbeit kann Vertrauen entstehen, selbst wenn politische Ansichten auseinandergehen.",
      ],
    },
    19: {
      points: [
        ["Umschulung", "retraining", "Betriebe sollten Qualifizierung vor der Einführung neuer Technik anbieten."],
        ["Aufgabenwandel", "changing roles", "Automatisierung verändert häufig einzelne Tätigkeiten innerhalb eines Berufs."],
        ["Mitbestimmung", "employee participation", "Beschäftigte erkennen Schwachstellen, die der Geschäftsleitung entgehen können."],
        ["Produktivitätsgewinn", "productivity gains", "Über die Verteilung eingesparter Arbeitszeit sollte offen verhandelt werden."],
      ],
      development: [
        "Wer erst nach dem Wegfall der bisherigen Aufgabe geschult wird, hat kaum Zeit zur Neuorientierung.",
        "Ein Lager könnte Mitarbeiter frühzeitig in die Überwachung automatischer Sortieranlagen einweisen.",
        "So ließe sich vorhandene Berufserfahrung in einer neuen Funktion weiterverwenden.",
      ],
    },
    20: {
      points: [
        ["Versorgungslücken", "gaps in care", "Telemedizin kann den Zugang zu Beratung in ländlichen Regionen erleichtern."],
        ["Datenschutz", "data protection", "Bei sensiblen Daten muss klar sein, wer darauf zugreifen darf."],
        ["Grenzen der Ferndiagnose", "limits of remote assessment", "Nicht jede Fragestellung lässt sich per Video zuverlässig klären."],
        ["Persönliche Betreuung", "personal care", "Die Wahl zwischen digitalen und persönlichen Terminen sollte erhalten bleiben."],
      ],
      development: [
        "Lange Anfahrtswege erschweren besonders Menschen mit eingeschränkter Mobilität die Teilnahme.",
        "Eine Praxis könnte ein bereits vereinbartes Nachgespräch per Video anbieten.",
        "Dadurch entfiele die Anreise, sofern für das Gespräch keine Untersuchung vor Ort erforderlich ist.",
      ],
    },
    21: {
      points: [
        ["Anerkennung von Abschlüssen", "recognition of qualifications", "Transparente Anerkennungsverfahren erleichtern den beruflichen Einstieg."],
        ["Fachsprache", "professional language", "Berufsbezogene Sprachkurse verbinden Wortschatz mit konkreten Arbeitssituationen."],
        ["Diskriminierung", "discrimination", "Ein ausländisch klingender Name darf die Auswahl nicht beeinflussen."],
        ["Netzwerke", "networks", "Mentoren können Kontakte zu potenziellen Arbeitgebern vermitteln."],
      ],
      development: [
        "Ohne klare Anforderungen wissen Bewerber oft nicht, welche Nachweise ihnen noch fehlen.",
        "Eine Ingenieurin könnte eine Übersicht erhalten, welche Module sie ergänzen muss.",
        "Sie könnte dann gezielt fehlende Kenntnisse erwerben, statt ihre gesamte Ausbildung zu wiederholen.",
      ],
    },
    22: {
      points: [
        ["Bürgerbeteiligung", "citizen participation", "Bürger sollten bereits vor der endgültigen Planung einbezogen werden."],
        ["Repräsentation", "representation", "In öffentlichen Sitzungen kommen oft dieselben Gruppen zu Wort."],
        ["Pressefreiheit", "freedom of the press", "Unabhängige Berichterstattung macht politische Entscheidungen überprüfbar."],
        ["Rückmeldung", "feedback", "Die Verwaltung sollte begründen, welche Vorschläge sie übernimmt."],
      ],
      development: [
        "Eine Anhörung verliert ihren Sinn, wenn das Ergebnis bereits feststeht.",
        "Vor der Umgestaltung eines Platzes könnte die Stadt mehrere Entwürfe zur Diskussion stellen.",
        "Anwohner könnten dadurch noch Einfluss auf die Verteilung von Spiel- und Parkflächen nehmen.",
      ],
    },
    23: {
      points: [
        ["Erreichbarkeit", "availability", "Betriebe sollten verbindliche Grenzen für die Erreichbarkeit vereinbaren."],
        ["Arbeitszeitmodelle", "work schedules", "Flexible Zeiten helfen nur, wenn die Arbeitsmenge zu bewältigen ist."],
        ["Homeoffice", "remote work", "Der eingesparte Arbeitsweg kann mehr Zeit für die Familie schaffen."],
        ["Vertretung", "cover", "Verlässliche Übergaben entlasten Beschäftigte während ihres Urlaubs."],
      ],
      development: [
        "Schon die Erwartung einer möglichen Nachricht kann die Erholung beeinträchtigen.",
        "Ein Team könnte vereinbaren, dass abends nur der Bereitschaftsdienst auf dringende Anfragen reagiert.",
        "Die übrigen Beschäftigten könnten abschalten, ohne wichtige Anliegen zu übersehen.",
      ],
    },
    24: {
      points: [
        ["Taktung", "service frequency", "Ein dichter Fahrplan kann den Umstieg auf öffentliche Verkehrsmittel erleichtern."],
        ["Finanzierung", "funding", "Günstige Fahrpreise allein sichern noch keinen verlässlichen Betrieb."],
        ["Ländlicher Raum", "rural areas", "Rufbusse könnten dünn besiedelte Orte an Bahnhöfe anbinden."],
        ["Flächenverteilung", "street space", "Breitere Radwege erfordern häufig den Verzicht auf einzelne Parkplätze."],
      ],
      development: [
        "Lange Wartezeiten machen selbst kurze Fahrten schwer planbar.",
        "Würde ein Bus nach Schichtende alle fünfzehn Minuten fahren, wären Beschäftigte weniger auf das Auto angewiesen.",
        "Ein solcher Ausbau könnte den Verkehr entlasten, sofern die Anschlüsse ebenfalls stimmen.",
      ],
    },
    25: {
      points: [
        ["Unabhängige Prüfung", "independent review", "Forschungsprojekte mit erheblichen Risiken sollten unabhängig geprüft werden."],
        ["Forschungsfreiheit", "freedom of research", "Unbequeme Ergebnisse müssen veröffentlicht werden können."],
        ["Nachvollziehbarkeit", "transparency", "Offengelegte Methoden erleichtern die kritische Bewertung von Ergebnissen."],
        ["Interessenkonflikte", "conflicts of interest", "Geldgeber sollten keinen Einfluss auf die Darstellung der Ergebnisse nehmen."],
      ],
      development: [
        "Wer viel Zeit in ein Projekt investiert hat, unterschätzt möglicherweise dessen Schwächen.",
        "Ein Ethikgremium könnte vor einer Befragung prüfen, ob die Teilnehmer verständlich informiert werden.",
        "Dadurch ließen sich ihre Rechte schützen, ohne die Forschungsfrage vorzugeben.",
      ],
    },
    26: {
      points: [
        ["Reparierbarkeit", "repairability", "Langlebige Produkte setzen bezahlbare Reparaturen voraus."],
        ["Anschaffungspreis", "purchase price", "Ein langlebiges Gerät kann trotz niedriger Folgekosten zunächst zu teuer sein."],
        ["Lieferketten", "supply chains", "Überprüfbare Angaben zur Herkunft erleichtern bewusste Kaufentscheidungen."],
        ["Rücknahme", "take-back schemes", "Händler könnten gebrauchte Geräte zur Aufarbeitung zurücknehmen."],
      ],
      development: [
        "Kostet eine Reparatur fast so viel wie ein Neukauf, entscheiden sich viele für ein neues Gerät.",
        "Ein Hersteller könnte Ersatzteile einzeln anbieten und Reparaturanleitungen veröffentlichen.",
        "Defekte Bauteile ließen sich dann ersetzen, während die übrigen Komponenten weitergenutzt würden.",
      ],
    },
    27: {
      points: [
        ["Barrierefreiheit", "accessibility", "Digitale Anträge sollten mit unterschiedlichen Hilfsmitteln bedienbar sein."],
        ["Datensicherheit", "data security", "Ein sicherer Identitätsnachweis muss auch für ungeübte Nutzer verständlich sein."],
        ["Zeitersparnis", "time savings", "Online-Verfahren können Berufstätigen einen Behördengang ersparen."],
        ["Persönliche Beratung", "in-person support", "Bei komplizierten Anträgen bleibt eine erreichbare Ansprechperson wichtig."],
      ],
      development: [
        "Ein schlecht beschriftetes Formular schließt Menschen aus, die auf Vorlesesoftware angewiesen sind.",
        "Die Behörde könnte jedes Eingabefeld mit einer eindeutigen Bezeichnung versehen.",
        "Damit könnten mehr Menschen ihre Anträge selbstständig und vertraulich ausfüllen.",
      ],
    },
    28: {
      points: [
        ["Generationengerechtigkeit", "intergenerational fairness", "Die Kosten des demografischen Wandels sollten auf mehrere Gruppen verteilt werden."],
        ["Pflegekräfte", "care workers", "Bessere Arbeitsbedingungen könnten erfahrene Pflegekräfte im Beruf halten."],
        ["Erwerbsbeteiligung", "labour force participation", "Flexible Übergänge ermöglichen es manchen Älteren, länger berufstätig zu bleiben."],
        ["Belastungsgrenzen", "limits on workload", "Körperlich anstrengende Berufe erfordern andere Lösungen als Bürotätigkeiten."],
      ],
      development: [
        "Ein einheitlich höheres Rentenalter trifft Beschäftigte je nach Beruf sehr unterschiedlich.",
        "Eine Pflegekraft könnte ihre Arbeitszeit schrittweise reduzieren und jüngere Kollegen einarbeiten.",
        "So bliebe ihr Fachwissen erhalten, während die körperliche Belastung abnähme.",
      ],
    },
  },
};

export function getSpeakingLesson(level, day) {
  const item = lessons[level]?.[Number(day)];
  if (!item) return null;
  return {
    question: level === "C1" ? getC1ContentProfile(day).question : item.question,
    points: item.points,
    argument: [item.points[0][2], ...item.development],
  };
}
