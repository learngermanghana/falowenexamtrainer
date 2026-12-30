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

test('edition 01 scores attempts independently and transfers only selected vocabulary', () => {
  const stored = new Map();
  const nodes = {};
  const node = key => nodes[key] ||= { dataset: {}, focus() {} };
  const groups = [...html.matchAll(/<fieldset data-key="(.)">/g)].map(([,key],i) => ({
    dataset:{key}, querySelector: sel => node(sel+i),
  }));
  assert.equal(groups.length,3);
  node('edition-title').textContent = '30.12.2026';
  node('load-player').dataset.video = 'jEBb8HkKrEg';
  node('quiz').querySelectorAll = () => groups;
  node('quiz').querySelector = node;
  node('words').querySelectorAll = () => [{nextElementSibling:{innerText:'der Mindestlohn'}}];
  runInNewContext(read('../public/deutsch-aktuell/lesson.js'), {
    document:{getElementById:node, querySelector:node}, location:{hash:''},
    localStorage:{getItem:key=>stored.get(key),setItem:(key,value)=>stored.set(key,value)},
  });
  for (const [answers,score] of [['aaa',1],['bab',3],['aba',0]]) {
    groups.forEach((group,i)=>{node(':checked'+i).value=answers[i];});
    node('quiz').onsubmit({preventDefault(){}});
    assert.equal(node('score').textContent,score+' von 3 richtig');
    assert.ok(groups.every(group=>group.disabled));
    node('quiz').onreset();
    assert.ok(groups.every(group=>!group.disabled));
  }
  assert.match(node('progress').textContent,/3\/3 · Übungsserie: 1 Tag$/);
  node('words').onchange();
  node('prepare').onclick();
  assert.equal(stored.get('falowen:news:selection'),'Deutsch Aktuell · 30.12.2026\n\nder Mindestlohn');
  assert.ok(read('../src/components/RevisionNotes.jsx').includes('falowen:news:selection'));
  assert.ok(read('../src/components/GeneralHome.js').includes('href="/deutsch-aktuell"'));
});

test('German Home shows one news card, with only the current episode metadata', async () => {
  const { headline } = await import('../../scripts/newsEpisodes.mjs');
  const home = read('../src/components/GeneralHome.js');
  assert.match(home, /!isSwahili && \(\s*<HomeNews \/>/);
  assert.equal(home.match(/<HomeNews \/>/g)?.length, 1);
  assert.doesNotMatch(home, /falowen-home-companion|chatgpt\.com\/plugins/);
  assert.match(home, /newsHeadline\.id/);
  assert.match(home, /newsHeadline\.title/);
  const editions = JSON.parse(read('../public/deutsch-aktuell/episodes.json'));
  assert.deepEqual(JSON.parse(read('../src/data/newsHeadline.json')),headline(editions));
  const next = {id:'abcde123456',title:'Neue Ausgabe',published:'2027-01-01'};
  assert.deepEqual(headline([{...next,transcript:'Not bundled'},headline([])]), next);
});
