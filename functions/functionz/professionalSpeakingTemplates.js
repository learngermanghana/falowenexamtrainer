"use strict";
// Authored, deterministic role-play prompts. No model call to select a partner turn.
const templates={
 "healthcare-ch01-task01":{title:"Patientenaufnahme – KI-Sprechen",learner:"Mitarbeiter/in an der Anmeldung",partner:"Patient Thomas Weber",turns:[
 ["Guten Tag. Ich habe heute einen Termin zur stationären Aufnahme bei Dr. Hoffmann.","Begrüßen Sie den Patienten und fragen Sie nach seinem Namen und Geburtsdatum.","Begrüßung, höfliche Frage nach Name und Geburtsdatum"],
 ["Ich heiße Thomas Weber, geboren am 14. März 1978.","Fragen Sie nach seinem Geburtsort und seiner Krankenkasse.","Geburtsort und Krankenkasse erfragen"],
 ["Ich bin in Köln geboren und bei der AOK versichert.","Fragen Sie nach dem Notfallkontakt.","Notfallkontakt erfragen"],
 ["Mein Notfallkontakt ist meine Ehefrau Sabine Weber. Die Telefonnummer habe ich gerade nicht zur Hand.","Bitten Sie höflich darum, die Telefonnummer nachzureichen.","Fehlende Telefonnummer höflich klären"],
 ["Ja, ich reiche die Nummer später nach. Was passiert jetzt?","Fassen Sie die Angaben kurz zusammen und erklären Sie, dass Sie die nächsten Schritte mit dem zuständigen Team klären.","Angaben korrekt zusammenfassen, keine medizinische Entscheidung"]]},
 "healthcare-ch02-task01":{title:"Anamnesegespräch – KI-Sprechen",learner:"Mitarbeiter/in im Gesundheitswesen",partner:"Patientin Frau Schneider",turns:[
 ["Guten Tag, mein Name ist Schneider.","Begrüßen Sie die Patientin und fragen Sie nach früheren Operationen.","Höfliche Frage nach Operationen"],
 ["Ich hatte vor vier Jahren eine Gallenblasenoperation.","Fragen Sie nach Vorerkrankungen und deren Dauer.","Vorerkrankungen und Dauer"],
 ["Seit 2020 habe ich Bluthochdruck.","Fragen Sie nach regelmäßigen Medikamenten.","Medikamente erfragen"],
 ["Ich nehme täglich Ramipril, fünf Milligramm.","Fragen Sie nach Rauchen und bekannten Allergien.","Rauchstatus und Allergien erfragen"],
 ["Vor zwei Jahren habe ich mit dem Rauchen aufgehört. Ob ich Allergien habe, weiß ich nicht genau.","Fassen Sie die Angaben zusammen und weisen Sie auf die noch unklaren Allergien hin.","Fakten korrekt wiedergeben, Unsicherheit bewahren"]]},
 "hospitality-ch01-task01":{title:"Reservierung und Check-in – KI-Sprechen",learner:"Rezeptionist/in",partner:"Gast Thomas Müller",turns:[
 ["Guten Tag! Ich habe ein Zimmer bei Ihnen gebucht.","Begrüßen Sie den Gast und fragen Sie nach seinem Namen und der Buchung.","Begrüßung, Name und Buchung"],
 ["Ich heiße Thomas Müller. Es ist ein Einzelzimmer.","Fragen Sie nach Anreise und Abreise.","Reisedaten"],
 ["Vom 12. bis zum 15. Oktober. Ich bin geschäftlich hier.","Fragen Sie nach besonderen Zimmerwünschen.","Zimmerwünsche"],
 ["Ich brauche ein ruhiges Zimmer mit WLAN und Frühstück.","Erfragen Sie die gewünschte Rechnungsadresse oder den Rechnungsempfänger.","Rechnungswunsch"],
 ["Bitte stellen Sie die Rechnung auf meine Firma.","Bestätigen Sie die Angaben und erklären Sie, dass Sie die Verfügbarkeit prüfen.","Zusammenfassung ohne ungesicherte Zusage"]]},
 "it-ch01-task01":{title:"Supportgespräch – KI-Sprechen",learner:"IT-Support-Mitarbeiter/in",partner:"Nutzerin Sabine Becker",turns:[
 ["Guten Tag, ich habe ein Problem mit meinem E-Mail-Programm.","Begrüßen Sie die Nutzerin und fragen Sie nach Name und Abteilung.","Name und Abteilung erfragen"],
 ["Sabine Becker aus der Buchhaltung.","Fragen Sie, seit wann und bei welcher Aktion das Problem auftritt.","Zeitpunkt und Auslöser"],
 ["Seit heute Morgen stürzt es ab, wenn ich einen Anhang öffne.","Fragen Sie nach der Fehlermeldung.","Fehlermeldung"],
 ["Die Meldung lautet Code 404.","Fragen Sie nach bereits versuchten Maßnahmen.","Bisherige Maßnahmen"],
 ["Ich habe den Computer neu gestartet, aber das Problem besteht weiter.","Fassen Sie das Ticket zusammen und erklären Sie die nächsten Supportschritte ohne eine Lösung zu versprechen.","Präzise Zusammenfassung, Weiterleitung oder Prüfung"]]},
 "engineering-ch01-task01":{title:"Arbeitsauftrag besprechen – KI-Sprechen",learner:"Neue/r Mitarbeiter/in in der Werkstatt",partner:"Teamleitung",turns:[
 ["Guten Morgen! Heute besprechen wir Ihren ersten Arbeitsauftrag.","Begrüßen Sie die Teamleitung und fragen Sie nach der Einweisung.","Einweisung erfragen"],
 ["Bitte lesen Sie zuerst die Hinweise zur Fräsmaschine.","Fragen Sie nach der vorgesehenen Schutzausrüstung.","Schutzausrüstung erfragen"],
 ["Für diesen fiktiven Auftrag sind Schutzbrille und Sicherheitsschuhe vorgesehen.","Fragen Sie nach Bauteilen, Halle und Frist.","Arbeitsauftrag klären"],
 ["Die Bauteile aus Halle 3 sind bis 14 Uhr für die Kontrolle vorgesehen.","Fragen Sie nach Freigabe und Dokumentation.","Freigabe und Dokumentation"],
 ["Die Freigabe erfolgt durch die Teamleitung; die Ergebnisse gehören ins Prüfprotokoll.","Bestätigen Sie den Auftrag und erklären Sie, dass Sie vor Beginn die Freigabe abwarten.","Fakten bestätigen, keine unbefugte Bedienung"]]},
 "business-ch01-task01":{title:"Terminanfrage am Telefon – KI-Sprechen",learner:"Mitarbeiter/in im Büro",partner:"Frau Dr. Weber",turns:[
 ["Guten Tag, ich möchte einen Termin vereinbaren.","Begrüßen Sie die Anruferin und fragen Sie nach Name und Organisation.","Name und Organisation"],
 ["Frau Dr. Weber vom Marketingverband.","Fragen Sie, mit wem sie sprechen möchte.","Gesprächspartner"],
 ["Mit Herrn Schneider, bitte.","Fragen Sie nach Datum und Uhrzeit.","Terminvorschlag"],
 ["Am 18. November um 10:30 Uhr.","Fragen Sie nach den Gesprächsthemen.","Gesprächsthemen"],
 ["Das neue Budget und die Werbekampagne. Bitte bestätigen Sie den Termin per E-Mail.","Fassen Sie die Anfrage zusammen und erklären Sie, dass Sie die Verfügbarkeit prüfen.","Zusammenfassung, Bestätigung nicht vortäuschen"]]},
 "logistics-ch01-task01":{title:"Warenannahmegespräch – KI-Sprechen",learner:"Mitarbeiter/in in der Warenannahme",partner:"Fahrer/in der Spedition",turns:[
 ["Guten Morgen, ich habe eine Lieferung für Sie.","Begrüßen Sie den Fahrer und fragen Sie nach Spedition und Empfänger.","Spedition und Empfänger"],
 ["Spedition Schulze, für TransLog.","Fragen Sie nach Art und Menge der Ware.","Ware und Menge"],
 ["Zwölf Paletten Ersatzteile.","Fragen Sie nach der Frachtbriefnummer.","Frachtbriefnummer"],
 ["Die Nummer lautet TL-884. Zwei Kartons sehen beschädigt aus.","Fragen Sie nach der betroffenen Palette und dem sichtbaren Schaden.","Schaden klären"],
 ["Zwei Kartons auf Palette 3 sind eingedrückt.","Fassen Sie den Sachverhalt zusammen und erklären Sie, dass Sie den sichtbaren Schaden dokumentieren.","Sachliche Dokumentation ohne erfundene Prüfung"]]},
 "ausbildung-ch01-task01":{title:"Erster Arbeitstag – KI-Sprechen",learner:"Mitarbeiter/in im Ausbildungsteam",partner:"Auszubildende Sarah Neumann",turns:[
 ["Guten Tag! Ich bin heute zum ersten Mal hier.","Begrüßen Sie die neue Kollegin und fragen Sie nach ihrem Namen.","Begrüßung und Name"],
 ["Ich heiße Sarah Neumann.","Fragen Sie nach Ausbildungsberuf und Bereich.","Ausbildungsberuf"],
 ["Ich mache eine Ausbildung im Büromanagement.","Fragen Sie nach Arbeitsbeginn und Ansprechpartnerin.","Arbeitsbeginn und Kontakt"],
 ["Ich beginne um acht Uhr. Meine Ansprechpartnerin ist Frau Hoffmann.","Fragen Sie, welche Abteilungen sie heute kennenlernt.","Abteilungen erfragen"],
 ["Personal und Buchhaltung. Ich freue mich auf die Zusammenarbeit!","Bestätigen Sie die Angaben, wünschen Sie einen guten Start und bieten Sie Hilfe an.","Freundliche Zusammenfassung und Abschluss"]]}
};
function speakingTask(task,template){
 if(!template)return task;
 const {audio,audioUrl,audioYoutubeId,fields,extra,...base}=task;
 const turns=template.turns.map(([prompt,hint,criterion])=>({prompt,hint,criterion}));
 return {...base,type:"speaking",title:template.title,instruction:"Führen Sie das Gespräch auf Deutsch. Hören oder lesen Sie die vorgegebenen Gesprächsbeiträge, nehmen Sie Ihre Antworten auf und bestätigen Sie die Transkripte.",situation:"Ihre Rolle: "+template.learner+". Gesprächspartner: "+template.partner+". Fiktive Übung.",speaking:{version:1,learner:template.learner,partner:template.partner,turns},checklist:turns.map(t=>t.criterion),model:turns.map(t=>t.hint).join(" ")};
}
function applySpeakingTemplates(courses){
 return courses.map(course=>({...course,chapters:course.chapters.map(ch=>({...ch,tasks:ch.tasks.map(t=>{
  if(templates[t.id])return speakingTask(t,templates[t.id]);
  if(t.id==="healthcare-ch01-task05")return {...t,situation:"Thomas Weber, geb. 14.03.1978 in Köln; stationäre Aufnahme bei Dr. Hoffmann; AOK; Notfallkontakt Ehefrau Sabine Weber; Telefonnummer wird nachgereicht. No reason beyond the scheduled inpatient admission has been confirmed."};
  if(t.id==="healthcare-ch02-task05")return {...t,situation:"Frau Schneider, 62 Jahre; Gallenblasen-OP vor vier Jahren; Bluthochdruck seit 2020; laut Patientin Ramipril 5 mg täglich; seit zwei Jahren rauchfrei; Allergiestatus unklar."};
  return t;
 })})),...(course.finalAssessment?{finalAssessment:{...course.finalAssessment,description:course.finalAssessment.description.replace(/Listening revisits Anamnese;/,"Speaking revisits Anamnese;").replace("written responses","spoken and written responses"),sections:course.finalAssessment.sections.map(s=>s.task?.id==="healthcare-final-listening"?{...s,label:"Speaking",task:speakingTask(s.task,templates["healthcare-ch02-task01"])}:s)}}:{})}));
}
module.exports={templates,applySpeakingTemplates};
