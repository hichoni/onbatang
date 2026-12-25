// 맞춤선(src/guides.js): 화면 없이 붙는 자리와 그릴 선만 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {SNAP_PX, snapReach, visualBox, unionBox, shiftBox, guideField, snapMove, snapResize, guideMarks} from '../src/guides.js';
import {resizeItemFromHandle} from '../src/resize.js';
import {cleanItem} from '../src/model.js';

const rect = {width: 1000, height: 500}, tol = snapReach(rect);
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} ≈ ${b}`);
const box = (l, t, w, h) => ({l, r: l + w, t, b: t + h});

test('the catch distance is six screen pixels of the page as it is shown now', () => {
  assert.equal(SNAP_PX, 6);
  near(tol.x, 0.6); near(tol.y, 1.2);
  const zoomed = snapReach({width: 4000, height: 2000});
  near(zoomed.x, 0.15); near(zoomed.y, 0.3);
  const field = guideField([box(20, 20, 10, 10)]);
  assert.ok(snapMove(box(20.4, 60, 7, 7), field, tol).dx < 0, 'caught at 100%');
  assert.equal(snapMove(box(20.4, 60, 7, 7), field, zoomed).dx, 0, 'the same distance is free when enlarged');
});

test('moving snaps edges to edges and middles to middles of other pieces, and nothing else', () => {
  const field = guideField([box(20, 20, 10, 10)]);
  for (const [l, want] of [[20.3, 20], [30.4, 30], [12.8, 13], [22.7, 23]]) near(snapMove(box(l, 60, 7, 7), field, tol).dx, want - l);
  // middle to middle: 25
  near(snapMove(box(20.9, 60, 8, 7), field, tol).dx, 0.1);
  const out = snapMove(box(20.3, 30.5, 7, 7), field, tol);
  near(out.dx, -0.3); near(out.dy, -0.5);
  assert.deepEqual([snapMove(box(40, 60, 7, 7), field, tol).dx, snapMove(box(40, 60, 7, 7), field, tol).dy], [0, 0]);
});

test('the page edges and centre catch too; the page centre wins a tie', () => {
  const none = guideField([]);
  near(snapMove(box(0.5, 99.1 - 20, 20, 20), none, tol).dx, -0.5);
  near(snapMove(box(0.5, 99.1 - 20, 20, 20), none, tol).dy, 0.9);
  near(snapMove(box(40.4, 40.7, 20, 20), none, tol).dx, -0.4);
  const tied = snapMove(box(40.4, 5, 20, 20), guideField([box(40, 60, 20, 10)]), tol);
  near(tied.dx, -0.4);
  assert.equal(tied.hold.x.rank, 0);
});

test('the nearest target is chosen, and a caught place does not flicker between two close targets', () => {
  const field = guideField([box(20, 10, 10, 5), box(20.5, 80, 13, 5)]);
  near(snapMove(box(20.1, 40, 7, 7), field, tol).dx, -0.1);
  near(snapMove(box(20.45, 40, 7, 7), field, tol).dx, 0.05);
  // Around the halfway point the first catch is kept until the other one is clearly nearer.
  let hold = snapMove(box(20.1, 40, 7, 7), field, tol).hold;
  for (const l of [20.24, 20.26, 20.24, 20.27]) {
    const out = snapMove(box(l, 40, 7, 7), field, tol, hold);
    near(l + out.dx, 20); hold = out.hold;
  }
  const over = snapMove(box(20.42, 40, 7, 7), field, tol, hold);
  near(20.42 + over.dx, 20.5);
});

test('equal gaps: between two neighbours and next to a row, with markers for both gaps', () => {
  const field = guideField([box(10, 40, 10, 10), box(60, 40, 10, 10)]);
  const middle = box(35.3, 41, 10, 9), out = snapMove(middle, field, tol);
  near(middle.l + out.dx, 35);
  const marks = guideMarks(shiftBox(middle, out.dx, 0), field, snapReach(rect, .35));
  assert.deepEqual(marks.gaps.map(g => [g.axis, g.from, g.to].join()), ['x,20,35', 'x,45,60']);
  // A row with gaps of 5: the next one lands 5 away, on either side.
  const row = guideField([box(20, 40, 12, 10), box(37, 40, 13, 10)]);
  near(55.4 + snapMove(box(55.4, 42, 7, 7), row, tol).dx, 55);
  near(7.7 + snapMove(box(7.7, 42, 7, 7), row, tol).dx, 8);
  // A piece in another row does not make a gap.
  assert.equal(snapMove(box(55.4, 70, 7, 7), row, tol).dx, 0);
});

test('rotated pieces are compared by the box you see', () => {
  const turned = visualBox({x: 50, y: 50, w: 200, h: 100, rot: 90}, rect);
  near(turned.l, 45); near(turned.r, 55); near(turned.t, 30); near(turned.b, 70);
  const field = guideField([turned]);
  near(snapMove(box(55.3, 5, 6, 6), field, tol).dx, -0.3);
  assert.deepEqual(unionBox([box(1, 2, 3, 4), box(10, 1, 1, 1)]), {l: 1, r: 11, t: 1, b: 6});
  assert.equal(unionBox([]), null);
});

test('guide lines span every aligned piece and the page centre is marked as such', () => {
  const field = guideField([box(20, 10, 10, 10), box(20, 80, 16, 10)]);
  const {lines} = guideMarks(box(20, 45, 7, 7), field, snapReach(rect, .35));
  assert.deepEqual(lines, [{axis: 'x', at: 20, page: '', from: 10, to: 90}]);
  const page = guideMarks(box(40, 0, 20, 10), guideField([]), snapReach(rect, .35)).lines;
  assert.deepEqual(page.map(l => [l.axis, l.at, l.page]), [['x', 50, 'center'], ['y', 0, 'edge']]);
});

const shape = patch => cleanItem({t: 'shape', layout: 'slide', shape: 'rect', x: 50, y: 50, w: 20, h: 20, color: '#334455', ...patch});
function resized(item, handle, dx, dy, field, extra = {}) {
  const w = item.w / 100 * rect.width, h = item.h / 100 * rect.height;
  const pull = snapResize({x: item.x, y: item.y, w, h, rot: item.rot, handle, ...extra}, rect, dx, dy, field, tol);
  const next = resizeItemFromHandle(item, {width: w, height: h, stageWidth: rect.width, stageHeight: rect.height, handle, dx: pull.dx, dy: pull.dy, ...extra});
  return {pull, next, box: visualBox({x: next.x, y: next.y, w: next.w / 100 * rect.width, h: next.h / 100 * rect.height, rot: next.rot}, rect)};
}

test('resizing catches the held edge, keeps the opposite one, and works for every handle', () => {
  const field = guideField([box(70, 5, 10, 10), box(25, 85, 5, 5)]);
  let out = resized(shape(), 'wide', 97, 0, field);
  near(out.box.r, 70, .001); near(out.box.l, 40, .001);
  out = resized(shape(), 'se', 97, 122, field);
  near(out.box.r, 70, .001); near(out.box.b, 85, .001);
  out = resized(shape(), 'left', -98, 0, field);
  near(out.box.l, 30, .001); near(out.box.r, 60, .001);
  out = resized(shape(), 'top', 0, -127, field);
  near(out.box.t, 15, .001); near(out.box.b, 60, .001);
});

test('a kept ratio, a kept centre and a tilted piece follow the nearest single target', () => {
  const field = guideField([box(70, 5, 10, 10)]);
  let out = resized(shape(), 'se', 98, 40, field, {proportional: true});
  near(out.box.r, 70, .001);
  near(out.next.w / out.next.h, 1, .001);
  out = resized(shape(), 'wide', 97, 0, field, {centered: true});
  near(out.box.r, 70, .001); near(out.box.l, 30, .001);
  const tilted = shape({rot: 30}), free = visualBox({x: 50, y: 50, w: 200, h: 100, rot: 30}, rect);
  const target = guideField([box(free.r + 3, 5, 10, 10)]);
  out = resized(tilted, 'wide', 30 * Math.cos(Math.PI / 6), 30 * Math.sin(Math.PI / 6), target);
  assert.ok(out.pull.hold.x, 'caught');
  near(out.box.r, free.r + 3, .01);
});

test('collecting targets once and moving stays cheap with 160 pieces', () => {
  const boxes = Array.from({length: 160}, (_, i) => box((i % 16) * 6, Math.floor(i / 16) * 9.7, 5, 8));
  const start = performance.now(), field = guideField(boxes);
  for (let i = 0; i < 300; i++) { const q = box(i / 4, i / 4, 7, 7), s = snapMove(q, field, tol); guideMarks(shiftBox(q, s.dx, s.dy), field, tol); }
  assert.ok((performance.now() - start) / 300 < 4, 'well inside one 16ms frame');
});
