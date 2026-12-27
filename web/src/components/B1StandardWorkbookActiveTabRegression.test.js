import fs from "fs";
import path from "path";

const source = fs.readFileSync(
  path.resolve(__dirname, "B1StandardWorkbookPage.js"),
  "utf8",
);

describe("B1StandardWorkbookPage active-tab runtime safety", () => {
  test("does not shadow the active-tab state inside the timed-assignment render callback", () => {
    expect(source).toContain('const [activeTab, setActiveTab] = useState("overview")');
    expect(source).toContain(
      'const resolvedActiveTab = isTabLocked(activeTab) ? "grammar" : activeTab;',
    );

    expect(source).not.toContain(
      'const displayedActiveTab = isTabLocked(displayedActiveTab) ? "grammar" : displayedActiveTab;',
    );
  });

  test("uses the resolved tab throughout the shared B1 workbook renderer", () => {
    expect(source).toContain("activeTab={resolvedActiveTab}");
    expect(source).toContain('resolvedActiveTab === "grammar"');
    expect(source).toContain('resolvedActiveTab === "sprechen"');
    expect(source).toContain('resolvedActiveTab === "schreiben"');
    expect(source).toContain('resolvedActiveTab === "lesen"');
    expect(source).toContain('resolvedActiveTab === "hoeren"');
    expect(source).toContain('resolvedActiveTab === "references"');
    expect(source).toContain('resolvedActiveTab === "submit"');
    expect(source).toContain("activeTab: resolvedActiveTab");
    expect(source).toContain("displayedActiveTab: resolvedActiveTab");
  });
});


test("the single native compact B1 speaking tree precedes presentation preparation", () => {
  const source = require("fs").readFileSync(require("path").resolve(__dirname, "B1StandardWorkbookPage.js"), "utf8");
  const preparation = source.indexOf('<PresentationPreparation level="B1" day={config.day} />');
  const speakingActivity = source.indexOf("<SpeakingMindMap compactClassPractice");
  expect(speakingActivity).toBeGreaterThan(-1);
  expect(preparation).toBeGreaterThan(speakingActivity);
  expect(source).toContain('renderSections && !(compactSpeaking && resolvedActiveTab === "sprechen")');
  expect(source).toContain('resolvedActiveTab === "sprechen" && !compactSpeaking');
  expect(source).not.toContain("SpeakingPracticeTimerCard");
});

test("standard workbook tab selection does not change border geometry or position", () => {
  const shared = fs.readFileSync(path.resolve(__dirname, "StandardWorkbookComponents.js"), "utf8");
  const tabButton = shared.slice(shared.indexOf("const TabButton"), shared.indexOf("const workbookPartNumbers"));
  expect(tabButton).toContain('boxSizing: "border-box"');
  expect(tabButton).toContain('border: "2px solid"');
  expect(tabButton).toContain('borderColor: active ?');
  expect(tabButton).not.toMatch(/transform:|border:\s*active\s*\?/);
});
