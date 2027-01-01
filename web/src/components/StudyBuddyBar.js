import { wantsFalowenLive } from "../services/falowenLivePilotLink";
import WorkbookSelection from "./WorkbookSelection";
import { workbookContext, workbookEnabled } from "../services/workbookHelp";
import { parseLessonRoute } from "../services/studyBuddyLessonContext";
import FalowenLive from "./FalowenLive";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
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

const GERMAN_KEYS = ["ä", "ö", "ü", "ß"];
const STUDY_BUDDY_LAUNCHER_POSITION_KEY = "studyBuddyLauncherPosition";
const STUDY_BUDDY_LAUNCHER_EDGE_GAP = 8;

const getWeekStartKey = () => {
  const current = new Date();
  const mondayOffset = (current.getDay() + 6) % 7;
  current.setHours(0, 0, 0, 0);
  current.setDate(current.getDate() - mondayOffset);
  return current.toISOString().slice(0, 10);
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
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const openChatDestination = (path) => {
    setIsDismissed(true);
    navigate(path);
  };
  const pinLauncherToSafeCorner = /^\/campus\/results\/?$/i.test(location.pathname || "");
  const { idToken, user } = useAuth();
  const quickQuestionInputRef = useRef(null);
  const chatEndRef = useRef(null);
  const launcherRef = useRef(null);
  const launcherDragRef = useRef(null);
  const panelDragRef = useRef(null);
  const [panelDock, setPanelDock] = useState("center");
  const suppressLauncherClickRef = useRef(false);
  // Keep workbook content unobstructed until the student deliberately opens
  // Study Buddy from the fixed launcher in the bottom-right corner.
  const [isDismissed, setIsDismissed] = useState(true);
  const [mode, setMode] = useState("type");
  const panelRef = useRef(null);
  const workbook = workbookEnabled() && user?.uid && idToken && parseLessonRoute(location);
  const showCall = Boolean(wantsFalowenLive(location.search) && user?.uid && idToken);
  const activeMode = mode === "call" && !showCall ? "type" : mode;
  useEffect(() => { setMode("type"); }, [location.pathname, user?.uid, isDismissed]);
  useEffect(() => {
    const viewport = window.visualViewport;
    const panel = panelRef.current;
    if (isDismissed || !viewport || !panel) return;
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
  }, [isDismissed]);
  // Explicit first-login request: open the existing Study Buddy chat once,
  // then clear the URL flag so future visits remain unobtrusive.
  useEffect(() => {
    const params = new URLSearchParams(location.search || "");
    if (params.get("studyBuddy") !== "open") return;
    setMode("type");
    setIsDismissed(false);
    params.delete("studyBuddy");
    navigate({ pathname: location.pathname, search: params.toString() ? `?${params.toString()}` : "" }, { replace: true });
  }, [location.pathname, location.search, navigate]);

  const [launcherPosition, setLauncherPosition] = useState(readStoredLauncherPosition);
  const contentId = "study-buddy-content";
  const studentCode =
    studentProfile?.studentcode || studentProfile?.studentCode || studentProfile?.id || "";
  const studentEmail = studentProfile?.email || "";
  const studentName = studentProfile?.name || studentProfile?.fullName || studentProfile?.displayName || "";
  const className = studentProfile?.className || "";
  const weekStartKey = useMemo(() => getWeekStartKey(), []);
  const levelKey = String(studentProfile?.level || studentProfile?.course || "").trim();
  const resolvedLevel = useMemo(() => {
    if (!levelKey) return "";
    const normalized = levelKey
      .split(/[,\s/|]+/)
      .map((entry) => entry.trim())
      .find(Boolean);
    return (normalized || "").toUpperCase();
  }, [levelKey]);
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

  const [questionInput, setQuestionInput] = useState("");
  const [quickReplyError, setQuickReplyError] = useState("");
  const [conversationHistory, setConversationHistory] = useState([]);
  const [isReplyLoading, setIsReplyLoading] = useState(false);
  const trimmedQuestion = questionInput.trim();
  const isSendDisabled = !trimmedQuestion || isReplyLoading;
  const historyLevel = resolvedLevel || "B1";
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

  const submitQuickQuestion = useCallback(
    async (question) => {
      const trimmed = question.trim();
      if (!trimmed) return;
      const lessonContext = workbook ? workbookContext(location, trimmed) : undefined;
      const priorHistory = readStudyBuddyConversationHistory({ idToken, level: historyLevel });
      setConversationHistory([...priorHistory, { role: "user", content: trimmed }]);
      setQuestionInput("");
      setIsReplyLoading(true);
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
          lessonContext,
          level: historyLevel,
          idToken,
        });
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
    [location, workbook, className, historyLevel, idToken, resolvedLevel, studentCode, studentEmail, studentName, t, trackStudyBuddyEvent, user?.uid]
  );

  const startNewConversation = useCallback(() => {
    clearStudyBuddyConversationHistory({ idToken, level: historyLevel });
    setConversationHistory([]);
    setQuickReplyError("");
    setQuestionInput("");
    trackStudyBuddyEvent("conversation_reset", { historyLevel });
    triggerInteractionFeedback({ sound: "open" });
    window.setTimeout(() => quickQuestionInputRef.current?.focus(), 0);
  }, [historyLevel, idToken, trackStudyBuddyEvent]);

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

  const startPanelDrag = (event) => {
    if (!window.matchMedia?.("(min-width: 901px)").matches ||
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
      <>
      {workbook && <WorkbookSelection key={location.pathname + location.search + user.uid}
        location={location} compose={prompt => {
          setQuestionInput(old => old ? old + "\n" + prompt : prompt);
          setMode("type");
          setIsDismissed(false);
          requestAnimationFrame(() => quickQuestionInputRef.current?.focus());
        }} />}
      <button
        ref={launcherRef}
        data-positioned={launcherPosition && !pinLauncherToSafeCorner ? "true" : undefined}
        className="study-buddy-reopen"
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
      </>
    );
  }

  return renderStudyBuddyOverlay(
    <section
      className="study-buddy-bar"
      ref={panelRef}
      data-mode={activeMode}
      data-study-buddy-dock={panelDock}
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
            {workbook && <small>{workbook.level} · Day {workbook.day}</small>}
            <div className="study-buddy-subtitle">{t("studyBuddy.subtitle")}</div>
          </div>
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
          <div className="study-buddy-buttons">
            <button
              className="study-buddy-toggle"
              type="button"
              onClick={() => {
                setIsDismissed(true);
                trackStudyBuddyEvent("dismiss");
              }}
            >
              {t("studyBuddy.actions.dismiss")}
            </button>
          </div>
        </div>

        <div className="buddy-modes" role="group" aria-label="Study Buddy tools">
          {[
            ["type", "Type", "M4 4h16v12H9l-5 4z M8 8h8 M8 12h5"],
            ...(showCall ? [["call", "Call", "M5 3h4l2 5-3 2a16 16 0 0 0 6 6l2-3 5 2v4q0 2-3 2C10 20 4 14 3 6q0-3 2-3Z"]] : []),
          ].map(([key, label, path]) => (
            <button type="button" key={key} aria-pressed={activeMode === key}
              onClick={() => {
                setMode(key);
                if (key === "type" && activeMode === "type") quickQuestionInputRef.current?.focus();
              }}>
              <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none"
                stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
                <path d={path} />
              </svg>
              {label}
            </button>
          ))}
        </div>
        <div id={contentId} className="study-buddy-details">
          {activeMode === "call" && showCall && (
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
        </div>
      </div>
    </section>
  );
};

export default StudyBuddyBar;
