import { createRequire } from 'node:module';
import { test } from 'node:test';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
import { lyricLines } from '../web/public/music/lyrics-timing.js';
const { createLyricsHandler } = require('../server/musicLyrics.cjs');
const { musicTrackFromKey, musicKeyFromAutoId, parseMusicList } = require('../server/musicDiscovery.cjs');
const catalog = require('../web/public/music/catalog.json');
const key = 'music/c1/day-09/Recht auf Reparatur.mp3';
const oldKey = 'music/c1/day-09/Reis mit Rücksicht.mp3';

test('C1 Day 9 selects the repair song without binding the tourism recording', async () => {
  const choices = catalog.tracks.filter(t => t.level === 'C1' && t.day === 9 && t.coursebook && !t.retired);
  assert.equal(choices.length, 1);
  const [track] = choices;
  assert.equal(track.title, 'Recht auf Reparatur');
  assert.equal(track.assignmentKey, 'C1-2.4');
  assert.equal(track.objectKey, key);
  assert.equal(musicTrackFromKey(key).id, track.id);
  assert.equal(musicKeyFromAutoId(track.id), key);
  assert.equal(musicTrackFromKey(oldKey).objectKey, oldKey, 'old direct recording remains available');
  const listing = parseMusicList(`<ListBucketResult><Contents><Key>${oldKey}</Key></Contents><Contents><Key>${key}</Key></Contents></ListBucketResult>`);
  assert.deepEqual(listing.keys, [key]);

  const r = { setHeader() {}, status(status) { this.code = status; return this; }, json(body) { this.body = body; return this; } };
  await createLyricsHandler({ env: {} })({ method: 'GET', query: { track: track.id } }, r);
  assert.equal(r.code, 200);
  assert.equal(r.body.objectKey, key);
  assert.equal(r.body.referenceOnly, true);
  assert.deepEqual(r.body.cues, []);
  const lines = lyricLines(r.body.lyrics);
  assert.equal(lines.length, 50);
  assert.match(lines[0], /Ein Kauf, ein Versprechen/);
  assert.deepEqual(lines.slice(14, 22), lines.slice(34, 42));
  assert.equal(lines.at(-1), 'Verbraucherschutz heißt: wissen, was man in der Hand hat.');
});
