import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url);
const {validateB1AudioKey}=require("../functions/functionz/r2CourseAudio.js");
test("Day 1 workbook uses only its approved private recording",()=>{
 const key="b1/day-01/day-01.mp3";
 assert.deepEqual(validateB1AudioKey({day:1,key}),{day:1,key});
 assert.equal(validateB1AudioKey({day:1,key:"b1/day-01/falowen-b1-hoeren-traumwelten.mp3"}),null);
 const source=readFileSync(new URL("../web/src/data/b1ListeningTasks.js",import.meta.url),"utf8");
 const day=source.slice(source.indexOf("  1: task({"),source.indexOf("  2: task({"));
 assert.ok(day.includes(key));
 assert.doesNotMatch(day,/youtube|embedUrl|externalUrl/);
});
