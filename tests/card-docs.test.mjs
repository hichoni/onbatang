import test from 'node:test';
import assert from 'node:assert/strict';
import { configure, layoutItems } from '../src/model.js';
import { shapeAsset } from '../src/shapes.js';
import { artReady, artSvg, loadArt } from '../src/art.js';
import { CARD_DOCS } from '../app/docs-more/cards.js';
import { CARD_RATIOS, RATIOS, ratioOf } from '../app/designs.js';
import { ONBATANG_FONTS } from '../app/fonts.js';

const PT = 72 / 25.4, EDGE = 4;
const sizeOf = (l) => l.ratio.split(':').map(Number);
const drawn = (l, aspect = ratioOf(l.ratio).aspect) => { configure({ layouts: CARD_DOCS, aspect, maxItems: 40 }); return [l.items(aspect), layoutItems(l.id)]; };
const texts = (l) => l.items(ratioOf(l.ratio).aspect).filter((it) => it.t === 'text');

test('name tags and cards: fourteen cards in one group, only the four card sizes, every one with its own title font', () => {
  assert.equal(CARD_DOCS.length, 14);
  assert.equal(new Set(CARD_DOCS.map((l) => l.id)).size, 14);
  assert.equal(new Set(CARD_DOCS.map((l) => l.name)).size, 14);
  assert.deepEqual([...new Set(CARD_DOCS.map((l) => l.group))], ['학교 문서 · 이름표와 카드']);
  assert.deepEqual(Object.fromEntries(CARD_RATIOS.map((r) => [r, CARD_DOCS.filter((l) => l.ratio === r).length])), { '90:55': 6, '95:65': 3, '180:62': 2, '90:130': 3 });
  const titles = CARD_DOCS.map((l) => [...new Set(texts(l).map((it) => it.font).filter(Boolean))]);
  assert.ok(titles.every((fonts) => fonts.length === 1 && ONBATANG_FONTS.some((f) => f.id === fonts[0])), JSON.stringify(titles));
  assert.equal(new Set(titles.flat()).size, 14);
  for (const l of CARD_DOCS) assert.ok(l.tags.length >= 5 && l.tags.every((t) => typeof t === 'string' && t), l.id);
});

test('name tags and cards: nothing dropped or resized by the model, printable type, words 4mm inside the cutting line', async () => {
  await loadArt();
  for (const l of CARD_DOCS) {
    const [W, H] = sizeOf(l), [raw, items] = drawn(l), at = (it) => `${l.id} ${it.text || it.art || it.t}`;
    assert.ok(raw.length <= 40, l.id);
    assert.equal(items.length, raw.length, l.id);
    for (const [i, it] of items.entries()) {
      const left = (it.x - it.w / 2) / 100 * W, right = (it.x + it.w / 2) / 100 * W, mid = it.y / 100 * H;
      // 자리와 크기가 그대로다: 한도를 넘어 밀려나거나 커진 조각이 없다
      const want = it.t === 'shape' ? { ...raw[i], h: raw[i].h * W / H } : raw[i];      // 도형의 높이만 장 너비에 대한 값으로 적는다
      for (const k of ['x', 'y', 'w', ...(it.t === 'text' ? ['size'] : ['h'])]) assert.ok(Math.abs(it[k] - want[k]) < 0.06, `${at(it)} ${k} ${want[k]} -> ${it[k]}`);
      if (it.t === 'shape') assert.ok(shapeAsset(raw[i].shape), at(raw[i]));
      if (it.t === 'art') assert.ok(artReady(it.art) && artSvg(it.art), at(it));
      if (!['text', 'table'].includes(it.t)) continue;
      assert.ok(it.size / 100 * W * PT >= 6.95, `${at(it)} ${it.size / 100 * W * PT}pt`);
      assert.ok(left >= EDGE - 0.05 && right <= W - EDGE + 0.05, `${at(it)} ${left}..${right}mm`);
      // 글은 줄 간격을 뺀 글자의 몸통(크기의 8할)으로 잰다
      const size = it.size / 100 * W, half = it.t === 'table' ? it.h / 100 * H / 2 : ((it.text.split('\n').length - 1) * it.lh + 0.8) * size / 2;
      assert.ok(mid - half >= EDGE - 0.05 && mid + half <= H - EDGE + 0.05, `${at(it)} ${mid - half}..${mid + half}mm`);
    }
  }
});

test('the roster can find its places: the name, the class and the number stand alone', () => {
  const words = (id) => texts(CARD_DOCS.find((l) => l.id === `doc-card-${id}`)).map((it) => it.text);
  for (const id of ['name-class', 'name-kids', 'name-event', 'name-helper', 'coupon', 'birthday', 'locker-number', 'locker-picture', 'locker-neat', 'desk-ruler', 'desk-pencil', 'ask']) assert.equal(words(id).filter((t) => t === '김나래').length, 1, id);
  for (const id of ['name-class', 'name-kids', 'locker-number', 'locker-picture', 'locker-neat', 'desk-ruler', 'desk-pencil']) {
    assert.ok(words(id).some((t) => /^\d학년 \d반$/.test(t)), id); assert.ok(words(id).includes('12번'), id);
  }
  // 책상 이름표의 이름은 멀리서도 읽히게 90pt 가 넘는다
  for (const l of CARD_DOCS.filter((d) => d.ratio === '180:62')) assert.ok(texts(l).find((it) => it.text === '김나래').size / 100 * 180 * PT > 90, l.id);
});

test('the ruler on the desk name card is true: one centimetre apart when the card is printed 180mm wide', () => {
  const tables = CARD_DOCS.find((l) => l.id === 'doc-card-desk-ruler').items(180 / 62).filter((it) => it.t === 'table');
  const marks = tables[0], numbers = tables.at(-1), left = (it) => (it.x - it.w / 2) / 100 * 180, step = (it) => it.w / 100 * 180 / it.cols.length;
  assert.ok(Math.abs(step(marks) - 10) < 1e-6 && Math.abs(step(numbers) - 10) < 1e-6);
  assert.ok(Math.abs(left(numbers) + 5 - left(marks)) < 1e-6, 'each number sits under its own mark');
  assert.deepEqual(numbers.cells.map((c) => c.text), Array.from({ length: 17 }, (_, i) => String(i)));
});

test('a card put on another page shape shrinks as a whole and keeps its small type', () => {
  for (const l of CARD_DOCS) for (const id of [...RATIOS.map((r) => r.id), ...CARD_RATIOS]) {
    const [raw, items] = drawn(l, ratioOf(id).aspect);
    assert.equal(items.length, raw.length, `${l.id} ${id}`);
    for (const [i, it] of items.entries()) {
      if (it.t === 'text' || it.t === 'table') assert.ok(Math.abs(it.size - raw[i].size) < 0.06, `${l.id} ${id}: ${raw[i].size} -> ${it.size}`);
      if (it.t === 'table') assert.ok(it.y - it.h / 2 >= 0 && it.y + it.h / 2 <= 100 && it.x - it.w / 2 >= 0 && it.x + it.w / 2 <= 100, `${l.id} ${id}`);
    }
  }
});
