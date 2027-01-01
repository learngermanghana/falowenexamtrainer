import { wantsFalowenLive } from "../services/falowenLivePilotLink";
import FalowenLive from "./FalowenLive";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { formatCurrency } from "../lib/formatters";
import { toDateMs } from "../lib/dateUtils";
import { fetchAttendanceSummary } from "../services/attendanceService";
import { fetchResults } from "../services/resultsService";
import { fetchScoreSummary } from "../services/scoreSummaryService";
import {
  clearStudyBuddyConversationHistory,
  logStudyBuddyUsage,
  readStudyBuddyConversationHistory,
  requestStudyBuddyReply,
} from "../services/studyBuddyService";
import { triggerInteractionFeedback } from "../services/interactionFeedback";
import { splitStudyBuddySafeLinks } from "../services/studyBuddyNavigation";
import "./StudyBuddyBar.css";
import "./StudyBuddyChat.css";
import "./StudyBuddyModes.css";
import StudyBuddyPracticeActions from "./StudyBuddyPracticeActions";
import StudyBuddyNavigationActions from "./StudyBuddyNavigationActions";

const renderStudyBuddyText = (content) => splitStudyBuddySafeLinks(content).map((part, index) =>
  part.href ? (
    <React.Fragment key={index}>
      <a href={part.href} className="study-buddy-chat-safe-link">{part.text}</a>
      {part.suffix}
    </React.Fragment>
  ) : <React.Fragment key={index}>{part.text}</React.Fragment>
);

const PASS_MARK = 60;
const ATTENDANCE_TARGET = 80;
const EXAM_SIMULATION_WINDOW_DAYS = 45;
const COLLAPSED_PLAN_LIMIT = 2;
const GERMAN_KEYS = ["ä", "ö", "ü", "ß"];
const STUDY_BUDDY_LAUNCHER_POSITION_KEY = "studyBuddyLauncherPosition";
const STUDY_BUDDY_LAUNCHER_EDGE_GAP = 8;

const toNumber = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const getWeekStartKey = () => {
  const current = new Date();
  const mondayOffset = (current.getDay() + 6) % 7;
  current.setHours(0, 0, 0, 0);
  current.setDate(current.getDate() - mondayOffset);
  return current.toISOString().slice(0, 10);
};

const readStoredPlanState = (storageKey) => {
  try {
    const stored = localStorage.getItem(storageKey);
    return stored ? JSON.parse(stored) || {} : {};
  } catch (error) {
    return {};
  }
};

const readStoredLauncherPosition = () => {
  if (typeof window === "undefined") return null;
  try {
    const stored = JSON.parse(localStorage.getItem(STUDY_BUDDY_LAUNCHER_POSITION_KEY) || "null");
    if (!Number.isFinite(stored?.left) || !Number.isFinite(stored?.top)) return null;
    return { left: stored.left, top: stored.top };
  } catch (error) {
    return null;
  }
};

const renderStudyBuddyOverlay = (node) => {
  if (typeof document === "undefined" || !document.body) return node;
  return createPortal(node, document.body);
};

