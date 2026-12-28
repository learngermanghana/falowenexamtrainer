import { NotesButton } from "./RevisionNotes";
import { prepareStoryAudio } from "../services/feedbackAudio";
import React, { useEffect, useState } from "react";
import WorkbookDayMusic, { normalizeWorkbookSong } from "./WorkbookDayMusic";
import { getYouTubeVideoId } from "./A1WorkbookMediaPanel";
import { styles } from "../styles";
import A1StudyPartner from "./A1StudyPartner";
import { getA1PracticeGame } from "../data/a1ChapterGames";
import { getTopicGame } from "../data/topicGames";
import { LessonGamePanel } from "./LessonActivityNavigation";

// This wrapper is for independent A1 practice books only. Do not mount it
// around A1TutorMarkedWorkbookShell or any submission/assessment route.
let musicCatalogPromise;
const loadA1PracticeMusicCatalog = () => {
  if (!musicCatalogPromise) {
    const read = async (path) => {
      const response = await fetch(path, { cache: "no-cache" });
      if (!response.ok) throw new Error("Music catalog unavailable");
      return response.json();
    };
    musicCatalogPromise = Promise.allSettled([
      read("/music/catalog.json"),
      read("/api/music-library"),
    ]).then(([curated, discovered]) => {
      if (curated.status === "rejected" && discovered.status === "rejected") {
        throw new Error("Music catalog unavailable");
      }
      const published = curated.status === "fulfilled" && Array.isArray(curated.value?.tracks)
        ? curated.value.tracks : [];
      const uploaded = discovered.status === "fulfilled" && discovered.value?.ok && Array.isArray(discovered.value?.tracks)
        ? discovered.value.tracks : [];
      return [...published, ...uploaded];
    }).catch((error) => {
      musicCatalogPromise = null; // Allow retry next time the practice book opens.
      throw error;
    });
  }
  return musicCatalogPromise;
};

export const selectPracticeBookVideos = (resources = []) => {
  const seenIds = new Set();
  let aiSelected = false;
  return resources.filter((resource) => {
    const url = String(resource?.url || "").trim();
    if (!url) return false;
    const videoId = getYouTubeVideoId(url);
    const identity = videoId || url;
    if (seenIds.has(identity)) return false;
    if (resource.kind === "ai") {
      if (aiSelected) return false; // At most one AI explanation per practice book.
      aiSelected = true;
    }
    seenIds.add(identity);
    return resource.kind === "teacher" || resource.kind === "ai";
  });
};

