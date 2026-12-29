import fs from "fs";
import path from "path";

const source = fs.readFileSync(
  path.resolve(__dirname, "B1Day19VorstellungsgespraechWorkbookPage.js"),
  "utf8",
);

describe("B1 Day 19 Teil 2 Schreiben video", () => {
  test("keeps the writing assignment but removes its dedicated video and link", () => {
    const schreibenStart = source.indexOf('activeTab === "schreiben"');
    const lesenStart = source.indexOf('activeTab === "lesen"');
    const schreibenSection = source.slice(schreibenStart, lesenStart);

    expect(schreibenSection).toContain("Your assignment · Writing");
    expect(schreibenSection).toContain('<CourseInlinePracticePanel type="writing" />');
    expect(source).not.toContain("clZoeBjLesQ");
    expect(schreibenSection).not.toContain("WritingSupportVideo");
  });
});
