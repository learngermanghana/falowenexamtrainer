const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createLyricsHandler } = require('../server/musicLyrics.cjs');
const catalog = require('../web/public/music/catalog.json');
const { lessons } = require('../web/public/music/learning.json');

const key = 'music/a2/day-13/Am Montag fange ich an.mp3';
const oldKey = 'music/a2/day-13/Bewerbungsgespräch.mp3';
const sha = '6ddaa70b021eb5dc28fce42e05844fce62aa5bba57004a56574870b07e580a6d';
const track = catalog.tracks.find(row => row.objectKey === key);

test('A2 Day 13 serves recording-bound bilingual timing to the workbook, slides and portal', async () => {
  assert.equal(track.assignmentKey, 'A2-5.13');
  assert.ok(track.coursebook && track.slides);
  const handler = createLyricsHandler({
    env: { R2_ACCOUNT_ID: 'a'.repeat(32), R2_ACCESS_KEY_ID: 'test',
      R2_SECRET_ACCESS_KEY: 'test', R2_AUDIO_BUCKET: 'test-audio' },
    fetchImpl: async () => Response.json({
      objectKey: key, lyrics: 'Old lyrics', cues: [{ text: 'Old lyrics', start: 1, end: 2 }],
    }),
  });
  const read = async query => {
    let status;
    return handler({ method: 'GET', query }, {
      setHeader() {},
      status(value) { status = value; return this; },
      json(body) { return { status, body }; },
    });
  };
  const result = await read({ track: track.id });
  assert.equal(result.status, 200);
  assert.deepEqual(await read({ key }), result);
  assert.equal((await read({ key: oldKey })).status, 404);

  const { body } = result;
  assert.equal(body.recordingSha256, sha);
  assert.equal(body.timingStatus, 'estimated');
  assert.equal(body.lyrics, lessons[track.id].lyrics);
  assert.equal(body.cues.length, 34);
  assert.deepEqual(body.cues.map(cue => cue.text), body.englishTranslation.lines.map(line => line.de));
  assert.ok(body.cues.every((cue, index) => cue.start < cue.end && cue.end <= 199.224 &&
    (index === 0 || body.cues[index - 1].end <= cue.start)));
  assert.equal(body.cues.filter(cue => cue.text === 'Ich bin pünktlich, ich bin bereit,').length, 4);
  assert.ok(!body.cues.some(cue => cue.start <= 130 && cue.end > 130), 'leave the interlude clear');
});
