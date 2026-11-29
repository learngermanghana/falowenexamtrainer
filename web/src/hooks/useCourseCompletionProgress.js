import { useCallback, useEffect, useMemo, useState } from "react";
import {
  buildCourseCompletionProgress,
  readSelfLearningProgressByDay,
} from "../data/courseCompletionJourney";
import { persistCourseCompletionSnapshot } from "../services/courseCompletionSnapshotService";
import { useLessonProgress } from "./useLessonProgress";
import { useB2CourseProgress } from "./useB2CourseProgress";

export const COURSE_COMPLETION_PROGRESS_EVENT = "falowen:course-completion-progress";

export const useCourseCompletionProgress = ({ studentProfile, user, level } = {}) => {
  const normalizedLevel = String(level || studentProfile?.level || "").trim().toUpperCase();
  const [revision, setRevision] = useState(0);
  const lessonProgress = useLessonProgress({ studentProfile, user, level: normalizedLevel });
  const b2 = useB2CourseProgress({enabled: normalizedLevel === "B2", user});
  const refresh = useCallback(() => {
    setRevision((value) => value + 1);
    if (typeof lessonProgress.refresh === "function") lessonProgress.refresh();
  }, [lessonProgress.refresh]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const refresh = () => setRevision((value) => value + 1);
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);
    window.addEventListener(COURSE_COMPLETION_PROGRESS_EVENT, refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", refresh);
      window.removeEventListener(COURSE_COMPLETION_PROGRESS_EVENT, refresh);
    };
  }, []);

  const progress = useMemo(
    () =>
      buildCourseCompletionProgress({
        level: normalizedLevel,
        progressByAssignmentId: lessonProgress.progressByAssignmentId,
        selfLearningProgressByDay: normalizedLevel === "B2" && user?.uid ? b2.byDay : readSelfLearningProgressByDay(normalizedLevel),
      }),
    [lessonProgress.progressByAssignmentId, normalizedLevel, revision, b2.byDay, user?.uid],
  );

  useEffect(() => {
    if (lessonProgress.loading || b2.loading || b2.error || !user?.uid || !progress?.total) return undefined;

    const timer = setTimeout(() => {
      persistCourseCompletionSnapshot({
        progress,
        level: normalizedLevel,
        user,
        studentProfile,
      }).catch((error) => {
        console.warn("Could not sync canonical course completion snapshot", error);
      });
    }, 500);

    return () => clearTimeout(timer);
  }, [lessonProgress.loading, b2.loading, b2.error, normalizedLevel, progress, studentProfile, user]);

  return {
    progress,
    loading: lessonProgress.loading || b2.loading,
    error: b2.error || lessonProgress.error,
    source: lessonProgress.source,
    refresh,
  };
};

export default useCourseCompletionProgress;
