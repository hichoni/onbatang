// 그림의 모양을 바꿀 때 '틀에 맞게 다시 놓기': 틀에서 온 장을 찾고, 고친 글과 사진, 표, 차트, 색과 글꼴, 로고를 새 모양의 틀 자리로 옮긴다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { configure, cleanDesign, layoutItems, reshapeItems } from '../src/model.js';
import { SHARED_LAYOUTS, MAX_CARD_ITEMS } from '../app/layouts.js';
import { RATIOS, ratioOf, migrateRecord, cleanRecord, MAX_CARD_PHOTOS } from '../app/designs.js';
import { ONBATANG_FONTS } from '../app/fonts.js';
import { isPlateFile } from '../app/plates/index.js';
import { restyleDeck, deckColors } from '../app/deck-style.js';
import { placeLogo, isSchoolLogo, inkExtent } from '../app/school-logo.js';
import { sourcesOf, refitDeck } from '../app/refit.js';

const SHAPES = RATIOS.filter((r) => !r.banner).map((r) => r.id), PAGES = SHARED_LAYOUTS.filter((l) => typeof l.items === 'function' && !l.paper && !l.poster);
const PHOTO = 'data:image/png;base64,iVBORw0KGgo=', PLATE = 'data:image/webp;base64,UklGRg==';
const shape = (id) => { const { aspect } = ratioOf(id); configure({ layouts: SHARED_LAYOUTS, fonts: ONBATANG_FONTS, aspect, maxItems: MAX_CARD_ITEMS, maxPhotos: MAX_CARD_PHOTOS, cleanImage: (img) => (/^data:image\/(png|webp);base64,/.test(img.url) || isPlateFile(img.url) ? { url: img.url } : null) }); return aspect; };
// 첫 화면에서 연 것처럼: 장과 조각마다 이름표가 있고, 틀의 그림은 자료 안에 담겨 있다
const openDeck = (pages, ratio) => {
  shape(ratio);
  const slides = pages.map((l) => ({ bg: l.bg, items: layoutItems(l.id).map((it) => (it.t === 'image' ? { ...it, url: PLATE } : it)) }));
  return Array.from({ length: Math.ceil(slides.length / 50) }, (_, i) => migrateRecord({ id: `dsteadypart${i}`, ratio, slides: slides.slice(i * 50, i * 50 + 50) }).slides).flat();
};
const refit = (slides, from, to) => { const a = shape(from), sources = sourcesOf(slides), b = shape(to); return { sources, slides: refitDeck(slides, sources, a, b), aspect: b }; };
const bare = (items) => items.map(({ id, ...it }) => it), texts = (slide) => slide.items.filter((it) => it.t === 'text');
const pagesOf = (...ids) => ids.map((id) => PAGES.find((l) => l.id === id));
const change = (slide, fn) => cleanDesign({ ...slide, items: slide.items.flatMap((it) => fn(it) || []) });

test('손대지 않은 장은 어느 모양으로 바꾸어도 그 모양으로 새로 연 틀과 똑같다', () => {
  for (const from of ['16:9', '9:16']) {
    const deck = openDeck(PAGES, from), kept = JSON.stringify(deck);
    for (const to of SHAPES) {
      if (to === from) continue;
      const got = refit(deck, from, to);
      PAGES.forEach((page, i) => {
        assert.ok(got.sources[i], `${page.id} ${from}`);
        assert.deepEqual(bare(got.slides[i].items), layoutItems(page.id), `${page.id} ${from} ${to}`);
        assert.deepEqual([got.slides[i].id, got.slides[i].bg], [deck[i].id, deck[i].bg]);
      });
      assert.equal(new Set(got.slides.flatMap((s) => s.items.map((it) => it.id))).size, got.slides.reduce((n, s) => n + s.items.length, 0), '이름표는 모두 다르다');
    }
    assert.equal(JSON.stringify(deck), kept, '받은 장은 고치지 않는다');
  }
});

test('저장했다 다시 연 자료와 모양을 여러 번 바꾼 자료에서도 틀을 찾는다', () => {
  const pages = PAGES.filter((l) => /^deck-|^studio-paper/.test(l.id)), deck = openDeck(pages, '16:9');
  const saved = cleanRecord(JSON.parse(JSON.stringify({ id: 'dsteady00001', ratio: '16:9', slides: deck }))).slides;
  const tall = refit(saved, '16:9', '9:16').slides, back = refit(tall, '9:16', '16:9').slides;
  back.forEach((slide, i) => assert.deepEqual(bare(slide.items), layoutItems(pages[i].id), pages[i].id));
});

