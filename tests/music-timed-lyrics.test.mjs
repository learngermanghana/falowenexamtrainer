import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {activeLyricIndex,validateCues,lyricLines} from '../web/public/music/lyrics-timing.js';
const require=createRequire(import.meta.url);
const {validateLyrics,createLyricsHandler}=require('../server/musicLyrics.cjs');
const key='music/a2/day-19/lieber-online-oder-im-laden.mp3';
const pack={objectKey:key,lyrics:'[Verse 1]\nHallo\nNoch einmal\n[Chorus]\nHallo',cues:[{start:4,text:'Hallo'},{start:8,text:'Noch einmal'},{start:12,text:'Hallo'}]};
const env={R2_ACCOUNT_ID:'a'.repeat(32),R2_ACCESS_KEY_ID:'test',R2_SECRET_ACCESS_KEY:'test',R2_AUDIO_BUCKET:'test-audio'};
function res(){return {headers:{},setHeader(k,v){this.headers[k]=v;},status(c){this.code=c;return this;},json(v){this.body=v;return this;}};}
test('timing follows audio position through intro, repeated chorus, seek and repeat',()=>{
 assert.equal(lyricLines(pack.lyrics).length,3);
 const cues=validateCues(pack.cues,pack.lyrics);
 for(const [time,index] of [[0,-1],[4,0],[8,1],[12,2],[5,0],[0,-1]]) assert.equal(activeLyricIndex(cues,time),index);
 assert.equal(activeLyricIndex(cues,NaN),-1);
});
test('timings must match every sung line and the exact MP3',()=>{
 assert.ok(validateLyrics(pack,key));
 for(const data of [{...pack,objectKey:'music/a1/day-22/other.mp3'}, {...pack,cues:pack.cues.slice(0,2)}, {...pack,cues:[{start:4,text:'Wrong'},...pack.cues.slice(1)]}, {...pack,cues:[pack.cues[0],{start:4,text:'Noch einmal'},pack.cues[2]]}]) assert.equal(validateLyrics(data,key),null);
 assert.deepEqual(validateCues(pack.cues.slice(0,2),pack.lyrics),[]);
});
test('only a music sidecar is fetched and no signed URL or credentials are returned',async()=>{
 let calls=0;
 const handler=createLyricsHandler({env,timings:{recordings:[]},fetchImpl:async url=>{calls++;assert.equal(new URL(url).pathname,'/'+key.replace('.mp3','.lyrics.json'));return new Response(JSON.stringify(pack));}});
 const response=res(); await handler({method:'GET',query:{track:'r2-a2-day-19-lieber-online-oder-im-laden'}},response);
 assert.equal(response.code,200);assert.deepEqual(response.body,pack);assert.equal(calls,1);
 assert.doesNotMatch(JSON.stringify(response.body),/X-Amz|test-audio/);
 for(const key of ['a2/day-19/private.mp3','music/a2/day-19/../../private.mp3','music/a2/day-19/file.json']){const r=res();await handler({method:'GET',query:{key}},r);assert.equal(r.code,404);}
 assert.equal(calls,1);
});
test('missing, oversized or mismatched timing never breaks audio or exposes raw errors',async()=>{
 for(const [response,expected] of [[new Response('',{status:404}),404],[new Response('x'.repeat(100001)),503],[new Response(JSON.stringify({...pack,objectKey:'wrong'})),422]]){
 const r=res();await createLyricsHandler({env,timings:{recordings:[]},fetchImpl:async()=>response})({method:'GET',query:{key}},r);assert.equal(r.code,expected);assert.equal(r.body.cues,undefined);
 }
});

