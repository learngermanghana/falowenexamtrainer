// Native content from revised Healthcare Volume 1. Fictional language practice; expert review pending.
export const healthcareCourse = {
  "id": "healthcare-de",
  "title": "Deutsch im Gesundheitswesen",
  "level": "B1–B2",
  "syllabus": [
    "Patientenaufnahme",
    "Anamnese",
    "Beschwerden und Symptome",
    "Medikamente und Allergien",
    "Körperpflege und Alltag",
    "Untersuchungen",
    "Notfallsituationen",
    "Patientenübergabe",
    "Pflegedokumentation",
    "Gespräche mit Angehörigen",
    "Kommunikation im Team",
    "Berufliche Simulation"
  ],
  "chapters": [
    {
      "id": "patientenaufnahme",
      "title": "Patientenaufnahme",
      "english": "Patient admission",
      "objectives": [
        "Introduce yourself and request registration details politely.",
        "Extract and confirm personal and insurance information.",
        "Clarify incomplete documents without making clinical decisions.",
        "Transfer information accurately into a written record."
      ],
      "podcast": {
        "title": "Patientenaufnahme im Berufsalltag",
        "url": "https://youtu.be/c8XfJrlyM8k",
        "youtubeId": "c8XfJrlyM8k"
      },
      "lecture": {
        "title": "Patientenaufnahme – Kommunikation im Berufsalltag",
        "url": "https://youtu.be/XT8qJ61Jq_E",
        "youtubeId": "XT8qJ61Jq_E",
        "notes": [
          "Introduce yourself and request registration details politely.",
          "Extract and confirm personal and insurance information.",
          "Clarify incomplete documents without making clinical decisions.",
          "Transfer information accurately into a written record."
        ]
      },
      "grammar": [
        {
          "title": "Konjunktiv II",
          "rule": "Könnten and würden soften requests. The infinitive follows at the end.",
          "examples": [
            "Könnten Sie Ihren Namen nennen?",
            "Würden Sie bitte das Formular unterschreiben?",
            "Könnten Sie die Karte vorlegen?",
            "Ich würde gern Ihre Angaben überprüfen."
          ]
        },
        {
          "title": "Indirect questions",
          "rule": "Use ob for yes/no questions and a question word for other questions; the finite verb goes last.",
          "examples": [
            "Wissen Sie, ob die Karte gültig ist?",
            "Könnten Sie mir sagen, wo Sie wohnen?",
            "Darf ich fragen, wann Ihr Termin ist?",
            "Ich möchte wissen, wer Sie begleitet."
          ]
        }
      ],
      "vocabulary": [
        [
          "die Patientenaufnahme",
          "admission"
        ],
        [
          "das Aufnahmedokument",
          "admission document"
        ],
        [
          "die Krankenkasse",
          "health insurer"
        ],
        [
          "die Versichertenkarte",
          "insurance card"
        ],
        [
          "der Angehörige/die Angehörige",
          "relative"
        ],
        [
          "der Notfallkontakt",
          "emergency contact"
        ],
        [
          "das Geburtsdatum",
          "date of birth"
        ],
        [
          "der Geburtsort",
          "place of birth"
        ],
        [
          "der Familienstand",
          "marital status"
        ],
        [
          "die Zuzahlung",
          "co-payment"
        ],
        [
          "der Personalausweis",
          "identity card"
        ],
        [
          "die Anschrift",
          "address"
        ],
        [
          "die Versichertennummer",
          "insurance number"
        ],
        [
          "die Zusatzversicherung",
          "supplementary insurance"
        ],
        [
          "die Unterschrift",
          "signature"
        ],
        [
          "die Anmeldung",
          "registration"
        ],
        [
          "die Begleitperson",
          "accompanying person"
        ],
        [
          "die Angabe",
          "information supplied"
        ],
        [
          "die Rückfrage",
          "follow-up question"
        ],
        [
          "das Formular",
          "form"
        ]
      ],
      "tasks": [
        {
          "type": "form",
          "title": "Aufnahmeformular",
          "instruction": "Listen and complete the six fields. If the phone number is unavailable, say so.",
          "situation": "Frau Meier registers Herr Weber at the clinic desk.",
          "fields": [
            {
              "id": "f0",
              "label": "Name",
              "accepted": [
                "Thomas Weber"
              ]
            },
            {
              "id": "f1",
              "label": "Geburtsdatum",
              "accepted": [
                "14.03.1978",
                "14. März 1978",
                "14.3.1978"
              ]
            },
            {
              "id": "f2",
              "label": "Geburtsort",
              "accepted": [
                "Köln"
              ]
            },
            {
              "id": "f3",
              "label": "Krankenkasse",
              "accepted": [
                "AOK"
              ]
            },
            {
              "id": "f4",
              "label": "Notfallkontakt",
              "accepted": [
                "Sabine Weber",
                "Ehefrau Sabine Weber"
              ]
            },
            {
              "id": "f5",
              "label": "Telefonnummer",
              "accepted": [
                "nicht angegeben",
                "wird nachgereicht",
                "unbekannt",
                "nicht bekannt"
              ]
            }
          ],
          "audio": "Frau Meier: Guten Tag, willkommen in unserer Klinik. Wie kann ich Ihnen helfen? Herr Weber: Ich habe heute einen Termin zur stationären Aufnahme bei Dr. Hoffmann. Frau Meier: Vielen Dank. Könnten Sie mir bitte Ihren Namen und Ihr Geburtsdatum nennen? Herr Weber: Ich heiße Thomas Weber. Ich bin am 14. März 1978 in Köln geboren. Frau Meier: Bei welcher Krankenkasse sind Sie versichert? Wen dürfen wir im Notfall kontaktieren? Herr Weber: Bei der AOK. Meine Frau Sabine Weber ist mein Notfallkontakt. Ihre Telefonnummer reiche ich nach.",
          "audioUrl": "",
          "id": "healthcare-ch01-task01",
          "grammar": {
            "title": "Polite requests and indirect questions",
            "items": [
              {
                "prompt": "Könnten Sie mir sagen, ___? (Wo wohnen Sie?)",
                "accepted": [
                  "wo Sie wohnen"
                ]
              },
              {
                "prompt": "Würden Sie bitte das Formular ___? (unterschreiben)",
                "accepted": [
                  "unterschreiben"
                ]
              },
              {
                "prompt": "Correct: Ich möchte wissen ob haben Sie Schmerzen.",
                "accepted": [
                  "Ich möchte wissen, ob Sie Schmerzen haben"
                ]
              }
            ]
          }
        },
        {
          "type": "text",
          "title": "Versicherungsstatus klären",
          "instruction": "Write two polite follow-up questions: request the insurance number and ask whether the supplementary insurance card is available.",
          "situation": "Die Versichertennummer fehlt. Der Patient sagt: Ich bin bei der TK gesetzlich versichert, habe aber eine Zusatzversicherung.",
          "model": "Könnten Sie mir bitte Ihre Versichertennummer nennen? Haben Sie die Karte Ihrer Zusatzversicherung dabei?",
          "checklist": [
            "Insurance number",
            "Supplementary card",
            "Polite Sie-form"
          ],
          "id": "healthcare-ch01-task02",
          "grammar": {
            "title": "Indirect questions and relative clauses",
            "items": [
              {
                "prompt": "Könnten Sie mir die Karte bitte ___? (zeigen)",
                "accepted": [
                  "zeigen"
                ]
              },
              {
                "prompt": "Das ist die Versicherung, bei ___ ich versichert bin.",
                "accepted": [
                  "der"
                ]
              },
              {
                "prompt": "Wissen Sie, ___ die Zuzahlung erforderlich ist? (ob/dass)",
                "accepted": [
                  "ob"
                ]
              }
            ]
          }
        },
        {
          "type": "choice",
          "title": "Fehlende Unterlagen",
          "instruction": "Choose the most appropriate communication response.",
          "situation": "A patient arrives without identification and insurance card and reports pain.",
          "options": [
            "Ich kann Ihnen nicht helfen.",
            "Ich informiere das zuständige Fachpersonal und kläre, welche Angaben wir zunächst erfassen können.",
            "Kommen Sie morgen wieder."
          ],
          "correct": 1,
          "explanation": "Acknowledge the situation, promptly inform responsible staff and follow local procedures; do not determine admission eligibility.",
          "id": "healthcare-ch01-task03",
          "grammar": {
            "title": "Modal verbs, passive and obwohl",
            "items": [
              {
                "prompt": "Wenn Unterlagen fehlen, ___ wir beim zuständigen Team nachfragen. (können)",
                "accepted": [
                  "können"
                ]
              },
              {
                "prompt": "Die Pflegekraft erfasst die Daten. → Die Daten ___. (Präsens Passiv)",
                "accepted": [
                  "werden erfasst"
                ]
              },
              {
                "prompt": "Connect: Der Patient hat Schmerzen. Er antwortet höflich. (obwohl)",
                "accepted": [
                  "Obwohl der Patient Schmerzen hat, antwortet er höflich",
                  "Der Patient antwortet höflich, obwohl er Schmerzen hat"
                ]
              }
            ]
          }
        },
        {
          "type": "form",
          "title": "Stationsinformationen übertragen",
          "instruction": "Complete five fields from the ward notice.",
          "situation": "Station 3. Frühstück 07:30 Uhr; Mittagessen 12:00 Uhr; Visite 09:00 Uhr. Über die Ruftaste können Sie das Pflegepersonal kontaktieren.",
          "fields": [
            {
              "id": "f0",
              "label": "Station",
              "accepted": [
                "3",
                "Station 3"
              ]
            },
            {
              "id": "f1",
              "label": "Frühstück",
              "accepted": [
                "07:30",
                "7:30",
                "07:30 Uhr",
                "7:30 Uhr"
              ]
            },
            {
              "id": "f2",
              "label": "Mittagessen",
              "accepted": [
                "12:00",
                "12:00 Uhr",
                "12 Uhr"
              ]
            },
            {
              "id": "f3",
              "label": "Visite",
              "accepted": [
                "09:00",
                "9:00",
                "9 Uhr",
                "09:00 Uhr"
              ]
            },
            {
              "id": "f4",
              "label": "Kontaktmöglichkeit",
              "accepted": [
                "Ruftaste",
                "über die Ruftaste",
                "die Ruftaste"
              ]
            }
          ],
          "audio": "",
          "audioUrl": "",
          "extra": {
            "prompt": "Write one polite sentence explaining the call button.",
            "model": "Über die Ruftaste können Sie das Pflegepersonal kontaktieren."
          },
          "id": "healthcare-ch01-task04",
          "grammar": {
            "title": "damit, imperative and prepositions",
            "items": [
              {
                "prompt": "Drücken Sie die Taste, damit Sie das Pflegepersonal ___. (erreichen)",
                "accepted": [
                  "erreichen"
                ]
              },
              {
                "prompt": "___ Sie bitte die Hinweise auf dem Aushang. (lesen)",
                "accepted": [
                  "Lesen"
                ]
              },
              {
                "prompt": "Die Visite beginnt ___ 9 Uhr ___ Station 3. (Separate answers with ;)",
                "accepted": [
                  "um; auf"
                ]
              }
            ]
          }
        },
        {
          "type": "text",
          "title": "Aufnahmevermerk",
          "instruction": "Write 40–60 words: name, date and place of birth, appointment, insurer, emergency contact and missing phone number. Do not invent an operation or signed documents.",
          "situation": "Use the facts from Task 1. No reason beyond the scheduled inpatient admission has been confirmed.",
          "model": "Herr Thomas Weber, geboren am 14.03.1978 in Köln, gibt an, heute einen Termin zur stationären Aufnahme bei Dr. Hoffmann zu haben. Er ist nach eigenen Angaben bei der AOK versichert. Als Notfallkontakt nennt er seine Ehefrau Sabine Weber. Die Telefonnummer wird nachgereicht.",
          "checklist": [
            "All supplied facts",
            "Reported versus confirmed information",
            "No invented details",
            "Formal register"
          ],
          "id": "healthcare-ch01-task05",
          "grammar": {
            "title": "Passive, adjectives and punctuation",
            "items": [
              {
                "prompt": "Herr Weber hat die Daten genannt. → Die Daten ___ genannt worden.",
                "accepted": [
                  "sind"
                ]
              },
              {
                "prompt": "Ein ___ Termin erfordert eine ___ Dokumentation. (geplant; sorgfältig)",
                "accepted": [
                  "geplanter; sorgfältige"
                ]
              },
              {
                "prompt": "Add punctuation: Der Patient erklärt dass er heute einen Termin hat.",
                "accepted": [
                  "Der Patient erklärt, dass er heute einen Termin hat"
                ]
              }
            ]
          }
        }
      ]
    },
    {
      "id": "anamnese",
      "title": "Anamnese",
      "english": "Medical history",
      "objectives": [
        "Ask about previous conditions and procedures.",
        "Distinguish ongoing conditions from past events.",
        "Clarify uncertain reported allergies without making treatment decisions.",
        "Transfer and document the patient’s own statements."
      ],
      "podcast": {
        "title": "Anamnese im Berufsalltag",
        "url": "",
        "youtubeId": ""
      },
      "lecture": {
        "title": "Anamnese – Kommunikation im Berufsalltag",
        "url": "",
        "notes": [
          "Ask about previous conditions and procedures.",
          "Distinguish ongoing conditions from past events.",
          "Clarify uncertain reported allergies without making treatment decisions.",
          "Transfer and document the patient’s own statements."
        ]
      },
      "grammar": [
        {
          "title": "Perfekt and Präteritum",
          "rule": "Perfekt is common in conversation; both tenses occur in documentation. Choose the tense according to context.",
          "examples": [
            "Ich habe früher geraucht.",
            "Sie hatte eine Operation.",
            "Er gab an, dass er müde war.",
            "Die Patientin hat eine Vorerkrankung genannt."
          ]
        },
        {
          "title": "seit / vor + Dativ",
          "rule": "Use seit for a continuing period, normally with present tense; vor locates a past event.",
          "examples": [
            "Seit 2020 hat sie Bluthochdruck.",
            "Vor vier Jahren hatte sie eine OP.",
            "Seit einem Monat hat er Beschwerden.",
            "Vor zwei Tagen hat sie angerufen."
          ]
        }
      ],
      "vocabulary": [
        [
          "die Anamnese",
          "medical history"
        ],
        [
          "die Vorerkrankung",
          "pre-existing condition"
        ],
        [
          "der Bluthochdruck",
          "high blood pressure"
        ],
        [
          "die Hypertonie",
          "hypertension"
        ],
        [
          "der Eingriff",
          "procedure"
        ],
        [
          "die Unverträglichkeit",
          "intolerance"
        ],
        [
          "die Allergie",
          "allergy"
        ],
        [
          "der Genussmittelkonsum",
          "consumption of substances such as tobacco or alcohol"
        ],
        [
          "die Operation",
          "operation"
        ],
        [
          "die Gallenblase",
          "gallbladder"
        ],
        [
          "die Dauermedikation",
          "regular medication"
        ],
        [
          "die Einnahme",
          "taking medication"
        ],
        [
          "die Dosierung",
          "dosage"
        ],
        [
          "der Allergiepass",
          "allergy card"
        ],
        [
          "die Vorgeschichte",
          "medical history"
        ],
        [
          "der Beginn",
          "onset"
        ],
        [
          "die Dauer",
          "duration"
        ],
        [
          "die Untersuchung",
          "examination"
        ],
        [
          "die Patientenangabe",
          "patient-reported information"
        ],
        [
          "die Familienanamnese",
          "family medical history"
        ]
      ],
      "tasks": [
        {
          "type": "form",
          "title": "Anamnesebogen",
          "instruction": "Listen and complete the seven fields.",
          "situation": "Dr. Neuhaus asks Frau Schneider about her medical history.",
          "fields": [
            {
              "id": "f0",
              "label": "Frühere Operation",
              "accepted": [
                "Gallenblasen-OP",
                "Gallenblasenoperation",
                "Gallenblasen-Operation"
              ]
            },
            {
              "id": "f1",
              "label": "Zeitpunkt",
              "accepted": [
                "vor vier Jahren",
                "vor 4 Jahren"
              ]
            },
            {
              "id": "f2",
              "label": "Vorerkrankung",
              "accepted": [
                "Bluthochdruck",
                "Hypertonie"
              ]
            },
            {
              "id": "f3",
              "label": "Seit wann?",
              "accepted": [
                "seit 2020",
                "2020"
              ]
            },
            {
              "id": "f4",
              "label": "Dauermedikation",
              "accepted": [
                "Ramipril 5 mg täglich",
                "Ramipril 5mg täglich",
                "täglich Ramipril 5 mg"
              ]
            },
            {
              "id": "f5",
              "label": "Rauchstatus",
              "accepted": [
                "seit zwei Jahren rauchfrei",
                "seit 2 Jahren rauchfrei",
                "Nichtraucherin seit zwei Jahren",
                "Nichtraucherin seit 2 Jahren"
              ]
            },
            {
              "id": "f6",
              "label": "Allergien",
              "accepted": [
                "unklar",
                "nicht sicher bekannt",
                "nicht bekannt"
              ]
            }
          ],
          "audio": "Dr. Neuhaus: Frau Schneider, hatten Sie früher Erkrankungen oder Operationen? Frau Schneider: Vor vier Jahren hatte ich eine Gallenblasen-OP. Seit 2020 habe ich Bluthochdruck. Dr. Neuhaus: Nehmen Sie regelmäßig Medikamente ein? Rauchen Sie? Frau Schneider: Ich nehme täglich Ramipril, fünf Milligramm. Vor zwei Jahren habe ich mit dem Rauchen aufgehört. Dr. Neuhaus: Sind Ihnen Allergien bekannt? Frau Schneider: Das weiß ich nicht genau.",
          "audioUrl": "",
          "id": "healthcare-ch02-task01",
          "grammar": {
            "title": "Past tenses and time prepositions",
            "items": [
              {
                "prompt": "Die Patientin hat ___ 2020 Bluthochdruck. (seit/vor)",
                "accepted": [
                  "seit"
                ]
              },
              {
                "prompt": "Sie hat eine OP gehabt. → Sie ___ eine OP. (Präteritum)",
                "accepted": [
                  "hatte"
                ]
              },
              {
                "prompt": "Correct: Vor zwei Jahren leidet er an Asthma. (Präteritum)",
                "accepted": [
                  "Vor zwei Jahren litt er an Asthma"
                ]
              }
            ]
          }
        },
        {
          "type": "text",
          "title": "Schmerzgeschichte klären",
          "instruction": "Write three questions about onset, earlier similar symptoms and whether the pain radiates.",
          "situation": "A fictional patient reports abdominal pain. No onset or radiation is yet known.",
          "model": "Seit wann bestehen die Schmerzen? Hatten Sie früher ähnliche Beschwerden? Strahlen die Schmerzen aus?",
          "checklist": [
            "Onset",
            "Earlier symptoms",
            "Radiation"
          ],
          "id": "healthcare-ch02-task02",
          "grammar": {
            "title": "Indirect questions and Perfekt",
            "items": [
              {
                "prompt": "Können Sie beschreiben, wohin der Schmerz ___? (ausstrahlen)",
                "accepted": [
                  "ausstrahlt"
                ]
              },
              {
                "prompt": "Seit ___ nehmen die Schmerzen zu. (ein Monat)",
                "accepted": [
                  "einem Monat"
                ]
              },
              {
                "prompt": "___ Sie früher schon einmal eine Magenspiegelung ___? (machen, Perfekt)",
                "accepted": [
                  "Haben; gemacht"
                ]
              }
            ]
          }
        },
        {
          "type": "choice",
          "title": "Unklare Allergieangabe",
          "instruction": "Choose the most appropriate communication response.",
          "situation": "Ich bin gegen ein Antibiotikum allergisch, aber ich kenne den Namen nicht.",
          "options": [
            "Ich trage einfach Penicillin ein.",
            "Ich halte fest, dass der Name unklar ist, und informiere das zuständige Fachpersonal.",
            "Ich lasse die Angabe weg."
          ],
          "correct": 1,
          "explanation": "Record uncertainty, do not infer the drug, and pass information to responsible professionals.",
          "id": "healthcare-ch02-task03",
          "grammar": {
            "title": "Causal clauses and passive",
            "items": [
              {
                "prompt": "___ der Name unklar ist, frage ich nach. (da)",
                "accepted": [
                  "Da"
                ]
              },
              {
                "prompt": "Könnten Sie mir sagen, ob Sie einen Allergiepass ___? (haben)",
                "accepted": [
                  "haben"
                ]
              },
              {
                "prompt": "Die Angabe muss ___ werden. (dokumentieren)",
                "accepted": [
                  "dokumentiert"
                ]
              }
            ]
          }
        },
        {
          "type": "form",
          "title": "Anamnese-Daten übertragen",
          "instruction": "Transfer the colleague's note into structured fields.",
          "situation": "Frau Schneider, 62 Jahre. Gallenblasen-OP vor vier Jahren. Bluthochdruck seit 2020. Ramipril 5 mg täglich laut Patientin. Allergiestatus unklar.",
          "fields": [
            {
              "id": "f0",
              "label": "Alter",
              "accepted": [
                "62",
                "62 Jahre"
              ]
            },
            {
              "id": "f1",
              "label": "OP",
              "accepted": [
                "Gallenblasen-OP",
                "Gallenblasenoperation"
              ]
            },
            {
              "id": "f2",
              "label": "Zeitpunkt",
              "accepted": [
                "vor vier Jahren",
                "vor 4 Jahren"
              ]
            },
            {
              "id": "f3",
              "label": "Vorerkrankung",
              "accepted": [
                "Bluthochdruck",
                "Hypertonie"
              ]
            },
            {
              "id": "f4",
              "label": "Beginn",
              "accepted": [
                "seit 2020",
                "2020"
              ]
            },
            {
              "id": "f5",
              "label": "Medikation",
              "accepted": [
                "Ramipril 5 mg täglich laut Patientin",
                "Ramipril 5 mg täglich",
                "Ramipril 5mg täglich"
              ]
            },
            {
              "id": "f6",
              "label": "Allergiestatus",
              "accepted": [
                "unklar",
                "nicht sicher bekannt"
              ]
            }
          ],
          "audio": "",
          "audioUrl": "",
          "id": "healthcare-ch02-task04",
          "grammar": {
            "title": "Reported speech and adjective endings",
            "items": [
              {
                "prompt": "Die Patientin sagt: Ich habe keine Schmerzen. → Sie gibt an, sie ___ keine Schmerzen. (Konjunktiv I)",
                "accepted": [
                  "habe"
                ]
              },
              {
                "prompt": "Die Patientin hat eine ___ Vorerkrankung. (bekannt)",
                "accepted": [
                  "bekannte"
                ]
              },
              {
                "prompt": "Vor ___ wurde sie operiert. (vier Jahre)",
                "accepted": [
                  "vier Jahren"
                ]
              }
            ]
          }
        },
        {
          "type": "text",
          "title": "Anamnese dokumentieren",
          "instruction": "Write a 50–70 word factual history. Include surgery, condition, medication, smoking status and uncertain allergy status.",
          "situation": "Use the listening facts and the age (62) supplied in Slide 4.",
          "model": "Frau Schneider, 62 Jahre alt, berichtet über eine Gallenblasenoperation vor vier Jahren. Nach eigenen Angaben besteht seit 2020 Bluthochdruck. Die Patientin gibt an, täglich Ramipril in einer Dosierung von fünf Milligramm einzunehmen. Vor zwei Jahren habe sie mit dem Rauchen aufgehört. Ob Allergien bestehen, ist nach ihren Angaben unklar.",
          "checklist": [
            "All supplied history",
            "Accurate time references",
            "Reported information",
            "No invented facts"
          ],
          "id": "healthcare-ch02-task05",
          "grammar": {
            "title": "Passive, genitive and obwohl",
            "items": [
              {
                "prompt": "Die Angaben ___ dokumentiert. (Präteritum Passiv)",
                "accepted": [
                  "wurden"
                ]
              },
              {
                "prompt": "Wegen ___ Beschwerden stellte sie sich vor. (diese, Genitiv Plural)",
                "accepted": [
                  "dieser"
                ]
              },
              {
                "prompt": "Connect: Die Angaben sind unvollständig. Wir dokumentieren sie. (obwohl)",
                "accepted": [
                  "Obwohl die Angaben unvollständig sind, dokumentieren wir sie",
                  "Wir dokumentieren die Angaben, obwohl sie unvollständig sind"
                ]
              }
            ]
          }
        }
      ]
    },
    {
      "id": "beschwerden-symptome",
      "title": "Beschwerden und Symptome",
      "english": "Complaints and symptoms",
      "objectives": [
        "Understand descriptions of symptoms, onset and intensity.",
        "Ask precise follow-up questions.",
        "Relay concerning symptoms promptly without assigning a triage category.",
        "Write objective observation reports based on supplied facts."
      ],
      "podcast": {
        "title": "Beschwerden und Symptome im Berufsalltag",
        "url": "",
        "youtubeId": ""
      },
      "lecture": {
        "title": "Beschwerden und Symptome – Kommunikation im Berufsalltag",
        "url": "",
        "notes": [
          "Understand descriptions of symptoms, onset and intensity.",
          "Ask precise follow-up questions.",
          "Relay concerning symptoms promptly without assigning a triage category.",
          "Write objective observation reports based on supplied facts."
        ]
      },
      "grammar": [
        {
          "title": "weil, obwohl, dass",
          "rule": "These conjunctions introduce subordinate clauses with the finite verb at the end. A leading subordinate clause is followed by the finite main-clause verb.",
          "examples": [
            "Er ruft an, weil er Beschwerden hat.",
            "Obwohl er müde ist, antwortet er.",
            "Sie berichtet, dass ihr übel ist.",
            "Weil die Angaben unklar sind, fragt die Kollegin nach."
          ]
        },
        {
          "title": "Symptom qualifiers",
          "rule": "Describe reported intensity, location and quality without assigning a diagnosis.",
          "examples": [
            "Der Schmerz ist stechend.",
            "Sie beschreibt einen dumpfen Druck.",
            "Die Beschwerden sind stärker als gestern.",
            "Er gibt die Intensität mit sechs von zehn an."
          ]
        }
      ],
      "vocabulary": [
        [
          "die Beschwerde",
          "complaint"
        ],
        [
          "das Symptom",
          "symptom"
        ],
        [
          "die Schmerzintensität",
          "pain intensity"
        ],
        [
          "stechend",
          "stabbing"
        ],
        [
          "dumpf",
          "dull"
        ],
        [
          "ziehend",
          "pulling"
        ],
        [
          "die Atemnot",
          "shortness of breath"
        ],
        [
          "der Schwindel",
          "dizziness"
        ],
        [
          "die Übelkeit",
          "nausea"
        ],
        [
          "das Taubheitsgefühl",
          "numbness"
        ],
        [
          "der Brustschmerz",
          "chest pain"
        ],
        [
          "der Bauchraum",
          "abdominal area"
        ],
        [
          "die Ausstrahlung",
          "radiation"
        ],
        [
          "die Verschlechterung",
          "worsening"
        ],
        [
          "der Beginn",
          "onset"
        ],
        [
          "die Beobachtung",
          "observation"
        ],
        [
          "der Ausschlag",
          "rash"
        ],
        [
          "der Juckreiz",
          "itching"
        ],
        [
          "die Hautrötung",
          "skin redness"
        ],
        [
          "die Meldung",
          "notification"
        ]
      ],
      "tasks": [
        {
          "type": "form",
          "title": "Beschwerden erfassen",
          "instruction": "Listen and fill the fields. Do not assign a triage category.",
          "situation": "Herr Krause reports symptoms during a fictional call.",
          "fields": [
            {
              "id": "f0",
              "label": "Hauptbeschwerde",
              "accepted": [
                "Brustschmerzen",
                "starke Brustschmerzen",
                "stechende Brustschmerzen"
              ]
            },
            {
              "id": "f1",
              "label": "Ort",
              "accepted": [
                "rechts in der Brust",
                "rechte Brust",
                "Brust rechts"
              ]
            },
            {
              "id": "f2",
              "label": "Beginn",
              "accepted": [
                "seit zwei Stunden",
                "seit 2 Stunden"
              ]
            },
            {
              "id": "f3",
              "label": "Schmerzqualität",
              "accepted": [
                "stechend",
                "stechende Schmerzen"
              ]
            },
            {
              "id": "f4",
              "label": "Weitere Beschwerden",
              "accepted": [
                "Übelkeit, Taubheitsgefühl linker Arm, Atemnot",
                "Übelkeit; tauber linker Arm; Atemnot",
                "Übelkeit, tauber linker Arm, Atemnot"
              ]
            },
            {
              "id": "f5",
              "label": "Angekündigte Weiterleitung",
              "accepted": [
                "zuständiges medizinisches Team wird sofort informiert",
                "sofort das zuständige medizinische Team informieren",
                "medizinisches Team informieren"
              ]
            }
          ],
          "audio": "Mitarbeiterin: Guten Tag, welche Beschwerden haben Sie? Herr Krause: Ich habe seit zwei Stunden starke, stechende Schmerzen rechts in der Brust. Mir ist übel. Mitarbeiterin: Haben Sie weitere Beschwerden? Herr Krause: Mein linker Arm fühlt sich taub an, und ich bekomme schwer Luft. Mitarbeiterin: Ich nehme Ihre Angaben ernst und informiere sofort das zuständige medizinische Team.",
          "audioUrl": "",
          "id": "healthcare-ch03-task01",
          "grammar": {
            "title": "Subordinate clauses",
            "items": [
              {
                "prompt": "Herr Krause ruft an, weil er starke Brustschmerzen ___. (haben)",
                "accepted": [
                  "hat"
                ]
              },
              {
                "prompt": "Er gibt an, ___ ihm übel ist. (dass/ob)",
                "accepted": [
                  "dass"
                ]
              },
              {
                "prompt": "Correct: Obwohl er Atemnot hat, er versucht ruhig zu sprechen.",
                "accepted": [
                  "Obwohl er Atemnot hat, versucht er, ruhig zu sprechen",
                  "Obwohl er Atemnot hat, versucht er ruhig zu sprechen"
                ]
              }
            ]
          }
        },
        {
          "type": "text",
          "title": "Schmerzbeschreibung präzisieren",
          "instruction": "Write three follow-up questions about location, comparison with yesterday and onset.",
          "situation": "Ungefähr sechs von zehn. Es ist ein dauerhafter, ziehender Schmerz im Bauchraum.",
          "model": "Wo genau tut es weh? Sind die Schmerzen heute stärker als gestern? Seit wann bestehen die Schmerzen?",
          "checklist": [
            "Location",
            "Comparison",
            "Onset"
          ],
          "id": "healthcare-ch03-task02",
          "grammar": {
            "title": "Indirect questions and comparison",
            "items": [
              {
                "prompt": "Ich möchte wissen, wie stark die Schmerzen ___. (sein)",
                "accepted": [
                  "sind"
                ]
              },
              {
                "prompt": "Sind die Schmerzen heute ___ als gestern? (stark)",
                "accepted": [
                  "stärker"
                ]
              },
              {
                "prompt": "___ Sie mir bitte zeigen, wo es wehtut? (können, Konjunktiv II)",
                "accepted": [
                  "Könnten"
                ]
              }
            ]
          }
        },
        {
          "type": "choice",
          "title": "Plötzliche Verschlechterung melden",
          "instruction": "Choose the most appropriate communication response.",
          "situation": "A patient reports sudden dizziness and appears sweaty.",
          "options": [
            "Ich melde die Veränderung unverzüglich dem zuständigen Fachpersonal und folge den örtlichen Notfallabläufen.",
            "Ich warte bis zur nächsten Schicht.",
            "Ich erkläre ohne Rücksprache, dass es harmlos ist."
          ],
          "correct": 0,
          "explanation": "Report promptly; do not make a diagnosis or independently select a clinical intervention.",
          "id": "healthcare-ch03-task03",
          "grammar": {
            "title": "Imperative, damit and passive",
            "items": [
              {
                "prompt": "___ Sie bitte sofort das zuständige Team! (informieren)",
                "accepted": [
                  "Informieren"
                ]
              },
              {
                "prompt": "Ich melde die Veränderung, damit das Team Bescheid ___. (wissen)",
                "accepted": [
                  "weiß"
                ]
              },
              {
                "prompt": "Das zuständige Team ___ umgehend benachrichtigt. (werden, Präsens)",
                "accepted": [
                  "wird"
                ]
              }
            ]
          }
        },
        {
          "type": "form",
          "title": "Schichtnotiz übertragen",
          "instruction": "Transfer the written handover into the fields.",
          "situation": "Frau Meyer, Bett 4. Um 10:15 Uhr meldete sie stärkere Atemnot als zuvor. Die Kollegin informierte das zuständige medizinische Team um 10:16 Uhr. Weitere Angaben liegen nicht vor.",
          "fields": [
            {
              "id": "f0",
              "label": "Name",
              "accepted": [
                "Frau Meyer",
                "Meyer"
              ]
            },
            {
              "id": "f1",
              "label": "Bett",
              "accepted": [
                "4",
                "Bett 4"
              ]
            },
            {
              "id": "f2",
              "label": "Zeitpunkt",
              "accepted": [
                "10:15",
                "10:15 Uhr"
              ]
            },
            {
              "id": "f3",
              "label": "Veränderung",
              "accepted": [
                "stärkere Atemnot",
                "Atemnot stärker als zuvor"
              ]
            },
            {
              "id": "f4",
              "label": "Erfolgte Meldung",
              "accepted": [
                "zuständiges medizinisches Team informiert",
                "medizinisches Team informiert"
              ]
            },
            {
              "id": "f5",
              "label": "Uhrzeit der Meldung",
              "accepted": [
                "10:16",
                "10:16 Uhr"
              ]
            },
            {
              "id": "f6",
              "label": "Weitere Angaben",
              "accepted": [
                "keine weiteren Angaben",
                "liegen nicht vor",
                "keine"
              ]
            }
          ],
          "audio": "",
          "audioUrl": "",
          "id": "healthcare-ch03-task04",
          "grammar": {
            "title": "Temporal clauses and prepositions",
            "items": [
              {
                "prompt": "___ Frau Meyer die Veränderung meldete, informierte die Kollegin das Team. (als/wenn)",
                "accepted": [
                  "Als"
                ]
              },
              {
                "prompt": "Die Patientin klagt nach ___ Eingriff über Beschwerden. (der)",
                "accepted": [
                  "dem"
                ]
              },
              {
                "prompt": "Combine: Die Ursache ist unklar. Das Team wurde informiert. (obwohl)",
                "accepted": [
                  "Obwohl die Ursache unklar ist, wurde das Team informiert",
                  "Das Team wurde informiert, obwohl die Ursache unklar ist"
                ]
              }
            ]
          }
        },
        {
          "type": "text",
          "title": "Beobachtungsbericht",
          "instruction": "Write 40–60 words distinguishing reported symptoms, observed facts and the recorded notification.",
          "situation": "Herr Braun reported itching at 14:30. Redness was observed on the upper body. The responsible medical team was informed at 14:32. No further findings were supplied.",
          "model": "Um 14:30 Uhr berichtete Herr Braun über Juckreiz. In der vorliegenden Notiz wurde eine Hautrötung am Oberkörper als Beobachtung festgehalten. Das zuständige medizinische Team wurde um 14:32 Uhr über die Angaben und die Beobachtung informiert. Weitere Befunde wurden in der Notiz nicht angegeben.",
          "checklist": [
            "Reported symptoms",
            "Observed redness",
            "Accurate notification time",
            "No invented findings"
          ],
          "id": "healthcare-ch03-task05",
          "grammar": {
            "title": "Passive, Perfekt and adjective endings",
            "items": [
              {
                "prompt": "Das Team ___ um 14:32 Uhr informiert. (werden, Präteritum)",
                "accepted": [
                  "wurde"
                ]
              },
              {
                "prompt": "Der Patient berichtet, dass der Juckreiz plötzlich ___. (auftreten, Perfekt)",
                "accepted": [
                  "aufgetreten ist"
                ]
              },
              {
                "prompt": "Nach ___ Zeit zeigte sich ein ___ Ausschlag. (kurz; stark)",
                "accepted": [
                  "kurzer; starker"
                ]
              }
            ]
          }
        }
      ]
    }
  ]
};
export const professionalGrammarByTask=Object.fromEntries(healthcareCourse.chapters.flatMap(ch=>ch.tasks.map(t=>[t.id,t.grammar])));
export const normalizeAnswer=value=>String(value??"").trim().toLocaleLowerCase("de").replace(/[.!?]+$/,"").replace(/\s+/g," ").replace(/\s*;\s*/g,";").normalize("NFC");
export function gradeProfessionalTask(task,answer){if(task.type==="form")return task.fields.map(field=>({id:field.id,correct:field.accepted.some(v=>normalizeAnswer(v)===normalizeAnswer(answer?.[field.id]))}));if(task.type==="choice")return [{id:task.id,correct:answer===task.correct}];return null;}
export function gradeProfessionalGrammar(exercise,answers={}){return exercise.items.map((item,index)=>({index,correct:item.accepted.some(v=>normalizeAnswer(v)===normalizeAnswer(answers[index]))}));}
export const professionalDraftKey=(uid,course,chapter)=>"falowen:professional-preview:v2:"+[uid,course,chapter].map(encodeURIComponent).join(":");
