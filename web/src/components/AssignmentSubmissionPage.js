import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";
import { B2_WRITE_DAYS } from "../data/b2WritingTasks";
import { styles } from "../styles";
import { InfoBox } from "./ui";
import { useTimedAssignment } from "./SharedTimedAssignment";
import { SUBMISSION_COOLDOWN_MS, resolveSubmissionCooldownDeadline } from "../utils/submissionCooldown";
import { findOwnedSubmissionLock } from "../services/submissionLockService";
import { reviewMatchesAttempt } from "../utils/reassessmentPolicy";
import { getSubmissionSaveError } from "../utils/submissionSaveError";
import ExamReadinessBadge from "./ExamReadinessBadge";
import AutomaticMarkingStatus from "./AutomaticMarkingStatus";
import A1FamilyRecording from "./A1FamilyRecording";
import { getFamilyRecording, parseFamilyResubmission, replaceFamilyTranscript, validFamilyRecording } from "../utils/familyResubmission";
import { useToast } from "../context/ToastContext";
import { practiceOnly } from "../utils/lowerStudyAccess";
import { useAuth } from "../context/AuthContext";
import { courseTrial } from "./TrialPractice";
import { ensureCourseSubmissionAccess, isAiSubmissionConsentRequired, requireAiSubmissionPermission } from "../services/courseSubmissionAccess";
import AiSubmissionConsentNotice, { AI_SUBMISSION_CONSENT_NOTICE } from "./AiSubmissionConsentNotice";
import { useAccessLock, courseLockInfo } from "./AccessLockDialog";
import { courseSchedules } from "../data/courseSchedule";
import { resolveAssignmentCanonicalKey } from "../utils/assignmentIdentity";
import { mergeAssignmentProgress } from "../utils/assignmentProgress";
import { getAccessibleLevels, normalizeCourseLevel } from "../utils/levelAccess";
import { fetchAnswerKeyRegistry, resolveAnswerKeySource } from "../services/answerKeyRegistryService";
import { triggerInteractionFeedback } from "../services/interactionFeedback";
import {
  findWorkbookContextAssignment,
  resolveWorkbookSubmissionContext,
} from "../utils/workbookSubmissionContext";
import {
  addDoc,
  collection,
  db,
  doc,
  functions,
  getDocs,
  httpsCallable,
  limit,
  orderBy,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from "../firebase";
import {
  DEFAULT_ASSIGNMENT_SUBMISSION_WORDS,
  buildAssignmentSubmissionWordError,
  getAssignmentSubmissionWordMinimum,
} from "../utils/assignmentSubmissionWordMinimum";
import { validateA2B1WorkbookSubmissionSections } from "./a2B1WorkbookSectionProfile";
import { stampB1Day2Listening, migrateB1Day2Draft } from "../utils/b1Day2ListeningVersion";

const SUBMISSION_COLLECTION = "submissions";
const DRAFT_COLLECTION = "submissionDrafts";
const LOCK_COLLECTION = "submissionLocks";
const SCORE_COLLECTION = "scores";
const MIN_SUBMISSION_CHARACTERS = 20;
const MIN_RESUBMISSION_IMPROVEMENT_WORDS = 8;
const MIN_RESUBMISSION_IMPROVEMENT_CHARACTERS = 25;
const MIN_RESUBMISSION_CHANGED_CHARACTERS = 40;
const MIN_RESUBMISSION_NEW_WORDS = 8;
const MIN_OBJECTIVE_CHANGED_ANSWERS = 3;
const MAX_RESUBMISSION_TRIES = 2;
const MAX_TOTAL_SUBMISSION_ATTEMPTS = 1 + MAX_RESUBMISSION_TRIES;

const ABSOLUTE_MAX_SUBMISSION_CHARACTERS = 12000;
const BASE_MAX_BY_LEVEL = { A1: 2500, A2: 3200, B1: 4200, B2: 5500, C1: 7000, C2: 8500 };
const MAX_ASSIGNMENT_DAY_BY_LEVEL = { A1: 22, A2: 28, B1: 28, B2: 28, C1: 28 };
const PASS_THRESHOLD_SCORE = 60;
const GERMAN_SPECIAL_CHARACTERS = ["ä", "ö", "ü", "ß", "Ä", "Ö", "Ü"];

const formatCooldownDuration = (milliseconds) => {
  const totalSecondsRemaining = Math.max(0, Math.ceil(Number(milliseconds || 0) / 1000));
  const minutesRemaining = Math.floor(totalSecondsRemaining / 60);
  const secondsRemaining = totalSecondsRemaining % 60;
  if (minutesRemaining > 0) {
    return `${minutesRemaining} minute${minutesRemaining === 1 ? "" : "s"} ${secondsRemaining} second${secondsRemaining === 1 ? "" : "s"}`;
  }
  return `${totalSecondsRemaining} second${totalSecondsRemaining === 1 ? "" : "s"}`;
};

const getCooldownDetailsFromError = (error) => {
  const details = error?.details || {};
  if (details?.code !== "RESUBMISSION_COOLDOWN" && error?.code !== "resource-exhausted") return null;
  const remainingSeconds = Number(details.remainingSeconds);
  const nextAllowedAt = details.nextAllowedAt || null;
  const remainingMs = Number.isFinite(remainingSeconds)
    ? remainingSeconds * 1000
    : Math.max(0, new Date(nextAllowedAt || 0).getTime() - Date.now());
  if (!remainingMs) return null;
  return { nextAllowedAt, remainingMs: Math.min(SUBMISSION_COOLDOWN_MS, Math.max(0, remainingMs)) };
};

const formatDate = (timestamp) => {
  if (!timestamp) return "–";

  const date =
    typeof timestamp?.toDate === "function"
      ? timestamp.toDate()
      : new Date(timestamp?.seconds ? timestamp.seconds * 1000 : timestamp);

  if (!date || Number.isNaN(date.getTime())) return "–";

  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const normalizeIdPart = (value) =>
  String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9._-]/g, "_")
    .slice(0, 120);

const safeLower = (v) => String(v || "").toLowerCase();

const stringifyErrorDetails = (details) => {
  if (details === undefined || details === null || details === "") return "";
  if (typeof details === "string") return details;

  try {
    return JSON.stringify(details);
  } catch (_error) {
    return String(details);
  }
};

const getExactErrorMessage = (error, fallbackMessage) => {
  const parts = [];
  const code = error?.code || error?.name || "";
  const message = error?.message || "";
  const details = stringifyErrorDetails(error?.details);

  if (code) parts.push(`[${code}]`);
  if (message) parts.push(message);
  if (details) parts.push(`Details: ${details}`);

  return parts.length ? `${fallbackMessage} ${parts.join(" ")}` : fallbackMessage;
};

const normalizeAssignmentIdentity = (value) => String(value || "").toLowerCase().replace(/\s+/g, "").replace(/_/g, "-").trim();

const normalizeSubmissionText = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

const tokenizeSubmission = (value) =>
  normalizeSubmissionText(value)
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .split(" ")
    .map((token) => token.trim())
    .filter(Boolean);

const countNewWordOccurrences = (previousText, currentText) => {
  const previousWordCounts = tokenizeSubmission(previousText).reduce((counts, word) => {
    counts.set(word, (counts.get(word) || 0) + 1);
    return counts;
  }, new Map());

  return tokenizeSubmission(currentText).reduce((newWordCount, word) => {
    const remainingCount = previousWordCounts.get(word) || 0;
    if (remainingCount > 0) {
      previousWordCounts.set(word, remainingCount - 1);
      return newWordCount;
    }
    return newWordCount + 1;
  }, 0);
};

const SECTION_HEADING_REGEX = /^teil\s*:?[\s-]*([a-z0-9._-]+)/i;
const SINGLE_OBJECTIVE_ANSWER_REGEX = /^(\d+)\s*[).:-]?\s*([a-zA-Z0-9]+)$/;
const INLINE_OBJECTIVE_ANSWER_REGEX = /(\d+)\s*[).:-]?\s*([a-zA-Z0-9]+)(?=\s+\d+\s*[).:-]?\s*[a-zA-Z0-9]+|\s*$)/g;

const normalizeInlineObjectiveSequence = (value) =>
  String(value || "")
    .trim()
    .replace(/\s+/g, " ");

const analyzeObjectiveAnswers = (value) => {
  const lines = String(value || "").split(/\r?\n/);
  const answersByQuestion = new Map();
  let currentSection = "default";
  let hasNonObjectiveNumberedLines = false;

  lines.forEach((line) => {
    const trimmedLine = String(line || "").trim();
    if (!trimmedLine) return;

    const sectionMatch = SECTION_HEADING_REGEX.exec(trimmedLine);
    if (sectionMatch?.[1]) {
      currentSection = sectionMatch[1].toLowerCase();
      return;
    }

    const singleMatch = SINGLE_OBJECTIVE_ANSWER_REGEX.exec(trimmedLine);
    if (singleMatch) {
      const questionNumber = String(singleMatch[1] || "").trim();
      const answer = String(singleMatch[2] || "").trim().toLowerCase();
      if (questionNumber && answer) answersByQuestion.set(`${currentSection}::${questionNumber}`, answer);
      return;
    }

    const inlineMatches = [...trimmedLine.matchAll(INLINE_OBJECTIVE_ANSWER_REGEX)];
    if (inlineMatches.length) {
      const normalizedLine = normalizeInlineObjectiveSequence(trimmedLine);
      const normalizedMatches = normalizeInlineObjectiveSequence(inlineMatches.map((match) => match[0]).join(" "));
      if (normalizedLine === normalizedMatches) {
        inlineMatches.forEach((match) => {
          const questionNumber = String(match[1] || "").trim();
          const answer = String(match[2] || "").trim().toLowerCase();
          if (questionNumber && answer) answersByQuestion.set(`${currentSection}::${questionNumber}`, answer);
        });
        return;
      }
    }

    if (/^\d+\s*[).:-]?\s*\S+/.test(trimmedLine)) {
      hasNonObjectiveNumberedLines = true;
    }
  });

  return {
    answersByQuestion: answersByQuestion.size ? answersByQuestion : null,
    hasNonObjectiveNumberedLines,
  };
};

const parseObjectiveAnswers = (value) => analyzeObjectiveAnswers(value).answersByQuestion;

const countCharacterChanges = (previousText, currentText) => {
  const previousNormalized = normalizeSubmissionText(previousText);
  const currentNormalized = normalizeSubmissionText(currentText);
  const minLength = Math.min(previousNormalized.length, currentNormalized.length);

  let mismatches = 0;
  for (let index = 0; index < minLength; index += 1) {
    if (previousNormalized[index] !== currentNormalized[index]) mismatches += 1;
  }

  return mismatches + Math.abs(currentNormalized.length - previousNormalized.length);
};

const buildResubmissionDiff = ({ previousSubmissionText, currentSubmissionText }) => {
  const previousNormalized = normalizeSubmissionText(previousSubmissionText);
  const currentNormalized = normalizeSubmissionText(currentSubmissionText);

  if (!previousNormalized || !currentNormalized) {
    return {
      mode: "text",
      changedCharacters: 0,
      newWordsCount: 0,
    };
  }

  const previousObjectiveAnalysis = analyzeObjectiveAnswers(previousSubmissionText);
  const currentObjectiveAnalysis = analyzeObjectiveAnswers(currentSubmissionText);
  const previousObjective = previousObjectiveAnalysis.answersByQuestion;
  const currentObjective = currentObjectiveAnalysis.answersByQuestion;

  const changedCharacters = countCharacterChanges(previousSubmissionText, currentSubmissionText);
  const newWordsCount = countNewWordOccurrences(previousSubmissionText, currentSubmissionText);

  if (
    previousObjective &&
    currentObjective &&
    !previousObjectiveAnalysis.hasNonObjectiveNumberedLines &&
    !currentObjectiveAnalysis.hasNonObjectiveNumberedLines
  ) {
    const overlappingQuestions = [...previousObjective.keys()].filter((question) => currentObjective.has(question));
    if (overlappingQuestions.length >= 3) {
      const changedAnswers = overlappingQuestions.filter(
        (question) => previousObjective.get(question) !== currentObjective.get(question)
      ).length;

      return {
        mode: "objective",
        changedAnswers,
        overlappingQuestions: overlappingQuestions.length,
        changedCharacters,
        newWordsCount,
      };
    }
  }

  return {
    mode: "text",
    changedCharacters,
    newWordsCount,
  };
};

const buildStudentScopeKey = ({ userId, studentCode, studentEmail }) =>
  [userId, studentCode, studentEmail]
    .map((part) => normalizeIdPart(part || ""))
    .filter(Boolean)
    .join("__") || "anonymous";

const resolvePreferredStudentName = ({ studentProfile, userDisplayName, userEmail }) => {
  const profileNameCandidates = [
    studentProfile?.name,
    studentProfile?.fullName,
    studentProfile?.displayName,
    [studentProfile?.firstName, studentProfile?.lastName].filter(Boolean).join(" "),
    studentProfile?.firstName,
  ];

  const profileName = profileNameCandidates.map((value) => String(value || "").trim()).find(Boolean);
  if (profileName) return profileName;

  const authName = String(userDisplayName || "").trim();
  if (authName) return authName;

  const emailLocalPart = String(userEmail || "").split("@")[0]?.trim();
  if (emailLocalPart) return emailLocalPart;

  return "";
};

const doesEntryMatchSelectedAssignment = ({
  entry,
  selectedAssignmentId,
  selectedCanonicalAssignmentKey,
  selectedChapterKey,
  assignmentTitle,
  buildChapterKey,
  selectedLevel,
}) => {
  const normalizedEntryLevel = normalizeLevel(entry?.level);
  const normalizedSelectedLevel = normalizeLevel(selectedLevel);
  if (normalizedEntryLevel !== "GENERAL" && normalizedSelectedLevel !== "GENERAL" && normalizedEntryLevel !== normalizedSelectedLevel) {
    return false;
  }

  const normalizedSelectedKeys = [selectedCanonicalAssignmentKey, selectedAssignmentId]
    .map((value) => normalizeAssignmentIdentity(value))
    .filter(Boolean);

  const normalizedEntryKeys = [
    entry?.canonicalAssignmentKey,
    entry?.assignmentKey,
    entry?.assignmentId,
    entry?.assignment_id,
  ]
    .map((value) => normalizeAssignmentIdentity(value))
    .filter(Boolean);

  if (normalizedSelectedKeys.length && normalizedEntryKeys.length) {
    return normalizedEntryKeys.some((value) => normalizedSelectedKeys.includes(value));
  }

  const entryChapterKey = entry?.chapterKey || buildChapterKey(entry?.assignmentTitle || entry?.title || "");
  if (selectedChapterKey && entryChapterKey) return entryChapterKey === selectedChapterKey;

  return safeLower(entry?.assignmentTitle || entry?.title) === safeLower(assignmentTitle);
};

const buildSubmissionFingerprint = ({ assignmentTitle, chapterKey, submissionText }) =>
  `${normalizeIdPart(assignmentTitle)}::${normalizeIdPart(chapterKey)}::${normalizeIdPart(
    normalizeSubmissionText(submissionText)
  ).slice(0, 240)}`;

const toDateValue = (timestamp) => {
  if (!timestamp) return null;
  if (typeof timestamp?.toDate === "function") return timestamp.toDate();
  if (timestamp?.seconds) return new Date(timestamp.seconds * 1000);

  const fallback = new Date(timestamp);
  return Number.isNaN(fallback.getTime()) ? null : fallback;
};

const normalizeSerializableTimestamp = (timestamp) => {
  if (!timestamp) return null;
  if (typeof timestamp?.toMillis === "function") return timestamp.toMillis();
  if (typeof timestamp?.toDate === "function") return timestamp.toDate().toISOString();
  if (Number.isFinite(timestamp?.seconds)) {
    return { seconds: Number(timestamp.seconds), nanoseconds: Number(timestamp.nanoseconds || 0) };
  }
  if (timestamp instanceof Date) return timestamp.toISOString();
  if (["string", "number"].includes(typeof timestamp)) return timestamp;
  return null;
};

const FALOWEN_UI_TEXT_PHRASES = [
  "Resubmission unlocked",
  "Resubmissions left",
  "First submission is #1",
  "You can resubmit",
  "Corrected text",
  "Submitted preview",
  "Review details",
];

const stripFalowenUiTextAndNulls = (value) => {
  const withoutNulls = String(value || "").split(String.fromCharCode(0)).join("");
  return withoutNulls
    .split(/\r?\n/)
    .filter((line) => {
      const normalizedLine = line.trim().toLowerCase();
      return !FALOWEN_UI_TEXT_PHRASES.some((phrase) => normalizedLine === phrase.toLowerCase());
    })
    .join("\n")
    .trim();
};

const appearsToContainFalowenUiText = (value) => {
  const normalized = String(value || "").toLowerCase();
  const matches = FALOWEN_UI_TEXT_PHRASES.filter((phrase) => normalized.includes(phrase.toLowerCase()));
  return matches.length >= 2;
};

const deriveResubmissionAccessState = ({ rawSelectedScore, isSelectedLocked }) => {
  const hasSelectedAssignmentScore =
    rawSelectedScore !== null &&
    rawSelectedScore !== undefined &&
    String(rawSelectedScore).trim() !== "" &&
    Number.isFinite(Number(rawSelectedScore));
  const numericSelectedAssignmentScore = hasSelectedAssignmentScore ? Number(rawSelectedScore) : null;
  const selectedAssignmentFailed =
    hasSelectedAssignmentScore && Number(rawSelectedScore) < PASS_THRESHOLD_SCORE;
  const selectedAssignmentPassed =
    hasSelectedAssignmentScore && Number(rawSelectedScore) >= PASS_THRESHOLD_SCORE;
  const isAwaitingSelectedAssignmentReview = Boolean(isSelectedLocked && !hasSelectedAssignmentScore);
  const canAccessResubmission = Boolean(isSelectedLocked && selectedAssignmentFailed);

  return {
    rawSelectedScore,
    hasSelectedAssignmentScore,
    numericSelectedAssignmentScore,
    selectedAssignmentFailed,
    selectedAssignmentPassed,
    isAwaitingSelectedAssignmentReview,
    canAccessResubmission,
  };
};

