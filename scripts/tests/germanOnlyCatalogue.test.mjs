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
  assert.equal(homepage.dest, '/index.html');
  assert.match(homepage.headers['Cache-Control'], /no-store/);
  const landing = readFileSync(root + 'web/src/components/LandingPageSimple.js', 'utf8');
  assert.doesNotMatch(landing, /copy\.french|handleProgramChange\("french"\)|German A1–C2 and French/);
  // Signup now allows German or Swahili through Falowen's unified registration.
  // A former French signup must not be presented as an active program.
  assert.match(landing, /const signup = \(\) => onSignUp\?\.\(\);/);
  assert.doesNotMatch(landing, /program=french|program:\s*["']french["']/);
});

test('course discovery preserves the curriculum and exposes only public programme metadata', () => {
  execFileSync(process.execPath, ['web/scripts/generate-public-course-catalogue-safe.mjs'], { cwd: root });
  const read = file => readFileSync(root + 'web/public/courses/' + file, 'utf8');
  const home = read('index.html');
  for (const slug of ['healthcare','hospitality','it','engineering','business','logistics','ausbildung']) {
    assert.ok(home.includes('/courses/professional/'+slug));
    const detail = read('professional-'+slug+'.html');
    assert.ok(detail.includes('https://www.falowen.app/courses/professional/'+slug));
    assert.ok(detail.includes('/campus/professional'));
    assert.doesNotMatch(detail, /\/campus\/professional\/preview\//);
  }
  assert.ok(home.includes('/courses/swahili'));
  assert.ok(home.includes('/courses/german-a1.html'));
  assert.ok(home.includes('/classes/'));
  assert.ok(home.includes('id="course-search"'));
  assert.ok(read('swahili.html').includes('/swahili'));
  const config = JSON.parse(readFileSync(root+'vercel.json','utf8'));
  assert.ok(config.routes.some(r=>r.src==='/courses/'&&r.dest==='/courses/index.html'));
  const sitemap=readFileSync(root+'web/public/sitemap-courses.xml','utf8');
  assert.ok(sitemap.includes('/courses/professional/ausbildung'));
});

test('course finder and public professional information are generated', () => {
 execFileSync(process.execPath, ['web/scripts/generate-public-course-catalogue-safe.mjs'], {cwd:root});
 const read=file=>readFileSync(root+'web/public/courses/'+file,'utf8');
 assert.ok(read('find-your-course.html').includes('id="course-quiz"'));
 assert.ok(read('index.html').includes('/courses/find-your-course'));
 assert.ok(read('professional-it.html').includes('Interest registration only'));
 assert.ok(read('professional-it.html').includes('avm_9EcTDiA'));
 assert.ok(read('professional-healthcare.html').includes('Check current enrolment availability'));
 assert.ok(read('german-a1.html').includes('Is this level right for you?'));
});

test('class discovery reuses public brochure data and filters without another request', () => {
 const classes=readFileSync(root+'web/public/classes/class-figma-landing.js','utf8');
 assert.ok(classes.includes('FalowenClassBrochureData'));
 assert.ok(classes.includes('Learning format'));
 assert.ok(classes.includes('catalogSource!=="firestore"'));
 assert.ok(classes.includes('View curriculum'));
});
