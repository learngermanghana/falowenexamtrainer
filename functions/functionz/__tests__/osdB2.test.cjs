const test = require("node:test");
const assert = require("node:assert/strict");
const [mock] = require("../../../web/src/data/osdB2Mock.json");
const key = require("../osdB2MockReview.json");
const { review } = require("../osdB2.cjs");

test("B2 reading has 30 questions and keys that match the choices without inline answers", () => {
  assert.deepEqual(mock.lesen.map(part => part.questions.length), [5, 6, 6, 9, 4]);
  assert.doesNotMatch(JSON.stringify(mock), /Musterlösung|LÖSUNGSSCHLÜSSEL|->|\[\s*\d+:\s*[A-F]/);
  mock.lesen.flatMap(part => part.questions).forEach(({prompt, options}, index) => {
    assert.ok(prompt.startsWith(`${index+1}. `));
    assert.ok(options.map(option => option.split(") ")[0]).includes(key.lesen[index]));
  });
  assert.deepEqual(review(0, "mock-lesen", key.lesen), {expected:key.lesen, correct:30, points:30});
  assert.equal(review(0, "mock-lesen", ["A", ...key.lesen.slice(1)]).points, 29);
  assert.equal(review(0, "mock-lesen", key.lesen.slice(1)), null);
  assert.equal(review(0, "mock-lesen", ["X", ...key.lesen.slice(1)]), null);
});

test("writing and speaking provide model answers only, and no listening or unknown set is fabricated", () => {
  for (const section of ["writing", "speaking"]) {
    const { models } = review(0, "mock-" + section, []);
    assert.equal(models.length, mock[section].length);
    assert.ok(models.every(model => model.length > 150));
    assert.equal(review(0, "mock-" + section, ["extra"]), null);
  }
  assert.deepEqual([mock.writing.length, mock.speaking.length], [2,3]);
  assert.equal(review(0, "mock-horen", []), null);
  assert.equal(review(1, "mock-speaking", []), null);
  assert.equal(review(0, "lesen", key.lesen), null);
});
