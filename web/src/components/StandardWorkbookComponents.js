import { useA2B1MobileWorkbookLayout } from "./A2B1MobileWorkbookLayout";
import { lessonTabs, lessonView } from "../data/advancedLessonTabs";
import { MarkedWritingHistory } from "./LessonRevisionPanel";
import { AdvancedWorkbookNotebook } from "./AdvancedWorkbookNotebook";
import "./AdvancedWorkbookLayout.css";
import "./WorkbookMobileLayout.css";
import C1StudyPartner from "./C1StudyPartner";
import WorkbookDayMusic from "./WorkbookDayMusic";
import { LessonActivityNavigation, LessonGamePanel } from "./LessonActivityNavigation";
import { courseSchedules } from "../data/courseSchedule";
import { getA2B1LessonProfile } from "../data/a2B1LessonProfile";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { styles } from "../styles";
import { normalizeA2B1SectionView, normalizeAdvancedSectionView, replaceLessonView } from "../utils/lessonSectionDeepLinks";
import { getC2DayTabs } from "../data/c2SkillCycle";
import { getB2DayTabs } from "../data/b2SkillCycle";
import { getTopicGamePath } from "../data/topicGames";
import { A2B1GrammarNotesTab } from "./A2B1WorkbookGrammarNotes";
import WorkbookSubmissionCaptureRuntime from "./WorkbookSubmissionCaptureRuntime";
import WorkbookSectionPdfAction from "./WorkbookSectionPdfAction";
import { TimedAssignmentPanel } from "./SharedTimedAssignment";
import {
  filterA2B1WorkbookTabsByProfile,
  getA2B1WorkbookSectionProfile,
} from "./a2B1WorkbookSectionProfile";

export const A2_B1_WORKBOOK_TABS = [
  { key: "references", label: "Music", description: "Optional" },
  { key: "sprechen", label: "Teil 1", description: "Group practice" },
  { key: "schreiben", label: "Teil 2", description: "Schreiben" },
  { key: "lesen", label: "Teil 3", description: "Lesen" },
  { key: "hoeren", label: "Teil 4", description: "Hören" },
  { key: "submit", label: "Submit", description: "Send work" },
];

export const A2_B1_WORKBOOK_TABS_WITH_GRAMMAR = [
  A2_B1_WORKBOOK_TABS[0],
  { key: "grammar", label: "Grammar", description: "Notes" },
  ...A2_B1_WORKBOOK_TABS.slice(1),
];

export const B2_C1_WORKBOOK_TABS = lessonTabs;

export const C2_WORKBOOK_TABS = [
  { key: "music", label: "Music", description: "Optional" },
  { key: "learn", label: "Grammar", description: "Learn" },
  { key: "speak", label: "Speak", description: "Practice" },
  { key: "write", label: "Write", description: "Practice" },
  { key: "review", label: "Review", description: "Wiederholen" },
  { key: "references", label: "Ref", description: "Notes" },
];

export const STANDARD_WORKBOOK_TABS = A2_B1_WORKBOOK_TABS;

export const getA2B1WorkbookContextFromAriaLabel = (ariaLabel = "") => {
  const match = String(ariaLabel || "").match(/\b(A2|B1)\s+Day\s+(\d+)\b/i);
  if (!match) return null;
  return { level: match[1].toUpperCase(), day: Number(match[2]) };
};

export const getWorkbookTabsWithLegacyGrammar = ({ tabs = STANDARD_WORKBOOK_TABS, ariaLabel = "" } = {}) => {
  const context = getA2B1WorkbookContextFromAriaLabel(ariaLabel);
  const sectionProfile = context
    ? getA2B1WorkbookSectionProfile(context.level, context.day)
    : null;
  const grammarAvailable = Boolean(sectionProfile?.grammar);
  const integratesLegacyGrammar = tabs === STANDARD_WORKBOOK_TABS && grammarAvailable;
  const candidateTabs = integratesLegacyGrammar ? A2_B1_WORKBOOK_TABS_WITH_GRAMMAR : tabs;
  const availableTabs = sectionProfile
    ? filterA2B1WorkbookTabsByProfile(candidateTabs, sectionProfile)
    : candidateTabs;

  return {
    context,
    sectionProfile,
    integratesLegacyGrammar,
    tabs: context ? [
      ...availableTabs.filter(tab => tab.key === "references").map(tab => ({ ...tab, label: "Music", description: "Optional" })),
      ...availableTabs.filter(tab => tab.key === "grammar"),
      ...availableTabs.filter(tab => !["references", "grammar"].includes(tab.key)),
    ] : availableTabs,
  };
};

