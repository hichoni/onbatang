// 글을 담은 도형(shape 를 입은 글상자), 목록(list), 쪽 번호(foot), 눌러서 가는 곳(go)을 자료 전체를 다루는 기능들이 제대로 다루는가
import test from 'node:test';
import assert from 'node:assert/strict';
import { applyStyle, cleanDesign, cleanItem, configure, layoutItems, layoutList, restyle, shaped, styleOf, worded } from '../src/model.js';
import { SHARED_LAYOUTS } from '../app/layouts.js';
import { ONBATANG_FONTS } from '../app/fonts.js';
import { contrast, deckColors, deckFonts, restyleDeck } from '../app/deck-style.js';
import { inkExtent, placeLogo } from '../app/school-logo.js';
import { refitDeck, sourcesOf } from '../app/refit.js';
import { fitted } from '../app/fit-page.js';
import { applyEdits, checkEdits, editContext, rolesOf, titleOf } from '../app/ai-edits.js';
import { guessSpots, makeSlide, readRoster, spotsOf } from '../app/roster.js';
import { findText, replaceText } from '../app/find-replace.js';
import { drawingText } from '../app/outline.js';
import { CO_CAPS, createCoSession, createWire } from '../app/co-edit.js';
import { readSeconds } from '../src/film.js';

const WIDE = 16 / 9;
configure({ aspect: WIDE, fonts: ONBATANG_FONTS });
const clean = (item) => cleanItem({ rot: 0, op: 100, ...item }, { keepSpaces: true });
const text = (id, words, more = {}) => clean({ id, t: 'text', x: 50, y: 20, w: 70, text: words, size: 3, color: '#1d2433', align: 'l', font: 'pretendard', ...more });
const box = (id, words, more = {}) => clean({ id, t: 'text', shape: 'round', x: 50, y: 55, w: 40, h: 30, text: words, size: 3, color: '#ffffff', bgc: '#1c4e8a', align: 'c', valign: 'middle', font: 'pretendard', ...more });
const foot = (id, words = '3', more = {}) => text(id, words, { foot: 'n', x: 94, y: 95, w: 8, size: 1.8, align: 'r', ...more });
const page = (...items) => ({ id: 'p0000000001', bg: '#ffffff', items });

test('색을 한 번에 바꾸면 도형의 채움색이 바뀌고 글자색은 그 채움색 위에서 읽힌다', () => {
  const slide = page(text('t1', '봄 소풍 안내', { size: 7 }), box('s1', '준비물'));
  const roles = Object.fromEntries(deckColors([slide]).map((c) => [c.hex, c.roles]));
  assert.ok(roles['#1c4e8a'].includes('fill'));
  const { slides: [made] } = restyleDeck([slide], { colors: { main: '#ffd43b', accent: '#ffe066' } });
  const it = made.items[1];
  assert.notEqual(it.bgc, '#1c4e8a');
  assert.ok(contrast(it.color, it.bgc) >= 3, `${it.color} on ${it.bgc}`);
  assert.deepEqual([it.shape, it.x, it.y, it.w, it.h, it.size], ['round', 50, 55, 40, 30, 3]);
  // 채움색을 콕 집어 바꿔도 글자가 묻히지 않는다
  const pick = restyleDeck([slide], { map: { '#1c4e8a': '#fff3bf' } }).slides[0].items[1];
  assert.equal(pick.bgc, '#fff3bf');
  assert.ok(contrast(pick.color, pick.bgc) >= 4.5);
});

test('속이 빈 도형과 고리 안의 글은 장의 바탕 위에서 읽히게 하고, 테두리 색도 함께 바뀐다', () => {
  const empty = box('s1', '속 빈 네모', { bgc: '', line: 0.4, lc: '#1c4e8a', color: '#1d2433' }), ring = box('s2', '고리', { shape: 'ring', h: 50, bgc: '#1d2433', color: '#1d2433' });
  const { slides: [made] } = restyleDeck([page(empty, ring)], { map: { '#ffffff': '#14213d', '#1c4e8a': '#ffd43b' } });
  assert.equal(made.items[0].lc, '#ffd43b');
  assert.equal(made.items[0].bgc, '');
  for (const it of made.items) assert.ok(contrast(it.color, '#14213d') >= 4.5, `${it.shape} ${it.color}`);
});

