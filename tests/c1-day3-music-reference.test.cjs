const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createLyricsHandler}=require('../server/musicLyrics.cjs');
const {musicTrackFromKey,musicKeyFromAutoId}=require('../server/musicDiscovery.cjs');
const catalog=require('../web/public/music/catalog.json');
const key='music/c1/day-03/Die Quelle mit.mp3';
test('C1 Day 3 resolves the supplied recording with German and English reference lyrics',async()=>{
 const songs=catalog.tracks.filter(x=>x.level==='C1'&&x.day===3&&x.coursebook);
 assert.equal(songs.length,1);const song=songs[0];assert.equal(song.objectKey,key);assert.equal(song.assignmentKey,'C1-1.3');
 assert.equal(musicTrackFromKey(key).id,song.id);assert.equal(musicKeyFromAutoId(song.id),key);
 let status,body;const res={setHeader(){},status(n){status=n;return this},json(v){body=v;return this}};
 await createLyricsHandler({env:{},fetchImpl:async()=>{throw Error('offline')}})({method:'GET',query:{track:song.id}},res);
 assert.equal(status,200);assert.equal(body.referenceOnly,true);assert.equal(body.timingStatus,'estimated');assert.equal(body.cues.length,18);
 assert.match(body.lyrics,/Ich schicke die Quelle mit/);assert.equal(body.englishTranslation.lines.length,18);
});
