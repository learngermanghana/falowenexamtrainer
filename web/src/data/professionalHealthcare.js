export const healthcareCourse = {
  id: "healthcare-de", title: "Deutsch im Gesundheitswesen", level: "B1–B2",
  syllabus: ["Patientenaufnahme", "Anamnese", "Beschwerden und Symptome", "Medikamente und Allergien", "Körperpflege und Alltag", "Untersuchungen", "Notfallsituationen", "Patientenübergabe", "Pflegedokumentation", "Gespräche mit Angehörigen", "Kommunikation im Team", "Berufliche Simulation"],
  chapters: [{
    id: "patientenaufnahme", title: "Patientenaufnahme",
    podcast: { title: "Bei der Aufnahme", youtubeId: "c8XfJrlyM8k", url: "https://youtu.be/c8XfJrlyM8k", script: "Willkommen bei Deutsch im Berufsalltag. Heute geht es um die Patientenaufnahme. Fragen Sie höflich und dokumentieren Sie nur bestätigte Informationen. Zum Beispiel: Guten Tag, mein Name ist Anna. Könnten Sie mir bitte sagen, wie Sie heißen? Seit wann haben Sie Beschwerden? Welche Medikamente nehmen Sie ein? Sind Allergien bekannt? Wenn eine Angabe fehlt, fragen Sie nach. Wiederholen Sie wichtige Informationen, damit die Patientin sie bestätigen kann. Sagen Sie zum Beispiel: Habe ich Sie richtig verstanden? Vermeiden Sie Versprechen über medizinische Ergebnisse. Bei Fragen zur Behandlung wenden Sie sich an das zuständige Fachpersonal." },
    lecture: { url: "", title: "Patientenaufnahme: höflich fragen und sachlich dokumentieren", notes: ["Introduce yourself and explain why you are asking questions.", "Use open questions, then clarify missing details.", "Distinguish patient-reported information from confirmed facts.", "Repeat important details and use neutral reporting language."] },
    grammar: [
      { title: "Höfliche indirekte Fragen", rule: "Use verb-final word order in indirect questions.", examples: ["Könnten Sie mir sagen, welche Medikamente Sie einnehmen?", "Könnten Sie mir sagen, ob Allergien bekannt sind?"] },
      { title: "Seit + Dativ", rule: "Use seit with the present tense for an ongoing symptom.", examples: ["Seit zwei Tagen habe ich Beschwerden.", "Seit wann haben Sie Schmerzen?"] },
      { title: "Modalverben und Konjunktiv II", rule: "Use kann for ability and könnte for a polite offer. The infinitive goes to the end.", examples: ["Ich kann Ihre Sorge verstehen.", "Ich könnte beim zuständigen Fachpersonal nachfragen."] },
      { title: "Perfekt in berichteten Angaben", rule: "In a dass clause, the past participle precedes the finite auxiliary at the end.", examples: ["Sie berichtet, dass sie gestern ein Medikament eingenommen hat."] },
      { title: "Patientenangaben wiedergeben", rule: "Use berichtet, dass … with verb-final order to attribute a statement.", examples: ["Die Patientin berichtet, dass sie seit zwei Tagen Bauchschmerzen hat."] }
    ],
    vocabulary: [["die Aufnahme","admission"],["die Beschwerden","symptoms"],["die Vorerkrankung","pre-existing condition"],["die Allergie","allergy"],["die Angaben","information"],["die Übergabe","handover"]],
    tasks: [
      { id: "admission", type: "form", title: "Patientenaufnahmebogen", instruction: "Listen to the fictional patient and complete the form in German. Use only information you hear.", audio: "Guten Tag. Ich heiße Eva Sommer. Ich habe seit zwei Tagen Bauchschmerzen. Ich habe Asthma. Ich bin gegen Penicillin allergisch. Ich nehme ein Asthmaspray.", fields: [
        { id:"name", label:"Name", accepted:["Eva Sommer"] }, {id:"symptoms",label:"Beschwerden",accepted:["Bauchschmerzen","Bauchschmerzen seit zwei Tagen","seit zwei Tagen Bauchschmerzen"]}, {id:"duration",label:"Seit wann?",accepted:["seit zwei Tagen","zwei Tage","2 Tage","seit 2 Tagen"]}, {id:"history",label:"Vorerkrankung",accepted:["Asthma"]}, {id:"allergy",label:"Allergie",accepted:["Penicillin","Penicillinallergie","Penicillin-Allergie"]}, {id:"medication",label:"Medikament",accepted:["Asthmaspray","ein Asthmaspray","Asthma-Spray"]}] },
      { id:"questions", type:"text", title:"Rückfragen stellen", instruction:"Write three polite questions to clarify the name, frequency and last use of the medication.", situation:"Ich nehme Tabletten, aber ich weiß nicht genau, wie sie heißen.", model:"Könnten Sie mir sagen, wie die Tabletten heißen? Wie oft nehmen Sie sie ein? Wann haben Sie sie zuletzt eingenommen?", checklist:["Asked for the name", "Asked about frequency", "Asked about last use"] },
      { id:"reaction",type:"choice",title:"Auf Sorgen reagieren",instruction:"Choose the most appropriate professional response.",situation:"Ich habe Angst vor der Untersuchung. Tut das weh?",options:["Das tut bestimmt nicht weh.","Ich verstehe Ihre Sorge. Ich frage beim zuständigen Fachpersonal nach, damit Ihre Fragen beantwortet werden.","Darüber müssen Sie sich keine Gedanken machen."],correct:1,explanation:"Acknowledge the concern and refer clinical questions to the responsible professional. Do not promise a medical outcome."},
      { id:"handover",type:"speaking",title:"Patientenübergabe",instruction:"Give a short spoken handover based on Task 1. Do not add unconfirmed details.",model:"Frau Eva Sommer berichtet über Bauchschmerzen seit zwei Tagen. Sie gibt Asthma und eine Penicillinallergie an. Sie verwendet ein Asthmaspray.",checklist:["Included the reported symptoms and duration","Included the reported history, allergy and medication","Attributed the information to the patient"]},
      { id:"documentation",type:"text",title:"Aufnahmebericht",instruction:"Write a concise admission note based on Task 1. Attribute the details to the patient.",model:"Die Patientin Eva Sommer berichtet, dass sie seit zwei Tagen Bauchschmerzen hat. Als Vorerkrankung gibt sie Asthma an. Sie berichtet über eine Penicillinallergie und die Anwendung eines Asthmasprays.",checklist:["Included all reported facts","Used neutral language","Did not invent clinical findings"]}
    ]
  }]
};
export const normalizeAnswer = value => String(value ?? "").trim().toLocaleLowerCase("de").replace(/[.!?]+$/, "").replace(/\s+/g," ");
export function gradeProfessionalTask(task, answer) {
  if (task.type === "form") return task.fields.map(field => ({id:field.id, correct:field.accepted.some(value=>normalizeAnswer(value)===normalizeAnswer(answer?.[field.id]))}));
  if (task.type === "choice") return [{id:task.id,correct:answer===task.correct}];
  return null;
}
export const professionalDraftKey = (uid, course, chapter) => "falowen:professional-preview:v1:"+[uid,course,chapter].map(encodeURIComponent).join(":");

