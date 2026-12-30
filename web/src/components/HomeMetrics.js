import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { fetchAttendanceSummary } from "../services/attendanceService";
import { getCourseScheduleAssignmentMetadata } from "../data/assignmentMetadata";
import { fetchScoreSummary } from "../services/scoreSummaryService";
import { useAuth } from "../context/AuthContext";
import { styles } from "../styles";
import { PillBadge, PrimaryActionBar, SectionHeader, StatCard } from "./ui";
import { detectLevelKey } from "../lib/day0Workbook";
import { formatCourseAttendanceProgress } from "../utils/courseAttendanceProgress";

const labelOf = (entry) => {
  if (!entry) return "";
  if (typeof entry === "string") return entry;
  return String(entry.label || entry.assignment || "").trim();
};

const formatList = (items = [], maxItems = 3, t) => {
  const labels = (items || []).map(labelOf).filter(Boolean);
  if (!labels.length) return t("homeMetrics.list.none");
  if (labels.length <= maxItems) {
    if (labels.length === 1) return labels[0];
    if (labels.length === 2) return t("homeMetrics.list.two", { first: labels[0], second: labels[1] });
    return t("homeMetrics.list.many", { items: labels.slice(0, -1).join(", "), last: labels[labels.length - 1] });
  }
  const shown = labels.slice(0, maxItems);
  return t("homeMetrics.list.more", { items: shown.join(", "), count: labels.length - maxItems });
};

const extractIdentifiers = (value = "") => {
  const matches = String(value || "").match(/\d+(?:\.\d+)?/g) || [];
  return matches.map((item) => item.trim()).filter(Boolean);
};

const PASS_MARK = 60;

const getScoreFromGoal = (goal = "") => {
  const text = String(goal);
  const fractionMatch = text.match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
  if (fractionMatch) {
    const score = Number(fractionMatch[1]);
    const total = Number(fractionMatch[2]);
    if (Number.isFinite(score) && Number.isFinite(total) && total > 0) {
      return { score, total, percent: (score / total) * 100 };
    }
  }
  const percentMatch = text.match(/(\d+(?:\.\d+)?)\s*%/);
  if (percentMatch) {
    const percent = Number(percentMatch[1]);
    if (Number.isFinite(percent)) {
      return { percent };
    }
  }
  return null;
};

const isPassingScoreGoal = (goal = "") => {
  const scoreInfo = getScoreFromGoal(goal);
  if (!scoreInfo) return false;
  if (Number.isFinite(scoreInfo.percent)) return scoreInfo.percent >= PASS_MARK;
  if (Number.isFinite(scoreInfo.score)) return scoreInfo.score >= PASS_MARK;
  return false;
};

const completionIdentifiersByLevel = {
  A1: "14.1",
  A2: "10.28",
  B1: "10.28",
  B2: "10.28",
};

const COURSE_COMPLETION_CALENDAR_KEY = "falowen_course_completion_calendar_download";

const extractCanonicalAssignmentIds = (entry = {}, level = "") => {
  const ids = Array.isArray(entry?.identifiers) ? entry.identifiers : [];
  const normalizedLevel = String(level || "").toUpperCase();
  const normalized = ids
    .map((id) => String(id || "").trim().toUpperCase())
    .filter(Boolean)
    .map((id) => {
      if (/^(A1|A2|B1|B2|C1|C2)-/.test(id)) return id;
      return normalizedLevel ? `${normalizedLevel}-${id}` : id;
    });
  return Array.from(new Set(normalized));
};

const getDictionaryEntries = (entry = {}, level = "") => {
  const canonicalIds = extractCanonicalAssignmentIds(entry, level);
  if (!canonicalIds.length) return [];

  return canonicalIds
    .map((canonicalId) => {
      const chapter = canonicalId.split("-").slice(1).join("-");
      return getCourseScheduleAssignmentMetadata({
        level,
        assignmentId: canonicalId,
        chapter,
      });
    })
    .filter(Boolean)
    .sort((a, b) => {
      const aDay = Number(a?.assignmentDay || 0);
      const bDay = Number(b?.assignmentDay || 0);
      if (aDay !== bDay) return aDay - bDay;
      return String(a?.chapter || "").localeCompare(String(b?.chapter || ""));
    });
};

