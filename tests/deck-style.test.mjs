// 모양 한 번에 바꾸기(app/deck-style.js): 쓰인 색과 글꼴 모으기, 학교 색에 짝짓기, 모든 장 바꾸기.
// 마지막 시험은 들어 있는 틀 전부를 여섯 가지 학교 색으로 바꿔 보며 읽히던 글이 그대로 읽히는지 잰다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deckColors, deckFonts, matchColors, restyleDeck, seriesColors, contrast } from '../app/deck-style.js';
import { SHARED_LAYOUTS, deckOf } from '../app/layouts.js';
import { ratioOf } from '../app/designs.js';
import { ONBATANG_FONTS, ONBATANG_TITLE_FONT } from '../app/fonts.js';
import { setTitleFont } from '../app/templates.js';
import { configure, cleanDesign, layoutItems, backgroundOf } from '../src/model.js';
import { chartColors } from '../src/chart.js';

setTitleFont(ONBATANG_TITLE_FONT);
const PNG = 'data:image/png;base64,iVBORw0KGgo=';
const setup = (aspect = 16 / 9) => configure({ fonts: ONBATANG_FONTS, aspect, maxItems: 40, maxPhotos: 10, layouts: SHARED_LAYOUTS, cleanImage: (img) => (typeof img?.url === 'string' ? { url: img.url } : null) });
setup();

const NAVY = { main: '#1f3b73', accent: '#f5b82e' };
const KITS = { navy: NAVY, green: { main: '#2e7d32', accent: '#f57c00' }, burgundy: { main: '#7b1e3a', accent: '#e8d3b0' }, yellow: { main: '#ffd400', accent: '#1565c0' }, sky: { main: '#4fb3e8', accent: '#ff7f6b' }, gray: { main: '#2b2d31', accent: '#d92d2d' } };

let made = 0;
const slide = (bg, items, more = {}) => cleanDesign({ id: `slide${++made}`, bg, items, ...more });
const text = (value, more = {}) => ({ t: 'text', text: value, x: 50, y: 50, w: 60, size: 5, color: '#1d2433', ...more });
const box = (color, more = {}) => ({ t: 'shape', shape: 'rect', x: 50, y: 50, w: 40, h: 40, color, ...more });
const light = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return (r * 299 + g * 587 + b * 114) / 255000; };
const far = (a, b) => Math.max(...[1, 3, 5].map((i) => Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16))));
/** 색과 글꼴 말고는 그대로인지 견줄 때 쓰는, 색과 글꼴을 뺀 모습. */
// 글자 일부에 입힌 색(runs)은 바꾼 뒤 옆과 같은 색이 되면 합쳐지므로, 색만 있는 것은 비교하지 않는다
const bones = (value) => JSON.stringify(value, (key, v) => (key === 'runs' ? v.filter((r) => Object.keys(r).some((k) => !['s', 'e', 'c'].includes(k))) : ['color', 'bgc', 'stroke', 'c', 'lc', 'hbg', 'colors', 'font', 'typeface', 'labelFont', 'bg', 'palette'].includes(key) ? undefined : v)).replaceAll(',"runs":[]', '');

test('contrast follows the usual scale', () => {
  assert.equal(Math.round(contrast('#000000', '#ffffff')), 21);
  assert.equal(contrast('#1c64f2', '#1c64f2'), 1);
  assert.equal(contrast('#767676', '#ffffff').toFixed(2), '4.54');
  assert.equal(contrast('', '#ffffff'), 1);
});

