// 학교 로고: 색 뽑기, 빈 가장자리 찾기, 모든 장의 같은 구석에 놓고 빼기(그림 파일을 읽는 부분은 tests/browser/school-logo.test.mjs).
import test from 'node:test';
import assert from 'node:assert/strict';
import { configure, cleanDesign, layoutItems } from '../src/model.js';
import { matchItems, hasMotion, planMotion } from '../src/motion.js';
import { projectCamera } from '../src/slide-flow.js';
import { SHARED_LAYOUTS, MAX_CARD_ITEMS, deckOf } from '../app/layouts.js';
import { RATIOS, ratioOf, cleanRecord, newRecord, MAX_CARD_PHOTOS } from '../app/designs.js';
import { isPlateFile } from '../app/plates/index.js';
import { LOGO_ALT, isSchoolLogo, colorsFromPixels, contentBox, plateRatioOf, placeLogo, removeLogo, hasLogo } from '../app/school-logo.js';

const PNG = 'data:image/png;base64,iVBORw0KGgo=', OTHER = 'data:image/png;base64,iVBORw0KGgpA', PLATE = 'data:image/png;base64,iVBORw0KGgpB';
const logo = (ratio = 1, more = {}) => ({ url: PNG, ratio, plate: PLATE, plateRatio: plateRatioOf(ratio), ...more });
const text = (x, y, w = 20, extra = {}) => ({ t: 'text', text: '우리 반 이야기를 담은 글', x, y, w, size: 4, align: 'c', ...extra });
const image = (n) => ({ t: 'image', x: 50, y: 50, w: 10, h: 10, url: `data:image/png;base64,AAAA${n}` });
const setup = (aspect) => configure({ layouts: SHARED_LAYOUTS, aspect, maxItems: MAX_CARD_ITEMS, maxPhotos: MAX_CARD_PHOTOS,
  cleanImage: (img) => (/^data:image\/(png|jpeg|webp);base64,/.test(img.url) || isPlateFile(img.url) ? { url: img.url } : null) });
const logoOf = (slide) => slide.items.filter(isSchoolLogo);
const cornerOf = (it) => (it.y < 50 ? 't' : 'b') + (it.x < 50 ? 'l' : 'r');
const pixels = (list) => new Uint8ClampedArray(list.flatMap(([n, ...rgba]) => Array.from({ length: n }, () => (rgba.length === 3 ? [...rgba, 255] : rgba)).flat()));
const hue = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), max = Math.max(r, g, b), d = max - Math.min(r, g, b); return ((max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 + 360) % 360; };

