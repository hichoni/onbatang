// 인쇄용 문서(app/print.js): 종이 방향이 자료의 비율을 따르고, '여백 없이 꽉 차게'에는 테두리와 쪽 번호가 없다. '카드로 찍기'는 적힌 크기(mm) 그대로 놓는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {CARD_EDGE, PRINT_EDGES, PRINT_LAYOUTS, cardPages, cardPixels, cardSheet, cutLines, printHtml} from '../app/print.js';
import {CARD_RATIOS, cardPaper, ratioOf} from '../app/designs.js';

const pages = (...aspects) => aspects.map((aspect, i) => ({url: `blob:https://x/${i}`, aspect, notes: '', number: i + 1}));
const paper = html => /@page \{ size: A4 (\w+); margin: (\w+); \}/.exec(html)?.slice(1);

test('슬라이드 한 장씩: 세로 자료는 세로 종이, 가로 자료는 가로 종이', () => {
  assert.deepEqual(paper(printHtml('t', pages(4 / 5), 'slides')), ['portrait', '10mm']);
  assert.deepEqual(paper(printHtml('t', pages(9 / 16, 9 / 16), 'slides')), ['portrait', '10mm']);
  assert.deepEqual(paper(printHtml('t', pages(16 / 9), 'slides')), ['landscape', '10mm']);
  assert.match(printHtml('t', pages(4 / 5), 'slides'), /\.sheet \{ height: 275mm/);
  assert.match(printHtml('t', pages(16 / 9), 'slides'), /\.sheet \{ height: 188mm/);
  for (const {id} of PRINT_LAYOUTS.filter(v => !['slides', 'cards'].includes(v.id))) assert.deepEqual(paper(printHtml('t', pages(16 / 9, 4 / 5), id)), ['portrait', '10mm'], `${id} 는 늘 세로`);
});

test('비율이 섞인 자료는 쪽마다 종이 방향을 정하고, 한 가지뿐이면 따로 적지 않는다', () => {
  const html = printHtml('t', pages(16 / 9, 4 / 5, 16 / 9), 'slides');
  assert.deepEqual([...html.matchAll(/class="sheet grid (\w+)"/g)].map(m => m[1]), ['wide', 'tall', 'wide']);
  assert.match(html, /@page tall \{ size: A4 portrait; margin: 10mm; \}/);
  assert.match(html, /@page wide \{ size: A4 landscape; margin: 10mm; \}/);
  assert.doesNotMatch(printHtml('t', pages(4 / 5, 9 / 16), 'slides'), /@page tall|sheet grid tall/);
});

test('여백 없이 꽉 차게: 여백 · 테두리 · 쪽 번호가 없고, 다른 인쇄 모양에는 영향을 주지 않는다', () => {
  assert.deepEqual(PRINT_EDGES.map(v => v.id), ['margin', 'full']);
  const full = printHtml('t', pages(4 / 5, 4 / 5), 'slides', {edge: 'full'});
  assert.deepEqual(paper(full), ['portrait', '0']);
  assert.doesNotMatch(full, /<figcaption/);
  assert.match(full, /\.slide img \{ width: 100%; height: 100%; max-height: none; border: 0; \}/);
  assert.equal(full.match(/<section/g).length, 2);
  assert.match(printHtml('t', pages(4 / 5), 'slides'), /<figcaption>1<\/figcaption>/);
  assert.equal(printHtml('t', pages(4 / 5), 'h2', {edge: 'full'}), printHtml('t', pages(4 / 5), 'h2'));
});

const near = (a, b) => Math.abs(a - b) < 1e-6;
// 모든 카드가 종이 둘레 8mm 안쪽에 있고, 비율이 그대로이고, 가운데에 모여 있다
const inside = (s, aspect) => {
  const [W, H] = s.wide ? [297, 210] : [210, 297];
  assert.ok(s.left >= CARD_EDGE - 1e-6 && s.top >= CARD_EDGE - 1e-6, JSON.stringify(s));
  assert.ok(near(s.left * 2 + s.cols * s.w, W) && near(s.top * 2 + s.rows * s.h, H), JSON.stringify(s));
  assert.ok(near(s.w / s.h, aspect) && s.per === s.cols * s.rows && s.per >= 1, JSON.stringify(s));
};

test('카드로 찍기: 카드 틀 네 가지는 제 크기 그대로 들어간다', () => {
  const got = Object.fromEntries(CARD_RATIOS.map(id => {
    const {aspect} = ratioOf(id), {w, h} = cardPaper(aspect), s = cardSheet({aspect, width: w});
    inside(s, aspect); assert.ok(near(s.w, w) && near(s.h, h) && !s.shrunk, id);
    return [id, [s.per, s.cols, s.rows, s.wide]];
  }));
  assert.deepEqual(got, {'90:55': [10, 2, 5, false], '95:65': [8, 2, 4, false], '180:62': [4, 1, 4, false], '90:130': [4, 2, 2, false]});
});

test('카드로 찍기: 장수를 주면 카드가 가장 커지는 짜임, 가로 크기를 주면 가장 많이 들어가는 짜임', () => {
  for (const aspect of [16 / 9, 4 / 3, 1, 4 / 5, 9 / 16, 90 / 55, 297 / 210, 210 / 297, 500 / 90, 60 / 180]) {
    for (const count of [1, 2, 4, 6, 8, 10, 12, 16, 20]) {
      const s = cardSheet({aspect, count}); inside(s, aspect); assert.equal(s.per, count);
      // 종이 방향과 줄과 칸을 모두 바꿔 봐도 이보다 큰 카드는 없다(0.1mm 아래는 버린다)
      for (const [W, H] of [[194, 281], [281, 194]]) for (let cols = 1; cols <= count; cols++) if (count % cols === 0) assert.ok(Math.min(W / cols, H / (count / cols) * aspect) < s.w + .1 + 1e-6, `${aspect} ${count}`);
    }
    for (const width of [20, 37.5, 63, 97, 130, 194]) {
      const s = cardSheet({aspect, width}); inside(s, aspect);
      if (s.shrunk) { assert.ok(s.per === 1 && s.w < width); continue; }
      assert.equal(s.w, width);
      for (const [W, H] of [[194, 281], [281, 194]]) assert.ok(Math.floor(W / width) * Math.floor(H / (width / aspect)) <= s.per, `${aspect} ${width}`);
    }
  }
  assert.deepEqual([cardSheet({aspect: 16 / 9, count: 4}).wide, cardSheet({aspect: 16 / 9, count: 8}).wide], [true, false]);
  // 꼭 맞는 크기와 아주 조금 넘는 크기
  assert.deepEqual([97, 97.1].map(width => cardSheet({aspect: 2, width}).cols), [2, 2]);
  assert.deepEqual([cardSheet({aspect: 2, width: 97}).wide, cardSheet({aspect: 2, width: 97.1}).wide], [false, true]);
  assert.deepEqual([cardSheet({aspect: 9 / 16, width: 158}).shrunk, cardSheet({aspect: 9 / 16, width: 194}).shrunk, cardSheet({aspect: 9 / 16, width: 194}).w], [false, true, 158]);
  for (const bad of [undefined, {}, {aspect: NaN, count: 0}, {aspect: -1, width: 0}]) { const s = cardSheet(bad); inside(s, 1); assert.equal(s.per, 8); }
});

test('카드로 찍기: 차례대로 담는 쪽 수와 같은 장으로 채우는 쪽 수, 자리와 바탕', () => {
  const s = cardSheet({aspect: 90 / 55, width: 90}), count = html => html.match(/<section/g).length, images = html => (html.match(/<img/g) || []).length;
  assert.deepEqual([1, 10, 11, 20, 21].map(n => cardPages(s, n)), [1, 1, 2, 2, 3]);
  assert.equal(cardPages(s, 3, true), 3);
  const names = pages(...Array(11).fill(90 / 55)), html = printHtml('이름표', names, 'cards', {cards: {width: 90}});
  assert.deepEqual([...paper(html), count(html), images(html)], ['portrait', '0', 2, 11]);
  assert.deepEqual([...html.matchAll(/left:([\d.]+)mm;top:([\d.]+)mm/g)].slice(0, 3).map(m => [Number(m[1]), Number(m[2])]), [[15, 11], [105, 11], [15, 66]]);
  assert.match(html, /\.sheet \{ position: relative; width: 210mm; height: 296\.8mm;/, '종이보다 조금 낮아 빈 쪽이 나오지 않는다');
  assert.match(html, /print-color-adjust: exact/);
  assert.doesNotMatch(html, /figcaption|border:/);
  const filled = printHtml('이름표', names.slice(0, 2), 'cards', {cards: {width: 90, fill: true}});
  assert.deepEqual([count(filled), images(filled), (filled.match(/blob:https:\/\/x\/0"/g) || []).length], [2, 20, 10]);
  assert.deepEqual(paper(printHtml('t', pages(16 / 9), 'cards', {cards: {count: 4}})), ['landscape', '0']);
  // 비율이 다른 장이 섞여도 칸은 첫 장의 것 하나이고 그림은 잘리지 않게 들어간다
  const mixed = printHtml('t', pages(16 / 9, 4 / 5), 'cards', {cards: {count: 6}});
  assert.equal(mixed.match(/\.cards img \{[^}]*width: 114\.9mm; height: 64\.631mm; object-fit: contain; \}/g).length, 1);
  assert.doesNotMatch(printHtml('t', [{url: 'javascript:alert(1)', aspect: 1, number: 1}], 'cards'), /javascript/);
});

test('카드로 찍기: 자르는 선은 카드가 놓인 자리에만, 재단 표시는 프린터가 찍는 자리에서 카드에 닿기 전까지', () => {
  const s = cardSheet({aspect: 90 / 55, width: 90});
  assert.equal(cutLines(s).cut, 'M15 11V286M105 11V286M195 11V286M15 11H195M15 66H195M15 121H195M15 176H195M15 231H195M15 286H195');
  assert.equal(cutLines(s, 3).cut, 'M15 11V121M105 11V121M195 11V66M15 11H195M15 66H195M15 121H105');
  assert.equal(cutLines(s, 1).cut, 'M15 11V66M105 11V66M15 11H105M15 66H105');
  for (const [aspect, count] of [[16 / 9, 2], [16 / 9, 8], [1, 20], [9 / 16, 12]]) {
    const sheet = cardSheet({aspect, count}), [W, H] = sheet.wide ? [297, 210] : [210, 297];
    for (const [, x, from, dir, to] of cutLines(sheet).crop.matchAll(/M([\d.]+) ([\d.]+)([VH])([\d.]+)/g)) {
      const [a, b] = (dir === 'V' ? [from, to] : [x, to]).map(Number), edge = dir === 'V' ? H : W, space = dir === 'V' ? sheet.top : sheet.left, far = v => Math.min(v, edge - v);
      assert.ok(near(far(a), 4) && far(b) > 4 && far(b) <= space - 1.5 + .001, `${aspect} ${count}: ${dir}${a}~${b}`);
    }
  }
  const html = on => printHtml('t', pages(1, 1), 'cards', {cards: {count: 4, marks: on}});
  assert.match(html(true), /class="cut".*class="crop"/); assert.match(html(undefined), /class="cut"/); assert.doesNotMatch(html(false), /<svg/);
});

test('카드 그림은 300dpi 이고, 크거나 많으면 줄여 200장도 모두 합쳐 3억 칸을 넘지 않는다', () => {
  assert.equal(cardPixels({w: 90, h: 55}), 1063);
  assert.equal(cardPixels({w: 90, h: 55}, 200), 1063);
  assert.equal(cardPixels({w: 281, h: 158}), 2400);
  for (const aspect of [16 / 9, 1, 9 / 16]) for (const count of [1, 2, 4, 20]) { const s = cardSheet({aspect, count}), w = cardPixels(s, 200); assert.ok(w * (w / aspect) * 200 < 3.02e8 && Math.max(w, w / aspect) <= 2401, `${aspect} ${count} ${w}`); }
});

test('자료 이름에 태그가 들어 있어도 카드 문서의 제목은 글자일 뿐이다', () => {
  const html = printHtml('<img src=x onerror=alert(1)>', [{ url: 'data:,', w: 900, h: 550 }], 'cards', { cards: { width: 90 } });
  assert.ok(html.includes('<title>&lt;img src=x') && !html.includes('<img src=x'), html.slice(0, 200));
});
