// Each row is keyed by the published lesson day. The first response is the
// suggested move. The game varies its position and lets learners try again.
export const A2_SCENARIOS = {
  1: ["Ein neuer Kollege", "Beim ersten Treffen erzählt Leon, dass er neu in der Stadt ist. Halte das Gespräch in Gang.", "Wie gefällt dir die Stadt bisher?", "Du musst mir deine Adresse sagen.", "Eine offene Frage lädt Leon zum Erzählen ein."],
  2: ["Wen sucht die Gruppe?", "Die gesuchte Person trägt eine Brille und hat lockige Haare. Was meldest du?", "Sie hat lockige Haare und trägt eine Brille.", "Sie trägt einen großen Hut.", "Beschreibe die erkennbaren Merkmale."],
  3: ["Der passende Rucksack", "Rucksack A kostet 25 Euro, B kostet 40 Euro. Was sagst du?", "A ist günstiger als B.", "A ist genauso teuer wie B.", "Mit „als“ vergleichst du zwei unterschiedliche Preise."],
  4: ["Treffpunkt im Regen", "Der Park ist zu nass. Schlage einen neuen Treffpunkt und eine Uhrzeit vor.", "Treffen wir uns um drei im Café?", "Ich war gestern im Park.", "Ort und Zeit machen deinen Vorschlag klar."],
  5: ["Der freie Samstag", "Mina möchte sich bewegen, aber es regnet. Was könnt ihr vorschlagen?", "Wollen wir in die Kletterhalle gehen?", "Wir könnten auf der nassen Wiese grillen.", "Die Halle passt zu Minas Wunsch und zum Wetter."],
  6: ["Ein Regal zieht ein", "Die Wand neben dem Sofa ist frei. Wo steht das Regal nach dem Umzug?", "Das Regal steht neben dem Sofa.", "Das Sofa steht in dem Regal.", "„Neben dem Sofa“ beschreibt den festen Standort."],
  7: ["Wohnungsdetektiv", "Die Anzeige nennt nur die Zimmerzahl. Das Budget ist knapp. Frage nach der Warmmiete.", "Wie hoch ist die Warmmiete?", "Wie spät fährt der nächste Zug?", "Mit der Warmmiete kannst du den Preis besser einschätzen."],
  8: ["Eine Bestellung retten", "Du hast Suppe bestellt. Der Kellner bringt Salat. Reagiere höflich.", "Entschuldigung, ich hatte die Suppe bestellt.", "Die Rechnung bitte, ich möchte noch bestellen.", "Du nennst das Problem und die richtige Bestellung."],
  9: ["Zimmer mit Frühstück", "Du brauchst ein Zimmer für zwei Nächte und möchtest morgens im Hotel essen.", "Haben Sie ein Zimmer für zwei Nächte? Ist Frühstück dabei?", "Kann ich hier für drei Wochen ein Fahrrad kaufen?", "Eine klare Anfrage nennt Dauer und Wunsch."],
  10: ["Fest als Gast", "Auf einem Fest beginnt ein Tanz, den du nicht kennst. Du möchtest mitmachen.", "Darf ich mitmachen? Können Sie mir die Schritte zeigen?", "Alle müssen jetzt meinen Tanz lernen.", "Du zeigst Interesse und fragst nach den Regeln."],
  11: ["Zug oder Bus?", "Der Bus braucht 40 Minuten und der Zug 20. Du musst in 30 Minuten da sein.", "Ich nehme den Zug, weil er schneller ist.", "Ich nehme den Bus, weil er schneller ist.", "Der Zug erfüllt die Zeitvorgabe. Nach „weil“ steht das Verb am Ende."],
  12: ["Berufswerkstatt", "Du reparierst gern Dinge und interessierst dich für Fahrräder. Welches Praktikum passt?", "Ich möchte in einer Fahrradwerkstatt arbeiten.", "Ich möchte Fahrräder nur im Schaufenster ansehen.", "Verbinde deinen Berufswunsch mit dem, was du gern tust."],
  13: ["Eine Stärke zeigen", "Im Gespräch fragt man: „Warum arbeiten Sie gut im Team?“ Antworte mit einem Beispiel.", "Im letzten Projekt habe ich Aufgaben mit drei Kollegen geplant.", "Das Projekt war im letzten Jahr.", "Ein konkretes Beispiel zeigt die Stärke."],
  14: ["Der nächste Karriereschritt", "Die neue Stelle verlangt Excel. Du möchtest dich darauf vorbereiten.", "Ich möchte einen Excel-Kurs machen.", "Ich möchte meinen Termin vergessen.", "Ein Kurs passt zu der Fähigkeit, die du lernen willst."],
  15: ["Probetraining", "Du möchtest Volleyball testen und hast donnerstags Zeit.", "Gibt es am Donnerstag ein Probetraining?", "Kann man am Montag im See schwimmen?", "Deine Frage passt zu Sport und Termin."],
  16: ["Pause im Kalender", "Markus ist müde und hat nur zwanzig Minuten Pause. Schlage etwas Ruhiges vor.", "Wir könnten einen kurzen Spaziergang machen.", "Wir sollten sofort ein langes Turnier beginnen.", "Ein kurzer Spaziergang passt in die Pause."],
  17: ["In der Apotheke", "Du kaufst ein bekanntes Produkt und möchtest wissen, wie es angewendet wird.", "Können Sie mir erklären, wie ich das anwende?", "Kann ich damit an der Kasse bezahlen?", "Bei Fragen zur Anwendung hilft das Apothekenpersonal."],
  18: ["Die Karte fehlt", "Du hast deine Bankkarte verloren. Was sagst du am Telefon?", "Ich habe meine Karte verloren und möchte sie sperren lassen.", "Ich möchte Eintrittskarten für morgen abholen.", "Nenne das Problem und was die Bank tun soll."],
  19: ["Anprobieren", "Du brauchst heute Schuhe und kennst deine Größe in dieser Marke nicht.", "Ich gehe ins Geschäft und probiere zwei Größen an.", "Ich bestelle ohne Anprobe mit Lieferung nächste Woche.", "Im Laden kannst du Größe und Sitz gleich prüfen."],
  20: ["Der kaputte Reißverschluss", "Eine neue Jacke ist kaputt. Bitte um eine Lösung.", "Der Reißverschluss ist kaputt. Kann ich die Jacke umtauschen?", "Die Jacke gefällt mir. Ich möchte sie verschenken.", "Eine Reklamation beschreibt den Mangel und den gewünschten nächsten Schritt."],
  21: ["Zwei Kalender", "Mia kann nur Samstag. Karim kann Samstag erst ab vier.", "Gehen wir am Samstag um fünf ins Kino?", "Gehen wir am Sonntag früh ins Kino?", "Der Termin passt zu beiden."],
  23: ["Der Arbeitsweg", "Deine Kollegin fragt, wie du bei Regen zur Arbeit kommst.", "Bei Regen fahre ich mit dem Bus zur Arbeit.", "Mein Büro ist blau und hell.", "„Mit dem Bus“ beschreibt das Verkehrsmittel."],
  24: ["Urlaub für zwei", "Ihr wollt wandern, aber das Budget reicht nur für eine einfache Unterkunft.", "Wir buchen eine günstige Pension am Wanderweg.", "Wir buchen das teuerste Resort am Meer.", "Die Pension erfüllt beide Wünsche."],
  25: ["Der vertauschte Tagesplan", "Um sieben stehst du auf, um acht fährst du los. Was kommt zuerst?", "Zuerst stehe ich auf, danach fahre ich los.", "Zuerst fahre ich los, danach stehe ich auf.", "„Zuerst“ und „danach“ bringen den Ablauf in Ordnung."],
  26: ["Gute Nachricht", "Nora lächelt und erzählt, dass sie endlich die Zusage hat. Wie fühlt sie sich?", "Sie ist erleichtert und freut sich.", "Sie ist enttäuscht über die Zusage.", "Die Zusage erklärt, warum Nora erleichtert ist."],
  27: ["Die missverständliche Nachricht", "Im Gruppenchat fehlt der Ort für das Treffen. Kläre ihn freundlich.", "Wo treffen wir uns genau? Ich finde den Ort im Chat nicht.", "Okay, dann komme ich ohne Adresse.", "Eine konkrete Rückfrage verhindert ein Missverständnis."],
  28: ["Ein Plan für morgen", "Du willst nächstes Jahr besser Deutsch sprechen. Mache einen konkreten Plan.", "Ich werde jede Woche mit einer Partnerin üben.", "Letztes Jahr habe ich ein Buch gekauft.", "Die regelmäßige Handlung macht deinen Zukunftsplan konkret."],
};

