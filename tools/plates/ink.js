// draw.mjs 의 장면에서 함께 쓰는 붓과 종이. 모두 2D 캔버스에 그리고, 같은 씨앗이면 언제나 같은 그림이 나온다.

/** 씨앗으로 정해지는 0~1 의 고른 수를 내는 함수 */
export const dice = (seed = 1) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const hash = (x, y, s) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** 부드럽게 이어지는 얼룩 0~1. 자리(x, y)와 씨앗 */
export const cloud = (x, y, s = 1) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), mix = (a, b, t) => a + (b - a) * t; return mix(mix(hash(i, j, s), hash(i + 1, j, s), u), mix(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v); };
/** 크기가 다른 얼룩을 겹친 것 0~1 */
export const clouds = (x, y, s = 1, n = 4) => { let sum = 0, amp = 0.5, all = 0; for (let i = 0; i < n; i++) { sum += cloud(x, y, s + i * 17) * amp; all += amp; amp /= 2; x *= 2.03; y *= 2.03; } return sum / all; };

/**
 * 화면의 점마다 색을 고친다. fn(점 {r, g, b, a}, x, y) 은 점을 바로 고친다(x, y 는 w × h 의 자리). 두 배로 그린 캔버스를 그대로 다룬다.
 * 종이의 결, 바랜 자국, 잉크가 덜 묻은 자리처럼 마지막 손질에 쓴다.
 */
export function touch(ctx, w, h, fn) {
  const c = ctx.canvas, k = c.width / w, img = ctx.getImageData(0, 0, c.width, c.height), d = img.data, p = { r: 0, g: 0, b: 0, a: 0 };
  for (let j = 0, i = 0; j < c.height; j++) for (let n = 0; n < c.width; n++, i += 4) { p.r = d[i]; p.g = d[i + 1]; p.b = d[i + 2]; p.a = d[i + 3]; fn(p, n / k, j / k); d[i] = p.r; d[i + 1] = p.g; d[i + 2] = p.b; d[i + 3] = p.a; }
  ctx.putImageData(img, 0, 0);
}
/** 종이의 결: 옅은 얼룩과 잔 알갱이를 곱한다. amount 0.02~0.1 */
export const paper = (ctx, w, h, amount = 0.04, seed = 3) => touch(ctx, w, h, (p, x, y) => { const v = 1 + (clouds(x / 90, y / 90, seed) - 0.5) * amount * 1.6 + (hash(x * 2, y * 2, seed) - 0.5) * amount; p.r *= v; p.g *= v; p.b *= v; });

/** 손으로 그은 듯 굵기가 달라지는 선. pts [[x, y], …], 굵기 width, 양 끝을 가늘게 taper(0~1) */
export function brush(ctx, pts, width, { color = '#000', taper = 0.5, wobble = 0.12, seed = 1 } = {}) {
  const line = smooth(pts), left = [], right = [];
  line.forEach(([x, y], i) => {
    const [ax, ay] = line[Math.max(0, i - 1)], [bx, by] = line[Math.min(line.length - 1, i + 1)], len = Math.hypot(bx - ax, by - ay) || 1, t = i / (line.length - 1 || 1);
    const end = taper ? Math.min(1, Math.min(t, 1 - t) / (taper / 2)) : 1, r = (width / 2) * (0.18 + 0.82 * Math.sqrt(end)) * (1 + (cloud(i * 0.21, seed * 7.3, seed) - 0.5) * 2 * wobble), nx = -(by - ay) / len, ny = (bx - ax) / len;
    left.push([x + nx * r, y + ny * r]); right.unshift([x - nx * r, y - ny * r]);
  });
  ctx.beginPath(); [...left, ...right].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}
/** 점들을 부드럽게 잇는 촘촘한 점들(점을 모두 지난다) */
export function smooth(pts, step = 12, closed = false) {
  if (pts.length < 3 && !closed) { const [a, b = pts[0]] = pts; return Array.from({ length: step + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / step, a[1] + ((b[1] - a[1]) * i) / step]); }
  const n = pts.length, at = (i) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]), out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) { const [p, q, r, s] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; for (let k = 0; k < step; k++) { const t = k / step, t2 = t * t, t3 = t2 * t; out.push([0, 1].map((d) => 0.5 * (2 * q[d] + (r[d] - p[d]) * t + (2 * p[d] - 5 * q[d] + 4 * r[d] - s[d]) * t2 + (3 * q[d] - p[d] - 3 * r[d] + s[d]) * t3))); } }
  if (!closed) out.push(pts[n - 1]);
  return out;
}
/** 부드럽게 닫힌 모양의 길. ctx.fill(), ctx.stroke(), ctx.clip() 앞에 부른다 */
export const blob = (ctx, pts, step = 12) => { ctx.beginPath(); smooth(pts, step, true).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); };
/** 그리는 일 하나만 따로 자르거나 돌리고 되돌린다 */
export const keep = (ctx, fn) => { ctx.save(); try { fn(ctx); } finally { ctx.restore(); } };
/** 망점: 밝기 tone(x, y) 0(흰 곳)~1(진한 곳)에 맞춰 점을 찍는다 */
export function dots(ctx, w, h, { gap = 8, angle = 0.4, color = '#000', tone = () => 0.5 } = {}) {
  const c = Math.cos(angle), s = Math.sin(angle), far = Math.hypot(w, h); ctx.fillStyle = color; ctx.beginPath();
  for (let i = -far; i < far; i += gap) for (let j = -far; j < far; j += gap) { const x = w / 2 + i * c - j * s, y = h / 2 + i * s + j * c; if (x < -gap || y < -gap || x > w + gap || y > h + gap) continue; const r = Math.sqrt(Math.max(0, Math.min(1, tone(x, y))) / Math.PI) * gap * 1.12; if (r > 0.3) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 7); } }
  ctx.fill();
}