const published=require('../web/public/music/timings.json');
test('all currently built-in recorded cue packs remain valid and respect instrumental gaps',async()=>{
 assert.ok(published.recordings.length>=7);
 for(const pack of published.recordings){
  assert.ok(validateLyrics(pack,pack.objectKey),pack.trackId);
  const cues=validateCues(pack.cues,pack.lyrics);
  assert.equal(cues.length,lyricLines(pack.lyrics).length);
  assert.ok(cues[0].start>0,'do not highlight before first vocal');
  assert.equal(activeLyricIndex(cues,cues[0].start/2),-1);
  for(let i=0;i<cues.length;i++){
   const c=cues[i];assert.ok(c.end>c.start);
   assert.equal(activeLyricIndex(cues,(c.start+c.end)/2),i);
   if(i+1<cues.length && cues[i+1].start>c.end+.1)assert.equal(activeLyricIndex(cues,c.end+.05),-1);
  }
  const r=res();await createLyricsHandler({fetchImpl:()=>new Response('',{status:404})})({method:'GET',query:{track:pack.trackId}},r);
  assert.equal(r.code,200);assert.deepEqual(r.body.cues,pack.cues);
 }
});
test('recorded versions include repeated phrases and omit a closing line absent from the MP3',()=>{
 const bank=published.recordings.find(p=>p.trackId==='a2-day-18-bank');
 assert.equal(bank.cues.filter(c=>c.text==='Wir finden gemeinsam eine Lösung.').length,3);
 const travel=published.recordings.find(p=>p.objectKey==='music/a1/day-14/Einsteigen – Wir fahren los.mp3');
 assert.ok(travel,'approved A1 Day 14 recording needs its own exact-object timing pack');
 assert.equal(travel.cues.length,lyricLines(travel.lyrics).length);
 assert.ok(travel.cues.some(c=>c.text.includes('Hannover')));
});

test('an owner-reviewed R2 sidecar replaces bundled timing for the same exact MP3',async()=>{
 const original=published.recordings[0];
 const revised={objectKey:original.objectKey,lyrics:original.lyrics,
   cues:original.cues.map(c=>({...c,start:c.start+0.1,...(c.end!==undefined?{end:c.end+0.1}:{})}))};
 const r=res();
 await createLyricsHandler({env,fetchImpl:async()=>new Response(JSON.stringify(revised))})
   ({method:'GET',query:{key:original.objectKey}},r);
 assert.equal(r.code,200);
 assert.deepEqual(r.body.cues,revised.cues);
});

test('A2 Day 1 uses word-aligned estimates but preserves reviewed timing precedence',async()=>{
 const approved=require('../web/public/music/approved-recording-lyrics.json').recordings.find(p=>p.assignmentKey==='A2-1.1');
 const aligned=require('../web/public/music/estimated-timings.json').recordings.find(p=>p.objectKey===approved.objectKey);
 assert.equal(aligned.recordingSha256,approved.recordingSha256);
 assert.equal(aligned.cues.length,28);
 assert.equal(aligned.matchCoverage,.977);
 assert.equal(aligned.weakestLineCoverage,.818);
 assert.equal(aligned.cues[4].start,30.22);
 const r=res();await createLyricsHandler({env,fetchImpl:async()=>new Response('',{status:404})})({method:'GET',query:{key:approved.objectKey}},r);
 assert.equal(r.code,200);assert.equal(r.body.timingStatus,'estimated');
 assert.equal(r.body.source,'acoustic-estimate');assert.deepEqual(r.body.cues,aligned.cues);
 const reviewed={objectKey:approved.objectKey,lyrics:approved.lyrics,cues:approved.cues};
 const owner=res();await createLyricsHandler({env,fetchImpl:async()=>new Response(JSON.stringify(reviewed))})({method:'GET',query:{key:approved.objectKey}},owner);
 assert.deepEqual(owner.body.cues,reviewed.cues);
 const bundled=res();await createLyricsHandler({env,timings:{recordings:[reviewed]},fetchImpl:async()=>new Response('',{status:404})})({method:'GET',query:{key:approved.objectKey}},bundled);
 assert.deepEqual(bundled.body.cues,reviewed.cues);
 const mismatched=res();await createLyricsHandler({env,approvedLyrics:{recordings:[{...approved,recordingSha256:'b'.repeat(64)}]},fetchImpl:async()=>new Response('',{status:404})})({method:'GET',query:{key:approved.objectKey}},mismatched);
 assert.deepEqual(mismatched.body.cues,approved.cues);
});

