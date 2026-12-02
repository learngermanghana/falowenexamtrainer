import fs from "fs";
import path from "path";

const readSource = (relativePath) =>
  fs.readFileSync(path.resolve(__dirname, `../${relativePath}`), "utf8");

const app = readSource("App.js");
const navigationCss = readSource("components/CampusNavigation.css");
const appCss = readSource("App.css");
const healthIndicator = readSource("components/HealthIndicator.js");
const notificationBell = readSource("components/NotificationBell.js");
const courseTab = readSource("components/CourseTab.js");
const studyBuddyCss = readSource("components/StudyBuddyBar.css");
const compactNavigationPatch = fs.readFileSync(
  path.resolve(__dirname, "../../../scripts/patchCompactStudentNavigation.mjs"),
  "utf8",
);

describe("compact student navigation", () => {
  it("keeps the signed-in top bar compact and moves account controls into the profile menu", () => {
    expect(app).toContain('className="app-header app-header--compact"');
    expect(app).toContain('className="app-brand"');
    expect(app).toContain('src="/logo192.png"');
    expect(app).toContain('className="profile-menu"');
    expect(app).toContain("Account settings");
    expect(app).toContain('className="profile-menu__action profile-menu__logout"');
    expect(app).not.toContain('t("appNav.signedInAs", { email: user.email })');
    expect(notificationBell).toContain("const NotificationBell = () => null;");
    expect(app).not.toContain("<NotificationBell");
    expect(compactNavigationPatch).not.toContain("<NotificationBell");
  });

  it("shows connection status only when there is a problem", () => {
    expect(healthIndicator).toContain("hasConnectionProblem");
    expect(healthIndicator).toContain('data-connection-problem="true"');
    expect(healthIndicator).toContain("Connection problem");
    expect(healthIndicator).not.toContain("<span style={{ ...styles.helperText, margin: 0, color: \"#111827\" }}>{label}</span>");
  });

  it("mounts the shared desktop and mobile Campus navigation outside the build patch", () => {
    expect(app).toContain('<CampusNavigation allowedSections={allowedSections} />');
    expect(app).toContain('<CampusNavigation allowedSections={allowedSections} mobile />');
    expect(compactNavigationPatch).not.toContain('const MOBILE_NAV_ITEMS');
    expect(navigationCss).toContain(".campus-primary-nav");
    expect(navigationCss).toContain(".campus-mobile-bottom-nav");
    expect(navigationCss).toContain("min-height: 52px");
    expect(navigationCss).toContain("min-width: 44px");
  });

  it("keeps the Course Book first screen focused on student data and actions", () => {
    expect(courseTab).toContain('data-compact-course-hero="true"');
    expect(courseTab).toContain("Completed");
    expect(courseTab).toContain("Next lesson");
    expect(courseTab).toContain("Latest:");
    expect(courseTab).toContain("course-book-continue-button");
    expect(courseTab).toContain("Submit work");
    expect(courseTab).toContain("latestResultScore");
    expect(courseTab).not.toContain("Your badges now use real submissions and marked scores from Falowen");
  });

  it("keeps Study Buddy and Submit above the mobile navigation", () => {
    expect(studyBuddyCss).toContain("Compact mobile navigation collision guard");
    expect(studyBuddyCss).toContain('content: "Study Buddy"');
    expect(studyBuddyCss).toContain("bottom: calc(76px + var(--campus-extra-nav-height, 0px) + env(safe-area-inset-bottom))");
    expect(appCss).toContain(".course-book-floating-submit");
    expect(appCss).toContain("bottom: calc(76px + var(--campus-extra-nav-height, 0px) + env(safe-area-inset-bottom)) !important");
  });
});
