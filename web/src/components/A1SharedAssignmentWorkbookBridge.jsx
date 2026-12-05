import { LessonGamePanel } from "./LessonActivityNavigation";
import WorkbookDayMusic from "./WorkbookDayMusic";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import A1CanonicalSubmissionPanel from "./A1CanonicalSubmissionPanel";
import A1TutorMarkedOverviewGuidance from "./A1TutorMarkedOverviewGuidance";
import A1TutorDraftSectionCapture from "./A1TutorDraftSectionCapture";
import { A1TutorWorkbookDraftProvider } from "./A1TutorWorkbookDraftContext";
import A1WorkbookGrammarNotes, { getA1GrammarNotesComponent } from "./A1WorkbookGrammarNotes";
import {
  A1AssignmentNeighborLinks,
  A1SharedWorkbookTabBar,
  A1WorkbookSectionAction,
  moveA1WorkbookViewportTo,
  useA1WorkbookTabState,
} from "./A1SharedAssignmentWorkbookLayout";
import { getA1Assignment } from "../data/a1AssignmentRegistry";
import { getA1TutorDraftProfile } from "../data/a1TutorDraftProfiles";

const NAV_HOST_ATTRIBUTE = "data-a1-canonical-bridge-nav";
const OVERVIEW_GUIDANCE_HOST_ATTRIBUTE = "data-a1-canonical-bridge-overview-guidance";
const GRAMMAR_HOST_ATTRIBUTE = "data-a1-canonical-bridge-grammar";
const SUBMISSION_HOST_ATTRIBUTE = "data-a1-canonical-bridge-submission";
const SECTION_ACTION_HOST_ATTRIBUTE = "data-a1-canonical-bridge-section-action";
const FOOTER_HOST_ATTRIBUTE = "data-a1-canonical-bridge-footer";
const ORIGINAL_DISPLAY_ATTRIBUTE = "data-a1-canonical-original-display";
const ORIGINAL_ARIA_ATTRIBUTE = "data-a1-canonical-original-aria-hidden";

const normalizeText = (value = "") => String(value || "").replace(/\s+/g, " ").trim();

const getTeilKey = (heading) => {
  const match = normalizeText(heading?.textContent).match(/^Teil\s*(\d+)\b/i);
  return match ? `teil-${Number(match[1])}` : "";
};

const getTopLevelChild = (root, element) => {
  let current = element;
  while (current?.parentElement && current.parentElement !== root) current = current.parentElement;
  return current?.parentElement === root ? current : null;
};

const findWorkbookPageRoot = (main) => {
  const direct = Array.from(main?.children || []).find(
    (element) => element.querySelector?.("h1") && element.querySelector?.("h2, h3, h4"),
  );
  if (direct) return direct;

  const heading = main?.querySelector?.("h1");
  if (!heading) return main || null;
  return getTopLevelChild(main, heading) || heading.parentElement || main;
};

const findSectionRoot = (pageRoot, heading) => {
  const explicit = heading.closest?.("[data-workbook-section]");
  if (explicit && pageRoot.contains(explicit)) return explicit;
  const semantic = heading.closest?.("section");
  if (semantic && semantic !== pageRoot && pageRoot.contains(semantic)) return semantic;
  return getTopLevelChild(pageRoot, heading) || heading.parentElement;
};

const findExistingBridgeHosts = (pageRoot) =>
  Array.from(
    pageRoot?.querySelectorAll?.(
      `[${NAV_HOST_ATTRIBUTE}="true"], [${OVERVIEW_GUIDANCE_HOST_ATTRIBUTE}="true"], [${GRAMMAR_HOST_ATTRIBUTE}="true"], [${SUBMISSION_HOST_ATTRIBUTE}="true"], [${SECTION_ACTION_HOST_ATTRIBUTE}="true"], [${FOOTER_HOST_ATTRIBUTE}="true"]`,
    ) || [],
  );

