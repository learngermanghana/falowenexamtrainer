import assert from 'node:assert/strict';
import test from 'node:test';
import {createRequire} from 'node:module';
import {activeLyricIndex,validateCues} from '../web/public/music/lyrics-timing.js';

const require=createRequire(import.meta.url);
const {createLyricsHandler,validateEstimate}=require('../server/musicLyrics.cjs');
const {recordings}=require('../web/public/music/a2-wellbeing-and-banking-timing.json');
const approved=require('../web/public/music/approved-recording-lyrics.json').recordings;
const {tracks}=require('../web/public/music/catalog.json');

for(const {day,count,section,vocalAt,breakAt,lastCue} of [
 {day:16,count:24,section:14,vocalAt:67.4,breakAt:48,lastCue:96.66},
 {day:18,count:28,section:24,vocalAt:104.5,breakAt:97,lastCue:118.2},
]) {
 test(`A2 Day ${day} uses word-aligned estimates for the original audio and lyrics`,async()=>{
  const track=tracks.find(row=>row.level==='A2'&&row.day===day&&!row.retired);
  const original=approved.find(row=>row.objectKey===track.objectKey);
  const pack=recordings.find(row=>row.objectKey===track.objectKey);
  assert.equal(pack.recordingSha256,original.recordingSha256);
  assert.equal(pack.lyrics,original.lyrics);
  assert.ok(validateEstimate(pack,track.objectKey,original));
  assert.ok(original.cues[section].start-pack.cues[section].start>10);
  const response={setHeader(){},status(status){this.code=status;return this;},json(body){this.body=body;return this;}};
  await createLyricsHandler({env:{}})({method:'GET',query:{track:track.id}},response);
  assert.equal(response.code,200);
  assert.equal(response.body.source,'acoustic-estimate');
  assert.equal(response.body.timingStatus,'estimated');
  assert.equal(response.body.objectKey,track.objectKey);
  assert.equal(response.body.lyrics,original.lyrics);
  const cues=validateCues(response.body.cues,response.body.lyrics);
  assert.equal(cues.length,count);
  assert.deepEqual(response.body.englishTranslation.lines.map(line=>line.de),cues.map(line=>line.text));
  assert.equal(activeLyricIndex(cues,vocalAt),section);
  assert.equal(activeLyricIndex(cues,breakAt),-1);
  assert.equal(cues.at(-1).end,lastCue);
  assert.equal(activeLyricIndex(cues,pack.duration-1),-1);
  cues.forEach(({start,end},i)=>assert.equal(activeLyricIndex(cues,(start+end)/2),i));
 });
}