export const getWorkbookTabsForLevel = (level) => {
  const normalizedLevel = String(level || "").toUpperCase();
  if (normalizedLevel === "C2") return C2_WORKBOOK_TABS;
  if (normalizedLevel === "B2" || normalizedLevel === "C1") return B2_C1_WORKBOOK_TABS;
  return A2_B1_WORKBOOK_TABS;
};

const TabButton = ({ active, onClick, label, description, disabled = false, locked = false, compact = false }) => (
  <button
    type="button"
    role="tab"
    aria-label={`${[label, description].filter(Boolean).join(" · ")}${locked ? " · locked until timed work starts" : ""}`}
    aria-selected={active}
    disabled={disabled}
    onClick={onClick}
    style={compact ? undefined : {
      ...styles.secondaryButton,
      position: "relative",
      boxSizing: "border-box",
      display: "grid",
      alignItems: "center",
      justifyItems: "center",
      gap: 4,
      width: "100%",
      minWidth: 0,
      minHeight: 74,
      padding: "13px 10px 12px",
      border: "2px solid",
      borderColor: active ? "#1d4ed8" : "#bfdbfe",
      borderRadius: 16,
      background: active
        ? "linear-gradient(135deg, #1d4ed8 0%, #2563eb 100%)"
        : "linear-gradient(135deg, #eff6ff 0%, #ffffff 100%)",
      color: active ? "#ffffff" : "#1e3a8a",
      boxShadow: active
        ? "0 14px 28px rgba(37, 99, 235, 0.28)"
        : "0 8px 18px rgba(15, 23, 42, 0.08)",
      fontWeight: 900,
      lineHeight: 1.15,
      opacity: disabled ? 0.5 : 1,
      visibility: "visible",
      cursor: disabled ? "not-allowed" : "pointer",
    }}
  >
    <span aria-hidden="true" style={{ fontSize: "1rem", letterSpacing: "0.01em" }}>
      {label}
    </span>
    {description ? (
      <span
        aria-hidden="true"
        style={{
          fontSize: 12,
          fontWeight: 800,
          opacity: active ? 0.95 : 0.78,
          textTransform: "uppercase",
          letterSpacing: "0.04em",
        }}
      >
        {description}
      </span>
    ) : null}
    {active && !compact ? (
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          bottom: -7,
          width: 42,
          height: 6,
          borderRadius: 999,
          background: "#facc15",
          boxShadow: "0 4px 10px rgba(250, 204, 21, 0.45)",
        }}
      />
    ) : null}
  </button>
);

const workbookPartNumbers = { sprechen: 1, schreiben: 2, lesen: 3, hoeren: 4, lesen2: 4 };
const englishList = new Intl.ListFormat("en", { type: "conjunction" });

