import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const coursePricing = createRequire(import.meta.url)('../functions/functionz/coursePricing.js');

async function loadCatalogue(config = null, extra = []) {
  const source = fs.readFileSync(new URL('../functions/functionz/routes/publicClasses.js', import.meta.url), 'utf8');
  const module = { exports: {} };
  const common = { startDate: '2099-01-01', levelId: 'A1', generationStatus: 'complete' };
  const docs = [
    ['german', common],
    ['swahili', { ...common, language: 'Swahili', tuitionGhs: 1250 }],
    ['unpriced', { ...common, language: 'Swahili' }],
    ['institutional', { ...common, language: 'Swahili', institutionId: 'university-hamburg', publicVisible: true, registrationOpen: true }],
    ['invited', { ...common, language: 'Swahili', invitationOnly: true }],
    ['hidden', { ...common, language: 'Swahili', publicVisible: false }],
    ['closed', { ...common, language: 'Swahili', registrationOpen: false }],
    ['draft', { ...common, language: 'Swahili', status: 'draft' }],
    ['incomplete', { ...common, language: 'Swahili', generationStatus: 'failed' }],
    ...extra,
  ].map(([id, data]) => ({ id, data: () => ({ slug: id, ...data }) }));
  vm.runInNewContext(source, {
    module, console, URLSearchParams,
    require(name) {
      if (name === '../coursePricing') return coursePricing;
      assert.equal(name, 'firebase-admin');
      return { firestore: () => ({
        collection(collectionName) {
          if (collectionName === 'classes') return { get: async () => ({ docs }) };
          assert.equal(collectionName, 'coursePricing');
          return { doc(id) {
            assert.equal(id, 'current');
            return { get: async () => ({ exists: Boolean(config), data: () => config }) };
          } };
        },
      }) };
    },
  });
  let result;
  const res = {
    setHeader() {},
    status(code) {
      assert.equal(code, 200);
      return this;
    },
    json(value) {
      result = JSON.parse(JSON.stringify(value));
    },
  };
  await module.exports.publicClassesHandler({ method: 'GET' }, res);
  return result;
}

test('publishes open Swahili classes separately from the German registration catalogue', async () => {
  const result = await loadCatalogue();
  assert.deepEqual(result.classes.map(course => course.id), ['german']);
  assert.deepEqual(result.swahiliClasses.map(course => course.id), ['swahili', 'unpriced']);
  const [published, unpriced] = result.swahiliClasses;
  assert.equal(published.classUrl, '/classes/#swahili');
  assert.equal(published.tuitionGhs, 3000);
  assert.equal(published.totalSessions, 0);
  assert.equal(published.scheduleUrl, '');
  assert.deepEqual(published.highlights, []);
  assert.equal(unpriced.tuitionGhs, 3000);
});

test('publishes the active managed price without exposing private classes', async () => {
  const now = Date.now();
  const config = coursePricing.buildPricing({
    prices: { german: { A1: 3000 }, swahili: { A1: 2500 } },
    promotion: {
      enabled: true, percent: 30,
      startsAt: new Date(now - 60000).toISOString(),
      endsAt: new Date(now + 60000).toISOString(),
    },
  });
  const result = await loadCatalogue(config);
  assert.deepEqual(result.classes.map(course => course.id), ['german']);
  assert.equal(result.classes[0].tuitionGhs, 2100);
  assert.equal(result.classes[0].coursePrice.percent, 30);
  assert.deepEqual(result.swahiliClasses.map(course => course.id), ['swahili', 'unpriced']);
  assert.equal(result.swahiliClasses[0].tuitionGhs, 1750);
  assert.equal(result.swahiliClasses[0].coursePrice.original, 2500);
});

test('the catalogue distinguishes B2 self-study from a live class at the same level', async () => {
  const now = Date.now();
  const cfg = coursePricing.buildPricing({
    prices: { german: { B2: 3000 } },
    promotion: { percent: 30, enabled: true, startsAt: new Date(now-60000).toISOString(), endsAt: new Date(now+60000).toISOString() },
  });
  const common = { levelId: 'B2', startDate: '2099-01-01' };
  const result = await loadCatalogue(cfg, [
    ['b2-self', { ...common, name: 'B2 Munich Klasse' }],
    ['b2-live', { ...common, name: 'B2 Live Klasse' }],
  ]);
  const self = result.classes.find(row => row.id === 'b2-self');
  const live = result.classes.find(row => row.id === 'b2-live');
  assert.equal(self.tuitionGhs, 2000);
  assert.equal(self.coursePrice.percent, 0);
  assert.equal(self.isSelfLearning, true);
  assert.equal(live.tuitionGhs, 2100);
  assert.equal(live.coursePrice.percent, 30);
  assert.equal(live.isSelfLearning, undefined);
});
