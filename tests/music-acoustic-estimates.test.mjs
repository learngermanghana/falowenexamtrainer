import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {validateCues,activeLyricIndex} from '../web/public/music/lyrics-timing.js';
import {resolveRecordingLesson} from '../web/public/music/lesson-content.js';
import {matchingDraftEnglishTranslation} from '../web/public/music/english-translations.js';
const require=createRequire(import.meta.url);
const {validateEstimate,createLyricsHandler}=require('../server/musicLyrics.cjs');
const estimates=require('../web/public/music/estimated-timings.json');
const english=require('../web/public/music/english-translations.json');
const pack=estimates.recordings.find(p=>p.objectKey==='music/b1/day-02/Freundschaft am Fluss.mp3');
const res=()=>({setHeader(){},status(code){this.code=code;return this;},json(body){this.body=body;return this;}});
test('B1 Day 2 follows actual acoustic cue windows, with intro and instrumental gaps left clear',()=>{
 assert.equal(pack.objectKey,'music/b1/day-02/Freundschaft am Fluss.mp3');
 const checked=validateEstimate(pack,pack.objectKey,null);
 assert.ok(checked?.referenceOnly);
 const cues=validateCues(checked.cues,checked.lyrics);
 assert.equal(cues.length,17);
 assert.equal(activeLyricIndex(cues,0),-1);
 for(let i=0;i<cues.length;i++)assert.equal(activeLyricIndex(cues,(cues[i].start+cues[i].end)/2),i);
 assert.equal(activeLyricIndex(cues,55),-1);
 assert.equal(activeLyricIndex(cues,0),-1,'repeat clears the last highlight');
 assert.equal(resolveRecordingLesson({id:pack.trackId,objectKey:pack.objectKey},{},[],checked),null);
 assert.ok(matchingDraftEnglishTranslation(english,{objectKey:pack.objectKey,level:'B1',day:2},checked));
});
test('estimates reject changed lyrics, keys, weak acoustic matches and overlapping boundaries',()=>{
 for(const bad of [{...pack,recordingSha256:''},{...pack,lyrics:pack.lyrics+'\nExtra words'},
  {...pack,matchCoverage:.69},{...pack,weakestLineCoverage:.44},
  {...pack,cues:pack.cues.map((c,i)=>i===1?{...c,start:pack.cues[0].start+.01}:c)}])
  assert.equal(validateEstimate(bad,pack.objectKey,null),null);
 assert.equal(validateEstimate(pack,'music/b1/day-03/Freundschaft am Fluss.mp3',null),null);
});
test('API serves an explicit estimate without pretending the draft words were approved',async()=>{
 const r=res();await createLyricsHandler({fetchImpl:async()=>new Response('',{status:404})})({method:'GET',query:{key:pack.objectKey}},r);
 assert.equal(r.code,200);assert.equal(r.body.source,'acoustic-estimate');
 assert.equal(r.body.timingStatus,'estimated');assert.equal(r.body.referenceOnly,true);
 assert.equal(r.body.cues.length,17);
});

test('all course timing drafts validate without promoting automatic transcripts to approved lyrics',()=>{
 const approved=require('../web/public/music/approved-recording-lyrics.json');
 assert.equal(estimates.recordings.length,45);
 assert.equal(estimates.recordings.filter(p=>p.transcriptionStatus==='automatic').length,23);
 const keys=new Set();
 for(const row of estimates.recordings){
  assert.ok(!keys.has(row.objectKey));keys.add(row.objectKey);
  const checked=validateEstimate(row,row.objectKey,approved.recordings.find(p=>p.objectKey===row.objectKey));
  assert.ok(checked,row.objectKey);
  assert.equal(checked.cues.length,validateCues(checked.cues,checked.lyrics).length);
  if(row.transcriptionStatus==='automatic'){
   assert.equal(checked.referenceOnly,true);
   assert.equal(checked.transcriptionStatus,'automatic');
   assert.equal(validateEstimate({...row,lyrics:row.lyrics+' Extra'},row.objectKey,null),null);
  }
 }
});

