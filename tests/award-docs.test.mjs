import test from 'node:test';
import assert from 'node:assert/strict';
import { configure, layoutItems, pointsOf } from '../src/model.js';
import { AWARD_DOCS } from '../app/docs-more/awards.js';
import { ONBATANG_FONTS } from '../app/fonts.js';
import { RATIOS, isPaper, ratioOf } from '../app/designs.js';

const PT = 25.4 / 72;
// 장에 놓인 조각과 종이의 크기(mm)
const draw = (l, aspect = ratioOf(l.ratio).aspect) => {
  configure({ layouts: AWARD_DOCS, aspect, maxItems: 40 });
  const W = l.ratio === '210:297' ? 210 : 297;
  return { aspect, W, H: W / ratioOf(l.ratio).aspect, raw: l.items(aspect), items: layoutItems(l.id) };
};
const box = (it, W, H, height = (it.h || 0) / 100 * H) => ({ left: (it.x - it.w / 2) / 100 * W, right: (it.x + it.w / 2) / 100 * W, top: it.y / 100 * H - height / 2, bottom: it.y / 100 * H + height / 2 });

test('상장과 임명장: A4 세로와 가로, 읽히는 글자 크기, 인쇄되는 자리 안, 버려지는 조각 없음', () => {
  assert.equal(AWARD_DOCS.length, 9);
  assert.equal(new Set(AWARD_DOCS.map((l) => l.id)).size, 9);
  assert.deepEqual([...new Set(AWARD_DOCS.map((l) => l.group))], ['학교 문서 · 상장과 임명장']);
  assert.ok(['210:297', '297:210'].every((r) => AWARD_DOCS.filter((l) => l.ratio === r).length >= 4));
  for (const l of AWARD_DOCS) {
    const { aspect, W, H, raw, items } = draw(l);
    assert.ok(isPaper(aspect) && l.tags.length >= 8, l.id);
    assert.ok(raw.length <= 38, `${l.id}: 직인 그림을 얹을 자리를 남긴다(${raw.length})`);
    assert.equal(items.length, raw.length, l.id);
    for (const [i, it] of items.entries()) {
      const name = `${l.id} ${it.text || it.shape || it.art || it.t}`;
      // 무늬의 자리와 가는 선의 굵기가 적은 그대로 남는다
      if (it.t === 'shape') { assert.ok(Math.abs(it.w - raw[i].w) < 0.01 && Math.abs(it.x - raw[i].x) < 0.01 && Math.abs((it.line || 0) - (raw[i].line || 0)) < 0.01, name); continue; }
      if (it.t === 'art') continue;
      assert.ok(pointsOf(it.size, aspect) >= 8.9, `${name} ${pointsOf(it.size, aspect)}pt`);
      assert.ok(Math.abs(it.size - raw[i].size) < 0.06, `${name}: 크기가 그대로다`);
      const b = box(it, W, H, it.t === 'text' ? it.text.split('\n').length * it.size / 100 * W * it.lh : undefined);
      assert.ok(b.left >= 15 && b.right <= W - 15 && b.top >= 15 && b.bottom <= H - 15, `${name} ${JSON.stringify(b)}`);
    }
  }
});

test('이름과 학년 반은 저마다 따로 된 글상자이고, 호수와 날짜와 주는 사람이 있다', () => {
  for (const l of AWARD_DOCS) {
    const texts = draw(l).items.filter((it) => it.t === 'text').map((it) => it.text);
    assert.equal(texts.filter((t) => t === '김나래').length, 1, l.id);
    assert.equal(texts.filter((t) => /^3학년 2반( 학부모)?$/.test(t)).length, 1, l.id);
    assert.equal(texts.filter((t) => /^(제 2027-\d\d호|우리 반 상장 \d호)$/.test(t)).length, 1, l.id);
    assert.equal(texts.filter((t) => /^온바탕초등학교(장| 3학년 2반 담임 김온유)$/.test(t)).length, 1, l.id);
    const day = texts.filter((t) => /^2027년 \d+월 \d+일$/.test(t)).map((t) => new Date(...t.match(/\d+/g).map((v, i) => v - (i === 1))).getDay());
    assert.equal(day.length, 1, l.id);
    assert.ok(day[0] >= 1 && day[0] <= 5, `${l.id}: 학교에 나오는 날`);
    assert.ok(texts.some((t) => t.split('\n').length >= 2), `${l.id}: 본문`);
  }
});

test('학교장 글의 오른쪽에는 직인을 찍을 자리가 비어 있다', () => {
  for (const l of AWARD_DOCS) {
    const { W, H, items } = draw(l), school = items.find((it) => it.text === '온바탕초등학교장');
    if (!school) continue;                                     // 담임 선생님이 주는 상
    const b = box(school, W, H), long = school.text.length * school.size / 100 * W * 0.95;
    const from = (school.align === 'l' ? b.left : (b.left + b.right - long) / 2) + long, y = school.y / 100 * H, seal = { left: from + 1, right: from + 23, top: y - 11, bottom: y + 11 };
    assert.ok(seal.right <= W - 15 && seal.bottom <= H - 15, l.id);
    for (const it of items) {
      if (it === school || it.hollow) continue;
      const k = box(it, W, H, it.t === 'text' ? it.text.split('\n').length * it.size / 100 * W * 0.8 : undefined);
      if (it.t === 'text') { const w = Math.max(...it.text.split('\n').map((v) => v.length)) * it.size / 100 * W, mid = it.align === 'c' ? (k.left + k.right) / 2 : it.align === 'r' ? k.right - w / 2 : k.left + w / 2; k.left = mid - w / 2; k.right = mid + w / 2; }
      const under = k.left <= seal.left && k.right >= seal.right && k.top <= seal.top && k.bottom >= seal.bottom;     // 바닥에 깐 옅은 면
      assert.ok(under || k.right <= seal.left || k.left >= seal.right || k.bottom <= seal.top || k.top >= seal.bottom, `${l.id}: ${it.text || it.shape}`);
    }
  }
});

test('틀마다 제목의 글꼴이 다르고, 모두 온바탕에 든 글꼴이다', () => {
  const known = new Set(ONBATANG_FONTS.map((f) => f.id)), titles = AWARD_DOCS.map((l) => draw(l).raw.filter((it) => it.t === 'text').sort((a, b) => b.size - a.size)[0]);
  assert.equal(new Set(titles.map((t) => t.font)).size, AWARD_DOCS.length, titles.map((t) => t.font).join(' '));
  for (const l of AWARD_DOCS) for (const it of draw(l).raw) if (it.font) assert.ok(known.has(it.font), `${l.id} ${it.font}`);
  assert.ok(titles.every((t) => t.size / 100 * 210 / PT > 35));
});

test('다른 모양의 장에 놓으면 통째로 줄어 넘치지 않는다', () => {
  for (const l of AWARD_DOCS) for (const r of RATIOS) {
    const { raw, items } = draw(l, r.aspect);
    assert.equal(items.length, raw.length, `${l.id} ${r.id}`);
    for (const [i, it] of items.entries()) {
      if (it.t === 'text') assert.ok(Math.abs(it.size - raw[i].size) < 0.06, `${l.id} ${r.id}: ${raw[i].size} -> ${it.size}`);
      if (it.t === 'table') assert.ok(it.y - it.h / 2 >= 0 && it.y + it.h / 2 <= 100 && it.x - it.w / 2 >= 0 && it.x + it.w / 2 <= 100, `${l.id} ${r.id}`);
    }
  }
});
