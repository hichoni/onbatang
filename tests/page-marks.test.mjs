import test from 'node:test';
import assert from 'node:assert/strict';
import { MARK_TEXT, carryMarks, hasMarks, isMark, markText, numberPages, placeMarks, readMarks, removeMarks, reseatMarks, withoutCount } from '../app/page-marks.js';
import { cleanDesign, carryTitle } from '../src/model.js';
import { addSlide, copySlide } from '../app/designs.js';
import { emptyAiPage } from '../app/ai-insert.js';
import { gaiLessonContext } from '../app/gai-maker.js';
import { COMBOS, planMotion } from '../src/motion.js';

const W = 16 / 9;
let n = 0;
const text = (words, o = {}) => ({ id: `etext${String(++n).padStart(6, '0')}`, t: 'text', text: words, x: 50, y: 40, w: 60, size: 6, align: 'c', ...o });
const page = (k, items = [text(`제목 ${k}`)], o = {}) => cleanDesign({ id: `ppage${String(k).padStart(6, '0')}`, bg: 'cream', items, ...o }, { keepSpaces: true });
const four = () => [1, 2, 3, 4].map((k) => page(k));
const numbers = (slides) => slides.map((s) => s.items.filter((it) => isMark(it) && it.foot !== 'text').map((it) => it.text).join());
const words = (slides) => slides.map((s) => s.items.filter((it) => it.foot === 'text').map((it) => it.text).join());