test('도형 위에 따로 놓인 글은 글을 담은 도형의 채움색에 맞춰 읽히게 한다', () => {
  const slide = page(box('s1', '큰 판', { w: 80, h: 70, valign: 'top' }), text('t1', '판 위의 글', { x: 50, y: 65, w: 40, color: '#ffffff' }));
  const it = restyleDeck([slide], { map: { '#1c4e8a': '#fff3bf' } }).slides[0].items[1];
  assert.ok(contrast(it.color, '#fff3bf') >= 4.5);
});

test('제목 글꼴은 도형 안의 글과 쪽 번호에 가지 않는다', () => {
  const slide = page(box('s1', '큰 숫자', { size: 9, font: 'pretendard' }), text('t1', '우리 반 소풍', { size: 6, font: 'do-hyeon' }), text('b1', '도시락과 물을 챙겨 와요. 비가 오면 다음 주로 미뤄요.', { y: 40, size: 2.5 }), foot('f1', '우리초 3학년', { foot: 'text', size: 5 }));
  const fonts = deckFonts([slide]), { slides: [made] } = restyleDeck([slide], { titleFont: 'jua', bodyFont: 'pretendard' });
  assert.equal(fonts.title, 'do-hyeon');
  assert.deepEqual(made.items.map((it) => it.font), ['pretendard', 'jua', 'pretendard', 'pretendard']);
  // 도형 글뿐인 장에서는 도형 글이 제목이 될 수 있지만 쪽 번호는 되지 않는다
  const only = restyleDeck([page(box('s1', '표지 제목', { size: 8 }), foot('f1', '우리초', { foot: 'text', size: 8 }))], { titleFont: 'jua' }).slides[0];
  assert.deepEqual(only.items.map((it) => it.font), ['jua', 'pretendard']);
});

test('로고 자리를 찾을 때 도형 글은 도형 전체를 본다', () => {
  const wide = box('s1', '짧은 글', { x: 84, y: 12, w: 30, h: 22 }), [l, t, r, b] = inkExtent(wide, WIDE);
  assert.ok(Math.abs(r - l - 30) < 0.01 && Math.abs((b - t) * WIDE - 22) < 0.01);
  const { slides: [made], moved } = placeLogo([page(text('t1', '가운데 글', { y: 50 }), wide)], { url: 'data:image/png;base64,AAAA', ratio: 1 }, { home: 'tr', aspect: WIDE });
  const logo = made.items.at(-1);
  assert.equal(moved, 1);
  assert.ok(logo.x < 50 || logo.y > 50);
});

test('틀의 도형에 글을 쓴 장도 모양을 바꾸면 그 도형의 새 자리로 간다', () => {
  configure({ aspect: WIDE, layouts: SHARED_LAYOUTS });
  try {
    let tried = 0;
    for (const layout of layoutList().filter((l) => typeof l.items === 'function' && !l.paper && !l.poster)) {
      const items = layoutItems(layout.id).map((it, i) => ({ ...it, id: `e${String(i).padStart(10, '0')}` }));
      const at = items.findIndex((it, i) => it.t === 'shape' && it.w > 10 && it.w < 90 && it.h > 10 && worded(it, '글') && items.filter((o) => o.t === 'shape' && o.shape === it.shape && Math.abs(o.x - it.x) < 1 && Math.abs(o.y - it.y) < 3).length === 1);
      if (at < 0) continue;
      const own = items.slice();
      own[at] = clean({ ...worded(items[at], '도형에 쓴 글', { size: 2.4 }), id: items[at].id });
      own.push(foot('f000000001', '1'));
      const before = [{ id: 'p0000000001', bg: layout.bg, items }], after = [{ id: 'p0000000001', bg: layout.bg, items: own }], seen = sourcesOf(after);
      assert.equal(seen[0]?.id, sourcesOf(before)[0]?.id, layout.id);
      const turn = (slides, sources) => { configure({ aspect: 3 / 4, layouts: SHARED_LAYOUTS }); try { return refitDeck(slides, sources, WIDE, 3 / 4)[0].items; } finally { configure({ aspect: WIDE, layouts: SHARED_LAYOUTS }); } };
      const plain = turn(before, sourcesOf(before)).find((it) => it.id === items[at].id), all = turn(after, seen), made = all.find((it) => it.id === items[at].id);
      if (!plain) continue;
      assert.ok(shaped(made), layout.id);
      assert.deepEqual([made.text, made.x, made.y, made.w, made.h, made.bgc], ['도형에 쓴 글', plain.x, plain.y, plain.w, plain.h, plain.color], layout.id);
      assert.ok(made.size > 0.9);
      const number = all.filter((it) => it.foot);
      assert.equal(number.length, 1);
      assert.equal(number[0].text, '1');
      if (++tried > 11) break;
    }
    assert.ok(tried > 5, `${tried}`);
  } finally { configure({ aspect: WIDE, layouts: null }); }
});

