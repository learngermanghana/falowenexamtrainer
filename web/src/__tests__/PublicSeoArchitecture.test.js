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
    expect(page).toContain('src="/classes/classroom/falowen-classroom-awoshie.jpg"');
    expect(page).not.toContain("falowen-startup");
    expect(page).not.toMatch(/<script[^>]+src=/);
  });

  test.each([
    ["b2", "B2", "B2 Munich Klasse"],
    ["c1", "C1", "C1 Self-learning"],
  ])("serves the %s self-study course directly at its existing public URL", (slug, level, className) => {
    const url = `/learn-german-${slug}`;
    const { routes } = JSON.parse(vercel);
    const route = routes.find(({ src }) => src && new RegExp(`^${src}$`).test(url));
    expect(route.dest).toBe(`/__seo/learn-german-${slug}.html`);
    expect(routes.indexOf(route)).toBeLessThan(routes.findIndex(({ handle }) => handle === "filesystem"));

    const page = read(`../public${route.dest}`);
    expect(page).toContain(`<link rel="canonical" href="https://www.falowen.app${url}">`);
    expect(page.match(/<h1\b/g)).toHaveLength(1);
    expect(page).toContain(`Learn ${level} German Online in Ghana`);
    expect(page).toContain("No live classes.");
    expect(page).toContain("Read a short practice example");
    expect(page).toContain("seven-day trial");
    expect(page).toContain(`Enrol in ${level} self-study`);
    expect(page).toContain(slug === "b2" ? "20 chapters" : "28 chapters");
    expect(page).toContain("Debate training");
    expect(page).toContain("Songs &amp; thinking games");
    expect(page).toContain('href="/games"');
    expect(page).toContain('href="https://music.falowen.app/"');
    for (const fragment of [...page.matchAll(/href="#([^"]+)"/g)].map((match) => match[1])) {
      expect(page).toContain(`id="${fragment}"`);
    }
    expect(page).toContain('"@type":"BreadcrumbList"');
    const rawHtml = `/__seo/learn-german-${slug}.html`;
    const redirect = routes.find(({ src, status }) => status === 308 && new RegExp(`^${src}import fs from "fs";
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
    expect(page).toContain('src="/classes/classroom/falowen-classroom-awoshie.jpg"');
    expect(page).not.toContain("falowen-startup");
    expect(page).not.toMatch(/<script[^>]+src=/);
  });

  test.each([
    ["b2", "B2", "B2 Munich Klasse"],
    ["c1", "C1", "C1 Self-learning"],
  ])("serves the %s self-study course directly at its existing public URL", (slug, level, className) => {
    const url = `/learn-german-${slug}`;
    const { routes } = JSON.parse(vercel);
    const route = routes.find(({ src }) => src && new RegExp(`^${src}$`).test(url));
    expect(route.dest).toBe(`/__seo/learn-german-${slug}.html`);
    expect(routes.indexOf(route)).toBeLessThan(routes.findIndex(({ handle }) => handle === "filesystem"));

    const page = read(`../public${route.dest}`);
    expect(page).toContain(`<link rel="canonical" href="https://www.falowen.app${url}">`);
    expect(page.match(/<h1\b/g)).toHaveLength(1);
    expect(page).toContain(`Learn ${level} German Online in Ghana`);
    expect(page).toContain("No live classes.");
    ).test(rawHtml));
    expect(redirect.headers.Location).toBe("/learn-german-$1");
    const overview = read("../public/__seo/german-ghana.html");
    expect(overview).not.toContain("GH₵3,000 per level");
    expect(overview).toContain("Check fees at signup");
    if (slug === "c1") expect(page).toContain("not a full four-module mock");
    expect(page).toContain(`href="/goethe-${slug}-preparation"`);
    const signupQuery = new URLSearchParams({ program: "german", level, class: className });
    expect(page).toContain(`href="/signup?${signupQuery.toString().replace(/&/g, "&amp;")}"`);
    expect(page).toContain("https://wa.me/233205706589?");
    expect(page).toContain(`your+${level}+German+course+page`);
    expect(page).not.toContain("falowen-startup");
    expect(page).not.toMatch(/<script[^>]+src=/);
    const hero = `/images/advanced-german/${slug}-lesson-preview.webp`;
    expect(page.match(/<img\b/g)).toHaveLength(1);
    expect(page).toContain(`src="${hero}"`);
    expect(fs.statSync(path.resolve(root, `../public${hero}`)).size).toBeLessThan(120_000);
    expect(sitemap).toContain(`<loc>https://www.falowen.app${url}</loc>`);
  });

  test("keeps the public Goethe and ÖSD exam landing indexable with signup and login", () => {
    const page = read("../public/exams-landing.html");
    const routes = JSON.parse(vercel).routes;
    const root = routes.find((route) => route.src === "/" && route.dest === "/exams-landing.html" &&
      route.has?.some((item) => item.type === "host" && item.value === "exams.falowen.app"));
    expect(root).toBeDefined();
    expect(root.headers?.["X-Robots-Tag"] || "").not.toMatch(/noindex/i);
    expect(page).toContain("<title>Goethe and ÖSD Exam Preparation Online | Falowen</title>");
    expect(page).toContain('<meta name="description" content="Prepare for Goethe and ÖSD German exams with Falowen. German exam practice A1–C2');
    expect(page).toContain('property="og:title" content="Goethe and ÖSD Exam Preparation Online | Falowen"');
    expect(page).toContain('property="og:url" content="https://exams.falowen.app/"');
    expect(page.match(/<h1\b/g)).toHaveLength(1);
    expect(page).toContain("<h1>Prepare. Practise.<span>Pass your German exam.</span></h1>");
    expect(page).toContain('<link rel="canonical" href="https://exams.falowen.app/">');
    expect(page).not.toMatch(/<meta\b[^>]*name=["']robots["'][^>]*noindex/i);
    expect(page).toContain('href="https://www.falowen.app/signup?program=german&amp;courseType=exam_preparation"');
    expect(page).toContain('href="/login/"');
    expect(page).toContain("Independent exam preparation");
    expect(page).toContain("GH₵99");
    expect(page).toContain("30 days of exam practice · one level");
    expect(page).toContain("7-day free trial available for A1–C1");
    expect(page).toContain('fetch("/api/fx/usd-ghs")');
    expect(routes.some((route) => route.src === "/login/?" && route.dest === "/index.html")).toBe(true);
  });

  test("preserves direct public mock, free listening and all six level SEO routes", () => {
    const routes = JSON.parse(vercel).routes;
    expect(app).toContain('location.pathname === "/mock/free-hoeren"');
    for (const level of ["a1", "a2"]) {
      expect(routes.some((route) => route.src === `/german-${level}-mock-test/?` &&
        route.dest === `/german-${level}-mock-test.html`)).toBe(true);
    }
    for (const level of ["a1", "a2", "b1", "b2", "c1", "c2"]) {
      expect(routes.some((route) => route.src === `/goethe-${level}-preparation/?` &&
        route.dest === `/__seo/goethe-${level}-preparation.html`)).toBe(true);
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
