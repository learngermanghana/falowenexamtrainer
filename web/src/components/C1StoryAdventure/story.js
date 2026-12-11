export const scenes = [
  {
    zone: "library",
    area: "Vor der Bibliothek",
    place: "Leipzig · Stadtteilbibliothek",
    time: "18:42",
    intro: {
      title: "Ein Gerücht macht die Runde",
      copy: "Im Nachbarschaftschat heißt es, die Stadt habe die Schließung der Bibliothek längst beschlossen. Um 19:30 Uhr beginnt die Bürgerversammlung. Vor der Tür wartet die Bibliothekarin Aylin Demir.",
      help: "The neighborhood chat claims the city has already decided to close the library. The public meeting starts at 7:30 p.m. Librarian Aylin Demir is waiting outside.",
      action: "Zu Frau Demir gehen",
      actionEn: "Walk over to Ms. Demir",
    },
    decision: {
      title: "Was weiß sie wirklich?",
      copy: "Frau Demir senkt die Stimme. Sie hat am Telefon erfahren, dass der Standort angeblich aufgegeben werden soll. Auf wessen Aussage sich die Information stützt, lässt sie offen.",
      prompt: "Wie fragst du nach, um die Aussage einordnen zu können?",
      help: "Ms. Demir heard over the phone that the branch might close. She leaves the source unclear. How do you ask her to clarify what she knows?",
    },
    skill: "Quellen einordnen",
    choices: [
      {
        text: "Verstehe. Dann darf ich Sie mit der Aussage zitieren, die Schließung stehe fest?",
        en: "I see. May I quote you as saying the closure is a certainty?",
        response: "Kein Zitat für den Chat",
        effect: "Frau Demir widerspricht sofort. Im Archiv zeigt sie dir das Protokoll, hält sich mit weiteren Auskünften aber zurück.",
        note: "Mit „stehe fest“ machst du aus einer Vermutung eine Gewissheit. Der Konjunktiv I kennzeichnet hier zwar die Wiedergabe, trägt die Übertreibung aber weiter.",
        help: "She objects. You can see the minutes, but she holds back further information. “Stehe fest” presents an unverified claim as certain, even in reported speech.",
        summary: "Vertrauen verloren",
      },
      {
        text: "Was davon können Sie aus eigener Kenntnis bestätigen, und was wurde Ihnen lediglich zugetragen?",
        en: "What can you confirm firsthand, and what have you only heard from others?",
        response: "Frau Demir fasst Vertrauen",
        effect: "Frau Demir hat selbst nur die Tagesordnung gesehen. Sie bringt dich ins Archiv und verrät dir, dass der entscheidende Absatz auf der zweiten Seite steht.",
        note: "„Aus eigener Kenntnis“ und „zugetragen“ unterscheiden direkte Kenntnis von Hörensagen. Die Frage lässt Raum für eine vertrauliche Antwort.",
        help: "She only saw the agenda firsthand. She takes you to the archive and points you to page two. Your question distinguishes firsthand knowledge from hearsay.",
        summary: "Vertrauen gewonnen",
        strong: true,
      },
      {
        text: "Wenn Sie keine schriftliche Bestätigung haben, werde ich die Sache vorerst ganz ausklammern.",
        en: "Without written confirmation, I’ll leave the issue out for now.",
        response: "Eine Spur bleibt ungenutzt",
        effect: "Frau Demir geht auf das Telefonat nicht weiter ein. Das öffentliche Protokoll kannst du im Archiv einsehen. Was sie selbst weiß, bleibt offen.",
        note: "Du vermeidest eine vorschnelle Behauptung. Eine offene Nachfrage hätte dir erlaubt, den Hinweis zu prüfen, ohne ihn schon als Tatsache zu behandeln.",
        help: "You avoid spreading an unverified claim and can read the public minutes. By ruling out the lead, you miss the chance to ask what she knows.",
        summary: "Hinweis offengelassen",
      },
    ],
  },
  {
    zone: "archive",
    area: "Im Archiv",
    place: "Stadtteilbibliothek · Archiv",
    time: "18:56",
    intro: {
      title: "Die zweite Seite",
      copy: "Im Archiv liegt das Protokoll des Kulturausschusses. Neben der Überschrift „Zukunft des Standorts“ hat jemand ein Ausrufezeichen gesetzt.",
      clue: "Frau Demir hat dir die Seite mit der entscheidenden Passage genannt.",
      clueEn: "Ms. Demir told you where to find the key passage.",
      help: "The cultural committee’s minutes are in the archive. Someone has added an exclamation mark next to the heading “Future of the branch.”",
      action: "Zum Protokoll gehen",
      actionEn: "Walk over to the minutes",
    },
    decision: {
      title: "Beschluss oder Möglichkeit?",
      copy: "Im Protokoll steht, was der Ausschuss für den Fall einer Finanzierungslücke erwägt.",
      quote: "„Sollte bis Ende März kein tragfähiges Finanzierungskonzept vorliegen, wäre eine Schließung in Erwägung zu ziehen.“",
      prompt: "Was schreibst du in den Nachbarschaftschat?",
      help: "The minutes say: “If no viable funding plan is in place by the end of March, closure would have to be considered.” What do you write in the neighborhood chat?",
    },
    skill: "Bedingungen wiedergeben",
    choices: [
      {
        text: "Der Ausschuss hat die Schließung für Ende März beschlossen, sofern sich bis dahin keine Finanzierung findet.",
        en: "The committee has decided to close the library at the end of March unless funding is found.",
        response: "Im Chat schrillen die Alarmglocken",
        effect: "Deine Nachricht wird geteilt. Einige Nachbarinnen und Nachbarn kommen zur Versammlung, weil sie glauben, dass der Termin schon feststeht.",
        note: "„Sollte … vorliegen“ nennt eine Bedingung. „Wäre … in Erwägung zu ziehen“ kündigt eine Prüfung an. Deine Nachricht macht daraus einen bedingten Beschluss mit Schließungsdatum.",
        help: "People share your message and assume there is a closure date. The document only says the committee would consider closing if the condition is met.",
        summary: "Beschluss unterstellt",
      },
      {
        text: "Im Protokoll ist von einer Finanzierung die Rede. Über die Zukunft des Standorts lässt sich daraus nichts ableiten.",
        en: "The minutes mention funding. They tell us nothing about the branch’s future.",
        response: "Die Frist geht unter",
        effect: "Die Nachricht beruhigt den Chat kurz. Da die Frist unerwähnt bleibt, wissen die Anwesenden später kaum, wie dringend ein Vorschlag ist.",
        note: "Du vermeidest einen voreiligen Schluss. Der Text enthält aber eine konkrete Frist und nennt ausdrücklich eine mögliche Schließung.",
        help: "You avoid jumping to conclusions, but your summary omits the real deadline and the risk of closure.",
        summary: "Frist ausgelassen",
      },
      {
        text: "Die Schließung steht zur Debatte, falls bis Ende März kein tragfähiger Finanzierungsplan vorliegt. Beschlossen ist sie bislang nicht.",
        en: "The committee may consider closing if there is no viable funding plan by the end of March. No decision has been made.",
        response: "Die Klarstellung kommt an",
        effect: "Mehrere Nachbarn löschen ihre Warnmeldungen. Eine Initiative kündigt an, einen Finanzierungsvorschlag mit zur Versammlung zu bringen.",
        note: "„Falls“ erhält die Bedingung. „Bislang“ grenzt den aktuellen Stand zeitlich ein. So bleiben Frist und Unsicherheit beide sichtbar.",
        help: "Neighbors remove their earlier warnings. A local group promises to bring a funding proposal. You preserve the condition, the deadline, and the uncertainty.",
        summary: "Sachlage geklärt",
        strong: true,
      },
    ],
  },
  {
    zone: "hall",
    area: "Bei der Versammlung",
    place: "Stadtteilbibliothek · Lesesaal",
    time: "19:31",
    intro: {
      title: "Das Wort hat Lukas",
      copy: "Im Lesesaal prallen die Positionen aufeinander. Die Stadtkämmerin verweist auf die laufenden Kosten. Die Bürgerinitiative erinnert an den Wert des Angebots. Die Moderatorin bittet dich um einen Vorschlag.",
      clue: "Dank deiner Nachricht liegt bereits ein Finanzierungsvorschlag der Initiative vor.",
      clueEn: "Thanks to your message, a neighborhood group has already brought a funding proposal.",
      help: "The city treasurer points to ongoing costs. A citizens’ group stresses the library’s value. The moderator asks you to propose a next step.",
      action: "Zum Mikrofon gehen",
      actionEn: "Walk to the microphone",
    },
    decision: {
      title: "Die Debatte braucht einen Ausweg",
      copy: "Die Moderatorin erwartet einen Vorschlag, mit dem Verwaltung und Initiative weiterarbeiten können.",
      prompt: "Was sagst du ins Mikrofon?",
      help: "The moderator wants a next step both the city administration and the citizens’ group can work with. What do you say into the microphone?",
    },
    skill: "Zwischen Positionen vermitteln",
    choices: [
      {
        text: "So nachvollziehbar die Haushaltsbedenken auch sind, schlage ich vor, dass Verwaltung und Initiative bis Mitte März gemeinsam zwei Finanzierungsmodelle prüfen.",
        en: "Understandable as the budget concerns are, I suggest that the city and the citizens’ group assess two funding models together by mid-March.",
        response: "Ein konkreter Antrag steht im Raum",
        effect: "Die Kämmerin erklärt sich bereit, Zahlen offenzulegen. Die Initiative wird gebeten, ihre Vorschläge in die Prüfung einzubringen.",
        note: "Die Wendung „So nachvollziehbar … auch sind“ räumt der Gegenseite einen berechtigten Punkt ein. Zuständigkeit und Frist machen den Vorschlag überprüfbar.",
        help: "The treasurer agrees to release the figures. Your concessive phrasing recognizes the budget concerns. The deadline and named parties make the proposal actionable.",
        summary: "Gemeinsame Prüfung angestoßen",
        strong: true,
      },
      {
        text: "Angesichts der angespannten Haushaltslage sollten wir die Frage vertagen, bis die Verwaltung sämtliche Zahlen vorgelegt hat.",
        en: "Given the tight budget, we should postpone the issue until the administration supplies all the figures.",
        response: "Die Initiative wartet auf Zahlen",
        effect: "Die Kämmerin will Unterlagen nachreichen. Die Initiative fragt, wann das geschehen soll. Aus dem Saal kommt kein konkreter Termin.",
        note: "„Angesichts“ begründet die Vertagung sachlich. Ohne feste Frist oder Beteiligung der Initiative bleibt jedoch offen, wie beide Seiten zusammenfinden.",
        help: "The treasurer promises figures, but there is no date. Your proposal is measured, yet it leaves the citizens’ group without a timetable or role.",
        summary: "Entscheidung vertagt",
      },
      {
        text: "Da der kulturelle Nutzen unbestritten ist, sollten wir den Erhalt heute verbindlich zusagen und die Finanzierung anschließend klären.",
        en: "Since the cultural value is beyond dispute, we should commit to keeping the library open today and sort out funding later.",
        response: "Beifall von einer Seite",
        effect: "Die Initiative applaudiert. Die Kämmerin lehnt eine verbindliche Zusage ohne Finanzierung ab. Ein gemeinsamer Antrag kommt so nicht zustande.",
        note: "„Da“ kennzeichnet deine Begründung klar. Der kulturelle Wert beantwortet aber die Haushaltsfrage nicht. Die Formulierung fordert eine Zusage, die eine Seite unter diesen Umständen ablehnt.",
        help: "The citizens’ group applauds, but the treasurer refuses to commit without funding. Your reason is clear, yet the proposal leaves the other side’s main concern unresolved.",
        summary: "Fronten verhärtet",
      },
    ],
  },
];

