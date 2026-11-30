import fs from "fs";
import path from "path";
import { getB1GoethePractice } from "../data/b1GoethePractice";

test("Day 23 routes to the current speaking mock with the three rehearsal tasks", () => {
  const source = fs.readFileSync(path.join(__dirname, "B1Day23ErstesDateWorkbookPage.js"), "utf8");
  expect(source).toContain('<CourseSpeakingMockAssignment assignmentKey="B1-7.23" />');
  expect(getB1GoethePractice(23).tasks.map(task => task.label)).toEqual([
    "Goethe B1 Sprechen Teil 1 · Gemeinsam planen",
    "Goethe B1 Sprechen Teil 2 · Ein Thema präsentieren",
    "Goethe B1 Sprechen Teil 3 · Rückmeldung und Fragen",
  ]);
});