function WorkbookOverviewInstructions({ primaryTabs, workbookTabs, requiredParts, part4, mobile, onOpenAssignment }) {
  const tabLabels = [...primaryTabs.map(({ label }) => label), "Assignment", "Game"];
  const availableParts = [...new Set(workbookTabs.map(({ key }) => workbookPartNumbers[key]).filter(Boolean))];
  const assignedParts = availableParts.filter((number) => requiredParts.has(number));
  const assignmentSkills = { 2: "writing", 3: "reading", 4: part4 === "reading" ? "reading" : "listening" };
  const assignedSkills = [...new Set(assignedParts.map((number) => assignmentSkills[number]))];
  const partLabel = availableParts.length === 1 ? "Part" : "Parts";
  const assignmentLabel = assignedParts.length === 1 ? "Part" : "Parts";
  const sections = [
    ...(workbookTabs.some(({ key }) => key === "grammar") ? ["Grammar notes"] : []),
    ...(availableParts.length ? [`${partLabel} ${availableParts.length === 4 ? "1–4" : englishList.format(availableParts.map(String))}`] : []),
  ];

  return (
    <section className="lesson-activity-panel" aria-label="Lesson overview">
      <h2>{mobile ? "What to do today" : "How to use this lesson"}</h2>
      {!mobile && <p>Use the lesson tabs: <strong>{englishList.format(tabLabels)}</strong>. {tabLabels.includes("Music") ? "Music and Game are optional." : "The game is optional."}</p>}
      <p>Use <strong>My Notes</strong> in the lesson navigation to save personal notes for this day.</p>
      <p>Open <strong>Assignment</strong> to {sections.length ? `find ${englishList.format(sections)}.` : "find your work."}</p>
      {availableParts.includes(1) && <p><strong>Part 1 is group speaking practice.</strong> Prepare your ideas before class, then do the activity together in class.</p>}
      {assignedParts.length > 0 && (
        <p>
          <strong>Your main assignment is {assignmentLabel} {englishList.format(assignedParts.map(String))}.</strong>{" "}
          Complete the {englishList.format(assignedSkills)} {assignedParts.length === 1 ? "task" : "tasks"}.
          {workbookTabs.some(({ key }) => key === "submit") && <> When you’re ready, choose <strong>Submit</strong> inside the Assignment tab.</>}
        </p>
      )}
      {mobile && <>
        {onOpenAssignment && <button type="button" className="a2-b1-open-assignment" onClick={onOpenAssignment}>Open assignment <span aria-hidden="true">→</span></button>}
        <p className="a2-b1-optional-note">{tabLabels.includes("Music") ? "Music and Game are optional." : "The game is optional."}</p>
      </>}
    </section>
  );
}

