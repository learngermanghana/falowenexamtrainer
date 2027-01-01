// Generate only public lesson identity and teaching cues. Never include answers or exercises.
const fs = require("node:fs"),
  path = require("node:path");
const { createRequire } = require("node:module");
const web = path.resolve(__dirname, "../../web");
const { buildSync } = createRequire(path.join(web, "package.json"))("esbuild");
const { outputFiles } = buildSync({
  stdin: {
    contents: `
 export {getCurriculumEntriesForLevel} from './src/data/curriculumManifest.js';
 export {getC1CanonicalGrammarTitle} from './src/data/c1ContentRefresh.js';
`,
    resolveDir: web,
  },
  bundle: true,
  platform: "node",
  write: false,
});
const bundle = { exports: {} };
new Function("module", "exports", outputFiles[0].text)(bundle, bundle.exports);
const { getCurriculumEntriesForLevel, getC1CanonicalGrammarTitle } =
  bundle.exports;
const entries = [];
for (const level of ["A1", "A2", "B1", "B2", "C1", "C2"]) {
  for (const item of getCurriculumEntriesForLevel(level)) {
    const { day, title, assignmentId, chapter } = item;
    if (
      !day ||
      !assignmentId ||
      !title ||
      /mock|prüfungssimulation|prüfungstraining|final exam/i.test(title)
    )
      continue;
    const grammar =
      level === "C1"
        ? getC1CanonicalGrammarTitle(day)
        : item.grammarFocus || item.grammar_topic;
    entries.push({
      level,
      day,
      chapter,
      assignmentId,
      title,
      grammar: typeof grammar === "string" ? grammar : undefined,
    });
  }
}
const file = path.join(
  __dirname,
  "../../functions/functionz/live/lessons.json",
);
const data =
  "[\n" + entries.map((x) => JSON.stringify(x)).join(",\n") + "\n]\n";
if (process.argv.includes("--check")) {
  if (fs.readFileSync(file, "utf8") !== data)
    throw Error("Regenerate live lesson cues");
} else fs.writeFileSync(file, data);
console.log(entries.length, "lessons");
