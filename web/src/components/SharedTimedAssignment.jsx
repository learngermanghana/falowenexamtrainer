import { useAssessmentRestriction } from "../hooks/useAssessmentRestriction";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { auth, db, doc, onSnapshot, serverTimestamp, setDoc } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { ensureCourseSubmissionAccess } from "../services/courseSubmissionAccess";
import { useLessonProgress } from "../hooks/useLessonProgress";
import { triggerInteractionFeedback } from "../services/interactionFeedback";
import { styles } from "../styles";
import {
  getTimedAssignmentConfig,
  getTimedAssignmentDurationSeconds,
} from "../data/timedAssignmentConfig";
import {
  getTimedAssignmentRemainingSeconds,
  normalizeTimedAssignmentSession,
  resolveTimedAssignmentSessionDuration,
} from "../utils/timedAssignmentClock";
import {
  isTimedAssignmentReviewUnlocked,
  isTimedAssignmentTabLocked,
} from "../utils/timedAssignmentAccess";

const ATTEMPT_COLLECTION = "submissionLocks";

const TimedAssignmentContext = createContext({
  enabled: false,
  assignmentLocked: false,
  attemptState: "disabled",
  cloudState: "disabled",
  config: null,
  expired: false,
  isTabLocked: () => false,
  onSubmissionVerified: () => {},
  onSubmissionError: () => {},
  session: null,
  secondsLeft: 0,
  timedAutoSubmit: false,
  status: "",
  warningMessage: "",
  reviewUnlocked: false,
  resultStatus: "",
  resultLoading: false,
  agreed: false,
  setAgreed: () => {},
  start: () => {},
  startBusy: false,
  retryCloudCheck: () => {},
});

export const useTimedAssignment = () => useContext(TimedAssignmentContext);

const normalizeKeyPart = (value = "") =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "_")
    .slice(0, 140);

const timestampToMillis = (value) => {
  if (!value) return 0;
  if (typeof value?.toMillis === "function") return value.toMillis();
  if (typeof value?.toDate === "function") return value.toDate().getTime();
  if (Number.isFinite(value?.seconds)) return Number(value.seconds) * 1000;
  const parsed = new Date(value).getTime();
  return Number.isFinite(parsed) ? parsed : 0;
};

export const buildTimedAssignmentStorageKey = (assignmentKey = "", level = "") => {
  const key = String(assignmentKey || "").trim().toUpperCase();
  const normalizedLevel = String(level || "").trim().toUpperCase();
  return normalizedLevel === "A1" || key.startsWith("A1-")
    ? `falowen:a1:mock-exam:${key}`
    : `falowen:timed-assignment:${key}`;
};

