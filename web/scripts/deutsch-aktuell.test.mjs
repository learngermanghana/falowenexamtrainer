import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { test } from 'node:test';

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const html = read('../public/deutsch-aktuell/index.html');
const script = read('../public/deutsch-aktuell/player.js');
const playlist = 'https://www.youtube.com/playlist?list=PLCHPcXwsj8rk';

test('public route resolves to static HTML with a direct YouTube fallback', () => {
  const { routes } = JSON.parse(read('../../vercel.json'));
  const route = routes.find(({ src }) => src === '/deutsch-aktuell/?');
  assert.equal(route.dest, '/deutsch-aktuell/index.html');
  assert.ok(html.includes('href="https://www.falowen.app/deutsch-aktuell"'));
  assert.ok(html.includes(playlist));
  assert.ok(!html.includes('<iframe'));
  assert.ok(read('../public/sitemap.xml').includes('<loc>https://www.falowen.app/deutsch-aktuell</loc>'));
  assert.ok(read('../public/videos/index.html').includes('href="/deutsch-aktuell"'));
});

test('only activation loads the matching YouTube playlist; modifier clicks keep the link', () => {
  let handler;
  let embedded;
  const frame = { focus() {} };
  const link = { href: playlist, addEventListener(event, fn) {
    assert.equal(event, 'click');
    handler = fn;
  } };
  const player = { replaceChildren(value) { embedded = value; } };
  const document = {
    getElementById: (id) => id === 'load-player' ? link : player,
    createElement: (tag) => {
      assert.equal(tag, 'iframe');
      return frame;
    },
  };
  runInNewContext(script, { document, URL });
  assert.equal(embedded, undefined);
  handler({ button: 0, ctrlKey: true, preventDefault: assert.fail });
  assert.equal(embedded, undefined);
  let prevented = false;
  handler({ button: 0, preventDefault() { prevented = true; } });
  assert.ok(prevented);
  assert.equal(embedded, frame);
  assert.equal(new URL(frame.src).origin, 'https://www.youtube-nocookie.com');
  assert.equal(new URL(frame.src).searchParams.get('list'), new URL(playlist).searchParams.get('list'));
  assert.ok(frame.title);
});

test('the public Help page and discovery sources document the same no-login route', () => {
  const nav = JSON.parse(read('../public/falowen-navigation.json'));
  const entry = nav.navigation.find(({ id }) => id === 'deutsch-aktuell');
  assert.equal(entry.route, '/deutsch-aktuell');
  assert.equal(entry.requiresLogin, false);
  for (const file of ['falowen-help.md', 'llms.txt']) {
    assert.ok(read('../public/' + file).includes('https://www.falowen.app/deutsch-aktuell'), file);
  }
  assert.ok(read('../public/help.html').includes('href="/deutsch-aktuell"'));
});
