import React, { Children, isValidElement, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { getA1Assignment } from "../data/a1AssignmentRegistry";
import { getA1CourseLessonNeighbors } from "../data/a1CanonicalLessonCatalog";
import { styles } from "../styles";
import { TimedAssignmentPanel } from "./SharedTimedAssignment";
import { normalizeA1SectionView, replaceLessonView } from "../utils/lessonSectionDeepLinks";
import A1CourseBookOffer from "./A1CourseBookOffer";
import A1StudyPartner from "./A1StudyPartner";
import A1Day1Dictionary from "./A1Day1Dictionary";
import "./a1TutorMusicTabs.css";
import { LessonActivityNavigation, LessonGamePanel } from "./LessonActivityNavigation";
import { useA1TimedMockExam } from "./A1TimedMockExam";

export const WorkbookSection = ({ sectionKey, children }) => (
  <section data-workbook-section={sectionKey}>{children}</section>
);

const contentError = (assignmentKey, message) =>
  new Error(`[A1 workbook ${assignmentKey}] ${message}`);

export const sanitizeA1WorkbookSearch = (search = "") =>
  new URLSearchParams(search || "");

const workbookSearchText = (params) => {
  const text = params.toString();
  return text ? `?${text}` : "";
};

export const validateWorkbookSections = (assignment, sectionElements) => {
  const declared = assignment.sections.map(({ key }) => key);
  if (new Set(declared).size !== declared.length) {
    throw contentError(assignment.assignmentKey, "declares duplicate section keys.");
  }

  const rendered = sectionElements.map((element) => element.props.sectionKey);
  declared.forEach((key) => {
    const matches = rendered.filter((renderedKey) => renderedKey === key).length;
    if (!matches) {
      throw contentError(
        assignment.assignmentKey,
        `declares ${key}, but no WorkbookSection with sectionKey="${key}" was rendered.`,
      );
    }
    if (matches > 1) {
      throw contentError(assignment.assignmentKey, `renders WorkbookSection sectionKey="${key}" more than once.`);
    }
  });

  rendered.forEach((key) => {
    if (!declared.includes(key)) {
      throw contentError(assignment.assignmentKey, `renders undeclared WorkbookSection sectionKey="${key}".`);
    }
  });

  sectionElements.forEach((element) => {
    if (!Children.count(element.props.children)) {
      throw contentError(assignment.assignmentKey, `${element.props.sectionKey} contains no content.`);
    }
  });
};

export const getAllowedWorkbookTabs = (sections, hasGrammar = false, hasMusic = false, groupAssignmentSections = false, hasDictionary = false) => [
  sections.length ? "overview" : "assignment",
  ...(hasMusic ? ["music"] : []),
  ...(hasGrammar ? ["grammar"] : []),
  ...(hasDictionary ? ["dictionary"] : []),
  ...(groupAssignmentSections ? ["assignment"] : sections.map(({ key }) => key)),
  "submit",
];

export const useA1WorkbookTabState = ({ assignment, sections = assignment.sections, hasGrammar = false, hasMusic = false, groupAssignmentSections = false, hasDictionary = false }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const allowedTabs = useMemo(() => [...getAllowedWorkbookTabs(sections, hasGrammar, hasMusic, groupAssignmentSections, hasDictionary), "game"], [hasGrammar, hasMusic, hasDictionary, sections, groupAssignmentSections]);
  const fallbackTab = sections.length ? "overview" : "assignment";
  const rawSearch = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const requestedTab = rawSearch.get("workbookTab");
  const requestedView = normalizeA1SectionView(rawSearch.get("view") || "");
  const requestedViewTab =
    requestedView === "workbook"
      ? (groupAssignmentSections ? "assignment" : fallbackTab)
      : requestedView === "grammar" || requestedView === "submit"
        ? requestedView
        : allowedTabs.includes(requestedView)
          ? requestedView
          : "";
  const requestedActiveTab = allowedTabs.includes(requestedTab)
    ? requestedTab
    : allowedTabs.includes(requestedViewTab)
      ? requestedViewTab
      : fallbackTab;
  const [activeTab, setActiveTab] = useState(requestedActiveTab);

  useEffect(() => {
    setActiveTab((current) => (current === requestedActiveTab ? current : requestedActiveTab));
  }, [requestedActiveTab]);

  useEffect(() => {
    const hasInvalidRequestedTab = Boolean(requestedTab && !allowedTabs.includes(requestedTab));
    if (!hasInvalidRequestedTab) return;

    const search = sanitizeA1WorkbookSearch(location.search);
    search.set("workbookTab", fallbackTab);
    navigate(
      { pathname: location.pathname, search: workbookSearchText(search), hash: location.hash },
      { replace: true, state: location.state },
    );
  }, [allowedTabs, fallbackTab, location.hash, location.pathname, location.search, location.state, navigate, requestedTab]);

  const openTab = useCallback((key) => {
    if (!allowedTabs.includes(key)) return;

    // Change the workbook panel immediately. URL synchronization is secondary so
    // a router/history issue can never leave the visible A1 tabs unresponsive.
    setActiveTab(key);

    const search = sanitizeA1WorkbookSearch(location.search);
    search.set("workbookTab", key);
    const canonicalView = key === "overview" || key === "assignment" ? "workbook" : key;
    const synchronizedSearch = new URLSearchParams(replaceLessonView(search.toString(), canonicalView));
    search.delete("view");
    synchronizedSearch.forEach((value, paramKey) => search.set(paramKey, value));
    search.set("assignmentKey", assignment.assignmentKey);
    search.set("assignmentId", assignment.assignmentKey);
    search.set("level", "A1");
    navigate(
      { pathname: location.pathname, search: workbookSearchText(search), hash: location.hash },
      {
        replace: true,
        state: {
          ...(location.state || {}),
          level: "A1",
          day: assignment.day,
          chapter: assignment.chapter,
          assignmentKey: assignment.assignmentKey,
          assignmentId: assignment.assignmentKey,
          canonicalAssignmentKey: assignment.assignmentKey,
          inlineCourseSubmission: true,
        },
      },
    );
  }, [allowedTabs, assignment, location.hash, location.pathname, location.search, location.state, navigate]);

  return { activeTab, allowedTabs, fallbackTab, openTab };
};

export const moveA1WorkbookViewportTo = (element) => {
  if (!element) return;
  const focusTarget = element.querySelector?.("h1, h2, h3, h4, h5, h6") || element;
  if (!focusTarget.hasAttribute?.("tabindex")) focusTarget.setAttribute?.("tabindex", "-1");
  focusTarget.focus?.({ preventScroll: true });
  element.scrollIntoView?.({ behavior: "smooth", block: "start" });
};

const tabButtonStyle = (selected, submit = false) => ({
  ...styles.secondaryButton,
  background: selected ? (submit ? "#166534" : "#2563eb") : submit ? "#ecfdf5" : "#ffffff",
  borderColor: submit ? "#86efac" : selected ? "#2563eb" : "#93c5fd",
  color: selected ? "#ffffff" : submit ? "#166534" : "#1d4ed8",
  flex: "1 1 112px",
  fontWeight: 900,
  lineHeight: 1.2,
  minHeight: 50,
  minWidth: 0,
  padding: "10px 12px",
  whiteSpace: "normal",
});

export const getA1WorkbookTabDefinitions = ({ sections = [], hasGrammar = false, hasMusic = false, groupAssignmentSections = false, hasDictionary = false } = {}) =>
  sections.length
    ? [
      { key: "overview", label: "Overview" },
      ...(hasMusic ? [{ key: "music", label: "Music", optional: true }] : []),
      ...(hasGrammar ? [{ key: "grammar", label: "Grammar" }] : []),
      ...(hasDictionary ? [{ key: "dictionary", label: "Dictionary", optional: true }] : []),
      ...(groupAssignmentSections ? [{ key: "assignment", label: "Assignment" }] : sections),
      { key: "submit", label: "Review & Submit", submit: true },
    ]
    : [
      { key: "assignment", label: "Assignment" },
      ...(hasMusic ? [{ key: "music", label: "Music", optional: true }] : []),
      ...(hasGrammar ? [{ key: "grammar", label: "Grammar" }] : []),
      ...(hasDictionary ? [{ key: "dictionary", label: "Dictionary", optional: true }] : []),
      { key: "submit", label: "Review & Submit", submit: true },
    ];

export const A1WorkbookSectionAction = ({ sections = [], sectionKey, onSelect }) => {
  const sectionIndex = sections.findIndex((section) => section.key === sectionKey);
  if (sectionIndex < 0) return null;

  const isFinalSection = sectionIndex === sections.length - 1;
  const nextSection = !isFinalSection ? sections[sectionIndex + 1] : null;
  const targetKey = isFinalSection ? "submit" : nextSection?.key;
  if (!targetKey) return null;

  const nextLabel = nextSection?.label || (nextSection?.number ? `Teil ${nextSection.number}` : "the next Teil");
  const buttonLabel = isFinalSection ? "Review & Submit Assignment" : `Continue to ${nextLabel}`;

  return (
    <div
      data-a1-section-action={sectionKey}
      data-a1-final-section={isFinalSection ? "true" : "false"}
      style={{
        ...styles.card,
        border: `1px solid ${isFinalSection ? "#86efac" : "#bfdbfe"}`,
        background: isFinalSection ? "#f0fdf4" : "#eff6ff",
        display: "grid",
        gap: 10,
        marginTop: 16,
      }}
    >
      <p style={{ margin: 0, color: isFinalSection ? "#166534" : "#1e3a8a", lineHeight: 1.65, fontWeight: 700 }}>
        {isFinalSection
          ? "This is the final required Teil. Your answers are still drafts and have not been sent to your tutor. Open Review & Submit, check the complete assignment, then press the final Submit Assignment button."
          : "Finished this Teil? Continue to the next required Teil before reviewing and submitting the assignment."}
      </p>
      <button
        type="button"
        onClick={() => onSelect?.(targetKey)}
        style={{
          ...(isFinalSection ? styles.primaryButton : styles.secondaryButton),
          justifySelf: "start",
          minHeight: 46,
          whiteSpace: "normal",
        }}
      >
        {buttonLabel}
      </button>
    </div>
  );
};

export const A1SharedWorkbookTabBar = ({ assignment, sections, activeTab, onSelect, hasGrammar = false, hasMusic = false, hasDictionary = false, assignmentLocked = false, isTabLocked = null, groupAssignmentSections = false, groupActivities = false }) => {
  const tabs = getA1WorkbookTabDefinitions({ sections, hasGrammar, hasMusic, hasDictionary, groupAssignmentSections });
  const requiredTabs = tabs.filter((tab) => !tab.optional);
  const activeIndex = Math.max(0, requiredTabs.findIndex((tab) => tab.key === activeTab));
  const activeTabDefinition = tabs.find((tab) => tab.key === activeTab) || null;
  const progressPercent = requiredTabs.length ? Math.round(((activeIndex + 1) / requiredTabs.length) * 100) : 0;

  const locked = (key) => {
    if (["overview", "music", "grammar", "dictionary", "game"].includes(key)) return false;
    return typeof isTabLocked === "function" ? isTabLocked(key) : assignmentLocked && key !== "assignment";
  };
  const optionalActivity = ["music", "dictionary", "game"].includes(activeTab);

  return (
    <>
      {groupActivities ? (
        <LessonActivityNavigation
          label="A1 lesson activities"
          primary={tabs.filter(({ key }) => ["overview", "music", "grammar"].includes(key))}
          workbook={tabs.filter(({ key }) => !["overview", "music", "grammar"].includes(key))}
          activeKey={activeTab}
          onSelect={onSelect}
          isLocked={locked}
        />
      ) : <nav
        data-workbook-navigation="shared"
        data-workbook-navigation-behavior="static"
        role="tablist"
        aria-label={`${assignment.assignmentKey} workbook sections`}
        style={{
          ...styles.card,
          border: "2px solid #2563eb",
          background: "linear-gradient(135deg, #dbeafe 0%, #ffffff 74%)",
          display: "flex",
          gap: 8,
          flexWrap: "wrap",
          padding: 12,
          overflowX: "auto",
          WebkitOverflowScrolling: "touch",
        }}
      >
        {tabs.map((tab) => {
          const locked = tab.optional ? false : typeof isTabLocked === "function"
            ? isTabLocked(tab.key)
            : assignmentLocked && !["overview", "assignment", "grammar"].includes(tab.key);
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              data-workbook-tab-key={tab.key}
              aria-selected={activeTab === tab.key}
              aria-label={locked ? `${tab.label} (locked until timed mock starts)` : tab.label}
              disabled={locked}
              onClick={() => onSelect(tab.key)}
              style={{ ...tabButtonStyle(activeTab === tab.key, tab.submit), ...(tab.key === "music" ? { background: activeTab === "music" ? "#16604a" : "#e7f9ee", borderColor: "#86cba6", color: activeTab === "music" ? "#ffffff" : "#16543d" } : {}), cursor: locked ? "not-allowed" : "pointer", opacity: locked ? 0.52 : 1 }}
            >
              {locked ? `🔒 ${tab.label}` : tab.label}
            </button>
          );
        })}
      </nav>}

      <TimedAssignmentPanel studyMode={activeTab === "grammar" || optionalActivity} />

      <A1CourseBookOffer />

      <div
        data-a1-workbook-section-progress="true"
        style={{ ...styles.card, padding: "10px 12px", display: "grid", gap: 7 }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", color: "#475569", fontSize: 13, fontWeight: 800 }}>
          <span>{optionalActivity ? `${activeTabDefinition?.label || "Game"} · optional practice` : `Section ${activeIndex + 1} of ${requiredTabs.length}`}</span>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <span>{optionalActivity ? "No submission required" : `${progressPercent}%`}</span>

          </div>
        </div>
        {!optionalActivity ? <div
          role="progressbar"
          aria-label="A1 workbook section progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPercent}
          style={{ height: 7, width: "100%", background: "#dbeafe", borderRadius: 999, overflow: "hidden" }}
        >
          <div style={{ width: `${progressPercent}%`, height: "100%", background: "#2563eb", borderRadius: 999, transition: "width 180ms ease" }} />
        </div> : null}
      </div>
    </>
  );
};

const a1LessonNeighborLabel = (lesson) =>
  `Day ${lesson.day} · ${lesson.title}`;

export const A1AssignmentNeighborLinks = ({ assignmentKey }) => {
  const neighbors = getA1CourseLessonNeighbors(assignmentKey);
  return (
    <nav
      aria-label="Previous and next A1 lessons"
      data-a1-assignment-neighbors="true"
      data-a1-course-neighbors="true"
      style={{ ...styles.card, display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}
    >
      {neighbors.previous ? (
        <Link to={neighbors.previous.lessonRoute}>
          ← {a1LessonNeighborLabel(neighbors.previous)}
        </Link>
      ) : <span />}
      {neighbors.next ? (
        <Link to={neighbors.next.lessonRoute}>
          {a1LessonNeighborLabel(neighbors.next)} →
        </Link>
      ) : <span />}
    </nav>
  );
};

export default function A1SharedAssignmentWorkbookLayout({
  assignmentKey,
  children,
  grammar,
  overview,
  music = null,
  renderSubmission,
  groupAssignmentSections = false,
}) {
  const assignment = getA1Assignment(assignmentKey);
  if (!assignment) throw contentError(assignmentKey, "has no canonical registry record.");

  const sectionElements = Children.toArray(children).filter(isValidElement);
  if (process.env.NODE_ENV !== "production") validateWorkbookSections(assignment, sectionElements);

  const renderedKeys = new Set(sectionElements.map((element) => element.props.sectionKey));
  const isCombinedDay1 =
    assignment.assignmentKey === "A1-0.1" &&
    renderedKeys.has("teil-1") &&
    renderedKeys.has("teil-2");
  const availableSections = isCombinedDay1
    ? [{ key: "teil-2", number: 2, label: "Reading + Questions" }]
    : assignment.sections.filter(({ key }) => renderedKeys.has(key));
  const hasGrammar = Boolean(grammar);
  const hasMusic = Boolean(music);
  const hasDictionary = isCombinedDay1;
  const { activeTab, openTab } = useA1WorkbookTabState({ assignment, sections: availableSections, hasGrammar, hasMusic, hasDictionary, groupAssignmentSections });
  const { assignmentLocked, isTabLocked, attemptState } = useA1TimedMockExam();
  const overviewTab = availableSections.length ? "overview" : "assignment";
  const activeTabAllowedWhileLocked = ["overview", "grammar", "music", "dictionary", "game"].includes(activeTab) || (!groupAssignmentSections && activeTab === "assignment");
  const visibleActiveTab = !activeTabAllowedWhileLocked && isTabLocked(activeTab)
    ? (hasGrammar ? "grammar" : overviewTab)
    : activeTab;
  const layoutRef = useRef(null);
  const pendingViewportTabRef = useRef("");

  useEffect(() => {
    if (activeTabAllowedWhileLocked || !isTabLocked(activeTab)) return;
    openTab(hasGrammar ? "grammar" : overviewTab);
  }, [activeTab, activeTabAllowedWhileLocked, hasGrammar, isTabLocked, openTab, overviewTab]);

  const openTabFromSectionAction = useCallback((key) => {
    pendingViewportTabRef.current = key;
    openTab(key);
  }, [openTab]);

  useEffect(() => {
    if (!pendingViewportTabRef.current || pendingViewportTabRef.current !== activeTab) return;
    pendingViewportTabRef.current = "";
    const target = layoutRef.current?.querySelector?.(`[data-workbook-panel="${activeTab}"]`);
    moveA1WorkbookViewportTo(target);
  }, [activeTab]);

  return (
    <div ref={layoutRef} data-a1-shared-workbook={assignmentKey} style={{ display: "grid", gap: 16 }}>
      <A1SharedWorkbookTabBar
        assignment={assignment}
        sections={availableSections}
        activeTab={visibleActiveTab}
        onSelect={openTab}
        hasGrammar={hasGrammar}
        hasMusic={hasMusic}
        hasDictionary={hasDictionary}
        groupAssignmentSections={groupAssignmentSections}
        groupActivities
        assignmentLocked={assignmentLocked}
        isTabLocked={isTabLocked}
      />

      {attemptState !== "active" && !["submit", "game"].includes(visibleActiveTab) && (
        <A1StudyPartner key={assignmentKey} lesson={{ ...assignment, kind: "assignment" }} section={availableSections.find(section => section.key === visibleActiveTab)?.label || ({ overview: "Overview", grammar: "Grammar", music: "Music", dictionary: "Vocabulary", assignment: "Assignment preparation" }[visibleActiveTab] || "")} />
      )}

      {visibleActiveTab === "game" && <LessonGamePanel assignmentKey={assignmentKey} onBackToStudy={() => openTab("overview")} />}
      <div data-workbook-content>
        <div data-workbook-panel={overviewTab} hidden={visibleActiveTab !== overviewTab}>{overview}</div>
        {hasGrammar ? (
          <div data-workbook-panel="grammar" hidden={visibleActiveTab !== "grammar"} data-workbook-grammar={assignment.assignmentKey}>
            {grammar}
          </div>
        ) : null}
        {hasDictionary ? (
          <div data-workbook-panel="dictionary" hidden={visibleActiveTab !== "dictionary"}>
            <A1Day1Dictionary />
          </div>
        ) : null}
        {groupAssignmentSections ? (
          <div data-workbook-panel="assignment" hidden={visibleActiveTab !== "assignment"}>
            {sectionElements}
            <A1WorkbookSectionAction
              sections={availableSections}
              sectionKey={availableSections.at(-1)?.key}
              onSelect={openTabFromSectionAction}
            />
          </div>
        ) : isCombinedDay1 ? (
          <div data-workbook-panel="teil-2" hidden={visibleActiveTab !== "teil-2"} data-workbook-combined-section="reading-questions">
            {sectionElements}
            <A1WorkbookSectionAction
              sections={availableSections}
              sectionKey="teil-2"
              onSelect={openTabFromSectionAction}
            />
          </div>
        ) : (
          sectionElements.map((element) => (
            <div
              key={element.props.sectionKey}
              data-workbook-panel={element.props.sectionKey}
              hidden={visibleActiveTab !== element.props.sectionKey}
            >
              {element}
              <A1WorkbookSectionAction
                sections={availableSections}
                sectionKey={element.props.sectionKey}
                onSelect={openTabFromSectionAction}
              />
            </div>
          ))
        )}
        {hasMusic ? (
          <div data-workbook-panel="music" data-a1-tutor-music-panel="true" hidden={visibleActiveTab !== "music"}>
            {visibleActiveTab === "music" ? music : null}
          </div>
        ) : null}
        <div
          data-workbook-panel="submit"
          hidden={visibleActiveTab !== "submit"}
          data-workbook-submission={assignment.assignmentKey}
        >
          {renderSubmission?.(assignment)}
        </div>
      </div>

      <A1AssignmentNeighborLinks assignmentKey={assignmentKey} />
    </div>
  );
}
