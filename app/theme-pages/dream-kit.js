// dream.js 의 세 테마가 함께 쓰는 작은 도구: 제목, 번호, 사진 틀. 길이는 studio/kit.js 처럼 장의 너비가 100 이다.
import { TITLE_FONT } from '../templates.js';

export const INK = '#14215a';
export const WHITE = '#ffffff';
export const SUN = '#ffc93c';

/**
 * 제목(그 장에서 가장 큰 글)과 짧은 밑줄. 둘째 줄은 표지처럼 강조색. 돌려주는 값은 밑줄 아래 끝의 y.
 * o: x · y · w · size · color · second(둘째 줄 색) · bar(밑줄 색, false 면 없음) · align
 */
export function title(s, t, text, o = {}) {
  const { x = s.pick(6.8, 8), y = s.pick(6, 8.5, 15), w = s.pick(60, 84), size = s.pick(6.2, 8.8, 10), color = INK, second = t.id === 'tdream' ? '#0f8a5f' : t.accent, bar = t.bar, align = 'l' } = o;
  const cut = text.indexOf('\n') + 1;
  const end = s.text(text, x, y, w, size, { color, align, font: TITLE_FONT, lh: 1.2, ...(cut && second !== color ? { runs: [{ s: cut, e: text.length, c: second }] } : {}) });
  if (!bar) return end;
  const bw = s.pick(11, 16, 17), bh = s.pick(1.4, 1.9, 2);
  s.shape('pill', align === 'c' ? x + (w - bw) / 2 : x, end + bh * 0.6, bw, bh, bar);
  return end + bh * 1.6;
}

/** 번호 동그라미(왼쪽 위 x, y 와 지름 d) */
export function num(s, n, x, y, d, color, ink = WHITE) {
  s.dot(x + d / 2, y + d / 2, d, color);
  const size = Math.max(2.6, d * 0.54);
  s.text(String(n), x + d / 2 - 5, y + d / 2 - size * 0.65, 10, size, { bold: true, color: ink, align: 'c' });
}

/** 사진 틀 하나: 가운데 점과 너비, 틀 안의 그림, 아래 글. 기울이면 그림과 글도 함께 기운다. */
export function photo(s, cx, cy, w, color, art, cap, rot = 0, size = w * 0.115) {
  const a = (rot * Math.PI) / 180, at = (dy) => [cx - Math.sin(a) * dy, cy + Math.cos(a) * dy], k = Math.max(2.6, size);
  s.shape('frame', cx - w / 2, cy - w * 0.55, w, w * 1.1, color, { rot });
  const p = w * 0.48, [px, py] = at(-w * 0.075), [tx, ty] = at(w * 0.392);
  s.art(art, px - p / 2, py - p / 2, p, undefined, { rot });
  s.text(cap, tx - Math.max(10, w * 0.92) / 2, ty - k * 0.65, Math.max(10, w * 0.92), k, { bold: true, color: INK, align: 'c', rot });
}