const buildDictionaryLabel = (entry = {}, level = "") => {
  if (entry?.label && entry?.displayDay !== undefined) return entry.label;

  const scheduleEntries = getDictionaryEntries(entry, level);
  const topics = scheduleEntries.map((scheduleEntry) => scheduleEntry?.topic || "").filter(Boolean);
  if (!topics.length) return entry?.label || "";

  const firstEntry = scheduleEntries[0] || {};
  const day = Number(firstEntry.displayDay ?? entry?.displayDay ?? firstEntry.assignmentDay ?? entry?.dayNumber);
  const chapters = Array.from(
    new Set(scheduleEntries.map((scheduleEntry) => scheduleEntry?.displayChapter || scheduleEntry?.chapter || "").filter(Boolean))
  );
  const dayPrefix = Number.isFinite(day) && day > 0 ? `Day ${day}${chapters.length ? ` ${chapters.join(" + ")}` : ""}: ` : "";
  const mergedTopic = Array.from(new Set(topics)).join(" + ");
  return `${dayPrefix}${mergedTopic}`.trim();
};

const buildDictionaryGoal = (entry = {}, level = "") => {
  const scheduleEntries = getDictionaryEntries(entry, level);
  return scheduleEntries.find((scheduleEntry) => scheduleEntry?.goal)?.goal || entry?.goal || "";
};

