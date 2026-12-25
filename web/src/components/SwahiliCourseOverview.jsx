import React, { lazy, Suspense, useState } from "react";
import { useTranslation } from "react-i18next";
import "../i18n";
import { useSwahiliProgress } from "../hooks/useSwahiliProgress";
import { Link } from "react-router-dom";
import { SWAHILI_LEVELS, summarizeSwahiliLevel } from "../data/swahili/curriculumRegistry";
import { getAccessibleLevels, normalizeCourseLevel } from "../utils/levelAccess";
import { ActivityRow } from "./LessonActivityNavigation";
import CourseBookLevelSelector from "./CourseBookLevelSelector";
import { styles } from "../styles";
import { courseBookStyles as book } from "./courseBookStyles";
import "./CourseTabResponsive.css";

const primaryLink = { ...styles.primaryButton, ...styles.primaryButtonLink, minHeight: 44 };

const SwahiliCourseGame = lazy(() => import("./SwahiliCourseGame"));
const COURSE_TABS = [
  { key: "lessons", label: "Lessons" },
  { key: "game", label: "Game" },
];

const FILTERS = [
  { key: "all", label: "All lessons" },
  { key: "available", label: "Available" },
  { key: "next", label: "Next lesson" },
  { key: "toDo", label: "To complete" },
  { key: "needsRevision", label: "Needs revision" },
];