const getBaseMaxByLevel = (level) => BASE_MAX_BY_LEVEL[level] || 4200;

const normalizeLevel = (level) => normalizeCourseLevel(level) || "GENERAL";

const levelMatches = (entryLevel, selectedLevel) => {
  const normalizedEntryLevel = normalizeLevel(entryLevel);
  const normalizedSelectedLevel = normalizeLevel(selectedLevel);

  return normalizedEntryLevel === "GENERAL" || normalizedEntryLevel === normalizedSelectedLevel;
};

const formatCharacterCount = (count) => new Intl.NumberFormat().format(count);

const countWords = (value) => tokenizeSubmission(value).length;

const getMinimumWordProgress = (value, minimumWords) => {
  const wordCount = countWords(value);
  const target = Math.max(1, Number(minimumWords) || 1);
  return {
    wordCount,
    wordsRemaining: Math.max(0, target - wordCount),
    percent: Math.min(100, Math.round((wordCount / target) * 100)),
  };
};

const WordProgress = ({ value, minimumWords, label = "Minimum word target" }) => {
  const progress = getMinimumWordProgress(value, minimumWords);
  const isReady = progress.wordsRemaining === 0;

  return (
    <div style={{ display: "grid", gap: 6, marginTop: 8 }}>
      <div
        aria-label={`${label}: ${progress.wordCount} of ${minimumWords} words`}
        style={{ height: 8, overflow: "hidden", borderRadius: 999, background: "#e5e7eb" }}
      >
        <div
          style={{
            width: `${progress.percent}%`,
            height: "100%",
            borderRadius: 999,
            background: isReady ? "#16a34a" : "#2563eb",
            transition: "width 160ms ease",
          }}
        />
      </div>
      <span style={styles.helperText}>
        {progress.wordCount} / {minimumWords} words · {isReady ? "Word target reached" : `${progress.wordsRemaining} word${progress.wordsRemaining === 1 ? "" : "s"} left`}
      </span>
    </div>
  );
};


const toChapterSortValue = (chapter) => {
  const token = String(chapter || "").trim();
  if (!token) return Number.POSITIVE_INFINITY;

  const parts = token.split(".").map((part) => Number(part));
  if (!parts.every((part) => Number.isFinite(part))) return Number.POSITIVE_INFINITY;

  return parts.reduce((acc, part, index) => acc + part / 10 ** (index * 2), 0);
};


const toLessonArray = (value) => (Array.isArray(value) ? value : value ? [value] : []);

const getCourseScheduleEntriesForSubmitLevel = (level) => {
  const normalizedLevel = normalizeCourseLevel(level);
  const levelSchedule = courseSchedules[normalizedLevel] || [];

  return levelSchedule.flatMap((lesson) => {
    if (!lesson || typeof lesson !== "object") return [];

    const day = Number(lesson.day || lesson.dayNumber || 0);
    if (!Number.isFinite(day) || day < 0) return [];

    const nestedAssignments = [
      ...toLessonArray(lesson.lesen_hören),
      ...toLessonArray(lesson.schreiben_sprechen),
    ].filter((entry) => entry && typeof entry === "object" && entry.assignment === true);
    const sourceEntries = nestedAssignments.length ? nestedAssignments : [lesson];

    return sourceEntries.map((entry) => {
      const chapter = String(entry.chapter || lesson.chapter || "").trim();
      const assignmentId = entry.assignmentId || entry.assignment_id || lesson.assignmentId || lesson.assignment_id || null;
      const topic = String(
        entry.assignmentTitle || entry.title || entry.topic || lesson.assignmentTitle || lesson.title || lesson.topic || ""
      ).trim();

      return {
        ...entry,
        assignmentDay: day,
        day,
        chapter,
        topic,
        assignment_id: assignmentId,
        assignment: entry.assignment === true || lesson.assignment === true,
        progressionEligible: entry.progressionEligible ?? lesson.progressionEligible,
        mode: entry.mode || lesson.mode,
      };
    });
  });
};

const parseDayFromTitle = (title) => {
  const dayMatch = /^.*?\bday\s*(\d+)/i.exec(title || "");
  return dayMatch?.[1] ? Number(dayMatch[1]) : null;
};

const parseChapterFromTitle = (title) => {
  const chapterMatch = /chapter\s*([a-z0-9._-]+)/i.exec(title || "");
  return chapterMatch?.[1] ? String(chapterMatch[1]).trim() : "";
};


const getMaxAssignmentDayForLevel = (level) => {
  const normalizedLevel = String(level || "").toUpperCase();
  return MAX_ASSIGNMENT_DAY_BY_LEVEL[normalizedLevel] ?? 28;
};

const isDayWithinSubmissionWindow = (level, day) => {
  const numericDay = Number(day);
  if (!Number.isFinite(numericDay)) return true;
  if (numericDay <= 0) return false;
  return numericDay <= getMaxAssignmentDayForLevel(level);
};

const getFeedbackFromSubmission = (entry) =>
  entry?.feedback || entry?.tutorFeedback || entry?.reviewFeedback || entry?.reviewNotes || "";

const toNumericScore = (value) => {
  if (value === null || value === undefined) return null;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const normalized = value.replace("%", "").trim();
    if (!normalized) return null;
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
};

const isVoidedReassessment = entry => entry?.reassessmentVoided === true || safeLower(entry?.status) === "voided_reassessment";

const getSubmissionScore = (entry) =>
  // previousScore belongs to the earlier marked attempt. It must never be treated
  // as the score of a newly submitted attempt that is still awaiting review.
  isVoidedReassessment(entry) ? null : toNumericScore(entry?.score ?? entry?.finalScore ?? entry?.mark ?? entry?.grade);

const isSubmissionAttemptStatus = (status) =>
  ["submitted", "resubmitted", "pending_review", "pending", "awaiting_review", "passed", "failed"].includes(safeLower(status));

const getLatestSubmissionScore = (entries, matchesAssignment = () => true) => {
  const scoredEntries = (entries || []).filter(
    (entry) => matchesAssignment(entry) && typeof getSubmissionScore(entry) === "number"
  );

  scoredEntries.sort((left, right) => {
    const leftDate = toDateValue(left?.markedAt || left?.scoredAt || left?.updatedAt || left?.createdAt);
    const rightDate = toDateValue(right?.markedAt || right?.scoredAt || right?.updatedAt || right?.createdAt);
    return (rightDate?.getTime() || 0) - (leftDate?.getTime() || 0);
  });

  return scoredEntries.length ? getSubmissionScore(scoredEntries[0]) : null;
};

const buildAttemptMetadata = ({ attempt = 1, isResubmission = false, previousScore = null, timestamp }) => ({
  attempt,
  attemptNumber: attempt,
  isResubmission,
  reviewStatus: "pending_review",
  ...(timestamp ? { submittedAt: timestamp } : {}),
  ...(isResubmission && timestamp ? { resubmittedAt: timestamp } : {}),
  ...(typeof previousScore === "number" ? { previousScore } : {}),
});

const normalizePreferredLevel = (rawLevel) => normalizeCourseLevel(rawLevel) || "A1";

