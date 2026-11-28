import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { lyricLines, validateCues, activeLyricIndex } from '../web/public/music/lyrics-timing.js';

const require = createRequire(import.meta.url);
const { createLyricsHandler } = require('../server/musicLyrics.cjs');
const { musicKeyFromAutoId, musicTrackFromKey } = require('../server/musicDiscovery.cjs');
const { tracks } = require('../web/public/music/catalog.json');
const { recordings } = require('../web/public/music/approved-recording-lyrics.json');
const drafts = require('../web/public/music/studio-drafts.json').tracks;

const oldKey = 'music/a2/day-03/Zwei Städte.mp3';
const key = 'music/a2/day-03/Zwei Welten.mp3';
const idFor = objectKey => 'r2-a2-day-03-b64_' + Buffer.from(objectKey.split('/').at(-1)).toString('base64url');
const pack = recordings.find(recording => recording.objectKey === key);

test('A2 Day 3 selects the Amapiano replacement and retires the previous recording', () => {
  const dayTracks = tracks.filter(track => track.level === 'A2' && track.day === 3);
  assert.equal(dayTracks.length, 1);
  const [track] = dayTracks;
  assert.equal(track.objectKey, key);
  assert.equal(track.id, idFor(key));
  assert.equal(track.title, 'Zwei Städte');
  assert.equal(track.genre, 'Amapiano');
  assert.equal(track.assignmentKey, 'A2-1.3');
  assert.equal(musicTrackFromKey(key).assignmentKey, 'A2-1.3');
  assert.equal(musicKeyFromAutoId(track.id), key);
  assert.equal(musicTrackFromKey(oldKey), null);
  assert.equal(musicKeyFromAutoId(idFor(oldKey)), '');
});

test('the lyrics API serves estimated Hamburg and Cologne cues with line-matched English', async () => {
  const response = {
    setHeader() {},
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
  };
  await createLyricsHandler({ env: {} })({ method: 'GET', query: { track: idFor(key) } }, response);
  assert.equal(response.statusCode, 200);
  assert.equal(response.body.objectKey, key);
  assert.equal(response.body.recordingSha256, '41eccd105e91640b2738e266d550dafae84f5cac73f558195389eb36f5d5939f');
  assert.equal(response.body.timingStatus, 'estimated');
  assert.match(response.body.lyrics, /Hamburg/);
  assert.match(response.body.lyrics, /Köln/);
  const lines = lyricLines(response.body.lyrics);
  assert.equal(lines.filter(line => /Zwei Städte, zwei Welten/i.test(line)).length, 2);
  assert.deepEqual(response.body.englishTranslation.lines.map(line => line.de), lines);
  assert.deepEqual(response.body.cues, pack.cues);
  assert.deepEqual(validateCues(pack.cues, pack.lyrics), pack.cues);
  assert.equal(activeLyricIndex(pack.cues, 0), -1);
  assert.equal(activeLyricIndex(pack.cues, 80), -1);
  for (const [index, cue] of pack.cues.entries()) {
    assert.ok(cue.end <= pack.duration);
    assert.equal(activeLyricIndex(pack.cues, (cue.start + cue.end) / 2), index);
  }
  const draft = drafts.find(track => track.recordingObjectKey === key);
  assert.equal(draft.lyrics, pack.lyrics);
  assert.equal(draft.recordingSha256, pack.recordingSha256);
});
