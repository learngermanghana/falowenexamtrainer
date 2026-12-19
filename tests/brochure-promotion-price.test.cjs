const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync(require('node:path').join(__dirname, '../web/public/classes/class-figma-brochure-detail.js'), 'utf8');
function boot(pathname, search) {
  const all = [];
  function createElement(tagName) {
    const e = {tagName, children: [], hidden: false, dataset: {}, style: {removeProperty(){}}, classList: {toggle(){},add(){}},
      appendChild(c){this.children.push(c);}, insertBefore(c){this.children.push(c);},setAttribute(){}, removeAttribute(){}, querySelector(){return null;}};
    all.push(e); return e;
  }
  const body = createElement('body'); const page = createElement('main');
  const document = { body, createElement, readyState:'loading', querySelector:() => page, getElementById: id => all.find(e => e.id === id) };
  const events = {};
  const window = {location:{pathname, search, origin:'https://www.falowen.app'}, addEventListener:(key, cb) => {events[key] = cb;} };
  vm.runInNewContext(source, { document, window, URLSearchParams, URL });
  return { document, all, emit(course) {events['falowen:brochure-rendered']?.({detail:{course}});} };
}
const promo = { level:'A1', title:'A1 Cologne Klasse', tuitionGhs:2700, coursePrice:{ original:3000, percent:10, total:2700, endsAt:'2027-01-02T21:09:00Z' } };
function parts(view) {return {price:view.document.getElementById('figmaBrochurePrice'), rows:view.all.filter(e => e.className?.startsWith('figma-brochure-promotion'))};}
test('A1 Cologne query-link shows regular fee, current price, discount and Ghana deadline', () => {
  const view = boot('/classes/', '?class=a1-cologne-klasse&open=1'); view.emit(promo);
  const {price,rows}=parts(view); assert.equal(price.textContent,'GHS 2,700');
  assert.equal(rows[0].hidden,false); assert.equal(rows[0].textContent,'Regular fee: ');
  assert.equal(rows[0].children[0].tagName,'s'); assert.equal(rows[0].children[0].textContent,'GHS 3,000');
  assert.equal(rows[1].hidden,false);
  assert.match(rows[1].textContent,/10% off · Offer ends.*2.*Jan.*2027.*9:09.*pm.*Ghana time/i);
});
test('canonical path clears promo details when regular or excluded course renders', () => {
  const view = boot('/classes/a1-cologne-klasse',''); view.emit(promo);
  view.emit({...promo, tuitionGhs:3000, coursePrice:{ original:3000, total:3000, percent:0 }});
  const {price,rows}=parts(view); assert.equal(price.textContent,'GHS 3,000');
  assert.ok(rows.every(e => e.hidden)); assert.equal(rows[1].textContent,'');
  view.emit({level:'B2', availability:'always', tuitionGhs:2000}); assert.equal(price.textContent,'GHS 2,000');
  assert.ok(rows.every(e => e.hidden));
});
test('missing deadline does not display an invalid date, and catalogue is unchanged', () => {
  const view = boot('/classes/', '?open=1'); view.emit({...promo,coursePrice:{...promo.coursePrice,endsAt:undefined}});
  assert.equal(parts(view).rows[1].textContent,'10% off');
  const catalogue = boot('/classes/', ''); catalogue.emit(promo);
  assert.equal(parts(catalogue).price,undefined);
});
