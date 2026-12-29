import React, { useEffect, useId, useState } from "react";
import { getWritingCheatSheet } from "../data/writingCheatSheets";
import {
  getPublishedWritingVideoResource,
  getYouTubeEmbedUrl,
} from "../data/writingVideoResources";
import { styles } from "../styles";
import { getWritingIdeas } from "../data/writingIdeas";
import WritingTaskPrompt from "./WritingTaskPrompt";
import {
  A2LetterTemplateCheatSheet,
  A2WritingPlanner,
} from "./A2WritingWorkspaceSupport";

export const WritingVideoSupportCard = ({ writingVideo, writingVideoEmbed }) => {
  if (!writingVideo?.url) return null;

  return (
    <section
      data-writing-video-support="true"
      aria-label="Writing video and essay ideas"
      style={{
        display: "grid",
        gap: 12,
        border: "1px solid #bfdbfe",
        borderRadius: 16,
        padding: 14,
        background: "linear-gradient(135deg,#eff6ff,#f8fafc)",
      }}
    >
      <span
        style={{
          width: "fit-content",
          borderRadius: 999,
          padding: "5px 10px",
          background: "#dbeafe",
          color: "#1e3a8a",
          fontSize: ".82rem",
          fontWeight: 800,
        }}
      >
        {writingVideo.badge || "Watch before writing · Essay Ideas"}
      </span>

      <div style={{ display: "grid", gap: 6 }}>
        <h3 style={{ margin: 0, color: "#1e3a8a" }}>
          {writingVideo.heading || "Get ideas for this exact essay"}
        </h3>
        <strong style={{ color: "#0f172a" }}>
          {writingVideo.title || "Writing explanation video"}
        </strong>
        {writingVideo.description ? (
          <p style={{ margin: 0, color: "#475569", lineHeight: 1.7 }}>
            {writingVideo.description}
          </p>
        ) : null}
      </div>

      {writingVideoEmbed ? (
        <div
          style={{
            position: "relative",
            width: "100%",
            paddingTop: "56.25%",
            borderRadius: 16,
            overflow: "hidden",
            background: "#0f172a",
          }}
        >
          <iframe
            title={writingVideo.title || "Writing explanation video"}
            src={writingVideoEmbed}
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              border: 0,
            }}
          />
        </div>
      ) : (
        <a
          href={writingVideo.url}
          target="_blank"
          rel="noreferrer"
          style={{ ...styles.linkButton, width: "fit-content" }}
        >
          Open writing video
        </a>
      )}
    </section>
  );
};