test('timing coverage tracks 69 aligned course recordings, one pending replacement and two class songs',()=>{
 const manifest=require('../web/public/music/timing-coverage.json');
 const known=[...require('../web/public/music/timings.json').recordings,
  ...require('../web/public/music/approved-recording-lyrics.json').recordings,
  ...estimates.recordings,...require("../web/public/music/library-timing-estimates.json").recordings,require('../web/public/music/a1-day-04-number-timing.json'),
  require('../web/public/music/b1-day-19-interview-timing.json'),
  require('../web/public/music/b1-day-10-screen-break-timing.json'),
  require('../web/public/music/b1-day-12-detour-timing.json')];
 const drafts=require('../web/public/music/studio-drafts.json').tracks;
 const classes=require('../web/public/music/class-timings.json').recordings;
 assert.equal(manifest.courseRecordings.length,69);
 assert.ok(!manifest.courseRecordings.some(p=>p.objectKey==='music/b1/day-03/Ein kleiner Erfolg.mp3'));
 assert.ok(!manifest.courseRecordings.some(p=>p.objectKey==='music/b1/day-03/Träume warten auf mich.mp3'));
 assert.deepEqual(manifest.pendingRecordings.map(p=>p.objectKey),['music/b1/day-03/Träume warten auf mich.mp3']);
 assert.ok(!known.some(p=>p.objectKey==='music/b1/day-03/Träume warten auf mich.mp3'),'No unverified timing for replacement');
 assert.ok(manifest.courseRecordings.some(p=>p.objectKey==='music/a1/day-09/Mein Bester Freund.mp3'));
 assert.ok(!manifest.courseRecordings.some(p=>p.objectKey==='music/a1/day-09/Der kleine Hund.mp3'));
 for(const track of manifest.courseRecordings){
  const pack=known.find(p=>p.objectKey===track.objectKey && validateCues(p.cues,p.lyrics).length)
    || drafts.find(p=>p.recordingObjectKey===track.objectKey && validateCues(p.cues,p.lyrics).length);
  assert.ok(pack,track.objectKey+' is missing complete line timing');
 }
 assert.deepEqual(new Set(classes.map(p=>p.trackId)),new Set(manifest.classTrackIds));
 for(const pack of classes)assert.equal(validateCues(pack.cues,pack.lyrics).length,pack.cues.length);
});

test('replacement A1 Day 4 uses its own 20 acoustic lines and retires the earlier recording', async()=>{
 const timing=require('../web/public/music/a1-day-04-number-timing.json');
 const {musicTrackFromKey,musicKeyFromAutoId}=require('../server/musicDiscovery.cjs');
 assert.equal(musicKeyFromAutoId(timing.trackId),timing.objectKey);
 assert.equal(musicTrackFromKey(timing.objectKey).assignmentKey,'A1-2');
 assert.equal(musicTrackFromKey('music/a1/day-04/Meine Nummer, meine Adresse.mp3'),null);
 const handler=require('../server/musicLyrics.cjs').createLyricsHandler({env:{}});
 let result;
 await handler({method:'GET',query:{track:timing.trackId}},{
  setHeader(){},status(code){assert.equal(code,200);return this;},
  json(body){result=body;},
 });
 assert.equal(result.cues.length,20);
 assert.equal(result.timingStatus,'estimated');
 assert.equal(result.transcriptionStatus,'automatic');
 assert.match(result.lyrics,/Mein Name ist Daniel/);
 assert.doesNotMatch(result.lyrics,/Blumenstraße/);
 assert.deepEqual(result.englishTranslation.lines.map(line=>line.de),result.cues.map(cue=>cue.text));
});

