import fs from "fs";
import path from "path";

const source = (relativePath) => fs.readFileSync(path.resolve(__dirname, relativePath), "utf8");

describe("Course Book navigation safety", () => {
  test("keys canonical live-class state to the current student class identity", () => {
    const indicator = source("./CourseBookNextClassIndicator.js");

    expect(indicator).toContain("const cacheIdentityKey = useMemo");
    expect(indicator).toContain("identity: cacheIdentityKey");
    expect(indicator).toContain("canonicalResolution.identity === cacheIdentityKey");
    expect(indicator).toContain("setCanonicalResolution({ identity, summary: cached || null })");
    expect(indicator).toContain("setCanonicalResolution({ identity: cacheIdentityKey, summary: null })");
    expect(indicator).not.toContain("const [canonicalSummary, setCanonicalSummary]");
  });

  test("keeps Falowen Home in navigation without duplicating it in the Course Book header", () => {
    const runner = source("../../../scripts/runCompactStudentNavigationPatch.mjs");
    const navigation = source("./CampusNavigation.jsx");

    expect(runner).toContain('label: "Course Book"');
    expect(runner).not.toContain('className="course-book-back-to-campus"');
    expect(navigation).toContain('label: "Falowen Home", icon: "⌂", route: "/"');
    expect(navigation).toContain("allowedSections.home !== false");
    expect(navigation).toContain("navigate(routeFor(item))");
  });
});