test('모양을 바꿔 새 자리가 한 줄짜리여도 목록은 줄마다 남는다', () => {
  configure({ aspect: WIDE, layouts: SHARED_LAYOUTS });
  let seen = 0;
  for (const layout of layoutList()) {
    const items = layoutItems(layout.id).map((it, i) => ({ ...it, id: `e${String(i).padStart(10, '0')}` })), at = items.findIndex((it) => it.t === 'text' && !it.room && it.text.includes('\n') && it.size < 4);
    if (at < 0) continue;
    const before = [{ id: 'plist000001', bg: layout.bg, items }], text = '1. 먼저 인사하기\n2. 끝까지 듣기\n3. 함께 치우기';
    const after = [{ ...before[0], items: before[0].items.map((it, i) => (i === at ? clean({ ...it, text, list: true, runs: undefined }) : it)) }], from = sourcesOf(after);
    if (!from[0]) continue;
    for (const aspect of [1, 9 / 16]) {
      configure({ aspect, layouts: SHARED_LAYOUTS });
      let made; try { made = refitDeck(after, from, WIDE, aspect)[0].items; } finally { configure({ aspect: WIDE, layouts: SHARED_LAYOUTS }); }
      const list = made.find((it) => it.list);
      if (!list || !list.text.includes('인사하기') || !list.text.includes('치우기')) continue;         // 틀이 한 글을 여러 칸으로 나눈 것
      assert.ok(list.text.includes('인사하기\n2. 끝까지 듣기\n3. 함께'), `${layout.id} ${aspect} ${list.text}`); seen++;
    }
  }
  assert.ok(seen > 20, String(seen));
});
test('틀을 길쭉한 장에 줄여 넣을 때 글을 담은 도형은 도형처럼 줄어든다', () => {
  const [plain, held] = fitted([{ t: 'shape', shape: 'rect', x: 50, y: 50, w: 40, h: 20 }, { t: 'text', shape: 'rect', text: '글', x: 50, y: 50, w: 40, h: 20, size: 3 }], WIDE, 4);
  assert.deepEqual([held.w, held.h], [plain.w, plain.h]);
  assert.ok(held.size < 3);
});

test('AI 에는 쪽 번호를 보내지 않고, 도형 글은 제목으로 보지 않는다', () => {
  const slide = page(box('s1', '큰 도형 글', { y: 20, size: 8, bgc: '', line: 0.4, lc: '#1c4e8a', color: '#1d2433' }), text('t1', '우리 반 소풍', { y: 30, size: 5 }), foot('f1', '12'));
  assert.deepEqual(rolesOf(slide), ['chip', 'title', 'foot']);
  assert.equal(titleOf(slide), '우리 반 소풍');
  assert.equal(titleOf(page(foot('f1', '12'))), '');
  assert.equal(titleOf(page(foot('f1', '12'), box('s1', '도형 글'))), '도형 글');
  const ctx = editContext([slide], 0, { aspect: WIDE });
  assert.deepEqual(ctx.request.slides[0].items.map((e) => e.text), ['큰 도형 글', '우리 반 소풍']);
  assert.equal(ctx.keyOf(0, 2), '');
  const answer = checkEdits({ ops: [{ op: 'text', item: 'p1.3', text: '99' }, { op: 'remove', item: 'p1.3' }, { op: 'text', item: 'p1.1', text: '고친 글' }] }, ctx, { slides: [slide] });
  assert.equal(answer.dropped.length, 2);
  const { slides: [made] } = applyEdits([slide], answer.ops, ctx);
  assert.deepEqual(made.items.map((it) => it.text), ['고친 글', '우리 반 소풍', '12']);
  assert.deepEqual([made.items[0].shape, made.items[0].h, made.items[0].lc], ['round', 30, '#1c4e8a']);
  assert.deepEqual(made.items[2], slide.items[2]);
});

