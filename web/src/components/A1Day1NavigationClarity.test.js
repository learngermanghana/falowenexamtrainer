import fs from "fs";
import path from "path";

const read = (name) => fs.readFileSync(path.resolve(__dirname, name), "utf8");

describe("A1 Day 1 navigation clarity", () => {
  test("removes the duplicate outer Assignment and Submit navigation for A1", () => {
    const source = fs.readFileSync(path.resolve(__dirname, "../utils/courseWorkbookSubmission.js"), "utf8");
    expect(source).toContain('if (normalizedLevel === "A1") return []');
  });

  test("makes the learning path explicit", () => {
    const shell = read("A1TutorMarkedWorkbookShell.js");
    expect(shell).toContain('data-a1-day1-combined-guidance="true"');
    expect(shell).toContain("Read the notes in <strong>Grammar</strong>, then open <strong>Workbook</strong> and select <strong>Reading + Questions</strong>");
    expect(shell).toContain("Your answers are saved as drafts until you open <strong>Review &amp; Submit</strong> and press Submit Assignment");
    expect(shell).toContain("Grammar only.");
    expect(shell).toContain("Finish all required parts before opening <strong>Review &amp; Submit</strong>");
    expect(shell).toContain('assignment.assignmentKey === "A1-0.1"');
  });
});
