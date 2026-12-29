import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import A2Day14BerufUndKarriereWorkbookPage from "./A2Day14BerufUndKarriereWorkbookPage";
import { getB1WritingCleanupPrompt } from "./B1EarlyWritingPageCleanup";
import B1Day3ErfolgsgeschichtenWorkbookPage from "./B1Day3ErfolgsgeschichtenWorkbookPage";
import B1Day1TraumweltWorkbookPage from "./B1Day1TraumweltWorkbookPage";
import { getLowerWritingIdeas } from "./B1WritingWorkspace";
import { getA2GoetheWritingTask } from "../data/a2GoetheWritingTasks";
import { isA2WritingRequired } from "../data/a2WritingSchedule";
import { getB1WritingTask } from "../data/b1WritingTasks";

jest.mock("../context/AuthContext", () => ({ useAuth: () => ({ user: null, studentProfile: null }) }));
jest.mock("./GoetheFreeChatPage", () => () => null);

test.each(Array.from({length: 28}, (_, i) => i + 1))("A2 source Day %i only has ideas for a live Schreiben task", day => {
  const task = getA2GoetheWritingTask(day);
  const ideas = getLowerWritingIdeas("A2", day, task);
  if (!isA2WritingRequired(day)) {
    expect(ideas).toBeNull();
    return;
  }
  expect(ideas.headings).toEqual(task.points);
  expect(ideas.groups).toHaveLength(3);
  for (const group of ideas.groups) expect(new Set(group).size).toBe(3);
});

test.each(Array.from({length: 28}, (_, i) => i + 1))("B1 source Day %i has three brief cues for each heading", day => {
  const ideas = getLowerWritingIdeas("B1", day, getB1WritingTask(day));
  expect(ideas.groups).toHaveLength(ideas.headings.length);
  for (const group of ideas.groups) {
    expect(new Set(group).size).toBe(3);
    group.forEach(cue => expect(cue.split(/\s+/).length).toBeLessThanOrEqual(21));
  }
});

test("A2 workbook shows existing task, Ideas and letter template without planning notes", () => {
  render(<MemoryRouter initialEntries={["/campus/course/a2-day-14-beruf-und-karriere-workbook?view=schreiben&radio=done"]}>
    <A2Day14BerufUndKarriereWorkbookPage />
  </MemoryRouter>);
  expect(screen.getByRole("heading", { name: /Teil 2 · Schreiben \(Assignment\)/i })).toBeVisible();
  expect(screen.getByRole("combobox", { name: "Writing template" })).toHaveValue("formal");
  expect(screen.queryByRole("option", { name: "Opinion essay" })).not.toBeInTheDocument();
  expect(screen.queryByText("Planning notes (optional)")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("tab", { name: "Ideas" }));
  const panel = screen.getByRole("tabpanel", { name: "Ideas" });
  for (const heading of getA2GoetheWritingTask(14).points) {
    expect(within(panel).getAllByRole("heading").some(h => h.textContent.includes(heading))).toBe(true);
  }
});

test("legacy B1 Day 1 gets the same writing tabs from its workbook route", () => {
  const url = "/campus/course/b1-day-1-traumwelt-workbook?view=schreiben&radio=done";
  window.history.replaceState({}, "", url);
  try {
    render(<MemoryRouter initialEntries={[url]}><B1Day1TraumweltWorkbookPage /></MemoryRouter>);
    const writingTab = screen.queryByRole("tab", { name: /Teil 2.*Schreiben/i });
    if (writingTab) fireEvent.click(writingTab);
    expect(screen.getByRole("option", { name: "Opinion essay" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Ideas" }));
    expect(within(screen.getByRole("tabpanel", { name: "Ideas" })).getAllByRole("listitem")).toHaveLength(3);
  } finally {
    window.history.replaceState({}, "", "/");
  }
});

test.each(Array.from({length: 28}, (_, i) => i + 1))("B1 Day %i mirrors the presented legacy task when it differs", day => {
  const prompt = getB1WritingCleanupPrompt(`/campus/course/lesson/B1/${day}`, "?view=workbook");
  const ideas = getLowerWritingIdeas("B1", day, getB1WritingTask(day), undefined, prompt);
  expect(ideas.headings).toEqual(prompt.points);
  expect(ideas.groups).toHaveLength(prompt.points.length);
  for (const group of ideas.groups) expect(new Set(group).size).toBe(3);
});

test("B1 Day 3 shows one set of writing tabs, aligned with visible legacy questions", () => {
  const url = "/campus/course/b1-day-3-erfolgsgeschichten-workbook?view=schreiben&radio=done";
  window.history.replaceState({}, "", url);
  try {
    render(<MemoryRouter initialEntries={[url]}><B1Day3ErfolgsgeschichtenWorkbookPage /></MemoryRouter>);
    const assignment = screen.getByRole("button", { name: "Assignment" });
    if (assignment.getAttribute("aria-pressed") !== "true") fireEvent.click(assignment);
    fireEvent.click(screen.getByRole("button", { name: /Teil 2.*Schreiben/i }));
    expect(screen.getAllByRole("tab", { name: "Schreiben Task" })).toHaveLength(1);
    const points = getB1WritingCleanupPrompt(url.split("?")[0], "").points;
    const visibleTask = screen.getByRole("region", { name: "Your assignment · Writing" });
    expect(within(visibleTask).getByText(points[0])).toBeVisible();
    fireEvent.click(screen.getByRole("tab", { name: "Ideas" }));
    const panel = screen.getByRole("tabpanel", { name: "Ideas" });
    expect(within(panel).getAllByRole("heading").map(h => h.textContent.replace(/^\d+\. /, ""))).toEqual(points);
  } finally {
    window.history.replaceState({}, "", "/");
  }
});