test('고친 글은 하나도 잃지 않고 새 자리에 한 번씩 들어가고, 틀의 안내 글은 다시 나오지 않는다', () => {
  const deck = openDeck(PAGES, '16:9'), words = deck.map(() => []), same = PAGES.map((l) => new Set(layoutItems(l.id).filter((it) => it.t === 'text').map((it) => it.text)));
  const mine = deck.map((slide, i) => change(slide, (it) => {
    if (it.t !== 'text' || it.text.length < 4) return it;
    const { runs, ...rest } = it, text = it.text.split('\n').map((_, k) => { const word = `글${i}가${words[i].length}나${k}다`; words[i].push(word); return word; }).join('\n');
    return { ...rest, text };
  }));
  for (const to of ['1:1', '9:16', '297:210']) refit(mine, '16:9', to).slides.forEach((slide, i) => {
    const all = texts(slide).map((it) => it.text).join('\n'), name = `${PAGES[i].id} ${to}`;
    for (const word of words[i]) assert.equal(all.split(word).length, 2, `${name}: ${word}`);
    for (const it of texts(slide)) assert.ok(it.text.length < 4 || !same[i].has(it.text), `${name}: ${it.text}`);
  });
});

test('고친 글은 새 자리에 맞는 크기로 들어가고, 부분 서식과 정렬, 효과를 지킨다', () => {
  const [slide] = openDeck(pagesOf('deck-solid-cover'), '16:9'), big = texts(slide).reduce((a, b) => (b.size > a.size ? b : a));
  const mine = change(slide, (it) => (it.id === big.id ? { ...it, text: '우리 반이 함께 만든 도형의 넓이와 부피', runs: [{ s: 0, e: 3, c: '#e64980' }], align: 'r', an: 'fade' } : it));
  for (const to of SHAPES.slice(1)) {
    const got = refit([mine], '16:9', to), it = got.slides[0].items.find((v) => v.id === big.id), [l, t, r, b] = inkExtent(it, got.aspect), plan = layoutItems('deck-solid-cover').find((v) => v.t === 'text' && v.size > 10);
    assert.ok(b - t <= (inkExtent(plan, got.aspect)[3] - inkExtent(plan, got.aspect)[1]) * 1.03, `${to}: 제목은 틀의 제목보다 높아지지 않는다`);
    assert.deepEqual([it.text, it.runs, it.align, it.an], ['우리 반이 함께 만든 도형의 넓이와 부피', [{ s: 0, e: 3, c: '#e64980' }], 'r', 'fade'], to);
    assert.ok(l >= -0.5 && r <= 100.5 && t >= 0 && b <= 100 / got.aspect, `${to} ${[l, t, r, b]}`);
  }
});

test('바꾼 사진은 새 모양의 그림 자리로 가고, 손대지 않은 틀의 그림은 새 모양의 그림으로 바뀐다', () => {
  const pages = PAGES.filter((l) => /^deck-|^studio-/.test(l.id)), deck = openDeck(pages, '16:9');
  // 편집기의 '바꾸기'처럼 자리는 그대로 두고 꾸밈 표를 뗀다
  const mine = deck.map((slide, i) => { let n = 0; return change(slide, (it) => { if (it.t !== 'image' || n++) return it; const { deco, alt, crop, ...rest } = it; return { ...rest, url: PHOTO, ...(i % 2 ? { crop: { x: 0.2, y: 0, w: 0.5, h: 1 } } : {}) }; }); });
  let count = 0;
  for (const to of SHAPES.slice(1)) {
    const got = refit(mine, '16:9', to);
    got.slides.forEach((slide, i) => {
      const had = mine[i].items.some((it) => it.url === PHOTO), photos = slide.items.filter((it) => it.t === 'image' && it.url === PHOTO), plan = layoutItems(pages[i].id).filter((it) => it.t === 'image');
      assert.equal(photos.length, had ? 1 : 0, `${pages[i].id} ${to}`);
      if (!had) return;
      count++;
      const [photo] = photos;
      assert.equal(photo.deco, undefined);
      if (plan.length) assert.ok(plan.some((it) => ['x', 'y', 'w', 'h', 'rot'].every((k) => it[k] === photo[k])), `${pages[i].id} ${to}: 틀의 그림 자리`);
      const { crop } = photo;
      assert.equal(!!crop, i % 2 === 1, `${pages[i].id} ${to}: 자르지 않은 사진은 틀의 그림처럼 잘리지 않는다`);
      if (crop) assert.ok(crop.x >= 0 && crop.y >= 0 && crop.x + crop.w <= 1.00001 && crop.y + crop.h <= 1.00001);
    });
  }
  assert.ok(count > 100, String(count));
});

