const { test } = require('node:test');
const assert = require('node:assert/strict');
const catalog = require('../web/public/music/catalog.json');
const { musicKeyFromAutoId, musicTrackFromKey, parseMusicList } = require('../server/musicDiscovery.cjs');
const { approvedMusicKeys } = require('../api/approved-music.js');
const current = 'music/b1/day-09/heute-hab-ich-zeit-organ-mix.mp3';
const previous = 'music/b1/day-09/Zeit für mich(1).mp3';
const staged = 'b1/day-09/Heute hab ich Zeit (Organ Mix).mp3';

test('B1 Day 9 chooses the approved organ mix for discovery and Course Book', () => {
  const candidates = catalog.tracks.filter(t=>t.level==='B1' && t.day===9 && t.coursebook && !t.retired);
  assert.equal(candidates.length,1);
  const [song] = candidates;
  assert.equal(song.title,'Heute hab ich Zeit (Organ Mix)');
  assert.equal(song.assignmentKey,'B1-3.9');
  assert.equal(song.objectKey,current);
  assert.equal(approvedMusicKeys()[song.id],current);
  assert.equal(musicKeyFromAutoId(song.id),current);
  assert.equal(musicTrackFromKey(current).id,song.id);
  assert.deepEqual(parseMusicList(`<ListBucketResult><Contents><Key>${current}</Key></Contents><Contents><Key>${previous}</Key></Contents><Contents><Key>${staged}</Key></Contents></ListBucketResult>`).keys,[current]);
});

test('the previous object remains playable directly; private staging is not a public track', () => {
  const old = musicTrackFromKey(previous);
  assert.equal(musicKeyFromAutoId(old.id),previous);
  assert.equal(musicTrackFromKey(staged),null);
});