test('번호의 모양', () => {
  assert.deepEqual(['n', 'nt', 'p', 'n0', 'nt0', 'p0'].map((kind) => markText(kind, 3, 12)), ['3', '3 / 12', '3쪽', '2', '2 / 11', '2쪽']);
});
test('모든 장에 놓고, 다시 놓으면 바꾸고, 모두 뺀다. 받은 장은 건드리지 않는다', () => {
  const base = four(), copy = JSON.stringify(base), made = placeMarks(base, { number: 'nt', text: '우리초  3학년 2반', aspect: W });
  assert.equal(JSON.stringify(base), copy); assert.deepEqual([made.placed, made.skipped, made.moved], [4, 0, 0]);
  assert.deepEqual(numbers(made.slides), ['1 / 4', '2 / 4', '3 / 4', '4 / 4']); assert.deepEqual(words(made.slides), Array(4).fill('우리초 3학년 2반'));
  const again = placeMarks(made.slides, { number: 'p', aspect: W }); assert.deepEqual(numbers(again.slides), ['1쪽', '2쪽', '3쪽', '4쪽']); assert.deepEqual(words(again.slides), ['', '', '', '']);
  const mark = made.slides[0].items.find((it) => it.foot === 'nt'); assert.equal(again.slides[0].items.find(isMark).id, mark.id, '같은 이름표를 그대로 쓴다');
  const off = removeMarks(made.slides); assert.equal(hasMarks(off), false); assert.deepEqual(off.map((s) => s.items), base.map((s) => s.items)); assert.equal(removeMarks(base), base);
  assert.equal(placeMarks(base, { text: 'ㄱ'.repeat(80), aspect: W }).slides[0].items.at(-1).text.length, MARK_TEXT);
});
test('장을 옮기고 지우고 숨기면 번호가 따라 바뀐다. 바뀐 것이 없으면 받은 목록 그대로', () => {
  const { slides } = placeMarks(four(), { number: 'nt', aspect: W });
  assert.equal(numberPages(slides), slides); const plain = four(); assert.equal(numberPages(plain), plain);
  const turned = numberPages([slides[2], slides[0], slides[1], slides[3]]); assert.deepEqual(numbers(turned), ['1 / 4', '2 / 4', '3 / 4', '4 / 4']); assert.equal(turned[3], slides[3], '안 바뀐 장은 같은 객체');
  assert.deepEqual(numbers(numberPages([slides[0], slides[3]])), ['1 / 2', '2 / 2']);
  assert.deepEqual(numbers(numberPages(slides.map((s, i) => (i === 1 ? { ...s, hidden: true } : s)))), ['1 / 3', '2 / 3', '2 / 3', '3 / 3'], '숨긴 장은 세지 않는다');
});
test('첫 장은 빼고, 둘째 장부터 1로 센다', () => {
  const { slides } = placeMarks(four(), { number: 'nt', zero: true, skipFirst: true, aspect: W });
  assert.deepEqual(numbers(slides), ['', '1 / 3', '2 / 3', '3 / 3']);
  const look = readMarks(slides, W); assert.deepEqual([look.number, look.zero, look.skipFirst, look.spot, look.size], ['nt', true, true, 'br', 'm']);
});
test('읽은 모양을 그대로 다시 놓으면 같은 결과가 나온다', () => {
  for (const aspect of [W, 1, 210 / 297, 4 / 3]) for (const size of ['s', 'm', 'l']) {
    const first = placeMarks(four(), { number: 'n', spot: 'tc', text: '우리초', textSpot: 'bl', size, aspect }), look = readMarks(first.slides, aspect);
    assert.equal(look.size, size); assert.deepEqual(placeMarks(first.slides, { ...look, aspect }).slides, first.slides, `${aspect} ${size}`);
  }
  assert.equal(readMarks(four(), W), null);
});
test('글이 있는 자리는 비켜 놓고, 어두운 바탕과 사진 위에서는 잘 보이는 색으로 적는다', () => {
  const busy = page(1, [text('출처: 학급 회의록', { x: 88, y: 93, w: 22, size: 3, align: 'r' })]), dark = page(2, [text('제목', { color: '#ffffff' })], { bg: '#1d2433' });
  const band = page(3, [{ id: 'eshape000001', t: 'shape', shape: 'rect', x: 50, y: 92, w: 100, h: 20, color: '#14213d' }, text('제목')]);
  const made = placeMarks([busy, dark, band], { number: 'n', aspect: W }); assert.equal(made.moved, 1);
  const [a, b, c] = made.slides.map((s) => s.items.find(isMark)); assert.ok(a.x < 20, '왼쪽으로 옮겼다'); assert.equal(b.color, '#ffffff'); assert.equal(c.color, '#ffffff'); assert.ok(c.x > 80);
});
test('웹사이트 장에는 놓지 않지만 한 장으로 센다', () => {
  const made = placeMarks([page(1), page(2, [], { web: { url: 'https://example.com/' } }), page(3)], { number: 'n', aspect: W });
  assert.deepEqual(numbers(made.slides), ['1', '', '3']); assert.equal(made.skipped, 1);
});
test('새 장에도 이어 놓고, 몇 장에만 놓은 자료에는 끼어들지 않는다', () => {
  const { slides } = placeMarks(four(), { number: 'n', text: '우리초', skipFirst: true, aspect: W }), grow = (list, made) => numberPages(carryMarks(made, list, W));
  assert.deepEqual(numbers(grow(slides, addSlide(slides, 1, 'cream')[0])), ['', '2', '3', '4', '5']); assert.equal(words(grow(slides, addSlide(slides, 1, 'cream')[0]))[2], '우리초');
  assert.deepEqual(numbers(grow(slides, copySlide(slides, 2)[0])), ['', '2', '3', '4', '5']);
  const few = placeMarks(four(), { number: 'n', at: 2, aspect: W }).slides; assert.deepEqual(numbers(few), ['', '', '3', '']); assert.deepEqual(numbers(grow(few, addSlide(few, 3, 'cream')[0])), ['', '', '3', '', '']);
});
test('여러 파트로 된 자료에서는 전체 차례로 센다', () => {
  const all = [1, 2, 3, 4, 5].map((k) => page(k)), mine = placeMarks(all.slice(3), { number: 'nt', aspect: W, all }).slides;
  assert.deepEqual(numbers(mine), ['4 / 5', '5 / 5']); assert.equal(numberPages(mine, [...all.slice(0, 3), ...mine]), mine);
});
test('장의 모양을 바꾸면 새 모양의 같은 자리에 놓는다. 손으로 고른 글꼴은 남는다', () => {
  const made = placeMarks(four(), { number: 'n', spot: 'br', aspect: W }).slides.map((s, i) => (i ? s : { ...s, items: s.items.map((it) => (isMark(it) ? { ...it, bold: true } : it)) }));
  const tall = reseatMarks(made, made, W, 210 / 297), mark = tall[0].items.find(isMark), want = placeMarks(four(), { number: 'n', spot: 'br', aspect: 210 / 297 }).slides[0].items.find(isMark);
  assert.deepEqual([mark.x, mark.y, mark.w, mark.size, mark.bold], [want.x, want.y, want.w, want.size, true]); assert.deepEqual(numbers(tall), ['1', '2', '3', '4']);
  const plain = four(); assert.equal(reseatMarks(plain, plain, W, 1), plain);
});
test('쪽 번호만 있는 장은 빈 장으로 보고, 틀을 바꿀 때 제목으로 옮기지 않는다', () => {
  const [blank] = placeMarks([page(1, [])], { number: 'n', text: '우리초 3학년', aspect: W }).slides; assert.equal(emptyAiPage(blank), true); assert.equal(emptyAiPage(page(1)), false);
  const to = [text('여기에 제목을 적어요', { size: 8 })]; assert.equal(carryTitle(blank.items, to).title, ''); assert.equal(carryTitle([...blank.items, text('가을 운동회 안내')], to).title, '가을 운동회 안내');
});
test('쪽 번호는 조합 효과와 움직임 다듬기에서 움직이지 않고, 만들기 도우미에 보내는 글에도 들어가지 않는다', () => {
  const { slides: [slide] } = placeMarks([page(1, [text('가을 운동회', { size: 9, y: 30 }), text('모두 함께 달려요', { size: 3, y: 60 })])], { number: 'n', text: '우리초 3학년', aspect: W });
  for (const pa of COMBOS.map((c) => c.id)) {
    const plan = planMotion({ ...slide, pa }), moved = new Set([...plan.auto, ...plan.clicks, ...plan.loops].map((v) => v.i));
    slide.items.forEach((it, i) => { if (isMark(it)) assert.equal(moved.has(i), false, `${pa} ${it.text}`); });
  }
  assert.ok(planMotion({ ...slide, items: slide.items.map((it) => (isMark(it) ? { ...it, an: 'fade' } : it)) }).auto.length === 2, '직접 고른 움직임은 그대로 한다');
  assert.doesNotMatch(JSON.stringify(gaiLessonContext([{ page: slide }], slide.id, '운동회')), /우리초 3학년/);
});
test('표지를 빼고 세던 자료에서 표지를 지우거나 숨겨도 첫 번호는 1 이다', () => {
  const { slides } = placeMarks(four(), { number: 'nt', zero: true, skipFirst: true, aspect: W }); assert.deepEqual(numbers(slides), ['', '1 / 3', '2 / 3', '3 / 3']);
  assert.deepEqual(numbers(numberPages(slides.slice(1))), ['1 / 3', '2 / 3', '3 / 3']);
  const hidden = numberPages(slides.map((s, i) => (i ? s : { ...s, hidden: true }))); assert.deepEqual(numbers(hidden), ['', '1 / 3', '2 / 3', '3 / 3']);
  assert.deepEqual(numbers(numberPages([slides[1], slides[0], slides[2]])), ['1 / 3', '', '3 / 3']);
  assert.deepEqual(numbers(numberPages([slides[0], ...numberPages(slides.slice(1))])), ['', '1 / 3', '2 / 3', '3 / 3'], '표지를 되살리면 다시 표지를 빼고 센다');
});
test('두 장이 같은지 볼 때 쪽 번호의 수는 보지 않는다', () => {
  const { slides } = placeMarks(four(), { number: 'n', text: '우리초', aspect: W }), moved = numberPages([slides[1], slides[0]]), same = (a, b) => JSON.stringify(withoutCount(a)) === JSON.stringify(withoutCount(b));
  assert.notDeepEqual(moved[0], slides[1]); assert.ok(same(moved[0], slides[1])); assert.ok(!same(slides[0], slides[1]));
  const plain = page(9); assert.equal(withoutCount(plain), plain);
});