test('A1 Day 7 serves the corrected Euro lyric with aligned cues and English', async () => {
 const objectKey = 'music/a1/day-07/Was kostet das_.mp3';
 const response = res();
 const handler = createLyricsHandler({env, fetchImpl: async () => new Response(null, {status: 404})});
 await handler({method: 'GET', query: {key: objectKey}}, response);
 assert.equal(response.code, 200);
 assert.equal(response.body.timingStatus, 'estimated');
 assert.equal(response.body.cues.length, 37);
 const index = response.body.cues.findIndex(cue => cue.text.startsWith('Ein Euro, zwei Euro'));
 assert.ok(index >= 0);
 assert.equal(response.body.cues[index].text, lyricLines(response.body.lyrics)[index]);
 assert.ok(response.body.englishTranslation);
});

test('B1 Day 1 retires the earlier take and serves the new recording’s estimated recording-specific cues', async () => {
 const {musicTrackFromKey}=require('../server/musicDiscovery.cjs');
 const objectKey='music/b1/day-01/Ein Traum geht nicht verloren.mp3';
 assert.equal(musicTrackFromKey(objectKey)?.objectKey,objectKey);
 assert.equal(musicTrackFromKey(objectKey.replace('.mp3','(1).mp3')),null);
 const handler=createLyricsHandler({env,fetchImpl:async()=>new Response(null,{status:404})});
 const response=res();
 await handler({method:'GET',query:{key:objectKey}},response);
 assert.equal(response.code,200);
 assert.equal(response.body.referenceOnly,true);
 assert.equal(response.body.timingStatus,'estimated');
 assert.equal(response.body.recordingSha256,'dd94cd3df0c24400437feac93933047c57a0f0b222edb85c89762cfb8a77fd0f');
 assert.equal(response.body.cues.length,54);
 assert.match(response.body.cues[0].text,/Im Keller/);
 assert.ok(response.body.cues.find(c=>c.text.includes('nach Wien reisen')).start>113);
 assert.match(response.body.lyrics,/Ich würde gern nach Wien reisen/);
 assert.match(response.body.lyrics,/Ein Traum geht nicht verloren\.$/);
});

test('B1 Day 3 replaces the old recording without inheriting its timings', () => {
 const {musicTrackFromKey,musicKeyFromAutoId}=require('../server/musicDiscovery.cjs');
 const oldKey='music/b1/day-03/Ein kleiner Erfolg.mp3';
 const key='music/b1/day-03/Träume warten auf mich.mp3';
 const id='r2-b1-day-03-b64_VHLDpHVtZSB3YXJ0ZW4gYXVmIG1pY2gubXAz';
 assert.equal(musicTrackFromKey(oldKey),null);
 assert.equal(musicTrackFromKey("music/b1/day-03/Wo ein Wille ist.mp3"),null);
 assert.equal(musicTrackFromKey(key).id,id);
 assert.equal(musicKeyFromAutoId(id),key);
 const catalog=require('../web/public/music/catalog.json');
 assert.deepEqual(catalog.tracks.filter(t=>t.level==='B1'&&t.day===3).map(t=>t.objectKey),[key]);
 const draft=require('../web/public/music/studio-drafts.json').tracks.find(t=>t.assignmentKey==='B1-1.3');
 assert.equal(draft.recordingObjectKey,key);
 assert.equal(draft.publishUntimedReference,true);
 assert.equal(draft.cues,undefined);
 const translation=require('../web/public/music/english-translations.json').drafts.find(t=>t.objectKey===key);
 assert.deepEqual(translation.lines.map(t=>t.de),draft.lyrics.split(/\r?\n/).map(s=>s.trim()).filter(s=>s&&!/^\[.*\]$/.test(s)));
 assert.ok(!require('../web/public/music/estimated-timings.json').recordings.some(t=>t.objectKey===oldKey||t.objectKey===key));
});


