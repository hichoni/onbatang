import test from 'node:test';
import assert from 'node:assert/strict';
import { pointIn } from '../src/alpha-hit.js';

const near = (got, want) => { for (const k of Object.keys(want)) assert.ok(Math.abs(got[k] - want[k]) < 1e-9, `${k}: ${got[k]} (${want[k]})`); };

test('가득 채운 그림에서 누른 점의 자리: 비율이 다르면 넘치는 쪽이 양쪽으로 똑같이 잘려 있다', () => {
  near(pointIn({ x: 0, y: 0 }, { w: 100, h: 50 }, 2), { u: 0.5, v: 0.5, w: 100, h: 50 });
  near(pointIn({ x: -50, y: 25 }, { w: 100, h: 50 }, 2), { u: 0, v: 1 });
  near(pointIn({ x: -50, y: 0 }, { w: 100, h: 100 }, 2), { u: 0.25, v: 0.5, w: 200, h: 100 });       // 옆이 잘린다
  near(pointIn({ x: 0, y: -50 }, { w: 100, h: 100 }, 0.5), { u: 0.5, v: 0.25, w: 100, h: 200 });      // 위아래가 잘린다
});
test('자른 그림에서는 잘라 남긴 칸 안의 자리다', () => {
  near(pointIn({ x: -50, y: -25 }, { w: 100, h: 50 }, 1, { x: 0.2, y: 0.1, w: 0.5, h: 0.25 }), { u: 0.2, v: 0.1, w: 200, h: 200 });
  near(pointIn({ x: 50, y: 25 }, { w: 100, h: 50 }, 1, { x: 0.2, y: 0.1, w: 0.5, h: 0.25 }), { u: 0.7, v: 0.35 });
});
