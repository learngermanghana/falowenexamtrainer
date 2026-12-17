import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const root = new URL("../../", import.meta.url);
const read = file => readFileSync(new URL(file, root), "utf8");
const routes = JSON.parse(read("vercel.json")).routes;

test("only the main Falowen homepage gets the readable initial homepage", () => {
  const rootRoutes = routes.filter(route => route.src === "/");
  assert.equal(rootRoutes.at(-1).dest, "/falowen-home.html");
  assert.ok(rootRoutes.slice(0,-1).some(route => route.dest === "/music/index.html" && route.has?.some(match=>match.value==="music.falowen.app")));
  for (const path of ["/login/?", "/signup/?", "/campus/(.*)", "/(.*)"]) {
    assert.equal(routes.find(route => route.src === path)?.dest, "/index.html", path);
  }
});

test("the built homepage has visible content and preserves all app scripts", () => {
  const app = read("web/dist/index.html");
  const home = read("web/dist/falowen-home.html");
  assert.match(home, /<h1>Learn German and Kiswahili online with Falowen<\/h1>/);
  assert.match(home, /<a href="https:\/\/www\.learngermanghana\.com\/">Learn German Ghana<\/a>/);
  assert.match(home, /rel="canonical" href="https:\/\/www\.falowen\.app\//);
  assert.match(home, /id="falowen-startup-retry"/);
  const scripts = html => [...html.matchAll(/<script[^>]*src="([^"]+)"/g)].map(match => match[1]);
  assert.ok(scripts(app).some(src => src.startsWith("/assets/")));
  assert.deepEqual(scripts(home), scripts(app));
  assert.doesNotMatch(app, /<h1>Learn German and Kiswahili online with Falowen<\/h1>/);
});
