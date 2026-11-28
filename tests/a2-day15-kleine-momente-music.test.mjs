import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const catalog=require('../web/public/music/catalog.json');
const {musicTrackFromKey,musicKeyFromAutoId}=require('../server/musicDiscovery.cjs');
const {createLyricsHandler}=require('../server/musicLyrics.cjs');
const key='music/a2/day-15/Fußball mit Freunden.mp3';
const oldKey='music/a2/day-15/Kleine Momente.mp3';
test('Day 15 selects the replacement and retires the old recording',()=>{
 const tracks=catalog.tracks.filter(x=>x.level==='A2'&&x.day===15&&x.coursebook&&!x.retired);
 assert.equal(tracks.length,1); const song=tracks[0];
 assert.equal(song.objectKey,key); assert.equal(song.assignmentKey,'A2-6.15');
 assert.equal(musicTrackFromKey(key).id,song.id); assert.equal(musicKeyFromAutoId(song.id),key);
 assert.equal(musicTrackFromKey(oldKey),null);
});
test('the shared lyrics API returns matching German and English with estimated timing',async()=>{
 const song=catalog.tracks.find(x=>x.objectKey===key);
 let status,body; const res={setHeader(){},status(n){status=n;return this},json(data){body=data;return this}};
 await createLyricsHandler({env:{},fetchImpl:async()=>{throw Error('offline')}})({method:'GET',query:{track:song.id}},res);
 assert.equal(status,200); assert.equal(body.objectKey,key); assert.equal(body.referenceOnly,true);
 assert.equal(body.timingStatus,'estimated');assert.equal(body.cues.length,24); assert.match(body.lyrics,/Chelsea gewann zwei zu eins/);
 assert.equal(body.englishTranslation.source,'course-draft'); assert.equal(body.englishTranslation.lines.length,24);
});
