import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { validateB1AudioKey } = require("../functions/functionz/r2CourseAudio.js");
const manifest = require("../functions/data/answerKeyManifest.json");
const key = "b1/day-01/b1-day-01-teil-4-workbook-verified.mp3";
const oldKey = "b1/day-01/day-01.mp3";

test("Day 1 selects the verified private recording, not the old dialogue or YouTube", () => {
  const source = readFileSync(new URL("../web/src/data/b1ListeningTasks.js", import.meta.url), "utf8");
  const day = source.slice(source.indexOf("  1: task({"), source.indexOf("  2: task({"));
  assert.ok(day.includes(key));
  assert.ok(!day.includes(oldKey));
  assert.doesNotMatch(day, /youtube|embedUrl|externalUrl/);
  assert.equal((day.match(/^\s+q\(/gm) || []).length, 5);
  const answers = Object.values(manifest["B1 1.1 Traumwelten"].answers.teil4);
  assert.deepEqual(answers.map(answer => answer.slice(0, 2)), ["A)", "A)", "A)", "A)", "A)"]);
  for (const subject of [/Kekulé/, /Mary Shelley/, /Albträume/, /luzides Träumen/, /REM-Phase/]) {
    assert.match(day, subject);
  }
});

test("Day 1 signer allows only the two rollout keys and rejects classroom and other-day audio", () => {
  for (const approved of [key, oldKey]) {
    assert.deepEqual(validateB1AudioKey({ day: 1, key: approved }), { day: 1, key: approved });
  }
  for (const rejected of [
    "b1/day-01/falowen-b1-hoeren-traumwelten.mp3",
    "b1/day-01/unrelated.mp3",
    "b1/day-02/day-02.mp3",
  ]) {
    assert.equal(validateB1AudioKey({ day: 1, key: rejected }), null);
  }
  assert.equal(validateB1AudioKey({ day: 2, key }), null);
});
