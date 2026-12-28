const normalizeLevel = (level = "") => String(level || "").trim().toUpperCase();
const B1_DAY0_ORIENTATION_URL = ["https://youtu.be/QMWj", "_N6ncwI"].join("");

const ADDITIONAL_LESSON_VIDEO_RESOURCES = {
  A1: {
    4: [
      {
        key: "a1-day4-german-numbers-ai-video",
        chapter: "2",
        title: "Kapitel 2 · German Numbers · AI video",
        description:
          "AI-generated lesson for German numbers, pronunciation and number formation practice.",
        url: "https://youtu.be/t_t5vxVvGyc",
      },
    ],
    16: [
      {
        key: "a1-day16-food-negation-daily-life-ai-video",
        chapter: "9",
        title: "A1 Day 16 · Kapitel 9 · Food and Negation · AI video",
        description:
          "Illustrated A1 revision of nein, nicht, and kein using café examples and a short quiz.",
        url: "https://youtu.be/TapLvFNfdP8",
      },
      {
        key: "a1-day16-chapter-10-food-daily-life-ai-video",
        chapter: "10",
        title: "A1 Day 16 · Kapitel 10 · Food and Daily Life · AI video",
        description: "A1 revision for grocery shopping, the weekly market, and everyday cooking.",
        url: "https://youtu.be/_CK6mKHlbNw",
      },
    ],
    18: [
      {
        key: "a1-day18-two-way-prepositions-directions-movement-ai-video",
        chapter: "12.1",
        title: "A1 Day 18 · Two-way Prepositions + Directions and Movement · AI video",
        description:
          "AI video lesson for two-way prepositions, directions and movement in Chapter 12.1.",
        url: "https://youtu.be/khdsxaMZN-Y",
      },
    ],
    19: [
      {
        key: "a1-day19-goethe-speaking-practice-ai-video",
        chapter: "5.9",
        title: "A1 Day 19 · Goethe Speaking Practice · AI video",
        description:
          "AI video practice for Goethe A1 Sprechen Teil 1, Teil 2 and Teil 3 with model answers.",
        url: "https://youtu.be/gprnEZtMUPM",
      },
    ],
  },
  B1: {
    0: [
      {
        key: "teacher-b1-day0-orientation-video",
        chapter: "Tutorial",
        title: "B1 Day 0 · Orientation video",
        description:
          "Watch this B1 orientation video before completing the Day 0 guide and readiness activities.",
        url: B1_DAY0_ORIENTATION_URL,
      },
    ],
    6: [
      {
        key: "b1-day6-stadt-oder-land-ai-video",
        chapter: "2.6",
        title: "B1 Day 6 · Leben in der Stadt oder auf dem Land? · AI video",
        description:
          "AI video lesson for comparing city and country life, giving reasons and expressing contrasts at B1 level.",
        url: "https://youtu.be/5tGvAPq6hGk?si=uI_ODAT_A6_mZjG2",
      },
    ],
    11: [
      {
        key: "b1-day11-teamspiele-kooperative-aktivitaeten-ai-video",
        chapter: "4.11",
        title: "B1 Day 11 · Teamspiele und kooperative Aktivitäten · AI video",
        description:
          "AI video lesson for teamwork, cooperative activities, communication and shared problem-solving at B1 level.",
        url: "https://youtu.be/XCNpkLMx6gk",
      },
    ],
    12: [
      {
        key: "b1-day12-abenteuer-in-der-natur-ai-video",
        chapter: "4.12",
        title: "B1 Day 12 · Abenteuer in der Natur · AI video",
        description:
          "AI video lesson for outdoor adventures, nature activities, experiences and useful B1 vocabulary.",
        url: "https://youtu.be/9NNSVqw-Y5A",
      },
    ],
    16: [
      {
        key: "b1-day16-pruefungsangst-stressbewaeltigung-ai-video",
        chapter: "5.16",
        title: "B1 Day 16 · Prüfungsangst und Stressbewältigung · AI video",
        description:
          "AI video lesson for exam anxiety, stress management and practical coping strategies at B1 level.",
        url: "https://youtu.be/JTq-kJXh7ZQ",
      },
    ],
    18: [
      {
        key: "b1-day18-wege-zum-wunschberuf-ai-video",
        chapter: "6.18",
        title: "B1 Day 18 · Wege zum Wunschberuf · AI video",
        description:
          "AI video lesson for describing career paths, qualifications, applications and ways to reach a dream job.",
        url: "https://youtu.be/kCFkWHcOakc",
      },
    ],
    19: [
      {
        key: "b1-day19-vorstellungsgespraech-ai-video",
        chapter: "6.19",
        title: "B1 Day 19 · Das Vorstellungsgespräch · AI video",
        description:
          "AI video lesson for speaking politely and professionally during a job interview.",
        url: "https://youtu.be/ha-uyeX2aVw?si=21xSaYQZVyH2ha2q",
      },
    ],
    20: [
      {
        key: "b1-day20-ausbildung-qualifikationen-ai-video",
        chapter: "6.20",
        title: "B1 Day 20 · Wie wird man …? · AI video",
        description:
          "AI video lesson for Ausbildung, qualifications, career paths and professional opportunities.",
        url: "https://youtu.be/g__8v0xamUI",
      },
    ],
    21: [
      {
        key: "b1-day21-lebensformen-heute-ai-video",
        chapter: "7.21",
        title: "B1 Day 21 · Lebensformen heute · AI video",
        description:
          "AI video lesson for comparing family, shared flats, single life and modern living arrangements at B1 level.",
        url: "https://youtu.be/nCSa1JBapEs",
      },
    ],
    22: [
      {
        key: "b1-day22-beziehung-werte-ai-video",
        chapter: "7.22",
        title: "B1 Day 22 · Was ist dir in einer Beziehung wichtig? · AI video",
        description:
          "AI video lesson for talking about trust, respect, communication and values in relationships at B1 level.",
        url: "https://youtu.be/D88j-22s7Ow",
      },
    ],
    23: [
      {
        key: "b1-day23-erstes-date-ai-video",
        chapter: "7.23",
        title: "B1 Day 23 · Erstes Date · AI video",
        description:
          "AI video lesson for first-date situations, polite conversation and typical relationship vocabulary at B1 level.",
        url: "https://youtu.be/z0o4AKwC2Jw",
      },
    ],
    24: [
      {
        key: "b1-day24-konsum-nachhaltigkeit-ai-video",
        chapter: "8.24",
        title: "B1 Day 24 · Konsum und Nachhaltigkeit · AI video",
        description:
          "AI video lesson for discussing sustainable consumption, environmental responsibility and everyday choices at B1 level.",
        url: "https://youtu.be/IEkOJbMjngk",
      },
    ],
    25: [
      {
        key: "b1-day25-online-shopping-rights-risks-ai-video",
        chapter: "8.25",
        title: "B1 Day 25 · Online einkaufen – Rechte und Risiken · AI video",
        description:
          "AI video lesson for online shopping, consumer rights, complaints, returns and safe purchasing at B1 level.",
        url: "https://youtu.be/wlbEusnTbj4",
      },
    ],
    26: [
      {
        key: "b1-day26-reiseprobleme-loesungen-ai-video",
        chapter: "9.26",
        title: "B1 Day 26 · Reiseprobleme und Lösungen · AI video",
        description:
          "AI video lesson for travel problems, complaints, solutions and useful phrases at B1 level.",
        url: "https://youtu.be/zepPwqf-orA?si=1r6nME-tz4WxLqSA",
      },
    ],
    27: [
      {
        key: "b1-day27-umweltfreundlich-im-alltag-ai-video",
        chapter: "10.27",
        title: "B1 Day 27 · Umweltfreundlich im Alltag · AI video",
        description:
          "AI video lesson for eco-friendly habits, everyday sustainability and environmental vocabulary at B1 level.",
        url: "https://youtu.be/ppH6fDhlcWY",
      },
    ],
    28: [
      {
        key: "b1-day28-klimafreundlich-leben-ai-video",
        chapter: "10.28",
        title: "B1 Day 28 · Klimafreundlich leben · AI video",
        description:
          "AI video lesson for climate-friendly living, personal choices and environmental responsibility at B1 level.",
        url: "https://youtu.be/rJ3lEt3T4-4",
      },
    ],
  },
  B2: {
    0: [
      {
        key: "b2-day0-self-learning-onboarding-video",
        chapter: "Tutorial",
        title: "B2 Day 0 · Self-learning onboarding video",
        description:
          "Watch this onboarding video before completing the B2 Day 0 self-learning orientation and readiness check.",
        url: "https://youtu.be/AH2dPdqjfTo",
      },
    ],
    1: [
      {
        key: "b2-day1-umweltschutz-im-alltag-ai-video",
        chapter: "1.1",
        title: "B2 Day 1 · Umweltschutz im Alltag – Müll vermeiden · AI video",
        description:
          "AI video lesson for waste prevention, method, purpose, consequence and B2 reading strategies.",
        url: "https://youtu.be/Ajp5-ZGUFJo",
      },
    ],
    2: [
      {
        key: "b2-day2-muelltrennung-recycling-ai-video",
        chapter: "1.2",
        title: "B2 Day 2 · Mülltrennung, Recycling und Kreislaufwirtschaft · AI video",
        description:
          "Grammatik-Wiederholung zu Vorgangspassiv, Zustandspassiv, Modalpassiv und Nominalisierung.",
        url: "https://youtu.be/OvwMBOWvMag",
      },
    ],
    3: [
      {
        key: "b2-day3-lebensmittelverschwendung-ai-video",
        chapter: "1.3",
        title: "B2 Day 3 · Lebensmittelverschwendung und nachhaltiger Konsum · AI video",
        description:
          "Grammatik-Wiederholung zu je … desto, obwohl/trotz und ohne … zu/statt … zu.",
        url: "https://youtu.be/UsMO_S9I77w",
      },
    ],
    4: [
      {
        key: "b2-day4-plastik-verpackungen-ai-video",
        chapter: "1.4",
        title: "B2 Day 4 · Plastik, Verpackungen und bewusster Einkauf · AI video",
        description: "Grammatik: ohne … zu / statt … zu, nicht nur … sondern auch, indem / dadurch, dass.",
        url: "https://youtu.be/FXuvriL5dOM",
      },
    ],
    5: [
      {
        key: "b2-day5-nachhaltige-mobilitaet-ai-video",
        chapter: "1.5",
        title: "B2 Day 5 · Nachhaltige Mobilität und öffentlicher Verkehr · AI video",
        description: "Grammatik: Vergleiche mit während und wohingegen, je … desto und Vorschläge mit Konjunktiv II.",
        url: "https://youtu.be/tZ3UejdWv6I",
      },
    ],
    28: [
      {
        key: "b2-day28-chapter-6-3-ai-video",
        chapter: "6.3",
        title: "B2 Day 28 · Gesellschaft im Wandel – Prüfungstraining · AI video",
        description:
          "AI video lesson for the final B2 review and exam-training focus in Chapter 6.3.",
        url: "https://youtu.be/aJSSD0bohD0",
      },
    ],
  },
  C1: {
    6: [
      {
        key: "c1-day6-gesundheitspolitik-praevention-ai-video",
        chapter: "2.1",
        title: "C1 Day 6 · Gesundheitspolitik und Prävention · AI video",
        description: "Grammatik: Passiversatzformen und Ursache–Folge.",
        url: "https://youtu.be/3Qlyf12t6fE",
      },
    ],
    7: [
      {
        key: "c1-day7-reisen-nachhaltigkeit-ai-video",
        chapter: "2.2",
        title: "C1 Day 7 · Reisen und Nachhaltigkeit · AI video",
        description: "Grammatik: Reiseformen nach konkreten Kriterien vergleichen und mit zwar … allerdings differenziert abwägen.",
        url: "https://youtu.be/LmtxOd0T_OQ",
      },
    ],
    8: [
      {
        key: "c1-day8-wohnen-stadtentwicklung-ai-video",
        chapter: "2.3",
        title: "C1 Day 8 · Wohnen und Stadtentwicklung · AI video",
        description: "Grammatik im Kontext: Wohnen und Stadtentwicklung.",
        url: "https://youtu.be/o9GFN2Ko4FM",
      },
    ],
  },
};

export const getAdditionalLessonVideoResources = (level, day) => {
  const normalizedLevel = normalizeLevel(level);
  const normalizedDay = Number(day);

  return ADDITIONAL_LESSON_VIDEO_RESOURCES[normalizedLevel]?.[normalizedDay] || [];
};
