import fs from "fs";
import path from "path";

const read = (name) => fs.readFileSync(path.join(__dirname, name), "utf8");

test("home guidance directs learners toward real course and exam destinations", () => {
  const source = read("GeneralHome.js");
  expect(source).toContain('t("homeAccess.gerBookDesc")');
  expect(source).toContain('t("homeAccess.examsDesc")');
  expect(source).toContain("onClick={openCampus}");
  expect(source).toContain('href="/deutsch-aktuell"');
  expect(source).not.toContain("falowen-home-companion");
  expect(source).not.toContain("chatgpt.com/plugins/");
});

test("results copy distinguishes an empty record from an actual loading failure", () => {
  const source = read("StudentResultsPage.js");
  expect(source).toContain("No marked results yet. Once your work is graded");
  expect(source).toContain("Could not load results.");
  expect(source).toContain("your scores and feedback will appear here");
});

test("result insights use recorded scores without treating missing marks as zero", () => {
  const source = read("StudentResultsPage.js");
  expect(source).toContain('row.score !== null && row.score !== undefined');
  expect(source).toContain('String(r.score).trim() !== ""');
  expect(source).toContain("below the");
  expect(source).toContain("Open the result history below");
  expect(source).toContain("Your marked-work overview");
  expect(source).toContain("scoreInsight.guidance");
});