export const B1_SCENARIOS = {
  1: ["Ein Traum wird ein Plan", "Du würdest gern im Ausland leben, weißt aber noch nicht, wo. Was ist ein realistischer erster Schritt?", "Ich würde zunächst prüfen, wo ich arbeiten und die Sprache lernen könnte.", "Ich würde sofort kündigen und später nachdenken.", "Der Konjunktiv II verbindet den Wunsch mit einem realistischen nächsten Schritt."],
  2: ["Die vergessene Verabredung", "Eine Freundin hat dich ohne Nachricht warten lassen. Sprich das Problem an.", "Ich war enttäuscht, weil ich gewartet habe. Was ist passiert?", "Du bist immer unzuverlässig und hast keine Erklärung.", "Du beschreibst deine Erfahrung und lässt Raum für eine Antwort."],
  3: ["Eine Erfolgsgeschichte erzählen", "Eine Bäckerin hat nach zwei gescheiterten Versuchen eröffnet. Was macht den Wendepunkt deutlich?", "Nachdem der zweite Versuch gescheitert war, änderte sie ihr Konzept.", "Sie ist erfolgreich, weil sie schon immer erfolgreich war.", "Ein konkreter Wendepunkt macht die Geschichte nachvollziehbar."],
  4: ["Miete mit Nebenkosten", "Wohnung A kostet 590 Euro kalt plus 140 Euro. B kostet 700 Euro warm. Dein Limit ist 720 Euro.", "B passt, weil die Warmmiete 700 Euro beträgt.", "A passt, weil nur die Kaltmiete zählt.", "Vergleiche die Gesamtkosten mit deinem Limit."],
  5: ["Besichtigung unter Zeitdruck", "Du bemerkst einen feuchten Fleck an der Wand. Was fragst du bei der Besichtigung?", "Ist der Fleck durch einen Wasserschaden entstanden?", "Kann ich unterschreiben, ohne noch etwas anzusehen?", "Eine konkrete Frage klärt, woher der Fleck kommen könnte."],
  6: ["Stadt oder Land?", "Du brauchst regelmäßig Busverbindungen, möchtest aber möglichst ruhig wohnen.", "Ein ruhiger Stadtrand mit guter Busverbindung wäre ein Kompromiss.", "Nur der lauteste Platz im Zentrum kommt infrage.", "Ein guter Vorschlag berücksichtigt beide Bedürfnisse."],
  7: ["Das Abendessen-Duell", "Ihr habt zwanzig Minuten und möchtet wissen, was im Essen ist.", "Wir kochen eine schnelle Suppe aus Zutaten, die wir kennen.", "Wir bestellen etwas, dessen Zutaten niemand kennt.", "Der Vorschlag erfüllt Zeitvorgabe und Wunsch."],
  8: ["Ein verständlicher Termin", "Beim Arzttermin möchtest du sagen, seit wann du Beschwerden hast.", "Seit drei Tagen habe ich Halsschmerzen.", "Um drei Uhr habe ich gestern vielleicht etwas.", "„Seit drei Tagen“ nennt die Dauer klar."],
  9: ["Feierabend verhandeln", "Dein Team schreibt abends regelmäßig Nachrichten, obwohl wenig davon dringend ist.", "Können wir vereinbaren, dass wir abends nur dringende Fälle melden?", "Wir antworten künftig alle rund um die Uhr.", "Eine gemeinsame Regel setzt Grenzen und berücksichtigt Ausnahmen."],
  10: ["Eine Stunde offline", "Du willst Nachrichten erst nach dem Essen prüfen, musst für wichtige Anrufe aber erreichbar bleiben.", "Ich schalte Chat-Benachrichtigungen stumm und lasse Anrufe zu.", "Ich schalte alles aus und überprüfe jede Minute den Bildschirm.", "Eine gezielte Einstellung erfüllt beide Ziele."],
  11: ["Der Papierbrücken-Plan", "Im Team wollen alle gleichzeitig bauen. Die Brücke hält so nicht.", "Eine Person plant, zwei bauen, und eine testet die Brücke.", "Alle arbeiten am selben Teil ohne Absprache.", "Klare Rollen machen Zusammenarbeit möglich."],
  12: ["Das Wetter dreht", "Auf einer Wanderung zieht ein Gewitter auf. Triff eine Entscheidung und begründe sie.", "Wir kehren um, weil der Weg auf dem Hügel sehr offen ist.", "Wir gehen auf den höchsten Punkt, um einen besseren Ausblick zu haben.", "Eine gute Begründung verbindet die Entscheidung mit dem Risiko."],
  13: ["Kinojury", "Die Handlung war vorhersehbar, aber das Spiel der Hauptdarstellerin überzeugte dich.", "Obwohl die Handlung vorhersehbar war, hat mich die Hauptdarstellerin überzeugt.", "Alles war gut, obwohl alles genauso gut war.", "„Obwohl“ verbindet zwei unterschiedliche Bewertungen."],
  14: ["Lernformat wählen", "Eine Klasse braucht flexible Wiederholung und persönliche Rückfragen.", "Kurze Lernvideos mit einer festen Fragestunde verbinden beide Vorteile.", "Wir streichen jede Möglichkeit, Fragen zu stellen.", "Der Vorschlag verbindet Flexibilität und Austausch."],
  15: ["Ein Team im Homeoffice", "Drei Personen arbeiten zu anderen Zeiten. Entscheidungen gehen in Chats verloren.", "Wir halten Entscheidungen in einem gemeinsamen Protokoll fest.", "Wir rufen uns zu zufälligen Zeiten an und schreiben nichts auf.", "Ein Protokoll ist auch später für alle zugänglich."],
  16: ["Vor dem Prüfungstag", "Am Abend bist du nervös und hast bereits mehrere Stunden gelernt. Plane den Rest des Abends.", "Ich wiederhole kurz meine Stichpunkte und plane Zeit zum Schlafen ein.", "Ich fange sämtliche Themen neu an und bleibe die ganze Nacht wach.", "Eine überschaubare Wiederholung lässt Zeit für Erholung."],
  17: ["Das Feld im Formular", "Im Formular steht „derzeitiger Wohnsitz“. Welche Information gehört hinein?", "Die Adresse, an der ich aktuell wohne.", "Die Adresse eines Ortes, an dem ich Urlaub machen möchte.", "„Derzeitig“ bezieht sich auf die Gegenwart."],
  18: ["Der Weg zum Wunschberuf", "Du willst Erzieherin werden und weißt nicht, welche Voraussetzungen gelten.", "Ich erkundige mich bei einer Fachschule nach den Voraussetzungen.", "Ich warte darauf, dass jemand automatisch einen Platz reserviert.", "Eine Anfrage bei der Fachschule liefert die passenden Informationen."],
  19: ["Ein schwieriges Gespräch", "Man fragt nach einem Fehler bei der Arbeit. Zeige Verantwortung und was du gelernt hast.", "Ich habe eine Frist falsch notiert und nutze seitdem eine gemeinsame Terminliste.", "Ich mache grundsätzlich keine Fehler.", "Ein konkretes Beispiel zeigt, wie du dich verbessert hast."],
  20: ["Ausbildung oder Kurs?", "Dein Ziel ist ein anerkannter Berufsabschluss. Die Kurzschulung bietet nur eine Teilnahmebestätigung.", "Ich prüfe, welche Ausbildung zum anerkannten Abschluss führt.", "Ich gehe davon aus, dass jede Teilnahmebestätigung ein Berufsabschluss ist.", "Teilnahme und Berufsabschluss bezeichnen verschiedene Nachweise."],
  21: ["Eine WG-Vereinbarung", "Eine Person arbeitet nachts und braucht morgens Ruhe. Andere frühstücken laut.", "Wir vereinbaren leise Zeiten und besprechen Ausnahmen gemeinsam.", "Nur eine Person darf die Wohnung nach ihren Regeln nutzen.", "Eine gemeinsame Regel verbindet verschiedene Lebensrhythmen."],
  22: ["Gemeinsam entscheiden", "Dein Partner möchte mehr gemeinsame Zeit, du brauchst aber regelmäßig Zeit für dich.", "Lass uns einen festen gemeinsamen Abend und freie Zeiten einplanen.", "Einer von uns muss seinen Wunsch ganz aufgeben.", "Ein konkreter Vorschlag berücksichtigt beide Bedürfnisse."],
  24: ["Der zweite Lebenslauf einer Jacke", "Eine Jacke hat ein kleines Loch. Was vermeidet Abfall und unnötige Ausgaben?", "Ich lasse das Loch reparieren und trage die Jacke weiter.", "Ich werfe sie weg und kaufe sofort zwei neue.", "Reparieren verlängert die Nutzungsdauer."],
  25: ["Der verdächtige Online-Shop", "Der Preis ist extrem niedrig, und es gibt weder Kontaktadresse noch Rückgabeinformationen.", "Ich prüfe Anbieter und Rückgaberegeln, bevor ich bestelle.", "Ich überweise sofort, weil der Shop Druck macht.", "Fehlende Informationen sind ein Grund, den Anbieter genauer zu prüfen."],
  26: ["Anschluss verpasst", "Dein Zug hatte Verspätung, und du findest deinen Anschluss nicht mehr.", "Mein Anschluss ist weg. Welche Verbindung kann ich stattdessen nehmen?", "Ich fahre mit irgendeinem Zug und sage niemandem Bescheid.", "Eine konkrete Anfrage hilft, eine Alternative zu finden."],
  27: ["Der Abfall am Fluss", "Nach eurem Picknick bleibt Verpackung am Ufer. Du bemerkst es zuerst.", "Ich spreche die Gruppe an und wir nehmen den Abfall mit.", "Ich verschweige es, weil es unangenehm ist.", "Ein unangenehmer Moment lässt sich in eine konkrete Reparatur verwandeln."],
  28: ["Eine Woche anders unterwegs", "Viele kurze Autofahrten lassen sich zu Fuß erledigen. Plane einen Versuch für nächste Woche.", "Ich gehe für kurze Einkäufe zu Fuß und notiere, welche Wege gut funktionieren.", "Ich verspreche, ab morgen nie wieder irgendein Fahrzeug zu benutzen.", "Ein machbarer Versuch zeigt, was sich im Alltag wirklich ändern lässt."],
};

