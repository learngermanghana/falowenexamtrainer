const {test}=require('node:test');const assert=require('node:assert/strict');
const catalog=require('../web/public/music/catalog.json');const {createLyricsHandler}=require('../server/musicLyrics.cjs');
const key="music/a1/day-18/Wo ist mein Schlüssel_.mp3",id="r2-a1-day-18-b64_V28gaXN0IG1laW4gU2NobMO8c3NlbF8ubXAz";
test('A1 Day 18 replacement uses untimed new lyrics and never old estimates',async()=>{
const track=catalog.tracks.find(x=>x.id===id);assert.equal(track.objectKey,key);assert.equal(track.genre,'Deep Soul Trap');
let body,status;const res={setHeader(){},status(n){status=n;return this},json(v){body=v;return this}};
await createLyricsHandler({env:{},fetchImpl:async()=>{throw Error('offline')}})({method:'GET',query:{track:id}},res);
assert.equal(status,200);assert.match(body.lyrics,/Dann greife ich in meine Jacke/);assert.doesNotMatch(body.lyrics,/Unter dem Buch liegt mein Schlüssel/);assert.equal(body.timingStatus,'missing');assert.deepEqual(body.cues,[]);assert.equal(body.recordingSha256,"042333f3d0481066d7109011e7af7a10e9cf0282180871f506fa2c0d64aa1171");
});
