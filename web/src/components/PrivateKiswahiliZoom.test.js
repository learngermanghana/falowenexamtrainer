import fs from "fs";
import path from "path";
const read=(name)=>fs.readFileSync(path.resolve(__dirname,"..",name),"utf8");
describe("Kiswahili private Zoom",()=>{
 test("uses authenticated class-specific endpoint instead of public meeting credentials",()=>{
  const service=read("services/canonicalLiveClassServiceV5.js");
  expect(service).toContain('profileId.startsWith("private-class:")');
  expect(service).toContain("auth.currentUser.getIdToken()");
  expect(service).toContain("/api/class-private-zoom");
  expect(service).toContain('cache:"no-store"');
 });
 test("does not fall back to German meeting or persist private Zoom details",()=>{
  const card=read("components/ClassCalendarCardV2.js");
  expect(card).toContain('program !== "swahili" && !canonicalSummary?.klass?.zoomProfileId');
  expect(card).toContain('simple={program !== "swahili"}');
  expect(card).toContain('if (program === "swahili") return initialClassName ? [initialClassName] : []');
  expect(read("utils/liveClassCardPresentation.js")).toContain("{ ...summary, zoom: {} }");
  expect(read("components/GeneralHome.js")).toContain('program="swahili" homepageCompact');
 });
});
