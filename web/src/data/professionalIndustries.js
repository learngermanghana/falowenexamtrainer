// Fictional exercises expanded from the supplied six-industry Chapter 1 framework.
// Media URLs intentionally blank until approved recordings are supplied.
export const industryCourses = [
  {
    "id": "hospitality-de",
    "slug": "hospitality",
    "title": "Deutsch für Hotellerie und Gastronomie",
    "level": "A2–B1",
    "syllabus": [
      "Gäste empfangen und begrüßen"
    ],
    "chapters": [
      {
        "id": "hospitality-ch01",
        "title": "Gäste empfangen und begrüßen",
        "english": "Welcoming guests",
        "objectives": [
          "Welcome guests using Sie.",
          "Confirm dates and preferences.",
          "Offer help without promising unavailable services.",
          "Document reservations."
        ],
        "podcast": {
          "title": "Herzlicher Service auf Deutsch",
          "url": "",
          "youtubeId": ""
        },
        "lecture": {
          "title": "Der Check-in im Hotel",
          "url": "",
          "notes": [
            "Welcome guests using Sie.",
            "Confirm dates and preferences.",
            "Offer help without promising unavailable services.",
            "Document reservations."
          ]
        },
        "grammar": [
          {
            "title": "Sie and polite requests",
            "rule": "Use the formal Sie with plural verb forms. Könnten and würden soften requests; the infinitive comes last.",
            "examples": [
              "Haben Sie reserviert?",
              "Könnten Sie kurz warten?",
              "Würden Sie bitte hier unterschreiben?",
              "Zeigen Sie mir bitte Ihre Bestätigung."
            ]
          },
          {
            "title": "Time and reasons",
            "rule": "Use um for a point in time, von … bis for a range, ab for a starting time. Weil and da place the verb last; deshalb takes verb-second order.",
            "examples": [
              "Das Frühstück beginnt um sieben Uhr.",
              "Wir sind von sechs bis zehn Uhr da.",
              "Der Check-in ist ab 15 Uhr möglich.",
              "Das Zimmer ist noch nicht fertig, deshalb bitte ich Sie um Geduld."
            ]
          }
        ],
        "vocabulary": [
          [
            "die Reservierung",
            "reservation"
          ],
          [
            "der Check-in",
            "check-in"
          ],
          [
            "das Einzelzimmer",
            "single room"
          ],
          [
            "das Doppelzimmer",
            "double room"
          ],
          [
            "das Frühstücksbuffet",
            "breakfast buffet"
          ],
          [
            "die Schlüsselkarte",
            "keycard"
          ],
          [
            "der Gast",
            "guest"
          ],
          [
            "die Rezeption",
            "reception"
          ],
          [
            "die Rechnung",
            "invoice"
          ],
          [
            "die Firmenrechnung",
            "company invoice"
          ],
          [
            "die Anreise",
            "arrival"
          ],
          [
            "die Abreise",
            "departure"
          ],
          [
            "die Übernachtung",
            "overnight stay"
          ],
          [
            "der Wunsch",
            "request"
          ],
          [
            "die Bestätigung",
            "confirmation"
          ],
          [
            "die Buchungsnummer",
            "booking number"
          ],
          [
            "die Verfügbarkeit",
            "availability"
          ],
          [
            "die Unterkunft",
            "accommodation"
          ],
          [
            "der Aufenthalt",
            "stay"
          ],
          [
            "die Gepäckaufbewahrung",
            "luggage storage"
          ]
        ],
        "tasks": [
          {
            "type": "form",
            "title": "Reservierungsformular",
            "situation": "A guest provides reservation details.",
            "instruction": "Listen and complete the form in German.",
            "fields": [
              {
                "id": "f0",
                "label": "Name",
                "accepted": [
                  "Thomas Müller"
                ]
              },
              {
                "id": "f1",
                "label": "Zimmer",
                "accepted": [
                  "Einzelzimmer"
                ]
              },
              {
                "id": "f2",
                "label": "Anreise",
                "accepted": [
                  "12.10",
                  "12. Oktober",
                  "12.10."
                ]
              },
              {
                "id": "f3",
                "label": "Abreise",
                "accepted": [
                  "15.10",
                  "15. Oktober",
                  "15.10."
                ]
              },
              {
                "id": "f4",
                "label": "Zimmerwunsch",
                "accepted": [
                  "ruhig",
                  "ruhiges Zimmer"
                ]
              },
              {
                "id": "f5",
                "label": "Extras",
                "accepted": [
                  "WLAN und Frühstück",
                  "WLAN, Frühstück"
                ]
              },
              {
                "id": "f6",
                "label": "Rechnung",
                "accepted": [
                  "Firmenrechnung",
                  "auf die Firma"
                ]
              }
            ],
            "audio": "Guten Tag! Mein Name ist Thomas Müller. Ich habe ein Einzelzimmer für drei Nächte gebucht, vom 12. bis zum 15. Oktober. Ich reise geschäftlich an und benötige unbedingt ein ruhiges Zimmer mit WLAN und Frühstück. Könnten Sie mir bitte die Rechnung auf meine Firma stellen? Vielen Dank!",
            "audioUrl": "",
            "id": "hospitality-ch01-task01",
            "grammar": {
              "title": "Sie-form",
              "items": [
                {
                  "prompt": "___ Sie eine Reservierung? (haben)",
                  "accepted": [
                    "Haben"
                  ]
                },
                {
                  "prompt": "Bitte ___ Sie hier. (unterschreiben)",
                  "accepted": [
                    "unterschreiben"
                  ]
                },
                {
                  "prompt": "Wie ___ ich Ihnen helfen? (können)",
                  "accepted": [
                    "kann"
                  ]
                }
              ]
            }
          },
          {
            "type": "text",
            "title": "Frühe Anreise",
            "situation": "Gast: Ich bin schon um 11 Uhr da. Kann ich jetzt einchecken? Das Zimmer ist erst ab 15 Uhr verfügbar; Gepäckaufbewahrung ist möglich.",
            "instruction": "Write a greeting, explain the check-in time and offer luggage storage.",
            "model": "Guten Tag, herzlich willkommen! Ihr Zimmer ist ab 15 Uhr verfügbar. Gerne können Sie Ihr Gepäck bis dahin bei uns lassen.",
            "checklist": [
              "Greeting",
              "15 Uhr",
              "Luggage offer"
            ],
            "id": "hospitality-ch01-task02",
            "grammar": {
              "title": "Polite requests",
              "items": [
                {
                  "prompt": "___ Sie bitte warten? (können, Konjunktiv II)",
                  "accepted": [
                    "Könnten"
                  ]
                },
                {
                  "prompt": "Würden Sie bitte Ihre Karte ___? (zeigen)",
                  "accepted": [
                    "zeigen"
                  ]
                },
                {
                  "prompt": "Könnten Sie mir Ihren Namen ___? (nennen)",
                  "accepted": [
                    "nennen"
                  ]
                }
              ]
            }
          },
          {
            "type": "choice",
            "title": "Reservierung fehlt",
            "situation": "Gast: Ich habe reserviert, aber Sie finden meine Buchung nicht!",
            "instruction": "Choose the most appropriate professional response.",
            "options": [
              "Das ist nicht mein Problem.",
              "Das tut mir leid. Könnten Sie mir bitte Ihre Bestätigung zeigen? Ich prüfe die Buchung.",
              "Sie müssen sofort neu bezahlen."
            ],
            "correct": 1,
            "explanation": "Acknowledge the problem and verify the booking before promising a solution.",
            "id": "hospitality-ch01-task03",
            "grammar": {
              "title": "Reasons",
              "items": [
                {
                  "prompt": "Ich frage nach, weil die Buchung ___. (fehlen)",
                  "accepted": [
                    "fehlt"
                  ]
                },
                {
                  "prompt": "Die Buchung fehlt, ___ prüfe ich die Bestätigung. (deshalb/weil)",
                  "accepted": [
                    "deshalb"
                  ]
                },
                {
                  "prompt": "Da das Zimmer noch nicht fertig ___, bitte ich um Geduld. (sein)",
                  "accepted": [
                    "ist"
                  ]
                }
              ]
            }
          },
          {
            "type": "form",
            "title": "Hotelinformationen",
            "situation": "Frühstück: 06:30–10:30 Uhr. Spa: ab 14:00 Uhr. Check-in: ab 15 Uhr. Rezeption: rund um die Uhr. Gepäckaufbewahrung: an der Rezeption.",
            "instruction": "Read the workplace document and transfer the information.",
            "fields": [
              {
                "id": "f0",
                "label": "Frühstück",
                "accepted": [
                  "06:30–10:30",
                  "06:30-10:30",
                  "6:30 bis 10:30 Uhr"
                ]
              },
              {
                "id": "f1",
                "label": "Spa",
                "accepted": [
                  "ab 14 Uhr",
                  "14:00",
                  "ab 14:00 Uhr"
                ]
              },
              {
                "id": "f2",
                "label": "Check-in",
                "accepted": [
                  "ab 15 Uhr",
                  "15 Uhr",
                  "15:00"
                ]
              },
              {
                "id": "f3",
                "label": "Rezeption",
                "accepted": [
                  "rund um die Uhr",
                  "24 Stunden"
                ]
              },
              {
                "id": "f4",
                "label": "Gepäck",
                "accepted": [
                  "an der Rezeption",
                  "Rezeption"
                ]
              }
            ],
            "audio": "",
            "audioUrl": "",
            "id": "hospitality-ch01-task04",
            "grammar": {
              "title": "Time",
              "items": [
                {
                  "prompt": "Das Frühstück beginnt ___ 6:30 Uhr.",
                  "accepted": [
                    "um"
                  ]
                },
                {
                  "prompt": "Das Spa ist ___ 14 Uhr geöffnet.",
                  "accepted": [
                    "ab"
                  ]
                },
                {
                  "prompt": "Frühstück gibt es von 6:30 ___ 10:30 Uhr.",
                  "accepted": [
                    "bis"
                  ]
                }
              ]
            }
          },
          {
            "type": "text",
            "title": "Buchungsbestätigung",
            "situation": "Herr Müller: Einzelzimmer 12.–15. Oktober, 90 Euro pro Nacht, Frühstück und WLAN inklusive, Check-in ab 15 Uhr.",
            "instruction": "Write a 50–70 word confirmation email using these facts.",
            "model": "Sehr geehrter Herr Müller, vielen Dank für Ihre Reservierung. Wir bestätigen Ihr Einzelzimmer vom 12. bis zum 15. Oktober zum Preis von 90 Euro pro Nacht. Frühstück und WLAN sind im Preis enthalten. Der Check-in ist ab 15 Uhr möglich. Bei weiteren Fragen helfen wir Ihnen gerne. Wir freuen uns auf Ihren Besuch. Mit freundlichen Grüßen, Ihr Rezeptionsteam",
            "checklist": [
              "Dates and room",
              "Price and included services",
              "Check-in",
              "Formal greeting and closing"
            ],
            "id": "hospitality-ch01-task05",
            "grammar": {
              "title": "Formal email",
              "items": [
                {
                  "prompt": "Vielen Dank ___ Ihre Buchung.",
                  "accepted": [
                    "für"
                  ]
                },
                {
                  "prompt": "Wir freuen uns ___ Ihren Besuch.",
                  "accepted": [
                    "auf"
                  ]
                },
                {
                  "prompt": "Mit freundlichen ___ (Gruß, Plural)",
                  "accepted": [
                    "Grüßen"
                  ]
                }
              ]
            }
          }
        ]
      }
    ]
  },
  {
    "id": "it-de",
    "slug": "it",
    "title": "Deutsch für IT-Berufe",
    "level": "B1–B2",
    "syllabus": [
      "Technischer Support – Kundenanfragen bearbeiten"
    ],
    "chapters": [
      {
        "id": "it-ch01",
        "title": "Technischer Support – Kundenanfragen bearbeiten",
        "english": "Technical support",
        "objectives": [
          "Extract issue details.",
          "Ask clarifying questions.",
          "Report and escalate incidents within assigned responsibilities.",
          "Document confirmed resolutions."
        ],
        "podcast": {
          "title": "Kundenorientierter IT-Support",
          "url": "",
          "youtubeId": ""
        },
        "lecture": {
          "title": "Indirekte Fragen und Ticket-Dokumentation",
          "url": "",
          "notes": [
            "Extract issue details.",
            "Ask clarifying questions.",
            "Report and escalate incidents within assigned responsibilities.",
            "Document confirmed resolutions."
          ]
        },
        "grammar": [
          {
            "title": "Indirect questions",
            "rule": "Use ob or a question word; the finite verb is last.",
            "examples": [
              "Können Sie sagen, wann der Fehler auftritt?",
              "Wissen Sie, ob die Verbindung besteht?",
              "Ich möchte wissen, welche Meldung erscheint.",
              "Könnten Sie erklären, was passiert?"
            ]
          },
          {
            "title": "Passive and time clauses",
            "rule": "Use werden plus past participle for actions; temporal subordinate clauses put the finite verb last.",
            "examples": [
              "Das Ticket wird geprüft.",
              "Die Meldungen werden gesammelt.",
              "Nachdem der Test beendet war, wurde das Ergebnis notiert.",
              "Bevor wir etwas ändern, klären wir die Freigabe."
            ]
          }
        ],
        "vocabulary": [
          [
            "die Fehlermeldung",
            "error message"
          ],
          [
            "der Absturz",
            "crash"
          ],
          [
            "der Anhang",
            "attachment"
          ],
          [
            "das Ticketsystem",
            "ticket system"
          ],
          [
            "die Benutzeroberfläche",
            "user interface"
          ],
          [
            "die Störung",
            "incident"
          ],
          [
            "der Neustart",
            "restart"
          ],
          [
            "das Netzwerk",
            "network"
          ],
          [
            "die Verbindung",
            "connection"
          ],
          [
            "die Buchhaltung",
            "accounting"
          ],
          [
            "die Anfrage",
            "request"
          ],
          [
            "der Support",
            "support"
          ],
          [
            "die Ursache",
            "cause"
          ],
          [
            "die Lösung",
            "solution"
          ],
          [
            "die Datenbank",
            "database"
          ],
          [
            "die Ausfallzeit",
            "downtime"
          ],
          [
            "die Freigabe",
            "approval"
          ],
          [
            "die Rückmeldung",
            "feedback"
          ],
          [
            "das Protokoll",
            "log"
          ],
          [
            "die Weiterleitung",
            "escalation"
          ]
        ],
        "tasks": [
          {
            "type": "form",
            "title": "Supportticket",
            "situation": "A user describes an issue.",
            "instruction": "Listen and complete the form in German.",
            "fields": [
              {
                "id": "f0",
                "label": "Name",
                "accepted": [
                  "Sabine Becker"
                ]
              },
              {
                "id": "f1",
                "label": "Abteilung",
                "accepted": [
                  "Buchhaltung"
                ]
              },
              {
                "id": "f2",
                "label": "Programm",
                "accepted": [
                  "E-Mail-Programm",
                  "Mailprogramm"
                ]
              },
              {
                "id": "f3",
                "label": "Auslöser",
                "accepted": [
                  "Anhang öffnen",
                  "beim Öffnen eines Anhangs"
                ]
              },
              {
                "id": "f4",
                "label": "Fehlercode",
                "accepted": [
                  "404",
                  "Code 404"
                ]
              },
              {
                "id": "f5",
                "label": "Bisherige Maßnahme",
                "accepted": [
                  "Computer neu gestartet",
                  "Neustart",
                  "PC neu gestartet"
                ]
              }
            ],
            "audio": "Hallo, hier ist Sabine Becker aus der Buchhaltung. Mein E-Mail-Programm stürzt seit heute Morgen ständig ab, wenn ich einen Anhang öffnen möchte. Die Fehlermeldung lautet Code 404. Ich habe den Computer bereits neu gestartet, aber das Problem besteht weiterhin. Bitte beheben Sie das schnell!",
            "audioUrl": "",
            "id": "it-ch01-task01",
            "grammar": {
              "title": "Indirect questions",
              "items": [
                {
                  "prompt": "Können Sie sagen, wann der Fehler ___? (auftreten)",
                  "accepted": [
                    "auftritt"
                  ]
                },
                {
                  "prompt": "Ich möchte wissen, ___ der Neustart geholfen hat. (ob/dass)",
                  "accepted": [
                    "ob"
                  ]
                },
                {
                  "prompt": "Wissen Sie, welche Meldung ___? (erscheinen)",
                  "accepted": [
                    "erscheint"
                  ]
                }
              ]
            }
          },
          {
            "type": "text",
            "title": "Netzwerkproblem klären",
            "situation": "Nutzer: Seit heute Morgen habe ich keine Netzwerkverbindung.",
            "instruction": "Write three polite questions about onset, other affected devices and the error message.",
            "model": "Könnten Sie mir sagen, wann die Störung begonnen hat? Sind auch andere Geräte betroffen? Welche Fehlermeldung wird angezeigt?",
            "checklist": [
              "Onset",
              "Other devices",
              "Error message"
            ],
            "id": "it-ch01-task02",
            "grammar": {
              "title": "Polite clarification",
              "items": [
                {
                  "prompt": "___ Sie mir sagen, seit wann das Problem besteht? (können, Konjunktiv II)",
                  "accepted": [
                    "Könnten"
                  ]
                },
                {
                  "prompt": "Ich möchte wissen, ob andere Geräte betroffen ___. (sein)",
                  "accepted": [
                    "sind"
                  ]
                },
                {
                  "prompt": "Könnten Sie beschreiben, was genau ___? (passieren)",
                  "accepted": [
                    "passiert"
                  ]
                }
              ]
            }
          },
          {
            "type": "choice",
            "title": "Serverstörung melden",
            "situation": "A server outage is reported shortly before a deadline. You are a helpdesk trainee.",
            "instruction": "Choose the most appropriate professional response.",
            "options": [
              "Ich ändere eigenständig die Serverkonfiguration.",
              "Ich ignoriere die Meldung.",
              "Ich erfasse die Störung, informiere den zuständigen Administrator und kläre die weitere Kommunikation."
            ],
            "correct": 2,
            "explanation": "Record facts and escalate through the approved process rather than making unauthorized changes.",
            "id": "it-ch01-task03",
            "grammar": {
              "title": "Passive",
              "items": [
                {
                  "prompt": "Die Störung ___ erfasst. (werden)",
                  "accepted": [
                    "wird"
                  ]
                },
                {
                  "prompt": "Die Meldungen werden ___. (prüfen)",
                  "accepted": [
                    "geprüft"
                  ]
                },
                {
                  "prompt": "Der Administrator ___ informiert. (werden)",
                  "accepted": [
                    "wird"
                  ]
                }
              ]
            }
          },
          {
            "type": "form",
            "title": "Migrationsprotokoll",
            "situation": "Migration abgeschlossen. Ausfallzeit: 15 Minuten. Betroffene Datenbanken: Sales und HR. Abschluss: 16:45 Uhr. Freigabe: Teamleitung. Weitere Tests: ausstehend.",
            "instruction": "Read the workplace document and transfer the information.",
            "fields": [
              {
                "id": "f0",
                "label": "Status",
                "accepted": [
                  "abgeschlossen"
                ]
              },
              {
                "id": "f1",
                "label": "Ausfallzeit",
                "accepted": [
                  "15 Minuten",
                  "15 min"
                ]
              },
              {
                "id": "f2",
                "label": "Datenbanken",
                "accepted": [
                  "Sales und HR",
                  "Sales, HR"
                ]
              },
              {
                "id": "f3",
                "label": "Abschluss",
                "accepted": [
                  "16:45",
                  "16:45 Uhr"
                ]
              },
              {
                "id": "f4",
                "label": "Freigabe",
                "accepted": [
                  "Teamleitung"
                ]
              },
              {
                "id": "f5",
                "label": "Tests",
                "accepted": [
                  "ausstehend"
                ]
              }
            ],
            "audio": "",
            "audioUrl": "",
            "id": "it-ch01-task04",
            "grammar": {
              "title": "Temporal clauses",
              "items": [
                {
                  "prompt": "Nachdem die Migration beendet ___, wurde das Ergebnis notiert. (sein, Präteritum)",
                  "accepted": [
                    "war"
                  ]
                },
                {
                  "prompt": "___ die Migration lief, war das System nicht verfügbar. (während/ob)",
                  "accepted": [
                    "Während"
                  ]
                },
                {
                  "prompt": "Bevor das Ticket geschlossen wird, ___ wir den Status. (prüfen)",
                  "accepted": [
                    "prüfen"
                  ]
                }
              ]
            }
          },
          {
            "type": "text",
            "title": "Ticketabschluss",
            "situation": "Ticket 218: Anhang lässt sich nicht öffnen. Authorized IT team confirmed damaged update; approved reinstallation completed; opening attachment tested successfully at 11:20. User notified.",
            "instruction": "Write a 60–80 word resolution summary using only confirmed facts.",
            "model": "Ticket 218 betraf eine Störung beim Öffnen eines E-Mail-Anhangs. Nach Angaben des zuständigen IT-Teams war ein beschädigtes Update die Ursache. Die Software wurde nach Freigabe neu installiert. Um 11:20 Uhr wurde das Öffnen eines Anhangs erfolgreich getestet. Die Nutzerin wurde über das Ergebnis informiert. Damit ist die dokumentierte Störung behoben. Weitere Maßnahmen sind in diesem Ticket nicht vermerkt.",
            "checklist": [
              "Ticket and symptom",
              "Confirmed cause",
              "Approved fix and test",
              "Notification"
            ],
            "id": "it-ch01-task05",
            "grammar": {
              "title": "Technical prepositions",
              "items": [
                {
                  "prompt": "Die Meldung steht ___ dem Ticket. (in)",
                  "accepted": [
                    "in"
                  ]
                },
                {
                  "prompt": "Wir informieren das Team ___ die Störung.",
                  "accepted": [
                    "über"
                  ]
                },
                {
                  "prompt": "Die Rückmeldung kommt ___ dem Supportteam.",
                  "accepted": [
                    "von"
                  ]
                }
              ]
            }
          }
        ]
      }
    ]
  },
  {
    "id": "engineering-de",
    "slug": "engineering",
    "title": "Deutsch für Technik und Handwerk",
    "level": "B1–B2",
    "syllabus": [
      "Der erste Tag in der Werkstatt"
    ],
    "chapters": [
      {
        "id": "engineering-ch01",
        "title": "Der erste Tag in der Werkstatt",
        "english": "First day in the workshop",
        "objectives": [
          "Understand supervisor messages.",
          "Clarify instructions and authorization.",
          "Report warning messages without operating equipment independently.",
          "Transfer work order information."
        ],
        "podcast": {
          "title": "Sicherheit am Arbeitsplatz",
          "url": "",
          "youtubeId": ""
        },
        "lecture": {
          "title": "Imperativ und Modalverben im Handwerk",
          "url": "",
          "notes": [
            "Understand supervisor messages.",
            "Clarify instructions and authorization.",
            "Report warning messages without operating equipment independently.",
            "Transfer work order information."
          ]
        },
        "grammar": [
          {
            "title": "Modal verbs and imperative",
            "rule": "Müssen expresses obligation, dürfen permission; the main infinitive goes last. Use Sie imperatives for formal instructions.",
            "examples": [
              "Sie müssen die Hinweise lesen.",
              "Sie dürfen den Bereich nicht betreten.",
              "Lesen Sie bitte den Auftrag.",
              "Fragen Sie bei Unklarheiten nach."
            ]
          },
          {
            "title": "Negation, dative and past",
            "rule": "Use kein for indefinite nouns, nicht for other negation. Mit, nach, aus and von take dative. Perfekt uses an auxiliary and participle.",
            "examples": [
              "Die Freigabe liegt nicht vor.",
              "Es gibt keine Rückmeldung.",
              "Der Auftrag kommt von der Teamleitung.",
              "Wir haben die Angaben notiert."
            ]
          }
        ],
        "vocabulary": [
          [
            "die Werkstatt",
            "workshop"
          ],
          [
            "die Schutzbrille",
            "safety goggles"
          ],
          [
            "die Sicherheitsschuhe",
            "safety shoes"
          ],
          [
            "die Fräsmaschine",
            "milling machine"
          ],
          [
            "die Schutzabdeckung",
            "protective cover"
          ],
          [
            "das Prüfprotokoll",
            "inspection log"
          ],
          [
            "die Wartung",
            "maintenance"
          ],
          [
            "der Auftrag",
            "work order"
          ],
          [
            "das Bauteil",
            "component"
          ],
          [
            "die Halle",
            "hall"
          ],
          [
            "die Freigabe",
            "authorization"
          ],
          [
            "die Einweisung",
            "briefing"
          ],
          [
            "die Warnleuchte",
            "warning light"
          ],
          [
            "die Störung",
            "fault"
          ],
          [
            "die Teamleitung",
            "team leader"
          ],
          [
            "das Werkzeug",
            "tool"
          ],
          [
            "die Dichtung",
            "seal"
          ],
          [
            "die Kontrolle",
            "check"
          ],
          [
            "der Bericht",
            "report"
          ],
          [
            "die Rückfrage",
            "clarification"
          ]
        ],
        "tasks": [
          {
            "type": "form",
            "title": "Arbeitsauftrag erfassen",
            "situation": "A supervisor gives a fictional briefing. This is language practice, not an instruction to operate equipment.",
            "instruction": "Listen and complete the form in German.",
            "fields": [
              {
                "id": "f0",
                "label": "Ansprechpartner im Gespräch",
                "accepted": [
                  "Jan"
                ]
              },
              {
                "id": "f1",
                "label": "Maschine",
                "accepted": [
                  "Fräsmaschine"
                ]
              },
              {
                "id": "f2",
                "label": "Schutzausrüstung",
                "accepted": [
                  "Schutzbrille und Sicherheitsschuhe",
                  "Schutzbrille, Sicherheitsschuhe"
                ]
              },
              {
                "id": "f3",
                "label": "Halle",
                "accepted": [
                  "3",
                  "Halle 3"
                ]
              },
              {
                "id": "f4",
                "label": "Frist",
                "accepted": [
                  "14 Uhr",
                  "14:00"
                ]
              },
              {
                "id": "f5",
                "label": "Dokument",
                "accepted": [
                  "Prüfprotokoll"
                ]
              }
            ],
            "audio": "Hallo Jan! Bitte lies vor Arbeitsbeginn die Hinweise zur Fräsmaschine. Trage deine Schutzbrille und Sicherheitsschuhe. Die Bauteile aus Halle 3 sind bis 14 Uhr für die Kontrolle vorgesehen. Frage bei der Teamleitung nach der Freigabe. Die Ergebnisse gehören in das Prüfprotokoll.",
            "audioUrl": "",
            "id": "engineering-ch01-task01",
            "grammar": {
              "title": "Modal verbs",
              "items": [
                {
                  "prompt": "Sie ___ die Hinweise lesen. (müssen)",
                  "accepted": [
                    "müssen"
                  ]
                },
                {
                  "prompt": "Jan ___ bei Unklarheiten nachfragen. (sollen)",
                  "accepted": [
                    "soll"
                  ]
                },
                {
                  "prompt": "Wir ___ ohne Freigabe nicht beginnen. (dürfen)",
                  "accepted": [
                    "dürfen"
                  ]
                }
              ]
            }
          },
          {
            "type": "text",
            "title": "Einweisung klären",
            "situation": "You are new in the workshop. The supervisor mentions a work order but your authorization is not clear.",
            "instruction": "Write three questions about briefing, responsible supervisor and approval.",
            "model": "Könnten Sie mir erklären, wann die Einweisung stattfindet? Wer ist für den Auftrag zuständig? Liegt die Freigabe bereits vor?",
            "checklist": [
              "Briefing",
              "Responsible person",
              "Authorization"
            ],
            "id": "engineering-ch01-task02",
            "grammar": {
              "title": "Imperative and questions",
              "items": [
                {
                  "prompt": "___ Sie bitte den Auftrag. (lesen)",
                  "accepted": [
                    "Lesen"
                  ]
                },
                {
                  "prompt": "___ Sie bitte bei der Teamleitung nach. (fragen)",
                  "accepted": [
                    "Fragen"
                  ]
                },
                {
                  "prompt": "Könnten Sie die Freigabe ___? (klären)",
                  "accepted": [
                    "klären"
                  ]
                }
              ]
            }
          },
          {
            "type": "choice",
            "title": "Warnmeldung weitergeben",
            "situation": "A warning light is reported on a machine; you are a new trainee.",
            "instruction": "Choose the most appropriate professional response.",
            "options": [
              "Ich setze die Arbeit ohne Rückfrage fort.",
              "Ich melde die Warnung sofort der zuständigen Person und halte mich an die örtlichen Sicherheitsanweisungen.",
              "Ich ändere die Einstellungen selbst."
            ],
            "correct": 1,
            "explanation": "Communicate the warning and follow the authorized safety procedure; this course does not teach equipment operation.",
            "id": "engineering-ch01-task03",
            "grammar": {
              "title": "Negation",
              "items": [
                {
                  "prompt": "Es liegt ___ Freigabe vor. (kein)",
                  "accepted": [
                    "keine"
                  ]
                },
                {
                  "prompt": "Die Warnung ist ___ geklärt. (nicht)",
                  "accepted": [
                    "nicht"
                  ]
                },
                {
                  "prompt": "Es gibt ___ Rückmeldung. (kein)",
                  "accepted": [
                    "keine"
                  ]
                }
              ]
            }
          },
          {
            "type": "form",
            "title": "Auftragsdaten übertragen",
            "situation": "Auftrag W-204. Halle 3. Bauteil: Dichtung. Menge: 12 Stück. Zuständig: Teamleitung Frau Klein. Frist: 14 Uhr. Status: Freigabe ausstehend.",
            "instruction": "Read the workplace document and transfer the information.",
            "fields": [
              {
                "id": "f0",
                "label": "Auftrag",
                "accepted": [
                  "W-204"
                ]
              },
              {
                "id": "f1",
                "label": "Halle",
                "accepted": [
                  "3",
                  "Halle 3"
                ]
              },
              {
                "id": "f2",
                "label": "Bauteil",
                "accepted": [
                  "Dichtung"
                ]
              },
              {
                "id": "f3",
                "label": "Menge",
                "accepted": [
                  "12",
                  "12 Stück"
                ]
              },
              {
                "id": "f4",
                "label": "Zuständig",
                "accepted": [
                  "Frau Klein",
                  "Teamleitung Frau Klein"
                ]
              },
              {
                "id": "f5",
                "label": "Frist",
                "accepted": [
                  "14 Uhr",
                  "14:00"
                ]
              },
              {
                "id": "f6",
                "label": "Status",
                "accepted": [
                  "Freigabe ausstehend",
                  "ausstehend"
                ]
              }
            ],
            "audio": "",
            "audioUrl": "",
            "id": "engineering-ch01-task04",
            "grammar": {
              "title": "Dative prepositions",
              "items": [
                {
                  "prompt": "Der Auftrag kommt von ___ Teamleitung. (die)",
                  "accepted": [
                    "der"
                  ]
                },
                {
                  "prompt": "Die Teile kommen aus ___ Halle. (die)",
                  "accepted": [
                    "der"
                  ]
                },
                {
                  "prompt": "Wir sprechen mit ___ Vorgesetzten. (dem/den)",
                  "accepted": [
                    "dem"
                  ]
                }
              ]
            }
          },
          {
            "type": "text",
            "title": "Arbeitsstand dokumentieren",
            "situation": "W-204: 12 Dichtungen erfasst; Unterlagen geprüft; Teamleitung informiert at 13:40. Approval still pending; no machine operation recorded.",
            "instruction": "Write a 50–70 word status report.",
            "model": "Zum Auftrag W-204 wurden zwölf Dichtungen erfasst. Die vorliegenden Unterlagen wurden geprüft und die Angaben im Protokoll notiert. Die zuständige Teamleitung wurde um 13:40 Uhr über den aktuellen Arbeitsstand informiert. Die Freigabe steht noch aus. Ein Einsatz der Maschine ist nicht dokumentiert. Weitere Arbeiten werden erst nach Rücksprache mit der zuständigen Person abgestimmt.",
            "checklist": [
              "Order and quantity",
              "Completed documentation",
              "Notification time",
              "Pending approval"
            ],
            "id": "engineering-ch01-task05",
            "grammar": {
              "title": "Past tense",
              "items": [
                {
                  "prompt": "Wir haben die Angaben ___. (notieren)",
                  "accepted": [
                    "notiert"
                  ]
                },
                {
                  "prompt": "Die Unterlagen wurden ___. (prüfen)",
                  "accepted": [
                    "geprüft"
                  ]
                },
                {
                  "prompt": "Die Teamleitung ___ um 13:40 informiert. (werden, Präteritum)",
                  "accepted": [
                    "wurde"
                  ]
                }
              ]
            }
          }
        ]
      }
    ]
  },
  {
    "id": "business-de",
    "slug": "business",
    "title": "Deutsch für Wirtschaft und Verwaltung",
    "level": "B1–C1",
    "syllabus": [
      "Professionelle Kommunikation im Büro"
    ],
    "chapters": [
      {
        "id": "business-ch01",
        "title": "Professionelle Kommunikation im Büro",
        "english": "Professional office communication",
        "objectives": [
          "Record appointment requests.",
          "Negotiate alternative dates.",
          "Communicate agenda changes.",
          "Draft formal requests."
        ],
        "podcast": {
          "title": "Moderne Bürokorrespondenz",
          "url": "",
          "youtubeId": ""
        },
        "lecture": {
          "title": "Satzverbindungen und formelle Korrespondenz",
          "url": "",
          "notes": [
            "Record appointment requests.",
            "Negotiate alternative dates.",
            "Communicate agenda changes.",
            "Draft formal requests."
          ]
        },
        "grammar": [
          {
            "title": "Connectors and genitive",
            "rule": "Aufgrund and während can introduce genitive noun phrases. Obwohl and falls introduce verb-final clauses; trotzdem and deshalb take verb-second order.",
            "examples": [
              "Aufgrund des Termins bin ich verhindert.",
              "Obwohl der Termin ausfällt, bleibt die Tagesordnung bestehen.",
              "Falls Sie Zeit haben, melden Sie sich bitte.",
              "Der Termin entfällt, deshalb informieren wir das Team."
            ]
          },
          {
            "title": "Formal relative clauses",
            "rule": "The preposition determines the relative pronoun case. Use precise formal noun-verb combinations.",
            "examples": [
              "Das ist der Termin, an dem ich teilnehme.",
              "Das ist die Sitzung, über die wir sprechen.",
              "Wir bitten um Rückmeldung.",
              "Wir nehmen Kontakt mit dem Lieferanten auf."
            ]
          }
        ],
        "vocabulary": [
          [
            "die Tagesordnung",
            "agenda"
          ],
          [
            "die Bestätigung",
            "confirmation"
          ],
          [
            "das Protokoll",
            "minutes"
          ],
          [
            "die Geschäftsleitung",
            "management"
          ],
          [
            "der Kostenvoranschlag",
            "estimate"
          ],
          [
            "der Termin",
            "appointment"
          ],
          [
            "die Besprechung",
            "meeting"
          ],
          [
            "die Abteilung",
            "department"
          ],
          [
            "das Budget",
            "budget"
          ],
          [
            "die Werbekampagne",
            "advertising campaign"
          ],
          [
            "die Anfrage",
            "inquiry"
          ],
          [
            "das Angebot",
            "quotation"
          ],
          [
            "die Rückmeldung",
            "response"
          ],
          [
            "die Frist",
            "deadline"
          ],
          [
            "die Verschiebung",
            "rescheduling"
          ],
          [
            "die Sitzung",
            "meeting"
          ],
          [
            "der Vorsitz",
            "chair"
          ],
          [
            "die Abstimmung",
            "vote"
          ],
          [
            "der Lieferant",
            "supplier"
          ],
          [
            "die Korrespondenz",
            "correspondence"
          ]
        ],
        "tasks": [
          {
            "type": "form",
            "title": "Terminanfrage",
            "situation": "A business partner leaves a message.",
            "instruction": "Listen and complete the form in German.",
            "fields": [
              {
                "id": "f0",
                "label": "Anruferin",
                "accepted": [
                  "Frau Dr. Weber",
                  "Dr. Weber"
                ]
              },
              {
                "id": "f1",
                "label": "Organisation",
                "accepted": [
                  "Marketingverband"
                ]
              },
              {
                "id": "f2",
                "label": "Gesprächspartner",
                "accepted": [
                  "Herr Schneider",
                  "Herrn Schneider"
                ]
              },
              {
                "id": "f3",
                "label": "Datum",
                "accepted": [
                  "18.11",
                  "18. November",
                  "18.11."
                ]
              },
              {
                "id": "f4",
                "label": "Uhrzeit",
                "accepted": [
                  "10:30",
                  "10:30 Uhr"
                ]
              },
              {
                "id": "f5",
                "label": "Themen",
                "accepted": [
                  "Budget und Werbekampagne",
                  "Budget, Werbekampagne"
                ]
              },
              {
                "id": "f6",
                "label": "Bestätigung",
                "accepted": [
                  "per E-Mail",
                  "E-Mail"
                ]
              }
            ],
            "audio": "Guten Tag, hier spricht Frau Dr. Weber vom Marketingverband. Ich möchte einen Termin mit Herrn Schneider vereinbaren. Passt es ihm am 18. November um 10:30 Uhr? Wir müssten das neue Budget und die Werbekampagne besprechen. Bitte senden Sie mir eine Bestätigung per E-Mail!",
            "audioUrl": "",
            "id": "business-ch01-task01",
            "grammar": {
              "title": "Genitive",
              "items": [
                {
                  "prompt": "Aufgrund ___ Termins bin ich verhindert. (der)",
                  "accepted": [
                    "des"
                  ]
                },
                {
                  "prompt": "Während ___ Sitzung bin ich nicht erreichbar. (die)",
                  "accepted": [
                    "der"
                  ]
                },
                {
                  "prompt": "Wegen ___ Budgets ist eine Rückfrage nötig. (das)",
                  "accepted": [
                    "des"
                  ]
                }
              ]
            }
          },
          {
            "type": "text",
            "title": "Alternativtermin anbieten",
            "situation": "Herr Schneider is unavailable on 18 November. An alternative slot is 20 November at 11:00.",
            "instruction": "Write a polite reply explaining the conflict and offering the alternative.",
            "model": "Vielen Dank für Ihre Anfrage. Leider ist Herr Schneider am 18. November verhindert. Würde Ihnen der 20. November um 11 Uhr passen? Über eine kurze Rückmeldung würden wir uns freuen.",
            "checklist": [
              "Acknowledgment",
              "Original conflict",
              "Alternative date and time",
              "Request confirmation"
            ],
            "id": "business-ch01-task02",
            "grammar": {
              "title": "Concession",
              "items": [
                {
                  "prompt": "___ der Termin nicht passt, können wir eine Alternative anbieten. (obwohl)",
                  "accepted": [
                    "Obwohl"
                  ]
                },
                {
                  "prompt": "Der Termin entfällt; ___ bleiben die Themen aktuell. (trotzdem)",
                  "accepted": [
                    "trotzdem"
                  ]
                },
                {
                  "prompt": "Obwohl er verhindert ___, antwortet er. (sein)",
                  "accepted": [
                    "ist"
                  ]
                }
              ]
            }
          },
          {
            "type": "choice",
            "title": "Sitzungsänderung",
            "situation": "A presenter cancels shortly before a management meeting.",
            "instruction": "Choose the most appropriate professional response.",
            "options": [
              "Ich informiere die Teilnehmenden, stimme die Änderung mit der Sitzungsleitung ab und stelle vorhandene Unterlagen bereit.",
              "Ich sage die Sitzung ohne Rücksprache ab.",
              "Ich verschweige die Änderung."
            ],
            "correct": 0,
            "explanation": "Communicate promptly and coordinate with the authorized meeting chair.",
            "id": "business-ch01-task03",
            "grammar": {
              "title": "Conditions",
              "items": [
                {
                  "prompt": "___ die Referentin absagt, informieren wir das Team. (falls)",
                  "accepted": [
                    "Falls"
                  ]
                },
                {
                  "prompt": "Wenn die Leitung zustimmt, ___ wir die Tagesordnung. (ändern)",
                  "accepted": [
                    "ändern"
                  ]
                },
                {
                  "prompt": "Falls Fragen offen ___, melden wir uns. (bleiben)",
                  "accepted": [
                    "bleiben"
                  ]
                }
              ]
            }
          },
          {
            "type": "form",
            "title": "Tagesordnung übertragen",
            "situation": "Sitzung: 20. November, 11 Uhr, Raum 402. Vorsitz: Frau Dr. Weber. Marketing: Kampagnenbericht. Finanzen: Abstimmung über Ausgaben im vierten Quartal. Protokoll: Herr Klein.",
            "instruction": "Read the workplace document and transfer the information.",
            "fields": [
              {
                "id": "f0",
                "label": "Datum",
                "accepted": [
                  "20. November",
                  "20.11"
                ]
              },
              {
                "id": "f1",
                "label": "Uhrzeit",
                "accepted": [
                  "11 Uhr",
                  "11:00"
                ]
              },
              {
                "id": "f2",
                "label": "Raum",
                "accepted": [
                  "402",
                  "Raum 402"
                ]
              },
              {
                "id": "f3",
                "label": "Vorsitz",
                "accepted": [
                  "Frau Dr. Weber",
                  "Dr. Weber"
                ]
              },
              {
                "id": "f4",
                "label": "Abstimmung",
                "accepted": [
                  "Ausgaben im vierten Quartal",
                  "Ausgaben Q4"
                ]
              },
              {
                "id": "f5",
                "label": "Protokoll",
                "accepted": [
                  "Herr Klein"
                ]
              }
            ],
            "audio": "",
            "audioUrl": "",
            "id": "business-ch01-task04",
            "grammar": {
              "title": "Relative clauses",
              "items": [
                {
                  "prompt": "Das ist der Raum, in ___ die Sitzung stattfindet.",
                  "accepted": [
                    "dem"
                  ]
                },
                {
                  "prompt": "Das ist die Kollegin, mit ___ wir sprechen.",
                  "accepted": [
                    "der"
                  ]
                },
                {
                  "prompt": "Das sind die Themen, über ___ wir abstimmen.",
                  "accepted": [
                    "die"
                  ]
                }
              ]
            }
          },
          {
            "type": "text",
            "title": "Angebot anfragen",
            "situation": "Request an estimate for 20 office chairs, delivery to your office by 15 December, with delivery costs and payment conditions. Reply requested by 25 November.",
            "instruction": "Write a formal 70–90 word email.",
            "model": "Sehr geehrte Damen und Herren, für die Ausstattung unseres Büros benötigen wir zwanzig Bürostühle. Wir bitten Sie daher um die Zusendung eines detaillierten Angebots. Bitte führen Sie darin den Einzelpreis, den Gesamtpreis sowie die Lieferkosten und Zahlungsbedingungen auf. Die Lieferung sollte möglichst bis zum 15. Dezember erfolgen. Teilen Sie uns bitte mit, ob dieser Termin möglich ist. Über eine Rückmeldung bis zum 25. November würden wir uns freuen. Vielen Dank im Voraus. Mit freundlichen Grüßen",
            "checklist": [
              "Quantity and item",
              "Delivery date and costs",
              "Payment terms",
              "Reply deadline",
              "Formal register"
            ],
            "id": "business-ch01-task05",
            "grammar": {
              "title": "Formal expressions",
              "items": [
                {
                  "prompt": "Wir bitten ___ ein Angebot.",
                  "accepted": [
                    "um"
                  ]
                },
                {
                  "prompt": "Wir nehmen Kontakt ___ dem Lieferanten auf.",
                  "accepted": [
                    "mit"
                  ]
                },
                {
                  "prompt": "Vielen Dank ___ Voraus.",
                  "accepted": [
                    "im"
                  ]
                }
              ]
            }
          }
        ]
      }
    ]
  },
  {
    "id": "logistics-de",
    "slug": "logistics",
    "title": "Deutsch für Logistik und Transport",
    "level": "A2–B1",
    "syllabus": [
      "Warenannahme und Lieferkontrolle"
    ],
    "chapters": [
      {
        "id": "logistics-ch01",
        "title": "Warenannahme und Lieferkontrolle",
        "english": "Receiving goods and delivery checks",
        "objectives": [
          "Record delivery details.",
          "Clarify missing items.",
          "Report visible discrepancies to the responsible team.",
          "Read and document delivery notes."
        ],
        "podcast": {
          "title": "Effiziente Warenannahme",
          "url": "",
          "youtubeId": ""
        },
        "lecture": {
          "title": "Wechselpräpositionen im Lager",
          "url": "",
          "notes": [
            "Record delivery details.",
            "Clarify missing items.",
            "Report visible discrepancies to the responsible team.",
            "Read and document delivery notes."
          ]
        },
        "grammar": [
          {
            "title": "Two-way prepositions",
            "rule": "Use dative for location (wo?) and accusative for destination (wohin?).",
            "examples": [
              "Die Kartons stehen auf der Palette.",
              "Der Fahrer stellt die Kartons auf die Palette.",
              "Die Ware liegt im Lager.",
              "Die Ware kommt ins Lager."
            ]
          },
          {
            "title": "State and reasons",
            "rule": "Use sein plus participle to describe a state. Weil and dass place the finite verb last.",
            "examples": [
              "Der Karton ist beschädigt.",
              "Die Siegel sind geöffnet.",
              "Ich melde den Schaden, weil zwei Kartons beschädigt sind.",
              "Wir stellen fest, dass zwei Kartons fehlen."
            ]
          }
        ],
        "vocabulary": [
          [
            "der Lieferschein",
            "delivery note"
          ],
          [
            "die Palette",
            "pallet"
          ],
          [
            "der Frachtbrief",
            "waybill"
          ],
          [
            "die Beschädigung",
            "damage"
          ],
          [
            "der Gabelstapler",
            "forklift"
          ],
          [
            "die Warenannahme",
            "goods receipt"
          ],
          [
            "die Lieferung",
            "delivery"
          ],
          [
            "die Spedition",
            "carrier"
          ],
          [
            "der Karton",
            "box"
          ],
          [
            "die Ersatzteile",
            "spare parts"
          ],
          [
            "die Menge",
            "quantity"
          ],
          [
            "die Abweichung",
            "discrepancy"
          ],
          [
            "das Lager",
            "warehouse"
          ],
          [
            "die Lagerzone",
            "storage zone"
          ],
          [
            "das Gewicht",
            "weight"
          ],
          [
            "die Sendung",
            "shipment"
          ],
          [
            "das Siegel",
            "seal"
          ],
          [
            "der Lieferant",
            "supplier"
          ],
          [
            "der Vermerk",
            "note"
          ],
          [
            "die Ersatzlieferung",
            "replacement delivery"
          ]
        ],
        "tasks": [
          {
            "type": "form",
            "title": "Warenannahmeformular",
            "situation": "A delivery driver provides shipment information.",
            "instruction": "Listen and complete the form in German.",
            "fields": [
              {
                "id": "f0",
                "label": "Spedition",
                "accepted": [
                  "Spedition Schulze",
                  "Schulze"
                ]
              },
              {
                "id": "f1",
                "label": "Empfänger",
                "accepted": [
                  "TransLog",
                  "Firma TransLog"
                ]
              },
              {
                "id": "f2",
                "label": "Paletten",
                "accepted": [
                  "12",
                  "12 Paletten"
                ]
              },
              {
                "id": "f3",
                "label": "Ware",
                "accepted": [
                  "Ersatzteile"
                ]
              },
              {
                "id": "f4",
                "label": "Frachtbriefnummer",
                "accepted": [
                  "TL-884"
                ]
              },
              {
                "id": "f5",
                "label": "Beschädigte Kartons",
                "accepted": [
                  "2",
                  "zwei",
                  "2 Kartons"
                ]
              },
              {
                "id": "f6",
                "label": "Palette",
                "accepted": [
                  "3",
                  "Palette 3"
                ]
              }
            ],
            "audio": "Guten Morgen! Hier ist die Spedition Schulze. Ich liefere 12 Paletten Ersatzteile für die Firma TransLog. Die Frachtbriefnummer lautet TL-884. Bitte prüfen Sie die Kartons auf Beschädigungen. Zwei Kartons auf Palette 3 sind eingedrückt. Bitte vermerken Sie das auf dem Lieferschein!",
            "audioUrl": "",
            "id": "logistics-ch01-task01",
            "grammar": {
              "title": "Location and destination",
              "items": [
                {
                  "prompt": "Die Kartons stehen auf ___ Palette. (die)",
                  "accepted": [
                    "der"
                  ]
                },
                {
                  "prompt": "Die Kartons kommen auf ___ Palette. (die)",
                  "accepted": [
                    "die"
                  ]
                },
                {
                  "prompt": "Die Ware liegt in ___ Lager. (das)",
                  "accepted": [
                    "dem"
                  ]
                }
              ]
            }
          },
          {
            "type": "text",
            "title": "Fehlende Kartons melden",
            "situation": "Lieferschein: 10 Kartons. Tatsächlich angekommen: 8 Kartons.",
            "instruction": "Write two polite sentences notifying the driver and requesting a written note.",
            "model": "Laut Lieferschein sollten zehn Kartons ankommen, aber es sind nur acht da. Könnten Sie bitte die zwei fehlenden Kartons auf dem Lieferschein vermerken?",
            "checklist": [
              "Expected quantity",
              "Actual quantity",
              "Request a note"
            ],
            "id": "logistics-ch01-task02",
            "grammar": {
              "title": "Directional prepositions",
              "items": [
                {
                  "prompt": "Die Sendung kommt in ___ Lager. (das)",
                  "accepted": [
                    "das"
                  ]
                },
                {
                  "prompt": "Die Ware steht neben ___ Tür. (die)",
                  "accepted": [
                    "der"
                  ]
                },
                {
                  "prompt": "Bitte schreiben Sie den Vermerk auf ___ Lieferschein. (der)",
                  "accepted": [
                    "den"
                  ]
                }
              ]
            }
          },
          {
            "type": "choice",
            "title": "Beschädigte Sendung",
            "situation": "A shipment arrives with crushed boxes and open seals.",
            "instruction": "Choose the most appropriate professional response.",
            "options": [
              "Ich bestätige ohne Prüfung, dass alles in Ordnung ist.",
              "Ich dokumentiere die sichtbaren Schäden und informiere die zuständige Person, bevor über die Annahme entschieden wird.",
              "Ich entsorge die Kartons ohne Rücksprache."
            ],
            "correct": 1,
            "explanation": "Record visible facts and refer acceptance decisions to authorized staff.",
            "id": "logistics-ch01-task03",
            "grammar": {
              "title": "State passive",
              "items": [
                {
                  "prompt": "Der Karton ___ beschädigt. (sein)",
                  "accepted": [
                    "ist"
                  ]
                },
                {
                  "prompt": "Die Siegel ___ geöffnet. (sein)",
                  "accepted": [
                    "sind"
                  ]
                },
                {
                  "prompt": "Die Ware ist noch nicht ___. (prüfen)",
                  "accepted": [
                    "geprüft"
                  ]
                }
              ]
            }
          },
          {
            "type": "form",
            "title": "Frachtbrief übertragen",
            "situation": "Frachtbrief 4492. Ware: Ersatzteile. Gewicht: 450 kg. Menge: 12 Paletten. Lagerzone B-12. Empfänger: TransLog. Status: Kontrolle ausstehend.",
            "instruction": "Read the workplace document and transfer the information.",
            "fields": [
              {
                "id": "f0",
                "label": "Frachtbrief",
                "accepted": [
                  "4492"
                ]
              },
              {
                "id": "f1",
                "label": "Ware",
                "accepted": [
                  "Ersatzteile"
                ]
              },
              {
                "id": "f2",
                "label": "Gewicht",
                "accepted": [
                  "450 kg",
                  "450kg"
                ]
              },
              {
                "id": "f3",
                "label": "Menge",
                "accepted": [
                  "12",
                  "12 Paletten"
                ]
              },
              {
                "id": "f4",
                "label": "Lagerzone",
                "accepted": [
                  "B-12"
                ]
              },
              {
                "id": "f5",
                "label": "Empfänger",
                "accepted": [
                  "TransLog"
                ]
              },
              {
                "id": "f6",
                "label": "Status",
                "accepted": [
                  "Kontrolle ausstehend",
                  "ausstehend"
                ]
              }
            ],
            "audio": "",
            "audioUrl": "",
            "id": "logistics-ch01-task04",
            "grammar": {
              "title": "Numbers and units",
              "items": [
                {
                  "prompt": "450 kg = 450 ___. (unit in German)",
                  "accepted": [
                    "Kilogramm"
                  ]
                },
                {
                  "prompt": "12 Paletten und 2 Paletten sind ___ Paletten.",
                  "accepted": [
                    "14",
                    "vierzehn"
                  ]
                },
                {
                  "prompt": "Ein Karton, zwei ___.",
                  "accepted": [
                    "Kartons"
                  ]
                }
              ]
            }
          },
          {
            "type": "text",
            "title": "Schadensmeldung",
            "situation": "Shipment TL-884 from Spedition Schulze: 12 pallets of spare parts; two crushed cartons on pallet 3. Visible damage documented; contents not yet checked. Ask supplier about next steps.",
            "instruction": "Write a 50–70 word email.",
            "model": "Sehr geehrte Damen und Herren, bei der heutigen Lieferung mit der Frachtbriefnummer TL-884 sind uns zwei eingedrückte Kartons auf Palette 3 aufgefallen. Die Lieferung umfasst zwölf Paletten Ersatzteile. Der sichtbare Schaden wurde dokumentiert. Der Inhalt der Kartons wurde noch nicht geprüft. Bitte teilen Sie uns mit, wie wir weiter vorgehen sollen. Vielen Dank für Ihre Rückmeldung. Mit freundlichen Grüßen",
            "checklist": [
              "Shipment ID and quantity",
              "Visible damage",
              "Unknown contents",
              "Request next steps"
            ],
            "id": "logistics-ch01-task05",
            "grammar": {
              "title": "Complaint connectors",
              "items": [
                {
                  "prompt": "Wir melden den Schaden, weil zwei Kartons beschädigt ___. (sein)",
                  "accepted": [
                    "sind"
                  ]
                },
                {
                  "prompt": "Wir stellen fest, ___ zwei Kartons fehlen. (dass/ob)",
                  "accepted": [
                    "dass"
                  ]
                },
                {
                  "prompt": "Der Inhalt ist ungeprüft, ___ fragen wir nach. (deshalb/weil)",
                  "accepted": [
                    "deshalb"
                  ]
                }
              ]
            }
          }
        ]
      }
    ]
  },
  {
    "id": "ausbildung-de",
    "slug": "ausbildung",
    "title": "Deutsch für Beruf und Ausbildung",
    "level": "A2–B1",
    "syllabus": [
      "Der erste Arbeitstag"
    ],
    "chapters": [
      {
        "id": "ausbildung-ch01",
        "title": "Der erste Arbeitstag",
        "english": "First day at work",
        "objectives": [
          "Introduce yourself in writing.",
          "Understand schedules and roles.",
          "Clarify conflicts respectfully.",
          "Write a workplace absence message."
        ],
        "podcast": {
          "title": "Erfolgreich im Beruf starten",
          "url": "",
          "youtubeId": ""
        },
        "lecture": {
          "title": "Trennbare und reflexive Verben im Berufsalltag",
          "url": "",
          "notes": [
            "Introduce yourself in writing.",
            "Understand schedules and roles.",
            "Clarify conflicts respectfully.",
            "Write a workplace absence message."
          ]
        },
        "grammar": [
          {
            "title": "Reflexive verbs",
            "rule": "Use mich with ich, dich with du, sich with er/sie/Sie. Some verbs use dative, e.g. sich etwas notieren.",
            "examples": [
              "Ich stelle mich vor.",
              "Sie freut sich auf die Arbeit.",
              "Können Sie sich vorstellen?",
              "Ich notiere mir den Termin."
            ]
          },
          {
            "title": "Separable verbs and time",
            "rule": "In main clauses the prefix goes last; use am for days, um for times, von … bis for ranges.",
            "examples": [
              "Ich fange um acht Uhr an.",
              "Wir lernen das Team kennen.",
              "Am Donnerstag ist Berufsschule.",
              "Ich arbeite von acht bis sechzehn Uhr."
            ]
          }
        ],
        "vocabulary": [
          [
            "die Auszubildende",
            "apprentice"
          ],
          [
            "der Auszubildende",
            "apprentice"
          ],
          [
            "der Dienstplan",
            "shift schedule"
          ],
          [
            "die Einarbeitung",
            "onboarding"
          ],
          [
            "die Personalabteilung",
            "HR department"
          ],
          [
            "die Buchhaltung",
            "accounting"
          ],
          [
            "die Ansprechpartnerin",
            "contact person"
          ],
          [
            "der Arbeitstag",
            "workday"
          ],
          [
            "die Arbeitszeit",
            "working hours"
          ],
          [
            "die Berufsschule",
            "vocational school"
          ],
          [
            "die Schicht",
            "shift"
          ],
          [
            "die Pause",
            "break"
          ],
          [
            "die Aufgabe",
            "task"
          ],
          [
            "die Zusammenarbeit",
            "cooperation"
          ],
          [
            "die Vorstellung",
            "introduction"
          ],
          [
            "die Rückfrage",
            "follow-up question"
          ],
          [
            "die Abwesenheit",
            "absence"
          ],
          [
            "die Krankmeldung",
            "sick notification"
          ],
          [
            "die Bescheinigung",
            "certificate"
          ],
          [
            "die Änderung",
            "change"
          ]
        ],
        "tasks": [
          {
            "type": "form",
            "title": "Ausbildungsstart erfassen",
            "situation": "A new apprentice introduces herself.",
            "instruction": "Listen and complete the form in German.",
            "fields": [
              {
                "id": "f0",
                "label": "Name",
                "accepted": [
                  "Sarah Neumann"
                ]
              },
              {
                "id": "f1",
                "label": "Rolle",
                "accepted": [
                  "Auszubildende",
                  "Azubi"
                ]
              },
              {
                "id": "f2",
                "label": "Bereich",
                "accepted": [
                  "Büromanagement"
                ]
              },
              {
                "id": "f3",
                "label": "Arbeitsbeginn",
                "accepted": [
                  "08:00",
                  "8 Uhr",
                  "08:00 Uhr"
                ]
              },
              {
                "id": "f4",
                "label": "Ansprechpartnerin",
                "accepted": [
                  "Frau Hoffmann"
                ]
              },
              {
                "id": "f5",
                "label": "Abteilungen",
                "accepted": [
                  "Personal und Buchhaltung",
                  "Personalabteilung und Buchhaltung"
                ]
              }
            ],
            "audio": "Guten Tag! Ich bin Sarah Neumann, die neue Auszubildende im Büromanagement. Meine Arbeitszeit beginnt täglich um 08:00 Uhr. Meine Ansprechpartnerin ist Frau Hoffmann. Heute werde ich die Abteilungen Personal und Buchhaltung kennenlernen. Ich freue mich sehr auf die Zusammenarbeit!",
            "audioUrl": "",
            "id": "ausbildung-ch01-task01",
            "grammar": {
              "title": "Reflexive pronouns",
              "items": [
                {
                  "prompt": "Ich stelle ___ vor.",
                  "accepted": [
                    "mich"
                  ]
                },
                {
                  "prompt": "Sarah freut ___ auf die Arbeit.",
                  "accepted": [
                    "sich"
                  ]
                },
                {
                  "prompt": "Ich notiere ___ den Termin. (Dativ)",
                  "accepted": [
                    "mir"
                  ]
                }
              ]
            }
          },
          {
            "type": "text",
            "title": "Sich vorstellen",
            "situation": "You are fictional apprentice Alex, starting in office management. You want to learn scheduling and customer communication.",
            "instruction": "Write a three-sentence introduction to your team.",
            "model": "Guten Morgen! Ich heiße Alex und beginne heute meine Ausbildung im Büromanagement. Ich möchte lernen, wie man Termine organisiert und mit Kunden kommuniziert. Ich freue mich auf die Zusammenarbeit.",
            "checklist": [
              "Name and role",
              "Two learning goals",
              "Friendly register"
            ],
            "id": "ausbildung-ch01-task02",
            "grammar": {
              "title": "Separable verbs",
              "items": [
                {
                  "prompt": "Ich fange heute ___. (anfangen)",
                  "accepted": [
                    "an"
                  ]
                },
                {
                  "prompt": "Wir lernen das Team ___. (kennenlernen)",
                  "accepted": [
                    "kennen"
                  ]
                },
                {
                  "prompt": "Ich stelle mich kurz ___. (vorstellen)",
                  "accepted": [
                    "vor"
                  ]
                }
              ]
            }
          },
          {
            "type": "choice",
            "title": "Dienstplan-Konflikt",
            "situation": "Your Thursday vocational school session conflicts with a work shift.",
            "instruction": "Choose the most appropriate professional response.",
            "options": [
              "Ich bleibe ohne Nachricht zu Hause.",
              "Ich ignoriere die Berufsschule.",
              "Ich informiere meine Ansprechpartnerin, zeige den Stundenplan und bitte um Klärung des Dienstplans."
            ],
            "correct": 2,
            "explanation": "Report the conflict and request an authorized adjustment rather than deciding alone.",
            "id": "ausbildung-ch01-task03",
            "grammar": {
              "title": "Polite explanations",
              "items": [
                {
                  "prompt": "Ich kann nicht kommen, weil ich Berufsschule ___. (haben)",
                  "accepted": [
                    "habe"
                  ]
                },
                {
                  "prompt": "___ wir den Dienstplan prüfen? (können, Konjunktiv II)",
                  "accepted": [
                    "Könnten"
                  ]
                },
                {
                  "prompt": "Ich möchte Sie ___ den Konflikt informieren.",
                  "accepted": [
                    "über"
                  ]
                }
              ]
            }
          },
          {
            "type": "form",
            "title": "Dienstplan übertragen",
            "situation": "Montag bis Mittwoch: 08:00–16:30 Uhr. Donnerstag: Berufsschule. Freitag: 08:00–14:00 Uhr. Ansprechpartnerin: Frau Hoffmann.",
            "instruction": "Read the workplace document and transfer the information.",
            "fields": [
              {
                "id": "f0",
                "label": "Montag",
                "accepted": [
                  "08:00–16:30",
                  "08:00-16:30",
                  "8 bis 16:30 Uhr"
                ]
              },
              {
                "id": "f1",
                "label": "Dienstag",
                "accepted": [
                  "08:00–16:30",
                  "08:00-16:30",
                  "8 bis 16:30 Uhr"
                ]
              },
              {
                "id": "f2",
                "label": "Mittwoch",
                "accepted": [
                  "08:00–16:30",
                  "08:00-16:30",
                  "8 bis 16:30 Uhr"
                ]
              },
              {
                "id": "f3",
                "label": "Donnerstag",
                "accepted": [
                  "Berufsschule"
                ]
              },
              {
                "id": "f4",
                "label": "Freitag",
                "accepted": [
                  "08:00–14:00",
                  "08:00-14:00",
                  "8 bis 14 Uhr"
                ]
              },
              {
                "id": "f5",
                "label": "Kontakt",
                "accepted": [
                  "Frau Hoffmann"
                ]
              }
            ],
            "audio": "",
            "audioUrl": "",
            "id": "ausbildung-ch01-task04",
            "grammar": {
              "title": "Time expressions",
              "items": [
                {
                  "prompt": "___ Donnerstag ist Berufsschule.",
                  "accepted": [
                    "Am"
                  ]
                },
                {
                  "prompt": "Die Arbeit beginnt ___ 8 Uhr.",
                  "accepted": [
                    "um"
                  ]
                },
                {
                  "prompt": "Ich arbeite von 8 ___ 14 Uhr.",
                  "accepted": [
                    "bis"
                  ]
                }
              ]
            }
          },
          {
            "type": "text",
            "title": "Abwesenheit mitteilen",
            "situation": "You are ill today, have a doctor's appointment at 10:00 and will update Frau Hoffmann afterwards. Duration of absence is not yet known.",
            "instruction": "Write a 40–60 word message without inventing a diagnosis or certificate.",
            "model": "Sehr geehrte Frau Hoffmann, leider bin ich heute krank und kann nicht zur Arbeit kommen. Ich habe um zehn Uhr einen Arzttermin. Wie lange ich ausfallen werde, weiß ich noch nicht. Nach dem Termin melde ich mich bei Ihnen und informiere Sie über den weiteren Verlauf. Mit freundlichen Grüßen, Alex",
            "checklist": [
              "Absence today",
              "Appointment time",
              "Duration unknown",
              "Follow-up"
            ],
            "id": "ausbildung-ch01-task05",
            "grammar": {
              "title": "Absence message",
              "items": [
                {
                  "prompt": "Leider kann ich heute nicht zur Arbeit ___. (kommen)",
                  "accepted": [
                    "kommen"
                  ]
                },
                {
                  "prompt": "Nach dem Termin melde ich ___ bei Ihnen.",
                  "accepted": [
                    "mich"
                  ]
                },
                {
                  "prompt": "Mit freundlichen ___ (Gruß, Plural)",
                  "accepted": [
                    "Grüßen"
                  ]
                }
              ]
            }
          }
        ]
      }
    ]
  }
];