test('AI 가 목록의 글을 바꿔도 목록으로 남고 번호가 이어진다', () => {
  const slide = page(text('l1', '준비물\n1. 물\n2. 모자', { list: true })), ctx = editContext([slide], 0, { aspect: WIDE });
  const change = (words) => applyEdits([slide], [{ op: 'text', item: 'p1.1', text: words }], ctx).slides[0].items[0];
  for (const [words, want] of [
    ['준비물\n1. 물병\n3. 모자\n3. 우산', '준비물\n1. 물병\n2. 모자\n3. 우산'],
    ['준비물\n물병\n모자\n우산', '준비물\n1. 물병\n2. 모자\n3. 우산'],
    ['챙길 것\n- 물병\n- 모자', '챙길 것\n1. 물병\n2. 모자'],
  ]) { const it = change(words); assert.equal(it.text, want); assert.equal(it.list, true); }
});

test('AI 가 도형 글의 크기를 고르면 줄이기 전의 크기를 잊는다', () => {
  const slide = page(box('s1', '긴 글이라 줄어든 글', { size: 2.4, most: 4 })), ctx = editContext([slide], 0, { aspect: WIDE });
  assert.equal(slide.items[0].most, 4);
  const made = applyEdits([slide], [{ op: 'style', item: 'p1.1', style: { size: 2 } }], ctx).slides[0].items[0];
  assert.equal(made.size, 2);
  assert.equal(made.most, undefined);
});

test('스타일을 옮겨도 도형 글은 읽히고, 다른 꾸밈만 바꿀 때는 줄어든 크기를 지킨다', () => {
  const navy = box('s1', '긴 글이라 줄어든 글', { size: 2.4, most: 4, bgc: '#1c3d8f', color: '#ffffff' }), shape = (more) => styleOf(clean({ id: 'e0shape0001', t: 'shape', shape: 'rect', x: 50, y: 50, w: 20, h: 20, ...more }));
  const white = applyStyle(navy, shape({ color: '#ffffff' }), '#1d2433'); assert.equal(white.bgc, '#ffffff'); assert.ok(contrast(white.color, '#ffffff') > 4.5, white.color);
  const hollow = applyStyle(navy, shape({ color: '#e03131', hollow: true, line: 0.4, lc: '#e03131' }), '#1d2433'); assert.equal(hollow.bgc || '', ''); assert.ok(contrast(hollow.color, '#ffffff') > 4.5, hollow.color);
  const sized = applyStyle(navy, styleOf(text('t1', '작은 글', { size: 3 }))); assert.deepEqual([sized.size, sized.most], [3, undefined]);
  for (const [key, value] of [['align', 'l'], ['op', 0.5], ['bold', true], ['color', '#ffd43b']]) { const made = restyle(navy, key, value); assert.notEqual(made, navy, key); assert.deepEqual([made.size, made.most], [2.4, 4], key); }
  assert.deepEqual([restyle(navy, 'size', 3).size, restyle(navy, 'size', 3).most], [3, undefined]);
});

test('명단: 쪽 번호와 목록의 머리표는 바꿀 자리가 아니고, 도형 글에는 이름이 들어간다', () => {
  const slide = page(box('s1', '김나래'), text('l1', '1. 이름\n2. 꿈', { list: true }), foot('f1', '3번', { foot: 'text' }));
  const spots = spotsOf(slide);
  assert.deepEqual(spots.map((s) => s.key), ['0', '1']);
  assert.deepEqual(spots[1].words.map((w) => w.text), ['이름', '꿈']);
  const roster = readRoster('이름\t번호\n강하늘\t7'), links = guessSpots(slide, roster);
  assert.ok(links.flat().every((ref) => ref.key !== '2'));
  const made = makeSlide(slide, roster, 0, [[{ key: '0', start: 0, end: 3 }, { key: '1', start: 3, end: 5 }], []]).page.items;
  assert.deepEqual([made[0].text, made[0].shape, made[0].bgc, made[0].h], ['강하늘', 'round', '#1c4e8a', 30]);
  assert.deepEqual([made[1].text, made[1].list], ['1. 강하늘\n2. 꿈', true]);
  assert.equal(made[2].text, '3번');
});

