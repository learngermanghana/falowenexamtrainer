import { getLessonsByLevel } from "../data/lessonCatalog";

export const REFERENCE_SCOPE = { language: "german", level: "C1" };
export const REVIEW_INTERVALS = [1, 3, 7, 14];
const DAY_MS = 86400000;
const assignments = new Map(getLessonsByLevel("C1").map(lesson => [lesson.day, lesson.assignmentId]));

export function referenceRequest({ user, level, day, program, writingPrompt }) {
  if (!user?.uid || level !== "C1" || !Number.isInteger(day) || day < 1 || day > 28) return undefined;
  if (!["", "german", "de", "deutsch"].includes(String(program || "").trim().toLowerCase())) return undefined;
  return { day, writingPrompt };
}

const validList = (items, max, keys) => Array.isArray(items) && items.length <= max &&
  items.every(item => keys ? keys.every(key => typeof item?.[key] === "string") : typeof item === "string");

export function isReferenceEntry(entry) {
  const { day, language, level, version, assignmentKey, topic, materials } = entry || {};
  const argumentKeys = ["claim", "reason", "example"];
  return version === 1 && language === REFERENCE_SCOPE.language && level === REFERENCE_SCOPE.level &&
    day >= 1 && day <= 28 && assignments.get(day) === assignmentKey && typeof topic === "string" &&
    validList(materials?.original, 5, argumentKeys) && validList(materials?.suggested, 5, argumentKeys) &&
    validList(materials?.vocabulary, 5, ["term", "meaning"]) && validList(materials?.phrases, 4) &&
    validList(materials?.mistakes, 5, ["wrong", "correct", "reason"]) &&
    materials.original.length + materials.suggested.length >= (entry.recovered === true ? 1 : 3) &&
    materials.original.length + materials.suggested.length <= 5 &&
    (entry.recovered === true || (materials.vocabulary.length > 0 && materials.phrases.length > 0));
}

export const referenceEntryId = (uid, entry) => `${uid}__${entry.language}__${entry.level}__${entry.assignmentKey}`;

export function initialRevision(now = Date.now()) {
  return { step: 0, dueAt: now + REVIEW_INTERVALS[0] * DAY_MS };
}

export function nextRevision(current, recalled, now = Date.now()) {
  if (!recalled) return initialRevision(now);
  if (current.step >= REVIEW_INTERVALS.length || current.dueAt > now) return current;
  const step = current.step + 1;
  return { step, dueAt: step === REVIEW_INTERVALS.length ? null : now + REVIEW_INTERVALS[step] * DAY_MS };
}

export function revisionStatus(revision, now = Date.now()) {
  if (revision.step >= REVIEW_INTERVALS.length) return "Mastered";
  return revision.dueAt <= now ? "Due for revision" : "Learning";
}

export function referenceSections(materials) {
  const argumentsAsText = items => items.map(({ claim, reason, example }) => [
    claim, ...(reason ? [`Begründung: ${reason}`] : []), ...(example ? [`Beispiel: ${example}`] : []),
  ].join("\n"));
  return [
    ["Kernargumente aus deinem Text", argumentsAsText(materials.original)],
    ["Ergänzende Argumente der KI", argumentsAsText(materials.suggested)],
    ["Wortschatz", materials.vocabulary.map(({ term, meaning }) => `${term} — ${meaning}`)],
    ["Redemittel", materials.phrases],
    ["Typische Fehler", materials.mistakes.map(({ wrong, correct, reason }) =>
      `Fehler „${wrong}“ · Korrektur „${correct}“${reason ? ` — ${reason}` : ""}`)],
  ];
}

export const TRANSFER_PROMPTS = [
  ["Bibliotheken", "Sollten öffentliche Bibliotheken auch als Lern- und Arbeitsräume dienen?"],
  ["Vier-Tage-Woche", "Sollte die Vier-Tage-Woche bei gleichem Gehalt staatlich gefördert werden?"],
  ["Stadtbegrünung", "Sollten Städte mehr Parkplätze in Grünflächen umwandeln?"],
  ["Übersetzungs-Apps", "Welche Rolle sollten automatische Übersetzungs-Apps im Sprachunterricht spielen?"],
  ["Reparaturen", "Sollten Unternehmen verpflichtet werden, Ersatzteile länger anzubieten?"],
  ["Wissenschaftskommunikation", "Sollten Forschungseinrichtungen ihre Ergebnisse allgemeinverständlich veröffentlichen müssen?"],
  ["Bürgerhaushalt", "Sollten Einwohnerinnen und Einwohner direkt über einen Teil des kommunalen Haushalts entscheiden?"],
  ["Gesundheitsdaten", "Unter welchen Bedingungen sollten anonymisierte Gesundheitsdaten für die Forschung genutzt werden?"],
];

