import { C1_DAY3_SPEAKING_POINTS } from "./c1Day3SpeakingPoints.js";
import { getC1Day16To20SpeakingScaffold } from "./c1Day16To20SpeakingScaffolds.js";
import { getC1Day21To25SpeakingScaffold } from "./c1Day21To25SpeakingScaffolds.js";

// Each tuple supplies a topic-specific point, starter and complete model sentence.
const points = {
1: [
["Lernziele", "Ein realistisches Ziel sollte ...", "Ein realistisches Ziel sollte konkret und innerhalb der verfügbaren Zeit erreichbar sein."],
["Zeit und Routine", "Regelmäßiges Lernen ist hilfreich, weil ...", "Regelmäßiges Lernen ist hilfreich, weil auch kurze Übungseinheiten den Lernstoff festigen können."],
["Fortschritt überprüfen", "Fortschritte lassen sich daran erkennen, dass ...", "Fortschritte lassen sich daran erkennen, dass Lernende einen Fachtext zunehmend selbstständig verstehen."],
["Feedback", "Rückmeldungen helfen dabei, ...", "Rückmeldungen helfen dabei, wiederkehrende Fehler zu erkennen und gezielt zu verbessern."],
["Flexibilität", "Ein Lernplan sollte angepasst werden, wenn ...", "Ein Lernplan sollte angepasst werden, wenn berufliche Verpflichtungen weniger Lernzeit zulassen."]],
2: [
["Sprache", "Die Sprache prägt die Identität, indem ...", "Die Sprache prägt die Identität, indem sie Menschen mit ihrer Familie und ihren Erfahrungen verbindet."],
["Traditionen", "Traditionen können dazu beitragen, dass ...", "Traditionen können dazu beitragen, dass Menschen ein Gefühl der Zugehörigkeit entwickeln."],
["Familie und Werte", "In der Familie vermittelte Werte ...", "In der Familie vermittelte Werte können beeinflussen, wie Menschen Verantwortung verstehen."],
["Migration und Erfahrungen", "Migration kann die Identität verändern, weil ...", "Migration kann die Identität verändern, weil Menschen neue Lebensweisen kennenlernen und mit eigenen Erfahrungen verbinden."],
["Mehrfachzugehörigkeit", "Es ist möglich, sich ... zugehörig zu fühlen.", "Es ist möglich, sich mehreren Kulturen gleichzeitig zugehörig zu fühlen, ohne sich für eine entscheiden zu müssen."]],
4: [
["Vertrauen", "Vertrauen entsteht, wenn ...", "Vertrauen entsteht, wenn Teammitglieder Zusagen einhalten und Schwierigkeiten offen ansprechen."],
["Rollen und Verantwortung", "Klare Zuständigkeiten sind wichtig, weil ...", "Klare Zuständigkeiten sind wichtig, weil Aufgaben sonst mehrfach erledigt oder übersehen werden können."],
["Konflikte", "Konflikte können entstehen, wenn ...", "Konflikte können entstehen, wenn die Arbeitsbelastung im Team als ungerecht empfunden wird."],
["Feedback", "Konstruktive Rückmeldungen ermöglichen es, ...", "Konstruktive Rückmeldungen ermöglichen es, Probleme anzusprechen, ohne Personen anzugreifen."],
["Beteiligung", "Eine faire Entscheidung setzt voraus, dass ...", "Eine faire Entscheidung setzt voraus, dass unterschiedliche Perspektiven gehört werden."]],
5: [
["Berufliche Ziele", "Ein berufliches Ziel sollte ...", "Ein berufliches Ziel sollte die eigenen Fähigkeiten und realistische Entwicklungsmöglichkeiten berücksichtigen."],
["Weiterbildung", "Weiterbildung kann dazu beitragen, dass ...", "Weiterbildung kann dazu beitragen, dass Beschäftigte neue Aufgaben übernehmen können."],
["Erfahrungen", "Praktische Erfahrungen sind wertvoll, weil ...", "Praktische Erfahrungen sind wertvoll, weil theoretisches Wissen im Arbeitsalltag erprobt wird."],
["Hindernisse", "Eine Herausforderung besteht darin, dass ...", "Eine Herausforderung besteht darin, dass Weiterbildung Zeit und finanzielle Mittel erfordert."],
["Unterstützung", "Arbeitgeber können Beschäftigte fördern, indem ...", "Arbeitgeber können Beschäftigte fördern, indem sie Lernzeiten und Beratung anbieten."]],
6: [
["Bewegung", "Regelmäßige Bewegung kann ...", "Regelmäßige Bewegung kann das Wohlbefinden verbessern und den Alltag ausgleichen."],
["Ernährung", "Eine ausgewogene Ernährung ist wichtig, weil ...", "Eine ausgewogene Ernährung ist wichtig, weil der Körper unterschiedliche Nährstoffe benötigt."],
["Stress", "Dauerhafter Stress kann dazu führen, dass ...", "Dauerhafter Stress kann dazu führen, dass Menschen schlechter schlafen und sich weniger gut konzentrieren."],
["Lebensbedingungen", "Gesundheit hängt nicht nur von ... ab, sondern auch von ...", "Gesundheit hängt nicht nur von persönlichen Entscheidungen ab, sondern auch von Arbeitsbedingungen und Zugang zur Versorgung."],
["Prävention", "Eine sinnvolle Maßnahme wäre, ...", "Eine sinnvolle Maßnahme wäre, bezahlbare Bewegungsangebote und verständliche Gesundheitsinformationen bereitzustellen."]],
7: [
["Vorteile des Reisens", "Reisen kann den Horizont erweitern, indem ...", "Reisen kann den Horizont erweitern, indem Menschen andere Lebensweisen kennenlernen."],
["Umweltbelastung", "Eine ökologische Herausforderung besteht darin, dass ...", "Eine ökologische Herausforderung besteht darin, dass lange Flugreisen erhebliche Emissionen verursachen können."],
["Lokale Bevölkerung", "Tourismus kann für die lokale Bevölkerung ...", "Tourismus kann für die lokale Bevölkerung Einkommen schaffen, aber auch Wohnraum verteuern."],
["Verkehrsmittel", "Bei kürzeren Strecken könnte ...", "Bei kürzeren Strecken könnte die Bahn eine umweltfreundlichere Alternative zum Flugzeug sein."],
["Verantwortung", "Nachhaltiger Tourismus setzt voraus, dass ...", "Nachhaltiger Tourismus setzt voraus, dass Umwelt und Interessen der Bevölkerung berücksichtigt werden."]],
8: [
["Wohnraummangel", "Ein Grund für steigende Mieten ist, dass ...", "Wenn mehr Menschen in eine Stadt ziehen, als dort Wohnungen frei werden oder neu entstehen, verschärft sich die Konkurrenz um Wohnraum. Das kann die Mieten in die Höhe treiben."],
["Bezahlbarkeit", "Bezahlbarer Wohnraum ist wichtig, weil ...", "Wenn die Mieten schneller steigen als die Einkommen, werden Haushalte mit geringem Einkommen häufig an den Stadtrand verdrängt. Für viele verlängert sich dadurch der Arbeitsweg."],
["Stadtentwicklung", "Bei der Stadtplanung sollte berücksichtigt werden, dass ...", "Neue Wohnungen allein machen noch kein lebenswertes Viertel. Schulen, Einkaufsmöglichkeiten und eine gute Anbindung an den Nahverkehr sollten von Anfang an mitgeplant werden."],
["Umwelt", "Grünflächen tragen dazu bei, dass ...", "Mehr Wohnraum muss nicht auf Kosten von Parks entstehen. Statt Grünflächen zu bebauen, könnten Städte etwa leer stehende Bürogebäude zu Wohnungen umbauen."],
["Lösungen", "Eine mögliche Maßnahme bestünde darin, ...", "Eine mögliche Maßnahme bestünde darin, bei größeren Neubauprojekten einen festen Anteil an Sozialwohnungen vorzusehen. So bliebe auch in gut angebundenen Vierteln Wohnraum für Menschen mit geringerem Einkommen."]],
9: [
["Werbung", "Werbung beeinflusst Kaufentscheidungen, indem ...", "Werbung beeinflusst Kaufentscheidungen, indem sie Produkte mit bestimmten Lebensgefühlen verbindet."],
["Bedürfnisse", "Vor einem Kauf sollte man prüfen, ob ...", "Vor einem Kauf sollte man prüfen, ob das Produkt tatsächlich benötigt wird."],
["Digitale Werbung", "Personalisierte Werbung kann problematisch sein, wenn ...", "Personalisierte Werbung kann problematisch sein, wenn persönliche Daten ohne ausreichende Transparenz verwendet werden."],
["Umweltfolgen", "Häufiger Konsum belastet die Umwelt, weil ...", "Häufiger Konsum belastet die Umwelt, weil Herstellung und Transport Ressourcen benötigen."],
["Verantwortung", "Ein bewusster Umgang mit Konsum könnte darin bestehen, ...", "Ein bewusster Umgang mit Konsum könnte darin bestehen, langlebige Produkte zu wählen und Dinge zu reparieren."]],
10: [
["Sprache", "Sprachkenntnisse erleichtern Teilhabe, weil ...", "Sprachkenntnisse erleichtern Teilhabe, weil sie den Zugang zu Bildung und Arbeit verbessern können."],
["Arbeit und Bildung", "Gleiche Chancen setzen voraus, dass ...", "Gleiche Chancen setzen voraus, dass Abschlüsse fair bewertet und Bildungsangebote zugänglich sind."],
["Begegnung", "Persönliche Begegnungen können helfen, ...", "Persönliche Begegnungen können helfen, Vorurteile abzubauen und gegenseitiges Vertrauen aufzubauen."],
["Hindernisse", "Integration wird erschwert, wenn ...", "Integration wird erschwert, wenn Menschen wegen ihrer Herkunft benachteiligt werden."],
["Gemeinsame Verantwortung", "Eine offene Gesellschaft braucht sowohl ... als auch ...", "Eine offene Gesellschaft braucht sowohl die Bereitschaft zur Beteiligung als auch faire gesellschaftliche Rahmenbedingungen."]],
11: [
["Gesellschaftlicher Nutzen", "Ehrenamtliches Engagement trägt dazu bei, dass ...", "Ehrenamtliches Engagement trägt dazu bei, dass Menschen Unterstützung und Gemeinschaft erfahren."],
["Motivation", "Viele Menschen engagieren sich, weil ...", "Viele Menschen engagieren sich, weil sie ihre Fähigkeiten für andere einsetzen möchten."],
["Beispiel", "Ein Beispiel für Engagement ist ...", "Ein Beispiel für Engagement ist die freiwillige Unterstützung älterer Menschen beim Umgang mit digitalen Geräten."],
["Grenzen", "Eine Schwierigkeit besteht darin, dass ...", "Eine Schwierigkeit besteht darin, dass Freiwillige neben Beruf und Familie nur begrenzt Zeit haben."],
["Förderung", "Engagement könnte gestärkt werden, indem ...", "Engagement könnte gestärkt werden, indem Organisationen Schulungen und flexible Einsatzzeiten anbieten."]],
12: [
["Lebensqualität", "Kulturelle Angebote können die Lebensqualität verbessern, weil ...", "Kulturelle Angebote können die Lebensqualität verbessern, weil sie Erholung und Begegnung ermöglichen."],
["Identität", "Kultur kann Zugehörigkeit stärken, indem ...", "Kultur kann Zugehörigkeit stärken, indem sie unterschiedliche Geschichten und Traditionen sichtbar macht."],
["Zugang", "Kultur sollte für alle zugänglich sein, damit ...", "Kultur sollte für alle zugänglich sein, damit auch Menschen mit geringem Einkommen teilnehmen können."],
["Wirtschaft", "Einerseits ...; andererseits ...", "Einerseits können Festivals lokale Unternehmen unterstützen; andererseits verursachen sie Kosten für die öffentliche Hand."],
["Förderung", "Eine langfristige Förderung wäre sinnvoll, weil ...", "Eine langfristige Förderung wäre sinnvoll, weil kleinere Einrichtungen dadurch verlässlich planen könnten."]],
13: [
["Bildung", "Mehrsprachigkeit kann das Lernen fördern, wenn ...", "Mehrsprachigkeit kann das Lernen fördern, wenn Lernende ihre vorhandenen Sprachkenntnisse nutzen dürfen."],
["Identität", "Die Herkunftssprache kann wichtig sein, weil ...", "Die Herkunftssprache kann wichtig sein, weil sie Menschen mit ihrer Familie und ihrer Geschichte verbindet."],
["Beruf", "Im Berufsleben kann Mehrsprachigkeit helfen, ...", "Im Berufsleben kann Mehrsprachigkeit helfen, mit internationalen Kundinnen und Kunden zu kommunizieren."],
["Teilhabe", "Mehrsprachige Informationen ermöglichen es, ...", "Mehrsprachige Informationen ermöglichen es, wichtige öffentliche Angebote besser zu verstehen."],
["Herausforderungen", "Eine Herausforderung besteht darin, dass ...", "Eine Herausforderung besteht darin, dass mehrsprachige Förderung qualifizierte Lehrkräfte und geeignete Materialien erfordert."]],
14: [
["Innovationsfelder", "Besonders bedeutsam könnte ... werden, weil ...", "Besonders bedeutsam könnte künstliche Intelligenz werden, weil sie zahlreiche Arbeitsprozesse verändert."],
["Chancen", "Eine mögliche Chance besteht darin, dass ...", "Eine mögliche Chance besteht darin, dass digitale Systeme medizinisches Personal bei Routineaufgaben unterstützen."],
["Risiken", "Nicht auszuschließen ist, dass ...", "Nicht auszuschließen ist, dass automatisierte Entscheidungen bestehende Benachteiligungen verstärken."],
["Rahmenbedingungen", "Damit Innovation gesellschaftlich nützt, muss ...", "Damit Innovation gesellschaftlich nützt, muss sie mit Datenschutz und nachvollziehbaren Entscheidungen verbunden werden."],
["Zukunft", "Die Entwicklung wird davon abhängen, ob ...", "Die Entwicklung wird davon abhängen, ob Menschen Zugang zu Weiterbildung erhalten."]],
15: [
["Bedeutung von Bildung", "Lebenslanges Lernen ist wichtig, weil ...", "Lebenslanges Lernen ist wichtig, weil sich berufliche und gesellschaftliche Anforderungen verändern."],
["Weiterbildung", "Weiterbildung eröffnet die Möglichkeit, ...", "Weiterbildung eröffnet die Möglichkeit, neue berufliche Aufgaben zu übernehmen."],
["Zugang", "Nicht alle Menschen haben dieselben Chancen, weil ...", "Nicht alle Menschen haben dieselben Chancen, weil Zeit, Geld und Bildungsangebote ungleich verteilt sind."],
["Verantwortung", "Neben den Lernenden sollten auch ...", "Neben den Lernenden sollten auch Arbeitgeber und öffentliche Einrichtungen Weiterbildung unterstützen."],
["Lösungen", "Ein wirksamer Ansatz wäre, ...", "Ein wirksamer Ansatz wäre, bezahlbare Kurse mit flexiblen Lernzeiten anzubieten."]],
26: [
["Kaufverhalten", "Nachhaltiger Konsum beginnt damit, dass ...", "Nachhaltiger Konsum beginnt damit, dass Menschen vor einem Kauf ihren tatsächlichen Bedarf prüfen."],
["Ressourcen", "Langlebige Produkte können Ressourcen schonen, weil ...", "Langlebige Produkte können Ressourcen schonen, weil sie seltener ersetzt werden müssen."],
["Reparatur und Wiederverwendung", "Eine Alternative zum Neukauf besteht darin, ...", "Eine Alternative zum Neukauf besteht darin, defekte Geräte zu reparieren oder gebraucht zu kaufen."],
["Kosten", "Allerdings muss berücksichtigt werden, dass ...", "Allerdings muss berücksichtigt werden, dass nachhaltige Produkte für manche Haushalte zunächst zu teuer sein können."],
["Verantwortung", "Neben Verbraucherinnen und Verbrauchern tragen auch ...", "Neben Verbraucherinnen und Verbrauchern tragen auch Unternehmen und Politik Verantwortung für nachhaltige Produktion."]],
27: [
["Effizienz", "Digitale Verwaltungsdienste können ...", "Digitale Verwaltungsdienste können lange Wege und Wartezeiten bei einfachen Anträgen verringern."],
["Zugang", "Ein Problem entsteht, wenn ...", "Ein Problem entsteht, wenn Menschen ohne Internetzugang wichtige Anträge nicht mehr stellen können."],
["Datenschutz", "Beim Umgang mit persönlichen Daten muss gewährleistet sein, dass ...", "Beim Umgang mit persönlichen Daten muss gewährleistet sein, dass sie sicher gespeichert und nur befugt verarbeitet werden."],
["Barrierefreiheit", "Digitale Angebote sollten so gestaltet werden, dass ...", "Digitale Angebote sollten so gestaltet werden, dass auch Menschen mit Behinderungen sie nutzen können."],
["Lösungen", "Ein ausgewogenes Modell würde ...", "Ein ausgewogenes Modell würde digitale Dienste mit persönlicher Beratung und analogen Alternativen verbinden."]],
28: [
["Altersstruktur", "Der demografische Wandel zeigt sich daran, dass ...", "Der demografische Wandel zeigt sich daran, dass der Anteil älterer Menschen in der Bevölkerung steigt."],
["Renten", "Das Rentensystem gerät unter Druck, wenn ...", "Das Rentensystem gerät unter Druck, wenn weniger Erwerbstätige für eine wachsende Zahl von Rentenbeziehenden aufkommen."],
["Pflege und Fachkräfte", "Ein steigender Pflegebedarf bedeutet, dass ...", "Ein steigender Pflegebedarf bedeutet, dass mehr qualifiziertes Personal und ausreichende Finanzierung benötigt werden."],
["Generationen", "Generationengerechtigkeit verlangt, dass ...", "Generationengerechtigkeit verlangt, dass die Belastungen und Bedürfnisse jüngerer und älterer Menschen berücksichtigt werden."],
["Maßnahmen", "Eine ausgewogene Lösung könnte ... verbinden.", "Eine ausgewogene Lösung könnte Fachkräftezuwanderung, bessere Arbeitsbedingungen und eine langfristige Rentenreform verbinden."]],
};
export const getC1SpeakingPoints = (day) => {
  const n = Number(day);
  if (n === 3) return C1_DAY3_SPEAKING_POINTS;
  if (n >= 16 && n <= 20) return getC1Day16To20SpeakingScaffold(n).slice(0, 5);
  if (n >= 21 && n <= 25) return getC1Day21To25SpeakingScaffold(n).slice(0, 5);
  return (points[n] || []).map(([title, starter, example]) => ({ title, starter, example }));
};
