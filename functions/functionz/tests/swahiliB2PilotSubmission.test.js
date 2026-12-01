const { normalizeWorkbook } = require("../swahiliSubmission");
const { test } = require("node:test");
const assert = require("node:assert/strict");
const valid = () => ({level:"B2",day:1,title:"Mazingira",writing:{essay:Array(100).fill("neno").join(" ")},readingAnswers:{main:"a",detail:"b",stance:"c",inference:"d",evidence:"e"}});
test("B2 pilot uses a distinct level-scoped ID and canonical title",()=>{const result=normalizeWorkbook(valid());assert.equal(result.id,"b2-day-1");assert.equal(result.data.lessonId,"swahili-b2-day-1");assert.equal(result.data.level,"B2");assert.equal(result.data.title,"Mazingira na usimamizi wa taka");});
test("unpublished units and incomplete pilot submissions are rejected",()=>{assert.equal(normalizeWorkbook({...valid(),day:2}),null);assert.equal(normalizeWorkbook({...valid(),writing:{essay:"short"}}),null);const work=valid();delete work.readingAnswers.evidence;assert.equal(normalizeWorkbook(work),null);});
