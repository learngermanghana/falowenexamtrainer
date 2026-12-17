import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../../', import.meta.url));
test('public catalogue publishes only German A1–C2 and removes old French output', () => {
  execFileSync(process.execPath, ['web/scripts/generate-public-course-catalogue-safe.mjs'], { cwd: root });
  const catalogue = JSON.parse(readFileSync(root + 'web/public/course-catalogue.json', 'utf8'));
  assert.equal(catalogue.courses.length, 6);
  assert.deepEqual(catalogue.courses.map(course => course.slug), ['german-a1', 'german-a2', 'german-b1', 'german-b2', 'german-c1', 'german-c2']);
  assert.ok(catalogue.courses.every(course => course.language === 'German'));
  assert.equal(existsSync(root + 'web/public/courses/french-a1.html'), false);
  for (const file of ['courses/index.html', 'sitemap-courses.xml', 'falowen-course-schedules.md']) {
    assert.doesNotMatch(readFileSync(root + 'web/public/' + file, 'utf8'), /French|french-a1|program=french/);
  }
  assert.ok(existsSync(root + 'web/src/data/frenchCourseSchedule.js'));
});
test('homepage serves current HTML and cannot offer French signup', () => {
  const config = JSON.parse(readFileSync(root + 'vercel.json', 'utf8'));
  const homepage = config.routes.find(route => route.src === '/' && !route.has);
  assert.equal(homepage.dest, '/falowen-home.html');
  assert.equal(config.routes.find(route => route.src === '/signup/?').dest, '/index.html');
  const homeGenerator = readFileSync(root + 'web/scripts/generate-falowen-home-html.mjs', 'utf8');
  assert.match(homeGenerator, /href="\/signup"/);
  assert.doesNotMatch(homeGenerator, /program=french|French signup/);
  assert.match(homepage.headers['Cache-Control'], /no-store/);
  const landing = readFileSync(root + 'web/src/components/LandingPageSimple.js', 'utf8');
  assert.doesNotMatch(landing, /copy\.french|handleProgramChange\("french"\)|German A1–C2 and French/);
  // Signup now allows German or Swahili through Falowen's unified registration.
  // A former French signup must not be presented as an active program.
  assert.match(landing, /const signup = \(\) => onSignUp\?\.\(\);/);
  assert.doesNotMatch(landing, /program=french|program:\s*["']french["']/);
});