export default function SwahiliCourseOverview({ basePath, preview, uid, assignedLevel, testingLevel = "" }) {
  const { t } = useTranslation();
  const ui = (key, options) => t("courseBookUi." + key, options);
  const sw = (key, options) => ui("sw." + key, options);
  const dayLabel = day => ui("day", { day });
  const levels = !preview && SWAHILI_LEVELS.includes(testingLevel) ? [testingLevel] : getAccessibleLevels(preview ? "A1" : assignedLevel, SWAHILI_LEVELS);
  const enrollment = normalizeCourseLevel(assignedLevel) || "A1";
  const defaultLevel = levels.at(-1);
  const [levelChoice, setLevelChoice] = useState(null);
  const level = levelChoice?.uid === uid && levelChoice?.enrollment === enrollment && levels.includes(levelChoice?.level)
    ? levelChoice.level : defaultLevel;
  const personal = Boolean(!preview && uid);
  const b2PracticePreview = personal && level === "B2" && testingLevel === "B2";
  const { records: allRecords, failed } = useSwahiliProgress(uid, personal);
  const records = allRecords?.filter(row => row.level === level) ?? null;
  const { lessons: LESSONS, published: PUBLISHED, required: ASSIGNMENTS, completed, reviewed, known: submissionKnown, next, percent, allSubmitted } = summarizeSwahiliLevel(level, records);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("lessons");
  const gameOpen = personal && activeTab === "game";

  function selectLevel(nextLevel) {
    setLevelChoice({ uid, enrollment, level: nextLevel });
    setSearch("");
    setFilter("all");
  }

  const levelSelector = <CourseBookLevelSelector levels={levels} value={level} onChange={selectLevel} />;

  const nextLabel = allSubmitted ? sw("reviewLessons") : sw("continue");
  const lessonPath = lesson => basePath + lesson.route;
  const submitPath = lesson => lessonPath(lesson) + "?view=submit";
  const query = search.trim().toLowerCase();
  const visible = LESSONS.filter((lesson) => {
    const record = records?.find((entry) => entry.day === lesson.day);
    const published = lesson.published;
    const matchesFilter = filter === "all" || (filter === "available" && (published || b2PracticePreview)) ||
      (filter === "next" && lesson === next) ||
      (filter === "toDo" && published && !lesson.practiceOnly && (record?.submitted !== true || record.review?.status === "needs_revision")) ||
      (filter === "needsRevision" && published && record?.review?.status === "needs_revision");
    return matchesFilter &&
      [`Day ${lesson.day}`, `Somo la ${lesson.day}`, dayLabel(lesson.day), lesson.title, lesson.objective, lesson.chapter, lesson.grammar]
        .some((value) => String(value).toLowerCase().includes(query));
  });
  const metrics = [
    [sw("published"), `${PUBLISHED.length}/${LESSONS.filter(lesson => lesson.day > 0).length}`],
    [ui("completed"), submissionKnown && ASSIGNMENTS.length ? `${completed}/${ASSIGNMENTS.length}` : `—/${ASSIGNMENTS.length}`],
    [ui("nextLesson"), allSubmitted ? sw("submitted") : next ? dayLabel(next.day) : sw("notPublished")],
    [sw("review"), submissionKnown ? sw("reviewed", { count: reviewed }) : "—"],
  ];

  return (
    <div className={`course-book a2-b1-course-book swahili-course-overview${preview ? " swahili-course-overview--preview" : ""}`}
      data-swahili-course-book="true">
      <section className="course-book-hero course-book-hero--compact" style={book.hero}>
        <div data-a1-coursebook-hero-header="true" style={book.heroHeader}>
          <div className="course-book-hero-copy">
            <p style={book.heroEyebrow}>{sw("eyebrow", { level })}</p>
            <h2 style={book.heroTitle}>{sw("title")}</h2>
            <p style={book.heroText}>{allSubmitted ? sw("finished") : next ? <>{ui("next")} <strong>{dayLabel(next.day)} · {next.title}</strong></> : b2PracticePreview ? sw("b2Preview") : sw("inPreparation")}</p>
          </div>
          <div data-a1-coursebook-hero-actions="true" className="course-book-hero-actions" style={book.heroActions}>
            {levelSelector}
            {!preview && <Link style={{ ...styles.secondaryButton, ...styles.primaryButtonLink, minHeight: 44 }} to="/">{sw("home")}</Link>}
            {next && <Link className="course-book-continue-button" style={primaryLink} to={lessonPath(next)}>{nextLabel}</Link>}
            {next?.required && <Link className="course-book-submit-secondary" style={{ ...styles.secondaryButton, ...styles.primaryButtonLink, minHeight: 44 }} to={submitPath(next)}>{sw("receive")}</Link>}
          </div>
        </div>
        <div className="course-book-quick-stats" style={book.statGrid}>
          {metrics.map(([label, value]) => (
            <div key={label} style={book.statCard}>
              <p style={book.statLabel}>{label}</p>
              <p style={book.statValue}>{value}</p>
            </div>
          ))}
        </div>
        <div style={{ display: "grid", gap: 8 }}>
          {percent !== null && (
            <div role="progressbar" aria-label={sw("progress")} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} style={book.progressShell}>
              <div style={{ ...book.progressFill, width: `${percent}%` }} />
            </div>
          )}
          <p style={{ ...book.heroText, fontSize: 13 }} role="status">
            {!personal ? sw("personal") : failed ? sw("failure") : !records ? ui("sync") :
              ASSIGNMENTS.length ? sw("submittedProgress", { completed, total: ASSIGNMENTS.length, percent }) : sw("noAssignments")}
          </p>
        </div>
      </section>

      {personal && (
        <nav className="lesson-activity-navigation" aria-label={sw("activities")}>
          <ActivityRow label={sw("activities")} tabs={COURSE_TABS.map(tab => ({ ...tab, label: tab.key === "game" ? sw("game") : ui("lessons") }))} activeKey={activeTab}
            onSelect={setActiveTab} isLocked={() => false} primary />
        </nav>
      )}
      {gameOpen ? (
        <Suspense fallback={<p role="status">{sw("gameLoading")}</p>}>
          <SwahiliCourseGame key={`${uid}:${level}`} uid={uid} level={level} />
        </Suspense>
      ) : <>

      <section className="course-book-toolbar" style={book.toolbar}>
        <p style={{ ...styles.helperText, margin: 0 }}>{sw("publishedNote", { count: ASSIGNMENTS.length })}</p>
        <div style={book.toolbarTop}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18 }}>{ui("lessons")}</h3>
            <p style={{ ...styles.helperText, margin: "4px 0 0" }}>{sw("counts", { shown: visible.filter(lesson => lesson.day > 0).length, total: LESSONS.filter(lesson => lesson.day > 0).length, level, availability: b2PracticePreview ? sw("previewCount", { count: LESSONS.length }) : sw("availableCount", { count: PUBLISHED.length }) })}</p>
          </div>
          <div className="course-book-filter-row" role="group" aria-label={ui("filterLabel")} style={book.filterRow}>
            {FILTERS.map(({ key }) => (
              <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}
                style={filter === key ? book.filterButtonActive : book.filterButton}>{ui("filters." + key)}</button>
            ))}
          </div>
        </div>
        <input aria-label={sw("searchLabel")} placeholder={sw("search")} value={search}
          onChange={(event) => setSearch(event.target.value)} style={book.searchInput} />
      </section>

      {visible.length === 0 && <p style={book.emptyState}>{filter === "needsRevision" ? sw("noRevision") : sw("noMatch")}</p>}
      {visible.map((lesson) => {
        const published = lesson.published;
        const record = published ? records?.find(({ day }) => day === lesson.day) : null;
        const badge = !published ? (b2PracticePreview ? sw("reviewPreview") : sw("coming")) : record?.submitted ? {
          reviewed: sw("badgeReviewed"),
          needs_revision: ui("filters.needsRevision"),
        }[record.review?.status] || ui("status.Submitted") : record?.submitted === false ? ui("status.Not started") : ui("filters.available");
        return (
          <article key={lesson.day} className="course-book-lesson-card"
            style={{ ...book.lessonCard, ...(lesson === next ? book.lessonCardCurrent : {}) }}>
            <div style={book.lessonTop}>
              <div style={book.lessonMain}>
                <span style={book.dayBubble}>{lesson.day === 0 ? sw("guide") : dayLabel(lesson.day)}</span>
                <div>
                  <h3 style={book.lessonTitle}>{lesson.title}</h3>
                  {lesson.objective && <p style={{ ...styles.helperText, margin: "4px 0 0" }}>{lesson.objective}</p>}
                  {lesson.chapter && <p style={styles.helperText}>{ui("chapter", { chapter: lesson.chapter })}</p>}
                  {lesson.grammar && <p style={{ ...styles.helperText, margin: "6px 0 0" }}><strong>{ui("grammar")}:</strong> {lesson.grammar}</p>}
                  <div style={book.lessonMeta}>
                    <span style={book.chip}>{!published ? sw("previews") : lesson.practiceOnly ? ui("practiceOnly") : ui("tutorMarked")}</span>
                    <span style={book.chip}>{badge}</span>
                  </div>
                  {published && level === "A1" && <div className="course-book-included" style={book.includedRow}>
                    {[ui("music"), ui("grammar"), ...[1, 2, 3, 4].map(number => ui("part", { number })), ui("reviewSubmit")].map((label) =>
                      <span key={label} style={book.includedChip}>{label}</span>)}
                  </div>}
                  {record?.review?.status === "needs_revision" && (
                    <div className="swahili-course-feedback" role="status">
                      <strong>{sw("requestedRevision")}</strong>
                      {record.review.feedback && <p>{record.review.feedback}</p>}
                      <Link to={submitPath(lesson)}>{sw("resubmit")}</Link>
                    </div>
                  )}
                  {record?.review?.status === "reviewed" && (
                    <div className="swahili-course-feedback swahili-course-feedback--reviewed">
                      <strong>{sw("tutorReviewed")}</strong>
                      {record.review.feedback && <p>{record.review.feedback}</p>}
                      <Link to={submitPath(lesson)}>{sw("feedback")}</Link>
                    </div>
                  )}
                </div>
              </div>
              <div className="course-book-lesson-actions" style={book.lessonActions}>
                {published || b2PracticePreview ? <Link to={lessonPath(lesson)} style={primaryLink}>{b2PracticePreview ? sw("openPractice") : level === "A1" ? sw("openDay", { day: lesson.day }) : sw("openBook")}</Link> :
                  <span style={{ ...book.chip, padding: "10px 14px" }} aria-label={sw("dayComing", { day: lesson.day })}>{sw("preparing")}</span>}
              </div>
            </div>
          </article>
        );
      })}
      </>}
    </div>
  );
}
