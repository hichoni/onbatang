// 새 학기 묶음이 함께 쓰는 값: 명단에서 넣은 글의 표시(who), QR 조각의 주소와 색(qr · qc), 카드 틀의 크기.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanDesign, cleanItem, freeSpot } from '../src/model.js';
import { cleanQrText, hasNames, nameTexts, QR_LIMIT } from '../src/document.js';
import { CARD_RATIOS, cardPaper, copySlide, isBanner, migrateRecord, newRecord, ratioOf, slideExtra, ASPECT_MIN, ASPECT_MAX } from '../app/designs.js';

import { fillCells, insertRows, mergeCells, rangeText } from '../src/table.js';

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const qr = { id: 'qr0000001', t: 'image', x: 50, y: 50, w: 20, h: 20, url: PNG, qr: 'https://example.com/a?b=가', qc: '#1F3A8A', alt: 'QR 코드' };

const named = (text, who) => ({ t: 'text', x: 50, y: 50, w: 50, size: 8, text, who });
const grid = (...texts) => ({ t: 'table', x: 50, y: 50, w: 80, h: 40, size: 4, cols: texts.map(() => 1), rows: [1], cells: texts });
test('명단에서 넣은 글의 표시는 글상자와 칸에 있어서 저장, 복제, 지우기를 따라간다', () => {
  assert.equal(cleanItem(named('박지우', true)).who, true);
  for (const it of [named('박지우', 1), named('박지우'), named(' ', true)]) assert.equal('who' in (cleanItem(it, { keepSpaces: true }) || {}), false);
  const record = { ...newRecord('210:297', 1), slides: [{ bg: '#ffffff', items: [named('안내'), named('박지우', true)] }, { bg: '#ffffff', items: [named('안내')] }] };
  const kept = migrateRecord(JSON.parse(JSON.stringify(record)));
  assert.deepEqual(kept.slides.map(hasNames), [true, false]);
  const [slides, at] = copySlide(kept.slides, 0);
  assert.equal(slides.length, 3); assert.deepEqual(nameTexts(slides[at]), ['박지우']);
  assert.equal(hasNames({ ...slides[at], items: slides[at].items.slice(0, 1) }), false, '이름만 지운 장');
  for (const odd of [null, {}, { items: 3 }, { items: [null, {}] }]) assert.equal(hasNames(odd), false);
});
test('이름이 든 칸을 복사하거나 합쳐도 표시가 따라가고, 줄을 더한 칸에는 생기지 않는다', () => {
  const t = cleanItem(grid({ text: '모둠' }, { text: '박지우', who: true }, { text: '이솔', seat: 1 })), slide = (table) => ({ items: [cleanItem(table)] });
  assert.deepEqual(nameTexts(slide(t)), ['박지우', '이솔']);
  assert.deepEqual(nameTexts(slide(insertRows(t, 1, 1, 0))), ['박지우', '이솔']);
  assert.deepEqual(nameTexts(slide(mergeCells(t, { r1: 0, c1: 0, r2: 0, c2: 1 }))), ['모둠\n박지우', '이솔']);
  assert.equal((rangeText(t, { r1: 0, c1: 0, r2: 0, c2: 2 }).html.match(/data-names/g) || []).length, 2);
  const filled = fillCells(cleanItem(grid({ text: '가' }, { text: '나' })), 0, 0, { R: 1, C: 2, cells: [{ text: '박지우', who: true }, { text: '모둠' }] });
  assert.deepEqual(nameTexts(slide(filled)), ['박지우']);
  assert.deepEqual(nameTexts(slide({ ...t, cells: t.cells.map(({ text, ...c }) => c) })), [], '글을 지운 칸');
});

test('QR 조각은 사진이면서 주소와 색을 함께 지닌다', () => {
  const item = cleanItem(qr);
  assert.equal(item.t, 'image');
  assert.equal(item.qr, qr.qr);
  assert.equal(item.qc, '#1f3a8a');
  const record = { ...newRecord('210:297', 1), slides: [{ bg: '#ffffff', items: [qr] }] };
  const [saved] = migrateRecord(JSON.parse(JSON.stringify(record))).slides[0].items;
  assert.equal(saved.qr, qr.qr);
  assert.equal(saved.qc.toLowerCase(), '#1f3a8a');
  // 주소가 없는 사진에는 아무것도 더하지 않는다
  assert.deepEqual(['qr', 'qc'].filter((k) => k in cleanItem({ ...qr, qr: '', qc: '#1f3a8a' })), []);
  assert.equal('qc' in cleanItem({ ...qr, qc: 'red' }), false);
});

test('QR 에 담는 글: 제어 글자를 빼고 길이를 지킨다', () => {
  assert.equal(cleanQrText('  https://example.com\n '), 'https://example.com');
  assert.equal(cleanQrText('가\u0000나'), '가 나');
  assert.equal(cleanQrText('a'.repeat(QR_LIMIT + 9)).length, QR_LIMIT);
  assert.deepEqual([cleanQrText(null), cleanQrText(3), cleanQrText('   ')], ['', '', '']);
});

test('카드 틀의 비율은 mm 그대로이고, 현수막으로 잘못 보지 않는다', () => {
  for (const id of CARD_RATIOS) {
    const [w, h] = id.split(':').map(Number), { aspect } = ratioOf(id);
    assert.ok(Math.abs(aspect - w / h) < 1e-9, id);
    assert.ok(aspect >= ASPECT_MIN && aspect <= ASPECT_MAX && !isBanner(aspect), id);
    assert.deepEqual(cardPaper(aspect), { id, w, h });
  }
  for (const id of ['16:9', '1:1', '4:5', '9:16', '210:297', '297:210', '500:90', '300:90', '60:180']) assert.equal(cardPaper(ratioOf(id).aspect), null, id);
});

test('새 조각은 오른쪽 아래에서 가까운 빈 곳에 놓이고, 빈 곳이 없으면 없다고 알린다', () => {
  const size = { w: 20, h: 20, gx: 5, gy: 5 };
  assert.deepEqual(freeSpot([], size), { x: 85, y: 85 });
  const hit = (s, b) => b.x1 > s.x - 10 && b.x0 < s.x + 10 && b.y1 > s.y - 10 && b.y0 < s.y + 10;
  const corner = [{ x0: 60, x1: 100, y0: 70, y1: 100 }], spot = freeSpot(corner, size);
  assert.ok(!hit(spot, corner[0]) && spot.x === 85 && spot.y <= 60, JSON.stringify(spot));
  // 왼쪽 위 구석 한 곳만 비어 있어도 찾는다
  const last = [{ x0: 26, x1: 100, y0: 0, y1: 100 }, { x0: 0, x1: 100, y0: 26, y1: 100 }];
  assert.deepEqual(freeSpot(last, size), { x: 15, y: 15 });
  assert.equal(freeSpot([{ x0: 0, x1: 100, y0: 0, y1: 100 }], size), null);
  // 장보다 큰 것도 멈추지 않고 셈한다
  assert.ok(freeSpot([], { w: 120, h: 120, gx: 5, gy: 5 }));
});