test('찾아 바꾸기: 도형 글은 바꾸고 쪽 번호와 머리표는 그대로 둔다', () => {
  const slide = page(box('s1', '1 모둠'), text('l1', '1. 물 1병\n2. 모자', { list: true, runs: [{ s: 3, e: 4, b: true }] }), foot('f1', '1'));
  assert.deepEqual(findText([slide], { find: '1' }), { total: 2, slides: [{ index: 0, count: 2 }] });
  const { slides: [made], count } = replaceText([slide], { find: '1', replace: '12' });
  assert.equal(count, 2);
  assert.deepEqual(made.items.map((it) => it.text), ['12 모둠', '1. 물 12병\n2. 모자', '1']);
  assert.equal(made.items[0].shape, 'round');
  assert.deepEqual(made.items[1].runs, [{ s: 3, e: 4, b: true }]);
  assert.equal(made.items[1].list, true);
});

test('개요에 보내는 글과 읽는 시간에서 쪽 번호를 뺀다', () => {
  const slide = page(text('t1', '봄 소풍'), box('s1', '준비물'), foot('f1', '우리초등학교 3학년', { foot: 'text' }));
  const out = drawingText([slide]);
  assert.ok(out.includes('봄 소풍') && out.includes('준비물') && !out.includes('우리초등학교'));
  assert.equal(drawingText([page(foot('f1', '3'))]), '');
  assert.equal(readSeconds(slide), readSeconds(page(...slide.items.slice(0, 2))));
  assert.equal(readSeconds(page(foot('f1', '3'))), 0);
});

test('같이 고치기: 새 표시를 모르는 판이 있으면 지문을 견주지 않고, 그 판이 지운 것으로 보낸 칸은 지키며, 아는 판은 지울 수 있다', async () => {
  for (const cap of ['shapetext', 'list', 'foot', 'go']) assert.ok(CO_CAPS.includes(cap));
  const listeners = new Set();
  const join = () => { let me; return { send: (m) => { for (const f of listeners) if (f !== me) setTimeout(() => f(structuredClone(m)), 0); }, on: (f) => { me = f; listeners.add(f); return () => listeners.delete(f); }, close() {} }; };
  const items = [box('s000000001', '도형 글', { line: 0.4, lc: '#d9480f', go: 'https://example.com/' }), text('l000000001', '1. 물', { list: true }), foot('f000000001')], sid = 'p0000000001';
  const state = { ratio: '16:9', slides: [cleanDesign(page(...items), { keepSpaces: true })] }, heard = [];
  const host = createCoSession({ role: 'host', wire: createWire(join(), { me: 'host00000001' }), me: { id: 'host00000001', name: '선생님' }, doc: { words: true, read: () => structuredClone(state), ready: () => true, apply() {}, info: () => ({}) }, beat: 20, delay: 5 });
  const guest = createWire(join(), { me: 'guest0000001' });
  guest.on((m) => heard.push(m));
  const wait = () => new Promise((r) => setTimeout(r, 180)), old = CO_CAPS.filter((c) => !['shapetext', 'list', 'foot', 'go'].includes(c));
  const ops = [{ o: 'item', s: sid, i: items[0].id, set: { x: 40 }, unset: ['shape', 'line', 'lc', 'h', 'go', 'bold'] }, { o: 'item', s: sid, i: items[1].id, set: { x: 41 }, unset: ['list'] }, { o: 'item', s: sid, i: items[2].id, set: { x: 90 }, unset: ['foot'] }];
  const send = async (caps, n) => { heard.length = 0; guest.send({ k: 'hello', name: '친구', caps }); guest.send({ k: 'op', n, name: '친구', ops }); await wait(); return heard.find((m) => m.k === 'commit' && m.n === n)?.ops.map((op) => op.unset); };
  try {
    assert.deepEqual(await send(old, 1), [['bold'], [], []]);
    assert.ok(heard.filter((m) => m.k === 'peers').slice(-2).every((m) => m.hash === undefined));
    assert.deepEqual(await send([...CO_CAPS], 2), ops.map((op) => op.unset));
    assert.ok(heard.filter((m) => m.k === 'peers').some((m) => typeof m.hash === 'string'));
  } finally { host.close(); guest.close(); }
});