test('deckColors lists every colour with where it is used, the widest first', () => {
  const deck = [slide('navy', [
    text('제목', { color: '#ffffff', bgc: '#ff8800', stroke: '#112233', runs: [{ s: 0, e: 1, c: '#00aa55' }] }),
    box('#c2255c', { line: 1, lc: '#0b7285' }),
    { t: 'art', art: 'tb:star', x: 10, y: 10, w: 8, h: 12, color: '#5f3dc4' },
    { t: 'image', url: PNG, x: 90, y: 90, w: 10, h: 10 },
    { t: 'table', x: 50, y: 85, w: 60, h: 20, cols: [1, 1], rows: [1, 1], hr: true, lc: '#123456', cells: [{ text: '이름' }, { text: '반' }, { text: '가', bgc: '#abcdef' }, { text: '나', color: '#654321' }] },
    { t: 'chart', kind: 'bar', labels: ['가'], series: [{ name: '수', values: [3] }], x: 20, y: 70, w: 30, h: 30 },
  ])];
  const rows = deckColors(deck), of = (hex) => rows.find((r) => r.hex === hex);
  assert.equal(rows[0].hex, '#26318f');
  assert.deepEqual(rows[0].roles, ['bg']);
  assert.deepEqual(of('#ff8800').roles, ['fill']);
  for (const hex of ['#00aa55', '#ffffff', '#654321']) assert.deepEqual(of(hex).roles, ['text'], hex);
  for (const hex of ['#0b7285', '#112233', '#5f3dc4', '#123456']) assert.deepEqual(of(hex).roles, ['line'], hex);
  assert.deepEqual(of('#e9eef6').roles, ['fill']);          // 표의 제목 줄에 처음부터 깔린 색
  assert.deepEqual(of('#3e63dd').roles, ['chart']);
  assert.equal(of('#c2255c').count, 1);
  assert.ok(rows.every((r, i) => !i || r.weight <= rows[i - 1].weight));
  assert.ok(Math.abs(rows.reduce((n, r) => n + r.weight, 0) - 1) < 0.01);
  assert.deepEqual(deckColors([]), []);
  assert.deepEqual(deckColors(null), []);
});

test('matchColors: the widest family becomes the main colour, the next one the accent, greys and paper stay', () => {
  const deck = [
    slide('#fffdf5', [box('#1c64f2', { w: 80 }), box('#bcd4ff', { x: 90, w: 10 }), box('#ffb300', { x: 10, w: 6, h: 6 }), box('#868e96', { y: 90, w: 5, h: 5 }), text('본문')]),
    slide('#1c64f2', [text('마침', { color: '#ffffff' })]),
  ];
  const map = matchColors(deck, NAVY);
  assert.equal(map.get('#1c64f2'), NAVY.main);
  assert.equal(map.get('#ffb300'), NAVY.accent);
  for (const hex of ['#fffdf5', '#ffffff', '#868e96', '#1d2433']) assert.equal(map.has(hex), false, hex);
  assert.ok(light(map.get('#bcd4ff')) > 0.75, '옅은 색조는 옅은 채로');
  assert.equal(matchColors([slide('#ffffff', [text('무채색뿐')])], NAVY).size, 0);
  assert.ok([...map].every(([a, b]) => a !== b));
});

test('matchColors keeps light and dark in order inside a family, and dark backgrounds dark', () => {
  const blues = ['#0b1f4d', '#1c3f9e', '#2f6fed', '#8fb4ff', '#dbe7ff'];
  const deck = [slide('#0b1f4d', blues.slice(1).map((c, i) => box(c, { x: 20 + i * 20, w: 15, h: 50 })))];
  for (const [name, kit] of Object.entries(KITS)) {
    const map = matchColors(deck, kit), next = blues.map((c) => map.get(c) || c);
    assert.ok(light(next[0]) < 0.35, `${name}: 어두운 바탕 ${next[0]}`);
    assert.ok(light(next[4]) > 0.75, `${name}: 옅은 색 ${next[4]}`);
    for (let i = 1; i < 5; i++) assert.ok(contrast(next[i], '#000000') > contrast(next[i - 1], '#000000') && far(next[i], next[i - 1]) > 12, `${name}: ${next.join(' ')}`);
  }
});

test('matchColors: paper moves only the main light background family', () => {
  const deck = [slide('#fbf1dd', [box('#ffffff'), box('#f0e4cb', { x: 90, w: 10 }), text('글')]), slide('#fbf1dd', []), slide('#26318f', [text('밤', { color: '#ffffff' })])];
  const map = matchColors(deck, { ...NAVY, paper: '#f3f7ff' });
  assert.equal(map.get('#fbf1dd'), '#f3f7ff');
  assert.equal(map.has('#ffffff'), false);
  assert.ok(contrast(map.get('#f0e4cb'), '#000000') < contrast('#f3f7ff', '#000000'));      // 조금 어둡던 종이는 조금 어두운 채로
  assert.equal(map.get('#26318f'), NAVY.main);
});

