import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { courseSchedules } from "../data/courseSchedule";
import { resolveStrictInAppWorkbookRoute } from "../data/strictInAppWorkbookRoutes";
import { styles } from "../styles";
import { getA2B1WorkbookExperienceContext } from "./BookPdfDownloadInjector";

const LEVELS = ["A1", "A2", "B1", "B2", "C1"];
const HOST_ID = "falowen-universal-workbook-navigation";

const toArray = (value) => (Array.isArray(value) ? value : value ? [value] : []);
const normalizeChapter = (value = "") => String(value || "").trim().toLowerCase();

const normalizeCourseDestination = (value = "") => {
  const raw = String(value || "").trim();
  if (!raw) return "";

  try {
    const url = new URL(raw, "https://www.falowen.app");
    if (!["falowen.app", "www.falowen.app"].includes(url.hostname)) return "";
    if (!url.pathname.startsWith("/campus/course/")) return "";
    return `${url.pathname.replace(/\/+$/, "") || "/"}${url.search}`;
  } catch {
    return "";
  }
};

const destinationParts = (destination = "") => {
  try {
    const url = new URL(destination, "https://www.falowen.app");
    return {
      pathname: url.pathname.replace(/\/+$/, "") || "/",
      view: url.searchParams.get("view") || "",
      chapter: url.searchParams.get("chapter") || "",
    };
  } catch {
    return { pathname: "", view: "", chapter: "" };
  }
};

const navigationResources = (entry = {}) => {
  const resources = [
    ...toArray(entry.schreiben_sprechen),
    ...toArray(entry.lesen_hören),
  ].filter((resource) => resource && typeof resource === "object");

  return resources.length ? resources : [entry];
};

const resolveResourceDestination = (level, entry = {}, resource = {}) => {
  const day = Number(entry?.day);

  // B2 and C1 use the self-learning workbook page itself as the canonical
  // lesson destination. Workbook-to-workbook navigation should therefore
  // open that page directly instead of routing through a legacy workbook URL
  // or an intermediate ?view=workbook state. Carry radio=done so a learner
  // who is already moving between workbooks does not see Falowen Radio again.
  if (["B2", "C1"].includes(level) && Number.isFinite(day)) {
    return `/campus/course/lesson/${level}/${day}?radio=done`;
  }

  const chapter = resource?.chapter || entry?.chapter || "";
  const fallback = resource?.workbook_link || resource?.workbookRoute || entry?.workbook_link || entry?.workbookRoute || "";
  const resolved = resolveStrictInAppWorkbookRoute({
    level,
    day: entry?.day,
    chapter,
    fallback,
  });
  const destination = normalizeCourseDestination(resolved);
  if (destination) return destination;

  if (level === "B1" && Number.isFinite(day)) {
    return `/campus/course/lesson/${level}/${day}?view=workbook`;
  }

  return "";
};

export const buildWorkbookNavigationEntries = (schedules = courseSchedules) => {
  const byLevel = {};

  LEVELS.forEach((level) => {
    const seenDestinations = new Set();
    const entries = [];

    toArray(schedules?.[level]).forEach((entry, scheduleIndex) => {
      navigationResources(entry).forEach((resource, resourceIndex) => {
        const destination = resolveResourceDestination(level, entry, resource);
        const destinationKey = destination.toLowerCase();
        if (!destination || seenDestinations.has(destinationKey)) return;
        seenDestinations.add(destinationKey);

        const day = Number(entry?.day);
        const chapter = String(resource?.chapter || entry?.chapter || "").trim();
        const title = String(
          resource?.topic ||
            resource?.title ||
            resource?.assignmentTitle ||
            entry?.topic ||
            entry?.title ||
            `Day ${entry?.day}`
        ).trim();

        entries.push({
          level,
          index: entries.length,
          scheduleIndex,
          resourceIndex,
          day,
          chapter,
          title,
          destination,
        });
      });
    });

    byLevel[level] = entries;
  });

  return byLevel;
};

const routeMatches = ({ destination }, pathname, search) => {
  const currentPath = String(pathname || "").replace(/\/+$/, "") || "/";
  const currentParams = new URLSearchParams(search || "");
  const target = destinationParts(destination);
  if (!target.pathname || target.pathname.toLowerCase() !== currentPath.toLowerCase()) return false;
  if (target.view && currentParams.get("view") !== target.view) return false;
  if (target.chapter && currentParams.get("chapter") !== target.chapter) return false;
  return true;
};

export const resolveWorkbookNavigation = ({ pathname = "", search = "", schedules = courseSchedules } = {}) => {
  const entriesByLevel = buildWorkbookNavigationEntries(schedules);
  let currentLevel = "";
  let currentIndex = -1;

  for (const level of LEVELS) {
    const index = entriesByLevel[level].findIndex((entry) => routeMatches(entry, pathname, search));
    if (index >= 0) {
      currentLevel = level;
      currentIndex = index;
      break;
    }
  }

  if (!currentLevel) {
    const genericMatch = String(pathname || "").match(/^\/campus\/course\/lesson\/(A1|A2|B1|B2|C1)\/(\d+)\/?$/i);
    if (genericMatch) {
      currentLevel = genericMatch[1].toUpperCase();
      const day = Number(genericMatch[2]);
      const requestedChapter = normalizeChapter(new URLSearchParams(search || "").get("chapter"));
      currentIndex = entriesByLevel[currentLevel].findIndex(
        (entry) => entry.day === day && (!requestedChapter || normalizeChapter(entry.chapter) === requestedChapter)
      );
      if (currentIndex < 0) {
        currentIndex = entriesByLevel[currentLevel].findIndex((entry) => entry.day === day);
      }
    }
  }

  if (!currentLevel || currentIndex < 0) return null;

  const entries = entriesByLevel[currentLevel];
  return {
    level: currentLevel,
    current: entries[currentIndex] || null,
    previous: entries[currentIndex - 1] || null,
    next: entries[currentIndex + 1] || null,
    isFinalLesson: currentIndex === entries.length - 1,
  };
};

