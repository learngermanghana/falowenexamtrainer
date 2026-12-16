import React from "react";
import { render, screen } from "@testing-library/react";
import CourseBookCompletionBar, { getCourseCompletionStatus } from "./CourseBookCompletionBar";

test("the completion readout never reports 0% before the student's record loads", () => {
  const pending = getCourseCompletionStatus({ loading: true, percent: 0 });
  const { rerender } = render(<CourseBookCompletionBar value={pending.value} loading details="Loading your course completion…" />);
  expect(pending.label).toBe("Loading…");
  expect(screen.getByRole("progressbar", { name: "Course completion" })).not.toHaveAttribute("aria-valuenow");
  expect(screen.queryByText("0%")).not.toBeInTheDocument();

  const loaded = getCourseCompletionStatus({ percent: 0 });
  rerender(<CourseBookCompletionBar value={loaded.value} details="0 of 18 required assignments completed" />);
  expect(loaded.label).toBe("0%");
  expect(screen.getByRole("progressbar", { name: "Course completion" })).toHaveAttribute("aria-valuenow", "0");

  const error = getCourseCompletionStatus({ error: new Error("offline"), percent: 0 });
  rerender(<CourseBookCompletionBar value={error.value} details="Course completion is temporarily unavailable." />);
  expect(error.label).toBe("Unavailable");
  expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  expect(screen.getByRole("status")).toHaveTextContent("temporarily unavailable");
});
