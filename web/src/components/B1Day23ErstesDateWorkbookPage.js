import React from "react";
import CourseSpeakingMockAssignment from "./CourseSpeakingMockAssignment";

// Explicit identity for the course-assignment audit; the actual graded mock
// uses the same immutable key and server-owned speaking submission flow.
export const B1_DAY23_SPEAKING_MOCK_CONFIG = Object.freeze({
  day: 23,
  chapter: "7.23",
  assignmentKey: "B1-7.23",
});

export default function B1Day23ErstesDateWorkbookPage() {
  return <CourseSpeakingMockAssignment assignmentKey="B1-7.23" />;
}