export const B2_SCENARIOS = {
  "1": [
    "Abfalllabor",
    "Die Kantine möchte Abfall reduzieren.",
    "Wir messen Restabfall pro Gast und testen eine konkrete Maßnahme.",
    "Wir zählen nur neue Abfallbehälter.",
    "Eine vergleichbare Messung erfasst die Wirkung."
  ],
  "2": [
    "Kreislaufwerkstatt",
    "Gebrauchte Geräte werden angeliefert.",
    "Reparierbare Geräte werden getrennt und zur Wiederverwendung vorbereitet.",
    "Alle Geräte werden unabhängig vom Zustand entsorgt.",
    "Wiederverwendung hält geeignete Produkte länger im Umlauf."
  ],
  "3": [
    "Lebensmittelrettung",
    "Ein Laden hat regelmäßig überschüssiges Brot.",
    "Je genauer die Nachfrage erfasst wird, desto besser lässt sich die Bestellung planen.",
    "Wir bestellen mehr, damit immer Überschüsse entstehen.",
    "Die Maßnahme setzt bei der Nachfrageplanung an."
  ],
  "4": [
    "Mehrweg-Verhandlung",
    "Ein Fest plant ein Mehrwegsystem.",
    "Wir messen Rückgaben und Restabfall pro Gast.",
    "Wir zählen ausschließlich ausgegebene Becher.",
    "Die Bilanz berücksichtigt tatsächliche Nutzung."
  ],
  "5": [
    "Mobilitätsrat",
    "Ein Stadtteil braucht bessere Verbindungen.",
    "Wir vergleichen Wegezeiten, Zugang und Kosten verschiedener Lösungen.",
    "Wir vergleichen ausschließlich die Höchstgeschwindigkeit.",
    "Die Kriterien erfassen Alltagstauglichkeit."
  ],
  "6": [
    "Energieausschuss",
    "Ein Gemeindezentrum prüft Energiesparmaßnahmen.",
    "Der Verbrauch sollte bei vergleichbarer Nutzung und Witterung gemessen werden.",
    "Wir vergleichen beliebige Monate ohne weitere Angaben.",
    "Die Vergleichsbedingungen sind wichtig."
  ],
  "7": [
    "Grüne Stadtplanung",
    "Ein Stadtteil braucht Wohnraum und Grünflächen.",
    "Wir prüfen ein Konzept, bei dem Wohnkosten und Grünflächen gemeinsam berücksichtigt werden.",
    "Wir bewerten ausschließlich die Zahl neuer Gebäude.",
    "Mehrere Zielkonflikte werden sichtbar."
  ],
  "8": [
    "Bildungszugang",
    "Ein Förderangebot erreicht manche Schüler nicht.",
    "Wir prüfen Zugangshürden, um die Förderung gezielt anzupassen.",
    "Wir zählen nur bereits angemeldete Schüler.",
    "Die Prüfung erfasst auch nicht erreichte Gruppen."
  ],
  "9": [
    "Schulrat",
    "Ein Schüler verpasst wegen Betreuungspflichten Unterricht.",
    "Die Voraussetzungen sollten geklärt und passende Unterstützung geprüft werden.",
    "Die Gründe müssen bei jeder Entscheidung ignoriert werden.",
    "Pflichten und Unterstützung werden zusammen betrachtet."
  ],
  "10": [
    "Betreuungsplan",
    "Eine Kommune möchte Kinderbetreuung ausbauen.",
    "Wir prüfen Personal und Öffnungszeiten, damit die Plätze tatsächlich nutzbar sind.",
    "Wir zählen nur angekündigte Plätze.",
    "Nutzbare Kapazität hängt von mehreren Faktoren ab."
  ],
  "11": [
    "Digitales Klassenzimmer",
    "Ein Kurs möchte digitale und traditionelle Lernformen verbinden.",
    "Wir vergleichen die Anwendung des Wissens in beiden Formaten.",
    "Wir messen nur die Anzahl der Bildschirmstunden.",
    "Die Messung bezieht sich auf das Lernziel."
  ],
  "12": [
    "Studienfinanzierung",
    "Ein Kursangebot ist teuer, bietet aber flexible Teilnahme.",
    "Zwar erleichtert das Format die Teilnahme, jedoch müssen die Kosten berücksichtigt werden.",
    "Hohe Kosten beweisen, dass das Angebot für alle geeignet ist.",
    "Die Abwägung benennt Vorteil und Einschränkung."
  ],
  "13": [
    "Forschung im Alltag",
    "Eine Studie berichtet über eine Beobachtung ohne Kontrollgruppe.",
    "Laut der Studie wurde ein Zusammenhang beobachtet; die Ursache bleibt offen.",
    "Die Beobachtung beweist eine Ursache.",
    "Quellenbezug und Evidenz werden getrennt."
  ],
  "14": [
    "Quellenprüfung",
    "Zwei Beiträge geben widersprüchliche Studienergebnisse wieder.",
    "Wir prüfen die Originalquellen und kennzeichnen unbestätigte Behauptungen.",
    "Wir übernehmen den Beitrag mit mehr Klicks.",
    "Reichweite ist kein Beleg für Verlässlichkeit."
  ],
  "15": [
    "Wohnraumrat",
    "Eine Stadt plant mehr Wohnungen.",
    "Wir vergleichen Angebote anhand von Wohnkosten, Zugang und möglichen Verdrängungseffekten.",
    "Wir messen nur die Höhe neuer Gebäude.",
    "Die Kriterien berücksichtigen soziale Folgen."
  ],
  "16": [
    "Stadt oder Land",
    "Zwei Wohnorte unterscheiden sich in Kosten und Infrastruktur.",
    "Während das Dorf günstiger ist, bietet die Stadt häufigere Verbindungen.",
    "Ein günstiger Wohnort hat automatisch die beste Infrastruktur.",
    "Der Vergleich verwendet unterschiedliche Kriterien."
  ],
  "17": [
    "Familie und Beruf",
    "Eine Familie sucht passende Betreuungszeiten.",
    "Wir vergleichen Öffnungszeiten und Arbeitszeiten, damit die Betreuung nutzbar ist.",
    "Wir wählen allein nach der Farbe des Gebäudes.",
    "Die Entscheidung berücksichtigt zeitliche Bedürfnisse."
  ],
  "18": [
    "Karriere-Verhandlung",
    "Ein Betrieb bietet Weiterbildung oder höheres Einkommen.",
    "Wir prüfen Entwicklungsmöglichkeiten und vereinbaren überprüfbare Ziele.",
    "Wir vergleichen ausschließlich die Monatsgehälter.",
    "Die Bewertung bezieht langfristige Entwicklung ein."
  ],
  "19": [
    "Homeoffice-Regeln",
    "Ein Team arbeitet flexibel, bekommt aber spät Nachrichten.",
    "Wir vereinbaren klare Erreichbarkeitszeiten, um Erholung zu ermöglichen.",
    "Wir verlangen jederzeit sofortige Antworten.",
    "Eine Regel kann Flexibilität und Grenzen verbinden."
  ],
  "20": [
    "Öffentliches Profil",
    "Ein Verein veröffentlicht Informationen über Mitarbeitende.",
    "Wir nutzen freigegebene dienstliche Angaben statt privater Kontaktdaten.",
    "Wir veröffentlichen alle verfügbaren Privatdaten.",
    "Erreichbarkeit erfordert keine unnötige Offenlegung."
  ],
  "21": [
    "KI im Unterricht",
    "Eine Schule testet KI-gestützte Lernhilfe.",
    "Die Ergebnisse sollten überprüft werden, sofern sie in Lernaufgaben verwendet werden.",
    "Jede KI-Antwort gilt ohne Prüfung als korrekt.",
    "Die Bedingung benennt notwendige Kontrolle."
  ],
  "22": [
    "Automatisierung",
    "Ein Betrieb automatisiert einen Teil seiner Abläufe.",
    "Betroffene Beschäftigte sollten bei der Umstellung unterstützt und weitergebildet werden.",
    "Alle Beschäftigten werden unabhängig von ihren Aufgaben ersetzt.",
    "Die Lösung berücksichtigt die Übergangsphase."
  ],
  "23": [
    "Datenschutz und Werbung",
    "Eine Plattform personalisiert Werbung.",
    "Wir prüfen, welche Daten verwendet werden und wie die Nutzung nachvollziehbar gemacht wird.",
    "Personalisierung setzt automatisch unbegrenzte Datennutzung voraus.",
    "Die Analyse unterscheidet Funktion und Datenumfang."
  ],
  "24": [
    "Digitale Gesundheit",
    "Eine fiktive Praxis erprobt digitale Beratung.",
    "Wir prüfen Verständlichkeit, Datenschutz und geeignete Alternativen.",
    "Alle Gespräche werden unabhängig vom Anliegen digital geführt.",
    "Die Maßnahme berücksichtigt unterschiedliche Bedürfnisse."
  ],
  "25": [
    "Tourismusrat",
    "Ein Ort möchte Tourismus und Lebensqualität verbinden.",
    "Wir messen Belastungen und Besucherströme, um Maßnahmen anzupassen.",
    "Wir bewerten Erfolg ausschließlich anhand der Besucherzahl.",
    "Die Bilanz erfasst auch lokale Folgen."
  ],
  "26": [
    "Integration und Sprache",
    "Ein Sprachkurs erreicht Personen mit Betreuungspflichten selten.",
    "Wir prüfen flexible Zeiten und konkrete Zugangshürden.",
    "Wir wiederholen ausschließlich den bisherigen Abendtermin.",
    "Die Maßnahme setzt an einer beobachteten Hürde an."
  ],
  "27": [
    "Faire Auswahl",
    "Ein Team möchte unterschiedliche Berufswege berücksichtigen.",
    "Wir trennen notwendige Fähigkeiten von bloßen Wünschen und nutzen vergleichbare Kriterien.",
    "Wir verlangen grundsätzlich denselben Lebenslauf.",
    "Nachvollziehbare Kriterien ermöglichen fairere Vergleiche."
  ],
  "28": [
    "Argumentationswerkstatt",
    "Eine Maßnahme verspricht Nutzen, verursacht aber Kosten.",
    "Wir wägen Nutzen, Kosten und Bedingungen ab und benennen einen überprüfbaren Vorschlag.",
    "Wir behaupten, jede Maßnahme sei automatisch erfolgreich.",
    "Eine differenzierte Position verbindet Begründung und Einschränkung."
  ]
};