const rememberElement = (element) => {
  if (!element || element.hasAttribute(ORIGINAL_DISPLAY_ATTRIBUTE)) return;
  element.setAttribute(ORIGINAL_DISPLAY_ATTRIBUTE, element.style.display || "");
  element.setAttribute(ORIGINAL_ARIA_ATTRIBUTE, element.getAttribute("aria-hidden") || "");
};

const setElementVisible = (element, visible) => {
  if (!element) return;
  rememberElement(element);
  if (visible) {
    element.style.display = element.getAttribute(ORIGINAL_DISPLAY_ATTRIBUTE) || "";
    const originalAria = element.getAttribute(ORIGINAL_ARIA_ATTRIBUTE);
    if (originalAria) element.setAttribute("aria-hidden", originalAria);
    else element.removeAttribute("aria-hidden");
  } else {
    element.style.display = "none";
    element.setAttribute("aria-hidden", "true");
  }
};

const restoreElement = (element) => {
  if (!element?.hasAttribute?.(ORIGINAL_DISPLAY_ATTRIBUTE)) return;
  element.style.display = element.getAttribute(ORIGINAL_DISPLAY_ATTRIBUTE) || "";
  const originalAria = element.getAttribute(ORIGINAL_ARIA_ATTRIBUTE);
  if (originalAria) element.setAttribute("aria-hidden", originalAria);
  else element.removeAttribute("aria-hidden");
  element.removeAttribute(ORIGINAL_DISPLAY_ATTRIBUTE);
  element.removeAttribute(ORIGINAL_ARIA_ATTRIBUTE);
};

export const discoverA1BridgeSections = ({ pageRoot, assignment }) => {
  const declaredKeys = new Set(assignment.sections.map(({ key }) => key));
  const found = new Map();

  Array.from(pageRoot?.querySelectorAll?.("h1, h2, h3, h4, h5, h6") || []).forEach((heading) => {
    if (heading.closest?.(`[${NAV_HOST_ATTRIBUTE}], [${SUBMISSION_HOST_ATTRIBUTE}], [${FOOTER_HOST_ATTRIBUTE}]`)) return;
    const key = getTeilKey(heading);
    if (!key || !declaredKeys.has(key) || found.has(key)) return;
    const element = findSectionRoot(pageRoot, heading);
    if (element && element !== pageRoot) found.set(key, element);
  });

  return assignment.sections
    .filter(({ key }) => found.has(key))
    .map((section) => ({ ...section, element: found.get(section.key) }));
};