export const formatTimedAssignmentTime = (seconds = 0) => {
  const safeSeconds = Math.max(0, Math.floor(Number(seconds) || 0));
  const minutes = Math.floor(safeSeconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(safeSeconds % 60).padStart(2, "0")}`;
};

const readLocalSession = (assignmentKey, level, durationSeconds) => {
  if (typeof window === "undefined") return null;
  try {
    const storageKey = buildTimedAssignmentStorageKey(assignmentKey, level);
    const raw = window.localStorage.getItem(storageKey);
    const value = JSON.parse(raw || "null");
    const savedDurationSeconds = resolveTimedAssignmentSessionDuration(
      value?.durationSeconds,
      durationSeconds,
      value,
    );
    const normalized = normalizeTimedAssignmentSession(value, savedDurationSeconds);
    if (!normalized) return null;
    const savedSession = { ...normalized, durationSeconds: savedDurationSeconds };
    window.localStorage.setItem(storageKey, JSON.stringify(savedSession));
    return savedSession;
  } catch (_error) {
    return null;
  }
};

const writeLocalSession = (assignmentKey, level, session) => {
  if (typeof window === "undefined") return;
  try {
    if (!session) {
      window.localStorage.removeItem(buildTimedAssignmentStorageKey(assignmentKey, level));
      return;
    }
    window.localStorage.setItem(
      buildTimedAssignmentStorageKey(assignmentKey, level),
      JSON.stringify(session),
    );
  } catch (_error) {}
};

const remainingSeconds = getTimedAssignmentRemainingSeconds;

export function timedStartErrorMessage(error) {
  const code = String(error?.code || "").toLowerCase();
  const message = String(error?.message || "");
  if (code.includes("permission-denied")) {
    return "Timed work was not authorized for this account. Check your active course enrollment with Falowen support. No timer was started.";
  }
  if (code.includes("unauthenticated") || /sign in again/i.test(message)) {
    return "Your sign-in has expired. Sign in again before starting timed work. No attempt was used.";
  }
  if (/course access|enrollment|expired|full course|trial/i.test(message)) {
    return message + " No timed attempt was used.";
  }
  return "Falowen could not confirm the timed attempt online. Check your connection and try again; your saved draft remains available.";
}


const warningForSeconds = (secondsLeft) => {
  if (secondsLeft <= 60 && secondsLeft > 0) return { threshold: 60, label: "1 minute remaining" };
  if (secondsLeft <= 300 && secondsLeft > 60) return { threshold: 300, label: "5 minutes remaining" };
  if (secondsLeft <= 600 && secondsLeft > 300) return { threshold: 600, label: "10 minutes remaining" };
  return null;
};

export default function SharedTimedAssignment({
  assignmentKey,
  level,
  children = null,
  onTimeExpired = null,
  timedAutoSubmit = false,
  configOverride = null,
}) {
  const config = configOverride || getTimedAssignmentConfig(assignmentKey);
  const enabled = Boolean(config);
  const normalizedLevel = String(level || config?.level || "").toUpperCase();
  const durationSeconds = config?.durationMinutes
    ? Math.max(1, Number(config.durationMinutes)) * 60
    : getTimedAssignmentDurationSeconds(assignmentKey);
  const { studentProfile, user: contextUser } = useAuth();
  const currentUser = contextUser || auth?.currentUser || null;
  const {
    progressByAssignmentId,
    loading: resultLoading,
  } = useLessonProgress({
    studentProfile: enabled ? studentProfile : null,
    user: enabled ? currentUser : null,
    level: enabled ? normalizedLevel : "",
  });
  const normalizedAssignmentKey = String(assignmentKey || "").trim().toUpperCase();
  const assignmentProgress = progressByAssignmentId?.[normalizedAssignmentKey] || null;
  const attemptDocId = currentUser?.uid
    ? `timed__${normalizeKeyPart(currentUser.uid)}__${normalizeKeyPart(assignmentKey)}`
    : "";
  const attemptRef = useMemo(
    () => (enabled && db && attemptDocId ? doc(db, ATTEMPT_COLLECTION, attemptDocId) : null),
    [attemptDocId, enabled],
  );
  const localSession = useMemo(
    () => (enabled ? readLocalSession(assignmentKey, normalizedLevel, durationSeconds) : null),
    [assignmentKey, durationSeconds, enabled, normalizedLevel],
  );

  const [session, setSession] = useState(localSession);
  const [secondsLeft, setSecondsLeft] = useState(() =>
    remainingSeconds(localSession, localSession?.durationSeconds || durationSeconds),
  );
  const [attemptState, setAttemptState] = useState(() => (enabled ? (localSession ? "active" : "loading") : "disabled"));
  const [cloudState, setCloudState] = useState(() => (enabled && attemptRef ? "loading" : "local"));
  const [cloudRetry, setCloudRetry] = useState(0);
  const [status, setStatus] = useState("");
  const [warningMessage, setWarningMessage] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [startBusy, setStartBusy] = useState(false);
  const retryCloudCheck = useCallback(() => {
    setStatus("");
    setCloudState("loading");
    setCloudRetry(value => value + 1);
  }, []);

  const reviewUnlocked = isTimedAssignmentReviewUnlocked({
    attemptState,
    progress: assignmentProgress,
  });
  useAssessmentRestriction(enabled && !reviewUnlocked);
  const resultStatus = String(assignmentProgress?.status || "").trim().toLowerCase();
  const expiryHandledRef = useRef(false);
  // Firestore can take several seconds to acknowledge Start. Show the clock
  // immediately and ignore stale snapshots until the start write is settled.
  const startWritePendingRef = useRef(false);
  const expiryCallbackRef = useRef(onTimeExpired);
  // Workbook profiles are recreated on navigation. Keep cloud subscriptions
  // independent of their object identity so agreement and timer state survive.
  const configRef = useRef(config);
  configRef.current = config;
  const autoSubmit = Boolean(config?.autoSubmit);
  const warningThresholdsRef = useRef(new Set());

  useEffect(() => {
    expiryCallbackRef.current = onTimeExpired;
  }, [onTimeExpired]);

  useEffect(() => {
    if (!enabled) return undefined;

    if (!attemptRef || !currentUser?.uid) {
      setCloudState("local");
      setAttemptState(localSession ? "active" : "none");
      return undefined;
    }

    setCloudState("loading");
    const unsubscribe = onSnapshot(
      attemptRef,
      (snapshot) => {
        setCloudState("ready");
        // A pre-start/missing-document snapshot must not erase an optimistic
        // active clock while the newly started attempt is being persisted.
        if (startWritePendingRef.current) return;

        if (!snapshot.exists()) {
          writeLocalSession(assignmentKey, normalizedLevel, null);
          setSession(null);
          setSecondsLeft(durationSeconds);
          setAttemptState("none");
          setStatus("");
          setWarningMessage("");
          setAgreed(false);
          expiryHandledRef.current = false;
          warningThresholdsRef.current = new Set();
          return;
        }

        const data = snapshot.data() || {};
        const nextState = String(data.status || "active").toLowerCase();
        const startedAt =
          timestampToMillis(data.startedAt) ||
          Number(data.clientStartedAt) ||
          timestampToMillis(data.createdAt);
        const persistedDuration = resolveTimedAssignmentSessionDuration(
          data.durationSeconds,
          durationSeconds,
        );
        const rawEndsAt = startedAt
          ? startedAt + (persistedDuration * 1000)
          : timestampToMillis(data.endsAt) || Number(data.endsAt) || 0;
        const normalizedSession = normalizeTimedAssignmentSession(
          rawEndsAt > 0 ? { startedAt, endsAt: rawEndsAt } : null,
          persistedDuration,
        );
        const nextSession = normalizedSession
          ? { ...normalizedSession, durationSeconds: persistedDuration }
          : null;

        setAttemptState(nextState);
        setSession(nextSession);
        setSecondsLeft(
          nextState === "active"
            ? remainingSeconds(nextSession, persistedDuration)
            : 0,
        );

        if (nextState === "active" && nextSession) {
          writeLocalSession(assignmentKey, normalizedLevel, nextSession);
        } else {
          writeLocalSession(assignmentKey, normalizedLevel, null);
        }

        if (nextState === "expired") {
          const shouldRecoverExpiry = !expiryHandledRef.current;
          expiryHandledRef.current = true;
          if (shouldRecoverExpiry && autoSubmit) {
            window.setTimeout(() => {
              expiryCallbackRef.current?.({ assignmentKey, config: configRef.current });
            }, 0);
          }
        } else if (nextState === "submitted") {
          expiryHandledRef.current = true;
        }
      },
      (error) => {
        console.error("Timed assignment cloud state failed", error);
        setCloudState("error");
        if (localSession) {
          setAttemptState("active");
          setSession(localSession);
          setSecondsLeft(remainingSeconds(
            localSession,
            localSession.durationSeconds || durationSeconds,
          ));
        } else {
          setAttemptState("none");
        }
        setStatus("Falowen could not verify this timed attempt online. Reconnect before starting a new attempt.");
      },
    );

    return unsubscribe;
  }, [
    assignmentKey,
    attemptRef,
    currentUser?.uid,
    durationSeconds,
    enabled,
    localSession,
    normalizedLevel,
    autoSubmit,
    cloudRetry,
  ]);

  const markExpired = useCallback(() => {
    if (!enabled || expiryHandledRef.current) return;
    expiryHandledRef.current = true;
    setAttemptState("expired");
    setSecondsLeft(0);
    // The expiry guidance is rendered by the panel. Reserve the status line
    // for actionable errors, e.g. automatic submission failing.
    setStatus("");
    writeLocalSession(assignmentKey, normalizedLevel, null);

    if (attemptRef) {
      ensureCourseSubmissionAccess(currentUser).then(() => setDoc(
        attemptRef,
        {
          status: "expired",
          expiredAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      )).catch((error) => {
        console.error("Could not persist timed assignment expiry", error);
      });
    }

    expiryCallbackRef.current?.({ assignmentKey, config });
  }, [assignmentKey, attemptRef, config, currentUser, enabled, normalizedLevel]);

  useEffect(() => {
    if (!enabled || attemptState !== "active" || !session) return undefined;
    // A previous lesson's local session may already exceed the new default.
    // Never expire/auto-submit it before the cloud's original limit is read.
    if (attemptRef && cloudState === "loading") return undefined;
    const activeDurationSeconds = session.durationSeconds || durationSeconds;

    const update = () => {
      const next = remainingSeconds(session, activeDurationSeconds);
      setSecondsLeft(next);

      const warning = warningForSeconds(next);
      if (warning && !warningThresholdsRef.current.has(warning.threshold)) {
        warningThresholdsRef.current.add(warning.threshold);
        setWarningMessage(warning.label);
        triggerInteractionFeedback({
          sound: "info",
          vibratePattern: warning.threshold === 60 ? [100, 60, 100] : [70],
        }).catch(() => {});
      }

      if (next === 0) markExpired();
    };

    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [attemptRef, attemptState, cloudState, durationSeconds, enabled, markExpired, session]);

  const start = useCallback(async () => {
    if (!enabled || !agreed || startBusy || attemptState !== "none" || reviewUnlocked) return;
    // Timed work must be server-authorized; a local-only clock could otherwise
    // look started while no server attempt exists to protect the submission.
    if (!attemptRef || !currentUser?.uid) {
      setStatus("Sign in again and reconnect before starting timed work. No attempt was used.");
      return;
    }
    if (cloudState !== "ready") {
      setStatus("Falowen is still checking whether this timed attempt was already used.");
      return;
    }

    setStartBusy(true);
    setStatus("");
    setWarningMessage("");
    try {
      // Request the short-lived server grant before displaying a running clock.
      // A rejected enrollment or unavailable access endpoint must not consume
      // an attempt or misleadingly begin a countdown.
      await ensureCourseSubmissionAccess(currentUser, { force: true });
      const now = Date.now();
      const nextSession = {
        startedAt: now,
        endsAt: now + (durationSeconds * 1000),
        durationSeconds,
      };
      startWritePendingRef.current = true;
      // Keep the first-click countdown responsive after the access check.
      writeLocalSession(assignmentKey, normalizedLevel, nextSession);
      expiryHandledRef.current = false;
      warningThresholdsRef.current = new Set();
      setSession(nextSession);
      setSecondsLeft(durationSeconds);
      setAttemptState("active");
      setAgreed(false);
      await setDoc(attemptRef, {
        studentId: currentUser.uid,
        studentEmail: currentUser.email || "",
        timerRecord: true,
        assignmentKey: String(assignmentKey || "").trim().toUpperCase(),
        level: normalizedLevel,
        status: "active",
        startedAt: serverTimestamp(),
        clientStartedAt: now,
        durationSeconds,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Could not start timed assignment", error);
      writeLocalSession(assignmentKey, normalizedLevel, null);
      setSession(null);
      setSecondsLeft(durationSeconds);
      setAttemptState("none");
      setStatus(timedStartErrorMessage(error));
    } finally {
      startWritePendingRef.current = false;
      setStartBusy(false);
    }
  }, [
    agreed,
    assignmentKey,
    attemptRef,
    attemptState,
    cloudState,
    currentUser,
    durationSeconds,
    enabled,
    normalizedLevel,
    reviewUnlocked,
    startBusy,
  ]);

  const onSubmissionVerified = useCallback(() => {
    setAttemptState("submitted");
    setSecondsLeft(0);
    // Submission state is already visible in the panel. Do not show a second
    // contradictory/stale red status line below the final result message.
    setStatus("");
    setWarningMessage("");
    expiryHandledRef.current = true;
    writeLocalSession(assignmentKey, normalizedLevel, null);

    if (attemptRef) {
      ensureCourseSubmissionAccess(currentUser).then(() => setDoc(
        attemptRef,
        {
          status: "submitted",
          submittedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      )).catch((error) => {
        console.error("Could not persist timed assignment submission state", error);
      });
    }
  }, [assignmentKey, attemptRef, currentUser, normalizedLevel]);

  const onSubmissionError = useCallback((message = "") => {
    setStatus(
      message ||
      "Time is up, but automatic submission could not finish. Your saved work is preserved; open Submit and try again.",
    );
  }, []);

  const expired = attemptState === "expired" || (attemptState === "active" && secondsLeft <= 0);
  const assignmentLocked = Boolean(enabled && attemptState !== "active" && !reviewUnlocked);
  const resolvedTimedAutoSubmit = Boolean(
    timedAutoSubmit ||
    (config?.autoSubmit && attemptState === "expired"),
  );

  const isTabLocked = useCallback((tabKey = "") =>
    isTimedAssignmentTabLocked({
      enabled,
      timedTabs: config?.timedTabs || [],
      attemptState,
      secondsLeft,
      tabKey,
      reviewUnlocked,
    }), [attemptState, config, enabled, reviewUnlocked, secondsLeft]);

  const contextValue = useMemo(() => ({
    enabled,
    assignmentLocked,
    attemptState,
    cloudState,
    config,
    assignmentKey,
    expired,
    isTabLocked,
    onSubmissionVerified,
    onSubmissionError,
    session,
    secondsLeft,
    timedAutoSubmit: resolvedTimedAutoSubmit,
    status,
    warningMessage,
    reviewUnlocked,
    resultStatus,
    resultLoading,
    agreed,
    setAgreed,
    start,
    startBusy,
    retryCloudCheck,
  }), [
    agreed,
    assignmentLocked,
    attemptState,
    cloudState,
    config,
    assignmentKey,
    enabled,
    expired,
    isTabLocked,
    onSubmissionError,
    onSubmissionVerified,
    resolvedTimedAutoSubmit,
    resultLoading,
    resultStatus,
    reviewUnlocked,
    secondsLeft,
    session,
    start,
    startBusy,
    retryCloudCheck,
    status,
    warningMessage,
  ]);

  const renderedChildren =
    typeof children === "function" ? children(contextValue) : children;

  return (
    <TimedAssignmentContext.Provider value={contextValue}>
      {renderedChildren}
    </TimedAssignmentContext.Provider>
  );
}

export function TimedAssignmentPanel({ studyMode = false } = {}) {
  const timed = useTimedAssignment();
  if (!timed.enabled || !timed.config) return null;

  const {
    config,
    assignmentKey,
    attemptState,
    cloudState,
    secondsLeft,
    session,
    status,
    warningMessage,
    reviewUnlocked,
    resultStatus,
    resultLoading,
    agreed,
    setAgreed,
    start,
    startBusy,
    retryCloudCheck,
  } = timed;

  const active = attemptState === "active" && secondsLeft > 0;
  const urgent = active && secondsLeft <= 5 * 60;
  const used = ["expired", "submitted"].includes(attemptState);
  const reviewOpen = Boolean(reviewUnlocked);
  const failedReview = reviewOpen && resultStatus === "failed";
  const checking = cloudState === "loading";
  const cloudError = cloudState === "error";
  const isMock = config.mode === "mock";
  const timedLabel = isMock ? "Timed mock exam" : "Timed practice";
  const activityNoun = isMock ? "mock" : "practice";
  // Grammar is study material: show a running clock, but do not repeat
  // failed/submitted attempt banners while the learner is reviewing notes.
  if (studyMode && used && !checking && !cloudError) return null;
  const shownDurationMinutes = attemptState === "active" && session?.durationSeconds
    ? Math.ceil(session.durationSeconds / 60)
    : config.durationMinutes;

  return (
    <section
      data-timed-assignment={assignmentKey || config.level}
      data-a1-timed-mock-exam={config.level === "A1" ? "true" : undefined}
      data-assignment-locked={!active && !reviewOpen ? "true" : "false"}
      data-timed-review-unlocked={reviewOpen ? "true" : "false"}
      data-timed-assignment-state={attemptState}
      style={{
        width: "100%",
        flex: "1 0 100%",
        boxSizing: "border-box",
        border: `1px solid ${urgent ? "#fb7185" : active ? "#93c5fd" : reviewOpen ? "#86efac" : used ? "#cbd5e1" : "#fbbf24"}`,
        borderRadius: 14,
        background: urgent ? "#fff1f2" : active ? "#eff6ff" : reviewOpen ? "#f0fdf4" : used ? "#f8fafc" : "#fffbeb",
        padding: 12,
        display: "grid",
        gap: 9,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ display: "grid", gap: 3 }}>
          <strong style={{ color: urgent ? "#9f1239" : "#1e3a8a" }}>
            {reviewOpen ? `${timedLabel} · review unlocked` : used ? `${timedLabel} · attempt closed` : `${timedLabel} · ${shownDurationMinutes} minutes`}
          </strong>
          <span style={{ color: "#475569", fontSize: 13, lineHeight: 1.45 }}>{config.scope}</span>
        </div>
        {active ? (
          <strong
            aria-live="polite"
            aria-label={`${secondsLeft} seconds remaining`}
            style={{
              color: urgent ? "#be123c" : "#1d4ed8",
              fontSize: 26,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {formatTimedAssignmentTime(secondsLeft)}
          </strong>
        ) : null}
      </div>

      {active ? (
        <div style={{ display: "grid", gap: 4 }}>
          <span style={{ color: urgent ? "#9f1239" : "#1e40af", fontWeight: 800 }}>
            {warningMessage || `${isMock ? "Mock" : "Timed practice"} in progress. The clock continues when you change sections or devices.`}
          </span>
          <span style={{ color: "#475569", fontSize: 12 }}>
            Warnings appear at 10, 5 and 1 minute. At 00:00 Falowen submits the latest saved work automatically.
          </span>
        </div>
      ) : reviewOpen ? (
        <div data-timed-review-mode={failedReview ? "failed" : "passed"} style={{ display: "grid", gap: 4 }}>
          <strong style={{ color: failedReview ? "#9a3412" : "#166534" }}>
            {failedReview ? "Needs improvement · review unlocked" : "Passed · review unlocked"}
          </strong>
          <span style={{ color: failedReview ? "#9a3412" : "#166534", lineHeight: 1.5 }}>
            {failedReview
              ? "Your failed assignment is saved. Reopen the timed sections to review your work and feedback. This is review only: your score and closed timed attempt are preserved; a teacher must authorize another attempt."
              : "You can reopen the timed sections to cross-check your work. The timed attempt remains closed and the timer will not restart."}
          </span>
        </div>
      ) : attemptState === "none" ? (
        <div style={{ display: "grid", gap: 8 }}>
          <p style={{ margin: 0, color: "#78350f", lineHeight: 1.5 }}>
            <strong>{config.preparationLabel || "Preparation sections stay open."}</strong>{" "}
            Timed sections stay locked until you start. Choose a time when you can work without interruption. This is one timed attempt; if a genuine interruption happens, a teacher can reset it.
          </p>
          <label style={{ display: "flex", gap: 8, alignItems: "flex-start", color: "#78350f", fontWeight: 800 }}>
            <input
              type="checkbox"
              checked={agreed}
              disabled={checking || cloudError || startBusy}
              onChange={(event) => setAgreed(event.target.checked)}
            />
            I agree to work independently without StudyBuddy, translators, dictionaries or outside help. I understand that I have {config.durationMinutes} minutes and Falowen will submit my latest saved answers automatically at 00:00.
          </label>
          <button
            type="button"
            disabled={!agreed || checking || cloudError || startBusy}
            onClick={start}
            style={{ ...styles.primaryButton, width: "fit-content", minHeight: 42 }}
          >
            {checking ? "Checking attempt…" : startBusy ? "Starting…" : `Start ${config.durationMinutes}-minute ${activityNoun}`}
          </button>
        </div>
      ) : attemptState === "expired" ? (
        <p style={{ margin: 0, color: "#9f1239", fontWeight: 800, lineHeight: 1.5 }}>
          Time is up. This attempt cannot be restarted. Falowen is submitting the latest saved work; a teacher can reset the attempt if another try is required.
        </p>
      ) : attemptState === "submitted" ? (
        <p style={{ margin: 0, color: resultStatus === "failed" ? "#9f1239" : "#475569", fontWeight: 800, lineHeight: 1.5 }}>
          {resultStatus === "failed"
            ? "This assignment needs improvement. Falowen is waiting to verify the marked result before opening review. A teacher must authorize another timed attempt."
            : resultLoading
              ? "Timed attempt submitted. Falowen is checking your latest result before opening review."
              : "Timed attempt submitted. Timed sections stay locked while the result is pending; marked attempts reopen for review."}
        </p>
      ) : (
        <p style={{ margin: 0, color: "#475569", fontWeight: 700 }}>
          {checking ? "Checking timed-attempt status…" : "Timed attempt status is loading…"}
        </p>
      )}

      {cloudError && !reviewOpen ? (
        <button type="button" onClick={retryCloudCheck} style={{ ...styles.secondaryButton, width: "fit-content" }}>
          Retry checking timed attempt
        </button>
      ) : null}
      {status && !reviewOpen ? <p role="status" style={{ margin: 0, color: "#9f1239", fontWeight: 800 }}>{status}</p> : null}
    </section>
  );
}