export const C1_SCENARIOS = {
  1: ["Die Lernbilanz", "Dein Lernprotokoll zeigt viel Wiederholung, aber wenig spontanes Sprechen. Welches Ziel kannst du nach vier Wochen überprüfen?", "Zweimal pro Woche erläutere ich spontan ein Beispiel und vergleiche Verständlichkeit und Aufbau.", "Ich erhöhe die Zahl meiner Karteikarten und bewerte allein die Lernzeit.", "Das erste Ziel misst die angestrebte Anwendung statt nur den Aufwand."],
  2: ["Wem gehört die Erzählung?", "Ein Museum zeigt persönliche Erinnerungen an Migration. Wie vermeidest du eine einheitliche Deutung?", "Wir lassen unterschiedliche Beteiligte selbst sprechen und benennen die Auswahl der Stimmen.", "Wir wählen eine Stimme aus und erklären sie zur typischen Erfahrung aller.", "Perspektiven und Auswahl machen eine Darstellung einordnungsfähig."],
  3: ["Die Schlagzeilenredaktion", "Nach einem Bericht stieg eine Kennzahl. Die Daten zeigen keinen Kausalnachweis. Welche Überschrift lässt sich belegen?", "Kennzahl steigt nach Reform. Ursache bleibt offen.", "Reform lässt Kennzahl steigen, bestätigen die Zahlen.", "„Nach“ beschreibt die Reihenfolge. Eine Ursache muss eigens belegt werden."],
  4: ["Das Entscheidungsprotokoll", "Ein Team ist sich nur bei einem Teil eines Vorschlags einig. Wie formulierst du das Ergebnis?", "Wir halten fest, worüber Konsens besteht, und welche Einwände zur offenen Frage bleiben.", "Wir schreiben „einstimmig“, weil niemand die Sitzung verlängern wollte.", "Ein Protokoll kann Übereinstimmung dokumentieren, ohne Dissens zu verschweigen."],
  5: ["Weiterbildung verhandeln", "Dein Arbeitgeber unterstützt Weiterbildung, wenn der Transfer ins Team sichtbar wird. Was schlägst du vor?", "Nach dem Kurs teste ich die Methode im Pilotprojekt und teile Ergebnisse und Grenzen im Team.", "Ich bitte allein um eine Teilnahmebescheinigung für mein Profil.", "Der Vorschlag verbindet Weiterbildung mit nachvollziehbarem Nutzen."],
  6: ["Gesundheitskampagne", "Eine Stadt will Bewegung fördern. In manchen Vierteln fehlen sichere Wege. Welche Ergänzung adressiert den Unterschied?", "Wir verbinden Informationen mit sicheren Wegen und prüfen, welche Gruppen die Angebote nutzen.", "Wir erhöhen allein die Zahl der Plakate, damit die Botschaft überall gleich häufig erscheint.", "Information hilft nur, wenn es eine realistische Möglichkeit gibt, sie umzusetzen."],
  7: ["Reisen mit Folgen", "Eine Region lebt vom Tourismus, doch Stoßzeiten überfordern Verkehr und Infrastruktur.", "Wir verteilen Besucherzeiten und stärken lokale Angebote, während wir Belastung und Einnahmen beobachten.", "Wir begrenzen nur die Werbung, ohne Besucherströme oder lokale Folgen zu messen.", "Die erste Maßnahme berücksichtigt Einkommen und Belastung zugleich."],
  8: ["Der Quartiersrat", "Ein neuer Park könnte die Gegend aufwerten. Anwohner fürchten steigende Mieten und Verdrängung.", "Der Park wird mit Schutzinstrumenten und einem Monitoring der Mietentwicklung geplant.", "Wir beurteilen die Aufwertung ausschließlich anhand höherer Grundstückspreise.", "Eine Folgenabschätzung betrachtet auch die Menschen, die durch Aufwertung unter Druck geraten."],
  9: ["Das Werbeversprechen", "Ein Produkt wird als „fair hergestellt“ beworben. Der Nachweis gilt nur für die Verpackung.", "Der Nachweis bezieht sich auf die Verpackung. Für die Herstellung des Produkts fehlen Belege.", "Mit dem Nachweis darf das gesamte Produkt als fair hergestellt gelten.", "Der Geltungsbereich eines Nachweises begrenzt die zulässige Aussage."],
  10: ["Teilnahme am Kurs", "Ein Integrationskurs meldet volle Anmeldezahlen, aber viele Teilnehmende können die Abschlussberatung nicht nutzen.", "Wir untersuchen die Beratungshürden getrennt und testen Termine mit Sprachmittlung.", "Wir bewerten die Beratung anhand der Anmeldungen zum Kurs.", "Anmeldungen messen Zugang zum Kurs, nicht Zugang zur anschließenden Beratung."],
  11: ["Ehrenamt mit Grenzen", "Ein Verein braucht Verlässlichkeit, Freiwillige können aber unterschiedlich viel Zeit beitragen.", "Wir bieten klar abgegrenzte Rollen und Vertretungen an, statt dauernde Verfügbarkeit vorauszusetzen.", "Wir verpflichten alle Interessierten auf dieselbe wöchentliche Stundenzahl.", "Flexible, klar beschriebene Rollen können Teilhabe und Verlässlichkeit verbinden."],
  12: ["Wer fehlt im Publikum?", "Die Karten für ein Kulturprogramm sind ausverkauft. Einige Gruppen geben an, dass Preis und Uhrzeit sie ausschließen.", "Wir prüfen ein günstigeres Format mit anderer Uhrzeit und erheben, wen es erreicht.", "Wir erklären den Zugang für gelungen, weil alle vorhandenen Karten verkauft wurden.", "Auslastung und gerechter Zugang sind unterschiedliche Maßstäbe."],
  13: ["Mehrsprachiges Archiv", "Ein Archiv übersetzt Interviews. Manche kulturellen Begriffe haben keine direkte Entsprechung.", "Wir behalten zentrale Originalbegriffe mit einem kurzen erklärenden Kontext bei.", "Wir ersetzen alle Begriffe durch möglichst vertraute Wörter ohne Anmerkungen.", "Kontext macht Unterschiede verständlich, ohne sie in der Übersetzung einzuebnen."],
  14: ["Innovationsrat", "Ein Team bietet eine neue Lösung an, hat aber nur Tests unter Idealbedingungen vorgelegt.", "Wir testen unter definierten Alltagsbedingungen und legen vorher Abbruchkriterien fest.", "Wir beschaffen das System vollständig und prüfen die Wirkung erst nach der Einführung.", "Ein begrenzter Test macht Annahmen prüfbar und hält Entscheidungen reversibel."],
  15: ["Wer profitiert von Weiterbildung?", "Ein Lernangebot erreicht vor allem Beschäftigte, die ohnehin regelmäßig Kurse besuchen.", "Wir prüfen Hürden für andere Gruppen und testen Lernzeiten während der Arbeitszeit.", "Wir erhöhen nur das Budget für die bisherigen Angebote.", "Hürden können in Zeit, Zugang oder Auswahl liegen und brauchen passende Maßnahmen."],
  16: ["Der smarte Haushalt", "Eine App spart Energie, erhebt dafür aber fortlaufend detaillierte Nutzungsdaten.", "Wir vergleichen den belegten Nutzen mit einer datensparsamen Variante und prüfen Wahlmöglichkeiten.", "Wir aktivieren standardmäßig alle Datenerhebungen, weil der Nutzen plausibel ist.", "Der Nutzen einer Technik rechtfertigt nur Daten, die dafür wirklich gebraucht werden."],
  17: ["Ein Fluss braucht Verantwortliche", "Ein Stadtfest hinterlässt Müll am Fluss. Die Leitung schämt sich, weil sie zuvor mit einem grünen Fest geworben hat.", "Wir legen offen, was schiefging, organisieren die Reinigung und veröffentlichen einen überprüfbaren neuen Plan.", "Wir entfernen das Werbeplakat und vermeiden jede öffentliche Aussage zum Müll.", "Verantwortung wird sichtbar, wenn aus dem Eingeständnis eine überprüfbare Handlung folgt."],
  18: ["Nachbarschaft vermitteln", "Zwei Gruppen streiten über die Nutzung eines Gemeinschaftsraums. Beide haben nachvollziehbare Bedürfnisse.", "Wir sammeln Bedürfnisse getrennt von Forderungen und erproben eine gemeinsame Nutzung mit Rückmeldung.", "Wir entscheiden allein nach der Zahl der lautesten Wortmeldungen.", "Ein Verfahren kann Bedürfnisse sichtbar machen, die im Streit untergehen."],
  19: ["Automatisierung verhandeln", "Ein System übernimmt Routineaufgaben. Manche Stellen ändern sich stärker als andere.", "Wir planen Weiterbildung vor der Umstellung und prüfen, wer durch die neue Aufgabenverteilung belastet wird.", "Wir versprechen eine pauschale Entlastung und beurteilen nur die gesparte Gesamtzeit.", "Ein Gewinn im Durchschnitt kann ungleich verteilte Belastungen verdecken."],
  20: ["Eine Gesundheits-App bewerten", "Eine App verbessert Terminverwaltung, kann aber Menschen ohne digitales Gerät ausschließen.", "Wir behalten einen gleichwertigen Zugang und messen Wartezeiten für beide Wege.", "Wir beurteilen die App nur anhand der Zufriedenheit digitaler Nutzer.", "Wer vom Angebot ausgeschlossen ist, taucht in einer App-Umfrage gar nicht auf."],
  21: ["Eine Anhörung öffnen", "Stadtteilversammlungen finden nur abends statt und nutzen viel Fachsprache.", "Wir bieten mehrere Teilnahmewege an und stellen verständliche Unterlagen bereit.", "Wir verlängern die abendliche Sitzung, damit mehr Wortmeldungen möglich sind.", "Barrieren können vor der ersten Wortmeldung entstehen."],
  22: ["Mitbestimmung mit Wirkung", "Ein Bürgerrat macht Vorschläge. Die Stadtverwaltung möchte offenlassen, was damit geschieht.", "Wir veröffentlichen eine begründete Antwort auf jeden Vorschlag und nennen den Zeitplan.", "Wir veröffentlichen nur die Zahl der Teilnehmenden.", "Eine Rückmeldung zeigt, ob und wie Beiträge die Entscheidung beeinflussen."],
  23: ["Erholung ohne Mehrarbeit", "Ein Betrieb bietet Sport nach Feierabend. Beschäftigte berichten zugleich von Überstunden.", "Wir prüfen Arbeitslast und echte Erholungszeit, bevor wir zusätzliche Freizeitangebote bewerten.", "Wir messen vor allem die Anmeldungen zum Sportangebot.", "Ein attraktives Angebot behebt die Ursache fehlender Freizeit nicht automatisch."],
  24: ["Die Brücke im Mobilitätsplan", "Eine neue Brücke soll Reisezeit sparen. Für einige Ortsteile fehlen sichere Zuwege.", "Wir vergleichen Erreichbarkeit und Sicherheit von Tür zu Tür für verschiedene Gruppen.", "Wir entscheiden nach der Fahrzeit eines Autos auf der neuen Brücke allein.", "Infrastruktur wirkt im Netz. Zugänge bestimmen mit, wer davon profitiert."],
  25: ["Die Studie auf dem Prüfstand", "Eine Studie berichtet einen kleinen Effekt, andere Studien kommen zu verschiedenen Ergebnissen.", "Wir prüfen Unsicherheitsbereiche, Stichproben und Vergleichbarkeit vor einer Empfehlung.", "Wir wählen nur die Studie aus, die unsere Empfehlung am deutlichsten stützt.", "Abweichende Ergebnisse sind ein Grund, die Bedingungen des Effekts genauer zu prüfen."],
  26: ["Das Siegel-Dossier", "Ein Produkt wirbt mit Recycling. Ob es tatsächlich gut repariert und recycelt werden kann, ist unklar.", "Wir verlangen Angaben zu Reparatur, Lebensdauer und dem verfügbaren Rücknahmesystem.", "Wir übernehmen das Wort „recycelbar“ als Beleg für eine günstige Gesamtbilanz.", "Ein einzelnes Merkmal sagt noch wenig über den ganzen Lebenszyklus."],
  27: ["Der digitale Antrag", "Eine Verwaltung senkt Bearbeitungszeiten, aber Antragsteller brechen online häufiger ab.", "Wir prüfen Abbruchstellen und bieten unterstützte Anträge an. Beide Kennzahlen bleiben sichtbar.", "Wir messen nur die Bearbeitungszeit für bereits vollständig eingereichte Formulare.", "Abbrüche und Bearbeitungszeiten messen unterschiedliche Teile des Prozesses."],
  28: ["Der Generationenhaushalt", "Eine Gemeinde verteilt begrenzte Mittel zwischen Pflege, Bildung und langfristiger Infrastruktur.", "Wir legen Bedarf, Folgekosten und Verteilung offen und prüfen mehrere Zeithorizonte.", "Wir verteilen nach der heutigen Zahl der Nutzer und lassen künftige Kosten offen.", "Generationengerechtigkeit verlangt einen Blick auf heutige Bedürfnisse und spätere Folgen."],
};