test('고친 표와 차트의 내용이 남고, 줄을 더한 표도 그대로 옮긴다', () => {
  const pages = PAGES.filter((l) => { shape('16:9'); return layoutItems(l.id).some((it) => it.t === 'chart' || it.t === 'table' && it.cells.some((c) => c.text)); }), deck = openDeck(pages, '16:9');
  const mine = deck.map((slide) => change(slide, (it) => {
    if (it.t === 'chart') return { ...it, labels: it.labels.map((_, k) => `가지${k}`), series: it.series.map((v) => ({ ...v, values: v.values.map((_, k) => k + 3) })) };
    if (it.t === 'table') return { ...it, cells: it.cells.map((c, k) => (c.text ? { ...c, text: `칸${k}` } : c)) };
    return it;
  }));
  const facts = (slide) => slide.items.flatMap((it) => (it.t === 'chart' ? [...it.labels, ...it.series.flatMap((v) => v.values)] : it.t === 'table' ? it.cells.map((c) => c.text).filter(Boolean) : [])).sort();
  for (const to of SHAPES.slice(1)) refit(mine, '16:9', to).slides.forEach((slide, i) => { const all = facts(slide); for (const v of new Set(facts(mine[i]))) assert.ok(all.includes(v), `${pages[i].id} ${to} ${v}`); });
  const [plan] = openDeck(pagesOf('deck-parents-day'), '16:9'), table = plan.items.find((it) => it.t === 'table') || null;
  if (!table) return;
  const C = table.cols.length, more = change(plan, (it) => (it.t === 'table' ? { ...it, rows: [...it.rows, it.rows.at(-1)], cells: [...it.cells, ...Array.from({ length: C }, (_, k) => ({ ...it.cells[k], text: `새 칸 ${k}` }))] } : it));
  const got = refit([more], '16:9', '9:16').slides[0].items.find((it) => it.id === table.id);
  assert.deepEqual([got.rows.length, got.cells.slice(-C).map((c) => c.text)], [table.rows.length + 1, Array.from({ length: C }, (_, k) => `새 칸 ${k}`)]);
});

test('더한 것은 남고 지운 것은 되살아나지 않는다', () => {
  const pages = PAGES.filter((l) => /^deck-/.test(l.id)), deck = openDeck(pages, '16:9'), aspect = ratioOf('16:9').aspect;
  const over = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  const gone = [], mine = deck.map((slide, i) => {
    const drop = texts(slide).filter((it) => it.text.length > 3).at(-1); gone[i] = drop.text;
    const kept = slide.items.filter((it) => it !== drop), sticker = { id: `esticker${10 + i}`, t: 'emoji', ch: '⭐', w: 6, x: 0, y: 0, rot: 0, op: 100 };
    const note = { id: `enoteadd${10 + i}`, t: 'text', text: '덧붙인 말', x: 50, y: 50, w: 16, size: 3, align: 'c', font: 'gothic', color: '#1d2433' };
    return cleanDesign({ ...slide, items: [...kept, sticker, note] });
  });
  for (const to of SHAPES.slice(1)) {
    const got = refit(mine, '16:9', to);
    got.slides.forEach((slide, i) => {
      const name = `${pages[i].id} ${to}`, box = (id) => inkExtent(slide.items.find((it) => it.id === id), got.aspect);
      assert.ok(!texts(slide).some((it) => it.text === gone[i]), name);
      for (const id of [`esticker${10 + i}`, `enoteadd${10 + i}`]) { const [l, t, r, b] = box(id); assert.ok(l > -4 && r < 104 && t > -4 && b < 100 / got.aspect + 4, `${name} ${id}`); }
      assert.equal(slide.items.length, slide.items.filter((it) => it.id).length);
    });
  }
  // 글에 얹은 밑줄은 그 글을 따라간다
  const [cover] = openDeck(pagesOf('deck-meal-cover'), '16:9'), title = texts(cover).reduce((a, b) => (b.size > a.size ? b : a)), ink = inkExtent(title, aspect);
  const lined = cleanDesign({ ...cover, items: [...cover.items, { id: 'eunderline', t: 'shape', shape: 'line', x: (ink[0] + ink[2]) / 2, y: (ink[3] - 1) * aspect, w: 20, h: 1, color: '#e64980' }] });
  for (const to of SHAPES.slice(1)) {
    const got = refit([lined], '16:9', to), find = (id) => inkExtent(got.slides[0].items.find((it) => it.id === id), got.aspect);
    assert.ok(over(find('eunderline'), find(title.id)), to);
  }
});

