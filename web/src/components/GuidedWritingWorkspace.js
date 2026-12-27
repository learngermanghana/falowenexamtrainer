import { C1_FORMAL_EMAIL_TEMPLATE, C1_FORMAL_LETTER_OPTIONS } from "../data/c1FormalEmailTemplate";
import SaveReferenceBankButton from "./SaveReferenceBankButton";
import { latestMarkedReferenceEntries, newestMarkedAttemptFirst, referenceRequest, referenceFromMarkedAttempt } from "../lib/referenceBank";
import { saveReferenceEntry } from "../services/referenceBank";
import { getGuidedWritingTemplate } from "../data/guidedWritingTemplates";
import { C1_APPROVED_OPINION_ESSAY_TEMPLATE } from "../data/c1ApprovedOpinionEssayTemplate";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import {
  loadWritingAttempts,
  courseWritingDraftVersion,
  watchCourseWritingDraft,
  saveWritingAttempt,
  saveCourseWritingDraft,
} from "../services/writingProgressService";
import { markLetterWithAI } from "../services/coachService";
import { styles } from "../styles";
import WritingHistorySection, {
  buildWritingHistoryRecord,
} from "./WritingHistorySection";
import WritingFeedbackCard from "./WritingFeedbackCard";
import PrepositionCaseCoachField from "./PrepositionCaseCoachField";
import { normalizeWritingFeedback } from "../lib/writingFeedbackNormalizer";

const FORMAL_LETTER_TEMPLATE = `FORMAL LETTER · Use this for complaints, enquiries, applications or official emails

Betreff: [präzises Anliegen]

Sehr geehrte Damen und Herren,
Sehr geehrte Frau [Name] / Sehr geehrter Herr [Name],

hiermit wende ich mich an Sie, da [Anlass] aus meiner Sicht einer Klärung bedarf.

Zunächst möchte ich darauf hinweisen, dass [Punkt 1]. Darüber hinaus ist zu berücksichtigen, dass [Punkt 2].

Ich bitte Sie daher höflich um [konkrete Bitte] und um eine zeitnahe Rückmeldung.

Für Ihre Unterstützung danke ich Ihnen im Voraus.

Mit freundlichen Grüßen
[Ihr Name]`;

const OPINION_ESSAY_TEMPLATE = `OPINION ESSAY · Use this for Meinungsbeitrag, Stellungnahme or argument writing

In der heutigen Zeit wird oft über [Thema] diskutiert.

Meiner Meinung nach [eigene Meinung].

Ein wichtiger Grund dafür ist, dass [Grund 1]. Außerdem sollte man berücksichtigen, dass [Grund 2].

Natürlich gibt es auch andere Meinungen. Einige Menschen sind der Ansicht, dass [Gegenargument]. Dennoch bin ich der Meinung, dass [eigene Position stärken].

Eine mögliche Lösung oder Alternative wäre, dass [Vorschlag / Alternative].

Zusammenfassend lässt sich sagen, dass [kurzes Fazit].`;

export const C1_OPINION_ESSAY_TEMPLATE = C1_APPROVED_OPINION_ESSAY_TEMPLATE;