export default function A1SharedAssignmentWorkbookBridge({ assignmentKey }) {
  const assignment = getA1Assignment(assignmentKey);
  if (!assignment) throw new Error(`Unknown canonical A1 assignment: ${assignmentKey}`);

  const [mountState, setMountState] = useState({
    navHost: null,
    overviewGuidanceHost: null,
    grammarHost: null,
    submissionHost: null,
    footerHost: null,
    sectionActionHosts: [],
    sections: [],
  });
  const availableSections = useMemo(
    () => mountState.sections.map(({ element, ...section }) => section),
    [mountState.sections],
  );
  const hasGrammar = Boolean(getA1GrammarNotesComponent(assignment.assignmentKey));
  const draftProfile = getA1TutorDraftProfile(assignment.assignmentKey);
  const { activeTab, openTab } = useA1WorkbookTabState({ assignment, sections: availableSections, hasGrammar, hasMusic: true });
  const pendingViewportTabRef = useRef("");

  const openTabFromSectionAction = useCallback((key) => {
    pendingViewportTabRef.current = key;
    openTab(key);
  }, [openTab]);

  useEffect(() => {
    if (typeof document === "undefined") return undefined;
    let cancelled = false;
    let installed = false;
    let frame = null;
    let attempts = 0;
    let observer = null;
    let installedSections = [];
    let createdHosts = [];

    const scheduleInstall = () => {
      if (cancelled || installed || frame !== null) return;
      frame = window.requestAnimationFrame(() => {
        frame = null;
        install();
      });
    };

    const retryInstall = () => {
      attempts += 1;
      if (attempts < 120) scheduleInstall();
    };

    const install = () => {
      if (cancelled || installed) return;
      const main = document.querySelector("main.layout-main") || document.querySelector("main");
      const pageRoot = findWorkbookPageRoot(main);
      if (!main || !pageRoot) {
        retryInstall();
        return;
      }

      const sections = discoverA1BridgeSections({ pageRoot, assignment });
      if (sections.length !== assignment.sections.length) {
        retryInstall();
        return;
      }

      if (findExistingBridgeHosts(pageRoot).length) {
        retryInstall();
        return;
      }

      const navHost = document.createElement("div");
      navHost.setAttribute(NAV_HOST_ATTRIBUTE, "true");
      navHost.setAttribute("data-assignment-key", assignment.assignmentKey);
      const overviewGuidanceHost = document.createElement("div");
      overviewGuidanceHost.setAttribute(OVERVIEW_GUIDANCE_HOST_ATTRIBUTE, "true");
      overviewGuidanceHost.setAttribute("data-assignment-key", assignment.assignmentKey);
      const grammarHost = document.createElement("div");
      grammarHost.setAttribute(GRAMMAR_HOST_ATTRIBUTE, "true");
      grammarHost.setAttribute("data-assignment-key", assignment.assignmentKey);
      const submissionHost = document.createElement("div");
      submissionHost.setAttribute(SUBMISSION_HOST_ATTRIBUTE, "true");
      submissionHost.setAttribute("data-assignment-key", assignment.assignmentKey);
      const footerHost = document.createElement("div");
      footerHost.setAttribute(FOOTER_HOST_ATTRIBUTE, "true");
      footerHost.setAttribute("data-assignment-key", assignment.assignmentKey);
      const sectionActionHosts = sections.map(({ key, element }) => {
        const host = document.createElement("div");
        host.setAttribute(SECTION_ACTION_HOST_ATTRIBUTE, "true");
        host.setAttribute("data-assignment-key", assignment.assignmentKey);
        host.setAttribute("data-section-key", key);
        element.appendChild(host);
        return { key, host };
      });

      pageRoot.prepend(navHost, overviewGuidanceHost, grammarHost, submissionHost);
      pageRoot.appendChild(footerHost);
      installed = true;
      observer?.disconnect();
      createdHosts = [
        navHost,
        overviewGuidanceHost,
        grammarHost,
        submissionHost,
        footerHost,
        ...sectionActionHosts.map(({ host }) => host),
      ];
      installedSections = sections;

      Array.from(pageRoot.querySelectorAll('[role="tablist"]')).forEach((tabList) => {
        const labels = Array.from(tabList.querySelectorAll("button")).map((button) => normalizeText(button.textContent).toLowerCase());
        if (labels.includes("assignment") && labels.includes("submit")) setElementVisible(tabList, false);
      });
      Array.from(pageRoot.querySelectorAll('[data-a1-teil-navigation="true"], [aria-label="A1 Day 21 workbook navigation"]'))
        .forEach((element) => setElementVisible(element, false));

      setMountState({
        navHost,
        overviewGuidanceHost,
        grammarHost,
        submissionHost,
        footerHost,
        sectionActionHosts,
        sections,
      });
    };

    observer = new MutationObserver(scheduleInstall);
    observer.observe(document.body, { childList: true, subtree: true });
    scheduleInstall();

    return () => {
      cancelled = true;
      observer?.disconnect();
      if (frame !== null) window.cancelAnimationFrame(frame);
      installedSections.forEach(({ element }) => restoreElement(element));
      createdHosts.forEach((host) => {
        if (host.parentNode) host.parentNode.removeChild(host);
      });
    };
  }, [assignment.assignmentKey]);

  useEffect(() => {
    mountState.sections.forEach(({ key, element }) => setElementVisible(element, activeTab === key));
    if (mountState.overviewGuidanceHost?.isConnected) {
      mountState.overviewGuidanceHost.style.display = hasGrammar && activeTab === "overview" ? "" : "none";
    }
    if (mountState.grammarHost?.isConnected) {
      mountState.grammarHost.style.display = activeTab === "grammar" ? "" : "none";
    }
    if (mountState.submissionHost?.isConnected) {
      mountState.submissionHost.style.display = activeTab === "submit" ? "" : "none";
    }
  }, [activeTab, hasGrammar, mountState.grammarHost, mountState.overviewGuidanceHost, mountState.sections, mountState.submissionHost]);

  useEffect(() => {
    if (!pendingViewportTabRef.current || pendingViewportTabRef.current !== activeTab) return;
    pendingViewportTabRef.current = "";
    const target = activeTab === "submit"
      ? mountState.submissionHost
      : mountState.sections.find(({ key }) => key === activeTab)?.element;
    moveA1WorkbookViewportTo(target?.isConnected === false ? null : target);
  }, [activeTab, mountState.sections, mountState.submissionHost]);

  const navHost = mountState.navHost?.isConnected ? mountState.navHost : null;
  const overviewGuidanceHost = mountState.overviewGuidanceHost?.isConnected ? mountState.overviewGuidanceHost : null;
  const grammarHost = mountState.grammarHost?.isConnected ? mountState.grammarHost : null;
  const submissionHost = mountState.submissionHost?.isConnected ? mountState.submissionHost : null;
  const footerHost = mountState.footerHost?.isConnected ? mountState.footerHost : null;
  const sectionActionHosts = mountState.sectionActionHosts.filter(({ host }) => host?.isConnected);

  if (!navHost) return null;

  const portals = (
    <>
      {createPortal(
        <>
          <A1SharedWorkbookTabBar
            assignment={assignment}
            sections={availableSections}
            activeTab={activeTab}
            onSelect={openTab}
            hasGrammar={hasGrammar}
            hasMusic
            groupActivities
          />
          {activeTab === "music" && <WorkbookDayMusic level="A1" day={assignment.day} learningMode="tutor" hideLegacyNotes />}
          {activeTab === "game" && <LessonGamePanel assignmentKey={assignment.assignmentKey} onBackToStudy={() => openTab("overview")} />}
        </>,
        navHost,
      )}
      {overviewGuidanceHost && hasGrammar ? createPortal(
        <A1TutorMarkedOverviewGuidance />,
        overviewGuidanceHost,
      ) : null}
      {grammarHost && hasGrammar ? createPortal(
        <A1WorkbookGrammarNotes assignmentKey={assignment.assignmentKey} />,
        grammarHost,
      ) : null}
      {submissionHost ? createPortal(
        <A1CanonicalSubmissionPanel assignment={assignment} />,
        submissionHost,
      ) : null}
      {sectionActionHosts.map(({ key, host }) => createPortal(
        <React.Fragment key={`${assignment.assignmentKey}-${key}-draft-and-action`}>
          {draftProfile?.sections?.[key] ? <A1TutorDraftSectionCapture sectionKey={key} /> : null}
          <A1WorkbookSectionAction
            sections={availableSections}
            sectionKey={key}
            onSelect={openTabFromSectionAction}
          />
        </React.Fragment>,
        host,
        `${assignment.assignmentKey}-${key}-action`,
      ))}
      {footerHost ? createPortal(
        <A1AssignmentNeighborLinks assignmentKey={assignment.assignmentKey} />,
        footerHost,
      ) : null}
    </>
  );

  return draftProfile ? (
    <A1TutorWorkbookDraftProvider assignment={assignment}>
      {portals}
    </A1TutorWorkbookDraftProvider>
  ) : portals;
}

export const __TESTING__ = {
  findExistingBridgeHosts,
  findSectionRoot,
  findWorkbookPageRoot,
  getTeilKey,
  getTopLevelChild,
  normalizeText,
};