test('restyleDeck changes colours only, locked pieces too, and leaves pictures alone', () => {
  const deck = [
    slide('paper', [
      box('#1c64f2', { id: 'boxone', lock: true, w: 50, an: 'fade' }), text('잠근 글', { lock: true, color: '#ffffff', id: 'textone' }),
      { t: 'image', url: PNG, x: 85, y: 20, w: 20, h: 20 }, { t: 'emoji', ch: '🙂', x: 10, y: 10, w: 8 }, { t: 'yt', yt: 'dQw4w9WgXcQ', x: 12, y: 80, w: 16, h: 16 },
      { t: 'art', art: 'fe:star', x: 80, y: 80, w: 10, h: 10 }, { t: 'art', art: 'tb:star', x: 92, y: 80, w: 10, h: 10, color: '#1c64f2' },
    ], { notes: '메모', tr: 'fade' }),
    slide('#ffffff', [text('검은 글만')]),
  ];
  const before = JSON.stringify(deck), { slides, changed, fixed } = restyleDeck(deck, { colors: NAVY });
  assert.equal(JSON.stringify(deck), before);               // 받은 자료는 그대로
  assert.equal(changed, 1);
  assert.equal(slides[1], deck[1]);
  assert.equal(fixed, 0);
  assert.equal(bones(slides), bones(deck));
  assert.equal(slides[0].bg, 'paper');
  assert.equal(slides[0].items[0].color, NAVY.main);
  assert.equal(slides[0].items[0].lock, true);
  assert.equal(slides[0].items[6].color, NAVY.main);
  for (const i of [1, 2, 3, 4, 5]) assert.equal(slides[0].items[i], deck[0].items[i]);
  assert.deepEqual(cleanDesign(slides[0]), slides[0]);
});

test('restyleDeck picks another text colour when the new background swallows it', () => {
  const deck = [slide('#ffd43b', [
    text('검은 큰 제목', { y: 20, size: 9 }), text('작은 글의 강조', { y: 45, size: 3, runs: [{ s: 0, e: 2, c: '#8a4b00' }] }),
    text('띠 위의 글', { y: 70, size: 3, bgc: '#ffe88a', color: '#5c4700' }), { t: 'math', tex: 'x', m: { vb: [0, -750, 3000, 1000], n: [{ t: 'path', a: { d: 'M0 0L10 10' } }] }, x: 80, y: 80, w: 10, h: 10 },
  ])];
  const { slides, fixed } = restyleDeck(deck, { colors: NAVY }), [big, small, band, math] = slides[0].items;
  assert.equal(slides[0].bg, NAVY.main);
  assert.equal(fixed, 3);                                    // 제목, 작은 글, 수식. 강조한 글자와 띠 위의 글은 짝지은 색 그대로 읽힌다
  assert.ok(contrast(big.color, NAVY.main) >= 4.5);
  assert.ok(contrast(small.color, NAVY.main) >= 4.5);
  assert.ok(contrast(small.runs[0].c, NAVY.main) >= 4.5);
  assert.notEqual(small.runs[0].c, small.color);            // 강조한 글자는 나머지와 구별된다
  assert.ok(contrast(band.color, band.bgc) >= 4.5);
  assert.ok(contrast(math.color, NAVY.main) >= 3);
  assert.deepEqual(cleanDesign(slides[0]), slides[0]);
});

test('restyleDeck looks at what lies beneath each text: filled, hollow and see-through shapes, pictures', () => {
  const deck = [slide('#ffffff', [
    box('#ffd43b', { x: 25, y: 25, w: 40, h: 30 }), text('노란 판 위', { x: 25, y: 25, w: 30, size: 3 }),
    box('#ffd43b', { x: 75, y: 25, w: 40, h: 30, line: 1, hollow: true, lc: '#ffd43b' }), text('빈 판 위', { x: 75, y: 25, w: 30, size: 3 }),
    box('#ffd43b', { x: 25, y: 75, w: 40, h: 30, op: 12 }), text('비치는 판 위', { x: 25, y: 75, w: 30, size: 3 }),
    { t: 'image', url: PNG, x: 75, y: 75, w: 40, h: 30 }, text('사진 위', { x: 75, y: 75, w: 30, size: 3, color: '#0b3bd1' }),
  ])];
  const items = restyleDeck(deck, { colors: { main: '#1f3b73', accent: '#ffd400' } }).slides[0].items;
  assert.equal(items[0].color, '#1f3b73');
  assert.ok(contrast(items[1].color, items[0].color) >= 4.5, items[1].color);
  assert.equal(items[3].color, '#1d2433');
  assert.equal(items[5].color, '#1d2433');
  assert.ok(light(items[7].color) < 0.45, '사진 위의 짙은 글은 짙은 채로');
});