const TERMINAL_COURSE_ROUTES = new Set([
  "/campus/course/a1-final-mock-exam",
  "/campus/course/conjunctions-5-10",
]);

export const shouldUseUniversalWorkbookNavigator = ({ pathname = "", search = "" } = {}) => {
  const normalizedPath = String(pathname || "").replace(/\/+$/, "").toLowerCase();
  if (TERMINAL_COURSE_ROUTES.has(normalizedPath)) return false;
  // B2 Days 1–28 own core-chapter navigation in B2UnifiedGuidedWorkbookPage.
  // Do not append a second, sequential-day navigator on any of their tabs.
  const b2Lesson = normalizedPath.match(/^\/campus\/course\/lesson\/b2\/(\d+)$/);
  if (b2Lesson && Number(b2Lesson[1]) >= 1 && Number(b2Lesson[1]) <= 28) return false;
  return !getA2B1WorkbookExperienceContext(pathname, search);
};

const lessonLabel = (lesson) => {
  if (!lesson) return "";
  const parts = [`${lesson.level} · Day ${lesson.day}`];
  if (lesson.chapter) parts.push(`Kapitel ${lesson.chapter}`);
  return parts.join(" · ");
};

const NavigationCard = ({ navigation }) => (
  <section
    data-universal-workbook-navigation-card="true"
    aria-label="Workbook lesson navigation"
    style={{
      ...styles.card,
      width: "min(100%, 980px)",
      margin: "0 auto",
      display: "grid",
      gap: 14,
      border: "2px solid #2563eb",
      background: "linear-gradient(135deg, #eff6ff 0%, #ffffff 65%, #eef2ff 100%)",
      boxShadow: "0 18px 38px rgba(37, 99, 235, 0.16)",
    }}
  >
    <div style={{ display: "grid", gap: 5 }}>
      <span style={{ ...styles.badge, width: "fit-content", background: "#dbeafe", color: "#1e40af" }}>
        Continue learning
      </span>
      <h2 style={{ margin: 0, color: "#0f172a", fontSize: "clamp(1.2rem, 3.5vw, 1.6rem)" }}>
        {navigation.next ? "Ready for the next lesson?" : `${navigation.level} Course Book complete`}
      </h2>
      <p style={{ margin: 0, color: "#475569", lineHeight: 1.65 }}>
        {navigation.next
          ? `Continue directly to ${lessonLabel(navigation.next)} · ${navigation.next.title}. You do not need to return to the Course Book first.`
          : "You have reached the final lesson in this level. Return to the Course Book or continue to the Exams Room."}
      </p>
    </div>

    <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "stretch" }}>
      {navigation.previous ? (
        <a
          href={navigation.previous.destination}
          style={{ ...styles.secondaryButton, textDecoration: "none", minHeight: 46, display: "inline-flex", alignItems: "center" }}
        >
          ← Previous lesson
        </a>
      ) : null}

      <a
        href="/campus/course"
        style={{ ...styles.secondaryButton, textDecoration: "none", minHeight: 46, display: "inline-flex", alignItems: "center" }}
      >
        Course Book
      </a>

      {navigation.next ? (
        <a
          href={navigation.next.destination}
          style={{
            ...styles.primaryButton,
            textDecoration: "none",
            minHeight: 46,
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            fontWeight: 900,
          }}
        >
          Next lesson →
        </a>
      ) : (
        <a
          href="/exams/overview"
          style={{ ...styles.primaryButton, textDecoration: "none", minHeight: 46, display: "inline-flex", alignItems: "center" }}
        >
          Open Exams Room
        </a>
      )}
    </div>
  </section>
);

export default function UniversalWorkbookLessonNavigator() {
  const location = useLocation();
  const [portalHost, setPortalHost] = useState(null);
  const navigation = useMemo(() => {
    if (!shouldUseUniversalWorkbookNavigator({ pathname: location.pathname, search: location.search })) {
      return null;
    }
    return resolveWorkbookNavigation({ pathname: location.pathname, search: location.search });
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!navigation || typeof document === "undefined") {
      setPortalHost(null);
      document.getElementById(HOST_ID)?.remove();
      return undefined;
    }

    let observer = null;
    let host = null;

    const install = () => {
      const main = document.querySelector("main.layout-main") || document.querySelector("main");
      if (!main) return false;

      host = document.getElementById(HOST_ID);
      if (!host) {
        host = document.createElement("div");
        host.id = HOST_ID;
        host.setAttribute("data-universal-workbook-navigation-host", "true");
        host.style.width = "100%";
        host.style.boxSizing = "border-box";
        host.style.padding = "18px 16px 34px";
        main.appendChild(host);
      }

      setPortalHost(host);
      return true;
    };

    if (!install()) {
      observer = new MutationObserver(() => {
        if (install()) observer?.disconnect();
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }

    return () => {
      observer?.disconnect();
      setPortalHost(null);
      if (host?.parentNode) host.parentNode.removeChild(host);
    };
  }, [navigation]);

  if (!navigation || !portalHost) return null;
  return createPortal(<NavigationCard navigation={navigation} />, portalHost);
}