test('바꾼 색과 글꼴이 남고, 새 모양에만 있는 조각에도 입혀진다', () => {
  const pages = PAGES.filter((l) => /^deck-(solid|meal|share|farewell)/.test(l.id)), deck = openDeck(pages, '16:9'), aspect = ratioOf('16:9').aspect;
  const styled = restyleDeck(deck, { colors: { main: '#0b7285', accent: '#e8590c' }, titleFont: 'jua', bodyFont: 'gowun-dodum', aspect }).slides.map((s) => cleanDesign(s));
  const swapped = restyleDeck(deck, { map: { '#d71e1a': '#5f3dc4' }, aspect }).slides.map((s) => cleanDesign(s));
  for (const to of SHAPES.slice(1)) {
    const got = refit(styled, '16:9', to);
    assert.deepEqual([...new Set(got.slides.flatMap((s) => s.items.filter((it) => it.t === 'text').map((it) => it.font)))].sort(), ['gowun-dodum', 'jua'], to);
    assert.ok(got.slides.every((s, i) => s.bg === styled[i].bg), to);
    // 새 모양의 그림에 맞춘 색(처음부터 이 모양에만 있던 것)은 그대로 둔다
    const now = new Set(deckColors(got.slides).map((c) => c.hex)), was = new Set(deckColors(styled).map((c) => c.hex));
    assert.deepEqual(deckColors(deck).map((c) => c.hex).filter((hex) => now.has(hex) && !was.has(hex)), [], `${to}: 틀의 옛 색이 다시 나오지 않는다`);
    assert.ok(!JSON.stringify(refit(swapped, '16:9', to).slides).includes('#d71e1a'), to);
  }
  // 한 글만 색을 바꾸면 그 글만 바뀐 채로 간다
  const [cover] = openDeck(pagesOf('deck-solid-cover'), '16:9'), one = texts(cover)[0], mine = change(cover, (it) => (it.id === one.id ? { ...it, color: '#2f9e44' } : it));
  const got = refit([mine], '16:9', '9:16').slides[0];
  assert.deepEqual(texts(got).filter((it) => it.color === '#2f9e44').map((it) => it.id), [one.id]);
});

test('로고는 장마다 하나씩, 새 모양의 구석에 글을 가리지 않게 남는다', () => {
  const pages = PAGES.filter((l) => /^deck-solid/.test(l.id)), deck = openDeck(pages, '16:9'), logo = { url: PHOTO, ratio: 0.7 };
  const mine = placeLogo(deck, logo, { aspect: ratioOf('16:9').aspect }).slides.map((s) => cleanDesign(s));
  for (const to of SHAPES.slice(1)) {
    const got = refit(mine, '16:9', to), fresh = placeLogo(pages.map((l) => ({ items: layoutItems(l.id) })), logo, { aspect: got.aspect, corner: 'tr' }).slides[0].items.find(isSchoolLogo);
    got.slides.forEach((slide, i) => {
      const marks = slide.items.filter(isSchoolLogo);
      assert.equal(marks.length, 1);
      assert.equal(slide.items.at(-1), marks[0]);
      assert.ok(marks[0].w <= fresh.w + 0.2 && marks[0].w >= fresh.w * 0.6, `${to} ${i} ${marks[0].w} ${fresh.w}`);
      assert.deepEqual(bare(slide.items.slice(0, -1)), layoutItems(pages[i].id));
    });
  }
  // 직접 고른 구석은 글을 가려도 그대로 따른다
  const own = placeLogo(deck, logo, { aspect: ratioOf('16:9').aspect, corner: 'tl' }).slides.map((s) => cleanDesign(s));
  for (const slide of refit(own, '16:9', '1:1').slides) { const it = slide.items.find(isSchoolLogo); assert.ok(it.x < 50 && it.y < 50); }
});

test('틀에서 온 것이 아니거나 많이 벗어난 장은 전처럼 통째로 맞춘다', () => {
  const [cover] = openDeck(pagesOf('deck-solid-cover'), '16:9'), a = ratioOf('16:9').aspect;
  const far = change(cover, (it) => ({ ...it, x: it.x + 3, y: it.y + 2 })), own = cleanDesign({ id: 'powndesign', bg: 'paper', items: ['가', '나', '다', '라'].map((text, i) => ({ id: `eowntext${i}`, t: 'text', text, x: 20 + i * 15, y: 40, w: 12, size: 5 })) });
  const got = refit([far, own, cover], '16:9', '1:1');
  assert.deepEqual(got.sources.map(Boolean), [false, false, true]);
  assert.deepEqual(got.slides.slice(0, 2).map((s) => s.items), [far, own].map((s) => reshapeItems(s.items, a, 1, { fit: true })));
  assert.deepEqual(sourcesOf([{ bg: 'paper', items: [] }]), [null]);
});
