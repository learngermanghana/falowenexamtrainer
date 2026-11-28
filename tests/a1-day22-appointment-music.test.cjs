const {test}=require('node:test');const assert=require('node:assert/strict');
const catalog=require('../web/public/music/catalog.json');
const {musicTrackFromKey,musicKeyFromAutoId}=require('../server/musicDiscovery.cjs');
const {createLyricsHandler}=require('../server/musicLyrics.cjs');
const key='music/a1/day-22/Ich brauche einen Termin.mp3';
test('Day 22 uses the new recording, retires the old one and serves matching estimated lyrics',async()=>{
 const rows=catalog.tracks.filter(x=>x.level==='A1'&&x.day===22&&x.coursebook);assert.equal(rows.length,1);
 const song=rows[0];assert.equal(song.objectKey,key);assert.equal(song.assignmentKey,'A1-14.1');
 assert.equal(musicTrackFromKey(key).id,song.id);assert.equal(musicKeyFromAutoId(song.id),key);assert.equal(musicTrackFromKey('music/a1/day-22/Arzttermin.mp3'),null);
 let status,body;const res={setHeader(){},status(n){status=n;return this},json(v){body=v;return this}};
 await createLyricsHandler({env:{},fetchImpl:async()=>{throw Error('offline')}})({method:'GET',query:{track:song.id}},res);
 assert.equal(status,200);assert.equal(body.referenceOnly,true);assert.equal(body.timingStatus,'estimated');assert.equal(body.cues.length,24);assert.match(body.lyrics,/Um halb vier kann ich kommen/);assert.equal(body.englishTranslation.lines.length,24);
});