export default function A1PracticeBookLayout({ day, chapter, title, overview = "", children }) {
  const routeParams = new URLSearchParams(typeof window === "undefined" ? "" : window.location.search);
  const sharedA2 = Number(day) === 14 && routeParams.get("level")?.toUpperCase() === "A2"
    && Number(routeParams.get("day")) === 17;
  const practiceGame = sharedA2 ? getTopicGame("A2", 17) : getA1PracticeGame(day, chapter);
  const hasGame = Boolean(practiceGame);
  const [tab, setTab] = useState("overview");
  const [hasMusic, setHasMusic] = useState(false);
  const [musicStatus, setMusicStatus] = useState("loading");
  useEffect(() => {
    let cancelled = false;
    setHasMusic(false);
    setMusicStatus("loading");
    loadA1PracticeMusicCatalog()
      .then((tracks) => {
        if (cancelled) return;
        setHasMusic(tracks.some((track) => normalizeWorkbookSong(track, "A1", Number(day))));
        setMusicStatus("ready");
      })
      .catch(() => { if (!cancelled) setMusicStatus("error"); });
    return () => { cancelled = true; };
  }, [day]);

  useEffect(() => {
    if ((musicStatus === "ready" && !hasMusic && tab === "music")
        || (tab === "game" && !hasGame)) setTab("overview");
  }, [hasMusic, musicStatus, hasGame, tab]);

  const changeTab = (nextTab) => setTab(nextTab);
  // Match the bold, high-contrast tutor-marked A1 navigation.
  const tabStyle = (selected) => ({
    ...styles.secondaryButton,
    background: selected ? "#2563eb" : "#ffffff",
    borderColor: selected ? "#2563eb" : "#93c5fd",
    color: selected ? "#ffffff" : "#1d4ed8",
    borderRadius: 12,
    cursor: "pointer",
    flex: "1 1 112px",
    fontWeight: 900,
    lineHeight: 1.2,
    minHeight: 50,
    minWidth: 0,
    padding: "10px 12px",
    whiteSpace: "normal",
  });

  return (
    <main data-a1-practice-book-layout="true" data-practice-day={day}
      style={{ ...styles.container, display: "grid", gap: 16, paddingBottom: 32 }}>
      <header style={{ ...styles.card, display: "grid", gap: 12, border: "1px solid #dbeafe" }}>
        <div style={{ color: "#475569", fontSize: 12, fontWeight: 800 }}>
          A1 · Day {day}{chapter ? " · Kapitel " + chapter : ""} · PRACTICE BOOK
        </div>
        <div className="rn-title"><h1 style={{ margin: 0, fontSize: "clamp(1.3rem, 2.5vw, 1.9rem)", color: "#0f172a" }}>
          {title}
        </h1><NotesButton level="A1" day={day} title={title} view={tab} /></div>
        {/* Canonical teacher and AI players already appear above this practice
            book. Do not repeat their links or players inside the workbook. */}
        {tab !== "game" && (!routeParams.get("level") || routeParams.get("level").toUpperCase() === "A1") && (
          <A1StudyPartner key={day + ":" + chapter} lesson={{ kind: "practice", day, chapter: Number(day) === 5 ? "1.3" : chapter, title }} section={{ overview: "Overview and lecture review", workbook: "Workbook practice", music: "Music" }[tab]} />
        )}
      </header>

      <section style={{ ...styles.card, padding: 0, overflow: "hidden" }}>
        <nav aria-label="A1 practice book sections" data-a1-practice-tabs="true"
          style={{
            ...styles.card,
            border: "2px solid #2563eb",
            background: "linear-gradient(135deg, #dbeafe 0%, #ffffff 74%)",
            display: "flex",
            flexWrap: "wrap",
            gap: 8,
            padding: 12,
            overflowX: "auto",
            WebkitOverflowScrolling: "touch",
          }}>
          <button type="button" style={tabStyle(tab === "overview")}
            aria-current={tab === "overview" ? "page" : undefined}
            onClick={() => changeTab("overview")}>Overview</button>
          <button type="button" style={tabStyle(tab === "workbook")}
            aria-current={tab === "workbook" ? "page" : undefined}
            onClick={() => changeTab("workbook")}>Workbook</button>
          {/* Keep this slot in the flex row even if no song is published. This
              prevents the other tabs from resizing when the catalog settles. */}
          <div data-a1-practice-music-slot={hasMusic ? "available" : musicStatus}
            aria-hidden={hasMusic ? undefined : "true"}
            style={{
              boxSizing: "border-box",
              display: "grid",
              flex: "1 1 112px",
              minWidth: 0,
              minHeight: 50,
              borderRadius: 12,
              visibility: hasMusic || musicStatus === "loading" ? "visible" : "hidden",
              background: !hasMusic && musicStatus === "loading" ? "#dbeafe" : undefined,
            }}>
            {hasMusic ? (
              <button type="button" style={tabStyle(tab === "music")}
                aria-current={tab === "music" ? "page" : undefined}
                onClick={() => changeTab("music")}>♫ Music</button>
            ) : null}
          </div>
          {practiceGame && (
            <button type="button" style={tabStyle(tab === "game")}
              aria-current={tab === "game" ? "page" : undefined}
              onClick={() => { if (!sharedA2) prepareStoryAudio(); changeTab("game"); }}>Game</button>
          )}
        </nav>

        <div data-a1-practice-panel="overview" hidden={tab !== "overview"} style={{ padding: 18 }}>
          <div style={{ display: "grid", gap: 14, lineHeight: 1.7 }}>
            <h2 style={{ margin: 0, fontSize: 21 }}>Welcome to Day {day}</h2>
            <p style={{ margin: 0 }}>{overview || "Review the lesson and complete the practice activities in the Workbook tab."}</p>
            <div style={{ padding: 14, background: "#f1f5f9", borderRadius: 12 }}>
              Teacher lecture and AI explanation are optional resources above.
              Open <strong>Workbook</strong> for every original exercise.
              {hasMusic ? " You can also listen to the lesson song in Music." : ""}
            </div>
            <button type="button" onClick={() => changeTab("workbook")}
              style={{ ...styles.primaryButton, justifySelf: "start" }}>
              Open Workbook →
            </button>
          </div>
        </div>

        <div data-a1-practice-panel="workbook" hidden={tab !== "workbook"}
          style={{ padding: "12px 0" }}>
          {/* Keep the original component mounted when switching tabs so typed
              answers, controls, class discussion state and exercise order survive. */}
          {children}
        </div>

        {hasMusic && tab === "music" ? (
          <div data-a1-practice-panel="music" style={{ padding: 18 }}>
            <WorkbookDayMusic level="A1" day={day} learningMode="self"
              hideLegacyNotes compact />
          </div>
        ) : null}
        {practiceGame && tab === "game" && (
          <div data-a1-practice-panel="game" style={{ padding: 18 }}>
            <LessonGamePanel
              assignmentKey={sharedA2 ? undefined : practiceGame.id}
              level={sharedA2 ? "A2" : "A1"}
              day={sharedA2 ? 17 : day}
              onBackToStudy={() => changeTab("workbook")}
            />
          </div>
        )}
      </section>
    </main>
  );
}