const StudyBuddyBar = ({ studentProfile }) => {
  const { i18n, t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const openChatDestination = (path) => {
    setIsDismissed(true);
    setIsCollapsed(true);
    navigate(path);
  };
  const pinLauncherToSafeCorner = /^\/campus\/results\/?$/i.test(location.pathname || "");
  const { idToken, user } = useAuth();
  const locale = i18n.language;
  const quickQuestionInputRef = useRef(null);
  const chatEndRef = useRef(null);
  const launcherRef = useRef(null);
  const launcherDragRef = useRef(null);
  const panelDragRef = useRef(null);
  const [panelDock, setPanelDock] = useState("center");
  const suppressLauncherClickRef = useRef(false);
  const [isCollapsed, setIsCollapsed] = useState(true);
  // Keep workbook content unobstructed until the student deliberately opens
  // Study Buddy from the fixed launcher in the bottom-right corner.
  const [isDismissed, setIsDismissed] = useState(true);
  const [mode, setMode] = useState("type");
  const panelRef = useRef(null);
  const showCall = Boolean(wantsFalowenLive(location.search) && user?.uid && idToken);
  const activeMode = mode === "call" && !showCall ? "type" : mode;
  useEffect(() => { setMode("type"); }, [location.pathname, user?.uid, isDismissed]);
  useEffect(() => {
    const viewport = window.visualViewport;
    const panel = panelRef.current;
    if (isCollapsed || isDismissed || !viewport || !panel) return;
    const resize = () => {
      panel.style.setProperty("--buddy-height", viewport.height + "px");
      panel.style.setProperty("--buddy-offset", Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) + "px");
      panel.dataset.compact = String(viewport.height < 480);
    };
    resize();
    viewport.addEventListener("resize", resize);
    viewport.addEventListener("scroll", resize);
    return () => {
      viewport.removeEventListener("resize", resize);
      viewport.removeEventListener("scroll", resize);
    };
  }, [isCollapsed, isDismissed]);
  // Explicit first-login request: open the existing Study Buddy chat once,
  // then clear the URL flag so future visits remain unobtrusive.
  useEffect(() => {
    const params = new URLSearchParams(location.search || "");
    if (params.get("studyBuddy") !== "open") return;
    setIsDismissed(false);
    setIsCollapsed(false);
    params.delete("studyBuddy");
    navigate({ pathname: location.pathname, search: params.toString() ? `?${params.toString()}` : "" }, { replace: true });
  }, [location.pathname, location.search, navigate]);

  const [launcherPosition, setLauncherPosition] = useState(readStoredLauncherPosition);
  const [isPlanExpanded, setIsPlanExpanded] = useState(false);
  const [isProgressDetailsExpanded, setIsProgressDetailsExpanded] = useState(false);
  const [isHighContrast, setIsHighContrast] = useState(() => {
    try {
      return localStorage.getItem("studyBuddyHighContrast") === "true";
    } catch (error) {
      return false;
    }
  });
  const contentId = "study-buddy-content";
  const progressDetailsId = "study-buddy-progress-details";
  const studentCode =
    studentProfile?.studentcode || studentProfile?.studentCode || studentProfile?.id || "";
  const studentEmail = studentProfile?.email || "";
  const studentName = studentProfile?.name || studentProfile?.fullName || studentProfile?.displayName || "";
  const className = studentProfile?.className || "";
  const weekStartKey = useMemo(() => getWeekStartKey(), []);
  const planStorageKey = useMemo(() => {
    const studentIdentity = studentCode || studentEmail || user?.uid || "guest";
    return `studyBuddyWeeklyPlan:${studentIdentity}:${weekStartKey}`;
  }, [studentCode, studentEmail, user?.uid, weekStartKey]);
  const [completedPlanItems, setCompletedPlanItems] = useState(() => readStoredPlanState(planStorageKey));
  const levelKey = String(studentProfile?.level || studentProfile?.course || "").trim();
  const resolvedLevel = useMemo(() => {
    if (!levelKey) return "";
    const normalized = levelKey
      .split(/[,\s/|]+/)
      .map((entry) => entry.trim())
      .find(Boolean);
    return (normalized || "").toUpperCase();
  }, [levelKey]);
  const [latestResult, setLatestResult] = useState(null);
  const [attendanceSummary, setAttendanceSummary] = useState(null);
  const [recommendedAssignment, setRecommendedAssignment] = useState("");
  const [leaderboardPosition, setLeaderboardPosition] = useState(null);
  const [leaderboardLevel, setLeaderboardLevel] = useState("");

  const trackStudyBuddyEvent = useCallback(
    (event, metadata = {}) =>
      logStudyBuddyUsage({
        event,
        studentCode,
        studentEmail,
        studentName,
        className,
        userId: user?.uid || null,
        level: resolvedLevel,
        weekStart: weekStartKey,
        metadata,
        ...metadata,
      }).catch(() => {}),
    [className, resolvedLevel, studentCode, studentEmail, studentName, user?.uid, weekStartKey]
  );

  const numberFormatter = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const formatTimeUnit = useCallback(
    (unit, count) => t(`common.${unit}`, { count, formattedCount: numberFormatter.format(count) }),
    [numberFormatter, t]
  );
  const formatMoney = useCallback(
    (value) => formatCurrency(value, { locale, maximumFractionDigits: 2 }),
    [locale]
  );
  const latestScore = useMemo(
    () =>
      toNumber(
        latestResult?.score ??
          studentProfile?.latestScore ??
          studentProfile?.latestResultScore ??
          studentProfile?.score ??
          studentProfile?.lastScore
      ),
    [latestResult?.score, studentProfile]
  );
  const attendanceRate = useMemo(
    () =>
      toNumber(
        studentProfile?.attendanceRate ??
          studentProfile?.attendancePercent ??
          studentProfile?.attendancePercentage
      ),
    [studentProfile]
  );
  const attendanceSessions =
    attendanceSummary?.sessions ??
    studentProfile?.attendanceSessions ??
    studentProfile?.attendance?.sessions ??
    null;
  const resultsLabel =
    leaderboardPosition
      ? `#${numberFormatter.format(leaderboardPosition.rank)} / ${numberFormatter.format(leaderboardPosition.total)}${
          leaderboardLevel ? ` (${leaderboardLevel})` : ""
        }`
      : latestScore !== null
      ? t("studyBuddy.metrics.scoreValue", {
          score: numberFormatter.format(latestScore),
        })
      : t("studyBuddy.metrics.noResults");
  const attendanceLabel =
    attendanceRate !== null
      ? t("studyBuddy.metrics.attendancePercent", {
          percent: numberFormatter.format(Math.round(attendanceRate)),
        })
      : attendanceSessions
      ? t("studyBuddy.metrics.attendanceSessions", {
          count: numberFormatter.format(attendanceSessions),
        })
      : t("studyBuddy.metrics.notSynced");
  const [questionInput, setQuestionInput] = useState("");
  const [quickReply, setQuickReply] = useState("");
  const [quickReplyError, setQuickReplyError] = useState("");
  const [conversationHistory, setConversationHistory] = useState([]);
  const [isReplyLoading, setIsReplyLoading] = useState(false);
  const trimmedQuestion = questionInput.trim();
  const isSendDisabled = !trimmedQuestion || isReplyLoading;
  const historyLevel = resolvedLevel || "B1";
  const playOpenFeedback = useCallback(() => {
    triggerInteractionFeedback({ sound: "open" });
  }, []);
  const insertGermanKey = useCallback(
    (character) => {
      const input = quickQuestionInputRef.current;
      setQuestionInput((current) => {
        const start = typeof input?.selectionStart === "number" ? input.selectionStart : current.length;
        const end = typeof input?.selectionEnd === "number" ? input.selectionEnd : current.length;
        window.setTimeout(() => {
          if (!input) return;
          try {
            input.focus({ preventScroll: true });
            const position = start + character.length;
            input.setSelectionRange(position, position);
          } catch (error) {
            input.focus();
          }
        }, 0);
        return `${current.slice(0, start)}${character}${current.slice(end)}`;
      });
      trackStudyBuddyEvent("umlaut_insert", { character, input: "course_book_chat" });
    },
    [trackStudyBuddyEvent]
  );

  useEffect(() => {
    setConversationHistory(readStudyBuddyConversationHistory({ idToken, level: historyLevel }));
  }, [historyLevel, idToken]);

  useEffect(() => {
    if (!conversationHistory.length && !isReplyLoading) return;
    window.setTimeout(() => chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 0);
  }, [conversationHistory, isReplyLoading]);

  const examDaysLeft = useMemo(() => {
    const examDateMs = toDateMs(
      studentProfile?.examDate ||
        studentProfile?.nextExamDate ||
        studentProfile?.examDateIso ||
        studentProfile?.exam?.date ||
        studentProfile?.exam?.startDate
    );
    if (!Number.isFinite(examDateMs)) return null;
    const dayMs = 1000 * 60 * 60 * 24;
    return Math.max(0, Math.ceil((examDateMs - Date.now()) / dayMs));
  }, [studentProfile]);

  const paymentReminder = useMemo(() => {
    const balanceDue = Number(studentProfile?.balanceDue);
    if (!Number.isFinite(balanceDue) || balanceDue <= 0) return null;
    const contractEndMs = toDateMs(studentProfile?.contractEnd);
    if (!Number.isFinite(contractEndMs)) return null;
    const dayMs = 1000 * 60 * 60 * 24;
    const daysLeft = Math.ceil((contractEndMs - Date.now()) / dayMs);
    if (daysLeft < 0 || daysLeft > 15) return null;

    return {
      amount: formatMoney(balanceDue),
      time: formatTimeUnit("day", Math.max(daysLeft, 0)),
    };
  }, [formatMoney, formatTimeUnit, studentProfile?.balanceDue, studentProfile?.contractEnd]);

  useEffect(() => {
    let isMounted = true;

    const loadMetrics = async () => {
      const tasks = [];

      if (studentCode || studentEmail) {
        tasks.push(
          fetchResults({ studentCode, email: studentEmail })
            .then((response) => {
              if (!isMounted) return;
              const results = response?.results || [];
              if (!results.length) {
                setLatestResult(null);
                return;
              }
              const latest = results.reduce((acc, entry) => {
                const entryDate = new Date(entry.date || entry.created_at || 0);
                const accDate = acc ? new Date(acc.date || acc.created_at || 0) : new Date(0);
                if (Number.isNaN(entryDate.getTime())) return acc;
                if (Number.isNaN(accDate.getTime()) || entryDate > accDate) return entry;
                return acc;
              }, null);
              setLatestResult(latest || null);
            })
            .catch(() => {
              if (isMounted) setLatestResult(null);
            })
        );
      }

      if (studentCode) {
        tasks.push(
          fetchScoreSummary({ idToken, studentCode })
            .then((response) => {
              if (!isMounted) return;
              setRecommendedAssignment(response?.student?.nextRecommendation?.label || "");
              const rows = response?.leaderboard?.rows || [];
              setLeaderboardLevel(String(response?.leaderboard?.level || "").trim().toUpperCase());
              const mine = rows.find(
                (row) => String(row.studentCode || "").trim().toLowerCase() === String(studentCode || "").trim().toLowerCase()
              );
              setLeaderboardPosition(mine ? { rank: mine.rank, total: rows.length } : null);
            })
            .catch(() => {
              if (isMounted) setRecommendedAssignment("");
              if (isMounted) setLeaderboardPosition(null);
              if (isMounted) setLeaderboardLevel("");
            })
        );
      } else {
        setRecommendedAssignment("");
        setLeaderboardPosition(null);
        setLeaderboardLevel("");
      }

      if (className && studentCode) {
        tasks.push(
          fetchAttendanceSummary({ className, studentCode, level: resolvedLevel })
            .then((response) => {
              if (isMounted) setAttendanceSummary(response || null);
            })
            .catch(() => {
              if (isMounted) setAttendanceSummary(null);
            })
        );
      } else {
        setAttendanceSummary(null);
      }

      if (tasks.length) {
        await Promise.all(tasks);
      }
    };

    loadMetrics();
    return () => {
      isMounted = false;
    };
  }, [className, idToken, resolvedLevel, studentCode, studentEmail]);

  useEffect(() => {
    setCompletedPlanItems(readStoredPlanState(planStorageKey));
  }, [planStorageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(planStorageKey, JSON.stringify(completedPlanItems));
    } catch (error) {
      // Ignore storage errors (privacy mode, etc.)
    }
  }, [completedPlanItems, planStorageKey]);

  const suggestions = useMemo(() => {
    const tips = [];

    if (latestScore !== null && latestScore < PASS_MARK) {
      tips.push(t("studyBuddy.suggestions.lowScore"));
    }

    if (attendanceRate !== null && attendanceRate < ATTENDANCE_TARGET) {
      tips.push(t("studyBuddy.suggestions.lowAttendance"));
    }

    if (paymentReminder) {
      tips.push(
        t("studyBuddy.suggestions.paymentReminder", {
          amount: paymentReminder.amount,
          time: paymentReminder.time,
        })
      );
    }

    if (!tips.length) {
      tips.push(recommendedAssignment || t("studyBuddy.suggestions.default"));
    }

    return tips;
  }, [attendanceRate, latestScore, paymentReminder, recommendedAssignment, t]);

  const primarySuggestion = suggestions[0];
  const latestAssignmentLabel =
    latestResult?.assignment ||
    latestResult?.assignmentTitle ||
    latestResult?.assignmentName ||
    latestResult?.assignment_id ||
    latestResult?.assignmentId ||
    recommendedAssignment ||
    t("studyBuddy.metrics.latestResult");

  const weeklyPlanItems = useMemo(() => {
    const items = [];
    const addItem = (id, title, helper) => {
      if (!items.some((item) => item.id === id)) {
        items.push({ id, title, helper });
      }
    };

    if (latestScore !== null && latestScore < PASS_MARK) {
      addItem(
        "redoFailed",
        t("studyBuddy.weeklyPlan.items.redoFailed", { assignment: latestAssignmentLabel }),
        t("studyBuddy.weeklyPlan.helpers.redoFailed")
      );
    }

    if (attendanceRate !== null && attendanceRate < ATTENDANCE_TARGET) {
      addItem(
        "attendanceReset",
        t("studyBuddy.weeklyPlan.items.attendanceReset"),
        t("studyBuddy.weeklyPlan.helpers.attendanceReset")
      );
    }

    addItem(
      "grammarRepair",
      t("studyBuddy.weeklyPlan.items.grammarRepair"),
      t("studyBuddy.weeklyPlan.helpers.grammarRepair")
    );
    addItem(
      "writingPractice",
      t("studyBuddy.weeklyPlan.items.writingPractice"),
      t("studyBuddy.weeklyPlan.helpers.writingPractice")
    );
    addItem(
      "vocabRecall",
      t("studyBuddy.weeklyPlan.items.vocabRecall"),
      t("studyBuddy.weeklyPlan.helpers.vocabRecall")
    );

    if (examDaysLeft !== null && examDaysLeft <= EXAM_SIMULATION_WINDOW_DAYS) {
      addItem(
        "examSimulation",
        t("studyBuddy.weeklyPlan.items.examSimulation"),
        t("studyBuddy.weeklyPlan.helpers.examSimulation", {
          days: numberFormatter.format(examDaysLeft),
        })
      );
    }

    return items;
  }, [attendanceRate, examDaysLeft, latestAssignmentLabel, latestScore, numberFormatter, t]);

  const completedPlanCount = weeklyPlanItems.filter((item) => completedPlanItems[item.id]).length;
  const pendingPlanCount = Math.max(weeklyPlanItems.length - completedPlanCount, 0);
  const visibleWeeklyPlanItems = isPlanExpanded ? weeklyPlanItems : weeklyPlanItems.slice(0, COLLAPSED_PLAN_LIMIT);
  const hiddenPlanCount = Math.max(weeklyPlanItems.length - visibleWeeklyPlanItems.length, 0);
  const planNudge =
    pendingPlanCount === 0
      ? t("studyBuddy.weeklyPlan.nudges.allDone")
      : pendingPlanCount === 1
      ? t("studyBuddy.weeklyPlan.nudges.oneLeft")
      : t("studyBuddy.weeklyPlan.nudges.pending", {
          count: numberFormatter.format(pendingPlanCount),
        });

  const togglePlanItem = useCallback(
    (itemId) => {
      const completed = !completedPlanItems[itemId];
      setCompletedPlanItems((previous) => ({
        ...previous,
        [itemId]: completed,
      }));
      triggerInteractionFeedback({ sound: completed ? "success" : "open" });
      logStudyBuddyUsage({
        event: "weekly_plan_toggle",
        studentCode,
        studentEmail,
        studentName,
        className,
        userId: user?.uid || null,
        level: resolvedLevel,
        itemId,
        completed,
        weekStart: weekStartKey,
      }).catch(() => {});
    },
    [className, completedPlanItems, resolvedLevel, studentCode, studentEmail, studentName, user?.uid, weekStartKey]
  );

  const submitQuickQuestion = useCallback(
    async (question) => {
      const trimmed = question.trim();
      if (!trimmed) return;
      const priorHistory = readStudyBuddyConversationHistory({ idToken, level: historyLevel });
      setConversationHistory([...priorHistory, { role: "user", content: trimmed }]);
      setQuestionInput("");
      setIsReplyLoading(true);
      setQuickReply("");
      setQuickReplyError("");
      try {
        await logStudyBuddyUsage({
          event: "quick_question",
          studentCode,
          studentEmail,
          studentName,
          className,
          userId: user?.uid || null,
          level: resolvedLevel,
          questionLength: trimmed.length,
        });
        const response = await requestStudyBuddyReply({
          message: trimmed,
          level: historyLevel,
          idToken,
        });
        setQuickReply(response?.reply || "");
        if (response?.reply) {
          setConversationHistory(readStudyBuddyConversationHistory({ idToken, level: historyLevel }));
          trackStudyBuddyEvent("quick_question_reply", { questionLength: trimmed.length, replyLength: response.reply.length });
          triggerInteractionFeedback({ sound: "success" });
        } else {
          setQuickReplyError(t("studyBuddy.qa.error"));
          triggerInteractionFeedback({ sound: "error" });
        }
      } catch (error) {
        console.error("Study Buddy quick question failed", error);
        setQuickReplyError(error?.message || t("studyBuddy.qa.error"));
        triggerInteractionFeedback({ sound: "error" });
      } finally {
        setIsReplyLoading(false);
      }
    },
    [className, historyLevel, idToken, resolvedLevel, studentCode, studentEmail, studentName, t, trackStudyBuddyEvent, user?.uid]
  );

  const startNewConversation = useCallback(() => {
    clearStudyBuddyConversationHistory({ idToken, level: historyLevel });
    setConversationHistory([]);
    setQuickReply("");
    setQuickReplyError("");
    setQuestionInput("");
    trackStudyBuddyEvent("conversation_reset", { historyLevel });
    triggerInteractionFeedback({ sound: "open" });
    window.setTimeout(() => quickQuestionInputRef.current?.focus(), 0);
  }, [historyLevel, idToken, trackStudyBuddyEvent]);

  const focusQuickQuestion = useCallback(() => {
    setMode("type");
    setIsCollapsed(false);
    trackStudyBuddyEvent("shortcut_click", { shortcutKey: "ask", shortcutLabel: t("studyBuddy.qa.jumpButton", { defaultValue: "Ask AI" }) });
    triggerInteractionFeedback({ sound: "open" });
    window.setTimeout(() => {
      const input = quickQuestionInputRef.current;
      if (!input) return;
      input.scrollIntoView({ behavior: "smooth", block: "center" });
      try {
        input.focus({ preventScroll: true });
      } catch (error) {
        input.focus();
      }
    }, 80);
  }, [t, trackStudyBuddyEvent]);

  const quickLinks = useMemo(
    () => [
      {
        key: "ask",
        label: t("studyBuddy.qa.jumpButton", { defaultValue: "Ask AI" }),
        action: focusQuickQuestion,
      },
      {
        key: "course",
        label: t("studyBuddy.shortcuts.course"),
        action: () => {
          playOpenFeedback();
          trackStudyBuddyEvent("shortcut_click", { shortcutKey: "course", shortcutLabel: t("studyBuddy.shortcuts.course"), destination: "/campus/course" });
          navigate("/campus/course");
        },
      },
      {
        key: "ai",
        label: t("studyBuddy.shortcuts.ai"),
        action: () => {
          playOpenFeedback();
          trackStudyBuddyEvent("shortcut_click", { shortcutKey: "ai", shortcutLabel: t("studyBuddy.shortcuts.ai"), destination: "/campus/grammar" });
          navigate("/campus/grammar");
        },
      },
      {
        key: "calendar",
        label: t("studyBuddy.shortcuts.calendar"),
        action: () => {
          playOpenFeedback();
          trackStudyBuddyEvent("shortcut_click", { shortcutKey: "calendar", shortcutLabel: t("studyBuddy.shortcuts.calendar"), destination: "/exams/study" });
          navigate("/exams/study");
        },
      },
      {
        key: "results",
        label: t("studyBuddy.shortcuts.results", { defaultValue: "My results" }),
        action: () => {
          playOpenFeedback();
          trackStudyBuddyEvent("shortcut_click", { shortcutKey: "results", shortcutLabel: "My results", destination: "/campus/results" });
          navigate("/campus/results");
        },
      },
      {
        key: "exams",
        label: t("studyBuddy.shortcuts.exams"),
        action: () => {
          playOpenFeedback();
          trackStudyBuddyEvent("shortcut_click", { shortcutKey: "exams", shortcutLabel: t("studyBuddy.shortcuts.exams"), destination: "/exams/overview" });
          navigate("/exams/overview");
        },
      },
    ],
    [focusQuickQuestion, navigate, playOpenFeedback, t, trackStudyBuddyEvent]
  );

  const clampLauncherPosition = useCallback((left, top) => {
    if (typeof window === "undefined") return { left, top };
    const launcher = launcherRef.current;
    const width = launcher?.offsetWidth || 120;
    const height = launcher?.offsetHeight || 44;
    const maxLeft = Math.max(STUDY_BUDDY_LAUNCHER_EDGE_GAP, window.innerWidth - width - STUDY_BUDDY_LAUNCHER_EDGE_GAP);
    const navHeight = document.querySelector(".campus-mobile-bottom-nav")?.offsetHeight || 0;
    const maxTop = Math.max(STUDY_BUDDY_LAUNCHER_EDGE_GAP, window.innerHeight - navHeight - height - STUDY_BUDDY_LAUNCHER_EDGE_GAP);
    return {
      left: Math.min(Math.max(STUDY_BUDDY_LAUNCHER_EDGE_GAP, left), maxLeft),
      top: Math.min(Math.max(STUDY_BUDDY_LAUNCHER_EDGE_GAP, top), maxTop),
    };
  }, []);

  useEffect(() => {
    if (!launcherPosition) return undefined;
    try {
      localStorage.setItem(STUDY_BUDDY_LAUNCHER_POSITION_KEY, JSON.stringify(launcherPosition));
    } catch (error) {
      // Ignore storage errors (privacy mode, etc.)
    }

    const keepLauncherOnScreen = () => {
      setLauncherPosition(current => {
        if (!current) return current;
        const next = clampLauncherPosition(current.left, current.top);
        return next.left === current.left && next.top === current.top ? current : next;
      });
    };
    const nav = document.querySelector(".campus-mobile-bottom-nav");
    const observer = nav && typeof ResizeObserver === "function"
      ? new ResizeObserver(keepLauncherOnScreen) : null;
    observer?.observe(nav);
    keepLauncherOnScreen();
    window.addEventListener("resize", keepLauncherOnScreen);
    window.addEventListener("orientationchange", keepLauncherOnScreen);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", keepLauncherOnScreen);
      window.removeEventListener("orientationchange", keepLauncherOnScreen);
    };
  }, [clampLauncherPosition, launcherPosition, location.pathname]);

  const handleLauncherPointerDown = useCallback((event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    launcherDragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originLeft: rect.left,
      originTop: rect.top,
      moved: false,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }, []);

  const handleLauncherPointerMove = useCallback((event) => {
    const drag = launcherDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const deltaX = event.clientX - drag.startX;
    const deltaY = event.clientY - drag.startY;
    if (!drag.moved && Math.hypot(deltaX, deltaY) < 5) return;
    drag.moved = true;
    const next = clampLauncherPosition(drag.originLeft + deltaX, drag.originTop + deltaY);
    setLauncherPosition(next);
  }, [clampLauncherPosition]);

  const finishLauncherDrag = useCallback((event) => {
    const drag = launcherDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (drag.moved) {
      suppressLauncherClickRef.current = true;
      trackStudyBuddyEvent("launcher_drag");
    }
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    launcherDragRef.current = null;
  }, [trackStudyBuddyEvent]);

  useEffect(() => {
    try {
      localStorage.setItem("studyBuddyHighContrast", String(isHighContrast));
    } catch (error) {
      // Ignore storage errors (privacy mode, etc.)
    }
  }, [isHighContrast]);

  const startPanelDrag = (event) => {
    if (isCollapsed || !window.matchMedia?.("(min-width: 901px)").matches ||
        event.button !== 0 || event.target.closest("button, a, input, select, textarea, [role=button]")) return;
    panelDragRef.current = { id: event.pointerId, x: event.clientX };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const movePanelDrag = (event) => {
    const drag = panelDragRef.current;
    if (!drag || drag.id !== event.pointerId) return;
    const delta = event.clientX - drag.x;
    if (Math.abs(delta) >= 24) setPanelDock(delta < 0 ? "left" : "right");
  };

  const stopPanelDrag = (event) => {
    if (panelDragRef.current?.id === event.pointerId) panelDragRef.current = null;
  };

  if (isDismissed) {
    return renderStudyBuddyOverlay(
      <button
        ref={launcherRef}
        data-positioned={launcherPosition && !pinLauncherToSafeCorner ? "true" : undefined}
        className={`study-buddy-reopen${isHighContrast ? " is-high-contrast" : ""}`}
        type="button"
        style={
          launcherPosition && !pinLauncherToSafeCorner
            ? {
                left: `${launcherPosition.left}px`,
                top: `${launcherPosition.top}px`,
                right: "auto",
                bottom: "auto",
              }
            : undefined
        }
        onPointerDown={pinLauncherToSafeCorner ? undefined : handleLauncherPointerDown}
        onPointerMove={pinLauncherToSafeCorner ? undefined : handleLauncherPointerMove}
        onPointerUp={pinLauncherToSafeCorner ? undefined : finishLauncherDrag}
        onPointerCancel={pinLauncherToSafeCorner ? undefined : finishLauncherDrag}
        onClick={() => {
          if (suppressLauncherClickRef.current) {
            suppressLauncherClickRef.current = false;
            return;
          }
          setIsDismissed(false);
          setIsCollapsed(false);
          trackStudyBuddyEvent("reopen");
        }}
        aria-label={t("studyBuddy.actions.reopenAria")}
        title={pinLauncherToSafeCorner ? "Tap to open Study Buddy." : "Drag to move Study Buddy. Tap to open."}
      >
        <svg className="study-buddy-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
          <path d="M6 4h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-8l-6 4v-5a3 3 0 0 1-1-2V7a3 3 0 0 1 3-3Z" />
          <path d="M8 9h8M8 13h5" />
        </svg>
        <span className="study-buddy-label">{t("studyBuddy.actions.reopen")}</span>
      </button>
    );
  }

  return renderStudyBuddyOverlay(
    <section
      className={`study-buddy-bar${isCollapsed ? " is-collapsed" : ""}${
        isHighContrast ? " is-high-contrast" : ""
      }`}
      ref={panelRef}
      data-mode={activeMode}
      data-study-buddy-dock={isCollapsed ? "center" : panelDock}
      aria-label={t("studyBuddy.ariaLabel")}
    >
      <div className="study-buddy-inner">
        <div className="study-buddy-header"
          onPointerDown={startPanelDrag}
          onPointerMove={movePanelDrag}
          onPointerUp={stopPanelDrag}
          onPointerCancel={stopPanelDrag}
          onLostPointerCapture={stopPanelDrag}
        >
          <div>
            <div className="study-buddy-title">{t("studyBuddy.title")}</div>
            <div className="study-buddy-subtitle">{t("studyBuddy.subtitle")}</div>
          </div>
          {!isCollapsed && (
            <div className="study-buddy-dock-controls" role="group" aria-label="Move Study Buddy">
              {[
                ["left", "Dock left", "←"],
                ["center", "Reset position", "↔"],
                ["right", "Dock right", "→"],
              ].map(([position, label, icon]) => (
                <button key={position} className="study-buddy-toggle" type="button"
                  aria-label={label} title={label} aria-pressed={panelDock === position}
                  onClick={() => setPanelDock(position)}
                >{icon}</button>
              ))}
            </div>
          )}
          <div className="study-buddy-buttons">
            <button
              className="study-buddy-toggle"
              type="button"
              onClick={() => {
                const nextCollapsed = !isCollapsed;
                setIsCollapsed(nextCollapsed);
                if (nextCollapsed && window.matchMedia?.("(max-width: 640px)").matches) setIsDismissed(true);
                trackStudyBuddyEvent(nextCollapsed ? "collapse" : "expand");
              }}
              aria-expanded={!isCollapsed}
              aria-controls={contentId}
            >
              {isCollapsed ? t("studyBuddy.actions.expand") : t("studyBuddy.actions.collapse")}
            </button>
            <button
              className="study-buddy-toggle"
              type="button"
              onClick={() => {
                setIsHighContrast((prev) => {
                  const next = !prev;
                  trackStudyBuddyEvent("high_contrast_toggle", { enabled: next });
                  return next;
                });
              }}
              aria-pressed={isHighContrast}
            >
              {isHighContrast ? t("studyBuddy.actions.contrastOff") : t("studyBuddy.actions.contrastOn")}
            </button>
            <button
              className="study-buddy-toggle"
              type="button"
              onClick={() => {
                setIsDismissed(true);
                setIsCollapsed(true);
                trackStudyBuddyEvent("dismiss");
              }}
            >
              {t("studyBuddy.actions.dismiss")}
            </button>
          </div>
        </div>

        {!isCollapsed && (
          <div className="buddy-modes" role="group" aria-label="Study Buddy tools">
            {[
              ["type", "Type", "M4 4h16v12H9l-5 4z M8 8h8 M8 12h5"],
              ...(showCall ? [["call", "Call", "M5 3h4l2 5-3 2a16 16 0 0 0 6 6l2-3 5 2v4q0 2-3 2C10 20 4 14 3 6q0-3 2-3Z"]] : []),
              ["more", "More", "M5 12h.1 M12 12h.1 M19 12h.1"],
            ].map(([key, label, path]) => (
              <button type="button" key={key} aria-pressed={activeMode === key}
                onClick={() => {
                  setMode(key);
                  if (key === "type" && activeMode === "type") quickQuestionInputRef.current?.focus();
                }}>
                <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none"
                  stroke="currentColor" strokeWidth={key === "more" ? 4 : 1.9} strokeLinecap="round" strokeLinejoin="round">
                  <path d={path} />
                </svg>
                {label}
              </button>
            ))}
          </div>
        )}
        <div className="study-buddy-shortcuts" aria-label={t("studyBuddy.shortcuts.ariaLabel")}>
          {quickLinks.map((link) => (
            <button key={link.key} className={`study-buddy-shortcut study-buddy-shortcut--${link.key}`} type="button" onClick={link.action}>
              {link.label}
            </button>
          ))}
        </div>

        <div id={contentId} className="study-buddy-details" hidden={isCollapsed}>
          {activeMode === "call" && !isCollapsed && showCall && (
            <FalowenLive key={user.uid + location.pathname} location={location} token={idToken} />
          )}
          <div className="study-buddy-qa study-buddy-qa-priority">
            <div className="study-buddy-chat-heading">
              <div>
                <p className="study-buddy-qa-title">{t("studyBuddy.qa.title")}</p>
                <p className="study-buddy-chat-subtitle">Ask a question, then continue with a follow-up.</p>
              </div>
              {conversationHistory.length ? (
                <button className="study-buddy-new-chat" type="button" onClick={startNewConversation} disabled={isReplyLoading}>
                  New conversation
                </button>
              ) : null}
            </div>

            {conversationHistory.length ? (
              <div className="study-buddy-chat-history" aria-live="polite" aria-label="Study Buddy conversation">
                {conversationHistory.map((entry, index) => (
                  <div
                    className={`study-buddy-chat-row study-buddy-chat-row--${entry.role}`}
                    key={`${entry.role}-${index}-${entry.content.slice(0, 24)}`}
                  >
                    <div className="study-buddy-chat-speaker">{entry.role === "assistant" ? "Study Buddy" : "You"}</div>
                    <div className="study-buddy-chat-bubble">{renderStudyBuddyText(entry.content)}</div>
                    {entry.role === "assistant" && index === conversationHistory.length - 1 ? <StudyBuddyPracticeActions history={conversationHistory} disabled={isReplyLoading} onAction={submitQuickQuestion} /> : null}
                    {entry.role === "assistant" ? <StudyBuddyNavigationActions content={entry.content} onNavigate={openChatDestination} /> : null}
                  </div>
                ))}
                {isReplyLoading ? (
                  <div className="study-buddy-chat-row study-buddy-chat-row--assistant">
                    <div className="study-buddy-chat-speaker">Study Buddy</div>
                    <div className="study-buddy-chat-bubble study-buddy-chat-typing">{t("studyBuddy.qa.loading")}</div>
                  </div>
                ) : null}
                <div ref={chatEndRef} />
              </div>
            ) : (
              <div className="study-buddy-chat-empty">
                <strong>What would you like to practise?</strong>
                <span>Ask about your lesson or paste a sentence to check.</span>
              </div>
            )}

            <form
              className="study-buddy-qa-form"
              onSubmit={(event) => {
                event.preventDefault();
                submitQuickQuestion(questionInput);
              }}
            >
              <textarea
                ref={quickQuestionInputRef}
                className="study-buddy-qa-input"
                rows={2}
                aria-label="Message Study Buddy"
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && window.matchMedia?.("(pointer:fine)").matches) {
                    event.preventDefault();
                    if (!isSendDisabled) submitQuickQuestion(questionInput);
                  }
                }}
                value={questionInput}
                placeholder={conversationHistory.length ? "Ask a follow-up question…" : t("studyBuddy.qa.placeholder")}
                onChange={(event) => setQuestionInput(event.target.value)}
                disabled={isReplyLoading}
              />
              <button className="study-buddy-qa-button" type="submit" disabled={isSendDisabled}>
                {t("studyBuddy.qa.send")}
              </button>
            </form>
            <div className="study-buddy-german-keys" aria-label="German keys">
              <span>German keys:</span>
              {GERMAN_KEYS.map((character) => (
                <button key={character} type="button" onClick={() => insertGermanKey(character)} disabled={isReplyLoading}>
                  {character}
                </button>
              ))}
            </div>
            <div className="study-buddy-qa-meta">
              <p className="study-buddy-qa-helper">{t("studyBuddy.qa.helper")}</p>
            </div>
            {quickReplyError ? (
              <p className="study-buddy-qa-response study-buddy-chat-error" aria-live="polite">
                {quickReplyError}
              </p>
            ) : null}
          </div>

          <div className="study-buddy-insight study-buddy-next-up">
            <p className="study-buddy-label">{t("studyBuddy.insights.nextUp")}</p>
            <div className="study-buddy-value">{primarySuggestion}</div>
          </div>

          <button
            type="button"
            className="study-buddy-progress-toggle"
            aria-expanded={isProgressDetailsExpanded}
            aria-controls={progressDetailsId}
            onClick={() => {
              const nextExpanded = !isProgressDetailsExpanded;
              setIsProgressDetailsExpanded(nextExpanded);
              trackStudyBuddyEvent(nextExpanded ? "progress_details_expand" : "progress_details_collapse");
              triggerInteractionFeedback({ sound: nextExpanded ? "open" : "close" });
            }}
          >
            {isProgressDetailsExpanded
              ? t("studyBuddy.actions.hideProgressDetails")
              : t("studyBuddy.actions.showProgressDetails")}
          </button>

          <div
            id={progressDetailsId}
            className={`study-buddy-progress-details${isProgressDetailsExpanded ? " is-expanded" : ""}`}
          >
            <div className="study-buddy-progress-heading">
              <p className="study-buddy-qa-title">{t("studyBuddy.insights.progressDetails")}</p>
            </div>
            <div className="study-buddy-insights study-buddy-progress-insights">
              <div className="study-buddy-insight">
                <p className="study-buddy-label">{t("studyBuddy.insights.results")}</p>
                <div className="study-buddy-value">{resultsLabel}</div>
              </div>
              <div className="study-buddy-insight">
                <p className="study-buddy-label">{t("studyBuddy.insights.attendance")}</p>
                <div className="study-buddy-value">{attendanceLabel}</div>
              </div>
            </div>

            <div className="study-buddy-plan">
              <div className="study-buddy-plan-header">
                <div>
                  <p className="study-buddy-qa-title">{t("studyBuddy.weeklyPlan.title")}</p>
                  <p className="study-buddy-plan-progress">{t("studyBuddy.weeklyPlan.description")}</p>
                </div>
                <p className="study-buddy-plan-progress">
                  {t("studyBuddy.weeklyPlan.progress", {
                    done: numberFormatter.format(completedPlanCount),
                    total: numberFormatter.format(weeklyPlanItems.length),
                  })}
                </p>
              </div>
              <ul className="study-buddy-plan-list">
                {visibleWeeklyPlanItems.map((item) => {
                  const isComplete = Boolean(completedPlanItems[item.id]);
                  return (
                    <li key={item.id} className="study-buddy-plan-item">
                      <button
                        type="button"
                        className={`study-buddy-plan-check${isComplete ? " is-complete" : ""}`}
                        aria-pressed={isComplete}
                        onClick={() => togglePlanItem(item.id)}
                      >
                        {isComplete ? "✓" : "+"}
                      </button>
                      <div>
                        <p className="study-buddy-plan-item-title">{item.title}</p>
                        <p className="study-buddy-plan-item-helper">{item.helper}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {hiddenPlanCount > 0 ? (
                <button
                  type="button"
                  className="study-buddy-plan-more"
                  onClick={() => {
                    setIsPlanExpanded(true);
                    trackStudyBuddyEvent("weekly_plan_expand", { hiddenPlanCount });
                  }}
                >
                  {t("studyBuddy.weeklyPlan.showAll", {
                    count: numberFormatter.format(hiddenPlanCount),
                    defaultValue: `View ${numberFormatter.format(hiddenPlanCount)} more tasks`,
                  })}
                </button>
              ) : isPlanExpanded && weeklyPlanItems.length > COLLAPSED_PLAN_LIMIT ? (
                <button
                  type="button"
                  className="study-buddy-plan-more"
                  onClick={() => {
                    setIsPlanExpanded(false);
                    trackStudyBuddyEvent("weekly_plan_collapse");
                  }}
                >
                  {t("studyBuddy.weeklyPlan.showLess", { defaultValue: "Show fewer tasks" })}
                </button>
              ) : null}
              <p className="study-buddy-plan-nudge">{planNudge}</p>
            </div>
          </div>
        </div>
        {!isCollapsed ? (
          <button
            type="button"
            className="study-buddy-mobile-close"
            onClick={() => {
              setIsCollapsed(true);
              setIsDismissed(true);
              trackStudyBuddyEvent("collapse", { source: "mobile_close" });
            }}
            aria-label={t("studyBuddy.actions.collapse")}
          >
            {t("studyBuddy.actions.collapse")}
          </button>
        ) : null}
      </div>
    </section>
  );
};

export default StudyBuddyBar;
