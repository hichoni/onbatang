// 학교 로고는 장마다 같은 그림이 들어간다. 움직임 다듬기, AI 새 장, 여러 파트 자료의 크기 검사가 로고를 본문 사진으로 다루지 않는지 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {migrateRecord, partFits, recordWeight} from '../app/designs.js';
import {placeLogo} from '../app/school-logo.js';
import {rolesOf, editContext} from '../app/ai-edits.js';
import {polishMotion} from '../app/motion-polish.js';
import {insertAiPages} from '../app/ai-insert.js';

const aspect = 16 / 9, png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF1sAAAAASUVORK5CYII=';
const logo = size => ({url: `data:image/png;base64,${'A'.repeat(size)}`, ratio: 1});
const title = id => ({id, t: 'text', text: '우리 반 소식', x: 40, y: 12, w: 60, size: 6});
const photo = id => ({id, t: 'image', url: png, alt: '운동장', layout: 'slide', x: 60, y: 60, w: 70, h: 66});
const slide = (id, items) => migrateRecord({id: 'dlogotest001', ratio: '16:9', slides: [{id, bg: '#ffffff', items}]}).slides[0];
const branded = (page, size = 400) => placeLogo([page], logo(size), {corner: 'tr', aspect}).slides[0];

test('로고는 본문 사진과 다른 역할이고, AI에게는 전처럼 사진으로 알린다', () => {
  const page = branded(slide('plogotest001', [title('elogotitle1'), photo('elogophoto1')]));
  assert.deepEqual(rolesOf(page), ['title', 'photo', 'logo']);
  assert.ok(!JSON.stringify(editContext([page], 0, {aspect})).includes('"role":"logo"'));
});

test('로고가 있어도 움직임 다듬기는 한 장뿐인 큰 사진을 커지게 한다', () => {
  const plain = slide('plogotest002', [title('elogotitle2'), photo('elogophoto2')]);
  for (const page of [plain, branded(plain)]) assert.ok(JSON.stringify(polishMotion([page], editContext([page], 0, {aspect}))).includes('"zoom"'));
});

test('저장했다 다시 연 장은 속성의 차례만 달라져도 AI가 만든 장을 넣을 수 있고, 값이 바뀌면 막는다', () => {
  const turned = value => Array.isArray(value) ? value.map(turned) : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).reverse().map(([k, v]) => [k, turned(v)])) : value;
  const base = [branded(slide('plogotest005', [title('elogotitle5')]))], made = [slide('plogotest006', [title('elogotitle6')])];
  assert.equal(insertAiPages(turned(base), base, 0, made).slides.length, 2);
  const changed = structuredClone(base); changed[0].items[0].text = '고친 제목';
  assert.throws(() => insertAiPages(changed, base, 0, made), /바뀌었어요/);
});

test('여러 파트 자료는 로고를 장마다 센 크기로 저장할 수 있는지 미리 안다', () => {
  const document = migrateRecord({id: 'dlogotest002', ratio: '16:9', slides: Array.from({length: 20}, (_, i) => slide(`plogopage${100 + i}`, [title(`elogotitle${100 + i}`)]))});
  const made = size => ({...document, slides: placeLogo(document.slides, logo(size), {corner: 'tr', aspect}).slides});
  assert.deepEqual([partFits(document), partFits(made(30000)), partFits(made(60000))], [true, true, false]);
  assert.ok(recordWeight(migrateRecord(made(60000))) < 100000, '로고는 내 사진 칸의 것까지 한 번만 센다');
});
