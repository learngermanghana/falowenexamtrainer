const { test } = require('node:test');
const assert = require('node:assert/strict');
const catalog = require('../web/public/music/catalog.json');
const { createLyricsHandler } = require('../server/musicLyrics.cjs');
const key = 'music/a1/day-09/Mein Bester Freund.mp3';
const id = 'r2-a1-day-09-b64_TWVpbiBCZXN0ZXIgRnJldW5kLm1wMw';
test('A1 Day 9 uses the new recording and untimed, exact-key reference lyrics', async () => {
  const rows = catalog.tracks.filter(row => row.level === 'A1' && row.day === 9);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].objectKey, key);
  assert.equal(rows[0].id, id);
  const handler = createLyricsHandler({
    env: { R2_ACCOUNT_ID: 'a'.repeat(32), R2_ACCESS_KEY_ID: 'test',
      R2_SECRET_ACCESS_KEY: 'test', R2_AUDIO_BUCKET: 'test-audio' },
    fetchImpl: async () => new Response(null, { status: 404 }),
  });
  const read = query => handler({ method: 'GET', query }, {
    setHeader() {}, status(code) { assert.equal(code, 200); return this; },
    json(body) { return body; },
  });
  const body = await read({ track: id });
  assert.deepEqual(await read({ key }), body);
  assert.equal(body.referenceOnly, true);
  assert.equal(body.timingStatus, 'missing');
  assert.equal(body.cues.length, 0);
  assert.match(body.lyrics, /Paul ist mein bester Freund/);
  assert.match(body.lyrics, /Ich brauche dich!/);
  assert.doesNotMatch(body.lyrics, /Im Garten steht ein Hund/);
  assert.equal(body.englishTranslation.lines.length, 28);
});
