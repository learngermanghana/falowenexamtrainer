const test = require('node:test');
const assert = require('node:assert/strict');
const catalog = require('../web/public/music/swahili-catalog.json');
const lyrics = require('../web/public/music/approved-recording-lyrics.json');
const translations = require('../web/public/music/english-translations.json');
const stories = require('../web/public/music/song-stories.json');
const { withEnglishTranslation } = require('../server/musicLyrics.cjs');

test('every published Swahili song has a matching English translation and bilingual description', () => {
  for (const track of catalog.tracks) {
    const pack = lyrics.recordings.find(row => row.objectKey === track.objectKey);
    assert.ok(pack, track.id + ' needs published lyrics');
    const enriched = withEnglishTranslation({...pack});
    const sung = pack.lyrics.split(/\r?\n/).map(line => line.trim())
      .filter(line => line && !/^\[.*\]$/.test(line));
    assert.equal(enriched.englishTranslation?.lines.length, sung.length, track.id);
    assert.ok(enriched.englishTranslation.lines.every((line, index) =>
      line.de === sung[index] && line.en.trim()), track.id);
    const story = stories.byObjectKey[track.objectKey];
    for (const field of ['storyDe', 'storyEn', 'focusDe', 'focusEn'])
      assert.ok(story?.[field]?.trim(), track.id + ' missing ' + field);
    assert.ok(translations.recordings.some(row => row.objectKey === track.objectKey));
  }
});

test('Day 12 practice is served only with the matching public song lyrics', async () => {
  const { createLyricsHandler } = require('../server/musicLyrics.cjs');
  const handler = createLyricsHandler({ env: {} });
  async function request(query) {
    const res = {
      setHeader() {},
      status(code) { this.code = code; return this; },
      json(body) { return { code: this.code, body }; },
    };
    return handler({ method: 'GET', query }, res);
  }
  const track = catalog.tracks.find(row => row.id === 'swahili-a1-day-12');
  for (const query of [{ track: track.id }, { key: track.objectKey }]) {
    const { code, body } = await request(query);
    assert.equal(code, 200);
    assert.equal(body.objectKey, track.objectKey);
    assert.match(body.lyrics, /Nina miadi Alhamisi/);
    assert.equal(body.timingStatus, 'estimated');
    assert.equal(body.cues.length, 63);
    assert.ok(body.cues.every((cue, index) => cue.end > cue.start &&
      (index === 0 || cue.start >= body.cues[index - 1].end)));
    assert.equal(body.practiceQuestions.length, 7);
    assert.match(body.practiceQuestions[5].answer, /Alhamisi, tarehe ishirini mwezi wa Agosti/);
  }
  const other = await request({ track: 'swahili-a1-day-11' });
  assert.equal(other.body.practiceQuestions, undefined);
  const horen = await request({ key: 'swahili/A1/day-12/day-12.mp3' });
  assert.equal(horen.code, 404);
});

test('Day 13 playback and timed lyrics use the exact public music key, separate from graded listening', async () => {
  const {createLyricsHandler} = require('../server/musicLyrics.cjs');
  const {swahiliMusicKey} = require('../server/swahiliMusic.cjs');
  const track = catalog.tracks.find(row => row.id === 'swahili-a1-day-13');
  assert.equal(track.objectKey, 'swahili/music/A1/day-13/Tunasoma Saa Pamoja.mp3.mpeg');
  assert.equal(swahiliMusicKey(track.id), track.objectKey);
  assert.equal(track.audioUrl, 'https://www.falowen.app/api/music?track=swahili-a1-day-13');
  const handler = createLyricsHandler({env:{}});
  async function request(query) {
    const res = {
      setHeader() {},
      status(code) { this.code = code; return this; },
      json(body) { return {code:this.code, body}; },
    };
    return handler({method:'GET', query}, res);
  }
  for (const query of [{track:track.id}, {key:track.objectKey}]) {
    const {code, body} = await request(query);
    assert.equal(code, 200);
    assert.equal(body.objectKey, track.objectKey);
    assert.equal(body.timingStatus, 'estimated');
    assert.deepEqual(body.cues.map(c => c.text), body.englishTranslation.lines.map(line => line.de));
    body.cues.forEach(({start, end}, i) => {
      assert.ok(start >= (body.cues[i - 1]?.end ?? 0) && start < end && end <= 213.48);
    });
    assert.match(body.lyrics, /Habari gani rafiki!/);
    assert.match(body.lyrics, /Saa nne na dakika kumi,/);
    assert.equal(body.lyrics.match(/^\[Chorus\]$/gm).length, 2);
    assert.equal(body.englishTranslation.lines.length, 66);
    assert.equal(body.practiceQuestions, undefined);
  }
  assert.equal((await request({key:'swahili/A1/day-13/day-13.mp3'})).code, 404);
});