test('B1 Day 19 has one exact recording identity and 17 estimated bilingual cues',async()=>{
 const timing=require('../web/public/music/b1-day-19-interview-timing.json');
 const {musicTrackFromKey,musicKeyFromAutoId}=require('../server/musicDiscovery.cjs');
 assert.equal(musicKeyFromAutoId(timing.trackId),timing.objectKey);
 assert.equal(musicTrackFromKey(timing.objectKey).assignmentKey,'B1-6.19');
 let result;
 await require('../server/musicLyrics.cjs').createLyricsHandler({env:{}})({method:'GET',query:{track:timing.trackId}},{
  setHeader(){},status(code){assert.equal(code,200);return this;},json(body){result=body;},
 });
 assert.equal(result.timingStatus,'estimated');
 assert.equal(result.referenceOnly,true);
 assert.equal(result.cues.length,17);
 assert.ok(result.cues[0].start>=11);
 assert.deepEqual(result.englishTranslation.lines.map(line=>line.de),result.cues.map(cue=>cue.text));
});

test('newly aligned public MP3s expose complete estimated cues through the lyrics API', async () => {
 const {recordings}=require('../web/public/music/library-timing-estimates.json');
 const handler=createLyricsHandler({env:{}});
 assert.equal(recordings.length,17);
 assert.equal(new Set(recordings.map(row=>row.objectKey)).size,recordings.length);
 for(const row of recordings){
  const result=res();
  await handler({method:'GET',query:{track:row.trackId}},result);
  assert.equal(result.code,200,row.objectKey);
  assert.equal(result.body.objectKey,row.objectKey);
  assert.equal(result.body.timingStatus,'estimated',row.objectKey);
  assert.equal(result.body.referenceOnly,true,row.objectKey);
  assert.deepEqual(result.body.cues,row.cues,row.objectKey);
  const cues=validateCues(result.body.cues,result.body.lyrics);
  assert.equal(cues.length,row.cues.length,row.objectKey);
  for(const [index,cue] of cues.entries()){
   assert.equal(activeLyricIndex(cues,(cue.start+cue.end)/2),index,row.objectKey);
  }
  if(row.transcriptionStatus==='automatic'){
   assert.equal(result.body.transcriptionStatus,'automatic',row.objectKey);
  }else if(row.objectKey==='music/c1/day-05/Was morgen zählt.mp3'){
   assert.equal(result.body.englishTranslation,undefined,row.objectKey);
  }else{
   assert.deepEqual(result.body.englishTranslation?.lines.map(line=>line.de),
    cues.map(cue=>cue.text),row.objectKey);
  }
 }
});

test('B1 Day 22 follows the new Hand in Hand recording without borrowing another song’s cues', async()=>{
 const key='music/b1/day-22/Hand in Hand.mp3';
 const trackId='r2-b1-day-22-b64_SGFuZCBpbiBIYW5kLm1wMw';
 const catalog=require('../web/public/music/catalog.json');
 assert.deepEqual(catalog.tracks.filter(t=>t.level==='B1'&&t.day===22).map(t=>t.objectKey),[key]);
 const pack=estimates.recordings.find(row=>row.objectKey===key);
 assert.equal(pack.assignmentKey,'B1-7.22');
 assert.match(pack.recordingSha256,/^b846a4ae/);
 const result=res();
 await createLyricsHandler({env:{}})({method:'GET',query:{track:trackId}},result);
 assert.equal(result.code,200);
 assert.equal(result.body.timingStatus,'estimated');
 assert.equal(result.body.referenceOnly,true);
 const cues=validateCues(result.body.cues,result.body.lyrics);
 assert.equal(cues.length,30);
 const sections=result.body.lyrics.split(/\n\n(?=\[)/).map(x=>x.split('\n').filter(line=>line.trim()&&!line.startsWith('[')));
 assert.deepEqual(sections.map(x=>x.length),[8,4,8,8,2]);
 assert.deepEqual(sections[3], [...sections[1],...sections[1]]);
 assert.equal(activeLyricIndex(cues,0),-1);
 assert.equal(activeLyricIndex(cues,52),-1);
 assert.equal(activeLyricIndex(cues,152),-1);
 cues.forEach(({start,end},i)=>assert.equal(activeLyricIndex(cues,(start+end)/2),i));
 assert.deepEqual(result.body.englishTranslation.lines.map(x=>x.de),cues.map(x=>x.text));
});
