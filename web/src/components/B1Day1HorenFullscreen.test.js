import fs from "fs";
import path from "path";

const read = (relative) => fs.readFileSync(path.resolve(__dirname, relative), "utf8");

describe("B1 Day 1 Hören playback", () => {
  test("uses the shared protected player without a duplicate YouTube exercise", () => {
    const day = read("B1Day1TraumweltWorkbookPage.js");
    const shell = read("B1StandardWorkbookPage.js");

    expect(day).toContain("<B1StandardWorkbookPage");
    expect(day).not.toMatch(/dZDgNxPWox8|hoerenQuestions|activeTab === "hoeren"/);
    expect(shell).toContain("<B1ProtectedAudioPlayer");
    expect(shell).toContain("audioKey={listening.audioKey}");
  });
});