test('B1 Day 3 lyrics API returns bilingual reference with recording-specific estimated highlighting', async () => {
 const result=res();
 const key='music/b1/day-03/Träume warten auf mich.mp3';
 await createLyricsHandler({env:{}})({method:'GET',query:{track:'r2-b1-day-03-b64_VHLDpHVtZSB3YXJ0ZW4gYXVmIG1pY2gubXAz'}},result);
 assert.equal(result.code,200);
 assert.equal(result.body.objectKey,key);
 assert.equal(result.body.referenceOnly,true);
 assert.equal(result.body.cues.length,30);
 assert.equal(result.body.timingStatus,'estimated');
 assert.match(result.body.recordingSha256,/^[a-f0-9]{64}$/);
 assert.deepEqual(result.body.cues.map(c=>c.text),lyricLines(result.body.lyrics));
 assert.ok(result.body.cues.every((c,i,list)=>c.end>c.start && (!i || list[i-1].end<=c.start)));
 assert.ok(result.body.cues[0].start>10 && result.body.cues[12].start>53 && result.body.cues[29].end<109);
 const sections=result.body.lyrics.split(/\n\n(?=\[)/).map(lyricLines);
 assert.deepEqual(sections.map(lines=>lines.length),[4,8,8,8,2]);
 assert.deepEqual(sections[1],sections[3]);
 assert.deepEqual(sections[1].slice(0,4),sections[1].slice(4));
 assert.doesNotMatch(result.body.lyrics,/Meine Mühe/);
 assert.deepEqual(result.body.englishTranslation.lines.map(line=>line.de),lyricLines(result.body.lyrics));
});

test('C1 Day 6 selects the published health song and returns its exact timed reference lyrics', async () => {
 const key='music/c1/day-06/Gesundheit zählt auch morgen.mp3';
 const {musicTrackFromKey,musicKeyFromAutoId}=require('../server/musicDiscovery.cjs');
 const {tracks}=require('../web/public/music/catalog.json');
 const track=tracks.find(t=>t.level==='C1' && t.day===6);
 assert.equal(track.objectKey,key);
 assert.equal(track.assignmentKey,'C1-2.1');
 assert.equal(track.coursebook,true);
 assert.equal(musicTrackFromKey(key).id,track.id);
 assert.equal(musicKeyFromAutoId(track.id),key);
 const response=res();
 await createLyricsHandler({env:{}})({method:'GET',query:{track:track.id}},response);
 assert.equal(response.code,200);
 assert.equal(response.body.objectKey,key);
 assert.equal(response.body.referenceOnly,true);
 assert.equal(lyricLines(response.body.lyrics).length,21);
 assert.match(response.body.lyrics,/\(Genau da\.\)/);
 assert.match(response.body.lyrics,/Bedingungen verwandeln\.$/);
 assert.equal(response.body.timingStatus,'estimated');
 assert.deepEqual(response.body.cues.map(c=>c.text),lyricLines(response.body.lyrics));
});

test('C1 Day 7 resolves Reis mit Maß and its exact timed lyric reference', async () => {
 const key='music/c1/day-07/Reis mit Maß.mp3';
 const {musicTrackFromKey,musicKeyFromAutoId}=require('../server/musicDiscovery.cjs');
 const track=require('../web/public/music/catalog.json').tracks.find(t=>t.level==='C1' && t.day===7);
 assert.equal(track.objectKey,key);
 assert.equal(track.assignmentKey,'C1-2.2');
 assert.equal(track.coursebook,true);
 assert.equal(musicTrackFromKey(key).id,track.id);
 assert.equal(musicKeyFromAutoId(track.id),key);
 const response=res();
 await createLyricsHandler({env:{}})({method:'GET',query:{track:track.id}},response);
 assert.equal(response.code,200);
 assert.equal(response.body.objectKey,key);
 assert.equal(response.body.referenceOnly,true);
 assert.equal(response.body.timingStatus,'estimated');
 assert.deepEqual(response.body.cues.map(c=>c.text),lyricLines(response.body.lyrics));
 const lines=lyricLines(response.body.lyrics);
 assert.equal(lines.length,18);
 assert.deepEqual(lines.slice(4,8),lines.slice(12,16));
 assert.equal(lines.at(-1),'Ein Ort ist kein Kulissenbild; er bleibt ein Zuhause zugleich.');
});

test('B2 original Day 2 plays the recycling song and serves its recording-specific transcript', async () => {
 const key="music/b2/day-02/Kreislauf des Lebens — Marimba & New Lead.mp3";
 const {musicTrackFromKey,musicKeyFromAutoId}=require('../server/musicDiscovery.cjs');
 const matches=require('../web/public/music/catalog.json').tracks.filter(t=>t.level==='B2' && t.day===2);
 assert.equal(matches.length,1);
 const [track]=matches;
 assert.equal(track.objectKey,key);
 assert.equal(track.assignmentKey,'B2-1.2');
 assert.equal(track.coursebook,true);
 assert.equal(musicTrackFromKey(key).id,track.id);
 assert.equal(musicKeyFromAutoId(track.id),key);
 const response=res();
 await createLyricsHandler({env:{}})({method:'GET',query:{track:track.id}},response);
 assert.equal(response.code,200);
 assert.equal(response.body.objectKey,key);
 assert.equal(response.body.referenceOnly,true);
 assert.equal(response.body.timingStatus,'estimated');
 assert.deepEqual(response.body.cues.map(c=>c.text),lyricLines(response.body.lyrics));
 const sections=response.body.lyrics.split(/\n\n(?=\[)/).map(lyricLines);
 assert.deepEqual(sections.map(lines=>lines.length),[8,4,6,12,6,4,6,2]);
 assert.deepEqual(sections[2],sections[4]);
 assert.deepEqual(sections[2],sections[6]);
});

test('eight workbook replacements have recording-specific estimates and preserve every saved line', async () => {
 const packs=require('../web/public/music/workbook-timing-estimates.json').recordings;
 const drafts=require('../web/public/music/studio-drafts.json').tracks;
 const {musicTrackFromKey}=require('../server/musicDiscovery.cjs');
 const handle=createLyricsHandler({env:{}});
 assert.equal(new Set(packs.map(p=>p.objectKey)).size,8);
 for(const pack of packs){
  const {objectKey}=pack;
  const draft=drafts.find(row=>row.recordingObjectKey===objectKey);
  const response=res();
  await handle({method:'GET',query:{track:musicTrackFromKey(objectKey).id}},response);
  const result=response.body;
  assert.equal(response.code,200,objectKey);
  assert.equal(result.objectKey,objectKey);
  assert.equal(result.referenceOnly,true);
  assert.equal(result.timingStatus,'estimated');
  assert.equal(result.recordingSha256,pack.recordingSha256);
  assert.equal(result.referenceSheet?.lyrics || result.lyrics,draft.lyrics);
  const cues=validateCues(result.cues,result.lyrics);
  assert.ok(cues.length>0);
  const lines=lyricLines(draft.lyrics);
  assert.equal(cues.length+(pack.untimedLines?.length||0),lines.length);
  cues.forEach((cue,i)=>{
   const row=result.referenceSheet?.indices[i] ?? i;
   assert.equal(cue.text,lines[row]);
   assert.equal(activeLyricIndex(cues,(cue.start+cue.end)/2),i);
   assert.ok(cue.end<=pack.duration);
   if (pack.assignmentKey==='A1-4') {
    assert.equal(result.referenceSheet.englishTranslation.lines[row].de,lines[row]);
    assert.equal(result.englishTranslation.lines[i].de,cue.text);
   }
  });
 }
});