// Keep retired strings solely for exact-match migration of untouched drafts.
export const LEGACY_C1_OPINION_ESSAY_TEMPLATES = [
  "Das Thema [Thema] gewinnt im öffentlichen Diskurs zunehmend an Bedeutung, da es tiefgreifende Auswirkungen auf [Bereich 1] sowie [Bereich 2] hat. Vor diesem Hintergrund vertrete ich die Auffassung, dass [eigene Position].\n\nIn Anbetracht [Nomen im Genitiv] lässt sich festhalten, dass [Nomen] von zentraler Bedeutung ist, da [Begründung].\n\nDiese Entwicklung lässt sich anschaulich am Beispiel [Nomen im Genitiv] verdeutlichen: [konkretes Beispiel].\n\nUngeachtet [Nomen im Genitiv] sprechen gewichtige Gründe gegen [Nomen im Akkusativ], da [Begründung].\n\nEine erfolgversprechende Möglichkeit zur [Nomen im Dativ mit optionalem Genitivattribut] besteht darin, [Maßnahme mit zu + Infinitiv].",
  "Das Thema [Thema] gewinnt im öffentlichen Diskurs zunehmend an Bedeutung, da es tiefgreifende Auswirkungen auf [Bereich 1] sowie [Bereich 2] hat. Vor diesem Hintergrund vertrete ich die Auffassung, dass...\n\nZunächst lässt sich anführen, dass [Hauptargument]. Bei genauerer Betrachtung wird deutlich, dass [Detaillierte Erläuterung].\n\nAls anschauliches Beispiel hierfür lässt sich [konkretes Beispiel] heranziehen. Dies verdeutlicht, dass...\n\nDemgegenüber muss jedoch eingeräumt werden, dass [Gegenargument/Nachteil]. Nichtsdestoweniger wiegt dieser Aspekt weniger schwer, wenn man bedenkt, dass...\n\nUm dieser Herausforderung wirksam zu begegnen, bietet sich als zielführende Alternative an, dass [Vorschlag]...\n\nZusammenfassend lässt sich festhalten, dass trotz der Einwände [eigene Position].",
  "In der heutigen Zeit wird oft über [Thema] diskutiert. Dieses Thema ist von großer Bedeutung, da es sowohl [Bereich 1] als auch [Bereich 2] betrifft. Ich vertrete die Ansicht, dass [eigene Meinung].\n\nZunächst ist festzustellen, dass [Grund / Hauptargument].\n\nAndererseits sollte berücksichtigt werden, dass [Gegenargument / Nachteil].\n\nEine mögliche Lösung oder Alternative wäre, dass [Vorschlag / Alternative].\n\nZusammenfassend lässt sich festhalten, dass [kurzes Fazit]. Ich bin der Auffassung, dass [eigene Position].",
  "In der heutigen Zeit wird häufig über [Thema] diskutiert. Meiner Meinung nach ist dieses Thema von großer Bedeutung, da es sowohl [Bereich 1] als auch [Bereich 2] betrifft. Im Folgenden werde ich zunächst die Vorteile erläutern, anschließend auf mögliche Einwände eingehen und schließlich eine ausgewogene Lösung vorstellen.\n\nEinerseits bietet [Thema] zahlreiche Vorteile. Ein wesentlicher Vorteil besteht darin, dass [Vorteil und Erklärung].\n\nAndererseits sollte berücksichtigt werden, dass [Nachteil oder Problem].\n\nNatürlich gibt es auch andere Meinungen. Einige Menschen sind der Ansicht, dass [Gegenargument].\n\nDennoch bin ich der Auffassung, dass [eigene Position mit Begründung].\n\nZusammenfassend lässt sich sagen, dass [Thema] sowohl Chancen als auch Herausforderungen mit sich bringt. Meines Erachtens kommt es darauf an, die Vorteile sinnvoll zu nutzen und gleichzeitig mögliche negative Folgen zu begrenzen. Daher wäre es empfehlenswert, [konkrete Maßnahme oder ausgewogene Lösung]. Auf diese Weise könnte langfristig ein angemessener Ausgleich zwischen [Aspekt 1] und [Aspekt 2] geschaffen werden.",
  "C1 OPINION ESSAY · Use this for Meinungsbeitrag, Stellungnahme or argument writing\n\nINTRODUCTION\nIn der heutigen Zeit wird häufig über [Thema] diskutiert.\n\nMeiner Meinung nach ist dieses Thema von großer Bedeutung, da es sowohl [Aspekt 1] als auch [Aspekt 2] betrifft.\n\nIm Folgenden werde ich zunächst die Vorteile erläutern, anschließend auf mögliche Einwände eingehen und schließlich eine ausgewogene Lösung vorstellen.\n\nADVANTAGES\nEinerseits bietet [Thema] zahlreiche Vorteile. Ein wesentlicher Vorteil besteht darin, dass [Vorteil / Begründung]. Darüber hinaus sollte berücksichtigt werden, dass [weiterer Vorteil oder Beispiel].\n\nDISADVANTAGES\nAndererseits sollte berücksichtigt werden, dass [Nachteil / Problem]. Dies kann beispielsweise dazu führen, dass [Folge oder konkretes Beispiel].\n\nCOUNTERARGUMENT\nNatürlich gibt es auch andere Meinungen. Einige Menschen vertreten die Auffassung, dass [Gegenargument].\n\nOWN POSITION\nDennoch bin ich der Auffassung, dass [eigene Position stärken und begründen].\n\nPROPOSED SOLUTION\nEine mögliche Lösung beziehungsweise Alternative bestünde darin, [Vorschlag oder Maßnahme]. Auf diese Weise könnten sowohl [Interesse 1] als auch [Interesse 2] angemessen berücksichtigt werden.\n\nCONCLUSION\nZusammenfassend lässt sich sagen, dass [kurzes Fazit und eigene Position].\n\nOPTIONAL UNIVERSAL CLOSING SENTENCES\n1. Letztlich kommt es darauf an, eine ausgewogene Lösung zu finden, die sowohl die Bedürfnisse des Einzelnen als auch die Interessen der Gesellschaft berücksichtigt.\n\n2. Nur durch einen verantwortungsvollen und differenzierten Umgang mit diesem Thema können langfristig positive Ergebnisse erzielt werden.",
  "C1 OPINION ESSAY · Use this for Meinungsbeitrag, Stellungnahme or argument writing\n\nINTRODUCTION\nIn der heutigen Zeit wird häufig über [Thema] diskutiert. Meiner Meinung nach ist dieses Thema von großer Bedeutung, da es sowohl den Alltag vieler Menschen als auch gesellschaftliche Entwicklungen betrifft.\n\nIm Folgenden werde ich zunächst die Vorteile erläutern, anschließend auf mögliche Einwände eingehen und schließlich eine ausgewogene Lösung vorstellen.\n\nADVANTAGES\nEinerseits bietet [Thema] zahlreiche Vorteile. Ein wesentlicher Vorteil besteht darin, dass [Vorteil / Begründung]. Darüber hinaus darf nicht außer Acht gelassen werden, dass [weiterer Vorteil oder konkretes Beispiel].\n\nDISADVANTAGES\nAndererseits sollte berücksichtigt werden, dass [Nachteil / Problem]. Dies kann insbesondere dann problematisch sein, wenn [Bedingung, Folge oder konkretes Beispiel].\n\nCOUNTERARGUMENT\nNatürlich gibt es auch andere Meinungen. Einige Menschen vertreten die Auffassung, dass [Gegenargument]. Dieser Einwand ist insofern nachvollziehbar, als [kurze Einräumung].\n\nOWN POSITION\nDennoch bin ich der Auffassung, dass [eigene Position], weil [Begründung]. Entscheidend ist dabei, dass [Bedingung oder Abwägung].\n\nPROPOSED SOLUTION\nEine ausgewogene Lösung bestünde darin, [Vorschlag oder Maßnahme]. Dadurch könnten unterschiedliche Interessen berücksichtigt und mögliche Nachteile begrenzt werden.\n\nCONCLUSION\nZusammenfassend lässt sich sagen, dass [Thema] weder ausschließlich positiv noch grundsätzlich negativ bewertet werden sollte. Vielmehr kommt es darauf an, die verschiedenen Perspektiven sorgfältig abzuwägen und eine Lösung zu finden, die sowohl praktikabel als auch langfristig sinnvoll ist.",
  "[Fragestellung / Titel]\n\nIn der heutigen Zeit wird häufig über [Thema] diskutiert. Meiner Meinung nach ist dieses Thema von großer Bedeutung, da es sowohl [Akteur oder Gruppe 1] als auch [Akteur oder Gruppe 2] betrifft. [Thema] kann nicht nur [positive Funktion], sondern auch [weitere Wirkung]. Im Folgenden werde ich zunächst die Vorteile erläutern, anschließend auf mögliche Einwände eingehen und schließlich eine ausgewogene Lösung vorstellen.\n\nEinerseits bietet [Thema] zahlreiche Vorteile. Ein wesentlicher Vorteil besteht darin, dass [vollständiger Vorteil für Akteur oder Gruppe 1] und [vollständiger Vorteil für Akteur oder Gruppe 2]. Ein gutes Beispiel hierfür ist [konkretes Beispiel]. Wer beispielsweise [Situation oder Handlung] und anschließend [relevante Information, Angebot oder Reaktion] erhält, [mögliche Wirkung oder Entscheidung].\n\nAndererseits sollte berücksichtigt werden, dass [Risiko oder Problem], insbesondere wenn [Bedingung oder Situation]. Deshalb sind [Schutzprinzip 1] und [Schutzprinzip 2] von entscheidender Bedeutung.\n\nNatürlich gibt es auch andere Meinungen. Einige Menschen sind der Ansicht, dass [Gegenargument]. Ein Beispiel hierfür ist [konkretes Beispiel für den Einwand]. Besonders [betroffene Personen oder Institutionen] verfügen häufig über [Stärke oder Voraussetzung], jedoch nicht über ausreichende [Ressource 1] oder [Ressource 2], um [Anforderung oder Folge] zu erfüllen.\n\nDennoch bin ich der Auffassung, dass [Akteur 1], [Akteur 2] sowie [Akteur 3] gleichermaßen eine wichtige Verantwortung tragen. [Akteur 1] sollte [Maßnahme 1], die sowohl [Interesse oder Schutz 1] als auch [Interesse oder Schutz 2] berücksichtigt. [Akteur 2] sollte [Maßnahme 2] und vor [relevanter Handlung] [Schutzmaßnahme oder Einwilligung] einholen. Gleichzeitig sollten [Akteur 3] [eigene Verantwortung oder Maßnahme 3].\n\nZusammenfassend lässt sich sagen, dass [Thema] sowohl Chancen als auch Risiken mit sich bringt. Aus diesem Grund sollte [Thema] weder [extreme Position 1] noch [extreme Position 2] werden. Stattdessen ist ein ausgewogenes System erforderlich, das [Aspekt 1], [Aspekt 2], [Aspekt 3] und [Aspekt 4] miteinander verbindet."
];

