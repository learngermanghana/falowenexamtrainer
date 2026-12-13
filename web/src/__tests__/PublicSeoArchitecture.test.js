import fs from "fs";
import path from "path";

const root = path.resolve(__dirname, "..");
const read = (relativePath) => fs.readFileSync(path.resolve(root, relativePath), "utf8");

describe("public SEO architecture", () => {
  const app = read("App.js");
  const levelPage = read("components/GermanLevelSeoPage.js");
  const marketPage = read("components/SeoLandingPage.js");
  const home = read("components/LandingPageSimple.js");
  const indexHtml = fs.readFileSync(path.resolve(root, "../index.html"), "utf8");
  const sitemap = fs.readFileSync(path.resolve(root, "../public/sitemap.xml"), "utf8");
  const robots = fs.readFileSync(path.resolve(root, "../public/robots.txt"), "utf8");
  const llms = fs.readFileSync(path.resolve(root, "../public/llms.txt"), "utf8");
  const help = fs.readFileSync(path.resolve(root, "../public/falowen-help.md"), "utf8");
  const studyBuddy = read("services/studyBuddyService.js");
  const vercel = fs.readFileSync(path.resolve(root, "../../vercel.json"), "utf8");

  test("publishes A1-C2 course and exam landing routes before authentication", () => {
    expect(app).toContain("/^\\/learn-german-(a1|a2|b1|b2|c1|c2)");
    expect(app).toContain("/^\\/goethe-(a1|a2|b1|b2|c1|c2)-preparation");
    expect(app).toContain("<GermanLevelSeoPage");
    expect(levelPage).toContain('"@type": "Course"');
    expect(levelPage).toContain('"@type": "LearningResource"');
    expect(levelPage).toContain("Falowen is an independent learning platform");
  });

  test("uses A1-C2 in the homepage and country SEO copy", () => {
    expect(indexHtml).toContain("Learn German A1–C2 in Ghana or online with Falowen");
    expect(indexHtml).toContain("professional German courses and Kiswahili");
    expect(indexHtml).toContain('"educationalLevel": ["A1", "A2", "B1", "B2", "C1", "C2"]');
    expect(home).toContain("German A1–C2");
    expect(marketPage).toContain("A1 to C2");
    expect(marketPage).toContain("A1-C2 German Classes");
  });

  test("indexes public SEO pages instead of authenticated Campus and Exam routes", () => {
    ["a1", "a2", "b1", "b2", "c1", "c2"].forEach((level) => {
      expect(sitemap).toContain(`/learn-german-${level}`);
      expect(sitemap).toContain(`/goethe-${level}-preparation`);
    });
    expect(sitemap).not.toContain("/campus/");
    expect(sitemap).not.toContain("/exams/");
    expect(vercel).toContain('"source": "/campus/:path*"');
    expect(vercel).toContain('"source": "/exams/:path*"');
    expect(vercel).toContain('"key": "X-Robots-Tag"');
    expect(vercel).toContain('"value": "noindex, nofollow, noarchive"');
    expect(robots).not.toContain("Disallow: /campus/");
    expect(robots).not.toContain("Disallow: /exams/");
  });

  test("keeps strong internal links between the homepage, levels and exam preparation", () => {
    expect(home).toContain("/learn-german-");
    expect(home).toContain("/goethe-");
    expect(marketPage).toContain("/learn-german-");
    expect(marketPage).toContain("/goethe-");
  });

  test("serves the German A1 course without the app shell and links to filtered live class details", () => {
    const routes = JSON.parse(vercel).routes;
    const url = "/learn-german-a1";
    const route = routes.find(({ src }) => src && new RegExp(`^${src}$`).test(url));
    expect(route.dest).toBe("/__seo/learn-german-a1.html");
    const page = read(`../public${route.dest}`);
    expect(page).toContain('<link rel="canonical" href="https://www.falowen.app/learn-german-a1">');
    expect(page.match(/<h1\b/g)).toHaveLength(1);
    expect(page).toContain('href="/classes/?language=german&amp;level=A1"');
    expect(page).toContain('href="/exam-practice/a1"');
    expect(page).toContain('src="/classes/llea-classroom.jpg"');
    expect(page).not.toContain("falowen-startup");
    expect(page).not.toMatch(/<script[^>]+src=/);
  });

  test("keeps the public Goethe and ÖSD exam hub indexable and links all six levels", () => {
    const page = read("../public/exams-landing.html");
    const routes = JSON.parse(vercel).routes;
    const root = routes.find((route) => route.src === "/" && route.dest === "/exams-landing.html" &&
      route.has?.some((item) => item.type === "host" && item.value === "exams.falowen.app"));
    expect(root).toBeDefined();
    expect(page).toContain("<title>Goethe and ÖSD Exam Preparation Online | Falowen</title>");
    expect(page).toContain('<meta name="description" content="Prepare for Goethe exams from A1 to C2 and ÖSD exams at A1 and A2');
    expect(page).toContain('property="og:title" content="Goethe and ÖSD Exam Preparation Online | Falowen"');
    expect(page.match(/<h1>[^<]*<\/h1>/g)).toEqual(["<h1>Prepare for Goethe and ÖSD exams</h1>"]);
    expect(page).toContain('<link rel="canonical" href="https://exams.falowen.app/">');
    expect(page).toContain('href="#practice-guides"');
    expect(page).toContain('id="practice-guides"');
    expect(page).toContain('href="/mock/free-hoeren"');
    expect(page).toContain("not affiliated with or endorsed by Goethe-Institut");
    for (const level of ["a1", "a2"]) {
      expect(page).toContain(`href="/german-${level}-mock-test"`);
      expect(routes.some((route) => route.src === `/german-${level}-mock-test/?` && route.dest)).toBe(true);
    }
    for (const level of ["b1", "b2", "c1", "c2"]) {
      expect(page).toContain(`href="https://www.falowen.app/goethe-${level}-preparation"`);
      expect(routes.some((route) => route.src === `/goethe-${level}-preparation/?` && route.dest)).toBe(true);
    }
  });

  test("publishes and explains level-specific free Goethe exam practice", () => {
    expect(sitemap).toContain("/exam-practice");
    expect(sitemap).toContain("/exam-practice/a1");
    expect(sitemap).toContain("/exam-practice/a2");
    expect(home).toContain("Free Goethe exam practice");
    expect(levelPage).toContain("Try free Goethe");
    expect(llms).toContain("Free Goethe-style Exam Practice");
    expect(help).toContain("Public Goethe-style Exam Practice");
    expect(studyBuddy).toContain("free/public/no-account Goethe exam practice");
    expect(studyBuddy).toContain("/goethe-c1-preparation");
  });
});

test("short games URL serves the adventure and redirects legacy links", () => {
  const {routes} = JSON.parse(read("../../vercel.json"));
  const route = path => routes.find(r => r.src && new RegExp("^" + r.src + "$").test(path));
  const url = "https://www.falowen.app/games";
  for (const suffix of ["", "/", ".html"]) {
    expect(route("/learn-german-with-games" + suffix)).toMatchObject({status:308, headers:{Location:url}});
  }
  const page = read(".." + route("/games").dest);
  expect(page).toContain(`rel="canonical" href="${url}"`);
  expect(page).toContain(`property="og:url" content="${url}"`);
  expect(read("../public/sitemap.xml")).toContain(`<loc>${url}</loc>`);
});