export const WorkbookTabNav = ({
  activeTab,
  onChange,
  tabs = STANDARD_WORKBOOK_TABS,
  ariaLabel = "Workbook sections",
  renderLegacyGrammarPanel = true,
  tabDescriptionOverrides = null,
  compact = false,
  isTabLocked = () => false,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const mobileLayout = useA2B1MobileWorkbookLayout();
  const [progressHost, setProgressHost] = useState(null);
  const {
    context: legacyGrammarContext,
    integratesLegacyGrammar,
    sectionProfile,
    tabs: effectiveTabs,
  } = getWorkbookTabsWithLegacyGrammar({ tabs, ariaLabel });
  const effectiveKeys = useMemo(() => new Set(effectiveTabs.map((tab) => tab.key)), [effectiveTabs]);
  const requestedView = useMemo(
    () => normalizeA2B1SectionView(new URLSearchParams(location.search || "").get("view") || ""),
    [location.search],
  );

  useEffect(() => {
    if (!legacyGrammarContext || !requestedView) return;
    if (requestedView === "radio" || requestedView === "workbook") return;
    if (!effectiveKeys.has(requestedView) && !["overview", "game"].includes(requestedView)) return;
    if (isTabLocked(requestedView)) return;
    if (requestedView !== activeTab) onChange?.(requestedView);
  }, [activeTab, effectiveKeys, isTabLocked, legacyGrammarContext, onChange, requestedView]);

  const selectTab = (key) => {
    if (isTabLocked(key)) return;
    onChange?.(key);
    if (!legacyGrammarContext) return;
    const search = replaceLessonView(location.search, key);
    navigate(
      { pathname: location.pathname, search, hash: location.hash },
      { replace: true, state: location.state },
    );
  };

  const displayTabs = effectiveTabs.map((tab) => {
    if (tab.key === "sprechen" && legacyGrammarContext) return { ...tab, description: "Group practice" };
    if (tab.key === "hoeren" && sectionProfile?.part4Submission === "self-check") {
      return { ...tab, description: "Hören · Self-check" };
    }
    if (tabDescriptionOverrides && Object.prototype.hasOwnProperty.call(tabDescriptionOverrides, tab.key)) {
      return { ...tab, description: tabDescriptionOverrides[tab.key] };
    }
    return tab;
  });
  const activeTabDefinition = effectiveTabs.find((tab) => tab.key === activeTab);
  const sectionPdf = !["submit", "game", "revision"].includes(activeTab) && !legacyGrammarContext;
  const canOpenPart = (key) => effectiveKeys.has(key) && !isTabLocked(key);

  const navRef = useRef(null);
  const overviewLesson = legacyGrammarContext ? getA2B1LessonProfile(legacyGrammarContext.level, legacyGrammarContext.day) : null;
  const lessonEntry = legacyGrammarContext && courseSchedules[legacyGrammarContext.level]?.find(({ day }) => Number(day) === legacyGrammarContext.day);
  const mobile = Boolean(mobileLayout?.phone && legacyGrammarContext);
  const requiredParts = new Set((overviewLesson?.requiredSubmissionParts || []).map(({ number }) => Number(number)));
  const workbookNavigationKey = activeTab !== "overview" && legacyGrammarContext
    ? `${legacyGrammarContext.level}-${legacyGrammarContext.day}`
    : "";

  useEffect(() => {
    if (!workbookNavigationKey || typeof window === "undefined" || !navRef.current) return undefined;

    const alignNavigation = () => {
      navRef.current?.scrollIntoView?.({ behavior: "auto", block: "start", inline: "nearest" });
    };

    const frame = window.requestAnimationFrame(alignNavigation);
    const settleTimer = window.setTimeout(alignNavigation, 450);

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(settleTimer);
    };
  }, [workbookNavigationKey]);

  const primaryTabs = [
    { key: "overview", label: "Overview" },
    ...displayTabs.filter(({ key }) => key === "references").map(({ key, label }) => ({ key, label })),
  ];
  const workbookTabs = displayTabs.filter(({ key }) => key !== "references");
  const firstAssignmentTab = workbookTabs.find(({ key }) => canOpenPart(key));
  const workbookTools = (
    <>
      <TimedAssignmentPanel />
      {activeTab !== "submit" && activeTab !== "game" && (
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          {legacyGrammarContext && effectiveKeys.has("submit") ? <div ref={setProgressHost} /> : null}
          {sectionPdf ? <WorkbookSectionPdfAction sectionLabel={activeTabDefinition?.label || "section"} /> : null}
        </div>
      )}
    </>
  );

  return (
    <>
      {legacyGrammarContext ? (
        <>
          <LessonActivityNavigation
            label={ariaLabel}
            compact
            notes={{ ...legacyGrammarContext, title: lessonEntry?.topic || lessonEntry?.title, view: activeTab }}
            workbookNavigation
            navigationRef={navRef}
            primary={primaryTabs}
            workbook={workbookTabs.map(tab => { const number = workbookPartNumbers[tab.key]; const skill = { sprechen: "Sprechen", schreiben: "Schreiben", lesen: "Lesen", hoeren: sectionProfile?.part4 === "reading" ? "Lesen" : "Hören", lesen2: "Lesen" }[tab.key]; return number ? { ...tab, label: `Teil ${number} · ${skill}`, description: number === 1 ? "Class Practice" : requiredParts.has(number) ? "Assignment" : "Practice" } : tab; })}
            activeKey={activeTab}
            onSelect={selectTab}
            isLocked={isTabLocked}
          />
          {(!mobile || activeTab !== "overview") && workbookTools}
          {activeTab === "overview" && (
            <div className="a2-b1-overview">
              <WorkbookOverviewInstructions
                primaryTabs={primaryTabs}
                workbookTabs={workbookTabs}
                requiredParts={requiredParts}
                part4={sectionProfile?.part4}
                mobile={mobile}
                onOpenAssignment={firstAssignmentTab ? () => selectTab(firstAssignmentTab.key) : undefined}
              />
            </div>
          )}
          {mobile && (
            <div
              ref={mobileLayout.setResourceSlot}
              data-mobile-workbook-resources={`${legacyGrammarContext.level}-${legacyGrammarContext.day}`}
              hidden={activeTab !== "overview"}
            />
          )}
          {mobile && activeTab === "overview" && workbookTools}
          {activeTab === "game" && <LessonGamePanel level={legacyGrammarContext.level} day={legacyGrammarContext.day} onBackToStudy={() => selectTab("overview")} />}
        </>
      ) : <nav
        ref={navRef}
        aria-label={ariaLabel}
        data-workbook-tab-navigation
        className={compact ? "advanced-workbook-tabs" : undefined}
        style={compact ? undefined : {
          position: "relative",
          boxSizing: "border-box",
          minWidth: 0,
          scrollMarginTop: 96,
          zIndex: 30,
          display: "grid",
          gap: 10,
          width: "100%",
          padding: 12,
          border: "2px solid #2563eb",
          borderRadius: 18,
          background: "linear-gradient(135deg, #dbeafe 0%, #ffffff 70%)",
          boxShadow: "0 14px 30px rgba(15, 23, 42, 0.12)",
          opacity: 1,
          visibility: "visible",
        }}
      >
        <div
          role="tablist"
          aria-label={ariaLabel}
          style={compact ? undefined : {
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(96px, 1fr))",
            gap: 10,
            width: "100%",
            overflow: "visible",
            opacity: 1,
            visibility: "visible",
          }}
        >
          {displayTabs.map((tab) => {
            const locked = isTabLocked(tab.key);
            return (
              <TabButton
                key={tab.key}
                active={tab.key === activeTab}
                onClick={() => selectTab(tab.key)}
                label={tab.label}
                description={tab.description}
                disabled={locked}
                locked={locked}
                compact={compact}
              />
            );
          })}
        </div>

        {workbookTools}
      </nav>}

      {legacyGrammarContext ? (
        <WorkbookSubmissionCaptureRuntime
          context={legacyGrammarContext}
          activeTab={activeTab}
          onChange={selectTab}
          key={workbookNavigationKey}
          canOpenPart={canOpenPart}
          progressHost={progressHost}
        />
      ) : null}

      {integratesLegacyGrammar && renderLegacyGrammarPanel && activeTab === "grammar" && legacyGrammarContext ? (
        <section
          data-a2-b1-legacy-grammar-panel="true"
          style={{
            ...styles.card,
            display: "grid",
            gap: 12,
            marginTop: 12,
            border: "2px solid #2563eb",
          }}
        >
          <A2B1GrammarNotesTab
            level={legacyGrammarContext.level}
            day={legacyGrammarContext.day}
          />
        </section>
      ) : null}
    </>
  );
};