export function getEnding(choices) {
  const [source, document, mediation] = choices;
  if (document.strong && mediation.strong) {
    return {
      title: "Die Tür bleibt vorerst offen",
      copy: source.strong
        ? "Die Versammlung hält den Prüftermin fest. Frau Demir bietet an, die Initiative mit Nutzungszahlen zu unterstützen. Auf dem Heimweg schreibt dir jemand: „Gut, dass wir die zweite Seite gelesen haben.“"
        : "Die Versammlung hält den Prüftermin fest. Die Initiative bringt ihren Entwurf ein. Frau Demir geht nach Hause, ohne sich der Arbeitsgruppe anzuschließen.",
      help: source.strong
        ? "The meeting sets a date for the review. Ms. Demir offers the group library usage figures. On your way home you receive a message: “Good thing we read page two.”"
        : "The meeting sets a date for the review, and the citizens’ group contributes its draft. Ms. Demir goes home without joining the working group.",
    };
  }
  if (mediation.strong || document.strong) {
    return {
      title: "Die nächste Sitzung entscheidet",
      copy: "Die Versammlung vertagt die Entscheidung. " + (mediation.strong
        ? "Dein Prüfauftrag wird ins Protokoll aufgenommen. Vor einer Abstimmung muss die Moderatorin aber erst mit den Beteiligten klären, was der Ausschuss tatsächlich festgehalten hat."
        : "Eine Finanzierungsidee liegt auf dem Tisch. Die Stadt und die Initiative einigen sich heute noch nicht auf einen gemeinsamen Prüfauftrag."),
      help: mediation.strong
        ? "The decision is postponed. Your proposal is recorded, but before a vote, the moderator must clarify what the committee’s minutes actually say."
        : "The decision is postponed. A funding idea is on the table, but the city and the citizens’ group have yet to agree to review it together.",
    };
  }
  return {
    title: "Eine Frage bleibt offen",
    copy: "Die Versammlung endet ohne gemeinsamen Plan. Im Chat kursieren weiter verschiedene Versionen des Protokolls. Die Frist Ende März läuft.",
    help: "The meeting ends without a joint plan. Different versions of the minutes are still circulating in the chat, and the end-of-March deadline is approaching.",
  };
}
