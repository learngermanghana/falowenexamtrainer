const { test } = require('node:test');
const assert = require('node:assert/strict');
const catalog = require('../web/public/music/catalog.json');
const { createLyricsHandler } = require('../server/musicLyrics.cjs');

const key = 'music/a1/day-18/Wo ist mein Schlüssel_.mp3';
const id = 'r2-a1-day-18-b64_V28gaXN0IG1laW4gU2NobMO8c3NlbF8ubXAz';
const sha256 = '042333f3d0481066d7109011e7af7a10e9cf0282180871f506fa2c0d64aa1171';

test('A1 Day 18 serves the same estimated replacement cues by track and recording key', async () => {
  const track = catalog.tracks.find(row => row.id === id);
  assert.equal(track.objectKey, key);
  assert.equal(track.genre, 'Deep Soul Trap');

  const handler = createLyricsHandler({
    env: { R2_ACCOUNT_ID: 'a'.repeat(32), R2_ACCESS_KEY_ID: 'test',
      R2_SECRET_ACCESS_KEY: 'test', R2_AUDIO_BUCKET: 'test-audio' },
    fetchImpl: async () => Response.json({
      objectKey: key, lyrics: 'Unter dem Buch liegt mein Schlüssel',
      cues: [{ start: 1, end: 2, text: 'Unter dem Buch liegt mein Schlüssel' }],
    }),
  });
  const read = async query => {
    const response = {
      setHeader() {},
      status(code) { assert.equal(code, 200); return this; },
      json(body) { return body; },
    };
    return handler({ method: 'GET', query }, response);
  };
  const body = await read({ track: id });
  assert.deepEqual(await read({ key }), body);
  assert.equal(body.timingStatus, 'estimated');
  assert.equal(body.recordingSha256, sha256);
  assert.match(body.lyrics, /Dann greife ich in meine Jacke/);
  assert.doesNotMatch(body.lyrics, /Unter dem Buch liegt mein Schlüssel/);
  assert.equal(body.cues.length, 34);
  assert.equal(body.cues[0].start, 12.64);
  assert.ok(body.cues.at(-1).end < 137.64);
  assert.ok(body.cues.every((cue, i) => cue.start < cue.end &&
    (i === 0 || body.cues[i - 1].end <= cue.start)));
  assert.deepEqual(body.cues.map(cue => cue.text), body.englishTranslation.lines.map(line => line.de));
});
