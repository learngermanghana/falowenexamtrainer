import { newestMarkedAttemptFirst, markedAttemptTime } from "./referenceBank";

export function groupFeedback(records, uid, level) {
  const groups = new Map();
  for (const item of [...records].sort(newestMarkedAttemptFirst)) {
    const day = Number(item.day);
    if (!uid || item.userId !== uid || (item.level || item.courseLevel) !== level ||
        !Number.isInteger(day) || day < 1 || day > 28 ||
        !(item.structuredFeedback || item.feedback || item.summary || item.score != null || item.referenceMaterials)) continue;
    const key = JSON.stringify([day, item.writingTaskId || item.workbookId || item.lessonId || "writing"]);
    if (!groups.has(key)) groups.set(key, { key, day, attempts: [] });
    groups.get(key).attempts.push(item);
  }
  return Array.from(groups.values());
}

export function improved([latest, previous]) {
  return Boolean(previous && latest.score != null && previous.score != null &&
    latest.maxScore > 0 && previous.maxScore > 0 &&
    latest.score / latest.maxScore > previous.score / previous.maxScore);
}

export function markedLabel(item) {
  const time = markedAttemptTime(item);
  return time ? new Date(time).toLocaleString() : "Date unavailable";
}