const normalizeTemplateDraft = (value = "") =>
  String(value || "").replace(/\r\n/g, "\n").trim();

export const migrateC1OpinionTemplateDraft = ({
  text = "",
  level = "",
  opinionMode = false,
  template = C1_OPINION_ESSAY_TEMPLATE,
} = {}) => {
  const draft = String(text || "");
  const isC1 = String(level || "").trim().toUpperCase() === "C1";
  if (!opinionMode || !isC1) return draft;

  const normalizedDraft = normalizeTemplateDraft(draft);
  const isUntouchedLegacyTemplate = LEGACY_C1_OPINION_ESSAY_TEMPLATES.some(
    (legacyTemplate) => normalizedDraft === normalizeTemplateDraft(legacyTemplate),
  );

  return isUntouchedLegacyTemplate
    ? template || C1_OPINION_ESSAY_TEMPLATE
    : draft;
};

const PLANNING_NOTES_PLACEHOLDER = `Write short points first. English is okay.

1. What is the problem?
2. Why is it a problem?
3. What do I want?
4. What solution or compromise can I suggest?
5. What should happen next time?

Example:
1. need to rent again
2. rent increased after Corona
3. company should help me search for an apartment
4. I need my own office
5. next time they should inform me early`;

const countWords = (text = "") =>
  String(text || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

const WORD_MILESTONE_LABELS = [
  { threshold: 0, label: "Start writing", color: "#64748b" },
  { threshold: 0.35, label: "Good", color: "#2563eb" },
  { threshold: 0.65, label: "Keep going", color: "#7c3aed" },
  { threshold: 0.9, label: "Almost done", color: "#d97706" },
  { threshold: 1, label: "Milestone reached", color: "#15803d" },
];

const getWordMilestone = (words = 0, minimumWords = 1) => {
  const progress = Math.max(0, Math.min(words / Math.max(minimumWords, 1), 1));
  return WORD_MILESTONE_LABELS.reduce((current, milestone) =>
    progress >= milestone.threshold ? milestone : current,
  WORD_MILESTONE_LABELS[0]);
};

const getMilestoneMessage = (question, index) =>
  `Question ${index + 1} word goal reached: ${question.minimumWords}+ words. You can keep typing if you prefer.`;

const getMotivationMessage = ({ completeCount, totalQuestions, totalMissingWords }) => {
  if (completeCount === totalQuestions) return "All five answers are unlocked — polish the combined text and send it for AI feedback.";
  if (completeCount >= 3) return "Great momentum. Finish the last cards to unlock your complete exam-style answer.";
  if (completeCount >= 1) return "You have started. Keep typing to build a full answer step by step.";
  return `Start with one card. Your full mission has ${totalMissingWords} target words remaining.`;
};

const getConfigSearchText = (config = {}) =>
  [
    config.taskType,
    config.title,
    config.topic,
    config.prompt,
    config.writingTopic,
    config.writingTaskType,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

const isOpinionWritingTask = (config = {}) => {
  const text = getConfigSearchText(config);
  return /opinion essay|meinungsbeitrag|stellungnahme|erörterung|eroerterung|argument writing|argumentation|diskussionsbeitrag|diskussion/.test(text);
};

const isFormalWritingTask = (config = {}) => {
  const text = getConfigSearchText(config);
  return /formal|formell|formelle|e-mail|email|letter|brief|eingabe|proposal|vorschlag|anfrage|beschwerde|bewerbung|absage|termin/.test(text)
    && !isOpinionWritingTask(config);
};

const emptyState = () => ({
  answers: {},
  planningNotes: "",
  finalEssay: "",
  combinedDraftMode: "auto",
  analysisFeedback: null,
  analysisUpdatedAt: "",
  updatedAt: "",
});

const normalizeSavedFeedback = (feedback) => {
  if (!feedback) return null;
  const normalized = normalizeWritingFeedback(feedback);
  return normalized.parseError ? null : normalized;
};

export const migrateGuidedWritingState = (saved = {}) => {
  const { writingHistory: _legacyHistory, cloudPending: _cloudPending, cloudBase: _cloudBase, cloudConflict: _cloudConflict, ...rest } = saved || {};
  return {
    ...emptyState(),
    ...rest,
    answers:
      saved.answers && typeof saved.answers === "object" ? saved.answers : {},
    planningNotes: typeof saved.planningNotes === "string" ? saved.planningNotes : "",
    combinedDraftMode:
      saved.combinedDraftMode ||
      (saved.finalEssay && saved.view === "final" ? "manual" : "auto"),
    analysisFeedback: normalizeSavedFeedback(saved.analysisFeedback),
  };
};

const readLocalSnapshot = (storageKey) => {
  try {
    const snapshot = JSON.parse(localStorage.getItem(storageKey) || "{}");
    return snapshot && typeof snapshot === "object" ? snapshot : {};
  } catch {
    return {};
  }
};

const dedupeAttempts = (entries = []) => {
  const seen = new Set();
  return entries.filter((entry) => {
    const key =
      entry?.id ||
      [entry?.submissionDate, entry?.writingTaskId, entry?.originalText].join("|");
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const inferDay = (config, storageKey) => {
  if (config?.day === 0 || config?.day) return Number(config.day);
  const match = String(storageKey || "").match(/(?:day|lesson)[-_:]?(\d+)/i);
  return match ? Number(match[1]) : null;
};

const getMainWritingPrompt = (config = {}) =>
  config.writingTopic ||
  config.prompt ||
  config.topic ||
  config.mainQuestion ||
  `Write your complete ${config.level || "German"} text for this task.`;

const getTemplateForMode = ({ formalMode, opinionMode, config }) => {
  if (formalMode && String(config?.level || '').toUpperCase() === 'C1') return C1_FORMAL_EMAIL_TEMPLATE.map(item => item.meaning).join('\n\n');
  if (opinionMode && String(config?.level || "").toUpperCase() === "C1") return config?.opinionTemplate || C1_OPINION_ESSAY_TEMPLATE;
  if (config?.starterTemplate) return config.starterTemplate;
  if (String(config?.level || "").toUpperCase() === "B2") {
    if (formalMode) return config?.formalTemplate || getGuidedWritingTemplate("B2", "formal");
    return (opinionMode ? config?.opinionTemplate : config?.template) || getGuidedWritingTemplate("B2", "opinion");
  }
  if (formalMode) return config?.formalTemplate || FORMAL_LETTER_TEMPLATE;
  if (opinionMode) {
    const isC1 = String(config?.level || "").trim().toUpperCase() === "C1"
      || /^C1\b/i.test(String(config?.taskType || config?.writingTaskType || "").trim());
    return config?.opinionTemplate || (isC1 ? C1_OPINION_ESSAY_TEMPLATE : OPINION_ESSAY_TEMPLATE);
  }
  return config?.template || (["B2", "C1"].includes(String(config?.level || "").toUpperCase()) ? OPINION_ESSAY_TEMPLATE : "");
};

const BRACKET_PLACEHOLDER = /\[[^\]]+\]/g;
const hasUnfilledPlaceholders = (text = "") => String(text || "").search(BRACKET_PLACEHOLDER) !== -1;
const countDraftWords = (text = "") => countWords(String(text || "").replace(BRACKET_PLACEHOLDER, " "));

const isAdvancedWritingLevel = (level) => ["B2", "C1", "C2"].includes(String(level || "").trim().toUpperCase());

export const usesSingleWritingAndAnalysisBox = (config = {}) => {
  return config.singleDraftMode === true
    || config.oneBoxMode === true
    || isAdvancedWritingLevel(config.level);
};

export default function GuidedWritingWorkspace(props) {
  const { user } = useAuth();
  return <WritingEditor key={JSON.stringify([user?.uid, props.storageKey, props.cloudField])} {...props} />;
}

function WritingEditor({
  lessonDayNumber,
  config,
  storageKey,
  cloudField,
  onStatusChange,
}) {
  const { user, idToken, studentProfile } = useAuth();
  const { showToast } = useToast();
  const reachedMilestonesRef = useRef(new Set());
  const questionTextareaRefs = useRef({});
  const combinedDraftRef = useRef(null);
  const userId = user?.uid || "";
  const studentCode =
    studentProfile?.studentCode || studentProfile?.studentcode || userId;
  const hasCloudOwner = Boolean(userId);
  const deviceKey = ["B2", "C1"].includes(config.level)
    ? JSON.stringify(["course-writing", userId, storageKey]) : storageKey;
  const archiveKey = JSON.stringify(["previous-drafts", userId, config.level, storageKey]);
  const [archive, setArchive] = useState(() => {
    const saved = readLocalSnapshot(archiveKey);
    return Array.isArray(saved) ? saved : [];
  });
  const [historyError, setHistoryError] = useState("");
  const initialSnapshot = useMemo(
    () => {
      const snapshot = readLocalSnapshot(deviceKey);
      if (deviceKey === storageKey || Object.keys(snapshot).length) return snapshot;
      const legacy = readLocalSnapshot(storageKey);
      return userId && legacy.userId === userId ? legacy : {};
    },
    [deviceKey, storageKey, userId],
  );
  const [state, setState] = useState(() =>
    migrateGuidedWritingState(initialSnapshot),
  );
  const [writingHistory, setWritingHistory] = useState(() =>
    Array.isArray(initialSnapshot.writingHistory)
      ? initialSnapshot.writingHistory
      : [],
  );
  const [cloudLoaded, setCloudLoaded] = useState(false);
  const [saveStatus, setSaveStatus] = useState("idle");
  const [remoteDraft, setRemoteDraft] = useState(null);
  const sync = useRef({ base: null, dirty: false, saving: null, conflict: false });
  const [analysisStatus, setAnalysisStatus] = useState("idle");
  const [analysisError, setAnalysisError] = useState("");
  const [referenceResult, setReferenceResult] = useState(null);
  const [copyMessage, setCopyMessage] = useState("");
  const [recoveryMessage, setRecoveryMessage] = useState("");
  const canRecoverLegacy = useMemo(() => {
    if (!userId || deviceKey === storageKey) return false;
    const legacy = readLocalSnapshot(storageKey);
    return !Object.hasOwn(legacy, "userId") &&
      typeof legacy.finalEssay === "string" && Boolean(legacy.finalEssay.trim());
  }, [deviceKey, storageKey, userId]);

  const copyLegacyDraft = async () => {
    if (!canRecoverLegacy || !window.confirm(
      "This older draft has no saved account information. Only continue on a personal browser and device you do not share, and only if you wrote this draft. Copy it without changing your current draft?",
    )) return;
    const legacy = readLocalSnapshot(storageKey);
    if (Object.hasOwn(legacy, "userId") ||
        typeof legacy.finalEssay !== "string" || !legacy.finalEssay.trim()) {
      setRecoveryMessage("No older draft is available to copy.");
      return;
    }
    try {
      await navigator.clipboard.writeText(legacy.finalEssay);
      setRecoveryMessage("Older draft copied. Your current draft was not changed.");
    } catch {
      setRecoveryMessage("Could not copy the older draft. Allow clipboard access and try again.");
    }
  };

  const compactAdvanced = ["B2", "C1"].includes(String(config.level || "").toUpperCase());
  const explicitType = compactAdvanced ? String(config.writingTaskType || config.taskType || "").toLowerCase() : "";
  const actualPrompt = compactAdvanced ? String(config.writingTopic || config.prompt || "").toLowerCase() : "";
  const opinionPattern = /opinion essay|meinungsbeitrag|stellungnahme|erörterung|forumsbeitrag|diskussionsbeitrag|argumentation/;
  const promptOpinion = opinionPattern.test(actualPrompt);
  const promptFormal = /(?:schreiben|verfassen) sie (?:eine[nr]? )?(?:formelle[nr]? )?(?:e-mail|brief|nachricht)|sie schreiben (?:eine[nr]? )?(?:formelle[nr]? )?(?:e-mail|brief|nachricht)/.test(actualPrompt);
  const explicitOpinion = opinionPattern.test(explicitType);
  const explicitFormal = !explicitOpinion && /formal|formell|e-mail|email|letter|brief/.test(explicitType);
  const opinionMode = compactAdvanced ? (promptOpinion || (!promptFormal && (explicitOpinion || !explicitFormal))) : isOpinionWritingTask(config);
  const formalMode = compactAdvanced ? !opinionMode : isFormalWritingTask(config);
  const forcedSingleBoxMode = usesSingleWritingAndAnalysisBox(config);
  const singleBoxMode = formalMode || opinionMode || forcedSingleBoxMode;
  const showPlanningNotes = !isAdvancedWritingLevel(config.level);
  const germanTextType = formalMode ? "deinen formellen Text" : opinionMode ? "deine Stellungnahme" : "deinen Text";
  const modeLabel = formalMode ? "Formal letter" : opinionMode ? "Opinion essay" : "Writing";
  const templateText = getTemplateForMode({ formalMode, opinionMode, config });

  const questions = useMemo(
    () =>
      (config.questions || []).map((question) => ({
        ...question,
        words: countWords(state.answers[question.id]),
        complete:
          countWords(state.answers[question.id]) >= question.minimumWords,
        milestone: getWordMilestone(
          countWords(state.answers[question.id]),
          question.minimumWords,
        ),
      })),
    [config.questions, state.answers],
  );
  const autoText = questions
    .map((question) => String(state.answers[question.id] || "").trim())
    .filter(Boolean)
    .join("\n\n");
  const storedFinalEssay = migrateC1OpinionTemplateDraft({
    text: state.finalEssay,
    level: config.level,
    opinionMode,
    template: templateText,
  });
  const finalEssay = singleBoxMode
    ? (compactAdvanced ? (state.combinedDraftMode === "manual" ? storedFinalEssay : (storedFinalEssay || autoText)) : (storedFinalEssay || autoText || templateText))
    : state.combinedDraftMode === "auto" ? autoText : state.finalEssay;
  const completeCount = questions.filter((question) => question.complete).length;
  const placeholderWarning = hasUnfilledPlaceholders(finalEssay);
  const starterEllipsisWarning = singleBoxMode && /(^|\s)\.\.\.(?=\s|$)/m.test(String(finalEssay || ""));
  const finalWordCount = countDraftWords(finalEssay);
  const minimumWordCount = Math.max(0, Number(config.minimumWords || 0));
  const meetsMinimumWords = minimumWordCount === 0 || finalWordCount >= minimumWordCount;
  const allComplete = singleBoxMode
    ? Boolean(finalEssay.trim()) && !placeholderWarning && !starterEllipsisWarning && meetsMinimumWords
    : completeCount === questions.length;
  const totalMissingWords = questions.reduce((sum, question) => sum + Math.max(question.minimumWords - question.words, 0), 0);
  const nextQuestion = questions.find((question) => !question.complete);
  const motivationMessage = getMotivationMessage({ completeCount, totalQuestions: questions.length, totalMissingWords });
  const lessonDay = Number(lessonDayNumber) || inferDay(config, storageKey);
  const latestSavedReference = useMemo(() => {
    if (!referenceRequest({ user: { uid: userId }, level: config.level, day: lessonDay, program: studentProfile?.program })) return null;
    return latestMarkedReferenceEntries(writingHistory.filter(attempt =>
      attempt.userId === userId && Number(attempt.day) === lessonDay,
    ))[0] || null;
  }, [config.level, lessonDay, studentProfile?.program, userId, writingHistory]);
  const promptText = getMainWritingPrompt(config);
  const readyForAnalysis = Boolean(finalEssay.trim()) && !placeholderWarning && !starterEllipsisWarning;

  const update = (updater) => {
    sync.current.edited = true;
    sync.current.dirty = true;
    setState((old) => ({
      ...(typeof updater === "function"
        ? updater(old)
        : { ...old, ...updater }),
      editedBy: "campus",
      updatedAt: new Date().toISOString(),
    }));
  };

  const replaceDraft = (next) => {
    if (!compactAdvanced) {
      update(next);
      return;
    }
    if (sync.current.conflict || analysisStatus === "loading") return;
    if (finalEssay.trim() || Object.values(state.answers).some(Boolean) || state.planningNotes) {
      if (!window.confirm("Keep the current draft on this device and switch drafts?")) return;
      const saved = [{ ...state, finalEssay, archivedAt: Date.now() }, ...archive];
      try {
        localStorage.setItem(archiveKey, JSON.stringify(saved));
        setArchive(saved);
      } catch {
        setHistoryError("Could not back up your draft. Your current text is unchanged.");
        return;
      }
    }
    setReferenceResult(null);
    setAnalysisStatus("idle");
    setAnalysisError("");
    reachedMilestonesRef.current.clear();
    update(() => ({ ...emptyState(), ...next, archivedAt: null }));
    window.setTimeout(() => combinedDraftRef.current?.focus(), 0);
  };

  const insertTemplate = (template = templateText) => {
    if (!template) return;
    const current = String(finalEssay || "").trim();
    const templateTrimmed = String(template || "").trim();
    if (current && current !== templateTrimmed) {
      const shouldReplace = window.confirm(
        "This will replace the current text in the box with the writing template. Continue?",
      );
      if (!shouldReplace) return;
    }
    update((old) => ({
      ...old,
      finalEssay: template,
      combinedDraftMode: "manual",
      analysisFeedback: null,
      analysisUpdatedAt: "",
      feedbackStale: false,
    }));
    setCopyMessage(compactAdvanced ? "" : "Template inserted. Replace every [placeholder] before analysis.");
    window.setTimeout(() => combinedDraftRef.current?.focus(), 0);
  };

  useEffect(() => {
    localStorage.setItem(deviceKey, JSON.stringify({
      ...state, finalEssay,
      cloudPending: sync.current.dirty || Boolean(sync.current.saving) || sync.current.conflict || Boolean(sync.current.unsynced),
      cloudBase: sync.current.base,
      cloudConflict: sync.current.conflict,
    }));
  }, [deviceKey, finalEssay, saveStatus, state]);

  useEffect(() => {
    onStatusChange?.({
      complete: allComplete && Boolean(finalEssay.trim()),
      completedQuestions: singleBoxMode ? (allComplete ? 1 : 0) : completeCount,
      totalQuestions: singleBoxMode ? 1 : questions.length,
      wordCount: finalWordCount,
      cloudEdited: state.editedBy === "chatgpt",
    });
  }, [
    allComplete,
    completeCount,
    finalEssay,
    finalWordCount,
    singleBoxMode,
    onStatusChange,
    questions.length,
    state.editedBy,
  ]);

  useEffect(() => {
    if (singleBoxMode) return;
    questions.forEach((question, index) => {
      if (!question.complete || reachedMilestonesRef.current.has(question.id)) return;
      reachedMilestonesRef.current.add(question.id);
      showToast(getMilestoneMessage(question, index), "success", { playSound: true });
    });
  }, [singleBoxMode, questions, showToast]);

  useEffect(() => {
    if (!hasCloudOwner) return undefined;
    let active = true;
    const state = {
      base: initialSnapshot.cloudBase ?? null,
      dirty: initialSnapshot.cloudPending === true,
      saving: null,
      conflict: false,
    };
    sync.current = state;
    setCloudLoaded(false);
    setSaveStatus("loading");
    loadWritingAttempts({ userId, studentCode, mode: "course", level: config.level, workbookId: config.workbookId || storageKey, pageSize: 50, allPages: compactAdvanced })
      .then((attempts) => {
        if (active) setWritingHistory((local) => dedupeAttempts([...attempts, ...local]));
      }).catch(() => {
        if (active) setHistoryError("Saved attempts could not be loaded. Reopen Write to retry.");
      });
    const unsubscribe = watchCourseWritingDraft({ userId, studentCode, field: cloudField }, (draft) => {
      if (!active) return;
      const version = courseWritingDraftVersion(draft);
      if ((state.saving && version === state.saving) || (state.ready && version === state.base)) return;
      const resumePending = !state.ready && state.dirty && !initialSnapshot.cloudConflict && state.base === version;
      const alreadySaved = !state.ready && initialSnapshot.cloudPending && !state.edited && !initialSnapshot.cloudConflict && draft &&
        initialSnapshot.updatedAt === draft.updatedAt && initialSnapshot.finalEssay === draft.finalEssay;
      if (alreadySaved) {
        state.dirty = false;
        setState(migrateGuidedWritingState(draft));
        setSaveStatus("saved");
      } else if (resumePending) {
        setSaveStatus("pending");
      } else if (draft && (state.dirty || state.saving || (!state.ready &&
          Date.parse(initialSnapshot.updatedAt || "") > Date.parse(draft.updatedAt || "") &&
          initialSnapshot.finalEssay !== draft.finalEssay))) {
        state.conflict = true;
        setRemoteDraft(draft);
        setSaveStatus("conflict");
      } else if (draft) {
        setState(migrateGuidedWritingState(draft));
        setWritingHistory((local) => dedupeAttempts([...(draft.writingHistory || []), ...local]));
        setSaveStatus("saved");
      } else if (state.dirty || state.saving) {
        state.conflict = true;
        setRemoteDraft(null);
        setSaveStatus("conflict");
      } else {
        state.dirty = Boolean(!state.ready && (state.dirty || initialSnapshot.updatedAt));
        setSaveStatus("device");
      }
      state.base = version;
      state.ready = true;
      setCloudLoaded(true);
    }, () => setSaveStatus("error"));
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [cloudField, compactAdvanced, config.level, config.workbookId, hasCloudOwner, initialSnapshot, storageKey, studentCode, userId]);

  useEffect(() => {
    const snapshot = sync.current;
    if (!cloudLoaded || !hasCloudOwner || !snapshot.dirty || snapshot.conflict || snapshot.saving) return undefined;
    const timer = window.setTimeout(async () => {
      if (snapshot.conflict) return;
      const draft = { ...state, finalEssay, editVersion: window.crypto.randomUUID() };
      const version = courseWritingDraftVersion(draft);
      snapshot.saving = version;
      snapshot.unsynced = false;
      snapshot.dirty = false;
      setSaveStatus("saving");
      try {
        const { status, latest } = await saveCourseWritingDraft({
          userId, studentCode, field: cloudField, draft, expected: snapshot.base,
        });
        if (sync.current !== snapshot) return;
        if (status === "saved" && !snapshot.conflict) {
          snapshot.base = version;
          setSaveStatus("saved");
        } else if (status === "conflict") {
          snapshot.dirty = true;
          if (!snapshot.conflict) {
            snapshot.base = courseWritingDraftVersion(latest);
            setRemoteDraft(latest);
          }
          snapshot.conflict = true;
          setSaveStatus("conflict");
        } else if (!snapshot.conflict) {
          snapshot.unsynced = true;
          setSaveStatus("error");
        }
      } catch {
        if (sync.current === snapshot && !snapshot.conflict) {
          snapshot.unsynced = true;
          setSaveStatus("error");
        }
      } finally {
        snapshot.saving = null;
        if (snapshot.dirty && !snapshot.conflict && sync.current === snapshot) setSaveStatus("pending");
      }
    }, 800);
    return () => window.clearTimeout(timer);
  }, [cloudField, cloudLoaded, finalEssay, hasCloudOwner, saveStatus, state, studentCode, userId]);

  const keepDeviceDraft = () => {
    if (!window.confirm("Use this device’s current draft instead of the conflicting cloud draft?")) return;
    Object.assign(sync.current, { conflict: false, dirty: true });
    update({});
    setSaveStatus("pending");
  };

  const reloadCloudDraft = () => {
    if (!window.confirm("Replace this device's unsaved text with the cloud version? Copy your text first if you want to merge it.")) return;
    Object.assign(sync.current, { conflict: false, dirty: false });
    setState(migrateGuidedWritingState(remoteDraft || {}));
    setSaveStatus(remoteDraft ? "saved" : "device");
  };

  const analyse = async () => {
    const draft = finalEssay.trim();
    if (!draft || analysisStatus === "loading" || placeholderWarning || starterEllipsisWarning) return;

    setAnalysisStatus("loading");
    setAnalysisError("");
    setReferenceResult(null);
    try {
      const data = await markLetterWithAI({
        text: draft,
        level: config.level,
        studentName:
          studentProfile?.name || user?.displayName || user?.email || "Student",
        idToken,
        program: studentProfile?.program,
        submissionContext: "course-guided-writing-analysis",
        promptType: formalMode ? "formal-letter" : "argument",
        referenceBank: referenceRequest({
          user, level: config.level, day: lessonDay, program: studentProfile?.program, writingPrompt: promptText,
        }),
      });
      const normalized = normalizeWritingFeedback(
        data?.structuredFeedback ?? data,
      );
      if (normalized.parseError) throw new Error(normalized.summary);

      const historyRecord = buildWritingHistoryRecord({
        userId,
        studentCode,
        level: config.level,
        day: lessonDay,
        lessonId: config.lessonId || storageKey,
        workbookId: config.workbookId || storageKey,
        taskId: config.writingTaskId || cloudField,
        taskTitle: config.title || config.topic || "Guided writing task",
        text: draft,
        data: {
          ...data,
          feedback: normalized.summary,
          structuredFeedback: normalized,
          score: normalized.score,
          maxScore: normalized.maxScore,
          rubric: normalized.rubric,
          corrections: normalized.corrections,
        },
        context: "course-guided-writing-analysis",
      });

      update((old) => ({
        ...old,
        analysisFeedback: normalized,
        feedbackStale: false,
        analysisUpdatedAt: new Date().toISOString(),
      }));
      setWritingHistory((old) => dedupeAttempts([historyRecord, ...old]));
      const referenceEntry = referenceRequest({ user, level: config.level, day: lessonDay, program: studentProfile?.program }) ? referenceFromMarkedAttempt(historyRecord) : null;
      if (userId && referenceEntry) {
        const pendingSave = saveReferenceEntry(user, referenceEntry);
        pendingSave.catch(() => {}); // UI retry and history sync recover a failed write.
        setReferenceResult({ uid: userId, entry: referenceEntry, draft, key: historyRecord.id, pendingSave });
      }
      const savedAttempt = await saveWritingAttempt({
        userId,
        studentCode,
        mode: "course",
        attempt: historyRecord,
      });
      if (savedAttempt === false) setHistoryError("Feedback is visible here but was not saved to My Feedback. Check your connection and try again.");
      setAnalysisStatus("success");
    } catch (error) {
      setAnalysisError(
        error?.message ||
          "We could not read that feedback safely. Please retry analysis.",
      );
      setAnalysisStatus("error");
    }
  };

  const saveLabel = !hasCloudOwner
    ? "Saved on this device"
    : saveStatus === "loading"
      ? "Loading saved work..."
      : saveStatus === "saving"
        ? "Saving to Falowen..."
        : saveStatus === "error"
          ? "Cloud save failed — device copy is safe"
          : saveStatus === "conflict"
            ? "Cloud draft changed. Copy your local text, then load the cloud draft to merge."
            : saveStatus === "device" ? "Saved on this device" : "Saved to Falowen";
  const buttonLabel =
    analysisStatus === "loading"
      ? "Analysing your text..."
      : analysisStatus === "error"
        ? "Retry analysis"
        : state.analysisFeedback
          ? "Analyse again"
          : "Analyse my text";

  return (
    <div
      data-guided-writing-workspace
      data-writing-mode={singleBoxMode ? (formalMode ? "formal-single-box" : opinionMode ? "opinion-single-box" : "single-box") : "guided-five-questions"}
      style={{
        border: "1px solid #c7d2fe",
        borderRadius: 18,
        padding: 16,
        display: "grid",
        gap: 16,
        background: "linear-gradient(180deg,#fff,#f8fafc)",
      }}
    >
      {canRecoverLegacy && (
        <div>
          <button type="button" onClick={copyLegacyDraft}>Recover an older draft from this device</button>
          {recoveryMessage && <p role="status">{recoveryMessage}</p>}
        </div>
      )}
      {!compactAdvanced && <header style={{ display: "grid", gap: 6 }}>
        <span
          style={{
            ...styles.badge,
            width: "fit-content",
            background: "#eef2ff",
            color: "#3730a3",
          }}
        >
          {singleBoxMode ? `${modeLabel} · ${config.level} Writing` : `Guided ${config.level} Writing`}
        </span>
        <h3 style={{ margin: 0 }}>
          {singleBoxMode ? `Write one complete ${formalMode ? "formal text" : opinionMode ? "opinion essay" : "text"}` : "Answer five questions and build your text"}
        </h3>
        {singleBoxMode ? (
          <div style={{ border: "1px solid #bfdbfe", borderRadius: 16, padding: 12, background: "#eff6ff", display: "grid", gap: 8 }}>
            <strong>Main writing task</strong>
            <span style={{ color: "#475569", lineHeight: 1.65 }}>{promptText}</span>
            <small style={{ color: "#1e3a8a", fontWeight: 800 }}>
              {showPlanningNotes
                ? "First write simple points in English or German, then use the template to turn those ideas into one complete German text."
                : `Schreibe ${germanTextType} auf Deutsch in das Textfeld unten.`}
            </small>
          </div>
        ) : (
          <div style={{ border: "1px solid #bfdbfe", borderRadius: 16, padding: 12, background: "#eff6ff", display: "grid", gap: 8 }}>
            <strong>Writing mission: {completeCount}/5 cards complete</strong>
            <span style={{ color: "#475569" }}>{motivationMessage}</span>
            <div style={{ height: 10, overflow: "hidden", borderRadius: 999, background: "#dbeafe" }} aria-label="Writing mission progress" aria-valuemin={0} aria-valuemax={5} aria-valuenow={completeCount} role="progressbar">
              <div style={{ width: `${(completeCount / Math.max(questions.length, 1)) * 100}%`, height: "100%", borderRadius: 999, background: "linear-gradient(90deg,#2563eb,#7c3aed,#16a34a)", transition: "width 180ms ease" }} />
            </div>
            {nextQuestion ? <small style={{ color: "#1e3a8a", fontWeight: 800 }}>Next unlock: {nextQuestion.section} · {Math.max(nextQuestion.minimumWords - nextQuestion.words, 0)} words to go</small> : <small style={{ color: "#166534", fontWeight: 900 }}>Mission complete: all five answer cards are ready.</small>}
          </div>
        )}
        <small
          style={{
            color: saveStatus === "error" ? "#b91c1c" : "#166534",
            fontWeight: 800,
          }}
        >
          {saveLabel}
        </small>
        {saveStatus === "conflict" && <button type="button" onClick={reloadCloudDraft}>Load cloud draft</button>}
      </header>}

      {!singleBoxMode ? (
        <div style={{ display: "grid", gap: 14 }}>
          {questions.map((question, index) => (
            <article
              key={question.id}
              style={{
                border: `1px solid ${question.complete ? "#86efac" : "#e2e8f0"}`,
                borderRadius: 16,
                padding: 14,
                background: question.complete ? "#f0fdf4" : "#fff",
                display: "grid",
                gap: 9,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 8,
                  flexWrap: "wrap",
                }}
              >
                <strong>
                  {question.complete ? "🏅" : "✍️"} Question {index + 1} of 5 · {question.section}
                </strong>
                <span
                  style={{
                    color: question.milestone.color,
                    fontWeight: 900,
                  }}
                >
                  {question.milestone.label}
                  {question.complete ? " ✓" : ""}
                </span>
              </div>
              <h4 style={{ margin: 0 }}>{question.question}</h4>
              <p style={{ margin: 0, color: "#64748b" }}>{question.help}</p>
              <div
                style={{
                  borderLeft: "4px solid #818cf8",
                  padding: 9,
                  background: "#f8fafc",
                }}
              >
                <strong>Starter:</strong>{" "}
                {question.starter ||
                  "Beginne mit einer klaren Aussage und begründe sie."}
              </div>
              <textarea
                ref={(node) => {
                  if (node) questionTextareaRefs.current[question.id] = node;
                  else delete questionTextareaRefs.current[question.id];
                }}
                aria-label={`Question ${index + 1}`}
                value={state.answers[question.id] || ""}
                onChange={(event) =>
                  update((old) => ({
                    ...old,
                    answers: {
                      ...old.answers,
                      [question.id]: event.target.value,
                    },
                  }))
                }
                style={{
                  minHeight: 125,
                  padding: 12,
                  border: "1px solid #cbd5e1",
                  borderRadius: 12,
                  font: "inherit",
                }}
              />
              <PrepositionCaseCoachField
                text={state.answers[question.id] || ""}
                level={config.level}
                getTextarea={() => questionTextareaRefs.current[question.id] || null}
                studentProfile={studentProfile}
              />
              <div style={{ display: "grid", gap: 6 }}>
                <div
                  aria-label={`Question ${index + 1} word progress`}
                  aria-valuemin={0}
                  aria-valuemax={question.minimumWords}
                  aria-valuenow={Math.min(question.words, question.minimumWords)}
                  role="progressbar"
                  style={{
                    height: 10,
                    overflow: "hidden",
                    borderRadius: 999,
                    background: "#e2e8f0",
                  }}
                >
                  <div
                    style={{
                      width: `${Math.min((question.words / Math.max(question.minimumWords, 1)) * 100, 100)}%`,
                      height: "100%",
                      borderRadius: 999,
                      background: question.complete
                        ? "linear-gradient(90deg,#22c55e,#16a34a)"
                        : "linear-gradient(90deg,#818cf8,#f59e0b)",
                      transition: "width 180ms ease",
                    }}
                  />
                </div>
                <small>
                  {question.words}/{question.minimumWords} words · {question.complete
                    ? "Badge earned — this answer card is ready for your combined text."
                    : `Add ${Math.max(question.minimumWords - question.words, 0)} more words to earn this card badge.`}
                </small>
              </div>
            </article>
          ))}
        </div>
      ) : null}

      <section
        data-combined-text-card
        style={{
          border: "1px solid #93c5fd",
          borderRadius: 16,
          padding: 16,
          background: "#fff",
          display: "grid",
          gap: 12,
        }}
      >
        {!compactAdvanced && <>
        <h3 style={{ margin: 0 }}>{singleBoxMode ? `Your ${formalMode ? "formal letter" : opinionMode ? "opinion essay" : "text"}` : "Your combined text"}</h3>
        <small style={{ color: "#475569", fontWeight: 700 }}>
          {singleBoxMode
            ? "Use the short starters only as a structure. Replace every ... with your own ideas."
            : state.combinedDraftMode === "auto"
              ? "Automatically built from your answers"
              : "You are editing the combined version"}
        </small></>}

        {singleBoxMode && showPlanningNotes ? (
          <div style={{ border: "1px solid #c4b5fd", borderRadius: 14, padding: 12, background: "#faf5ff", display: "grid", gap: 8 }}>
            <strong>Step 1 · My points first</strong>
            <span style={{ color: "#5b21b6", lineHeight: 1.65 }}>
              Write short ideas here before the German text. English is okay. Keep this box as your guide while you improve the template below.
            </span>
            <textarea
              aria-label="My writing points"
              value={state.planningNotes || ""}
              onChange={(event) =>
                update((old) => ({
                  ...old,
                  planningNotes: event.target.value,
                }))
              }
              placeholder={PLANNING_NOTES_PLACEHOLDER}
              style={{
                minHeight: 130,
                padding: 12,
                border: "1px solid #a78bfa",
                borderRadius: 12,
                font: "inherit",
                lineHeight: 1.6,
                background: "#fff",
              }}
            />
          </div>
        ) : null}

        {compactAdvanced && templateText && String(config?.level || "").toUpperCase() === "B2" ? (
          <p style={{ margin: 0, color: "#475569" }}>Replace the English prompts in brackets with German. Adapt the template to cover all four task points.</p>
        ) : null}

        {compactAdvanced && templateText ? (
          <button type="button" onClick={() => insertTemplate(templateText)} style={{ ...styles.secondaryButton, width: "fit-content" }}>Insert template</button>
        ) : !compactAdvanced && singleBoxMode && templateText ? (
          <div style={{ border: "1px solid #fed7aa", borderRadius: 14, padding: 12, background: "#fffbeb", display: "grid", gap: 8 }}>
            <strong>{showPlanningNotes ? "Step 2 · Turn your points into German" : `Redemittel für ${germanTextType}`}</strong>
            <span style={{ color: "#92400e", lineHeight: 1.65 }}>
              The template gives only sentence starters. Replace every <strong>...</strong> with your own content and build the full answer yourself.
            </span>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" onClick={() => insertTemplate(templateText)} style={styles.secondaryButton}>
                Insert {formalMode ? "formal letter" : opinionMode ? "opinion essay" : "writing"} template
              </button>
              {String(config.level).toUpperCase() === "C1" && !formalMode && C1_FORMAL_LETTER_OPTIONS.map(option => <button key={option.label} type="button" style={styles.secondaryButton} onClick={() => insertTemplate(option.text)}>{option.label}</button>)}
            </div>
          </div>
        ) : null}

        {compactAdvanced && <div>
          <button type="button" style={styles.secondaryButton} disabled={saveStatus === "conflict" || analysisStatus === "loading"}
            onClick={() => replaceDraft({ combinedDraftMode: singleBoxMode ? "manual" : "auto" })}>Start new draft</button>
          {archive.length > 0 && <details>
            <summary>Previous drafts on this device ({archive.length})</summary>
            {archive.map(item => <div key={item.archivedAt}>
              <p>{new Date(item.archivedAt).toLocaleString()} · {item.finalEssay?.slice(0, 90)}</p>
              <button type="button" onClick={() => replaceDraft(item)}>Restore draft</button>
            </div>)}
          </details>}
        </div>}
        <textarea
          ref={combinedDraftRef}
          aria-label={singleBoxMode ? `Your ${formalMode ? "formal letter" : opinionMode ? "opinion essay" : "text"}` : "Your combined text"}
          value={finalEssay}
          placeholder={compactAdvanced ? "Schreiben Sie hier Ihren Text …" : undefined}
          onChange={(event) =>
            update((old) => ({
              ...old,
              finalEssay: event.target.value,
              feedbackStale: Boolean(old.analysisFeedback),
              combinedDraftMode: "manual",
            }))
          }
          style={{
            minHeight: singleBoxMode ? 420 : 320,
            padding: 14,
            border: "1px solid #94a3b8",
            borderRadius: 12,
            font: "inherit",
            lineHeight: 1.7,
          }}
        />
        {compactAdvanced && ["error", "conflict", "saving"].includes(saveStatus) && <div role="status">
          {saveLabel}
          {saveStatus === "conflict" && <>
            <details><summary>Compare cloud draft</summary>
              <p style={{whiteSpace:"pre-wrap"}}>{remoteDraft?.finalEssay || "Empty draft"}</p>
            </details>
            <button type="button" onClick={reloadCloudDraft}>Load cloud draft</button>
            <button type="button" onClick={keepDeviceDraft}>Keep this device’s draft</button>
          </>}
        </div>}
        {placeholderWarning ? (
          <div style={{ border: "1px solid #fecaca", borderRadius: 12, padding: 10, background: "#fff7f7", color: "#991b1b", fontWeight: 800 }}>
            Replace all bracket placeholders like [Anlass], [Punkt 1] or [Ihr Name] before you analyse your text. They don’t count toward your word total.
          </div>
        ) : null}
        <PrepositionCaseCoachField
          text={finalEssay}
          level={config.level}
          textareaRef={combinedDraftRef}
          studentProfile={studentProfile}
        />
        <div data-writing-word-requirement="true">
          <strong>{finalWordCount} words</strong> · {minimumWordCount
            ? <>Minimum: <strong>{minimumWordCount}</strong> words {meetsMinimumWords ? "✓" : `· ${Math.max(minimumWordCount - finalWordCount, 0)} more needed`}</>
            : <>Target: about {config.targetWords}</>}
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={analyse}
            disabled={analysisStatus === "loading" || !readyForAnalysis}
            style={styles.primaryButton}
          >
            {buttonLabel}
          </button>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(finalEssay);
                setCopyMessage("Text copied.");
              } catch {
                setCopyMessage("Copy failed. Select the text manually.");
              }
            }}
            disabled={!finalEssay}
            style={styles.secondaryButton}
          >
            Copy text
          </button>
        </div>
        {copyMessage ? <small>{copyMessage}</small> : null}
        {analysisError ? (
          <div style={{ color: "#b91c1c", fontWeight: 700 }}>
            {analysisError}
          </div>
        ) : null}
        {historyError && <p role="alert">{historyError}</p>}
        <WritingHistorySection
          title="Saved Texts"
          entries={[...writingHistory].sort((a, b) => newestMarkedAttemptFirst(b, a))}
          level={config.level}
          renderAttemptAction={latestSavedReference ? (attempt) =>
            String(attempt.id) === latestSavedReference.sourceAttemptId ? (
              <SaveReferenceBankButton
                result={{ uid: userId, entry: latestSavedReference, key: latestSavedReference.sourceAttemptId }}
                day={lessonDay}
                explicitSync
                revisionPath={`/campus/course/lesson/C1/${lessonDay}?view=revision`}
              />
            ) : null : undefined}
          onOpen={(entry) =>
            replaceDraft({
              finalEssay: entry.originalLetter || entry.originalText || "",
              combinedDraftMode: "manual",
              analysisFeedback: normalizeSavedFeedback(
                entry.structuredFeedback || entry.feedback || entry.summary,
              ),
              analysisUpdatedAt:
                entry.submissionDate || entry.updatedAt || "",
            })
          }
        />
        {state.analysisFeedback ? (
          <div data-analysis-feedback style={{ marginTop: 8 }}>
            {state.feedbackStale && (
              <p role="status">This feedback is for an earlier version of the draft.</p>
            )}
            <WritingFeedbackCard
              level={config.level}
              draft={finalEssay}
              structuredFeedback={state.analysisFeedback}
            />
            {referenceResult?.draft === finalEssay.trim() && !state.feedbackStale &&
              <SaveReferenceBankButton result={referenceResult} day={lessonDay} />}
          </div>
        ) : null}
      </section>
    </div>
  );
}
