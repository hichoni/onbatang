// 인터넷 예절 · 디지털 디톡스 · AI와 정보의 내용 장에서 함께 쓰는 도구. 자리는 모두 장의 너비를 100 으로 본 값이다.
import { shapeAsset } from '../../src/shapes.js';
import { TITLE_FONT } from '../templates.js';

export const INK = '#14215a', WHITE = '#ffffff', SUN = '#ffc93c';

/** 도형을 제 비율로: 가운데 점과 너비. more.h 로 높이를 따로 정할 수 있다. */
export function put(s, id, cx, cy, w, color, more = {}) {
  const a = shapeAsset(id), { h = (w * a.h) / a.w, ...rest } = more;
  return s.shape(id, cx - w / 2, cy - h / 2, w, h, color, rest);
}
/** 도형의 높이(제 비율) */
export const tallOf = (id, w) => { const a = shapeAsset(id); return (w * a.h) / a.w; };
/** 가운데 점(cy)에 맞춘 글. 왼쪽 x 와 너비로 놓는다. */
export function mid(s, text, x, cy, w, size, o = {}) {
  const h = s.tall(text, w, size, o);
  return s.text(text, x, cy - h / 2, w, size, { color: INK, ...o });
}
/** 도형 위에 얹는 짧은 글(가운데 점). 글상자는 10 보다 좁아질 수 없다. */
export const label = (s, text, cx, cy, w, size, o = {}) => mid(s, text, cx - Math.max(10, w) / 2, cy, Math.max(10, w), size, { align: 'c', bold: true, ...o });
/** 왼쪽 여백 */
export const left = (s) => s.pick(6.8, 8);
/** 제목과 짧은 밑줄. 돌려주는 값은 밑줄 아래 끝 y. o: x · y · w · size · color · bar(밑줄 색, false 면 없음) */
export function head(s, t, text, o = {}) {
  const { x = left(s), y = s.pick(5.6, 8.5, 15), w = s.pick(80, 78), size = s.pick(6.8, 9.6, 10.6), color = INK, bar = t.bar } = o;
  const end = s.text(text, x, y, w, size, { color, font: TITLE_FONT, lh: 1.16 });
  if (!bar) return end;
  const [bw, bh] = s.pick([11, 1.3], [15, 1.8]);
  s.shape('pill', x, end + bh * 0.9, bw, bh, bar);
  return end + bh * 1.9;
}
/** 제목 글꼴로 쓰는 강조 글 */
export const loud = (s, text, x, y, w, size, o = {}) => s.text(text, x, y, w, size, { font: TITLE_FONT, lh: 1.16, color: INK, ...o });
/** 배경 꾸밈을 걷는다(면으로 장을 가득 채우는 장에서만) */
export const clear = (s) => { s.items.length = 0; };
/** 나란히 놓는 글들이 같은 크기가 되게, 칸(w)에 모두 들어가는 크기 */
export const same = (s, texts, w, size, o = {}) => Math.min(...texts.map((text) => s.tall(text, w, size, { bold: true, lh: 1, ...o }) / String(text).split('\n').length));
/** 색 띠가 위(또는 아래)에 붙은 하얀 카드. band: 띠의 높이, edge: 테두리 색 */
export function card(s, x, y, w, h, band, color, { low = false, r = 3, edge } = {}) {
  const by = low ? y + h - band : y;
  s.tile(x, y, w, h, WHITE, r, edge ? { line: 0.3, lc: edge } : {});
  s.tile(x, by, w, band, color, r);
  s.rect(x, low ? by : by + band / 2, w, band / 2, color);
}
/** 가로 장의 아래쪽 반짝임이 글이나 그림과 겹치는 장에서 그것 하나만 뺀다 */
export function dim(s) { const i = s.items.findLastIndex((it) => it.shape === 'spark' && it.y > 50); if (i >= 0) s.items.splice(i, 1); }
