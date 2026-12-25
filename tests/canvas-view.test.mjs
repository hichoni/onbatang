// 확대의 셈(app/canvas-view.js): 한 걸음 · 휠 · 두 손가락.
import test from 'node:test';
import assert from 'node:assert/strict';
import {clampZoom, pinchZoom, stepZoom, wheelFactor, ZOOM_MAX, ZOOM_MIN} from '../app/canvas-view.js';

test('확대는 25~400% 안에 머문다', () => {
  assert.equal(clampZoom(0.01), ZOOM_MIN);
  assert.equal(clampZoom(9), ZOOM_MAX);
  assert.equal(clampZoom(1.37), 1.37);
  assert.equal(clampZoom(NaN), 1);
});
test('단추 한 걸음은 다음 눈금으로 가고, 끝에서는 멈춘다', () => {
  assert.equal(stepZoom(1, 1), 1.25);
  assert.equal(stepZoom(1, -1), 0.75);
  assert.equal(stepZoom(1.37, 1), 1.5);        // 휠로 어중간해진 값에서도 눈금으로
  assert.equal(stepZoom(1.37, -1), 1.25);
  assert.equal(stepZoom(4, 1), 4);
  assert.equal(stepZoom(0.25, -1), 0.25);
  let z = 0.25, seen = [];
  while (z < 4) { z = stepZoom(z, 1); seen.push(z); }
  assert.ok(seen.includes(1) && seen.at(-1) === 4);
});
test('휠: 위로 굴리면 커지고, 한 칸은 지나치지 않고, 올렸다 내리면 제자리', () => {
  assert.ok(wheelFactor({deltaY: -100}) > 1.1 && wheelFactor({deltaY: -100}) < 1.3);
  assert.ok(Math.abs(wheelFactor({deltaY: -100}) * wheelFactor({deltaY: 100}) - 1) < 1e-9);
  assert.ok(wheelFactor({deltaY: -2}) < 1.03, '트랙패드의 잔걸음은 조금씩');
  assert.ok(wheelFactor({deltaY: -1, deltaMode: 1}) > 1.1, '줄 단위로 알리는 브라우저');
  assert.equal(wheelFactor({}), 1);
});
test('두 손가락: 벌어진 만큼 커지고 한도를 지킨다', () => {
  assert.equal(pinchZoom(1, 100, 200), 2);
  assert.equal(pinchZoom(2, 200, 100), 1);
  assert.equal(pinchZoom(1, 10, 1000), 4);
  assert.equal(pinchZoom(1, 0, 0), 1);
});