// One situation plus one applied grammar exercise per slide; practice-only answer keys.
export const professionalGrammarByTask = {
  "admission": {
    "title": "Seit + Dativ",
    "items": [
      {
        "prompt": "Ich habe seit ___ Tagen Bauchschmerzen. (zwei)",
        "accepted": [
          "zwei"
        ]
      },
      {
        "prompt": "Seit ___ Woche nehme ich das Medikament. (eine)",
        "accepted": [
          "einer"
        ]
      },
      {
        "prompt": "Seit ___ Monat habe ich diese Beschwerden. (ein)",
        "accepted": [
          "einem"
        ]
      }
    ]
  },
  "questions": {
    "title": "Konjunktiv II und indirekte Fragen",
    "items": [
      {
        "prompt": "Form a polite request: Wie heißen die Tabletten? Begin with: Könnten Sie mir sagen, …?",
        "accepted": [
          "Könnten Sie mir sagen, wie die Tabletten heißen"
        ]
      },
      {
        "prompt": "Complete: Könnten Sie mir sagen, ob Sie das Medikament regelmäßig ___? (einnehmen)",
        "accepted": [
          "einnehmen"
        ]
      },
      {
        "prompt": "Complete: Wäre es möglich, mir den Namen des Medikaments zu ___? (nennen)",
        "accepted": [
          "nennen"
        ]
      }
    ]
  },
  "reaction": {
    "title": "Modalverben und höfliche Reaktionen",
    "items": [
      {
        "prompt": "Ich ___ Ihre Sorge verstehen. (können)",
        "accepted": [
          "kann"
        ]
      },
      {
        "prompt": "Complete the polite offer: Ich ___ beim zuständigen Fachpersonal nachfragen. (können, Konjunktiv II)",
        "accepted": [
          "könnte"
        ]
      },
      {
        "prompt": "Sie ___ Ihre Fragen gern mit dem zuständigen Fachpersonal besprechen. (dürfen)",
        "accepted": [
          "dürfen"
        ]
      }
    ]
  },
  "handover": {
    "title": "Nebensätze mit dass",
    "items": [
      {
        "prompt": "Die Patientin berichtet, dass sie seit zwei Tagen Bauchschmerzen ___. (haben)",
        "accepted": [
          "hat"
        ]
      },
      {
        "prompt": "Sie gibt an, dass sie ein Asthmaspray ___. (verwenden)",
        "accepted": [
          "verwendet"
        ]
      },
      {
        "prompt": "Sie sagt, dass sie gegen Penicillin allergisch ___. (sein)",
        "accepted": [
          "ist"
        ]
      }
    ]
  },
  "documentation": {
    "title": "Perfekt und berichtete Angaben",
    "items": [
      {
        "prompt": "Die Patientin gibt an, dass sie gestern ein Medikament ___. (einnehmen, Perfekt)",
        "accepted": [
          "eingenommen hat"
        ]
      },
      {
        "prompt": "Sie berichtet, dass sie die Beschwerden gestern erstmals ___. (bemerken, Perfekt)",
        "accepted": [
          "bemerkt hat"
        ]
      },
      {
        "prompt": "Sie sagt, dass sie bereits mit dem Arzt ___. (sprechen, Perfekt)",
        "accepted": [
          "gesprochen hat"
        ]
      }
    ]
  }
};
export function gradeProfessionalGrammar(exercise, answers = {}) {
  return exercise.items.map((item,index)=>({index,correct:item.accepted.some(value=>normalizeAnswer(value)===normalizeAnswer(answers[index]))}));
}