export default function WritingCheatSheetTabs({ level, day, writingIdeaPoints, children }) {
  const baseId = useId();
  const taskTabId = `${baseId}-writing-task-tab`;
  const cheatSheetTabId = `${baseId}-writing-cheat-sheet-tab`;
  const ideasTabId = `${baseId}-writing-ideas-tab`;
  const ideasPanelId = `${baseId}-writing-ideas-panel`;
  const taskPanelId = `${baseId}-writing-task-panel`;
  const cheatSheetPanelId = `${baseId}-writing-cheat-sheet-panel`;
  const [writeView, setWriteView] = useState("task");
  const normalizedLevel = String(level || "").trim().toUpperCase();
  const isA2 = normalizedLevel === "A2";
  const writingCheatSheet = getWritingCheatSheet(level, day)
    .filter(({ layout }) => !isA2 || layout !== "template");
  const writingVideo = getPublishedWritingVideoResource(level, day);
  const writingVideoEmbed = getYouTubeEmbedUrl(writingVideo?.url);
  const hasWritingVideo = Boolean(writingVideo?.url);
  const hasCheatSheet = writingCheatSheet.length > 0 || isA2;
  const taskChildren = React.Children.toArray(children);
  const [questionContent, ...writingWorkspaceContent] = taskChildren;
  const visibleTaskPoints = writingIdeaPoints ?? (questionContent?.type === WritingTaskPrompt
    ? questionContent.props.lesson?.writingPromptBullets
    : null);
  const ideas = getWritingIdeas(normalizedLevel, day, visibleTaskPoints);
  const hasIdeas = ideas.length > 0;
  const handleTabKeys = event => {
    if (!hasIdeas || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const tabs = Array.from(event.currentTarget.querySelectorAll('[role="tab"]'));
    const current = tabs.indexOf(event.target);
    if (current < 0) return;
    const target = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 :
      (current + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
    event.preventDefault();
    tabs[target].focus();
    tabs[target].click();
  };
  const compactAdvanced = ["B2", "C1"].includes(normalizedLevel);
  const resourceLinks = compactAdvanced ? writingWorkspaceContent.filter(child => React.isValidElement(child) && child.props?.href) : [];
  const editorContent = compactAdvanced ? writingWorkspaceContent.filter(child => !resourceLinks.includes(child)) : writingWorkspaceContent;

  useEffect(() => setWriteView("task"), [level, day]);

  if (!hasWritingVideo && !hasCheatSheet && !compactAdvanced) return children;

  const taskContent = (
    <>
      {isA2 ? <A2WritingPlanner /> : null}
      {questionContent || null}
      {compactAdvanced ? editorContent : null}
      {hasWritingVideo ? (
        <WritingVideoSupportCard
          writingVideo={writingVideo}
          writingVideoEmbed={writingVideoEmbed}
        />
      ) : null}
      {compactAdvanced ? resourceLinks : writingWorkspaceContent}
    </>
  );

  if (!hasCheatSheet && !hasIdeas) {
    return <div style={{ display: "grid", gap: 14 }}>{taskContent}</div>;
  }

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <div
        role="tablist"
        aria-label="Writing support"
        onKeyDown={handleTabKeys}
        style={{
          display: "flex",
          gap: 8,
          flexWrap: "wrap",
          padding: 6,
          border: "1px solid #dbeafe",
          borderRadius: 14,
          background: "#eff6ff",
        }}
      >
        <button
          id={taskTabId}
          type="button"
          role="tab"
          aria-selected={writeView === "task"}
          tabIndex={hasIdeas ? (writeView === "task" ? 0 : -1) : undefined}
          aria-controls={taskPanelId}
          onClick={() => setWriteView("task")}
          style={{
            ...(writeView === "task" ? styles.primaryButton : styles.secondaryButton),
            borderRadius: 999,
          }}
        >
          {isA2 ? "Write + Mark My Letter" : "Schreiben Task"}
        </button>
        {hasCheatSheet ? <button
          id={cheatSheetTabId}
          type="button"
          role="tab"
          aria-selected={writeView === "cheatSheet"}
          tabIndex={hasIdeas ? (writeView === "cheatSheet" ? 0 : -1) : undefined}
          aria-controls={cheatSheetPanelId}
          onClick={() => setWriteView("cheatSheet")}
          style={{
            ...(writeView === "cheatSheet" ? styles.primaryButton : styles.secondaryButton),
            borderRadius: 999,
          }}
        >
          {isA2 ? "Formal + Informal Cheat Sheet" : "Cheat Sheet"}
        </button> : null}
        {hasIdeas ? (
          <button
            id={ideasTabId}
            type="button"
            role="tab"
            aria-selected={writeView === "ideas"}
            tabIndex={writeView === "ideas" ? 0 : -1}
            aria-controls={ideasPanelId}
            onClick={() => setWriteView("ideas")}
            style={{
              ...(writeView === "ideas" ? styles.primaryButton : styles.secondaryButton),
              borderRadius: 999,
            }}
          >
            Ideas
          </button>
        ) : null}
      </div>

      <div
        id={taskPanelId}
        role="tabpanel"
        hidden={writeView !== "task"}
        aria-labelledby={taskTabId}
        style={{ display: writeView === "task" ? "grid" : "none", gap: 14 }}
      >
        {taskContent}
      </div>

      {hasIdeas ? (
        <div
          id={ideasPanelId}
          role="tabpanel"
          aria-labelledby={ideasTabId}
          hidden={writeView !== "ideas"}
          lang="de"
          style={{
            display: writeView === "ideas" ? "grid" : "none",
            gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 290px), 1fr))",
            gap: 10,
          }}
        >
          <p style={{ gridColumn: "1 / -1", margin: 0 }}>
            Wähle zu jedem Punkt eine Idee und führe sie in eigenen Worten aus.
          </p>
          {ideas.map(({ heading, options }, i) => (
            <section key={heading} style={{ border: "1px solid #e2e8f0", borderRadius: 12, padding: 12 }}>
              <h3 style={{ margin: "0 0 6px", fontSize: ".95rem" }}>{i + 1}. {heading}</h3>
              <ul style={{ margin: 0, paddingInlineStart: 20, lineHeight: 1.5 }}>
                {options.map(option => <li key={option}>{option}</li>)}
              </ul>
            </section>
          ))}
        </div>
      ) : null}

      {writeView === "cheatSheet" && hasCheatSheet ? (
        <div
          id={cheatSheetPanelId}
          role="tabpanel"
          aria-labelledby={cheatSheetTabId}
          style={{ display: "grid", gap: 16 }}
        >
          {isA2 ? <A2LetterTemplateCheatSheet /> : null}

          {writingCheatSheet.map((section) => {
            const isTemplate = section.layout === "template";

            return (
              <section
                key={section.id}
                data-cheat-sheet-layout={section.layout || "cards"}
                style={{ display: "grid", gap: 10 }}
              >
                <h3 style={{ margin: 0, fontSize: "1rem", color: "#1e3a8a" }}>
                  {section.title}
                </h3>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: isTemplate
                      ? "1fr"
                      : "repeat(auto-fit,minmax(min(100%,280px),1fr))",
                    gap: 8,
                  }}
                >
                  {section.items.map((item) => (
                    <div
                      key={`${section.id}-${item.phrase}`}
                      style={{
                        display: "grid",
                        gridTemplateColumns: isTemplate
                          ? "minmax(110px,180px) minmax(0,1fr)"
                          : "repeat(auto-fit,minmax(min(100%,180px),1fr))",
                        gap: 12,
                        alignItems: isTemplate ? "start" : "center",
                        border: "1px solid #e2e8f0",
                        borderRadius: 12,
                        padding: 12,
                        background: isTemplate ? "#ffffff" : "#f8fafc",
                        overflowWrap: "anywhere",
                      }}
                    >
                      <strong style={{ color: "#0f172a" }}>{item.phrase}</strong>
                      <div style={{ color: "#475569", whiteSpace: "pre-line", lineHeight: 1.7 }}>
                        <div>{item.meaning}</div>
                        {item.grammar ? <div style={{ marginTop: 6, fontSize: ".86rem" }}><strong>Grammatik:</strong> {item.grammar}</div> : null}
                        {item.example ? <div style={{ marginTop: 6 }}><strong>Beispiel:</strong> {item.example}</div> : null}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