const HomeMetrics = ({ studentProfile, embedded = false }) => {
  const { t } = useTranslation();
  const { idToken, user } = useAuth();
  const navigate = useNavigate();

  const [attendance, setAttendance] = useState({ sessions: 0, hours: 0 });
  const [assignmentStats, setAssignmentStats] = useState(null);
  const [leaderboard, setLeaderboard] = useState(null);
  const [leaderboardGeneratedAt, setLeaderboardGeneratedAt] = useState("");
  const [loading, setLoading] = useState(false);
  const [refreshError, setRefreshError] = useState("");
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  const className = studentProfile?.className || "";
  const studentCode =
    studentProfile?.studentcode || studentProfile?.studentCode || studentProfile?.id || "";
  const levelKey = detectLevelKey(studentProfile);
  const attendanceProgress = useMemo(
    () => formatCourseAttendanceProgress({ attended: attendance.sessions, level: levelKey }),
    [attendance.sessions, levelKey]
  );
  const shouldShowHomeMetrics = ["A1", "A2", "B1"].includes(levelKey);
  const isMountedRef = useRef(true);
  const lastRefreshAtRef = useRef(0);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const refreshMetrics = useCallback(async () => {
    const now = Date.now();
    if (now - lastRefreshAtRef.current < 2000) return;
    lastRefreshAtRef.current = now;

    if (!className && !studentCode) {
      if (isMountedRef.current) {
        setAttendance({ sessions: 0, hours: 0 });
        setAssignmentStats(null);
        setRefreshError("");
        setLeaderboard(null);
        setLeaderboardGeneratedAt("");
      }
      return;
    }

    if (isMountedRef.current) {
      setLoading(true);
      setRefreshError("");
    }

    try {
      const [attendanceResult, scoreResult] = await Promise.allSettled([
        fetchAttendanceSummary({ className, studentCode, studentUid: user?.uid, level: levelKey }),
        studentCode ? fetchScoreSummary({ idToken, studentCode }) : Promise.resolve(null),
      ]);

      if (!isMountedRef.current) return;

      if (attendanceResult.status === "fulfilled") {
        setAttendance(attendanceResult.value || { sessions: 0, hours: 0 });
      } else {
        setAttendance({ sessions: 0, hours: 0 });
      }

      if (scoreResult.status === "fulfilled") {
        const scoreResponse = scoreResult.value;
        setAssignmentStats(scoreResponse?.student || null);
        setLeaderboard(scoreResponse?.leaderboard || null);
        setLeaderboardGeneratedAt(scoreResponse?.generatedAt || "");
      } else {
        setAssignmentStats(null);
        setLeaderboard(null);
        setLeaderboardGeneratedAt("");
      }

      setRefreshError(attendanceResult.status === "rejected" ? t("homeMetrics.refreshError") : "");
    } catch (error) {
      if (!isMountedRef.current) return;
      setRefreshError(t("homeMetrics.refreshError"));
    } finally {
      if (isMountedRef.current) setLoading(false);
    }
  }, [className, idToken, levelKey, studentCode, t, user?.uid]);

  useEffect(() => {
    refreshMetrics();
  }, [refreshMetrics]);

  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "visible") refreshMetrics();
    };
    const handleFocus = () => refreshMetrics();

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [refreshMetrics]);

  const missedAssignments = useMemo(
    () =>
      (assignmentStats?.missedAssignments || []).map((entry) => ({
        ...entry,
        label: buildDictionaryLabel(entry, levelKey) || entry?.label,
      })),
    [assignmentStats, levelKey]
  );
  const jumpedAssignments = useMemo(() => {
    const jumped = assignmentStats?.jumpedAssignments;
    if (!Array.isArray(jumped) || jumped.length === 0) return missedAssignments;
    return jumped.map((entry) => ({
      ...entry,
      label: buildDictionaryLabel(entry, levelKey) || entry?.label,
    }));
  }, [assignmentStats, levelKey, missedAssignments]);
  const failedAssignments = useMemo(
    () =>
      (assignmentStats?.failedAssignments || []).map((entry) => ({
        ...entry,
        label: buildDictionaryLabel(entry, levelKey) || entry?.label,
      })),
    [assignmentStats, levelKey]
  );
  const blocked = Boolean(assignmentStats?.recommendationBlocked);
  const nextObj = useMemo(() => {
    const next = assignmentStats?.nextRecommendation;
    if (!next) return null;
    return {
      ...next,
      label: buildDictionaryLabel(next, levelKey) || next?.label,
      goal: buildDictionaryGoal(next, levelKey) || next?.goal,
    };
  }, [assignmentStats, levelKey]);

  const isCourseCompleter = useMemo(() => {
    const targetIdentifier = completionIdentifiersByLevel[levelKey];
    if (!targetIdentifier || !assignmentStats?.lastAssignment) return false;
    return extractIdentifiers(assignmentStats.lastAssignment).includes(targetIdentifier);
  }, [assignmentStats?.lastAssignment, levelKey]);

  const completionStorageKey = useMemo(() => {
    const codeKey = String(studentCode || "guest").toLowerCase();
    const level = levelKey || "level";
    return `${COURSE_COMPLETION_CALENDAR_KEY}:${codeKey}:${level}`;
  }, [levelKey, studentCode]);

  const [hasPromptedCompletion, setHasPromptedCompletion] = useState(() => {
    try {
      return localStorage.getItem(completionStorageKey) === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!completionStorageKey) return;
    try {
      setHasPromptedCompletion(localStorage.getItem(completionStorageKey) === "true");
    } catch {
      setHasPromptedCompletion(false);
    }
  }, [completionStorageKey]);

  useEffect(() => {
    if (embedded || !isCourseCompleter || hasPromptedCompletion) return;
    try {
      localStorage.setItem(completionStorageKey, "true");
    } catch {
      // ignore storage failures
    }
    setHasPromptedCompletion(true);
    navigate("/exams/study?force=1", { state: { forceDownload: true, source: "course-complete" } });
  }, [embedded, completionStorageKey, hasPromptedCompletion, isCourseCompleter, navigate]);

  const recommendedNext = useMemo(() => {
    if (blocked) {
      const firstFail = failedAssignments[0];
      return firstFail
        ? t("homeMetrics.nextRecommendation.redoFirst", { item: labelOf(firstFail) })
        : t("homeMetrics.nextRecommendation.redoFailed");
    }

    if (nextObj?.label) {
      if (isPassingScoreGoal(nextObj.goal)) {
        return t("homeMetrics.nextRecommendation.allCaughtUp");
      }
      return nextObj.label;
    }

    if (jumpedAssignments.length) return labelOf(jumpedAssignments[0]);

    // If we have any stats at all and nothing is pending, you're caught up.
    if (assignmentStats) return t("homeMetrics.nextRecommendation.allCaughtUp");

    return t("homeMetrics.nextRecommendation.startDayOne");
  }, [assignmentStats, blocked, failedAssignments, jumpedAssignments, nextObj, t]);

  const failedIdentifiersText = useMemo(() => {
    const ids = assignmentStats?.failedIdentifiers || [];
    return ids.length ? ids.join(", ") : "";
  }, [assignmentStats]);

  const nextRecommendationHelper = useMemo(() => {
    if (blocked) {
      return failedIdentifiersText
        ? t("homeMetrics.nextRecommendation.blockedWithIds", { items: failedIdentifiersText })
        : t("homeMetrics.nextRecommendation.blocked");
    }
    if (nextObj?.selfStudy) {
      return t("homeMetrics.nextRecommendation.selfStudyHelper", {
        title: nextObj.title || nextObj.label,
        defaultValue: "Complete this self-study lesson and mark it complete in the Course Book to unlock the next item.",
      });
    }
    if (nextObj?.goal && !isPassingScoreGoal(nextObj.goal)) {
      return t("homeMetrics.nextRecommendation.goal", { goal: nextObj.goal });
    }
    return t("homeMetrics.nextRecommendation.defaultHelper");
  }, [blocked, failedIdentifiersText, nextObj, t]);

  const leaderboardRows = useMemo(() => leaderboard?.rows || [], [leaderboard]);
  const qualificationMinimum = leaderboard?.qualificationMinimum ?? 3;
  const topLeaderboardRows = useMemo(() => leaderboardRows.slice(0, 10), [leaderboardRows]);
  const leaderboardUpdatedLabel = useMemo(() => {
    if (!leaderboardGeneratedAt) return "";
    const parsed = new Date(leaderboardGeneratedAt);
    if (Number.isNaN(parsed.getTime())) return "";
    return t("homeMetrics.leaderboard.updated", { date: parsed.toLocaleString() });
  }, [leaderboardGeneratedAt, t]);
  const myLeaderboardEntry = useMemo(() => {
    const normalizedCode = String(studentCode || "").toLowerCase();
    return leaderboardRows.find((row) => String(row.studentCode || "").toLowerCase() === normalizedCode) || null;
  }, [leaderboardRows, studentCode]);
  const normalizedStudentCode = String(studentCode || "").toLowerCase();
  const leaderboardQuickSummary = useMemo(() => {
    if (!leaderboardRows.length) return t("homeMetrics.leaderboard.none");
    if (myLeaderboardEntry) {
      return t("homeMetrics.leaderboard.summarySelf", {
        rank: myLeaderboardEntry.rank,
        total: leaderboardRows.length,
        passed: myLeaderboardEntry.completedCount,
        expected: Math.round((myLeaderboardEntry.expectedPoints || 0) / 100),
        points: myLeaderboardEntry.totalScore,
      });
    }
    return t("homeMetrics.leaderboard.summaryOther", { total: leaderboardRows.length });
  }, [leaderboardRows, myLeaderboardEntry, t]);

  const formatCountedList = useCallback(
    (items = []) => {
      const list = formatList(items, 3, t);
      if (!items.length) return list;
      return `${items.length} · ${list}`;
    },
    [t]
  );

  const missedHelperText = useMemo(() => t("homeMetrics.missed.helper", { defaultValue: "Earlier tutor assignments or self-study lessons you skipped in the visible Course Book order." }), [t]);

  return (
    <section style={{ ...styles.card, display: "grid", gap: 12, gridTemplateColumns: "minmax(0, 1fr)", overflowWrap: "anywhere" }}>
      {!shouldShowHomeMetrics ? (
        <p style={{ ...styles.helperText, margin: 0 }}>
          Home metrics are currently available for A1, A2, and B1. B2 and C1 students should start with Day 0 above.
        </p>
      ) : null}

      {shouldShowHomeMetrics ? (
        <>
      {isCourseCompleter ? (
        <div style={{ ...styles.card, marginBottom: 0, border: "1px solid #fdba74", background: "#fff7ed" }}>
          <SectionHeader
            eyebrow={t("homeMetrics.courseComplete.eyebrow")}
            title={t("homeMetrics.courseComplete.title")}
            actions={
              <PrimaryActionBar align="flex-end">
                <button
                  type="button"
                  onClick={() => navigate("/exams/study?force=1", { state: { forceDownload: true } })}
                  style={styles.primaryButton}
                >
                  {t("homeMetrics.courseComplete.cta")}
                </button>
              </PrimaryActionBar>
            }
          />
          <p style={{ ...styles.helperText, margin: "6px 0 0 0" }}>
            {t("homeMetrics.courseComplete.helper")}
          </p>
        </div>
      ) : null}
      {embedded ? (
        <PrimaryActionBar align="flex-end" wrap>
          {refreshError && <PillBadge tone="warning">{refreshError}</PillBadge>}
          <button type="button" onClick={refreshMetrics} disabled={loading} style={styles.secondaryButton}>
            {t(loading ? "homeMetrics.section.refreshing" : "homeMetrics.section.refreshCta")}
          </button>
        </PrimaryActionBar>
      ) : <SectionHeader
        eyebrow={t("homeMetrics.section.eyebrow")}
        title={t("homeMetrics.section.title")}
        actions={
          <PrimaryActionBar align="flex-end" wrap>
            {isCourseCompleter ? (
              <PillBadge tone="success">{t("homeMetrics.section.courseCompleter")}</PillBadge>
            ) : null}
            {loading ? <PillBadge tone="info">{t("homeMetrics.section.refreshing")}</PillBadge> : null}
            {refreshError ? <PillBadge tone="warning">{refreshError}</PillBadge> : null}
            <button
              type="button"
              onClick={refreshMetrics}
              disabled={loading}
              style={{ ...styles.secondaryButton, padding: "8px 12px" }}
            >
              {t("homeMetrics.section.refreshCta")}
            </button>
          </PrimaryActionBar>
        }
      />}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 240px), 1fr))", gap: 12 }}>
        <StatCard
          label={t("homeMetrics.attendance.label")}
          value={
            attendanceProgress.expectedSessions > 0
              ? t("homeMetrics.attendance.progress", {
                  attended: attendanceProgress.attendedSessions,
                  total: attendanceProgress.expectedSessions,
                  defaultValue: "{{attended}}/{{total}} sessions",
                })
              : t("homeMetrics.attendance.sessions", { count: attendanceProgress.attendedSessions })
          }
          helper={t("homeMetrics.attendance.hours", { count: attendance.hours })}
          tone="info"
        />
        {(!embedded || blocked) && <StatCard
          label={t("homeMetrics.nextRecommendation.label")}
          value={recommendedNext}
          helper={nextRecommendationHelper}
          tone="warning"
        />}
        <StatCard
          label={t("homeMetrics.missed.label")}
          value={formatCountedList(jumpedAssignments)}
          helper={missedHelperText}
          tone="neutral"
        />
        <StatCard
          label={t("homeMetrics.failed.label")}
          value={formatCountedList(failedAssignments)}
          helper={t("homeMetrics.failed.helper")}
          tone="error"
        />
      </div>

      {assignmentStats ? (
        <div style={{ ...styles.helperText, margin: 0 }}>
          {t("homeMetrics.weeklySummary", {
            assignments: assignmentStats.weekAssignments || 0,
            attempts: assignmentStats.weekAttempts || 0,
            streak: assignmentStats.streakDays || 0,
            last: assignmentStats.lastAssignment || "–",
            retries: assignmentStats.retriesThisWeek || 0,
          })}
        </div>
      ) : null}

      {leaderboard ? (
        <div style={{ display: "grid", gap: 8 }}>
          <div style={{ display: "flex", justifyContent: "flex-start" }}>
            <button
              type="button"
              onClick={() => setShowLeaderboard((prev) => !prev)}
              style={{ ...styles.secondaryButton, padding: "8px 12px" }}
              aria-expanded={showLeaderboard}
            >
              {showLeaderboard ? t("homeMetrics.leaderboard.hide") : t("homeMetrics.leaderboard.view")}
            </button>
          </div>

          {!showLeaderboard ? (
            <div style={{ ...styles.helperText, margin: 0 }}>
              {leaderboardQuickSummary}
              {leaderboardUpdatedLabel ? ` ${leaderboardUpdatedLabel}` : ""}
            </div>
          ) : null}

          {showLeaderboard ? (
            <>
              <div style={{ ...styles.helperText, margin: 0 }}>
                {t("homeMetrics.leaderboard.details", {
                  level: leaderboard.level || levelKey || t("homeMetrics.leaderboard.levelFallback"),
                  minimum: qualificationMinimum,
                })}
                {leaderboardUpdatedLabel ? ` · ${leaderboardUpdatedLabel}` : ""}
              </div>

              {assignmentStats && (assignmentStats.completedCount || 0) < qualificationMinimum ? (
                <div style={{ ...styles.helperText, margin: 0, fontStyle: "italic" }}>
                  {t("homeMetrics.leaderboard.joinSoon", { minimum: qualificationMinimum })}
                </div>
              ) : null}

              {leaderboardRows.length === 0 ? (
                <div style={{ ...styles.helperText, margin: 0 }}>{t("homeMetrics.leaderboard.none")}</div>
              ) : (
                <div style={{ display: "grid", gap: 6 }}>
                  {myLeaderboardEntry ? (
                    <div style={{ ...styles.helperText, margin: 0 }}>
                      {t("homeMetrics.leaderboard.detailSelf", {
                        rank: myLeaderboardEntry.rank,
                        total: leaderboardRows.length,
                        passed: myLeaderboardEntry.completedCount,
                        expected: Math.round((myLeaderboardEntry.expectedPoints || 0) / 100),
                        failed: myLeaderboardEntry.failedCount || 0,
                        points: myLeaderboardEntry.totalScore,
                        expectedPoints: myLeaderboardEntry.expectedPoints || 0,
                      })}
                    </div>
                  ) : (
                    <div style={{ ...styles.helperText, margin: 0 }}>
                      {t("homeMetrics.leaderboard.qualifiedCount", { total: leaderboardRows.length })}
                    </div>
                  )}
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                      <thead>
                        <tr style={{ textAlign: "left", color: "#6B7280" }}>
                          <th style={{ padding: "6px 8px", borderBottom: "1px solid #e5e7eb" }}>
                            {t("homeMetrics.leaderboard.headers.rank")}
                          </th>
                          <th style={{ padding: "6px 8px", borderBottom: "1px solid #e5e7eb" }}>
                            {t("homeMetrics.leaderboard.headers.name")}
                          </th>
                          <th style={{ padding: "6px 8px", borderBottom: "1px solid #e5e7eb" }}>
                            {t("homeMetrics.leaderboard.headers.passed")}
                          </th>
                          <th style={{ padding: "6px 8px", borderBottom: "1px solid #e5e7eb" }}>
                            {t("homeMetrics.leaderboard.headers.failed")}
                          </th>
                          <th style={{ padding: "6px 8px", borderBottom: "1px solid #e5e7eb" }}>
                            {t("homeMetrics.leaderboard.headers.totalScore")}
                          </th>
                          <th style={{ padding: "6px 8px", borderBottom: "1px solid #e5e7eb" }}>
                            {t("homeMetrics.leaderboard.headers.expectedPoints")}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {topLeaderboardRows.map((row) => {
                          const isCurrentUser =
                            normalizedStudentCode && String(row.studentCode || "").toLowerCase() === normalizedStudentCode;
                          return (
                            <tr
                              key={`${row.studentCode || row.name}-${row.rank}`}
                              style={{
                                background: isCurrentUser ? "#eef2ff" : "transparent",
                                fontWeight: isCurrentUser ? 700 : 500,
                              }}
                            >
                              <td style={{ padding: "6px 8px", borderBottom: "1px solid #f3f4f6" }}>#{row.rank}</td>
                              <td style={{ padding: "6px 8px", borderBottom: "1px solid #f3f4f6" }}>
                                {row.name || t("homeMetrics.leaderboard.studentFallback")}
                              </td>
                              <td style={{ padding: "6px 8px", borderBottom: "1px solid #f3f4f6" }}>
                                {row.completedCount} / {Math.round((row.expectedPoints || 0) / 100)}
                              </td>
                              <td style={{ padding: "6px 8px", borderBottom: "1px solid #f3f4f6" }}>
                                {row.failedCount || 0}
                              </td>
                              <td style={{ padding: "6px 8px", borderBottom: "1px solid #f3f4f6" }}>{row.totalScore}</td>
                              <td style={{ padding: "6px 8px", borderBottom: "1px solid #f3f4f6" }}>
                                {row.expectedPoints || 0}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>
      ) : null}
        </>
      ) : null}
    </section>
  );
};

export default HomeMetrics;