test('색 뽑기: 넓은 색이 대표색, 색상이 다른 색이 강조색이고 투명한 곳과 흰색, 회색, 검정은 세지 않는다', () => {
  assert.deepEqual(colorsFromPixels(pixels([[500, 255, 255, 255], [300, 20, 20, 20], [200, 128, 130, 129], [120, 0, 70, 160], [40, 230, 60, 40], [900, 40, 200, 40, 20]])), { main: '#0046a0', accent: '#e63c28' });
  // 가장자리에 번진 옅은 파랑은 파랑으로 세어, 빨강보다 넓은 파랑이 대표색이 된다
  const soft = colorsFromPixels(pixels([[60, 0, 70, 160], [30, 110, 150, 205], [30, 60, 112, 184], [80, 230, 60, 40]]));
  assert.deepEqual(soft, { main: '#0046a0', accent: '#e63c28' });
  // 아주 조금 섞인 색은 강조색이 아니다
  assert.notEqual(colorsFromPixels(pixels([[1000, 0, 70, 160], [10, 230, 60, 40]])).accent, '#e63c28');
});
test('색 뽑기: 한 가지 색이면 뚜렷이 다른 강조색을 지어 주고, 색이 없으면 null', () => {
  for (const [r, g, b] of [[0, 70, 160], [10, 120, 60], [180, 20, 40], [240, 160, 20], [120, 40, 150]]) {
    const got = colorsFromPixels(pixels([[100, r, g, b], [30, 255, 255, 255]])), gap = Math.abs(hue(got.main) - hue(got.accent));
    assert.ok(Math.min(gap, 360 - gap) >= 30, JSON.stringify(got));
    assert.match(got.accent, /^#[0-9a-f]{6}$/);
  }
  assert.equal(colorsFromPixels(pixels([[100, 0, 0, 0], [100, 90, 92, 91], [100, 255, 255, 255]])), null);
  assert.equal(colorsFromPixels(pixels([[1000, 0, 0, 0], [5, 220, 30, 30]])), null, '점 몇 개는 색으로 보지 않는다');
  assert.equal(colorsFromPixels(pixels([[100, 200, 0, 0, 0]])), null);
  assert.equal(colorsFromPixels(new Uint8ClampedArray()), null);
});

// 글자로 그린 작은 그림: '.' 투명, 'w' 흰색, 'v' 흰색에 가까운 잡티, 'b' 파랑
const draw = (...rows) => { const map = { '.': [0, 0, 0, 0], w: [255, 255, 255, 255], v: [250, 251, 249, 255], b: [0, 70, 160, 255] }; return [new Uint8ClampedArray(rows.flatMap((r) => [...r].flatMap((c) => map[c]))), rows[0].length, rows.length]; };
test('빈 가장자리: 투명하거나 고르게 흰 가장자리만 자르고 로고 안의 흰 부분은 남긴다', () => {
  assert.deepEqual(contentBox(...draw('......', '..bb..', '..bw..', '......')), { x: 2, y: 1, w: 2, h: 2 });
  assert.deepEqual(contentBox(...draw('wwvwww', 'wvbbww', 'wwbbvw', 'wwwwww')), { x: 2, y: 1, w: 2, h: 2 });
  // 흰 테두리를 두른 엠블럼(바깥은 투명)은 흰 테두리까지가 로고다
  assert.deepEqual(contentBox(...draw('.......', '..www..', '.wwbww.', '..www..', '.......')), { x: 1, y: 1, w: 5, h: 3 });
  // 투명 바탕의 흰 글자
  assert.deepEqual(contentBox(...draw('.....', '.www.', '.w...', '.www.', '.....')), { x: 1, y: 1, w: 3, h: 3 });
  // 네 귀퉁이가 색이면 자르지 않는다
  assert.deepEqual(contentBox(...draw('bbbb', 'bwwb', 'bbbb')), { x: 0, y: 0, w: 4, h: 3 });
  assert.equal(contentBox(...draw('....', '....')), null);
  assert.equal(contentBox(...draw('wwww', 'wwww')), null);
});

test('모든 장의 같은 구석에 같은 크기로 놓고, 다시 넣으면 바꾸고, 받은 것은 고치지 않는다', () => {
  setup(16 / 9);
  const deck = [{ id: 'pageone001', bg: '#ffffff', items: [text(50, 50)] }, { id: 'pagetwo001', bg: '#ffffff', items: [] }, { id: 'pagethree1', bg: '#ffffff', items: [text(50, 80)] }], before = JSON.stringify(deck);
  const first = placeLogo(deck, logo(), { aspect: 16 / 9 });
  assert.deepEqual([first.placed, first.skipped, first.corner], [3, 0, 'tr']);
  assert.equal(JSON.stringify(deck), before);
  const [a, b] = first.slides.map((s) => logoOf(s)[0]);
  assert.deepEqual([a.x, a.y, a.w, a.h], [b.x, b.y, b.w, b.h]);
  assert.deepEqual([a.t, a.mask, a.lock, a.alt, a.url, a.w, a.h], ['image', 'none', false, LOGO_ALT, PNG, 9, 16]);
  assert.equal(new Set(first.slides.map((s) => logoOf(s)[0].id)).size, 3, '이름표는 장마다 다르다');
  assert.equal(first.slides[0].items.at(-1), a, '맨 위에 놓인다');
  const moved = placeLogo(first.slides, { ...logo(), url: OTHER }, { aspect: 16 / 9, corner: 'bl', size: 14 });
  assert.ok(moved.slides.every((s) => logoOf(s).length === 1 && logoOf(s)[0].url === OTHER && cornerOf(logoOf(s)[0]) === 'bl'));
  assert.equal(logoOf(moved.slides[0])[0].id, a.id, '연결선이 끊기지 않게 이름표를 물려받는다');
  // 같은 것을 다시 넣으면 장이 바뀌지 않는다
  assert.ok(placeLogo(first.slides, logo(), { aspect: 16 / 9 }).slides.every((s, i) => s === first.slides[i]));
  // 복제해서 둘이 된 로고도 하나로 합친다
  const twice = [{ ...first.slides[0], items: [a, ...first.slides[0].items.slice(0, 1), { ...a, id: 'elogotwo01', x: 20 }] }];
  assert.equal(logoOf(placeLogo(twice, logo(), { aspect: 16 / 9 }).slides[0]).length, 1);
  // 저장했다가 다시 열어도 그대로다
  const record = newRecord('16:9'); record.slides = first.slides;
  const saved = cleanRecord(JSON.parse(JSON.stringify(cleanRecord(record))));
  assert.deepEqual(logoOf(saved.slides[0])[0], a);
  assert.ok(placeLogo(saved.slides, logo(), { aspect: 16 / 9 }).slides.every((s, i) => s === saved.slides[i]));
});

test('구석 고르기: 글을 가장 적게 가리는 곳, 비기면 오른쪽 위부터. 가득 찬 바탕은 세지 않는다', () => {
  const at = (...items) => ({ bg: '#ffffff', items }), auto = (slides, more) => placeLogo(slides, logo(), { aspect: 16 / 9, ...more }).corner;
  const back = [{ t: 'shape', shape: 'rect', x: 50, y: 50, w: 100, h: 100, color: '#123456' }, { ...image(1), w: 101, h: 101, lock: true }];
  assert.equal(auto([at(...back)]), 'tr');
  assert.equal(auto([at(...back, text(90, 10))]), 'tl');
  assert.equal(auto([at(text(90, 10)), at(text(10, 10))]), 'br');
  assert.equal(auto([at(text(90, 10), text(10, 10), text(90, 90))]), 'bl');
  // 글상자가 넓어도 글이 가운데에만 있으면 구석은 비어 있다
  assert.equal(auto([at(text(50, 10, 96, { text: '제목' }))]), 'tr');
  assert.equal(auto([at(text(50, 10, 96, { text: '제목', align: 'r' }))]), 'tl');
  // 돌린 글
  assert.equal(auto([at(text(92, 30, 40, { rot: 90 }))]), 'tl');
  // 옅은 꾸밈보다 글을 피한다
  assert.equal(auto([at({ t: 'shape', shape: 'star', x: 92, y: 10, w: 12, h: 20 }, text(10, 10), text(10, 90), text(90, 90))]), 'tr');
  // 로고를 놓지 않는 장의 글은 세지 않는다
  assert.equal(auto([at(text(90, 10)), at()], { skipFirst: true }), 'tr');
  assert.equal(auto([at(text(90, 10)), at()], { at: 0 }), 'tl');
  // 앞에 놓은 로고는 걸림돌이 아니다
  const placed = placeLogo([at()], logo(), { aspect: 16 / 9 }).slides;
  assert.equal(auto(placed), 'tr');
  assert.equal(auto([at(text(90, 10))], { corner: 'tr' }), 'tr', '고른 구석은 그대로 따른다');
});

test('알아서: 되도록 같은 구석에 놓고, 글이나 표, 차트를 가리는 장에서만 비어 있는 다른 구석으로 옮긴다', () => {
  setup(16 / 9);
  const page = (...items) => ({ bg: '#ffffff', items }), put = (slides, more) => placeLogo(slides, logo(), { aspect: 16 / 9, ...more });
  const chart = { t: 'chart', kind: 'bar', labels: ['가'], series: [{ name: '수', values: [3] }], x: 80, y: 30, w: 40, h: 60 };
  const table = { t: 'table', x: 80, y: 30, w: 40, h: 60, cols: [1], rows: [1], cells: [{ text: '가' }] };
  const busy = () => page(text(10, 10), text(10, 90), text(90, 90)), blocked = [page(text(90, 10)), page(chart), page(text(90, 10), text(10, 10), text(90, 90)), page(table)];
  const deck = [busy(), busy(), busy(), busy(), busy(), page(), ...blocked], got = put(deck);
  assert.deepEqual(got.slides.map((s) => cornerOf(logoOf(s)[0])), [...Array(6).fill('tr'), 'tl', 'tl', 'bl', 'tl']);
  assert.deepEqual([got.corner, got.moved, got.placed], ['tr', 4, 10]);
  // 그림이나 도형, 바탕에 깐 모눈 위라면 자리를 옮기지 않는다
  assert.equal(put([page(), page(), page({ ...image(1), x: 90, y: 12, w: 20, h: 24 }), page({ ...table, x: 50, y: 50, w: 100, h: 100, cells: [{ text: '' }] })]).moved, 0);
  // 직접 고른 구석은 글을 가려도 그대로 따른다
  const own = put(deck, { corner: 'tr' });
  assert.deepEqual([own.moved, ...own.slides.map((s) => cornerOf(logoOf(s)[0]))], [0, ...Array(10).fill('tr')]);
  // 다시 넣어도 자리가 바뀌지 않는다
  assert.ok(put(got.slides).slides.every((s, i) => s === got.slides[i]));
});

test('알아서: 네 구석이 모두 막힌 장에서는 조금 줄여 넣고, 그래도 막히면 가장 덜 가리는 곳에 둔다', () => {
  setup(16 / 9);
  const page = (...items) => ({ bg: '#ffffff', items }), whole = logoOf(placeLogo([page()], logo(), { aspect: 16 / 9 }).slides[0])[0];
  // 네 구석의 안쪽에 글이 바짝 붙어 있다: 제 크기로는 닿고, 줄이면 들어간다
  const near = [[86, 21], [14, 21], [86, 79], [14, 79]].map(([x, y]) => text(x, y, 14, { text: '가나다', size: 3 }));
  const [small] = logoOf(placeLogo([page(...near)], logo(), { aspect: 16 / 9 }).slides[0]);
  assert.ok(small.w < whole.w && small.w >= whole.w * 0.6, `${small.w} ${whole.w}`);
  const far = [[90, 10], [10, 10], [90, 90]].map(([x, y]) => text(x, y)), [least] = logoOf(placeLogo([page(...far, text(8, 93, 10, { size: 2.5, text: '글' }))], logo(), { aspect: 16 / 9 }).slides[0]);
  assert.equal(cornerOf(least), 'bl');
  // 작은 글은 통째로 가려지지만 아주 큰 글자의 한 귀퉁이나 빈 칸은 조금 가려도 읽을 수 있다
  const at = (...items) => cornerOf(logoOf(placeLogo([page(...items)], logo(), { aspect: 16 / 9 }).slides[0])[0]);
  const table = (text) => ({ t: 'table', x: 74, y: 51, w: 41, h: 92, size: 2.5, cols: [1, 1], rows: [1, 1], cells: Array.from({ length: 4 }, () => ({ text })) });
  assert.equal(at(table('여덟'), text(18, 12, 30, { size: 5 }), text(12, 78, 20, { text: '2', size: 28 })), 'bl');
  assert.equal(at(table(''), text(18, 12, 30, { size: 5 }), text(18, 90, 30, { size: 2.5, text: '아래에 쓴 작은 글' })), 'tr');
});

// 글자가 놓인 네모를 글자 수로 어림해 로고와 겹치는 것을 찾는다(장을 가득 채운 모눈은 빼고). room: 더 볼 거리. 비어 있는 구석인지 볼 때는 넉넉히 준다.
const inked = (slide, aspect, room = -0.3) => {
  const [mark] = logoOf(slide), half = [mark.w / 2, mark.h / aspect / 2];
  return slide.items.filter((it) => {
    if (it.rot && room < 0 || !['text', 'table', 'chart'].includes(it.t) || it.t === 'table' && it.w > 90 && it.h > 90) return false;
    let hw = it.w / 2, hh = it.h / aspect / 2, cx = it.x;
    if (it.t === 'text') {
      const rows = it.text.split('\n').map((row) => [...row].reduce((n, c) => n + (c === ' ' ? 0.3 : /[ -~]/.test(c) ? 0.6 : room > 0 ? 1 : 0.9), 0) * it.size), wide = Math.min(it.w, Math.max(...rows));
      cx = it.align === 'l' ? it.x - it.w / 2 + wide / 2 : it.align === 'r' ? it.x + it.w / 2 - wide / 2 : it.x;
      hw = wide / 2; hh = ((rows.length - 1) * (it.lh || 1.3) + (room > 0 ? 1.05 : 0.8)) * it.size / 2;
    }
    const turn = (it.rot || 0) * Math.PI / 180, c = Math.abs(Math.cos(turn)), s = Math.abs(Math.sin(turn));
    [hw, hh] = [hw * c + hh * s, hw * s + hh * c];
    return Math.abs(cx - mark.x) < hw + half[0] + room && Math.abs(it.y - mark.y) / aspect < hh + half[1] + room;
  });
};
test('알아서: 한 벌로 쓰는 틀은 어느 모양에서도 비어 있는 구석이 있으면 로고가 글과 표, 차트를 가리지 않는다', () => {
  let pages = 0; const hidden = [];
  for (const ratio of RATIOS.filter((r) => !r.banner)) {
    setup(ratio.aspect);
    for (const cover of SHARED_LAYOUTS.filter((l) => l.set && l.cover)) {
      const deck = deckOf(cover).map((l, i) => cleanDesign({ id: `pagelogo${i}`, bg: l.bg, items: layoutItems(l.id) }));
      const spots = (more) => placeLogo(deck, logo(0.7), { aspect: ratio.aspect, ...more }).slides;
      const free = ['tr', 'tl', 'br', 'bl'].map((corner) => spots({ corner, size: 9 * 0.65 }));
      spots().forEach((slide, i) => {
        if (!logoOf(slide).length) return;
        pages++;
        const under = inked(slide, ratio.aspect);
        if (under.length && free.some((list) => !inked(list[i], ratio.aspect, 2.5).length)) hidden.push(`${ratio.id} ${cover.group} ${i + 1}쪽: ${under.map((it) => it.text || it.t).join(' / ')}`);
      });
    }
  }
  assert.ok(pages > 1500, String(pages));
  assert.deepEqual(hidden, []);
});

test('첫 장 빼기, 한 장에만 넣기, 빼기', () => {
  const deck = [{ bg: '#ffffff', items: [text(50, 50)] }, { bg: '#ffffff', items: [] }, { bg: '#ffffff' }], all = placeLogo(deck, logo(), { aspect: 16 / 9 });
  assert.equal(all.placed, 3);
  const skip = placeLogo(all.slides, logo(), { aspect: 16 / 9, skipFirst: true });
  assert.deepEqual([skip.placed, skip.skipped, hasLogo([skip.slides[0]]), hasLogo([skip.slides[1]])], [2, 0, false, true]);
  assert.deepEqual(skip.slides[0].items, deck[0].items);
  assert.equal(placeLogo(deck, logo(), { skipFirst: true }).slides[0], deck[0]);
  const one = placeLogo(deck, logo(), { aspect: 16 / 9, at: 1 });
  assert.deepEqual([one.placed, one.slides[0] === deck[0], one.slides[2] === deck[2]], [1, true, true]);
  assert.equal(placeLogo(deck, logo(), { at: 0, skipFirst: true }).placed, 1, '콕 집은 장이 먼저');
  assert.equal(placeLogo(deck, logo(), { at: 9 }).placed, 0);
  const gone = removeLogo(skip.slides);
  assert.deepEqual([gone.removed, hasLogo(gone.slides), gone.slides[0] === skip.slides[0]], [2, false, true]);
  assert.equal(removeLogo(deck).slides, deck);
  assert.equal(removeLogo(undefined).removed, 0);
  assert.equal(hasLogo(null), false);
  assert.equal(placeLogo(deck, null).slides, deck);
  // 사용자가 올린 다른 사진은 건드리지 않는다
  assert.equal(removeLogo([{ items: [image(1), logoOf(all.slides[1])[0]] }]).slides[0].items.length, 1);
});

test('꽉 찬 장은 그대로 두고 센다. 가져온 장은 넓은 한도를 따르고, 이미 로고가 있던 장은 바꿀 수 있다', () => {
  setup(16 / 9);
  const shapes = (n, extra = {}) => Array.from({ length: n }, (_, i) => ({ id: `eshape${1000 + i}`, t: 'shape', shape: 'rect', x: 50, y: 50, w: 10, h: 10, ...extra }));
  const page = (id, items) => ({ id, bg: '#ffffff', items });
  const deck = [page('pfull00001', shapes(40)), page('pphoto0001', Array.from({ length: 10 }, (_, i) => image(i))), page('pslide0001', shapes(60, { layout: 'slide' })), page('proom00001', shapes(39))];
  const got = placeLogo(deck, logo(), { aspect: 16 / 9 });
  assert.deepEqual([got.placed, got.skipped, got.slides[0] === deck[0], got.slides[1] === deck[1]], [2, 2, true, true]);
  for (const slide of got.slides.slice(2)) assert.equal(cleanDesign(slide).items.length, slide.items.length);
  const again = placeLogo(got.slides, { ...logo(), url: OTHER }, { aspect: 16 / 9 });
  assert.equal(logoOf(again.slides[3])[0].url, OTHER);
  assert.equal(again.slides[3].items.length, 40);
});

test('장 전체가 웹사이트나 HTML, 활동인 장은 건너뛰고, 영상 장면에는 놓는다', () => {
  const taken = [{ items: [], web: { url: 'https://example.com/' } }, { items: [], web: { html: '<p>발표</p>', filename: 'a.html' } }, { items: [text(50, 50)], activity: { kind: 'quiz' } }, { items: [{ t: 'web', url: 'https://example.com/', x: 50, y: 50, w: 100, h: 100 }] }];
  const film = { items: [], video: { src: 'video0001', dur: 5 } }, small = { items: [{ t: 'yt', yt: 'abcdefghijk', x: 50, y: 50, w: 50, h: 50 }] };
  const got = placeLogo([...taken, film, small], logo(), { aspect: 16 / 9 });
  assert.deepEqual([got.placed, got.skipped], [2, 4]);
  taken.forEach((slide, i) => assert.equal(got.slides[i], slide));
});

test('크기: 비율을 지키고, 옆으로 긴 로고와 위로 긴 로고, A4 와 현수막에서도 장 안에 고른 여백으로 놓인다', () => {
  for (const aspect of [0.7, 210 / 297, 9 / 16, 1 / 3, 1 / 8, 1, 4 / 3, 16 / 9, 10 / 3, 50 / 9, 8]) for (const ratio of [0.12, 0.25, 0.6, 1, 1.4, 3]) for (const size of [undefined, 1, 5, 30, 90]) for (const plate of [false, true]) {
    setup(aspect);
    const name = `${aspect} ${ratio} ${size} ${plate}`, [slide] = placeLogo([{ id: 'pageone001', bg: '#ffffff', items: [] }], logo(ratio), { aspect, size, plate, corner: 'br' }).slides, [it] = slide.items;
    const right = 100 - it.x - it.w / 2, bottom = 100 - it.y - it.h / 2;
    assert.ok(it.x - it.w / 2 >= 0 && right > 0 && it.y - it.h / 2 >= 0 && bottom > 0, name);
    assert.ok(Math.abs(it.h / it.w / aspect / (plate ? plateRatioOf(ratio) : ratio) - 1) < 0.012, `${name}: 비율 ${it.w} ${it.h}`);
    assert.ok(Math.abs(right * aspect - bottom) < 0.3 * Math.max(1, aspect), `${name}: 여백 ${right * aspect} ${bottom}`);
    assert.deepEqual(cleanDesign(slide), slide, name);
    assert.equal(it.url, plate ? PLATE : PNG);
  }
  const width = (opts, ratio = 1) => placeLogo([{ items: [] }], logo(ratio), { aspect: 16 / 9, ...opts }).slides[0].items[0].w;
  assert.deepEqual([width(), width({ size: 1 }), width({ size: 90 })], [9, 5, 30].map((v) => width({ size: v })));
  assert.ok(width({ size: 15 }) > width({ size: 9 }));
  assert.ok(width({}, 0.25) > 9 && width({}, 0.25) <= 9 * 1.6 + 0.3, '옆으로 긴 로고는 조금 더 길게');
  // plateRatio 를 잃은 묶음도 찌그러지지 않는다
  const { plateRatio, ...bare } = logo(0.25), kept = placeLogo([{ items: [] }], bare, { aspect: 16 / 9, plate: true, size: 20 }).slides[0].items[0];
  assert.ok(Math.abs(kept.h / kept.w / (16 / 9) / plateRatio - 1) < 0.012);
});

test('발표: 장마다 다시 나타나거나 흔들리지 않고, 이어 움직이기에서 제자리에 있다', () => {
  const deck = placeLogo([{ bg: '#ffffff', items: [text(50, 50)], pa: 'cinema' }, { bg: '#ffffff', items: [text(50, 70)], tr: 'move' }], logo(), { aspect: 16 / 9 }).slides;
  const plan = planMotion(deck[0]);
  assert.ok(plan.auto.some((v) => v.i === 0), '장의 조합 효과는 글에 그대로 걸린다');
  assert.ok(![...plan.auto, ...plan.loops, ...plan.clicks].some((v) => v.i === 1));
  assert.equal(hasMotion({ items: logoOf(deck[0]) }), false);
  assert.ok(matchItems(deck[0].items, deck[1].items).some(([i, j]) => isSchoolLogo(deck[0].items[i]) && isSchoolLogo(deck[1].items[j])), '같은 그림이라 저절로 짝이 된다');
  // 확대해 보여 주는 장에서는 보이는 화면의 구석에 온다
  setup(16 / 9);
  const plain = { id: 'pageone001', bg: '#ffffff', items: [] }, zoomed = { ...plain, id: 'pagetwo001', camera: { x: 30, y: 60, z: 2 } };
  const [a, b] = placeLogo([plain, zoomed], logo(), { aspect: 16 / 9 }).slides, seen = projectCamera(cleanDesign(b)).items[0];
  for (const k of ['x', 'y', 'w', 'h']) assert.ok(Math.abs(seen[k] - a.items[0][k]) < 0.15, `${k} ${seen[k]} ${a.items[0][k]}`);
});

test('모든 틀: 제 모양과 다른 모양의 장에 놓아도 정리하면서 바뀌지 않고 장 안에 있다', () => {
  let count = 0;
  for (const ratio of RATIOS) {
    setup(ratio.aspect);
    for (const layout of SHARED_LAYOUTS) {
      const slide = cleanDesign({ id: 'pageone001', bg: layout.bg, items: layoutItems(layout.id) });
      const got = placeLogo([slide], logo(0.6), { aspect: ratio.aspect }), name = `${layout.id} ${ratio.id}`;
      const full = slide.items.length >= MAX_CARD_ITEMS || slide.items.filter((it) => it.t === 'image').length >= MAX_CARD_PHOTOS;
      assert.equal(got.placed, full ? 0 : 1, name);
      if (full) continue;
      const [it] = logoOf(got.slides[0]);
      assert.deepEqual(cleanDesign(got.slides[0]), got.slides[0], name);
      assert.ok(it.x - it.w / 2 >= 0 && it.x + it.w / 2 <= 100 && it.y - it.h / 2 >= 0 && it.y + it.h / 2 <= 100, name);
      assert.deepEqual(removeLogo(got.slides).slides[0], slide, name);
      count++;
    }
  }
  assert.ok(count > 1000, String(count));
  assert.equal(ratioOf('16:9').aspect, 16 / 9);
});
