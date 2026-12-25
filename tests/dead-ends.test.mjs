// 막다른 길 없애기: 그림 찾기 차례, 모양 이름, 장에 놓은 파일의 안내, 여는 화면의 파수꾼.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {searchArt, loadArt} from '../src/art.js';
import {newRecord, migrateRecord, ratioName, presetOf} from '../app/designs.js';
import {sortDropped, dropAdvice, dropSpot} from '../app/slide-drop.js';

test('그림 찾기: 찾는 말과 똑같은 이름이 먼저 나온다', async () => {
  if (typeof loadArt === 'function') await loadArt();
  const names = searchArt('나무').map(a => a.name);
  assert.ok(names.length > 3);
  assert.equal(names[0], '나무');
  const exact = names.filter(n => n === '나무').length;
  assert.ok(names.slice(0, exact).every(n => n === '나무'), '같은 이름은 모두 앞에 모인다');
  assert.deepEqual(searchArt('없는그림이름zz'), []);
});

test('내 그림의 모양 이름: 크기를 바꿨다 되돌려 이름표가 7.2:9 처럼 적혀도 모양 이름을 보여 준다', () => {
  const record = {...newRecord('4:5'), ratio: '7.2:9', size: {width: 7.2, height: 9, unit: 'px'}};
  assert.equal(ratioName(record), ratioName(newRecord('4:5')));
  assert.notEqual(ratioName(record), '원본 비율');
  assert.equal(ratioName(migrateRecord({...newRecord('16:9'), size: {width: 1920, height: 1080, unit: 'px'}})), ratioName(newRecord('16:9')));
  assert.ok(!presetOf(1.2345));
  // PPT 는 원본 크기를 지킨 것이므로 예전처럼 적는다
  assert.equal(ratioName({...record, source: {kind: 'pptx'}}), '원본 비율');
});

test('장에 놓은 파일: 그림만 받고, 그림이 아닌 파일은 어디에서 여는지 알려 준다', () => {
  const f = (name, type = '') => ({name, type});
  const {images, others} = sortDropped([f('a.png', 'image/png'), f('사진.HEIC'), f('b.pptx'), f('c.txt', 'text/plain')]);
  assert.deepEqual(images.map(v => v.name), ['a.png', '사진.HEIC']);
  assert.deepEqual(others.map(v => v.name), ['b.pptx', 'c.txt']);
  assert.equal(dropAdvice([]), '');
  assert.match(dropAdvice([f('b.pptx')]), /그림 파일\(PNG · JPG\)만.*내 그림 화면/);
  assert.match(dropAdvice([f('c.mp4', 'video/mp4')]), /자료 칸/);
  assert.match(dropAdvice(others, {images: 2}), /^그림만 넣었어요\. 2개는/);
  assert.doesNotMatch(dropAdvice([f('b.pptx')], {embed: true}), /내 그림 화면/, '다른 앱 안에서는 첫 화면이 없다');
  const box = {left: 100, top: 50, width: 400, height: 200};
  assert.deepEqual(dropSpot(300, 100, box), {x: 50, y: 25});
  assert.equal(dropSpot(99, 100, box), null);
  assert.equal(dropSpot(300, 100, {left: 0, top: 0, width: 0, height: 0}), null);
});

test('여는 화면의 파수꾼은 시작 스크립트보다 먼저 있는 보통 스크립트이고, 여는 화면을 걷기 전에 확인한다', () => {
  const html = readFileSync(new URL('../app/index.html', import.meta.url), 'utf8');
  const watch = html.indexOf('window.onbaBoot ='), start = html.indexOf('<script type="module">');
  assert.ok(watch > 0 && watch < start);
  assert.equal(html.lastIndexOf('<script>', watch) > html.lastIndexOf('</script>', watch), true);
  assert.match(html, /const lift = \(\) => \{ if \(boot\.failed\(\)\) return;/);
  assert.match(html, /다시 시도/);
});
