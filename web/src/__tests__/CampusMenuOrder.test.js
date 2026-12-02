import fs from "fs";
import path from "path";
const read = file => fs.readFileSync(path.resolve(__dirname,"../../..",file),"utf8");
const app = read("web/src/App.js");
const nav = read("web/src/components/CampusNavigation.jsx");
const home = read("web/src/components/GeneralHome.js");

test("desktop and mobile share the primary Campus menu", () => {
  const primary = nav.slice(nav.indexOf("const primaryItems"), nav.indexOf("const otherItems"));
  expect(Array.from(primary.matchAll(/label: "([^"]+)"/g), match => match[1]))
    .toEqual(["Course Book", "Music", "Games", "Results"]);
  expect(nav).toContain("<span>Other</span>");
  expect(nav).toContain("allowedSections[section]");
  const other = nav.slice(nav.indexOf("const otherItems"), nav.indexOf("export default"));
  expect(Array.from(other.matchAll(/label: "([^"]+)"/g), match => match[1]))
    .toEqual(["Attendance", "Vocab", "Books", "Account", "Falowen Home"]);
});

test("Class Members opens from the home learning spaces when the existing route is allowed", () => {
  const accessCards = home.slice(home.indexOf("const QuickMainAccess"), home.indexOf("const GeneralHome"));
  expect(accessCards.indexOf("onClick={openClassMembers}")).toBeGreaterThan(accessCards.indexOf("onClick={openExamsRoom}"));
  expect(home).toContain('navigate("/campus/classMembers")');
  expect(app).toContain("canOpenClassMembers={allowedSections.classMembers}");
  expect(app).toContain('resolvedSection === "classMembers" && allowedSections.classMembers');
});
test("current Exams Room menu stays separate",()=>{
 const exam=app.slice(app.indexOf("const ExamArea ="));
 const tabs=exam.slice(exam.indexOf("const tabs ="),exam.indexOf("const examHeroConfig"));
 expect(Array.from(tabs.matchAll(/key: "([^"]+)"/g),m=>m[1])).toEqual(["overview","mocks","lesen","horen","writing","speaking","file"]);
});