test('restyleDeck: tables follow cell by cell, and values equal to the whole table are not written twice', () => {
  const table = { t: 'table', x: 50, y: 50, w: 80, h: 40, size: 3, cols: [1, 1], rows: [1, 1, 1], hr: true, hbg: '#ffd43b', color: '#1d2433', lc: '#1c64f2',
    cells: [{ text: '이름' }, { text: '점수', color: '#5c4700' }, { text: '가나다', runs: [{ s: 0, e: 1, c: '#1c64f2' }] }, { text: '90', bgc: '#fff3bf' }, { text: '라' }, {}] };
  const deck = [slide('#ffffff', [table])], { slides } = restyleDeck(deck, { colors: { main: '#1f3b73', accent: '#2b8a3e' } }), it = slides[0].items[0];
  assert.equal(bones(slides), bones(deck));
  assert.notEqual(it.hbg, '#ffd43b');
  for (const at of [0, 1]) assert.ok(contrast(it.cells[at].color || it.color, it.hbg) >= 4.5);
  assert.ok(contrast(it.cells[3].color || it.color, it.cells[3].bgc) >= 4.5);
  assert.ok(contrast(it.color, '#ffffff') >= 4.5);
  assert.deepEqual(cleanDesign(slides[0]), slides[0]);
  // 두 색이 하나로 모이면 칸에는 적지 않는다
  const one = restyleDeck(deck, { map: { '#5c4700': '#1d2433' } }).slides[0];
  assert.equal('color' in one.items[0].cells[1], false);
  assert.deepEqual(cleanDesign(one), one);
});

test('restyleDeck: links keep their ends and a label that can be read', () => {
  const deck = [slide('#ffffff', [box('#1c64f2', { id: 'leftbox', x: 20, w: 15 }), box('#1c64f2', { id: 'rightbox', x: 80, w: 15 }), { t: 'link', from: 'leftbox', to: 'rightbox', color: '#e8590c', label: '이어서', labelStyle: 'fill' }])];
  const { slides } = restyleDeck(deck, { colors: { main: '#1f3b73', accent: '#ffd400' }, bodyFont: 'jua' }), link = slides[0].items[2];
  assert.equal(link.from, 'leftbox');
  assert.equal(link.labelFont, 'jua');
  assert.ok(contrast(link.color, '#ffffff') >= 4.5, link.color);
  assert.deepEqual(cleanDesign(slides[0]), slides[0]);
  assert.equal('labelFont' in restyleDeck(slides, { bodyFont: 'gothic' }).slides[0].items[2], false);
});

test('restyleDeck: charts get one distinct colour for each thing drawn', () => {
  const chart = (kind, labels, series) => ({ t: 'chart', kind, labels, series: Array.from({ length: series }, (_, i) => ({ name: `계열${i}`, values: labels.map((_l, k) => k + 1) })), x: 50, y: 50, w: 60, h: 60 });
  const six = ['가', '나', '다', '라', '마', '바'];
  const deck = [slide('#ffffff', [chart('pie', six, 1)]), slide('#101c35', [chart('bar', six, 3)]), slide('#ffffff', [chart('line', six, 1)])];
  const { slides, changed } = restyleDeck(deck, { colors: NAVY });
  assert.equal(changed, 3);
  assert.deepEqual(slides.map((s) => s.items[0].colors.length), [6, 3, 1]);
  assert.equal(slides[0].items[0].colors[0], NAVY.main);
  assert.ok(slides[1].items[0].colors.every((c) => contrast(c, slides[1].bg) >= 2.8));
  assert.ok(contrast(slides[1].items[0].color || '#273f3a', slides[1].bg) >= contrast('#273f3a', '#101c35') * 0.9);
  for (const s of slides) assert.deepEqual(cleanDesign(s), s);
  assert.equal(restyleDeck(slides, { colors: NAVY }).slides[0], slides[0]);
  // 색을 하나씩 정할 때에는 그 색만 바뀐다
  const [a, b, ...rest] = chartColors(deck[0].items[0]);
  const mapped = restyleDeck(deck.slice(0, 1), { map: new Map([[b, '#112233']]) }).slides[0].items[0];
  assert.deepEqual(chartColors(mapped).slice(0, 6), [a, '#112233', ...rest.slice(0, 4)]);
});

