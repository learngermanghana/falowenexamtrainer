const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createLyricsHandler } = require('../server/musicLyrics.cjs');
const { musicTrackFromKey, musicKeyFromAutoId } = require('../server/musicDiscovery.cjs');
const catalog = require('../web/public/music/catalog.json');
const key = 'music/b2/day-01/Weniger ist mehr.mp3';

test('B2 Day 1 song uses exact R2 key and untimed reference lyrics', async () => {
  const song = catalog.tracks.find(item => item.objectKey === key);
  assert.ok(song);
  assert.equal(song.assignmentKey,'B2-1.1');
  assert.equal(song.coursebook,true);
  assert.equal(musicTrackFromKey(key).id,song.id);
  assert.equal(musicKeyFromAutoId(song.id),key);
  let body,status;
  const response = {setHeader() {}, status(code) { status=code; return this; }, json(data) { body=data; return this; }};
  await createLyricsHandler({env:{}, fetchImpl:async()=>{throw Error('offline');}})({method:'GET',query:{track:song.id}},response);
  assert.equal(status,200);
  assert.equal(body.objectKey,key);
  assert.equal(body.referenceOnly,true);
  assert.equal(body.cues.length,0);
  assert.match(body.lyrics,/indem wir Müll vermeiden/);
});