export const AdvancedSelfLearningTabNav = ({ level, day, activeTab, onChange, progress, skillDone, skillLabel }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const normalizedLevel = String(level || "").toUpperCase();

  const gamePath = getTopicGamePath(normalizedLevel, day);
  const shared = normalizedLevel === "B2" || normalizedLevel === "C1";
  const baseTabs = normalizedLevel === "C2" ? getC2DayTabs(day)
    : normalizedLevel === "B2" ? getB2DayTabs(day) : lessonTabs;
  const resources = [
    { key: "music", label: "Music" },
    ...(gamePath ? [{ key: "game", label: "Story Adventure" }] : []),
  ];
  const rotatingTabs = shared ? [...baseTabs, ...resources] : baseTabs.map(tab =>
    gamePath && tab.key === "references" ? { key: "game", label: "Game", description: "Optional" } : tab);
  const resource = shared ? resources.find(tab => tab.key === activeTab) : null;

  const requestedView = useMemo(
    () => normalizeAdvancedSectionView(new URLSearchParams(location.search || "").get("view") || ""),
    [location.search],
  );

  useEffect(() => {
    if (shared && activeTab === "references") onChange?.("music");
  }, [shared, activeTab, onChange]);
  const target = shared && requestedView === "references" ? "music" : lessonView(requestedView, normalizedLevel);
  const validTarget = rotatingTabs.some(tab => tab.key === target);
  useEffect(() => {
    if (normalizedLevel !== "C1" || !requestedView || requestedView === "radio" || requestedView === "workbook") return;
    if (!validTarget) return;
    if (target !== activeTab) onChange?.(target);
  }, [activeTab, normalizedLevel, onChange, requestedView, validTarget, target]);

  const selectAdvancedTab = (key) => {
    if (shared && key === "references") key = "music";
    onChange?.(key);
    if (normalizedLevel !== "C1") return;
    const search = replaceLessonView(location.search, key);
    navigate(
      { pathname: location.pathname, search, hash: location.hash },
      { replace: true, state: location.state },
    );
  };

  // Keep advanced workbook tabs in document flow on every screen size.
  // A sticky control panel obscures the video and lesson text on tablets.
  return (
    <>
    <div
      data-advanced-self-learning-navigation
      data-sticky-navigation="false"
    >
      {shared && progress && <small role="status">
        {progress.completed || progress.completedAt ? "Lesson complete ✓" : <>
          Learn {progress.learnDone || progress.quizDone ? "✓" : "·"}{" "}
          {skillLabel ? <>{skillLabel} {skillDone ? "✓" : "in progress"}</>
            : <>Speak {progress.speakDone ? "✓" : "·"} Write {progress.aiWritingDone ? "✓" : ""}</>}
        </>}
      </small>}
      <WorkbookTabNav
        activeTab={resource ? "references" : shared && ["lesen", "hoeren"].includes(activeTab) ? "learn" : activeTab}
        onChange={selectAdvancedTab}
        tabs={shared ? baseTabs : rotatingTabs}
        compact={normalizedLevel === "B2" || normalizedLevel === "C1"}
        ariaLabel={`${normalizedLevel} Day ${day} self-learning sections`}
        renderLegacyGrammarPanel={false}
      />
      {resource && (
        <div className="workbook-support-tabs" role="group" aria-label="Lesson resources">
          {resources.map(({ key, label }) => (
            <button key={key} type="button" aria-pressed={key === activeTab} onClick={() => selectAdvancedTab(key)}>
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
    {shared && <AdvancedWorkbookNotebook level={normalizedLevel} day={day} view={activeTab} />}
    {shared && activeTab === "write" && <MarkedWritingHistory level={normalizedLevel} />}
    {activeTab === "game" && gamePath && <LessonGamePanel key={`${normalizedLevel}:${day}`} level={normalizedLevel} day={day} onBackToStudy={() => selectAdvancedTab("learn")} />}
    {activeTab === "music" && <WorkbookDayMusic level={normalizedLevel} day={day} hideLegacyNotes />}
    {normalizedLevel === "C1" && activeTab !== "game" && activeTab !== "revision" && activeTab !== "speak" && <C1StudyPartner day={day} section={rotatingTabs.find(tab => tab.key === activeTab)?.label || "Learn"} />}
    </>
  );
};

export const WorkbookTaskCard = ({
  eyebrow = "Your task",
  title,
  children,
  submissionNote = "",
  practiceOnly = false,
}) => (
  <section
    aria-label={eyebrow}
    style={{
      border: "2px solid #2563eb",
      borderRadius: 14,
      padding: 16,
      background: "linear-gradient(135deg, #eff6ff 0%, #ffffff 72%)",
      display: "grid",
      gap: 10,
      boxShadow: "0 10px 24px rgba(37, 99, 235, 0.1)",
    }}
  >
    <span
      style={{
        ...styles.badge,
        width: "fit-content",
        background: practiceOnly ? "#fef3c7" : "#dbeafe",
        color: practiceOnly ? "#92400e" : "#1e3a8a",
      }}
    >
      {eyebrow}
    </span>
    {title ? <h3 style={{ margin: 0, fontSize: "1.2rem", lineHeight: 1.35 }}>{title}</h3> : null}
    <div style={{ display: "grid", gap: 8, lineHeight: 1.7 }}>{children}</div>
    {submissionNote ? (
      <div
        style={{
          borderTop: "1px solid #bfdbfe",
          paddingTop: 10,
          color: practiceOnly ? "#92400e" : "#1e40af",
          fontWeight: 700,
          lineHeight: 1.5,
        }}
      >
        {submissionNote}
      </div>
    ) : null}
  </section>
);
