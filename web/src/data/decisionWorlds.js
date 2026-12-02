// Fictional practice scenarios. Points describe simulated consequences, not language proficiency.
export const DECISION_WORLDS={
 "B1:4":{title:"Wohnungssuche",labels:["Budget","Alltag","Wohnkomfort"],intro:"Du hast 750 € monatlich für die Warmmiete. Du arbeitest am Bahnhof und suchst eine Wohnung.",rounds:[
 {title:"Besichtigung",prompt:"Welche Wohnung besichtigst du zuerst?",choices:[
 ["Wohnung A: 590 € kalt + 140 € Nebenkosten, 10 Minuten zum Bahnhof.",[2,3,1],"730 € Warmmiete. Kurzer Arbeitsweg, aber wenig Platz."],
 ["Wohnung B: 550 € kalt + 140 € Nebenkosten, 40 Minuten zum Bahnhof.",[3,1,3],"690 € Warmmiete. Mehr Platz, aber längerer Arbeitsweg."],
 ["Wohnung C: 650 € kalt + 160 € Nebenkosten.",[0,2,2],"810 € Warmmiete. Das überschreitet dein Budget."]]},
 {title:"Neue Bedingung",prompt:"Du arbeitest jetzt teilweise zu Hause. Wie reagierst du?",choices:[
 ["Ich frage nach einem ruhigen Arbeitsplatz.",[1,2,3],"Du klärst, ob die Wohnung für deinen neuen Alltag passt."],
 ["Ich suche eine günstige Schreibtischlösung.",[3,2,1],"Du sparst Geld, musst aber mit wenig Platz zurechtkommen."],
 ["Ich unterschreibe sofort, ohne nachzufragen.",[0,1,0],"Offene Fragen können später zu Problemen führen."]]},
 {title:"Vertrag",prompt:"Der Vermieter möchte eine schnelle Zusage. Was sagst du?",choices:[
 ["Ich möchte zuerst den Vertrag und die Nebenkosten prüfen.",[3,2,2],"Du kannst die Kosten und Bedingungen besser einschätzen."],
 ["Ich bitte um einen Tag Bedenkzeit.",[2,2,2],"Du gewinnst Zeit, riskierst aber, dass jemand anderes zusagt."],
 ["Ich sage zu, ohne den Vertrag zu lesen.",[0,0,1],"Du kennst die Verpflichtungen noch nicht."]]}],reflection:"Ich würde diese Wohnung wählen, weil … Obwohl …, ist mir … wichtig."},
 "B2:4":{title:"Karriere-Verhandlung",labels:["Einkommen","Entwicklung","Vertrauen"],intro:"Du möchtest in eine neue Fachrichtung wechseln. Zwei Arbeitgeber machen dir Angebote.",rounds:[
 {title:"Angebote vergleichen",prompt:"Welche Priorität setzt du?",choices:[
 ["3.000 € monatlich und eine anerkannte Weiterbildung.",[1,3,2],"Weniger Einkommen, aber ein konkreter Weg zur neuen Fachrichtung."],
 ["3.500 € monatlich und keine feste Weiterbildung.",[3,1,2],"Mehr Einkommen; der Wechsel bleibt zunächst offen."],
 ["Ich frage nach einem schriftlichen Entwicklungsplan.",[2,3,2],"Du machst den möglichen Wechsel überprüfbar."]]},
 {title:"Gegenangebot",prompt:"Die Weiterbildung beansprucht einen Arbeitstag im Monat. Was schlägst du vor?",choices:[
 ["Wir teilen die Zeit zwischen Betrieb und mir auf.",[2,2,3],"Ein Kompromiss entlastet den Betrieb, kostet dich aber Freizeit."],
 ["Ich schlage ein Pilotprojekt mit messbaren Lernzielen vor.",[2,3,3],"Der Betrieb kann den Nutzen beobachten."],
 ["Ich verzichte auf die Weiterbildung für mehr Gehalt.",[3,0,1],"Das Einkommen steigt, dein ursprüngliches Ziel rückt in die Ferne."]]},
 {title:"Vereinbarung",prompt:"Wie hältst du das Ergebnis fest?",choices:[
 ["Wir vereinbaren Lernziele, Zeitrahmen und einen Termin zur Auswertung.",[2,3,3],"Beide Seiten wissen, woran sie den Erfolg messen."],
 ["Wir beginnen flexibel und klären Details nach einem Monat.",[2,2,2],"Flexibilität bleibt, aber einige Erwartungen sind offen."],
 ["Eine mündliche Zusage reicht mir ohne weitere Klärung.",[1,1,1],"Unklare Erwartungen können später zu Konflikten führen."]]}],reflection:"Einerseits …, andererseits … Unter der Voraussetzung, dass …, wäre ich bereit, …"},
 "C1:3":{title:"Die Schlagzeilenredaktion",labels:["Reichweite","Belegbarkeit","Vertrauen"],intro:"Du leitest eine fiktive Redaktion. Nach einer Reform stieg eine Kennzahl um 15 Prozent; eine Vergleichsgruppe fehlt.",rounds:[
 {title:"Quellenprüfung",prompt:"Was prüfst du vor der Veröffentlichung?",choices:[
 ["Datengrundlage, Zeitraum und alternative Erklärungen.",[1,3,3],"Die Recherche kostet Zeit, begrenzt aber voreilige Schlussfolgerungen."],
 ["Ich veröffentliche vorläufige Zahlen mit einem klaren Unsicherheitshinweis.",[2,2,2],"Schnelle Information bleibt möglich, sofern die Grenzen sichtbar sind."],
 ["Ich übernehme die Behauptung aus einem viralen Beitrag.",[3,0,0],"Hohe Aufmerksamkeit, aber keine unabhängige Prüfung."]]},
 {title:"Schlagzeile",prompt:"Welche Überschrift wählst du?",choices:[
 ["Kennzahl steigt nach Reform – Ursache bleibt offen.",[2,3,3],"Zeitliche Abfolge wird nicht mit Kausalität verwechselt."],
 ["15 Prozent mehr: Was wir über die Reform bisher wissen.",[3,2,2],"Eine attraktive Überschrift, wenn der Text die Grenzen deutlich erklärt."],
 ["Reform verursacht Anstieg von 15 Prozent.",[3,0,0],"Der behauptete Kausalnachweis fehlt."]]},
 {title:"Algorithmen",prompt:"Ein emotionaler Beitrag bringt mehr Klicks. Wie reagierst du?",choices:[
 ["Wir erklären unsere Auswahlkriterien und korrigieren irreführende Aussagen.",[1,3,3],"Transparenz kann Vertrauen stärken, auch wenn kurzfristige Klicks sinken."],
 ["Wir testen zwei sachlich vertretbare Überschriften und prüfen Verständnis.",[3,3,2],"Reichweite und Verständlichkeit lassen sich gemeinsam untersuchen."],
 ["Wir optimieren ausschließlich auf Klickzahlen.",[3,0,0],"Reichweite allein sagt wenig über Informationsqualität aus."]]}],reflection:"Während Befürworter automatisierter Systeme deren Effizienz hervorheben, … Inwiefern lässt sich … belegen? Unter welchen Bedingungen …?"}
};
export const RIVER_WORLDS=["B1:27","B2:10","C1:17"];
