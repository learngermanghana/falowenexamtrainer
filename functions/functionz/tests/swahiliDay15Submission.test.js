const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeWorkbook } = require("../swahiliSubmission");
const answers = prefix => Object.fromEntries([1,2,3,4,5].map(n => [prefix + n, "selected choice"]));
const input = { level:"A1", day:15, title:"Shughuli za Kila Siku", contentVersion:2,
  writing:{response:"Mimi husoma kila siku."}, readingAnswers:answers("daily-v2-read-"), listeningAnswers:answers("daily-v2-listen-") };
test("Day 15 requires the complete revised reading and listening task IDs", () => {
  assert.equal(normalizeWorkbook(input).data.contentVersion, 2);
  assert.equal(normalizeWorkbook({...input,contentVersion:undefined}), null);
  assert.equal(normalizeWorkbook({...input,readingAnswers:{"read-1":"Chai.","read-2":"Nyumbani.","read-3":"Anaandika barua."}}), null);
  assert.equal(normalizeWorkbook({...input,listeningAnswers:{}}), null);
  assert.equal(normalizeWorkbook({...input,readingAnswers:{...input.readingAnswers,"read-1":"old"}}), null);
});
