// 따뜻한 교실, 지구 지키기, 우리 고장의 내용 장(world.js)을 짜는 작은 도구
import { shapeAsset } from '../../src/shapes.js';
import { TITLE_FONT } from '../templates.js';

export const INK = '#14215a', SUN = '#ffc93c', WHITE = '#ffffff';

/** 깔려 있던 배경 꾸밈을 걷어 낸다(화면을 통째로 다시 칠하는 장에서만). */
export const bare = (s) => { s.items.length = 0; };
/** 글과 부딪히는 꾸밈만 골라 걷어 낸다. */
export const drop = (s, ...ids) => { s.items.splice(0, s.items.length, ...s.items.filter((it) => !ids.includes(it.shape))); };

/** 요소 하나를 가운데 점과 너비로 놓는다. 높이는 그림의 비율(more.h 로 바꾼다). */
export function put(s, id, cx, cy, w, color, more = {}) {
  const a = shapeAsset(id), { h = (w * a.h) / a.w, ...rest } = more;
  s.shape(id, cx - w / 2, cy - h / 2, w, h, color, rest);
}

/** 가로 w · 세로 h 로 그려 둔 그림 묶음을 칸(x, y, bw, bh)에 비율을 지켜 넣는다. ax · ay: 남는 자리에서의 쏠림(0 ~ 1) */
export function stage(s, [x, y, bw, bh], w, h, ax = 0.5, ay = 1) {
  const k = Math.min(bw / w, bh / h), ox = x + (bw - w * k) * ax, oy = y + (bh - h * k) * ay;
  return {
    k, ox, oy,
    put: (id, cx, cy, size, color, { h: tall, ...more } = {}) => put(s, id, ox + cx * k, oy + cy * k, size * k, color, { ...(tall ? { h: tall * k } : {}), ...more }),
    say(text, cx, cy, width, size, o = {}) {
      const { lh = 1.3 } = o, real = Math.max(2.6, size * k), rows = String(text).split('\n').length;
      s.text(text, ox + (cx - width / 2) * k, oy + cy * k - (rows * real * lh) / 2, width * k, real, { align: 'c', color: INK, ...o });
    },
  };
}

/** 장의 제목과 짧은 밑줄(표지와 같은 모양). hit: 강조색으로 칠할 부분. 돌려주는 값은 밑줄의 아래 끝 y */
export function head(s, t, text, { x = s.pick(6.8, 8), y = s.pick(5.6, 8, 14), w = 98 - x, size = s.pick(6.6, 9.4, 10.6), color = INK, hit, tone = t.accent, bar = t.bar, line = true } = {}) {
  const at = hit ? text.indexOf(hit) : -1;
  const end = s.text(text, x, y, w, size, { font: TITLE_FONT, color, lh: 1.16, fit: false, ...(at >= 0 ? { runs: [{ s: at, e: at + hit.length, c: tone }] } : {}) });
  if (!line) return end;
  const [bw, bh] = s.pick([11, 1.3], [16, 1.8], [17.3, 2]);
  s.shape('pill', x, end + bh * 0.7, bw, bh, bar);
  return end + bh * 1.7;
}

/** 가운데 점에 맞춘 글(동그라미나 말풍선 안) */
export function mid(s, text, cx, cy, w, size, o = {}) {
  const { lh = 1.3 } = o;
  return s.text(text, cx - w / 2, cy - s.tall(text, w, size, { bold: o.bold, lh }) / 2, w, size, { align: 'c', color: INK, ...o });
}

/** 번호 동그라미 */
export function num(s, n, cx, cy, d, color, ink = WHITE) { s.dot(cx, cy, d, color); mid(s, String(n), cx, cy, 10, d * 0.54, { bold: true, color: ink }); }

/** 줄 수에 맞춘 표의 글자 크기(줄 높이는 글자의 두 배쯤이라, 넘으면 표가 아래로 자란다) */
export const cell = (h, rows, size) => Math.max(2.6, Math.floor(Math.min(size, h / rows / 2.02) * 10) / 10);