export function quickReferenceSections(materials) {
  const sections = [
    ["Kernargumente aus deinem Text", materials.original.map(x => x.claim)],
    ["Ergänzende Argumente der KI", materials.suggested.map(x => x.claim)],
    ["Wortschatz", materials.vocabulary.map(x => `${x.term} — ${x.meaning}`)],
    ["Redemittel", materials.phrases.slice(0, 3)],
  ];
  const count = value => value.trim().split(/\s+/).filter(Boolean).length;
  let remaining = 100 - sections.reduce((sum, [heading]) => sum + count(heading), 0);
  const result = sections.map(([heading]) => [heading, []]);
  // Round-robin keeps all categories represented; omit whole lines rather than truncate.
  for (let i = 0; i < 5; i++) {
    sections.forEach(([, lines], index) => {
      const line = lines[i];
      if (line && count(line) <= remaining) {
        result[index][1].push(line);
        remaining -= count(line);
      }
    });
  }
  return result.filter(([, lines]) => lines.length);
}

export const REVISION_THEMES = [
  ["Gesellschaft", /gesellschaft|demokratie|politik|gleichberechtigung|kultur|integration|medienkompetenz/i],
  ["Bildung", /bildung|schule|lernen|unterricht|kompetenz|universit/i],
  ["Technologie", /technolog|digital|algorithm|medien|internet|künstlich|automatis/i],
  ["Umwelt", /umwelt|klima|energie|nachhaltig|verkehr|ressourcen/i],
  ["Wirtschaft", /wirtschaft|arbeit|beruf|unternehmen|konsum|geld/i],
  ["Gesundheit", /gesund|medizin|krank|sport|ernährung|pflege/i],
];
export function revisionThemes(entry) {
  const source = [entry.topic, ...entry.materials.original.map(item => item.claim), ...entry.materials.suggested.map(item => item.claim)].join(" ");
  return REVISION_THEMES.filter(([, pattern]) => pattern.test(source)).map(([name]) => name);
}
export function dailyRevisionEntries(entries, now = Date.now()) {
  return [...entries].filter(entry => revisionStatus(entry.revision, now) === "Due for revision")
    .sort((a,b) => a.revision.dueAt - b.revision.dueAt || a.day - b.day).slice(0,3);
}

export function markedAttemptTime(attempt) {
  const value = attempt?.createdAt || attempt?.submissionDate;
  const millis = typeof value?.toMillis === "function" ? value.toMillis()
    : typeof value === "number" ? value : Date.parse(value || "");
  return Number.isFinite(millis) && millis > 0 ? Math.floor(millis) : 0;
}

export function referenceFromMarkedAttempt(attempt) {
  const sourceMarkedAt = markedAttemptTime(attempt);
  if (!sourceMarkedAt || String(attempt?.level || attempt?.courseLevel).toUpperCase() !== "C1") return null;
  const entry = recoverReferenceAttempt(attempt);
  if (!entry || Number(attempt.day) !== entry.day) return null;
  return { ...entry, sourceMarkedAt, sourceAttemptId: String(attempt.id || sourceMarkedAt).slice(0, 120) };
}

export const newestMarkedAttemptFirst = (a, b) =>
  markedAttemptTime(b) - markedAttemptTime(a) || String(b?.id || "").localeCompare(String(a?.id || ""));

export function latestMarkedReferenceEntries(attempts) {
  const byDay = new Map();
  [...attempts].sort(newestMarkedAttemptFirst).forEach(attempt => {
    const day = Number(attempt?.day);
    if (byDay.has(day)) return;
    if (String(attempt?.level || attempt?.courseLevel).toUpperCase() !== "C1" ||
        !markedAttemptTime(attempt) ||
        !(attempt.referenceMaterials || attempt.structuredFeedback || attempt.feedback || attempt.score != null)) return;
    // Do not fall back to an older attempt if the newest marked work lacks usable material.
    byDay.set(day, referenceFromMarkedAttempt(attempt));
  });
  return [...byDay.values()].filter(Boolean);
}

// Recovery is deliberately extractive: never invent arguments or alter marks.
export function recoverReferenceAttempt(attempt) {
  if (isReferenceEntry(attempt?.referenceMaterials)) return attempt.referenceMaterials;
  if (String(attempt?.level || attempt?.courseLevel).toUpperCase() !== "C1" || !assignments.has(Number(attempt.day))) return null;
  const text = String(attempt.originalText || attempt.originalLetter || "").trim();
  if (!text || !(attempt.structuredFeedback || attempt.feedback || attempt.score != null)) return null;
  const sentences = text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [];
  const candidates = sentences.map(line => line.trim().replace(/\s+/g," ")).filter(line => line.length >= 35 && line.length <= 350 && !line.includes("["));
  const ranked = candidates.map((claim,index)=>({claim,index,weight:/\b(weil|da|denn|sollte|muss|kann|können|wichtig|dadurch|deshalb|folglich|jedoch|während)\b/i.test(claim)?1:0})).sort((a,b)=>b.weight-a.weight||a.index-b.index).slice(0,5).sort((a,b)=>a.index-b.index);
  if (!ranked.length) return null;
  const day = Number(attempt.day);
  return {version:1,language:"german",level:"C1",day,assignmentKey:assignments.get(day),topic:getLessonsByLevel("C1").find(item=>item.day===day)?.title || "C1",recovered:true,materials:{original:ranked.map(({claim})=>({claim,reason:"",example:""})),suggested:[],vocabulary:[],phrases:[],mistakes:[]}};
}
