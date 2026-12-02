const { test } = require('node:test');
const assert = require('node:assert/strict');
const catalog = require('../web/public/music/catalog.json');
const { createLyricsHandler } = require('../server/musicLyrics.cjs');
const key = 'music/a1/day-09/Mein Bester Freund.mp3';
const id = 'r2-a1-day-09-b64_TWVpbiBCZXN0ZXIgRnJldW5kLm1wMw';
test('A1 Day 9 uses the new recording and exact-key reference lyrics with estimated cues', async () => {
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
  assert.equal(body.timingStatus, 'estimated');
  assert.equal(body.cues.length, 28);
  assert.match(body.recordingSha256, /^[a-f0-9]{64}$/);
  assert.deepEqual(body.cues.map(cue => cue.text), body.englishTranslation.lines.map(line => line.de));
  assert.ok(body.cues.every((cue, index) => cue.start < cue.end &&
    (!index || body.cues[index - 1].end <= cue.start)));
  const { activeLyricIndex } = await import('../web/public/music/lyrics-timing.js');
  assert.equal(activeLyricIndex(body.cues, 0), -1);
  assert.equal(activeLyricIndex(body.cues, 13), 0);
  assert.equal(activeLyricIndex(body.cues, 44.5), 9);
  assert.equal(activeLyricIndex(body.cues, 60), 17);
  assert.equal(activeLyricIndex(body.cues, 100), -1);
  assert.match(body.lyrics, /\[Outro\]$/);
  assert.match(body.lyrics, /Paul ist mein bester Freund/);
  assert.match(body.lyrics, /Ich brauche dich!/);
  assert.doesNotMatch(body.lyrics, /Im Garten steht ein Hund/);
  assert.equal(body.englishTranslation.lines.length, 28);
});

test('the Day 9 grammar animation colors complete phrases and preserves punctuation', async () => {
  const { friendGrammarParts } = await import('../web/public/music/friend-grammar.js');
  assert.deepEqual(friendGrammarParts('Er wird ein guter Koch.'), [
    {text:'Er '}, {role:'verb',text:'wird'}, {text:' '},
    {role:'nominative',text:'ein guter Koch'}, {text:'.'},
  ]);
  assert.deepEqual(friendGrammarParts('Ich treffe meinen Freund.').filter(part => part.role), [
    {role:'verb',text:'treffe'}, {role:'accusative',text:'meinen Freund'},
  ]);
});
