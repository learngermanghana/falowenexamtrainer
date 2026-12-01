const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createLyricsHandler}=require('../server/musicLyrics.cjs');
const {musicTrackFromKey,musicKeyFromAutoId}=require('../server/musicDiscovery.cjs');
const catalog=require('../web/public/music/catalog.json');
const key="music/c1/day-04/Gemeinsam heißt nicht immer.mp3";
test('C1 Day 4 resolves the supplied recording with German and English reference lyrics',async()=>{
 const songs=catalog.tracks.filter(x=>x.level==='C1'&&x.day===4&&x.coursebook);
 assert.equal(songs.length,1);const song=songs[0];assert.equal(song.objectKey,key);assert.equal(song.assignmentKey,'C1-1.4');
 assert.equal(musicTrackFromKey(key).id,song.id);assert.equal(musicKeyFromAutoId(song.id),key);
 let status,body;const res={setHeader(){},status(n){status=n;return this},json(v){body=v;return this}};
 await createLyricsHandler({env:{},fetchImpl:async()=>{throw Error('offline')}})({method:'GET',query:{track:song.id}},res);
 assert.equal(status,200);assert.equal(body.referenceOnly,true);assert.deepEqual(body.cues,[]);
 assert.match(body.lyrics,/Gemeinsam heißt nicht immer einig/);assert.equal(body.englishTranslation.lines.length,46);
});
