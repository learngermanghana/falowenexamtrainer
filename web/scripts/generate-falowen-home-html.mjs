// Root-only pre-app content. Reuse Vite's exact asset hashes and recovery
// scripts; sign-in, Campus and other SPA routes continue to use index.html.
import { readFileSync, writeFileSync } from "node:fs";

const source = new URL("../dist/index.html", import.meta.url);
const output = new URL("../dist/falowen-home.html", import.meta.url);
const html = readFileSync(source, "utf8");
const startup = '<main id="falowen-startup" class="falowen-startup" role="status" aria-live="polite">';
const pendingTitle = '<h1 id="falowen-startup-title">Opening Falowen…</h1>';
if (!html.includes(startup) || !html.includes(pendingTitle)) {
  throw new Error("Falowen homepage HTML no longer matches the app startup template.");
}
writeFileSync(output, html.replace(startup, '<main id="falowen-startup" class="falowen-startup">')
  .replace(pendingTitle, `<h1>Learn German and Kiswahili online with Falowen</h1>
          <p>Choose in-person German classes in Accra, live online, hybrid or self-study with recorded lectures. Start with beginner Kiswahili or prepare independently for a German exam.</p>
          <nav aria-label="Explore Falowen and its academy">
            <p><a href="/signup">Register on Falowen</a> · <a href="/classes/">Explore classes and self-study</a></p>
            <p><a href="https://www.learngermanghana.com/">Learn German Ghana</a> is the website of Learn Language Education Academy in Awoshie, Accra.</p>
          </nav>
          <p id="falowen-startup-title" role="status">Opening Falowen…</p>`));
console.log("Generated the Falowen homepage HTML with academy links.");
