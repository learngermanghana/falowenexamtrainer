import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const html = read('../public/deutsch-aktuell/index.html');
const script = read('../public/deutsch-aktuell/player.js');
const first = 'https://www.youtube.com/watch?v=jEBb8HkKrEg';

test('public route resolves to static HTML with a direct YouTube fallback', () => {
  const { routes } = JSON.parse(read('../../vercel.json'));
  const route = routes.find(({ src }) => src === '/deutsch-aktuell/?');
  assert.equal(route.dest, '/deutsch-aktuell/index.html');
  assert.ok(html.includes('href="https://www.falowen.app/deutsch-aktuell"'));
  assert.ok(html.includes(first));
  assert.ok(!html.includes('<iframe'));
  assert.ok(read('../public/sitemap.xml').includes('<loc>https://www.falowen.app/deutsch-aktuell</loc>'));
  assert.ok(read('../public/videos/index.html').includes('href="/deutsch-aktuell"'));
});

for (const useLibrary of [true, false]) {
  test('title and YouTube playback match with catalogue available = ' + useLibrary, async () => {
    let handler;
    let embedded;
    const title = { textContent: 'First video' };
    const link = { href: first, querySelector: () => ({}), addEventListener: (_, fn) => { handler = fn; } };
    const player = { replaceChildren(frame) { embedded = frame; } };
    const document = {
      getElementById: id => ({ 'load-player': link, player, 'edition-title': title })[id],
      createElement: () => ({ focus() {} }),
    };
    const videos = [{ id: '00000000000', title: 'Grammar' }, { id: '11111111111', title: 'Deutsch Aktuell 2' }];
    const fetch = async () => ({ ok: useLibrary, json: () => ({ videos }) });
    runInNewContext(script, { document, URL, fetch });
    await new Promise(resolve => setImmediate(resolve));
    handler({ button: 0, ctrlKey: true, preventDefault: assert.fail });
    assert.equal(embedded, undefined);
    handler({ button: 0, preventDefault() {} });
    assert.equal(embedded.title, useLibrary ? 'Deutsch Aktuell 2' : 'First video');
    assert.equal(embedded.src, 'https://www.youtube-nocookie.com/embed/' +
      (useLibrary ? '11111111111' : 'jEBb8HkKrEg') + '?autoplay=1');
  });
}

test('news has no separate exercises or answer storage', () => {
  assert.doesNotMatch(html + script, /episodes\.json|lesson\.js|editions\.js|localStorage|sessionStorage|indexedDB|<form|<ol|quiz/i);
  assert.doesNotMatch(read('../src/components/GeneralHome.js'), /newsHeadline/);
  assert.doesNotMatch(read('../src/components/RevisionNotes.jsx'), /falowen:news/);
});
