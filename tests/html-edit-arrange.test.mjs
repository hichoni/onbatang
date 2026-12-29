// HTML 고치기의 정렬 셈(app/html-edit/in-arrange.js)이 온바탕 편집기의 셈(src/model.js)과 같은 답을 내는지 견준다.
// 틀 안에 글자로 넣는 함수라 편집기의 함수를 불러 쓰지 못하고 따로 적어 두었다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {htmlEditArrange} from '../app/html-edit/in-arrange.js';
import {alignBoxes, distributeBoxes} from '../src/model.js';

const rect = (left, top, width, height) => ({left, top, right: left + width, bottom: top + height, width, height});
/** kind 를 눌렀을 때 옮긴 뒤의 가운데들 */
function centers(rects, kind, room) {
  let moved = null; const nodes = rects.map((_, i) => i);
  htmlEditArrange({editing: () => true, finish() {}, movers: () => nodes, room: () => room, carry: (_, by) => { moved = by(rects); }}).hear.arrange({kind});
  return rects.map((r, i) => ({x: r.left + r.width / 2 + moved[i][0], y: r.top + r.height / 2 + moved[i][1]}));
}
const boxes = rects => rects.map(r => ({x: r.left + r.width / 2, y: r.top + r.height / 2, hw: r.width / 2, hh: r.height / 2}));
const near = (a, b, note) => a.forEach((v, i) => assert.ok(Math.abs(v.x - b[i].x) < 1e-6 && Math.abs(v.y - b[i].y) < 1e-6, `${note} ${JSON.stringify([v, b[i]])}`));
const SETS = [
  [rect(10, 20, 100, 50), rect(300, 5, 40, 200), rect(150, 400, 260, 30)],
  [rect(0, 0, 100, 100), rect(20, 20, 300, 60), rect(20, 20, 300, 60), rect(-80, 500, 10, 10), rect(90, 90, 5, 400)],      // 겹친 것, 같은 자리, 화면 밖
  [rect(10, 20, 100, 50), rect(300, 5, 40, 200)],
];

test('여럿 맞추기와 간격 맞추기가 편집기와 같은 자리를 낸다', () => {
  for (const rects of SETS) {
    for (const kind of ['left', 'center', 'right', 'top', 'middle', 'bottom']) near(centers(rects, kind), alignBoxes(boxes(rects), kind), kind);
    near(centers(rects, 'gap-x'), distributeBoxes(boxes(rects), 'x'), 'gap-x'); near(centers(rects, 'gap-y'), distributeBoxes(boxes(rects), 'y'), 'gap-y');
  }
});
test('하나만 고르면 놓인 장에 맞추고, 모르는 신호는 아무것도 옮기지 않는다', () => {
  const one = [rect(500, 300, 200, 100)], room = rect(240, 0, 1440, 1080);
  assert.deepEqual(['left', 'center', 'right', 'top', 'middle', 'bottom'].map(kind => centers(one, kind, room)[0]), [{x: 340, y: 350}, {x: 960, y: 350}, {x: 1580, y: 350}, {x: 600, y: 50}, {x: 600, y: 540}, {x: 600, y: 1030}]);
  for (const kind of ['gap-x', 'gap-y', 'constructor', undefined]) assert.deepEqual(centers(one, kind, room), [{x: 600, y: 350}]);
});