const AssignmentSubmissionPage = ({ submissionContext = null } = {}) => {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const { showToast } = useToast();
  const { user, studentProfile } = useAuth();
  const trial = courseTrial(studentProfile);
  const trialLevel = trial ? String(studentProfile.level || "").toUpperCase() : "";
  const timedAssignment = useTimedAssignment();
  const [badgeRefreshToken, setBadgeRefreshToken] = useState(0);
  const [openedFeedbackId, setOpenedFeedbackId] = useState(null);

  const preferredLevel = useMemo(
    () => normalizePreferredLevel(studentProfile?.level || studentProfile?.className),
    [studentProfile?.className, studentProfile?.level]
  );
  const workbookSubmissionContext = useMemo(
    () =>
      resolveWorkbookSubmissionContext({
        submissionContext,
        locationState: location?.state,
        search: location?.search || "",
      }),
    [location?.search, location?.state, submissionContext]
  );
  const requestedSubmitLevel = normalizeCourseLevel(workbookSubmissionContext.level);
  const accessibleSubmitLevels = useMemo(
    () => trialLevel ? [trialLevel] : getAccessibleLevels(preferredLevel, Object.keys(courseSchedules)).filter(level=>!practiceOnly(studentProfile,level)),
    [preferredLevel, trialLevel, studentProfile]
  );
  const [selectedSubmitLevel, setSelectedSubmitLevel] = useState(() => preferredLevel);
  const [hasManualSubmitLevelSelection, setHasManualSubmitLevelSelection] = useState(false);
  const appliedRequestedLevelRef = useRef("");

  const studentCode = useMemo(
    () => studentProfile?.studentCode || studentProfile?.studentcode || studentProfile?.id || "",
    [studentProfile?.id, studentProfile?.studentCode, studentProfile?.studentcode]
  );
  const studentName = useMemo(
    () =>
      resolvePreferredStudentName({
        studentProfile,
        userDisplayName: user?.displayName,
        userEmail: user?.email,
      }),
    [studentProfile, user?.displayName, user?.email]
  );

  const studentScopeKey = useMemo(
    () =>
      buildStudentScopeKey({
        userId: user?.uid,
        studentCode,
        studentEmail: user?.email,
      }),
    [studentCode, user?.email, user?.uid]
  );

  useEffect(() => {
    const requestedKey = requestedSubmitLevel || "none";
    if (appliedRequestedLevelRef.current !== requestedKey) {
      appliedRequestedLevelRef.current = requestedKey;
      if (requestedSubmitLevel && accessibleSubmitLevels.includes(requestedSubmitLevel)) {
        setSelectedSubmitLevel(requestedSubmitLevel);
        return;
      }
    }

    if (!requestedSubmitLevel && !hasManualSubmitLevelSelection && accessibleSubmitLevels.includes(preferredLevel) && selectedSubmitLevel !== preferredLevel) {
      setSelectedSubmitLevel(preferredLevel);
      return;
    }

    if (!accessibleSubmitLevels.includes(selectedSubmitLevel)) {
      const fallbackLevel = accessibleSubmitLevels.includes(preferredLevel) ? preferredLevel : accessibleSubmitLevels[0] || "A1";
      setSelectedSubmitLevel(fallbackLevel);
      setHasManualSubmitLevelSelection(false);
    }
  }, [accessibleSubmitLevels, hasManualSubmitLevelSelection, preferredLevel, requestedSubmitLevel, selectedSubmitLevel]);

  const assignmentDictionary = useMemo(
    () =>
      [selectedSubmitLevel].flatMap((dictionaryLevel) => {
        const levelSchedule = courseSchedules[dictionaryLevel] || [];
        const courseEntries = getCourseScheduleEntriesForSubmitLevel(dictionaryLevel);
        const entriesByDay = courseEntries.reduce((acc, entry) => {
          const day = Number(entry?.assignmentDay);
          if (!Number.isFinite(day) || day < 0) return acc;
          if (!acc[day]) acc[day] = [];
          acc[day].push(entry);
          return acc;
        }, {});

        const dictionaryEntries = Object.entries(entriesByDay)
          .sort((a, b) => Number(a[0]) - Number(b[0]))
          .flatMap(([dayKey, entries]) => {
            const day = Number(dayKey);
            return entries
              .slice()
              .sort((a, b) => toChapterSortValue(a?.chapter) - toChapterSortValue(b?.chapter))
              .map((entry, index) => {
                const occurrence = index + 1;
                const duplicateSuffix = entries.length > 1 ? ` • Task ${occurrence}` : "";
                const chapter = entry?.chapter || "";
                const chapterSuffix = chapter ? ` • Chapter ${chapter}` : "";
                const modeSuffix = entry?.mode ? ` • ${entry.mode}` : "";
                const label = `${dictionaryLevel} • Day ${day}${duplicateSuffix}: ${entry.topic}${chapterSuffix}${modeSuffix}`;
                const assignmentId = entry?.assignment_id || null;
                const canonicalAssignmentId =
                  assignmentId ||
                  resolveAssignmentCanonicalKey({
                    level: dictionaryLevel,
                    assignmentId,
                    assignmentTitle: label,
                  });

                return {
                  level: dictionaryLevel,
                  day,
                  topic: entry.topic,
                  chapter,
                  occurrence,
                  label,
                  assignmentId,
                  canonicalAssignmentId,
                  assignmentKey: canonicalAssignmentId,
                  assignment: Boolean(entry.assignment),
                  progressionEligible: entry.progressionEligible !== false,
                  sourceType: entry.mode || "curriculum",
                };
              });
          });

        const dayZeroEntry = levelSchedule.find((entry) => Number(entry?.day) === 0 && entry?.topic);
        if (dayZeroEntry) {
          const label = `${dictionaryLevel} • Day 0: ${dayZeroEntry.topic}${dayZeroEntry.chapter ? ` • Chapter ${dayZeroEntry.chapter}` : ""}`;
          dictionaryEntries.unshift({
            level: dictionaryLevel,
            day: 0,
            topic: dayZeroEntry.topic,
            chapter: dayZeroEntry.chapter || "",
            occurrence: 1,
            label,
            assignmentId: null,
            canonicalAssignmentId: resolveAssignmentCanonicalKey({
              level: dictionaryLevel,
              assignmentId: `DAY-0`,
              assignmentTitle: label,
            }),
            assignmentKey: resolveAssignmentCanonicalKey({
              level: dictionaryLevel,
              assignmentId: `DAY-0`,
              assignmentTitle: label,
            }),
            assignment: false,
            progressionEligible: false,
            sourceType: "orientation",
          });
        }

        return trialLevel ? dictionaryEntries.filter(entry => entry.day === 1 && entry.level === trialLevel) : dictionaryEntries;
      }),
    [selectedSubmitLevel, trialLevel]
  );

  const assignmentRequiredDaysLabel = useMemo(() => {
    const assignmentDays = assignmentDictionary
      .filter((entry) => entry.assignment && isDayWithinSubmissionWindow(entry.level || selectedSubmitLevel, entry.day))
      .map((entry) => entry.day)
      .filter((day, index, arr) => arr.indexOf(day) === index)
      .sort((a, b) => Number(a) - Number(b));

    if (!assignmentDays.length) return "";

    return assignmentDays.map((day) => `Day ${day}`).join(", ");
  }, [assignmentDictionary, selectedSubmitLevel]);

  const deriveAssignmentDay = useCallback(
    (title) => {
      const entry = assignmentDictionary.find((item) => item.label === title);
      if (typeof entry?.day !== "undefined") return entry.day;
      return parseDayFromTitle(title);
    },
    [assignmentDictionary]
  );

  const deriveAssignmentChapter = useCallback(
    (title) => {
      const entry = assignmentDictionary.find((item) => item.label === title);
      if (entry?.chapter) return String(entry.chapter).trim();
      return parseChapterFromTitle(title);
    },
    [assignmentDictionary]
  );

  const assignmentOptions = useMemo(() => {
    const names = [];
    const includeDiagnostics = [];
    const courseFallbackNames = assignmentDictionary
      .filter(
        ({ assignment, progressionEligible, day, level }) =>
          assignment && progressionEligible && isDayWithinSubmissionWindow(level || selectedSubmitLevel, day)
      )
      .map(({ label }) => label);
    const tutorMarkedLabels = new Set(
      assignmentDictionary.filter(({ assignment, progressionEligible }) => assignment && progressionEligible).map(({ label }) => label)
    );

    const addIfTutorMarked = (value, source) => {
      if (!value) return;
      const label = value.toString();
      if (tutorMarkedLabels.has(label)) {
        if (!names.includes(label)) names.push(label);
        return;
      }

      const dayNumber = deriveAssignmentDay(label);
      const maxDayForLevel = getMaxAssignmentDayForLevel(selectedSubmitLevel);
      const blockedByDayZero = dayNumber === 0;
      const blockedByAssignmentWindow = Number.isFinite(dayNumber) && dayNumber > maxDayForLevel;
      includeDiagnostics.push({
        source,
        label,
        dayNumber: Number.isFinite(dayNumber) ? dayNumber : null,
        blocked: true,
        blockedByDayZero,
        blockedByAssignmentWindow,
        maxDayForLevel,
        blockedByTutorMarkedFilter: true,
      });
    };

    assignmentDictionary
      .filter(
        ({ assignment, progressionEligible, day, level }) =>
          assignment && progressionEligible && isDayWithinSubmissionWindow(level || selectedSubmitLevel, day)
      )
      .forEach(({ label }) => addIfTutorMarked(label, "courseSchedule"));

    addIfTutorMarked(studentProfile?.assignmentTitle, "studentProfile.assignmentTitle");

    if (Array.isArray(studentProfile?.assignments)) {
      studentProfile.assignments.forEach((name) => addIfTutorMarked(name, "studentProfile.assignments"));
    }
    if (Array.isArray(studentProfile?.assignmentTitles)) {
      studentProfile.assignmentTitles.forEach((name) => addIfTutorMarked(name, "studentProfile.assignmentTitles"));
    }

    if (includeDiagnostics.length) {
      console.debug("[AssignmentSubmissionPage][Diagnostic][FilteredNonTutorOptions]", {
        preferredLevel,
        selectedSubmitLevel,
        blockedSources: includeDiagnostics,
      });
    }

    if (names.length) return names;
    if (courseFallbackNames.length) return courseFallbackNames;
    return ["General submission", "Standard assignment"];
  }, [
    assignmentDictionary,
    deriveAssignmentDay,
    selectedSubmitLevel,
    studentProfile?.assignmentTitle,
    studentProfile?.assignmentTitles,
    studentProfile?.assignments,
  ]);

  const [form, setForm] = useState({
    assignmentTitle: "",
    submissionText: "",
    confirmed: false,
  });

  const [status, setStatus] = useState({ loading: false, error: "", success: "" });
  const showAiAgreement = status.aiAgreementRequired && status.error === AI_SUBMISSION_CONSENT_NOTICE;
  const [automaticSubmissionId, setAutomaticSubmissionId] = useState("");
  const [automaticResult, setAutomaticResult] = useState(null);
  const [automaticResultDelayed, setAutomaticResultDelayed] = useState(false);
  useEffect(() => {
    if (!automaticSubmissionId || !db || !user?.uid) return undefined;
    setAutomaticResult(null);
    setAutomaticResultDelayed(false);
    const timeout = setTimeout(() => setAutomaticResultDelayed(true), 90000);
    const unsubscribe = onSnapshot(doc(db, SUBMISSION_COLLECTION, automaticSubmissionId), snapshot => {
      if (snapshot.exists()) setAutomaticResult(snapshot.data());
    }, () => setAutomaticResultDelayed(true));
    return () => { clearTimeout(timeout); unsubscribe(); };
  }, [automaticSubmissionId, user?.uid]);
  const [recentSubmissions, setRecentSubmissions] = useState([]);
  const [submissionsLoading, setSubmissionsLoading] = useState(false);
  const [reassessments, setReassessments] = useState([]);
  const [publishedReview, setPublishedReview] = useState(null);
  const [submissionDataLoaded, setSubmissionDataLoaded] = useState(false);
  const [timedAutoSubmitCheck, setTimedAutoSubmitCheck] = useState(0);
  const [cooldownNow, setCooldownNow] = useState(() => Date.now());

  const [lockedChapters, setLockedChapters] = useState(new Set());
  const [lockInfoByChapterKey, setLockInfoByChapterKey] = useState({}); // { [chapterKey]: { lockedAt, assignmentTitle } }

  const [confirmationLocked, setConfirmationLocked] = useState(false);
  const [draftsByAssignment, setDraftsByAssignment] = useState({});

  const [preview, setPreview] = useState(null); // { assignmentTitle, submissionText, createdAt }
  const [copyStatus, setCopyStatus] = useState("");
  const [autosaveStatus, setAutosaveStatus] = useState({ state: "idle", savedAt: null });
  const [resubmissionText, setResubmissionText] = useState("");
  const [resubmissionImprovement, setResubmissionImprovement] = useState("");
  const [familyRetry, setFamilyRetry] = useState(null);
  const familyRetrySeedRef = useRef("");
  const [resubmissionStatus, setResubmissionStatus] = useState({ loading: false, error: "", success: "" });

  useEffect(() => {
    if (status.error) {
      triggerInteractionFeedback({ sound: "error" });
    }
  }, [status.error]);

  useEffect(() => {
    if (resubmissionStatus.error) {
      triggerInteractionFeedback({ sound: "error" });
    }
  }, [resubmissionStatus.error]);
  const [answerKeyRegistry, setAnswerKeyRegistry] = useState(new Map());

  const isGerman = String(i18n?.resolvedLanguage || i18n?.language || "en").toLowerCase().startsWith("de");
  const uiText = useMemo(
    () =>
      isGerman
        ? {
            pageTitle: "Aufgabe einreichen",
            pageHelper:
              "Schreibe oder füge deine Antwort unten ein. Deine Schülerdaten werden automatisch ergänzt.",
            orientationOnly: "Nur Orientierungstag",
            statusSubmittable: "Diese Aufgabe ist einreichbar",
            statusNotSubmittable: "Diese Aufgabe ist nicht einreichbar",
            reasonLabel: "Grund",
            ctaFirstSubmission: "Reiche deine erste Aufgabe ein.",
            quickOpenFeedback: "Feedback öffnen",
          }
        : {
            pageTitle: "Submit Assignment",
            pageHelper:
              "Type or paste your answer below. Your student details are added automatically.",
            orientationOnly: "Orientation only",
            statusSubmittable: "This assignment is submittable",
            statusNotSubmittable: "This assignment is not submittable",
            reasonLabel: "Reason",
            ctaFirstSubmission: "Submit your first assignment.",
            quickOpenFeedback: "Open feedback",
          },
    [isGerman]
  );

  const lastAssignmentRef = useRef("");
  const autosaveTimerRef = useRef(null);
  const timedAutoSubmitStartedRef = useRef(false);
  const timedAutoSubmitRetryCountRef = useRef(0);
  const timedAutoSubmitRetryTimerRef = useRef(null);
  useEffect(() => () => {
    if (timedAutoSubmitRetryTimerRef.current) window.clearTimeout(timedAutoSubmitRetryTimerRef.current);
  }, []);
  const lastAutosavedRef = useRef({ assignmentTitle: "", submissionText: "" });
  const submissionTextRef = useRef(null);
  const resubmissionTextRef = useRef(null);
  const resubmissionImprovementRef = useRef(null);

  const buildChapterKey = useCallback(
    (title) => {
      if (!title) return null;

      const entry = assignmentDictionary.find((item) => item.label === title);
      if (entry?.chapter) return `chapter-${normalizeIdPart(entry.chapter)}`;
      if (typeof entry?.day !== "undefined") {
        if (entry.occurrence && entry.occurrence > 1) return `day-${entry.day}-task-${entry.occurrence}`;
        return `day-${entry.day}`;
      }

      const chapterMatch = /chapter\s*([a-z0-9._-]+)/i.exec(title);
      if (chapterMatch?.[1]) return `chapter-${normalizeIdPart(chapterMatch[1])}`;

      const dayTaskMatch = /^day\s*(\d+)\s*[•\-|:]?\s*task\s*(\d+)/i.exec(title);
      if (dayTaskMatch?.[1] && dayTaskMatch?.[2]) return `day-${dayTaskMatch[1]}-task-${dayTaskMatch[2]}`;

      const dayMatch = /^day\s*(\d+)/i.exec(title);
      if (dayMatch?.[1]) return `day-${dayMatch[1]}`;

      return String(title).toLowerCase().trim();
    },
    [assignmentDictionary]
  );

  const buildAssignmentId = useCallback(
    (title) => {
      if (!title) return null;

      const entry = assignmentDictionary.find((item) => item.label === title);
      const normalizedLevel = normalizeIdPart(entry?.level || selectedSubmitLevel || "general");

      if (entry?.canonicalAssignmentId) return entry.canonicalAssignmentId;
      if (entry?.assignmentId) return `${normalizedLevel}-${normalizeIdPart(entry.assignmentId)}`;
      if (entry?.chapter) return `${normalizedLevel}-${normalizeIdPart(entry.chapter)}`;

      const chapterMatch = String(title).match(/\b(\d+(?:\.\d+)?)\b/);
      if (chapterMatch?.[1]) return `${normalizedLevel}-${normalizeIdPart(chapterMatch[1])}`;

      const chapterKey = buildChapterKey(title);
      if (chapterKey) return `${normalizedLevel}-${normalizeIdPart(chapterKey)}`;

      return `${normalizedLevel}-${normalizeIdPart(title)}`;
    },
    [assignmentDictionary, buildChapterKey, selectedSubmitLevel]
  );

  const requestedAssignmentKey = workbookSubmissionContext.assignmentKey;

  const requestedAssignmentMatch = useMemo(
    () =>
      findWorkbookContextAssignment({
        assignmentDictionary,
        assignmentKey: requestedAssignmentKey,
        day: workbookSubmissionContext.day,
        chapter: workbookSubmissionContext.chapter,
      }),
    [
      assignmentDictionary,
      requestedAssignmentKey,
      workbookSubmissionContext.chapter,
      workbookSubmissionContext.day,
    ]
  );

  const [assignmentSelectionUnlocked, setAssignmentSelectionUnlocked] = useState(false);
  const isWorkbookSubmissionContext = workbookSubmissionContext.locked;
  const timedWorkbookSubmission = Boolean(timedAssignment?.enabled && isWorkbookSubmissionContext);
  const timedSubmitAfterExpiry = Boolean(
    timedWorkbookSubmission && (timedAssignment?.expired || timedAssignment?.timedAutoSubmit)
  );
  const isAssignmentContextLocked = Boolean(
    isWorkbookSubmissionContext || (requestedAssignmentMatch && !assignmentSelectionUnlocked)
  );

  const selectedAssignmentEntry = useMemo(
    () => assignmentDictionary.find((item) => item.label === form.assignmentTitle) || null,
    [assignmentDictionary, form.assignmentTitle]
  );

  const selectedAssignmentDay = useMemo(
    () => (form.assignmentTitle ? deriveAssignmentDay(form.assignmentTitle) : null),
    [deriveAssignmentDay, form.assignmentTitle]
  );

  const selectedAssignmentChapter = useMemo(
    () => (form.assignmentTitle ? deriveAssignmentChapter(form.assignmentTitle) : ""),
    [deriveAssignmentChapter, form.assignmentTitle]
  );

  const selectedAssignmentId = useMemo(
    () => (form.assignmentTitle ? buildAssignmentId(form.assignmentTitle) : null),
    [buildAssignmentId, form.assignmentTitle]
  );

  const selectedAssignmentLevel = useMemo(() => {
    return normalizeLevel(selectedAssignmentEntry?.level || selectedSubmitLevel);
  }, [selectedAssignmentEntry?.level, selectedSubmitLevel]);

  const groupSubmissionConsent = ["A1", "A2", "B1"].includes(selectedAssignmentLevel);

  const minimumSubmissionWords = useMemo(
    () => getAssignmentSubmissionWordMinimum({
      level: selectedAssignmentLevel,
      chapter: selectedAssignmentChapter,
    }),
    [selectedAssignmentChapter, selectedAssignmentLevel]
  );

  const selectedCanonicalAssignmentKey = useMemo(
    () =>
      form.assignmentTitle
        ? resolveAssignmentCanonicalKey({
            level: selectedAssignmentLevel,
            assignmentId: selectedAssignmentId,
            assignmentTitle: form.assignmentTitle,
          })
        : "",
    [form.assignmentTitle, selectedAssignmentId, selectedAssignmentLevel]
  );

  const getLockDocId = useCallback(
    (assignmentTitle) => {
      const chapterKey = buildChapterKey(assignmentTitle) || "unknown";
      const assignmentLevel = assignmentDictionary.find((item) => item.label === assignmentTitle)?.level || selectedSubmitLevel;
      return `${studentScopeKey}__${normalizeIdPart(assignmentLevel)}__${normalizeIdPart(chapterKey)}`;
    },
    [assignmentDictionary, buildChapterKey, selectedSubmitLevel, studentScopeKey]
  );

  const getDraftDocId = useCallback(
    (assignmentTitle) => {
      const chapterKey = buildChapterKey(assignmentTitle) || "unknown";
      const assignmentLevel = assignmentDictionary.find((item) => item.label === assignmentTitle)?.level || selectedSubmitLevel;
      return `${studentScopeKey}__${normalizeIdPart(assignmentLevel)}__${normalizeIdPart(chapterKey)}`;
    },
    [assignmentDictionary, buildChapterKey, selectedSubmitLevel, studentScopeKey]
  );

  const buildSubmissionPayload = useCallback(
    (statusLabel) => {
      const answerKeySource = resolveAnswerKeySource(answerKeyRegistry, selectedCanonicalAssignmentKey);

      return {
      program: "german",
      title: form.assignmentTitle,
      assignmentTitle: form.assignmentTitle,
      level: selectedAssignmentLevel,
      day: selectedAssignmentDay,
      chapter: selectedAssignmentChapter || "",
      assignmentId: selectedAssignmentId,
      assignment_id: selectedAssignmentId,
      assignmentKey: selectedCanonicalAssignmentKey || selectedAssignmentId,
      canonicalAssignmentKey: selectedCanonicalAssignmentKey || selectedAssignmentId,
      answerKeySource: answerKeySource
        ? {
            assignmentKey: answerKeySource.assignmentKey || selectedCanonicalAssignmentKey || selectedAssignmentId,
            answerUrl: answerKeySource.answer_url || answerKeySource.answerUrl || null,
            format: answerKeySource.format || null,
            version: answerKeySource.version || null,
          }
        : null,
      chapterKey: buildChapterKey(form.assignmentTitle),
      submissionLink: null,
      submissionText: form.submissionText.trim(),
      answer: form.submissionText.trim(),
      workContent: form.submissionText.trim(),
      studentEmail: user?.email || "",
      studentId: user?.uid || "",
      studentCode,
      studentScopeKey,
      submissionFingerprint: buildSubmissionFingerprint({
        assignmentTitle: form.assignmentTitle,
        chapterKey: buildChapterKey(form.assignmentTitle),
        submissionText: form.submissionText,
      }),
      studentName,
      className: studentProfile?.className || "",
      status: statusLabel,
      ...(statusLabel === "draft" ? {} : buildAttemptMetadata({ attempt: 1, timestamp: serverTimestamp() })),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    },
    [
      answerKeyRegistry,
      buildChapterKey,
      form.assignmentTitle,
      form.submissionText,
      selectedAssignmentChapter,
      selectedAssignmentDay,
      selectedAssignmentId,
      selectedAssignmentLevel,
      selectedCanonicalAssignmentKey,
      studentCode,
      studentScopeKey,
      studentProfile?.className,
      studentName,
      user?.email,
      user?.uid,
    ]
  );

  const canSubmitSelected = useCallback(() => {
    if (practiceOnly(studentProfile,selectedAssignmentLevel || selectedSubmitLevel)) return false;
    if (studentProfile?.accountType === "exam_only") return false;
    const currentTrial = courseTrial(studentProfile);
    return !currentTrial || (currentTrial.active && currentTrial.endsAtMs > Date.now() && selectedAssignmentDay === 1 && selectedAssignmentLevel === studentProfile.level);
  }, [studentProfile, selectedAssignmentDay, selectedAssignmentLevel, selectedSubmitLevel]);
  const persistSubmission = useCallback(
    async ({ statusLabel = "submitted" } = {}) => {
      if (!canSubmitSelected()) throw new Error("Only Day 1 submissions are available during an active Full Course trial. Exam-only accounts cannot submit course assignments.");
      const trimmedText = form.submissionText.trim();
      if (!form.assignmentTitle || !trimmedText || !db || !user?.uid) return { ok: false, reason: "missing" };

      // A1-7 and A1-8 accept tutor review without current AI permission.
      // The server worker independently checks permission before any AI processing.
      if (statusLabel !== "draft" && !(selectedAssignmentLevel === "A1" && ["A1-7", "A1-8"].includes(selectedCanonicalAssignmentKey || selectedAssignmentId))) {
        await requireAiSubmissionPermission(user);
      }
      await ensureCourseSubmissionAccess(user, { force: statusLabel !== "draft" });
      const submissionPayload = buildSubmissionPayload(statusLabel);
      const versionedText = stampB1Day2Listening(submissionPayload.canonicalAssignmentKey, submissionPayload.submissionText);
      Object.assign(submissionPayload, { submissionText: versionedText, answer: versionedText, workContent: versionedText });

      // Drafts: deterministic doc ID -> no duplicates
      if (statusLabel === "draft") {
        const draftId = getDraftDocId(form.assignmentTitle);
        const draftRef = doc(db, DRAFT_COLLECTION, draftId);

        const existingDraft = draftsByAssignment[form.assignmentTitle];
        const payloadWithTimestamps = {
          ...submissionPayload,
          createdAt: existingDraft?.createdAt || submissionPayload.createdAt,
        };

        await setDoc(draftRef, payloadWithTimestamps, { merge: true });

        setDraftsByAssignment((prev) => ({
          ...prev,
          [form.assignmentTitle]: { id: draftId, ...payloadWithTimestamps },
        }));

        return { ok: true };
      }

      // Submitted: check lock first
      const lockId = getLockDocId(form.assignmentTitle);
      const lockRef = doc(db, LOCK_COLLECTION, lockId);

      const existingLock = await findOwnedSubmissionLock({ db, studentId: user.uid, lockId });
      if (existingLock) {
        const chapterKey = buildChapterKey(form.assignmentTitle);
        if (chapterKey) setLockedChapters((prev) => new Set([...prev, chapterKey]));
        setConfirmationLocked(true);
        return { ok: false, reason: "locked" };
      }

      // Save the submitted answers and their lock atomically.
      const nowLocal = new Date();
      const submissionRef = doc(collection(db, SUBMISSION_COLLECTION));
      const batch = writeBatch(db);
      batch.set(submissionRef, submissionPayload);
      batch.set(lockRef, {
        studentId: user?.uid || "",
        studentEmail: user?.email || "",
        studentCode,
        level: selectedAssignmentLevel,
        lockedAt: serverTimestamp(),
        assignmentTitle: form.assignmentTitle,
        assignmentKey: selectedCanonicalAssignmentKey || selectedAssignmentId,
        day: selectedAssignmentDay,
        chapter: selectedAssignmentChapter || "",
        chapterKey: buildChapterKey(form.assignmentTitle),
      }, { merge: true });
      await batch.commit();
      if (["A1", "A2", "B1"].includes(selectedAssignmentLevel)) setAutomaticSubmissionId(submissionRef.id);

      const currentChapterKey = buildChapterKey(form.assignmentTitle);
      if (currentChapterKey) {
        setLockedChapters((prev) => new Set([...prev, currentChapterKey]));
        setLockInfoByChapterKey((prev) => ({
          ...prev,
          [currentChapterKey]: { lockedAt: nowLocal, assignmentTitle: form.assignmentTitle },
        }));
      }

      // Preview (use local time immediately)
      setPreview({
        assignmentTitle: form.assignmentTitle,
        submissionText: versionedText,
        createdAt: nowLocal,
        assignmentId: selectedAssignmentId,
        canonicalAssignmentKey: selectedCanonicalAssignmentKey || selectedAssignmentId,
        chapterKey: currentChapterKey,
      });

      return { ok: true };
    },
    [
      buildChapterKey,
      buildSubmissionPayload,
      canSubmitSelected,
      user,
      draftsByAssignment,
      form.assignmentTitle,
      form.submissionText,
      getDraftDocId,
      getLockDocId,
      selectedAssignmentChapter,
      selectedAssignmentDay,
      selectedAssignmentId,
      selectedAssignmentLevel,
      selectedCanonicalAssignmentKey,
      studentCode,
      user?.email,
      user?.uid,
    ]
  );

  useEffect(() => {
    let mounted = true;
    fetchAnswerKeyRegistry()
      .then((registry) => {
        if (mounted) setAnswerKeyRegistry(registry);
      })
      .catch(() => {
        if (mounted) setAnswerKeyRegistry(new Map());
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    setAssignmentSelectionUnlocked(false);
  }, [requestedAssignmentKey]);

  useEffect(() => {
    if (!requestedAssignmentMatch?.label) return;

    setForm((prev) => {
      if (prev.assignmentTitle === requestedAssignmentMatch.label) return prev;
      const matchedDraft = draftsByAssignment[requestedAssignmentMatch.label];
      return {
        ...prev,
        assignmentTitle: requestedAssignmentMatch.label,
        submissionText: migrateB1Day2Draft(requestedAssignmentKey, matchedDraft?.submissionText || prev.submissionText),
        confirmed: false,
      };
    });
  }, [draftsByAssignment, requestedAssignmentMatch]);

  useEffect(() => {
    if (form.assignmentTitle && assignmentOptions.includes(form.assignmentTitle)) return;
    if (requestedAssignmentMatch?.label) return;
    if (!assignmentOptions.length) return;

    setForm((prev) => {
      if (!prev.assignmentTitle) return prev;
      return {
        ...prev,
        assignmentTitle: "",
        submissionText: "",
        confirmed: false,
      };
    });
  }, [assignmentOptions, form.assignmentTitle, requestedAssignmentMatch]);

  useEffect(() => {
    let refreshInFlight = false;
    let active = true;
    const loadDraftsAndSubmissions = async () => {
      if (refreshInFlight) return;
      if (!db || !user?.uid) {
        setRecentSubmissions([]);
        setPublishedReview(null);
        setLockedChapters(new Set());
        setLockInfoByChapterKey({});
        setDraftsByAssignment({});
        setSubmissionDataLoaded(true);
        return;
      }

      refreshInFlight = true;
      setSubmissionDataLoaded(false);
      setSubmissionsLoading(true);
      try {
        // Recent submissions
        const submissionsRef = collection(db, SUBMISSION_COLLECTION);
        // Fetch both windows before replacing state so an older selected
        // assignment never temporarily loses its reviewed score on return.
        const [submissionSnapshot, selectedSnapshot] = await Promise.all([
          getDocs(query(submissionsRef, where("studentId", "==", user.uid), orderBy("createdAt", "desc"), limit(25))),
          selectedCanonicalAssignmentKey
            ? getDocs(query(
                submissionsRef,
                where("studentId", "==", user.uid),
                where("canonicalAssignmentKey", "==", selectedCanonicalAssignmentKey),
                limit(50)
              ))
            : Promise.resolve({ docs: [] }),
        ]);
        if (!active) return;
        const submissionsById = new Map(submissionSnapshot.docs.map(entry => [entry.id, entry]));
        selectedSnapshot.docs.forEach(entry => submissionsById.set(entry.id, entry));

        setReassessments(Array.from(submissionsById.values()).map(entry => ({ ...(entry.data() || {}), id: entry.id })).filter(isVoidedReassessment));
        const entries = Array.from(submissionsById.values())
          .map((entry) => {
            const data = entry.data() || {};
            const computedAssignmentKey =
              data.assignmentKey ||
              data.canonicalAssignmentKey ||
              resolveAssignmentCanonicalKey({
                level: data.level || selectedSubmitLevel,
                assignmentId: data.assignmentId,
                assignmentTitle: data.assignmentTitle || data.title,
              });

            if (!data.assignmentKey && computedAssignmentKey) {
              setDoc(doc(db, SUBMISSION_COLLECTION, entry.id), { assignmentKey: computedAssignmentKey }, { merge: true }).catch(() => {});
            }

            return {
              id: entry.id,
              ...data,
              assignmentKey: computedAssignmentKey,
              canonicalAssignmentKey: computedAssignmentKey,
            };
          })
          .filter((entry) => {
            const entryLevel = normalizeLevel(entry.level || selectedSubmitLevel);
            if (isVoidedReassessment(entry)) return false;
            return entryLevel === "GENERAL" || accessibleSubmitLevels.includes(entryLevel);
          });
        // Published Results can contain a tutor mark even when the original
        // submission has not received its score. Never count score projections
        // as additional submission attempts. Only look up the signed-in profile's
        // student code, and only when this selected assignment has an attempt.
        const selectedKey = normalizeAssignmentIdentity(selectedCanonicalAssignmentKey);
        const selectedAttempts = entries.filter(entry =>
          selectedKey && [entry.assignmentKey, entry.canonicalAssignmentKey, entry.assignmentId, entry.assignment_id]
            .some(key => normalizeAssignmentIdentity(key) === selectedKey) &&
          (isSubmissionAttemptStatus(entry.status) || Number(entry.attemptNumber || entry.attempt || 0) > 0)
        );
        let reviewRows = [];
        const codes = [...new Set([studentCode, String(studentCode || "").toLowerCase(), String(studentCode || "").toUpperCase()].filter(Boolean))];
        if (codes.length && selectedAttempts.length && getLatestSubmissionScore(selectedAttempts) === null) {
          const scoresRef = collection(db, SCORE_COLLECTION);
          const responses = await Promise.allSettled(
            ["studentcode", "studentCode"].map(field =>
              getDocs(query(scoresRef, where(field, "in", codes)))
            )
          );
          if (!active) return;
          const byId = new Map();
          responses.forEach(response => {
            if (response.status !== "fulfilled") return;
            response.value.docs.forEach(snapshot => {
              const row = snapshot.data() || {};
              const ownerCode = String(row.studentCode || row.studentcode || "").trim().toLowerCase();
              if (ownerCode && codes.some(code => String(code).trim().toLowerCase() === ownerCode)) {
                byId.set(snapshot.id, row);
              }
            });
          });
          reviewRows = [...byId.values()];
        }
        setPublishedReview({ uid: user.uid, assignmentKey: selectedKey, rows: reviewRows });
        setRecentSubmissions(entries);

        // Locks
        const lockRef = collection(db, LOCK_COLLECTION);
        const lockSnapshot = await getDocs(query(lockRef, where("studentId", "==", user.uid)));
        if (!active) return;

        const locked = new Set();
        const lockMeta = {};

        lockSnapshot.docs.forEach((docSnap) => {
          const data = docSnap.data();
          if (!levelMatches(data.level, selectedSubmitLevel)) return;

          const chapterKey =
            data.chapterKey ||
            buildChapterKey(data.assignmentTitle) ||
            (data.chapter ? `day-${data.chapter}` : null);

          if (chapterKey) {
            locked.add(chapterKey);
            lockMeta[chapterKey] = {
              assignmentTitle: data.assignmentTitle || "",
              lockedAt: data.lockedAt || data.createdAt || null,
            };
          }
        });

        setLockedChapters(locked);
        setLockInfoByChapterKey(lockMeta);

        // Drafts
        const draftsRef = collection(db, DRAFT_COLLECTION);
        const draftSnapshot = await getDocs(
          query(draftsRef, where("studentId", "==", user.uid), orderBy("updatedAt", "desc"), limit(30))
        );

        if (!active) return;
        const latestDrafts = {};
        draftSnapshot.docs.forEach((docSnap) => {
          const data = docSnap.data();
          const computedAssignmentKey =
            data.assignmentKey ||
            data.canonicalAssignmentKey ||
            resolveAssignmentCanonicalKey({
              level: data.level || selectedSubmitLevel,
              assignmentId: data.assignmentId,
              assignmentTitle: data.assignmentTitle || data.title,
            });
          if (!levelMatches(data.level, selectedSubmitLevel)) return;

          if (!data.assignmentKey && computedAssignmentKey) {
            setDoc(doc(db, DRAFT_COLLECTION, docSnap.id), { assignmentKey: computedAssignmentKey }, { merge: true }).catch(() => {});
          }

          const assignmentKey = data.assignmentTitle || data.title || assignmentOptions[0];
          if (!latestDrafts[assignmentKey]) {
            latestDrafts[assignmentKey] = {
              id: docSnap.id,
              ...data,
              assignmentKey: computedAssignmentKey,
              canonicalAssignmentKey: computedAssignmentKey,
            };
          }
        });
        setDraftsByAssignment(latestDrafts);
      } catch (error) {
        if (!active) return;
        console.error("Failed to load submissions", error);
        setStatus((prev) => ({ ...prev, error: "Could not load your previous submissions." }));
      } finally {
        refreshInFlight = false;
        if (active) {
          setSubmissionsLoading(false);
          setSubmissionDataLoaded(true);
        }
      }
    };

    // Recheck teacher unlocks and new marks when returning to the workbook.
    // Avoid polling; focus and visibility events share one in-flight request.
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") loadDraftsAndSubmissions();
    };
    loadDraftsAndSubmissions();
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      active = false;
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [accessibleSubmitLevels, assignmentOptions, buildChapterKey, selectedCanonicalAssignmentKey, selectedSubmitLevel, studentCode, user?.uid]);

  // When assignment changes, pull draft text (if any) into editor.
  useEffect(() => {
    const currentAssignment = form.assignmentTitle;
    const draft = draftsByAssignment[currentAssignment];
    const assignmentChanged = lastAssignmentRef.current !== currentAssignment;
    lastAssignmentRef.current = currentAssignment;

    if (assignmentChanged) {
      setForm((prev) => ({
        ...prev,
        submissionText: draft?.submissionText || "",
        confirmed: false,
      }));
      setStatus((prev) => ({ ...prev, error: "", success: "" }));
      setCopyStatus("");
      setAutosaveStatus((prev) => ({ ...prev, state: "idle" }));
      const draftCanonicalKey = draft?.canonicalAssignmentKey || draft?.assignmentKey || "";
      const selectedKey = selectedCanonicalAssignmentKey || selectedAssignmentId || "";
      const hasValidResubmissionDraft =
        draft?.status === "resubmission_draft" &&
        draftCanonicalKey &&
        selectedKey &&
        normalizeAssignmentIdentity(draftCanonicalKey) === normalizeAssignmentIdentity(selectedKey);
      setResubmissionText(hasValidResubmissionDraft ? String(draft.resubmissionText || "") : "");
      setResubmissionImprovement(hasValidResubmissionDraft ? String(draft.resubmissionImprovement || "") : "");
      setResubmissionStatus({ loading: false, error: "", success: "" });
    }

  }, [
    draftsByAssignment,
    form.assignmentTitle,
    selectedAssignmentId,
    selectedCanonicalAssignmentKey,
  ]);

  // Locked state for currently selected assignment.
  const selectedChapterKey = useMemo(
    () => buildChapterKey(form.assignmentTitle),
    [buildChapterKey, form.assignmentTitle]
  );

  const selectedLockInfo = useMemo(
    () => (selectedChapterKey ? lockInfoByChapterKey[selectedChapterKey] : null),
    [lockInfoByChapterKey, selectedChapterKey]
  );

  const isSelectedLocked = Boolean(selectedChapterKey && lockedChapters.has(selectedChapterKey));

  const isSameSelectedAssignment = useCallback(
    (entry) =>
      doesEntryMatchSelectedAssignment({
        entry,
        selectedAssignmentId,
        selectedCanonicalAssignmentKey,
        selectedChapterKey,
        assignmentTitle: form.assignmentTitle,
        buildChapterKey,
        selectedLevel: selectedAssignmentLevel,
      }),
    [buildChapterKey, form.assignmentTitle, selectedAssignmentId, selectedAssignmentLevel, selectedCanonicalAssignmentKey, selectedChapterKey]
  );

  const selectedResubmissionCount = useMemo(() => {
    if (reassessments.some(isSameSelectedAssignment)) {
      // The earliest remaining valid attempt is the first official attempt,
      // even when its historical status is "resubmitted".
      const activeCount = recentSubmissions.filter(entry => isSameSelectedAssignment(entry) && !isVoidedReassessment(entry) &&
        (isSubmissionAttemptStatus(entry.status) || Number(entry.attemptNumber || entry.attempt || 0) > 0)).length;
      return Math.max(0, activeCount - 1);
    }
    return recentSubmissions.reduce((count, entry) => {
      if (safeLower(entry?.status) !== "resubmitted") return count;

      return isSameSelectedAssignment(entry) ? count + 1 : count;
    }, 0);
  }, [isSameSelectedAssignment, recentSubmissions, reassessments]);

  const selectedSubmissionAttemptCount = useMemo(() => {
    return recentSubmissions.reduce((count, entry) => {
      if (isVoidedReassessment(entry) || !isSameSelectedAssignment(entry)) return count;
      if (isSubmissionAttemptStatus(entry?.status) || Number(entry?.attempt || entry?.attemptNumber || 0) > 0) {
        return count + 1;
      }
      return count;
    }, 0);
  }, [isSameSelectedAssignment, recentSubmissions]);

  const latestSelectedAssignmentScore = useMemo(() => {
    const hasReassessment = reassessments.some(isSameSelectedAssignment);
    const submissionScore = hasReassessment ? null : getLatestSubmissionScore(recentSubmissions, isSameSelectedAssignment);
    if (submissionScore !== null) return submissionScore;

    const attempts = recentSubmissions.filter(entry => isSameSelectedAssignment(entry) &&
      (isSubmissionAttemptStatus(entry.status) || Number(entry.attemptNumber || entry.attempt || 0) > 0));
    if (!attempts.length) return null;
    const latestAttempt = attempts.slice().sort((a, b) =>
      (reassessments.some(isSameSelectedAssignment) ? 0 : Number(b.attemptNumber || b.attempt || 0) - Number(a.attemptNumber || a.attempt || 0)) ||
      ((toDateValue(b.resubmittedAt || b.submittedAt || b.createdAt)?.getTime() || 0) -
        (toDateValue(a.resubmittedAt || a.submittedAt || a.createdAt)?.getTime() || 0))
    )[0];
    if (hasReassessment) {
      const currentScore = getSubmissionScore(latestAttempt);
      if (currentScore !== null) return currentScore;
    }
    if (publishedReview?.uid !== user?.uid ||
        publishedReview?.assignmentKey !== normalizeAssignmentIdentity(selectedCanonicalAssignmentKey)) return null;
    const history = [...attempts, ...reassessments.filter(isSameSelectedAssignment)];
    const reviewedRows = publishedReview.rows.filter(row => {
      if (!isSameSelectedAssignment(row)) return false;
      return reviewMatchesAttempt(row, latestAttempt, history);
    }).map(row => ({
      ...row,
      score: row.score ?? row.finalScore ?? row.percentage ?? row.mark ?? row.grade,
      createdAt: row.createdAt || row.date,
      previousScore: null,
    }));
    // The server also refuses retries when a matching published mark is a pass.
    if (reviewedRows.some(row => (getSubmissionScore(row) ?? -1) >= PASS_THRESHOLD_SCORE)) {
      return Math.max(...reviewedRows.map(row => getSubmissionScore(row) ?? -1));
    }
    return getLatestSubmissionScore(reviewedRows);
  }, [isSameSelectedAssignment, recentSubmissions, publishedReview, selectedCanonicalAssignmentKey, user?.uid, reassessments]);

  const selectedAssignmentPassedFromSubmission = useMemo(() => {
    if (typeof latestSelectedAssignmentScore === "number") {
      return latestSelectedAssignmentScore >= PASS_THRESHOLD_SCORE;
    }

    // Reassessment status belongs to the current attempt, never an earlier review.
    if (reassessments.some(isSameSelectedAssignment)) {
      const latest = recentSubmissions.filter(entry => isSameSelectedAssignment(entry) && !isVoidedReassessment(entry))
        .sort((a,b) => (toDateValue(b.resubmittedAt || b.submittedAt || b.createdAt)?.getTime() || 0) -
          (toDateValue(a.resubmittedAt || a.submittedAt || a.createdAt)?.getTime() || 0))[0];
      return ["approved", "pass", "passed", "complete", "completed"].includes(safeLower(latest?.reviewStatus || latest?.result));
    }
    const latestReviewedEntry = recentSubmissions.find((entry) => {
      if (!isSameSelectedAssignment(entry)) return false;
      const normalizedStatus = safeLower(entry?.reviewStatus || entry?.result);
      return ["approved", "pass", "passed", "complete", "completed", "failed", "redo_required"].includes(normalizedStatus);
    });
    const normalizedStatus = safeLower(latestReviewedEntry?.reviewStatus || latestReviewedEntry?.result);
    return ["approved", "pass", "passed", "complete", "completed"].includes(normalizedStatus);
  }, [isSameSelectedAssignment, latestSelectedAssignmentScore, recentSubmissions, reassessments]);

  const rawSelectedScore = latestSelectedAssignmentScore;
  const {
    hasSelectedAssignmentScore,
    selectedAssignmentFailed,
    selectedAssignmentPassed: selectedAssignmentPassedByScore,
    isAwaitingSelectedAssignmentReview,
    canAccessResubmission,
  } = deriveResubmissionAccessState({ rawSelectedScore, isSelectedLocked });

  const remainingResubmissions = Math.max(
    0,
    Math.min(MAX_RESUBMISSION_TRIES - selectedResubmissionCount, MAX_TOTAL_SUBMISSION_ATTEMPTS - selectedSubmissionAttemptCount)
  );
  const resubmissionLimitReached = selectedSubmissionAttemptCount >= MAX_TOTAL_SUBMISSION_ATTEMPTS || remainingResubmissions === 0;
  const canShowResubmissionForm = canAccessResubmission;
  const resubmissionBadgeLabel = !isSelectedLocked
    ? "Not available"
    : isAwaitingSelectedAssignmentReview
    ? "Awaiting review"
    : selectedAssignmentPassedByScore
    ? "Not required"
    : selectedAssignmentFailed && resubmissionLimitReached
    ? "Limit reached"
    : selectedAssignmentFailed
    ? "Available"
    : "Not available";

  useEffect(() => {
    setConfirmationLocked(isSelectedLocked);
    if (isSelectedLocked) setForm((prev) => ({ ...prev, confirmed: true }));
  }, [isSelectedLocked]);

  useEffect(() => {
    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current);
      autosaveTimerRef.current = null;
    }

    if (isSelectedLocked || status.loading) return;

    const trimmedText = form.submissionText.trim();
    if (!trimmedText) return;

    const lastAutosaved = lastAutosavedRef.current;
    if (
      lastAutosaved.assignmentTitle === form.assignmentTitle &&
      lastAutosaved.submissionText === trimmedText
    ) {
      return;
    }

    setAutosaveStatus((prev) => ({ ...prev, state: "saving" }));
    autosaveTimerRef.current = setTimeout(async () => {
      try {
        const saved = await persistSubmission({ statusLabel: "draft" });
        if (saved.ok) {
          const nowLocal = new Date();
          lastAutosavedRef.current = { assignmentTitle: form.assignmentTitle, submissionText: trimmedText };
          setAutosaveStatus({ state: "saved", savedAt: nowLocal });
        } else {
          setAutosaveStatus((prev) => ({ ...prev, state: "idle" }));
        }
      } catch (error) {
        console.error("Autosave failed", error);
        setAutosaveStatus((prev) => ({ ...prev, state: "idle" }));
      }
    }, 900);

    return () => {
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    };
  }, [form.assignmentTitle, form.submissionText, isSelectedLocked, persistSubmission, status.loading]);

  // Preview for selected assignment:
  const selectedPreview = useMemo(() => {
    if (preview && isSameSelectedAssignment(preview)) return preview;

    const match = recentSubmissions.find((entry) => isSameSelectedAssignment(entry));

    if (!match?.submissionText) return null;

    return {
      assignmentTitle: match.assignmentTitle || match.title || form.assignmentTitle,
      submissionText: match.submissionText,
      createdAt: match.createdAt || match.updatedAt || null,
      assignmentId: match.assignmentId || match.assignment_id || null,
      canonicalAssignmentKey: match.canonicalAssignmentKey || match.assignmentKey || null,
      chapterKey: match.chapterKey || buildChapterKey(match.assignmentTitle || match.title || ""),
    };
  }, [buildChapterKey, form.assignmentTitle, isSameSelectedAssignment, preview, recentSubmissions]);

  const mergedProgressByTitle = useMemo(() => {
    const curriculumEntries = assignmentOptions.map((label) => ({
      level: selectedSubmitLevel,
      assignmentId: buildAssignmentId(label),
      title: label,
      assignmentDay: deriveAssignmentDay(label),
      assignment: true,
    }));

    const firestoreDrafts = Object.entries(draftsByAssignment || {}).map(([title, draft]) => ({
      ...(draft || {}),
      level: draft?.level || selectedSubmitLevel,
      assignmentTitle: title,
      assignmentId: buildAssignmentId(title),
    }));

    const firestoreSubmissions = (recentSubmissions || []).map((entry) => ({
      ...entry,
      level: entry.level || selectedSubmitLevel,
      assignmentId: entry.assignmentId || entry.assignment_id || entry.assignmentKey || buildAssignmentId(entry.assignmentTitle || entry.title),
    }));

    const merged = mergeAssignmentProgress({
      curriculumEntries,
      firestoreDrafts,
      firestoreSubmissions,
      sheetResults: firestoreSubmissions,
      studentCode,
    });

    return merged.reduce((acc, entry) => {
      const title = curriculumEntries.find((item) => item.assignmentId && item.assignmentId === entry.assignmentId)?.title;
      if (title) acc[title] = entry;
      return acc;
    }, {});
  }, [assignmentOptions, buildAssignmentId, deriveAssignmentDay, draftsByAssignment, recentSubmissions, selectedSubmitLevel, studentCode]);

  const maxUnlockedDay = useMemo(() => {
    const availableDays = recentSubmissions
      .filter((entry) => entry?.assignment && levelMatches(entry?.level, selectedSubmitLevel))
      .map((entry) => Number(entry?.chapter))
      .filter((value) => Number.isFinite(value) && value >= 0);
    if (!availableDays.length) return Number.POSITIVE_INFINITY;
    return Math.max(1, ...availableDays) + 1;
  }, [recentSubmissions, selectedSubmitLevel]);

  const decoratedAssignmentOptions = useMemo(() => {
    return assignmentOptions.map((opt) => {
      const key = buildChapterKey(opt);
      const optionAssignmentId = buildAssignmentId(opt);
      const dayNumber = deriveAssignmentDay(opt);
      const isDayZero = dayNumber === 0;
      const isNotYetAvailable =
        Number.isFinite(dayNumber) && Number.isFinite(maxUnlockedDay) && dayNumber > maxUnlockedDay;

      const hasSubmission = recentSubmissions.some((entry) => {
        const statusLabel = safeLower(entry?.status);
        if (!["submitted", "resubmitted"].includes(statusLabel)) return false;

        const entryAssignmentId = entry?.assignmentId || entry?.assignment_id || entry?.assignmentKey || null;
        if (optionAssignmentId && entryAssignmentId) {
          return normalizeAssignmentIdentity(optionAssignmentId) === normalizeAssignmentIdentity(entryAssignmentId);
        }

        const entryChapterKey = entry?.chapterKey || buildChapterKey(entry?.assignmentTitle || entry?.title || "");
        if (key && entryChapterKey) return key === entryChapterKey;

        return safeLower(entry?.assignmentTitle || entry?.title) === safeLower(opt);
      });

      const progress = mergedProgressByTitle[opt] || null;
      const submitted = Boolean((key && lockedChapters.has(key)) || hasSubmission || progress?.submitted);
      const hasDraft = Boolean(progress?.hasDraft || String(draftsByAssignment?.[opt]?.submissionText || "").trim());

      let stateLabel = isGerman ? "Nicht gestartet" : "Not started";
      if (progress?.status === "passed") stateLabel = isGerman ? "Bestanden" : "Passed";
      else if (progress?.status === "failed") stateLabel = isGerman ? "Wiederholen" : "Failed";
      else if (progress?.status === "submitted") stateLabel = isGerman ? "Eingereicht" : "Submitted";
      else if (hasDraft || progress?.status === "in_progress") stateLabel = isGerman ? "In Bearbeitung" : "In progress";
      if (isNotYetAvailable) stateLabel = isGerman ? "Gesperrt (noch nicht verfügbar)" : "Locked (not yet available)";

      return {
        label: `${opt} — ${stateLabel}`,
        value: opt,
        submitted,
        hasDraft,
        isDayZero,
        isNotYetAvailable,
        disabled: isNotYetAvailable,
      };
    });
  }, [
    assignmentOptions,
    buildAssignmentId,
    buildChapterKey,
    deriveAssignmentDay,
    draftsByAssignment,
    isGerman,
    lockedChapters,
    maxUnlockedDay,
    recentSubmissions,
    mergedProgressByTitle,
  ]);

  const selectedAssignmentPassedFromProgress = useMemo(() => {
    if (!form.assignmentTitle) return false;
    const progress = mergedProgressByTitle[form.assignmentTitle];
    if (!progress) return false;
    if (progress.status === "passed") return true;

    const score = toNumericScore(progress.score ?? progress.finalScore ?? progress.mark ?? progress.grade);
    return typeof score === "number" && score >= PASS_THRESHOLD_SCORE;
  }, [form.assignmentTitle, mergedProgressByTitle]);

  const selectedAssignmentPassed =
    selectedAssignmentPassedByScore || selectedAssignmentPassedFromSubmission || selectedAssignmentPassedFromProgress;

  const assignmentProgressSnapshot = useMemo(() => {
    const total = decoratedAssignmentOptions.length;
    if (!total) return { submittedCount: 0, remainingPercent: 100 };

    const submittedCount = decoratedAssignmentOptions.reduce(
      (count, option) => (option.submitted ? count + 1 : count),
      0
    );
    const remainingPercent = Math.max(0, Math.round(((total - submittedCount) / total) * 100));
    return { submittedCount, remainingPercent };
  }, [decoratedAssignmentOptions]);


  const dynamicMaxSubmissionCharacters = useMemo(() => {
    const baseLimit = getBaseMaxByLevel(selectedAssignmentLevel);
    const previousLength = (selectedPreview?.submissionText || "").trim().length;
    const expectedLimit = previousLength > 0 ? Math.ceil(previousLength * 1.6) : baseLimit;
    const bounded = Math.min(ABSOLUTE_MAX_SUBMISSION_CHARACTERS, Math.max(baseLimit, expectedLimit));
    return Math.max(MIN_SUBMISSION_CHARACTERS + 200, bounded);
  }, [selectedAssignmentLevel, selectedPreview?.submissionText]);

  const isFamilyResubmission = normalizeAssignmentIdentity(selectedCanonicalAssignmentKey || selectedAssignmentId) === "a1-3";
  const selectedDraft = useMemo(() => draftsByAssignment[form.assignmentTitle], [draftsByAssignment, form.assignmentTitle]);
  const hasDraftForSelection = Boolean(selectedDraft?.submissionText);
  const familyPreviousAttempt = useMemo(() => isFamilyResubmission ? recentSubmissions.filter(entry=>isSameSelectedAssignment(entry)&&isSubmissionAttemptStatus(entry.status)).slice().sort((a,b)=>(Number(b.attemptNumber||b.attempt||0)-Number(a.attemptNumber||a.attempt||0))||((toDateValue(b.resubmittedAt||b.submittedAt||b.createdAt)?.getTime()||0)-(toDateValue(a.resubmittedAt||a.submittedAt||a.createdAt)?.getTime()||0)))[0] : null,[isFamilyResubmission,recentSubmissions,isSameSelectedAssignment]);
  const familyPriorRecording=getFamilyRecording(familyPreviousAttempt);
  const familyAttemptId=familyPreviousAttempt?.id||"";
  const familyRecording=familyRetry?.attemptId===familyAttemptId?familyRetry.recording:familyPriorRecording;
  const familyFreshRecording=Boolean(familyRecording?.audioUrl&&familyRecording.audioUrl!==familyPriorRecording?.audioUrl);
  useEffect(()=>{
    if(!isFamilyResubmission||!canShowResubmissionForm||!familyAttemptId){familyRetrySeedRef.current="";return;}
    const seedKey=[user?.uid,familyAttemptId].join(":");
    if(familyRetrySeedRef.current===seedKey)return;
    familyRetrySeedRef.current=seedKey;
    const draft=selectedDraft?.status==="resubmission_draft"&&selectedDraft?.familyRetryAttemptId===familyAttemptId?selectedDraft:null;
    const text=draft?.resubmissionText||familyPreviousAttempt?.submissionText||familyPreviousAttempt?.answer||"";
    setResubmissionText(text);
    setResubmissionImprovement(draft?.resubmissionImprovement||"");
    setFamilyRetry({attemptId:familyAttemptId,recording:draft?.familyRetryRecording||getFamilyRecording(familyPreviousAttempt)});
  },[isFamilyResubmission,canShowResubmissionForm,familyAttemptId,familyPreviousAttempt,selectedDraft,user?.uid]);
  const saveFamilyRetryRecording=(recording)=>{
    const next=replaceFamilyTranscript(resubmissionText||familyPreviousAttempt?.submissionText,recording.transcript);
    if(!next){setResubmissionStatus({loading:false,error:"Keep the TEIL 1, TEIL 2 and TEIL 3 headings before saving your recording.",success:""});return;}
    setFamilyRetry({attemptId:familyAttemptId,recording});
    setResubmissionText(next);
  };

  const latestSubmissionActionAt = useMemo(() => {
    const latest = recentSubmissions.reduce((acc, item) => {
      // A submission for another assignment must never block this assignment.
      // The 10-minute cooldown only protects repeat attempts for the selected task.
      if (!isSameSelectedAssignment(item)) return acc;

      const statusLabel = safeLower(item?.status);
      if (!["submitted", "resubmitted"].includes(statusLabel)) return acc;

      const itemDate = toDateValue(item.resubmittedAt || item.submittedAt || item.createdAt || item.updatedAt);
      if (!itemDate) return acc;
      if (!acc || itemDate > acc) return itemDate;
      return acc;
    }, null);

    return latest;
  }, [isSameSelectedAssignment, recentSubmissions]);

  const cooldownDeadlinesRef = useRef(new Map());
  const nextAllowedSubmissionAt = useMemo(() => {
    const deadline = resolveSubmissionCooldownDeadline({
      submittedAtMs: latestSubmissionActionAt?.getTime(),
      assignmentKey: selectedCanonicalAssignmentKey || form.assignmentTitle,
      deadlines: cooldownDeadlinesRef.current,
    });
    return deadline === null ? null : new Date(deadline);
  }, [latestSubmissionActionAt, selectedCanonicalAssignmentKey, form.assignmentTitle]);

  const submissionCooldownRemainingMs = useMemo(() => {
    if (!nextAllowedSubmissionAt) return 0;
    return Math.max(0, nextAllowedSubmissionAt.getTime() - cooldownNow);
  }, [cooldownNow, nextAllowedSubmissionAt]);

  const submissionCooldownLabel = useMemo(() => {
    if (!submissionCooldownRemainingMs) return "";
    return formatCooldownDuration(submissionCooldownRemainingMs);
  }, [submissionCooldownRemainingMs]);

  useEffect(() => {
    const timer = window.setInterval(() => setCooldownNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const cooldownWasActiveRef = useRef(false);

  useEffect(() => {
    const wasActive = cooldownWasActiveRef.current;
    cooldownWasActiveRef.current = submissionCooldownRemainingMs > 0;
    if (!wasActive || submissionCooldownRemainingMs > 0 || !db || !user?.uid) return;

    const refreshAfterCooldown = async () => {
      try {
        const submissionsRef = collection(db, SUBMISSION_COLLECTION);
        const snapshot = await getDocs(
          query(submissionsRef, where("studentId", "==", user.uid), orderBy("createdAt", "desc"), limit(25))
        );
        setRecentSubmissions(
          snapshot.docs
            .map((entry) => ({ id: entry.id, ...entry.data() }))
            .filter((entry) => {
              const entryLevel = normalizeLevel(entry.level || selectedSubmitLevel);
              return entryLevel === "GENERAL" || accessibleSubmitLevels.includes(entryLevel);
            })
        );
        setStatus((prev) => (prev.error ? prev : { ...prev, success: "You can now resubmit this assignment." }));
      } catch (error) {
        console.error("Failed to refresh submissions after cooldown", error);
      }
    };

    refreshAfterCooldown();
  }, [accessibleSubmitLevels, selectedSubmitLevel, submissionCooldownRemainingMs, user?.uid]);

  const handleSubmitLevelChange = (event) => {
    const nextLevel = normalizeCourseLevel(event.target.value);
    if (!accessibleSubmitLevels.includes(nextLevel)) return;

    setSelectedSubmitLevel(nextLevel);
    setHasManualSubmitLevelSelection(true);
    setAssignmentSelectionUnlocked(true);
    setForm((prev) => ({
      ...prev,
      assignmentTitle: "",
      submissionText: "",
      confirmed: false,
    }));
    setStatus((prev) => ({ ...prev, error: "", success: "" }));
    setCopyStatus("");
    setConfirmationLocked(false);
    setPreview(null);
    lastAssignmentRef.current = "";
  };

  const syncTextFieldValue = useCallback((field, value) => {
    setForm((prev) => (prev[field] === value ? prev : { ...prev, [field]: value }));
  }, []);

  const handleChange = (field) => (event) => {
    const value = field === "confirmed" ? event.target.checked : event.target.value;

    if (field === "assignmentTitle") {
      setAssignmentSelectionUnlocked(true);
      const draft = draftsByAssignment[value];
      lastAssignmentRef.current = value;
      setForm((prev) => ({
        ...prev,
        assignmentTitle: value,
        submissionText: draft?.submissionText || "",
        confirmed: false,
      }));
      setStatus((prev) => ({ ...prev, error: "", success: "" }));
      setCopyStatus("");
      return;
    }

    if (field === "submissionText" || field === "resubmissionText" || field === "resubmissionImprovement") {
      syncTextFieldValue(field, value);
      return;
    }

    setForm((prev) => ({ ...prev, [field]: value }));
    if (field === "confirmed") setStatus((prev) => ({ ...prev, error: "" }));
  };

  const insertCharacterAtCursor = useCallback((character, inputRef, applyValue) => {
    const inputElement = inputRef.current;
    const start = inputElement && typeof inputElement.selectionStart === "number" ? inputElement.selectionStart : null;
    const end = inputElement && typeof inputElement.selectionEnd === "number" ? inputElement.selectionEnd : null;

    applyValue((currentValue) => {
      const text = String(currentValue || "");
      if (start === null || end === null) return `${text}${character}`;
      return `${text.slice(0, start)}${character}${text.slice(end)}`;
    });

    window.requestAnimationFrame(() => {
      if (!inputElement) return;
      const cursorPosition = (start === null || end === null ? inputElement.value.length : Math.max(start, end)) + character.length;
      inputElement.focus();
      inputElement.setSelectionRange(cursorPosition, cursorPosition);
    });
  }, []);

  const insertSubmissionCharacter = useCallback((character) => {
    insertCharacterAtCursor(character, submissionTextRef, (buildNextValue) => {
      setForm((previousForm) => ({
        ...previousForm,
        submissionText: buildNextValue(previousForm?.submissionText),
      }));
    });
  }, [insertCharacterAtCursor]);

  const insertResubmissionCharacter = useCallback((character) => {
    insertCharacterAtCursor(character, resubmissionTextRef, (buildNextValue) => {
      setResubmissionText((currentValue) => buildNextValue(currentValue));
    });
  }, [insertCharacterAtCursor]);

  const insertImprovementCharacter = useCallback((character) => {
    insertCharacterAtCursor(character, resubmissionImprovementRef, (buildNextValue) => {
      setResubmissionImprovement((currentValue) => buildNextValue(currentValue));
    });
  }, [insertCharacterAtCursor]);

  const hasSelectedAssignment = Boolean(form.assignmentTitle);
  const selectedDayNumber = selectedAssignmentDay;
  const isOrientationDay = hasSelectedAssignment && selectedDayNumber === 0;
  const selectedOptionMeta = useMemo(
    () => decoratedAssignmentOptions.find((option) => option.value === form.assignmentTitle) || null,
    [decoratedAssignmentOptions, form.assignmentTitle]
  );
  const selectedAssignmentEligibility = useMemo(() => {
    if (!hasSelectedAssignment) {
      return {
        submittable: false,
        reason: isGerman ? "Bitte Aufgabe auswählen" : "Select an assignment first",
      };
    }
    if (!isDayWithinSubmissionWindow(selectedAssignmentLevel, selectedDayNumber)) {
      return {
        submittable: false,
        reason: isGerman ? "Außerhalb des Aufgabenzeitraums" : "Outside assignment window",
      };
    }
    if (selectedOptionMeta?.isDayZero) {
      return {
        submittable: false,
        reason: isGerman ? "Nur Selbstübung" : "Self-practice only",
      };
    }
    if (selectedOptionMeta?.isNotYetAvailable) {
      return {
        submittable: false,
        reason: isGerman ? "Noch nicht verfügbar" : "Locked",
      };
    }
    if (isSelectedLocked) {
      return {
        submittable: false,
        reason: isGerman ? "Bereits eingereicht" : "Already submitted",
      };
    }
    return { submittable: true, reason: isGerman ? "Bereit" : "Ready to submit" };
  }, [hasSelectedAssignment, isGerman, isSelectedLocked, selectedAssignmentLevel, selectedDayNumber, selectedOptionMeta]);
  const assignmentInfo = useMemo(() => {
    const parts = [form.assignmentTitle || "Assignment"];
    if (selectedDayNumber || selectedDayNumber === 0) parts.push(`Day ${selectedDayNumber}`);
    if (selectedAssignmentChapter) parts.push(`Chapter ${selectedAssignmentChapter}`);
    if (selectedCanonicalAssignmentKey) parts.push(selectedCanonicalAssignmentKey);
    return parts.join(" • ");
  }, [form.assignmentTitle, selectedAssignmentChapter, selectedCanonicalAssignmentKey, selectedDayNumber]);

  const hasMatchingRecentSubmission = useCallback(
    (submissionText, { includeResubmitted = true } = {}) => {
      const currentChapterKey = buildChapterKey(form.assignmentTitle);
      const fingerprint = buildSubmissionFingerprint({
        assignmentTitle: form.assignmentTitle,
        chapterKey: currentChapterKey,
        submissionText,
      });

      return recentSubmissions.some((entry) => {
        if (!levelMatches(entry?.level, selectedAssignmentLevel)) return false;

        const statusLabel = safeLower(entry?.status);
        if (statusLabel !== "submitted" && (!includeResubmitted || statusLabel !== "resubmitted")) return false;

        const entryFingerprint = entry?.submissionFingerprint
          || buildSubmissionFingerprint({
            assignmentTitle: entry?.assignmentTitle || entry?.title,
            chapterKey: entry?.chapterKey || buildChapterKey(entry?.assignmentTitle || entry?.title),
            submissionText: entry?.submissionText,
          });

        return entryFingerprint === fingerprint;
      });
    },
    [buildChapterKey, form.assignmentTitle, recentSubmissions, selectedAssignmentLevel]
  );

  const handleSubmit = async (event) => {
    event.preventDefault();
    setStatus({ loading: true, error: "", success: "" });
    if (!canSubmitSelected()) { setStatus({ loading: false, error: "Course submission access is restricted.", success: "" }); return; }

    if (!form.assignmentTitle || !form.submissionText.trim()) {
      setStatus({ loading: false, error: "Please select an assignment and enter your text.", success: "" });
      return;
    }

    if (!timedSubmitAfterExpiry && ["A2", "B1"].includes(selectedAssignmentLevel)) {
      const sectionCheck = validateA2B1WorkbookSubmissionSections({
        level: selectedAssignmentLevel,
        day: workbookSubmissionContext.locked ? workbookSubmissionContext.day : selectedAssignmentDay,
        text: form.submissionText,
      });
      if (!sectionCheck.ok) {
        setStatus({ loading: false, error: sectionCheck.message, success: "" });
        return;
      }
    }

    if (!timedWorkbookSubmission && form.submissionText.trim().length < MIN_SUBMISSION_CHARACTERS) {
      setStatus({
        loading: false,
        error: `Please add a fuller response (${MIN_SUBMISSION_CHARACTERS}+ characters) before submitting.`,
        success: "",
      });
      return;
    }

    const submissionWordCount = countWords(form.submissionText);
    if (!timedWorkbookSubmission && submissionWordCount < minimumSubmissionWords) {
      setStatus({
        loading: false,
        error: buildAssignmentSubmissionWordError({
          wordCount: submissionWordCount,
          minimumWords: minimumSubmissionWords,
          level: selectedAssignmentLevel,
          chapter: selectedAssignmentChapter,
        }),
        success: "",
      });
      return;
    }

    if (form.submissionText.trim().length > dynamicMaxSubmissionCharacters) {
      setStatus({
        loading: false,
        error: `Your response is too long for this task (${formatCharacterCount(dynamicMaxSubmissionCharacters)} characters max for now).`,
        success: "",
      });
      return;
    }

    if (hasMatchingRecentSubmission(form.submissionText, { includeResubmitted: true })) {
      setStatus({
        loading: false,
        error: "Duplicate submission detected for this assignment. Please edit your text before submitting again.",
        success: "",
      });
      return;
    }

    if (isOrientationDay) {
      setStatus({
        loading: false,
        error: "Day 0 is orientation only. Please select another day to submit an assignment.",
        success: "",
      });
      return;
    }

    if (!form.confirmed && !timedSubmitAfterExpiry) {
      setStatus({ loading: false, error: "Please confirm that you are submitting the correct task.", success: "" });
      return;
    }

    if (submissionCooldownRemainingMs > 0 && !timedSubmitAfterExpiry) {
      setStatus({
        loading: false,
        error: `Your previous submission was received. You can submit another version in ${submissionCooldownLabel}.`,
        success: "",
      });
      return;
    }

    try {
      const saved = await persistSubmission({ statusLabel: "submitted" });

      if (!saved.ok && saved.reason === "locked") {
        setStatus({
          loading: false,
          error: "This assignment is already submitted (locked). If you need changes, use the resubmission request for THIS assignment.",
          success: "",
        });
        return;
      }

      if (!saved.ok) {
        setStatus({ loading: false, error: "Could not submit. Please try again.", success: "" });
        return;
      }

      const remainingPercentCopy = assignmentProgressSnapshot.remainingPercent;
      setStatus({
        loading: false,
        error: "",
        success: `Great effort! Your submission is saved. Your result will be sent to your email and added to the Results tab. You have ${remainingPercentCopy}% remaining — keep going.`,
      });
      triggerInteractionFeedback({
        sound: "success",
        toastMessage: `Submission saved. Results will be emailed and posted in Results. ${remainingPercentCopy}% remaining.`,
        toastVariant: "success",
        showToast,
        notificationTitle: "Assignment submitted",
        notificationBody: "Great effort — your result will be emailed and shown in Results.",
        notificationTag: "submission-success",
        vibratePattern: [70, 40, 100],
      });
      setBadgeRefreshToken((prev) => prev + 1);
      if (timedAssignment?.enabled) timedAssignment.onSubmissionVerified?.();

      // Clear editor after submission (preview remains available below)
      setForm((prev) => ({ ...prev, submissionText: "", confirmed: true }));

      // Refresh list
      if (user?.uid) {
        try {
        const submissionsRef = collection(db, SUBMISSION_COLLECTION);
        const snapshot = await getDocs(
          query(submissionsRef, where("studentId", "==", user.uid), orderBy("createdAt", "desc"), limit(25))
        );
        setRecentSubmissions(
          snapshot.docs
            .map((entry) => ({ id: entry.id, ...entry.data() }))
            .filter((entry) => {
              const entryLevel = normalizeLevel(entry.level || selectedSubmitLevel);
              return entryLevel === "GENERAL" || accessibleSubmitLevels.includes(entryLevel);
            })
        );
        } catch (refreshError) {
          // The submission and lock are already committed. A missing query
          // index or temporary network failure must never turn success into
          // a misleading "could not submit" message.
          console.warn("Submission saved, but recent-submissions refresh failed", refreshError);
        }
      }
    } catch (error) {
      console.error("Failed to save submission", error);
      const aiAgreementRequired = isAiSubmissionConsentRequired(error);
      setStatus({
        loading: false,
        error: aiAgreementRequired ? AI_SUBMISSION_CONSENT_NOTICE : getSubmissionSaveError(error),
        aiAgreementRequired,
        success: "",
      });
    }
  };

  useEffect(() => {
    const timedAutoSubmit = Boolean(
      timedAssignment?.enabled &&
      timedAssignment?.timedAutoSubmit &&
      isWorkbookSubmissionContext
    );

    if (!timedAutoSubmit) {
      timedAutoSubmitStartedRef.current = false;
      timedAutoSubmitRetryCountRef.current = 0;
      if (timedAutoSubmitRetryTimerRef.current) {
        window.clearTimeout(timedAutoSubmitRetryTimerRef.current);
        timedAutoSubmitRetryTimerRef.current = null;
      }
      setTimedAutoSubmitCheck(0);
      return undefined;
    }

    if (
      timedAutoSubmitStartedRef.current ||
      !submissionDataLoaded ||
      submissionsLoading ||
      status.loading ||
      !form.assignmentTitle ||
      isOrientationDay
    ) {
      return undefined;
    }

    if (isSelectedLocked) {
      timedAutoSubmitStartedRef.current = true;
      timedAssignment.onSubmissionVerified?.();
      return undefined;
    }

    if (autosaveStatus.state === "saving" || (hasDraftForSelection && !form.submissionText.trim())) {
      const timer = window.setTimeout(() => setTimedAutoSubmitCheck((value) => value + 1), 150);
      return () => window.clearTimeout(timer);
    }

    const submissionText = form.submissionText.trim();
    if (!submissionText) {
      if (timedAutoSubmitCheck < 40) {
        const timer = window.setTimeout(() => setTimedAutoSubmitCheck((value) => value + 1), 150);
        return () => window.clearTimeout(timer);
      }

      timedAutoSubmitStartedRef.current = true;
      const message = "Time is up. Falowen could not find a saved answer to submit automatically.";
      setStatus({ loading: false, error: message, success: "" });
      timedAssignment.onSubmissionError?.(message);
      return undefined;
    }

    timedAutoSubmitStartedRef.current = true;

    const submitSavedTimedWork = async () => {
      setStatus({ loading: true, error: "", success: "" });

      try {
        const draftSaved = await persistSubmission({ statusLabel: "draft" });
        if (!draftSaved.ok) throw new Error("The latest draft could not be saved.");

        const saved = await persistSubmission({ statusLabel: "submitted" });

        if (!saved.ok && saved.reason === "locked") {
          setStatus({ loading: false, error: "", success: "Timed assignment was already submitted." });
          timedAssignment.onSubmissionVerified?.();
          return;
        }

        if (!saved.ok) throw new Error("The timed assignment could not be submitted.");

        timedAutoSubmitRetryCountRef.current = 0;
        setStatus({
          loading: false,
          error: "",
          success: "Time is up. Falowen submitted your latest saved answers automatically.",
        });
        triggerInteractionFeedback({
          sound: "success",
          toastMessage: "Timed assignment submitted automatically.",
          toastVariant: "success",
          showToast,
          notificationTitle: "Timed assignment submitted",
          notificationBody: "Falowen submitted your latest saved answers when the timer reached 00:00.",
          notificationTag: `timed-assignment-${selectedCanonicalAssignmentKey || selectedAssignmentId || "submission"}`,
          vibratePattern: [70, 40, 100],
        });
        setBadgeRefreshToken((prev) => prev + 1);
        setForm((prev) => ({ ...prev, submissionText: "", confirmed: true }));
        timedAssignment.onSubmissionVerified?.();
      } catch (error) {
        console.error("Timed automatic submission failed", error);
        if (isAiSubmissionConsentRequired(error)) {
          // Automatic retries cannot change consent; keep the saved answer
          // available for the learner's explicit retry after accepting.
          setStatus({ loading: false, error: AI_SUBMISSION_CONSENT_NOTICE, aiAgreementRequired: true, success: "" });
          timedAssignment.onSubmissionError?.(AI_SUBMISSION_CONSENT_NOTICE);
          return;
        }
        const delays = [2000, 5000, 12000];
        const attempt = timedAutoSubmitRetryCountRef.current;
        const willRetry = attempt < delays.length;
        const message = willRetry
          ? "Time is up. Falowen is retrying your submission. Your draft is preserved; you may also press Submit assignment."
          : "Time is up, but automatic submission could not finish. Your draft is preserved; press Submit assignment to retry.";
        setStatus({ loading: false, error: message, success: "" });
        timedAssignment.onSubmissionError?.(message);
        if (willRetry) {
          timedAutoSubmitRetryCountRef.current += 1;
          timedAutoSubmitRetryTimerRef.current = window.setTimeout(() => {
            timedAutoSubmitRetryTimerRef.current = null;
            timedAutoSubmitStartedRef.current = false;
            setTimedAutoSubmitCheck((value) => value + 1);
          }, delays[attempt]);
        }
      }
    };

    submitSavedTimedWork();
    return undefined;
  }, [
    autosaveStatus.state,
    form.assignmentTitle,
    form.submissionText,
    hasDraftForSelection,
    isOrientationDay,
    isSelectedLocked,
    isWorkbookSubmissionContext,
    persistSubmission,
    selectedAssignmentId,
    selectedCanonicalAssignmentKey,
    showToast,
    status.loading,
    submissionDataLoaded,
    submissionsLoading,
    timedAssignment,
    timedAutoSubmitCheck,
  ]);

  const handleSaveDraft = async () => {
    setStatus({ loading: true, error: "", success: "" });

    try {
      const saved = await persistSubmission({ statusLabel: "draft" });
      if (!saved.ok) {
        setStatus({ loading: false, error: "Add your text before saving a draft.", success: "" });
        return;
      }
      setStatus({ loading: false, error: "", success: "Draft saved. You can keep editing before submitting." });
      triggerInteractionFeedback({
        sound: "info",
        toastMessage: "Draft saved.",
        toastVariant: "info",
        showToast,
      });
    } catch (error) {
      console.error("Failed to save draft", error);
      setStatus({ loading: false, error: getSubmissionSaveError(error, "draft"), success: "" });
    }
  };

  const handleSaveResubmissionDraft = async () => {
    if (!canSubmitSelected()) { setResubmissionStatus({ loading: false, error: "Course submission access is restricted.", success: "" }); return; }
    setResubmissionStatus({ loading: true, error: "", success: "" });

    const correctedText = resubmissionText.trim();
    const trimmedImprovement = resubmissionImprovement.trim();

    if (!db || !user?.uid || !form.assignmentTitle) {
      setResubmissionStatus({ loading: false, error: "Could not save your resubmission draft.", success: "" });
      return;
    }

    if (!selectedAssignmentFailed) {
      setResubmissionStatus({
        loading: false,
        error: hasSelectedAssignmentScore
          ? "This assignment is already passed, so resubmission draft saving is disabled."
          : "Resubmission drafts become available only after tutor review if your score is below 60%.",
        success: "",
      });
      return;
    }

    if (!correctedText && !trimmedImprovement) {
      setResubmissionStatus({
        loading: false,
        error: "Add corrected text or an improvement summary before saving a draft.",
        success: "",
      });
      return;
    }

    try {
      const draftId = getDraftDocId(form.assignmentTitle);
      const draftRef = doc(db, DRAFT_COLLECTION, draftId);
      const existingDraft = draftsByAssignment[form.assignmentTitle];
      const nowLocal = new Date();

      const payload = {
        assignmentKey: selectedCanonicalAssignmentKey || selectedAssignmentId,
        canonicalAssignmentKey: selectedCanonicalAssignmentKey || selectedAssignmentId,
        title: form.assignmentTitle,
        assignmentTitle: form.assignmentTitle,
        level: selectedAssignmentLevel,
        day: selectedAssignmentDay,
        chapter: selectedAssignmentChapter || "",
        assignmentId: selectedAssignmentId,
        assignment_id: selectedAssignmentId,
        chapterKey: selectedChapterKey,
        studentId: user.uid,
        studentEmail: user?.email || "",
        studentCode,
        studentScopeKey,
        studentName,
        className: studentProfile?.className || "",
        status: "resubmission_draft",
        resubmissionText: correctedText,
        resubmissionImprovement: trimmedImprovement,
        ...(isFamilyResubmission?{familyRetryAttemptId:familyAttemptId,familyRetryRecording:familyRecording||null}:{}),
        createdAt: existingDraft?.createdAt || serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await ensureCourseSubmissionAccess(user, { force: true });
      await setDoc(draftRef, payload, { merge: true });

      setDraftsByAssignment((prev) => ({
        ...prev,
        [form.assignmentTitle]: {
          ...(prev[form.assignmentTitle] || {}),
          ...payload,
          updatedAt: nowLocal,
        },
      }));

      setResubmissionStatus({ loading: false, error: "", success: "Resubmission draft saved." });
    } catch (error) {
      console.error("Failed to save resubmission draft", error);
      setResubmissionStatus({ loading: false, error: "Could not save your resubmission draft.", success: "" });
    }
  };

  const handleCopyPreview = async () => {
    setCopyStatus("");
    const text = selectedPreview?.submissionText || "";
    if (!text) return;

    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.style.position = "fixed";
        textarea.style.left = "-9999px";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      setCopyStatus("Copied ✅");
      setTimeout(() => setCopyStatus(""), 1500);
    } catch (err) {
      console.error("Copy failed", err);
      setCopyStatus("Copy failed");
      setTimeout(() => setCopyStatus(""), 2000);
    }
  };

  const handleResubmit = async () => {
    if (!canSubmitSelected()) { setResubmissionStatus({ loading: false, error: "Course submission access is restricted.", success: "" }); return; }
    setResubmissionStatus({ loading: true, error: "", success: "" });

    // Resubmissions must come only from React state bound to the textarea.
    // Do not read from innerText/the DOM here: doing so can include page labels
    // such as "Resubmission unlocked" in the submitted answer.
    const correctedText = stripFalowenUiTextAndNulls(resubmissionText);
    // Reassessment of older work retains the version actually attempted.
    const versionedCorrectedText = /(?:^|\n)B1-1\.2-HOEREN-V2(?:\n|$)/.test(selectedPreview?.submissionText || "") ? stampB1Day2Listening(selectedCanonicalAssignmentKey || selectedAssignmentId, correctedText) : correctedText;
    const trimmedImprovement = stripFalowenUiTextAndNulls(resubmissionImprovement);

    if (!correctedText) {
      setResubmissionStatus({ loading: false, error: "Please add your improved text before resubmitting.", success: "" });
      return;
    }

    if(isFamilyResubmission&&!validFamilyRecording(correctedText,familyRecording)){
      setResubmissionStatus({loading:false,error:"Keep all three Teile. Save a family recording for Teil 2; its transcript must match your corrected answer.",success:""});return;
    }
    if (["A2", "B1"].includes(selectedAssignmentLevel)) {
      const sectionCheck = validateA2B1WorkbookSubmissionSections({
        level: selectedAssignmentLevel,
        day: workbookSubmissionContext.locked ? workbookSubmissionContext.day : selectedAssignmentDay,
        text: correctedText,
      });
      if (!sectionCheck.ok) {
        setResubmissionStatus({ loading: false, error: sectionCheck.message, success: "" });
        return;
      }
    }

    if (appearsToContainFalowenUiText(correctedText)) {
      setResubmissionStatus({
        loading: false,
        error: "Your corrected text appears to include page instructions. Paste only the corrected answer from the textarea.",
        success: "",
      });
      return;
    }

    if (!trimmedImprovement) {
      setResubmissionStatus({
        loading: false,
        error: "Please explain what you improved in this submission.",
        success: "",
      });
      return;
    }

    if (correctedText.length < MIN_SUBMISSION_CHARACTERS) {
      setResubmissionStatus({
        loading: false,
        error: `Please add a fuller corrected text (${MIN_SUBMISSION_CHARACTERS}+ characters).`,
        success: "",
      });
      return;
    }

    if (correctedText.length > dynamicMaxSubmissionCharacters) {
      setResubmissionStatus({
        loading: false,
        error: `Your corrected text is too long for this task (${formatCharacterCount(dynamicMaxSubmissionCharacters)} characters max for now).`,
        success: "",
      });
      return;
    }

    if (trimmedImprovement.length < MIN_RESUBMISSION_IMPROVEMENT_CHARACTERS) {
      setResubmissionStatus({
        loading: false,
        error: `Please give a more specific improvement summary (${MIN_RESUBMISSION_IMPROVEMENT_CHARACTERS}+ characters).`,
        success: "",
      });
      return;
    }

    const resubmissionDiff = buildResubmissionDiff({
      previousSubmissionText: selectedPreview?.submissionText || "",
      currentSubmissionText: correctedText,
    });

    const hasStrongTextEdits =
      resubmissionDiff.changedCharacters >= MIN_RESUBMISSION_CHANGED_CHARACTERS &&
      resubmissionDiff.newWordsCount >= MIN_RESUBMISSION_NEW_WORDS;

    if (selectedPreview?.submissionText && resubmissionDiff.mode === "objective") {
      // Day 10 v2 has ten equally weighted objective answers. One changed answer
      // can move a 50% submission to the 60% pass mark; don't require three.
      const isDay10ObjectiveRetry =
        normalizeAssignmentIdentity(selectedCanonicalAssignmentKey || selectedAssignmentId) === "a1-6" &&
        resubmissionDiff.overlappingQuestions === 10 &&
        /(?:^|\n)A1-6-WORKBOOK-V2(?:\r?\n|$)/.test(correctedText);
      const minimumChanges = isDay10ObjectiveRetry ? 1 : MIN_OBJECTIVE_CHANGED_ANSWERS;
      if (!isFamilyResubmission && resubmissionDiff.changedAnswers < minimumChanges && (isDay10ObjectiveRetry || !hasStrongTextEdits)) {
        setResubmissionStatus({
          loading: false,
          error: `For short answer lists (for example: 1.a 2.b 3.c), change at least ${minimumChanges} ${minimumChanges === 1 ? "answer" : "answers"} from your previous attempt before resubmitting, or expand your corrections with fuller text.`,
          success: "",
        });
        return;
      }
    }

    if (
      selectedPreview?.submissionText &&
      resubmissionDiff.mode === "text" &&
      !hasStrongTextEdits && !isFamilyResubmission
    ) {
      setResubmissionStatus({
        loading: false,
        error: `Please make stronger edits before resubmitting (at least ${MIN_RESUBMISSION_CHANGED_CHARACTERS} changed characters and ${MIN_RESUBMISSION_NEW_WORDS} new words compared with your last attempt).`,
        success: "",
      });
      return;
    }

    if (!(isFamilyResubmission && familyFreshRecording) && hasMatchingRecentSubmission(correctedText, { includeResubmitted: true })) {
      setResubmissionStatus({
        loading: false,
        error: "This corrected text is the same as a recent submission. Please make it unique before resubmitting.",
        success: "",
      });
      return;
    }

    if (!db || !functions || !user?.uid || !isSelectedLocked) {
      setResubmissionStatus({
        loading: false,
        error: "Resubmission is only available after your first submission is locked.",
        success: "",
      });
      return;
    }

    if (!selectedAssignmentFailed) {
      setResubmissionStatus({
        loading: false,
        error: hasSelectedAssignmentScore
          ? "This assignment is already passed, so resubmission is disabled."
          : "Resubmission will become available only after tutor review if your score is below 60%.",
        success: "",
      });
      return;
    }

    if (resubmissionLimitReached) {
      setResubmissionStatus({
        loading: false,
        error: `You have used all ${MAX_RESUBMISSION_TRIES} resubmissions for this assignment. This work has already been submitted 3 times in total. Your teacher will mark and save the final submitted attempt.`,
        success: "",
      });
      return;
    }

    if (submissionCooldownRemainingMs > 0) {
      setResubmissionStatus({
        loading: false,
        error: `Your previous submission was received. You can submit another version in ${submissionCooldownLabel}.`,
        success: "",
      });
      return;
    }

    try {
      const payload = {
        assignmentKey: selectedCanonicalAssignmentKey || selectedAssignmentId,
        canonicalAssignmentKey: selectedCanonicalAssignmentKey || selectedAssignmentId,
        title: form.assignmentTitle,
        assignmentTitle: form.assignmentTitle,
        level: selectedAssignmentLevel,
        day: selectedAssignmentDay,
        chapter: selectedAssignmentChapter || "",
        assignmentId: selectedAssignmentId,
        assignment_id: selectedAssignmentId,
        chapterKey: selectedChapterKey,
        studentId: user.uid,
        studentEmail: user?.email || "",
        studentCode,
        studentScopeKey,
        studentName,
        className: studentProfile?.className || "",
        submissionFingerprint: buildSubmissionFingerprint({
          assignmentTitle: form.assignmentTitle,
          chapterKey: selectedChapterKey,
          submissionText: correctedText,
        }),
        submissionText: versionedCorrectedText,
        answer: versionedCorrectedText,
        workContent: versionedCorrectedText,
        improvementSummary: trimmedImprovement,
        previousSubmissionText: selectedPreview?.submissionText || "",
        attempt: selectedResubmissionCount + 2,
        attemptNumber: selectedResubmissionCount + 2,
        previousScore: latestSelectedAssignmentScore,
        ...(isFamilyResubmission?{familyRetryRecording:familyRecording,familyRetryAttemptId:familyAttemptId}:{}),
      };

      const submitAssignmentResubmission = httpsCallable(functions, "submitAssignmentResubmission");
      const response = await submitAssignmentResubmission(payload);
      const result = response?.data || {};

      if (result.limitReached) {
        setResubmissionStatus({
          loading: false,
          error: `You have used all ${MAX_RESUBMISSION_TRIES} resubmissions for this assignment. Your teacher will mark and save the final submitted attempt.`,
          success: "",
        });
        return;
      }

      setResubmissionStatus({
        loading: false,
        error: "",
        success: `Resubmission sent successfully. Attempts used: ${result.attemptsUsed || selectedSubmissionAttemptCount + 1}/3. Your teacher will mark and save the submitted work.`,
      });
      triggerInteractionFeedback({
        sound: "success",
        toastMessage: "Resubmission sent. Check Results and email for marking updates.",
        toastVariant: "success",
        showToast,
        notificationTitle: "Resubmission received",
        notificationBody: "Your corrected work has been sent to tutors.",
        notificationTag: "resubmission-success",
        vibratePattern: [70, 30, 70],
      });
      setResubmissionText("");
      setResubmissionImprovement("");
      setFamilyRetry(null);

      const submissionsRef = collection(db, SUBMISSION_COLLECTION);
      const snapshot = await getDocs(
        query(submissionsRef, where("studentId", "==", user.uid), orderBy("createdAt", "desc"), limit(25))
      );
      setRecentSubmissions(
        snapshot.docs
          .map((entry) => ({ id: entry.id, ...entry.data() }))
          .filter((entry) => {
            const entryLevel = normalizeLevel(entry.level || selectedSubmitLevel);
            return entryLevel === "GENERAL" || accessibleSubmitLevels.includes(entryLevel);
          })
      );
    } catch (error) {
      console.error("Failed to save resubmission", error);
      const cooldownDetails = getCooldownDetailsFromError(error);
      if (cooldownDetails) {
        setCooldownNow(Date.now());
        setResubmissionStatus({
          loading: false,
          error: `Your previous submission was received. You can submit another version in ${formatCooldownDuration(cooldownDetails.remainingMs)}.`,
          success: "",
        });
        return;
      }
      setResubmissionStatus({
        loading: false,
        error: getExactErrorMessage(error, "Could not save your resubmission."),
        success: "",
      });
    }
  };

  const lockedA1 = isSelectedLocked && selectedAssignmentLevel === "A1";
  const day20Letters = normalizeAssignmentIdentity(selectedCanonicalAssignmentKey || selectedAssignmentId) === "a1-12.3";
  const submittedPreview = selectedPreview ? (
    <div style={{ marginTop: 6, borderTop: "1px solid #e5e7eb", paddingTop: 12, display: "grid", gap: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <div>
          <div style={{ fontWeight: 800 }}>Submitted preview</div>
          <div style={styles.helperText}>
            {selectedPreview.assignmentTitle} · Saved {formatDate(selectedPreview.createdAt)}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button
            type="button"
            style={{ ...styles.secondaryButton, padding: "10px 12px" }}
            onClick={handleCopyPreview}
          >
            Copy submission text
          </button>
          {copyStatus ? (
            <span style={{ ...styles.badge, background: "#ecfeff", borderColor: "#a5f3fc", color: "#0ea5e9" }}>
              {copyStatus}
            </span>
          ) : null}
        </div>
      </div>

      <textarea
        readOnly
        value={selectedPreview.submissionText}
        style={{ ...styles.textArea, minHeight: 160, background: "#f9fafb" }}
      />
    </div>
  ) : null;

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <section style={{ ...styles.card, display: "grid", gap: 8 }}>
        <h3 style={{ ...styles.sectionTitle, margin: 0 }}>{t("examReadiness.certificate.title")}</h3>
        <p style={{ ...styles.helperText, margin: 0 }}>
          {t("examReadiness.certificate.submitHelper")}
        </p>
        <ExamReadinessBadge studentProfile={studentProfile} variant="button" refreshToken={badgeRefreshToken} />
      </section>
      <div style={{ ...styles.card, display: "grid", gap: 12 }}>
        <div>
          <h2 style={styles.sectionTitle}>{uiText.pageTitle}</h2>
          <p style={{ ...styles.helperText, margin: 0 }}>
            {uiText.pageHelper}
          </p>
        </div>

        {status.error && !showAiAgreement ? <InfoBox tone="error">{status.error}</InfoBox> : null}
        {status.success ? <InfoBox tone="success">{status.success}</InfoBox> : null}
        {!isSelectedLocked && reassessments.some(isSameSelectedAssignment) ? <InfoBox tone="success"><strong>Reassessment available</strong><p>{reassessments.find(isSameSelectedAssignment)?.reassessmentMessage || "Your tutor has reopened this assignment."} Your previous attempt will not count against your academic record.</p></InfoBox> : null}
        {automaticSubmissionId ? <AutomaticMarkingStatus result={automaticResult} delayed={automaticResultDelayed} /> : null}

        {hasSelectedAssignment && (isSelectedLocked || confirmationLocked) && Number(selectedDayNumber) >= 1 && Number(selectedDayNumber) <= 28 &&
          (selectedAssignmentLevel === "C1" || (selectedAssignmentLevel === "B2" && B2_WRITE_DAYS.includes(Number(selectedDayNumber)))) && (
          <div style={{ ...styles.helperCard, display: "grid", gap: 8 }}>
            <strong>Continue practising</strong>
            <p style={{ margin: 0 }}>Your official submission stays unchanged. Write and analyse a new practice text without changing your recorded grade.</p>
            <Link style={{ ...styles.secondaryButton, width: "fit-content" }} to={`/campus/course/lesson/${selectedAssignmentLevel}/${Number(selectedDayNumber)}?view=write`}>Practise again</Link>
            {selectedAssignmentLevel === "C1" && <Link to="/campus/course?referenceBank=1">Open Reference Bank</Link>}
          </div>
        )}
        <form style={{ display: "grid", gap: 12 }} onSubmit={handleSubmit}>
          {isWorkbookSubmissionContext ? (
            <div
              data-workbook-submission-context="locked"
              style={{
                border: "1px solid #bfdbfe",
                borderRadius: 12,
                background: "#eff6ff",
                display: "grid",
                gap: 4,
                padding: 12,
              }}
            >
              <span style={{ color: "#1d4ed8", fontSize: 12, fontWeight: 800, textTransform: "uppercase" }}>
                Submitting for
              </span>
              <strong style={{ color: "#0f172a" }}>
                {requestedAssignmentMatch?.label ||
                  [workbookSubmissionContext.level, workbookSubmissionContext.day ? `Day ${workbookSubmissionContext.day}` : "", workbookSubmissionContext.chapter ? `Chapter ${workbookSubmissionContext.chapter}` : ""]
                    .filter(Boolean)
                    .join(" · ")}
              </strong>
              <span style={styles.helperText}>
                The workbook selected this assignment automatically. Continue with the answer fields below.
              </span>
            </div>
          ) : null}
          <div
            data-manual-submission-selectors="true"
            style={{
              display: isWorkbookSubmissionContext ? "none" : "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
              gap: 10,
            }}
          >
            <div style={{ ...styles.field, margin: 0 }}>
              <span style={styles.label}>Submit level</span>
              <select value={selectedSubmitLevel} onChange={handleSubmitLevelChange} style={styles.select}>
                {accessibleSubmitLevels.map((level) => (
                  <option key={level} value={level}>
                    {level}
                  </option>
                ))}
              </select>
              {accessibleSubmitLevels.length > 1 ? (
                <span style={styles.helperText}>Choose the level for this submission.</span>
              ) : null}
            </div>

            <div style={{ ...styles.field, margin: 0 }}>
              <span style={styles.label}>Assignment</span>
              <select
                value={form.assignmentTitle}
                onChange={handleChange("assignmentTitle")}
                style={styles.select}
                disabled={isAssignmentContextLocked}
              >
                <option value="" disabled>
                  Select an assignment
                </option>
                {decoratedAssignmentOptions.map((opt) => (
                  <option key={opt.value} value={opt.value} disabled={opt.disabled} title={opt.disabled ? uiText.orientationOnly : ""}>
                    {opt.label}
                  </option>
                ))}
              </select>

              {isAssignmentContextLocked && requestedAssignmentMatch ? (
                <div style={{ marginTop: 8, display: "grid", gap: 6 }}>
                  <span style={styles.helperText}>
                    Selected from your workbook: <strong>{requestedAssignmentMatch.label}</strong>
                  </span>
                  <button
                    type="button"
                    style={{ ...styles.secondaryButton, width: "fit-content", padding: "8px 12px" }}
                    onClick={() => setAssignmentSelectionUnlocked(true)}
                  >
                    Change assignment
                  </button>
                </div>
              ) : selectedAssignmentPassed ? (
                <div style={{ marginTop: 8 }}>
                  <InfoBox tone="success">
                    You have passed this assignment with a score of at least {PASS_THRESHOLD_SCORE}%. Resubmission is disabled because no further work is needed.
                  </InfoBox>
                </div>
              ) : isSelectedLocked ? (
                <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <span
                    style={{
                      ...styles.badge,
                      background: "#ecfdf5",
                      borderColor: "#bbf7d0",
                      color: "#065f46",
                    }}
                  >
                    {(isGerman ? "Eingereicht am" : "Submitted on")} {formatDate(selectedLockInfo?.lockedAt || selectedPreview?.createdAt)}
                  </span>
                  <span style={styles.helperText}>
                    {lockedA1 && selectedAssignmentFailed
                      ? resubmissionLimitReached ? "All attempts used." : "You can edit and resubmit below."
                      : selectedAssignmentFailed
                      ? "This assignment is locked. Resubmission is available for THIS assignment only."
                      : "This assignment is locked. Resubmission depends on tutor review and score."}
                  </span>
                </div>
              ) : (
                <p style={{ ...styles.helperText, margin: "6px 0 0" }}>
                  Choose the assignment using Day/Task/Chapter details so similar workbook tasks stay clearly separated.
                </p>
              )}
              {isOrientationDay ? (
                <p style={{ ...styles.helperText, margin: "6px 0 0", color: "#b45309" }}>
                  Day 0 is orientation only, so submissions are disabled for this selection.
                </p>
              ) : null}
              {assignmentRequiredDaysLabel ? (
                <details style={{ ...styles.helperText, margin: "6px 0 0" }}>
                  <summary style={{ cursor: "pointer", padding: "6px 0" }}>View required assignment days</summary>
                  <div style={{ marginTop: 4 }}>{assignmentRequiredDaysLabel}</div>
                </details>
              ) : null}
            </div>

            <details style={{ ...styles.field, margin: 0 }}>
              <summary style={{ ...styles.label, cursor: "pointer", padding: "8px 0" }}>Student details</summary>
              <div style={{ ...styles.metaRow, padding: "10px 12px", border: "1px solid #e5e7eb", borderRadius: 10 }}>
                <div>
                  <div style={{ fontWeight: 700 }}>{user?.email || "–"}</div>
                  <div style={styles.helperText}>Email • Enrolled level {preferredLevel}</div>
                </div>
                <span style={styles.badge}>{studentCode || "No code"}</span>
              </div>
              <p style={{ ...styles.helperText, margin: "6px 0 0" }}>Class: {studentProfile?.className || "–"}</p>
            </details>
          </div>

          {!lockedA1 && <>
          <div>
            <div
              style={{
                border: "1px solid #e5e7eb",
                borderRadius: 10,
                background: selectedAssignmentEligibility.submittable ? "#ecfdf5" : "#fff7ed",
                padding: "10px 12px",
                marginBottom: 10,
              }}
            >
              <div style={{ fontWeight: 700 }}>
                {selectedAssignmentEligibility.submittable ? uiText.statusSubmittable : uiText.statusNotSubmittable}
              </div>
              {!selectedAssignmentEligibility.submittable ? (
                <div style={styles.helperText}>
                  {uiText.reasonLabel}: {!hasSelectedAssignment ? "Select assignment number." : selectedAssignmentEligibility.reason}
                </div>
              ) : null}
            </div>
            <label style={{ ...styles.field, margin: 0 }}>
              <span style={{ ...styles.label, display: "flex", alignItems: "center", gap: 8 }}>
                Your text *
                {hasDraftForSelection ? (
                  <span style={{ ...styles.badge, background: "#ecfeff", borderColor: "#a5f3fc", color: "#0ea5e9" }}>
                    Draft loaded
                  </span>
                ) : null}
              </span>
              <textarea
                ref={submissionTextRef}
                value={form.submissionText}
                onChange={handleChange("submissionText")}
                onInput={(event) => syncTextFieldValue("submissionText", event.currentTarget.value)}
                onCompositionEnd={(event) => syncTextFieldValue("submissionText", event.currentTarget.value)}
                inputMode="text"
                autoCapitalize="sentences"
                autoCorrect="off"
                spellCheck={false}
                data-minimum-words={minimumSubmissionWords}
                maxLength={dynamicMaxSubmissionCharacters}
                style={{ ...styles.textArea, minHeight: 200 }}
                placeholder={
                  !hasSelectedAssignment
                    ? "Select an assignment first."
                    : isSelectedLocked
                    ? "This assignment is locked. Your previous submission is shown below."
                    : "Type your answer here or paste it in."
                }
                disabled={isSelectedLocked || !hasSelectedAssignment}
              />
              {timedWorkbookSubmission ? (
                <span role="note" style={styles.helperText}>Timed assignment: your available answers can be submitted even if they are shorter than the homework minimum.</span>
              ) : <WordProgress value={submissionAnswerText} minimumWords={minimumSubmissionWords} />}
              <span style={{ ...styles.helperText, marginTop: 6 }}>Quick umlaut keys:</span>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
                {GERMAN_SPECIAL_CHARACTERS.map((character) => (
                  <button
                    key={character}
                    type="button"
                    style={{ ...styles.chipButton, minWidth: 44, textAlign: "center" }}
                    onClick={() => insertSubmissionCharacter(character)}
                    disabled={isSelectedLocked || !hasSelectedAssignment}
                  >
                    {character}
                  </button>
                ))}
              </div>
              <span style={styles.helperText}>
                {formatCharacterCount(form.submissionText.length)} / {formatCharacterCount(dynamicMaxSubmissionCharacters)} · {form.submissionText.length < MIN_SUBMISSION_CHARACTERS ? `Minimum ${MIN_SUBMISSION_CHARACTERS}` : "Ready to submit"}
              </span>
            </label>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
              <span style={styles.helperText}>
                {hasDraftForSelection && selectedDraft?.updatedAt
                  ? `Draft updated ${formatDate(selectedDraft.updatedAt)}`
                  : "Saved automatically"}
              </span>
              {autosaveStatus.state === "saving" ? (
                <span style={styles.helperText}>Autosaving…</span>
              ) : autosaveStatus.state === "saved" ? (
                <span style={styles.helperText}>Autosaved {formatDate(autosaveStatus.savedAt)}</span>
              ) : null}
            </div>
          </div>

          <div
            data-submission-consent-group={groupSubmissionConsent ? "true" : undefined}
            role={groupSubmissionConsent ? "group" : undefined}
            aria-label={groupSubmissionConsent ? "Confirm your submission" : undefined}
            style={groupSubmissionConsent ? {
              border: "1px solid #bfdbfe", borderRadius: 14, padding: 14,
              background: "#eff6ff", display: "grid", gap: 8,
            } : undefined}
          >
            {groupSubmissionConsent ? (
              <strong style={{ color: "#1e3a8a" }}>Confirm your submission</strong>
            ) : null}
            <label style={{ ...styles.field, flexDirection: "row", alignItems: "center", gap: 8, margin: 0 }}>
              <input
                type="checkbox"
                checked={form.confirmed || confirmationLocked}
                onChange={handleChange("confirmed")}
                disabled={confirmationLocked || status.loading || isSelectedLocked || isOrientationDay || !hasSelectedAssignment}
              />
              <span style={{ ...styles.label, margin: 0 }}>
                I checked that this is the correct assignment.
              </span>
            </label>
            {groupSubmissionConsent ? (
              <div data-submission-consent-slot="true" />
            ) : null}
          </div>

          <details style={{ border: "1px solid #e5e7eb", borderRadius: 10, padding: 10, background: "#f9fafb" }}>
            <summary style={{ fontWeight: 700, cursor: "pointer", padding: "4px 0" }}>Review details</summary>
            <div style={{ marginTop: 6 }}>
              <div style={styles.helperText}>Day: {hasSelectedAssignment && (selectedDayNumber || selectedDayNumber === 0) ? selectedDayNumber : "–"}</div>
              <div style={styles.helperText}>Chapter: {selectedAssignmentChapter || "–"}</div>
              <div style={styles.helperText}>Submission level: {selectedAssignmentLevel}</div>
              <div style={styles.helperText}>Class: {studentProfile?.className || "–"}</div>
            </div>
          </details>

          {showAiAgreement ? <AiSubmissionConsentNotice /> : null}

          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <button
              type="button"
              style={styles.secondaryButton}
              onClick={handleSaveDraft}
              disabled={status.loading || isSelectedLocked || !hasSelectedAssignment}
            >
              {status.loading ? "Saving ..." : "Save draft"}
            </button>

            <button
              type="submit"
              style={styles.primaryButton}
              disabled={status.loading || confirmationLocked || isSelectedLocked || isOrientationDay || (submissionCooldownRemainingMs > 0 && !timedSubmitAfterExpiry) || !hasSelectedAssignment}
            >
              {status.loading ? "Submitting ..." : automaticSubmissionId && !["marked", "needs_review"].includes(automaticResult?.markingStatus) ? "Marking your work…" : confirmationLocked || isSelectedLocked ? "Submission locked" : "Submit assignment"}
            </button>

            <span style={styles.helperText}>Your first confirmed submission is final.</span>
            {isSelectedLocked && !selectedAssignmentPassed ? (
              <span style={{ ...styles.helperText, color: "#b45309" }}>
                Locked: you already submitted this assignment.
              </span>
            ) : null}
            {isOrientationDay ? (
              <span style={{ ...styles.helperText, color: "#b45309" }}>
                Orientation Day (Day 0) cannot be submitted.
              </span>
            ) : null}
            {submissionCooldownRemainingMs > 0 ? (
              <span style={{ ...styles.helperText, color: "#b45309" }}>
                You can resubmit in {submissionCooldownLabel}.
              </span>
            ) : null}
          </div>
          </>}
        </form>

        {!lockedA1 && submittedPreview}
      </div>

      {/* ✅ Resubmission (PER ASSIGNMENT) */}
      <div style={{ ...styles.card, display: "grid", gap: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <h3 style={{ margin: 0 }}>Resubmit this assignment</h3>
          <span style={styles.badge}>
            {canShowResubmissionForm
              ? resubmissionLimitReached
                ? "No tries left"
                : `${remainingResubmissions} resubmission${remainingResubmissions === 1 ? "" : "s"} left`
              : resubmissionBadgeLabel}
          </span>
        </div>

        {lockedA1 && resubmissionLimitReached && canShowResubmissionForm ? (
          <InfoBox tone="warning">All attempts have been used. Check Results for your tutor’s feedback.</InfoBox>
        ) : canShowResubmissionForm ? (
          <>
            <p style={{ ...styles.helperText, margin: 0, lineHeight: 1.6 }}>
              {day20Letters
                ? "Write both emails in Corrected work below. Use Teil 1 for Julia and Teil 2 for the language school. Explain your changes and press Submit resubmission."
                : "Review your tutor feedback, correct the work, then submit the improved version below."}
            </p>
            {lockedA1 && !isFamilyResubmission && selectedPreview?.submissionText && !resubmissionText && (
              <button
                type="button"
                style={styles.secondaryButton}
                disabled={resubmissionStatus.loading}
                onClick={() => {
                  setResubmissionText(selectedPreview.submissionText);
                  resubmissionTextRef.current?.focus();
                }}
              >
                Edit a copy of my last submission
              </button>
            )}
            {isFamilyResubmission && !resubmissionLimitReached && familyAttemptId ? (
              <section key={familyAttemptId} aria-label="Teil 2 family speaking resubmission" style={{display:"grid",gap:8,border:"1px solid #bfdbfe",borderRadius:12,padding:12}}>
                <strong>Teil 2 · Record your family answer again</strong>
                <p style={{...styles.helperText,margin:0}}>Record, listen and save your improved answer. Your transcript replaces only Teil 2. Keep or correct the other answers below. Recording does not use a submission attempt.</p>
                <A1FamilyRecording resubmission value={familyRecording} disabled={resubmissionStatus.loading||!canSubmitSelected()||!parseFamilyResubmission(resubmissionText||familyPreviousAttempt?.submissionText)} onMarked={saveFamilyRetryRecording} />
                {!parseFamilyResubmission(resubmissionText||familyPreviousAttempt?.submissionText) && <p role="status">Restore the TEIL 1, TEIL 2 and TEIL 3 headings in Corrected work before recording.</p>}
              </section>
            ):null}
            {resubmissionLimitReached ? (
              <InfoBox tone="warning">
                Submission is blocked because this work already has {MAX_TOTAL_SUBMISSION_ATTEMPTS} total submissions. Your teacher will mark and save the final submitted attempt.
              </InfoBox>
            ) : null}
            <label style={{ ...styles.field, margin: 0 }}>
              <span style={styles.label}>Corrected work</span>
              <textarea
                ref={resubmissionTextRef}
                value={resubmissionText}
                onChange={(event) => setResubmissionText(event.target.value)}
                onInput={(event) => setResubmissionText(event.currentTarget.value)}
                onCompositionEnd={(event) => setResubmissionText(event.currentTarget.value)}
                inputMode="text"
                autoCapitalize="sentences"
                autoCorrect="off"
                spellCheck={false}
                maxLength={dynamicMaxSubmissionCharacters}
                style={{ ...styles.textArea, minHeight: 160 }}
                placeholder="Paste or type your corrected work here."
                disabled={resubmissionLimitReached}
              />
              <WordProgress value={resubmissionText} minimumWords={DEFAULT_ASSIGNMENT_SUBMISSION_WORDS} />
              <span style={{ ...styles.helperText, marginTop: 6 }}>Quick umlaut keys:</span>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
                {GERMAN_SPECIAL_CHARACTERS.map((character) => (
                  <button
                    key={character}
                    type="button"
                    style={{ ...styles.chipButton, minWidth: 44, textAlign: "center" }}
                    onClick={() => insertResubmissionCharacter(character)}
                    disabled={resubmissionLimitReached}
                  >
                    {character}
                  </button>
                ))}
              </div>
            </label>

            <label style={{ ...styles.field, margin: 0 }}>
              <span style={styles.label}>What did you improve? *</span>
              <textarea
                ref={resubmissionImprovementRef}
                value={resubmissionImprovement}
                onChange={(event) => setResubmissionImprovement(event.target.value)}
                onInput={(event) => setResubmissionImprovement(event.currentTarget.value)}
                onCompositionEnd={(event) => setResubmissionImprovement(event.currentTarget.value)}
                inputMode="text"
                autoCapitalize="sentences"
                autoCorrect="off"
                spellCheck={false}
                style={{ ...styles.textArea, minHeight: 88 }}
                placeholder="Example: I corrected the verb order and fixed the answers from the tutor feedback."
                disabled={resubmissionLimitReached}
              />
              <span style={styles.helperText}>Briefly describe the changes you made.</span>
            </label>

            <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
              <button
                type="button"
                style={styles.secondaryButton}
                onClick={handleSaveResubmissionDraft}
                disabled={resubmissionStatus.loading || resubmissionLimitReached}
              >
                {resubmissionStatus.loading ? "Saving ..." : "Save draft"}
              </button>
              <button
                type="button"
                style={styles.primaryButton}
                onClick={handleResubmit}
                disabled={resubmissionStatus.loading || resubmissionLimitReached || submissionCooldownRemainingMs > 0 || (isFamilyResubmission&&!validFamilyRecording(resubmissionText,familyRecording))}
              >
                {resubmissionStatus.loading ? "Saving ..." : "Submit resubmission"}
              </button>
            </div>

            {resubmissionStatus.error ? <InfoBox tone="error">{resubmissionStatus.error}</InfoBox> : null}
            {resubmissionStatus.success ? <InfoBox tone="success">{resubmissionStatus.success}</InfoBox> : null}

            {submissionCooldownRemainingMs > 0 ? (
              <p style={{ ...styles.helperText, margin: 0, color: "#b45309" }}>
                You can resubmit in {submissionCooldownLabel}.
              </p>
            ) : null}
          </>
        ) : (
          <div style={{ display: "grid", gap: 6 }}>
            <strong>
              {!isSelectedLocked
                ? "Available after your work has been reviewed."
                : isAwaitingSelectedAssignmentReview
                ? "Awaiting tutor review"
                : selectedAssignmentPassedByScore
                ? "Not required"
                : "Available after your work has been reviewed."}
            </strong>
            {isSelectedLocked ? (
              <p style={{ ...styles.helperText, margin: 0 }}>
                {isAwaitingSelectedAssignmentReview
                  ? `Resubmission will become available only if your score is below ${PASS_THRESHOLD_SCORE}%.`
                  : selectedAssignmentPassedByScore
                  ? "You passed this assignment."
                  : "Available after your work has been reviewed."}
              </p>
            ) : null}
          </div>
        )}
      </div>

      {lockedA1 && submittedPreview && (
        <details style={{ ...styles.card }}>
          <summary style={{ cursor: "pointer" }}>Previous submission (read only)</summary>
          {submittedPreview}
        </details>
      )}

      <details style={{ ...styles.card }}>
        <summary style={{ cursor: "pointer", fontWeight: 800, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <span>Recent submissions</span>
          {submissionsLoading ? <span style={styles.helperText}>Loading ...</span> : null}
        </summary>
        <div style={{ display: "grid", gap: 8, marginTop: 10 }}>

        {recentSubmissions.length === 0 && !submissionsLoading ? (
          <p style={{ ...styles.helperText, margin: 0 }}>{uiText.ctaFirstSubmission}</p>
        ) : null}

        <div style={{ display: "grid", gap: 8 }}>
          {recentSubmissions.map((entry) => (
            <div
              key={entry.id}
              style={{
                border: "1px solid #e5e7eb",
                borderRadius: 10,
                padding: 10,
                background: "#f9fafb",
                display: "grid",
                gap: 4,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <strong>{entry.assignmentTitle || entry.title || "Submission"}</strong>
                <span style={styles.levelPill}>{entry.level || selectedSubmitLevel}</span>
              </div>
              <div style={{ ...styles.helperText, margin: 0 }}>
                Status: {safeLower(entry.status) === "resubmitted" ? "pending" : getFeedbackFromSubmission(entry) ? "marked" : "pending"}
              </div>
              <div style={{ ...styles.helperText, margin: 0 }}>Saved: {formatDate(entry.createdAt)}</div>
              <details style={{ ...styles.helperText, margin: "4px 0 0" }}>
                <summary style={{ cursor: "pointer", padding: "6px 0" }}>View submission</summary>
                <div style={{ display: "grid", gap: 4, marginTop: 4 }}>
                  <div>Class: {entry.className || "–"}</div>
                  {getFeedbackFromSubmission(entry) ? <div>Improvement summary: {getFeedbackFromSubmission(entry)}</div> : null}
                  {entry.submissionText ? (
                    <div>
                      Preview: {String(entry.submissionText).slice(0, 110)}
                      {String(entry.submissionText).length > 110 ? "..." : ""}
                    </div>
                  ) : null}
                </div>
              </details>
              {getFeedbackFromSubmission(entry) ? (
                <button
                  type="button"
                  onClick={() => setOpenedFeedbackId((prev) => (prev === entry.id ? null : entry.id))}
                  style={{ ...styles.secondaryButton, width: "fit-content", padding: "6px 10px" }}
                >
                  {uiText.quickOpenFeedback}
                </button>
              ) : null}
              {openedFeedbackId === entry.id && getFeedbackFromSubmission(entry) ? (
                <div style={{ ...styles.helperText, margin: 0, background: "#fff", border: "1px solid #e5e7eb", borderRadius: 8, padding: 8 }}>
                  {getFeedbackFromSubmission(entry)}
                </div>
              ) : null}
            </div>
          ))}
        </div>
        </div>
      </details>
    </div>
  );
};

export const __TESTING__ = {
  buildResubmissionDiff,
  countNewWordOccurrences,
  parseObjectiveAnswers,
  resolvePreferredStudentName,
  buildAttemptMetadata,
  getSubmissionScore,
  getLatestSubmissionScore,
  isSubmissionAttemptStatus,
  deriveResubmissionAccessState,
  stripFalowenUiTextAndNulls,
  appearsToContainFalowenUiText,
  normalizeSerializableTimestamp,
  buildSubmissionFingerprint,
};

export default function AssignmentSubmissionAccess(props) {
  const { studentProfile } = useAuth();
  const { openLock, lockDialog } = useAccessLock();
  if (studentProfile?.accountType === "exam_only") return <section style={styles.card}><h3>Course assignments are locked</h3><p>Explore the Day 1 lesson. Submitting work requires Full Course access.</p><button type="button" style={styles.secondaryButton} onClick={event=>openLock(courseLockInfo({title:"Course assignment submission",examOnly:true,assignment:true,level:studentProfile.level}),event)}>🔒 Why is submission locked?</button>{lockDialog}</section>;
  return <AssignmentSubmissionPage {...props} />;
}
