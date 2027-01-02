// 틀을 제 모양이 아닌 장에 놓을 때: 찌그러뜨리지 않고 통째로 줄여 가운데에 놓는다. DOM 을 쓰지 않는 순수 함수.
import { shaped } from '../src/model.js';

/** items(틀이 돌려준 것)를 own(틀의 가로 ÷ 세로)에서 aspect 모양의 장으로 옮긴다. 도형(글을 담은 도형도)의 높이만 장 너비에 대한 값이고, 나머지 높이는 세로의 % 다. */
export function fitted(items, own, aspect) {
  if (!(aspect > 0) || Math.abs(aspect - own) < 1e-6) return items;
  const k = Math.min(1, own / aspect), m = Math.min(1, aspect / own);
  return items.map((it) => ({ ...it, x: 50 + (it.x - 50) * k, y: 50 + (it.y - 50) * m, w: it.w * k,
    ...(it.size ? { size: it.size * k } : {}), ...(it.h ? { h: it.h * (it.t === 'shape' || shaped(it) ? k : m) } : {}) }));
}
const WIDEST = 2.2, TALLEST = 0.5;
/** 화면과 종이 모양까지만 자리를 다시 잡는 틀을, 현수막처럼 아주 길쭉한 장에서도 쓸 수 있게 감싼다. */
export const fitExtreme = (draw) => (aspect) => (aspect > WIDEST ? fitted(draw(16 / 9), 16 / 9, aspect) : aspect < TALLEST ? fitted(draw(9 / 16), 9 / 16, aspect) : draw(aspect));
/** 이 모양의 장에 틀이 제 자리를 따로 가지고 있는지(현수막처럼 길쭉하면 가까운 모양을 통째로 줄여 쓴다). */
export const plansFor = (aspect) => aspect >= TALLEST && aspect <= WIDEST;