test('seriesColors: neighbours differ, even for a grey school colour, and all show on white and on the slide', () => {
  assert.deepEqual(seriesColors(NAVY, 2), [NAVY.main, NAVY.accent]);
  assert.deepEqual(seriesColors(NAVY, 0), []);
  for (const kit of [...Object.values(KITS), { main: '#444444', accent: '#444444' }, { main: '#ffffff', accent: '#fffbe6' }, { main: '#1c64f2', accent: '#1f60e0' }]) {
    for (const on of ['#ffffff', '#101c35']) for (const n of [1, 3, 6, 12]) {
      const list = seriesColors(kit, n, { on });
      assert.equal(list.length, n);
      list.forEach((c, i) => {
        assert.match(c, /^#[0-9a-f]{6}$/);
        assert.ok(contrast(c, '#ffffff') >= 1.25 && contrast(c, on) >= 1.25, `${c} ${on}`);
        if (n > 1) assert.ok(far(c, list[(i + 1) % n]) >= 24, `${kit.main} ${on}: ${list.join(' ')}`);
      });
      if (n <= 6) assert.equal(new Set(list).size, n);
    }
  }
});

test('차트가 대표색 바탕에 놓여도 막대가 바탕에 묻히지 않는다', () => {
  const sea = { main: '#17759c', accent: '#f06b57' };
  for (const kit of [sea, ...Object.values(KITS)]) for (const on of [kit.main, kit.accent]) for (const n of [1, 2]) {
    for (const c of seriesColors(kit, n, { on })) assert.ok(contrast(c, on) >= 1.25, `${on} 위의 ${c}`);
  }
});

test('짙은 사진 위의 차트는 막대도 밝은 색을 받는다', () => {
  const chart = { t: 'chart', kind: 'bar', labels: ['월', '화'], series: [{ name: '양', values: [3, 5] }], x: 30, y: 60, w: 50, h: 30, color: '#faefd6', colors: ['#ffcb4a'] };
  const deck = [slide('#143f27', [{ t: 'image', url: PNG, x: 50, y: 50, w: 100, h: 100 }, chart])];
  for (const colors of Object.values(KITS)) for (const c of restyleDeck(deck, { colors }).slides[0].items[1].colors || []) assert.ok(contrast(c, '#143f27') >= 2, `${colors.main}: ${c}`);
});

test('사진 위의 큰 제목은 어림한 네모가 장 밖으로 나가도 밝은 색을 지킨다', () => {
  // '얕은 바다'는 한 줄로 앉지만 어림으로는 두 줄이라, 살필 자리 하나가 그림 밖 바탕색을 보았다
  const deck = deckOf(SHARED_LAYOUTS.find((l) => l.id === 'deck-sea-cover')).map((l) => slide(l.bg, layoutItems(l.id)));
  for (const colors of [NAVY, KITS.green, KITS.burgundy]) {
    const { color } = restyleDeck(deck, { colors }).slides[0].items.find((it) => it.text === '얕은 바다');
    assert.ok(light(color) > 0.8, color);
  }
});

test('restyleDeck with a map changes exactly those colours, background names included', () => {
  const deck = [slide('navy', [text('흰 글', { color: '#ffffff' }), box('#ffd43b', { x: 90, y: 90, w: 5, h: 5 })]), slide('paper', [text('글')])];
  const { slides, changed, fixed } = restyleDeck(deck, { map: new Map([['#26318f', '#005f56']]) });
  assert.equal(changed, 1);
  assert.equal(fixed, 0);
  assert.equal(slides[0].bg, '#005f56');
  assert.equal(slides[0].items.every((it, i) => it === deck[0].items[i]), true);
  assert.equal(slides[1], deck[1]);
  // 바탕을 밝게 바꾸면 흰 글을 고치지만, 글 색까지 직접 고르면 고른 대로 둔다
  const pale = restyleDeck(deck, { map: { '#26318F': '#f1f3f5' } });
  assert.equal(pale.fixed, 1);
  assert.ok(contrast(pale.slides[0].items[0].color, '#f1f3f5') >= 4.5);
  assert.equal(restyleDeck(deck, { map: { '#26318f': '#f1f3f5', '#ffffff': '#fafafa' } }).slides[0].items[0].color, '#fafafa');
  assert.equal(restyleDeck(deck, { map: { '#26318f': '#f1f3f5' }, fix: false }).slides[0].items[0].color, '#ffffff');
  const none = restyleDeck(deck, {});
  assert.equal(none.changed, 0);
  assert.ok(none.slides.every((s, i) => s === deck[i]));
  // 짝지은 뒤 한 색만 직접 고른 경우
  assert.equal(restyleDeck(deck, { colors: KITS.green, map: { '#ffd43b': '#123123' } }).slides[0].items[1].color, '#123123');
});

test('fonts: titles and body are told apart, typefaces give way, tables and labels are body', () => {
  const pptx = { source: { kind: 'pptx' }, layout: 'slide' };
  const deck = [
    slide('paper', [text('오늘의 배움', { y: 15, size: 9, font: 'do-hyeon', lock: true }), text('첫째 문단은 조금 길게 적은 설명입니다. 천천히 읽어요.', { y: 50, size: 3 }), text('312', { y: 80, size: 20 }),
      { t: 'table', x: 50, y: 70, w: 50, h: 20, cols: [1], rows: [1], cells: [{ text: '칸' }] }]),
    slide('paper', [text('가져온 제목', { ...pptx, y: 20, size: 5, typeface: 'Arial' }), text('가져온 본문입니다. 줄이 조금 깁니다.', { ...pptx, y: 60, size: 2, typeface: 'Arial' })]),
    slide('paper', [text('같은 크기의 첫 글입니다', { y: 30, size: 3 }), text('같은 크기의 둘째 글입니다', { y: 60, size: 3 })]),
  ];
  assert.deepEqual(deckFonts(deck.slice(0, 1)), { title: 'do-hyeon', body: 'gothic' });
  const { slides, changed } = restyleDeck(deck, { titleFont: 'gugi', bodyFont: 'gowun-dodum' });
  assert.equal(changed, 3);
  assert.deepEqual(slides[0].items.map((it) => it.font), ['gugi', 'gowun-dodum', 'gugi', 'gowun-dodum']);
  assert.deepEqual(slides[1].items.map((it) => [it.font, it.typeface]), [['gugi', undefined], ['gowun-dodum', undefined]]);
  assert.equal(slides[1].items[0].source.kind, 'pptx');
  assert.deepEqual(slides[2].items.map((it) => it.font), ['gowun-dodum', 'gowun-dodum']);
  assert.equal(bones(slides), bones(deck));
  for (const s of slides) assert.deepEqual(cleanDesign(s), s);
  const only = restyleDeck(deck, { titleFont: 'gugi', bodyFont: '' }).slides;
  assert.equal(only[0].items[1], deck[0].items[1]);
  assert.equal(only[1].items[1].typeface, 'Arial');
  assert.equal(only[2], deck[2]);
  assert.equal(restyleDeck(deck, { titleFont: 'no-such-font' }).changed, 0);
  assert.deepEqual(deckFonts([]), { title: '', body: '' });
});

// ---------- 들어 있는 틀 전부 ----------
// 밑의 색은 여기서 따로 짜서 잰다(deck-style 의 셈이 틀려도 함께 틀리지 않게): 글상자의 가운데를 덮는 가장 위의 도형, 모르는 것이면 null.
const SOLID = new Set(['rect', 'round', 'pill', 'circle', 'bubble', 'bubble2', 'badge', 'note', 'highlight', 'ribbon', 'arrow', 'quarter', 'tri', 'hexagon']);
const LINES = new Set(['ring', 'dash', 'dots', 'rays', 'curve', 'elbow', 'cycle', 'underline', 'check', 'trail', 'brush', 'curl', 'quote', 'spark', 'line']);
const mix = (a, b, op) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * op + parseInt(b.slice(i, i + 2), 16) * (1 - op)).toString(16).padStart(2, '0')).join('')}`;
function beneath(design, upto, x, y, aspect) {
  let color = backgroundOf(design.bg).bg;
  for (const it of design.items.slice(0, upto)) {
    const r = -(it.rot || 0) * Math.PI / 180, dx = x - it.x, dy = (y - it.y) / aspect;
    if (Math.abs(dx * Math.cos(r) - dy * Math.sin(r)) > it.w / 2 || Math.abs(dx * Math.sin(r) + dy * Math.cos(r)) * aspect > (it.h || 0) / 2) continue;
    if (it.t === 'image' && it.deco !== 'cut') color = null;
    else if (it.t === 'table') color = null;
    else if (it.t === 'shape' && !it.hollow && !LINES.has(it.shape)) color = !SOLID.has(it.shape) ? null : it.op >= 100 ? it.color : color && mix(it.color, color, it.op / 100);
  }
  return color;
}
const decks = SHARED_LAYOUTS.filter((l) => !l.set || l.cover).map((cover) => {
  const aspect = cover.ratio ? ratioOf(cover.ratio).aspect : 16 / 9;
  setup(aspect);
  return { name: `${cover.group} ${cover.name}`, aspect, slides: deckOf(cover).map((l) => slide(l.bg, layoutItems(l.id))) };
});

for (const [name, kit] of Object.entries(KITS)) test(`every built-in template survives the ${name} kit`, () => {
  let readable = 0, touching = 0, shown = 0;
  const lost = [], merged = [];
  for (const deck of decks) {
    setup(deck.aspect);
    const { slides } = restyleDeck(deck.slides, { colors: kit });
    assert.equal(bones(slides), bones(deck.slides), deck.name);
    if (JSON.stringify(slides).includes(kit.main)) shown++;
    slides.forEach((next, at) => {
      const old = deck.slides[at];
      assert.deepEqual(cleanDesign(next), next, `${deck.name} ${at}`);
      next.items.forEach((it, i) => {
        const was = old.items[i], [a, b] = [old, next].map((d) => d.items[i].bgc || beneath(d, i, it.x, it.y, deck.aspect));
        if (!a || !b) return;
        if (it.t === 'text') {
          const need = it.size >= 4 || (it.bold && it.size >= 3.2) ? 3 : 4.5;
          if (contrast(was.color, a) < need) return;
          readable++;
          if (contrast(it.color, b) < need) lost.push(`${deck.name} ${at}: ${it.text.slice(0, 12)} ${it.color} on ${b}`);
        } else if (it.t === 'shape' && !it.hollow && far(was.color, a) > 60) {
          touching++;
          if (far(it.color, b) < 14) merged.push(`${deck.name} ${at}: ${it.shape} ${it.color} on ${b}`);
        }
      });
    });
  }
  setup();
  assert.ok(readable > 1500 && touching > 2000, `${readable} ${touching}`);
  // 두 바탕에 걸쳐 어느 색으로도 다 읽히게 할 수 없는 글이 몇 있다(운동회 포스터의 두 색 원, 겹쳐 찍은 동그라미 위의 제목)
  assert.ok(lost.length <= 3, lost.join('\n'));
  assert.deepEqual(merged, []);
  assert.ok(shown >= decks.length * 0.95, `${shown} / ${decks.length}`);
});

test('같은 학교 색을 다시 입혀도 바탕과 도형의 색이 서로 바뀌지 않는다', () => {
  const covers = SHARED_LAYOUTS.filter((l) => l.cover && deckOf(l).length > 3);
  assert.ok(covers.length >= 20, String(covers.length));
  setup();
  const moved = [];
  for (const layout of covers) for (const colors of [NAVY, { main: '#0f6f69', accent: '#d9a441' }, { main: '#323b49', accent: '#d64545' }, { main: '#c73a72', accent: '#35ad95' }]) {
    const deck = deckOf(layout).map((l) => slide(backgroundOf(l) || l.bg, layoutItems(l.id))), once = restyleDeck(deck, { colors }).slides, twice = restyleDeck(once, { colors }).slides;
    once.forEach((a, at) => {
      const b = twice[at];
      if (/^#/.test(a.bg) && /^#/.test(b.bg) && far(a.bg, b.bg) > 12) moved.push(`${layout.id} ${at} 바탕 ${a.bg} ${b.bg}`);
      a.items.forEach((it, i) => { if (it.t === 'shape' && it.color && far(it.color, b.items[i].color) > 40) moved.push(`${layout.id} ${at} ${it.color} ${b.items[i].color}`); });
    });
  }
  assert.deepEqual(moved, []);
});

test('한 장에만 입힌 뒤 모든 장에 입혀도 나머지 장은 대표색과 강조색을 제대로 받는다', () => {
  const page = () => slide('#ffffff', [box('#1b8a4b', { w: 70, h: 60 }), box('#e06c1f', { x: 80, y: 85, w: 20, h: 15 })]);
  const deck = [page(), page(), page()], all = restyleDeck(deck, { colors: NAVY }).slides, mixed = [all[0], deck[1], deck[2]];
  assert.deepEqual(restyleDeck(mixed, { colors: NAVY }).slides.map((s) => s.items.map((it) => it.color)), all.map((s) => s.items.map((it) => it.color)));
});

test('두 학교 색 가운데 하나가 이미 자료에 있어도 나머지 색이 제대로 바뀐다', () => {
  const page = () => slide('#ffffff', [box('#1b8a4b', { w: 70, h: 60 }), box('#e06c1f', { x: 80, y: 85, w: 20, h: 15 })]), deck = [page(), page(), page()];
  const colors = (slides) => new Set(slides.flatMap((s) => s.items.map((it) => it.color)));
  assert.ok(colors(restyleDeck(deck, { colors: { main: '#1f3a8a', accent: '#e06c1f' } }).slides).has('#1f3a8a'), '대표색만 바꾸기');
  assert.ok(colors(restyleDeck(deck, { colors: { main: '#1b8a4b', accent: '#c73a72' } }).slides).has('#c73a72'), '강조색만 바꾸기');
  const navy = restyleDeck(deck, { colors: { main: '#1f3a8a', accent: '#f2b705' } }).slides, red = colors(restyleDeck(navy, { colors: { main: '#1f3a8a', accent: '#d64545' } }).slides);
  assert.deepEqual([red.has('#1f3a8a'), red.has('#d64545'), red.has('#f2b705')], [true, true, false], '대표색이 같은 다른 묶음');
  assert.ok(colors(restyleDeck(deck, { colors: { main: '#1f3a8a', accent: '#ffffff' } }).slides).has('#1f3a8a'), '강조색이 흰색');
  const small = deck.map((s) => slide(s.bg, [...s.items, text('우리초', { size: 2, color: '#1f3b73' })]));
  assert.ok(colors(restyleDeck(small, { colors: NAVY }).slides.map((s) => ({ items: s.items.slice(0, 2) }))).has('#1f3b73'), '작은 글에 학교 색이 이미 있는 자료');
  const mixed = [...restyleDeck(deck, { colors: { main: '#1f3a8a', accent: '#f2b705' } }).slides, slide('#ffffff', [box('#1034d0', { w: 70, h: 60 }), box('#8fa4e4', { x: 80, y: 85, w: 20, h: 15 })])];
  assert.equal(restyleDeck(mixed, { colors: { main: '#1f3a8a', accent: '#f2b705' } }).slides[3].items[0].color, '#1f3a8a', '비슷한 파랑의 새 장');
});

test('먹색 묶음을 입힌 뒤에도 다른 묶음으로 바꿀 수 있다', () => {
  const deck = [1, 2].map(() => slide('#ffffff', [box('#1b8a4b', { w: 70, h: 60 }), box('#e06c1f', { x: 80, y: 85, w: 20, h: 15 })]));
  const ink = restyleDeck(deck, { colors: { main: '#323b49', accent: '#d64545' } }).slides, next = restyleDeck(ink, { colors: { main: '#1f3a8a', accent: '#f2b705' } }).slides;
  assert.deepEqual(ink[0].items.map((it) => it.color), ['#323b49', '#d64545']);
  assert.deepEqual(next[0].items.map((it) => it.color), ['#1f3a8a', '#f2b705']);
});
