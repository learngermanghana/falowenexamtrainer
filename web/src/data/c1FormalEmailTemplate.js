export const C1_FORMAL_REQUEST_TEMPLATE = [
  {
    "phrase": "Betreff",
    "meaning": "Betreff: …"
  },
  {
    "phrase": "Anrede",
    "meaning": "Sehr geehrte Damen und Herren,"
  },
  {
    "phrase": "Einleitung",
    "meaning": "Ich wende mich an Sie mit dem Anliegen, mich um … zu bewerben / mich nach … zu erkundigen."
  },
  {
    "phrase": "Hintergründe",
    "meaning": "Der Hauptgrund für mein Anliegen liegt darin, dass ich … Darüber hinaus …"
  },
  {
    "phrase": "Rahmenbedingungen",
    "meaning": "Damit eine erfolgreiche Durchführung möglich ist, wären Rahmenbedingungen optimal, die … gewährleisten."
  },
  {
    "phrase": "Vorschlag",
    "meaning": "Als konkreten nächsten Schritt schlage ich vor, … zu …"
  },
  {
    "phrase": "Schluss",
    "meaning": "Ich wäre Ihnen sehr dankbar, wenn Sie … Über eine zeitnahe Rückmeldung würde ich mich sehr freuen.\n\nMit freundlichen Grüßen\n\n…"
  }
];
export const C1_FORMAL_EMAIL_TEMPLATE = [
  {
    "phrase": "Betreff",
    "meaning": "Betreff: …"
  },
  {
    "phrase": "Anrede",
    "meaning": "Sehr geehrte Damen und Herren,"
  },
  {
    "phrase": "Einleitung",
    "meaning": "Eingangs möchte ich betonen, dass ich volles Verständnis für … habe. Dennoch sehe ich mich veranlasst, Ihnen mein Anliegen bezüglich … mitzuteilen."
  },
  {
    "phrase": "Hintergründe",
    "meaning": "Durch … wird … erheblich erschwert. Insbesondere … gestaltet sich aufgrund … als äußerst schwierig."
  },
  {
    "phrase": "Rahmenbedingungen",
    "meaning": "Damit … aufrechterhalten werden kann, wären Lösungen erforderlich, unter denen … sichergestellt ist."
  },
  {
    "phrase": "Vorschlag",
    "meaning": "Als tragfähigen Kompromiss schlage ich vor, dass … Dadurch ließe sich …"
  },
  {
    "phrase": "Schluss",
    "meaning": "Ich wäre Ihnen sehr dankbar, wenn Sie mein Anliegen prüfen und wir diese Angelegenheit kurzfristig erörtern könnten.\n\nMit freundlichen Grüßen\n\n…"
  }
];
export const C1_FORMAL_LETTER_OPTIONS = [ {label: 'Formal letter – Type A (Anfrage / Bitte / Bewerbung)', text: C1_FORMAL_REQUEST_TEMPLATE.map(item => item.meaning).join('\n\n')}, {label: 'Formal letter – Type B (Beschwerde / Problem)', text: C1_FORMAL_EMAIL_TEMPLATE.map(item => item.meaning).join('\n\n')} ];
