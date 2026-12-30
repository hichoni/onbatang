// '펑! 만화 칸' 벌의 그림: 새하얀 종이에 굵은 먹선, 망점, 자홍 하나. 자홍은 마개와 그 마개가 낸 소리에만 쓴다.
// 윤곽은 오른쪽 아래가 더 두껍다(빛은 왼쪽 위). 그림자는 망점으로만 넣는다. 손은 굵기가 달라지는 관을 겹쳐 그린다. 얼굴은 그리지 않는다.
import { dice, smooth, keep, dots } from './ink.js';

const INK = '#111111', MAG = '#E6186D', DEEP = '#A80C4B', PINK = '#FBE3EC', WHITE = '#FFFFFF', GREY = '#C9C9C9';
const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

// ---------- 길 ----------
const poly = (pts, close = true) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); if (close) p.closePath(); return p; };
const round = (pts, step = 14) => poly(smooth(pts, step, true));
const curve = (pts, step = 14) => poly(smooth(pts, step), false);
const oval = (x, y, rx, ry = rx, rot = 0, from = 0, to = TAU) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, from, to); return p; };
/** 굵기가 달라지는 둥근 관(손가락, 소매, 물줄기). r 은 점마다의 반지름 */
function tube(pts, r) {
  const line = smooth(pts, 16), n = line.length - 1, L = [], R = [];
  const rad = (i) => { const t = (i / n) * (r.length - 1), k = Math.min(r.length - 2, Math.floor(t)); return mix(r[k], r[k + 1], t - k); };
  const dir = (i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(n, i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  line.forEach(([x, y], i) => { const a = dir(i), q = rad(i); L.push([x + Math.sin(a) * q, y - Math.cos(a) * q]); R.unshift([x - Math.sin(a) * q, y + Math.cos(a) * q]); });
  const cap = (i, from) => { const a = dir(i), q = rad(i), [x, y] = line[i]; return Array.from({ length: 13 }, (_, k) => { const t = a + from + (Math.PI * k) / 12; return [x + Math.cos(t) * q, y + Math.sin(t) * q]; }); };
  return poly([...L, ...cap(n, -Math.PI / 2), ...R, ...cap(0, Math.PI / 2)]);
}

// ---------- 먹선과 망점 ----------
/** 채우고 두르기. 바깥 선은 오른쪽 아래가 더 두껍다 */
function ink(ctx, path, { fill = WHITE, line = 8, lean = 0.55, color = INK, join = 'round' } = {}) {
  keep(ctx, () => { ctx.lineJoin = join; ctx.miterLimit = 9; ctx.lineCap = 'round'; ctx.strokeStyle = color; ctx.lineWidth = line * 2; ctx.stroke(path); const n = lean ? Math.ceil((line * lean) / 1.5) : 0; for (let i = 0; i < n; i++) { ctx.translate((line * lean) / n, (line * lean) / n); ctx.stroke(path); } });
  ctx.fillStyle = fill; ctx.fill(path);
}
/** 붓으로 그은 선 하나. 양 끝이 뾰족하다 */
function stroke(ctx, pts, width, color = INK, ends = [0, 0]) { const n = 9; ctx.fillStyle = color; ctx.fill(tube(pts, Array.from({ length: n }, (_, i) => { const t = i / (n - 1), e = mix(ends[0], ends[1], t); return Math.max(0.4, (width / 2) * mix(Math.sin(Math.PI * clamp(t, 0.02, 0.98)) ** 0.6, 1, e)); }))); }
const clip = (ctx, path, fn) => keep(ctx, () => { ctx.clip(path); fn(ctx); });
/** 길 안에만 망점을 찍는다 */
let back = 0;
const tone = (ctx, w, h, path, fn, { gap = 13, color = INK, angle = Math.PI / 4 } = {}) => clip(ctx, path, () => { const m = back; ctx.translate(-m, -m); dots(ctx, w + m, h + m, { gap, angle, color, tone: (x, y) => clamp(fn(x - m, y - m), 0, 0.72) }); });

/** 한 점으로 모이는 집중선. gap(각) 은 [가로, 세로] 안쪽 반지름 */
function focus(ctx, cx, cy, far, [ix, iy], { n = 150, seed = 1, width = 1, color = INK, jag = 0.45 } = {}) {
  const r = dice(seed); ctx.fillStyle = color; ctx.beginPath();
  let a = 0; const end = TAU;
  while (a < end) {
    const w = (TAU / n) * mix(0.18, 0.95, r() ** 1.6) * width, deep = 1 + r() ** 2 * jag, half = w / 2;
    ctx.moveTo(cx + Math.cos(a) * ix * deep, cy + Math.sin(a) * iy * deep);
    ctx.lineTo(cx + Math.cos(a - half) * far, cy + Math.sin(a - half) * far); ctx.lineTo(cx + Math.cos(a + half) * far, cy + Math.sin(a + half) * far); ctx.closePath();
    a += (TAU / n) * mix(0.5, 1.7, r());
  }
  ctx.fill();
}
/** 뾰족뾰족 터지는 모양. 뾰족한 끝과 오목한 구석을 살짝 휜 선으로 잇는다 */
function flash(cx, cy, [rx, ry], { n = 17, seed = 1, inner = 0.6, wild = 0.3 } = {}) {
  const r = dice(seed), p = new Path2D(), step = TAU / n, at = (a, k) => [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k];
  const tips = Array.from({ length: n }, (_, i) => [(i + (r() - 0.5) * 0.4) * step, 1 - wild * (i % 2 ? mix(0.55, 1, r()) : r() * 0.45)]);
  p.moveTo(...at(...tips[0])); tips.forEach(([a, k], i) => {
    const [c, m] = tips[(i + 1) % n], b = i === n - 1 ? c + TAU : c, low = mix(a, b, 0.5 + (r() - 0.5) * 0.16), q = inner * mix(0.93, 1.07, r());
    p.quadraticCurveTo(...at(mix(a, low, 0.62), mix(k, q, 0.72)), ...at(low, q)); p.quadraticCurveTo(...at(mix(b, low, 0.62), mix(m, q, 0.72)), ...at(c, m));
  });
  p.closePath(); return p;
}
/** 뭉게뭉게 이어진 연기나 거품. list [[x, y, 반지름], …] */
function puffs(ctx, w, h, list, { line = 9, fill = WHITE, shade = 0.34, gap = 13, color = INK } = {}) {
  keep(ctx, () => { ctx.fillStyle = INK; for (const [x, y, r] of list) { ctx.fill(oval(x, y, r + line)); ctx.fill(oval(x + line * 0.6, y + line * 0.6, r + line)); } });
  ctx.fillStyle = fill; list.forEach(([x, y, r]) => ctx.fill(oval(x, y, r)));
  if (shade) list.forEach(([x, y, r], i) => { const rest = list.slice(i + 1), q = oval(x, y, r); tone(ctx, w, h, q, (u, v) => { if (rest.some(([a, b, c]) => Math.hypot(u - a, v - b) < c)) return 0; const d = Math.hypot(u - x + r * 0.34, v - y + r * 0.4) / r; return (d - 0.86) * shade * 1.9; }, { gap, color }); });
}

// ---------- 물건 ----------
/** 고무마개. 위가 넓은 원뿔대. size 는 위쪽 반지름 */
function stopper(ctx, x, y, size, rot = 0, { line = 9, w = 1600, h = 1600 } = {}) {
  keep(ctx, () => {
    ctx.translate(x, y); ctx.rotate(rot); const s = size, top = -0.72 * s, low = 0.72 * s, a = 0.27, b = 0.76;
    const side = new Path2D(); side.moveTo(-s, top); side.lineTo(-s * b, low); side.ellipse(0, low, s * b, s * b * a, 0, Math.PI, 0, true); side.lineTo(s, top); side.ellipse(0, top, s, s * a, 0, 0, Math.PI, true); side.closePath();
    ink(ctx, side, { fill: MAG, line });
    clip(ctx, side, () => {
      ctx.fillStyle = INK; ctx.fill(poly([[s * 0.62, top], [s * 1.1, top], [s * 1.1, low * 1.6], [s * 0.36, low * 1.6], [s * 0.5, low]]));
      dots(ctx, s * 4, s * 4, { gap: Math.max(9, s * 0.095), angle: Math.PI / 4, color: INK, tone: (u, v) => (u > 1.6 * s && u < 2.8 * s ? 0 : 0) });
      ctx.fillStyle = WHITE; ctx.fill(poly([[-s * 0.72, top + s * 0.34], [-s * 0.56, top + s * 0.4], [-s * 0.47, low * 0.7], [-s * 0.56, low * 0.64]]));
    });
    keep(ctx, () => { ctx.translate(-s * 2, -s * 2); clip(ctx, (() => { const p = new Path2D(); p.addPath(side, new DOMMatrix([1, 0, 0, 1, s * 2, s * 2])); return p; })(), () => dots(ctx, s * 4, s * 4, { gap: Math.max(8, s * 0.1), angle: Math.PI / 4, color: INK, tone: (u) => clamp((u - s * 2.05) / s * 1.1, 0, 0.6) })); });
    const lid = oval(0, top, s, s * a); ink(ctx, lid, { fill: MAG, line: line * 0.8, lean: 0 });
    ctx.fillStyle = WHITE; ctx.fill(oval(-s * 0.4, top - s * 0.06, s * 0.3, s * 0.05, -0.08));
  });
}
/** 삼각 플라스크. x 는 가운데, y 는 입구, k 는 높이 */
const flaskPath = (x, y, k) => {
  const p = new Path2D(), n = 0.118, m = (u, v) => [x + u * k, y + v * k];
  p.moveTo(...m(-n - 0.035, 0)); p.lineTo(...m(n + 0.035, 0)); p.quadraticCurveTo(...m(n + 0.05, 0.026), ...m(n + 0.02, 0.05)); p.lineTo(...m(n, 0.07)); p.lineTo(...m(n, 0.23));
  p.quadraticCurveTo(...m(n, 0.316), ...m(n + 0.045, 0.41)); p.lineTo(...m(0.385, 0.875)); p.quadraticCurveTo(...m(0.442, 0.995), ...m(0.33, 1)); p.quadraticCurveTo(...m(0, 1.02), ...m(-0.33, 1));
  p.quadraticCurveTo(...m(-0.442, 0.995), ...m(-0.385, 0.875)); p.lineTo(...m(-n - 0.045, 0.41)); p.quadraticCurveTo(...m(-n, 0.316), ...m(-n, 0.23)); p.lineTo(...m(-n, 0.07)); p.lineTo(...m(-n - 0.02, 0.05)); p.quadraticCurveTo(...m(-n - 0.05, 0.026), ...m(-n - 0.035, 0)); p.closePath();
  return p;
};
/** level: 물 높이(플라스크 안에서 0~1 의 위쪽 자리) */
function flask(ctx, w, h, x, y, k, { line = 9, level = 0.62, seed = 4, bubbles = 22, gap = 13 } = {}) {
  const body = flaskPath(x, y, k), r = dice(seed), wide = (v) => mix(0.163, 0.385, clamp((v - 0.41) / 0.465)) * k, top = y + level * k;
  ink(ctx, body, { line });
  clip(ctx, body, () => {
    const water = new Path2D(); water.rect(x - k, top, k * 2, k); ctx.fillStyle = '#E9E9E9'; ctx.fill(water);
    dots(ctx, w, h, { gap, angle: Math.PI / 4, tone: (u, v) => (v < top ? 0 : clamp(0.1 + ((u - x) / k) * 0.75 + ((v - top) / k) * 0.25, 0, 0.6)) });
    ctx.fillStyle = WHITE; ctx.fill(oval(x, top, wide(level), k * 0.03)); keep(ctx, () => { ctx.strokeStyle = INK; ctx.lineWidth = line * 0.8; ctx.stroke(oval(x, top, wide(level), k * 0.03)); });
    pack(bubbles, seed, [x - 0.36 * k, y + (level + 0.05) * k, x + 0.36 * k, y + 0.95 * k], [[0.022 * k, 0.036 * k, 40], [0.009 * k, 0.018 * k, 200]], (u, v, q) => Math.abs(u - x) + q < wide((v - y) / k) * 0.94, line).forEach(([u, v, q]) => { ctx.fillStyle = WHITE; ctx.fill(oval(u, v, q)); ctx.strokeStyle = INK; ctx.lineWidth = line * 0.55; ctx.stroke(oval(u, v, q)); });
    // 유리의 빛
    ctx.fillStyle = WHITE; { const v0 = level + 0.055, e = (v, d) => [x - wide(v) + d * k, y + v * k]; ctx.fill(poly([e(v0, 0.045), e(v0, 0.08), e(0.86, 0.075), e(0.86, 0.04)])); }
  });
  stroke(ctx, [[x + 0.075 * k, y + 0.1 * k], [x + 0.075 * k, y + 0.28 * k]], line * 0.9);
  stroke(ctx, [[x - (0.118 + 0.02) * k, y + 0.055 * k], [x, y + 0.064 * k], [x + (0.118 + 0.02) * k, y + 0.055 * k]], line * 0.8, INK, [1, 1]);
}
/** 튀는 물방울. a 쪽이 둥글고 반대쪽이 뾰족하다 */
const drop = (ctx, x, y, r, a, { fill = WHITE, line = 7 } = {}) => { const p = new Path2D(), m = new DOMMatrix([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), x, y]), q = new Path2D(); q.moveTo(-r * 2.5, 0); q.quadraticCurveTo(-r * 1.1, -r * 0.35, -r * 0.55, -r * 0.84); q.arc(0, 0, r, Math.PI + 0.99, Math.PI - 0.99); q.quadraticCurveTo(-r * 1.1, r * 0.35, -r * 2.5, 0); q.closePath(); p.addPath(q, m); ink(ctx, p, { fill, line, join: 'miter' }); };
/** 겹치지 않게 채운 거품. inside(x, y, 반지름) 이 참인 자리에만 */
function pack(n, seed, [x0, y0, x1, y1], sizes, inside, pad = 7) { const r = dice(seed), out = []; for (const [q0, q1, tries] of sizes) for (let i = 0; i < tries && out.length < n; i++) { const q = mix(q0, q1, r()), x = mix(x0, x1, r()), y = mix(y0, y1, r()); if (inside(x, y, q) && out.every(([a, b, c]) => Math.hypot(a - x, b - y) > c + q + pad)) out.push([x, y, q]); } return out; }
function bubble(ctx, w, h, x, y, q, line = 6, gap = 13) { ink(ctx, oval(x, y, q), { line: Math.min(line, q * 0.32), lean: 0.4 }); if (q > 22) { tone(ctx, w, h, oval(x, y, q), (u, v) => (Math.hypot(u - x + q * 0.4, v - y + q * 0.45) / q - 0.95) * 0.75, { gap }); stroke(ctx, Array.from({ length: 5 }, (_, k) => [x + Math.cos(3.5 + k * 0.2) * q * 0.68, y + Math.sin(3.5 + k * 0.2) * q * 0.68]), line * 0.9); } }

// ---------- 장면 ----------
// 표지의 바탕: 한 점으로 모이는 선과 자홍 불꽃. 가운데에서 어느 모양으로 잘라도 된다
function burst(ctx, w, h) {
  ctx.fillStyle = WHITE; ctx.fillRect(0, 0, w, h); const c = w / 2;
  focus(ctx, c, c, w, [w * 0.31, w * 0.23], { n: 128, seed: 11, jag: 0.5, width: 1.3 });
  const big = flash(c, c, [w * 0.485, w * 0.35], { n: 21, seed: 4, inner: 0.66, wild: 0.36 });
  ink(ctx, big, { fill: MAG, line: 11, lean: 1.8, join: 'miter' });
  tone(ctx, w, h, big, (x, y) => (Math.hypot((x - c) / 1.4, y - c) / (w * 0.33) - 0.4) * 0.8, { gap: 28, color: DEEP });
}
// 표지의 앞: 기울어진 플라스크가 거품을 뿜는다
function erupt(ctx, w, h) {
  back = 900; keep(ctx, () => {
    ctx.translate(w * 0.42, h * 0.6); ctx.rotate(0.36); const y = -250, k = 640;
    flask(ctx, w, h, 0, y, k, { line: 12, level: 0.55, gap: 18 });
    puffs(ctx, w, h, [[-150, y - 60, 62], [160, y - 70, 58], [-92, y - 150, 74], [96, y - 160, 78], [0, y - 90, 96], [4, y - 212, 70], [-132, y + 18, 34], [138, y + 26, 30], [-128, y + 78, 18]], { line: 11, gap: 18, shade: 0.3 });
    for (const [a, b, q, t] of [[-300, -90, 30, -2.75], [-236, -200, 22, -2.3], [-128, -300, 28, -1.95], [60, -330, 20, -1.45], [190, -280, 30, -1.05], [300, -150, 24, -0.55], [330, -20, 16, -0.1]]) drop(ctx, a, y + b, q, t, { line: 9 });
  }); back = 0;
}
const flying = (ctx, w, h) => stopper(ctx, w * 0.5, h * 0.5, w * 0.31, 0.62, { line: 12 });

/** 비커. 입구 가운데가 (0, 0), 아래로 k. 돌려서 쓴다 */
const beakerPath = (k, r = 0.38) => { const p = new Path2D(), m = (u, v) => [u * k, v * k]; p.moveTo(...m(-r - 0.07, -0.02)); p.quadraticCurveTo(...m(-r + 0.01, 0.02), ...m(-r, 0.09)); p.lineTo(...m(-r, 0.9)); p.quadraticCurveTo(...m(-r, 1), ...m(-r + 0.1, 1)); p.lineTo(...m(r - 0.1, 1)); p.quadraticCurveTo(...m(r, 1), ...m(r, 0.9)); p.lineTo(...m(r, 0.05)); p.quadraticCurveTo(...m(r, 0), ...m(r + 0.03, -0.02)); p.closePath(); return p; };
// 졸졸: 비커를 기울여 식초를 붓는다
function pour(ctx, w, h) {
  ctx.fillStyle = WHITE; ctx.fillRect(0, 0, w, h);
  dots(ctx, w, h, { gap: 21, angle: Math.PI / 4, color: INK, tone: (x, y) => clamp(0.34 - (y / h) * 0.55 + (x / w - 0.5) * 0.12, 0, 0.4) });
  const fx = 380, fy = 880; flask(ctx, w, h, fx, fy, 1000, { line: 12, level: 0.62, gap: 18 });
  const turn = -1.16, bx = 506, by = 236, k = 640, m = new DOMMatrix().translate(bx, by).rotate((turn * 180) / Math.PI), body = new Path2D(); body.addPath(beakerPath(k), m);
  const lip = m.transformPoint(new DOMPoint(-0.44 * k, -0.02 * k));
  const fall = tube([[lip.x + 40, lip.y - 22], [lip.x - 8, lip.y + 10], [fx - 14, lip.y + 150], [fx - 10, fy], [fx - 8, h + 80]], [16, 34, 40, 32, 28]); ink(ctx, fall, { line: 11 });
  tone(ctx, w, h, fall, (x) => (x - fx + 4) / 90, { gap: 15 }); stroke(ctx, [[fx - 26, lip.y + 130], [fx - 20, fy + 180]], 8); stroke(ctx, [[fx - 2, lip.y + 210], [fx, fy + 60]], 6);
  ink(ctx, body, { line: 13 });
  clip(ctx, body, () => { const water = new Path2D(); water.rect(0, lip.y - 22, w, h); ctx.fillStyle = '#E9E9E9'; ctx.fill(water); tone(ctx, w, h, water, (x, y) => 0.06 + (y - lip.y) / 420, { gap: 18 }); ctx.fillStyle = INK; ctx.fillRect(0, lip.y - 30, w, 11); });
  keep(ctx, () => { ctx.translate(bx, by); ctx.rotate(turn); for (let i = 0; i < 5; i++) stroke(ctx, [[0.02 * k, (0.24 + i * 0.13) * k], [(i % 2 ? 0.12 : 0.17) * k, (0.24 + i * 0.13) * k]], 10, INK, [1, 1]); ctx.fillStyle = WHITE; ctx.fill(poly([[-0.3 * k, 0.4 * k], [-0.26 * k, 0.4 * k], [-0.26 * k, 0.8 * k], [-0.3 * k, 0.86 * k]])); });
  // 입구를 다시 긋고 물이 튄다
  stroke(ctx, [[fx - 136, fy + 54], [fx, fy + 66], [fx + 136, fy + 54]], 11, INK, [1, 1]);
  for (const [a, b, q, t] of [[-150, -60, 17, -2.5], [-86, -118, 12, -2], [150, -54, 15, -0.6], [96, -124, 18, -1.1]]) drop(ctx, fx + a, fy + b, q, t, { line: 8 });
}

/** 고무장갑 낀 손가락 하나와 마디 주름 */
function finger(ctx, w, h, pts, r, { line = 10, crease = [], gap = 15, dark = 0.5 } = {}) { const p = tube(pts, r); ink(ctx, p, { line }); const ys = pts.map((q) => q[1]), y0 = Math.min(...ys); tone(ctx, w, h, p, (x, y) => ((y - y0) / r[0] - 0.1) * dark, { gap }); crease.forEach((c) => stroke(ctx, c, line * 0.75)); return p; }
// 꾹: 장갑 낀 손이 플라스크 목을 쥐고 엄지로 마개를 누른다
function press(ctx, w, h) {
  const x = 460, y = 470, k = 860, o = { line: 12, gap: 18 };
  const arm = tube([[1080, 900], [900, 820], [760, 700], [690, 640]], [150, 142, 150, 132]); ink(ctx, arm, { line: 13 }); tone(ctx, w, h, arm, (u, v) => (v - 700) / 420 + (u - 760) / 1500, { gap: 18 });
  // 장갑 끝의 말린 테
  const cuff = tube([[1010, 700], [940, 820], [900, 960]], [34, 36, 34]); ink(ctx, cuff, { line: 12 }); tone(ctx, w, h, cuff, (u, v) => (v - 780) / 300, { gap: 18 });
  const thumb = () => finger(ctx, w, h, [[742, 640], [742, 470], [664, 318], [486, 262]], [86, 74, 62, 53], { ...o, dark: 0.16, crease: [[[648, 366], [682, 340], [694, 302]], [[700, 474], [724, 452], [776, 446]]] }); thumb();
  flask(ctx, w, h, x, y, k, { line: 13, level: 0.6, gap: 18 });
  stopper(ctx, x, y - 26, 122, 0, { line: 12 });
  // 누르는 엄지의 끝이 마개 위로 온다
  clip(ctx, (() => { const q = new Path2D(); q.rect(0, 0, 640, h); return q; })(), thumb);
  stroke(ctx, [[x - 138, y + 34], [x, y + 60], [x + 138, y + 34]], 12, INK, [1, 1]);
  [[770, 856, 330, 846, 46, 38], [776, 778, 306, 766, 50, 41], [776, 696, 300, 682, 52, 42], [768, 614, 316, 592, 51, 42]].forEach(([a, b, c, d, r0, r1]) => finger(ctx, w, h, [[a, b], [(a + c) / 2, mix(b, d, 0.5) - 8], [c, d]], [r0, r0, r1], { ...o, dark: 0.42, crease: [[[c + 118, d - 26], [c + 126, d], [c + 116, d + 24]]] }));
  // 힘주는 선
  for (const [a, b, c, d] of [[330, 250, 262, 220], [318, 200, 268, 146], [352, 154, 326, 84], [420, 128, 414, 52]]) stroke(ctx, [[a, b], [c, d]], 15, INK, [1, 0]);
}

// 나갈 곳 없는 거품: 병목을 크게 본 그림
function neck(ctx, w, h) {
  ctx.fillStyle = PINK; ctx.fillRect(0, 0, w, h); const x = w * 0.62, R = 236, top = 356;
  dots(ctx, w, h, { gap: 22, angle: Math.PI / 4, color: '#F2A6C5', tone: (u, v) => clamp((v / h - 0.35) * 0.75 + Math.abs(u - x) / w * 0.3 - 0.1, 0, 0.5) });
  const wall = (r, d = 0) => { const p = new Path2D(); p.moveTo(x - r - 44 + d, top - 20); p.quadraticCurveTo(x - r - 30, top + 36, x - r, top + 60); p.lineTo(x - r, top + 330); p.quadraticCurveTo(x - r - 8, top + 470, x - r - 110, h + 60); p.lineTo(x + r + 110, h + 60); p.quadraticCurveTo(x + r + 8, top + 470, x + r, top + 330); p.lineTo(x + r, top + 60); p.quadraticCurveTo(x + r + 30, top + 36, x + r + 44 - d, top - 20); p.closePath(); return p; };
  ink(ctx, wall(R + 34), { line: 14 }); ink(ctx, wall(R, 20), { line: 6, lean: 0 });
  const plug = (v) => (v < top + 225 ? 0 : 1), room = (v) => R + (v > top + 330 ? ((v - top - 330) / (h - top - 330)) * 96 : 0);
  clip(ctx, wall(R, 20), () => { ctx.fillStyle = '#EFEFEF'; ctx.fillRect(0, top + 20, w, h); });
  pack(260, 21, [x - 380, top + 190, x + 380, h + 40], [[74, 92, 60], [44, 62, 260], [22, 36, 700], [10, 16, 1600]], (u, v, q) => plug(v) && Math.abs(u - x) + q < room(v) - 8 && v - q > top + 168, 8).forEach(([u, v, q]) => bubble(ctx, w, h, u, v, q, 8, 15));
  stopper(ctx, x, top - 26, 272, 0, { line: 15 });
  keep(ctx, () => { ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(x - R - 74, top - 18); ctx.quadraticCurveTo(x, top + 70, x + R + 74, top - 18); ctx.stroke(); });
  ctx.fillStyle = WHITE; ctx.fill(poly([[x + R + 8, top + 100], [x + R + 22, top + 100], [x + R + 22, top + 300], [x + R + 8, top + 300]]));
  // 떨리는 선
  for (const e of [-1, 1]) for (const [a, b, c] of [[372, 330, 1], [424, 300, 0.8], [478, 274, 0.6]]) stroke(ctx, [[x + e * a, top - 180 + (330 - b)], [x + e * (a + 34), top - 60], [x + e * a, top + 60 - (330 - b)]], 16 * c);
}
// 피융: 검은 칸을 가르는 마개
function fly(ctx, w, h) {
  ctx.fillStyle = INK; ctx.fillRect(0, 0, w, h); const r = dice(14), a = -0.86, ux = Math.cos(a), uy = Math.sin(a), cx = w * 0.6, cy = h * 0.4;
  for (let i = 0; i < 120; i++) { const off = (r() * 2 - 1) * w * 0.95, near = Math.abs(off) / w, from = -mix(0.5, 1.3, r()) * h, to = mix(-0.1, 1, r()) * h * (near < 0.22 ? 0.02 : 1), t = mix(1.5, 7, r() ** 3) * (near < 0.24 ? 1.7 : 1); const at = (d) => [cx + ux * d - uy * off, cy + uy * d + ux * off]; const [p, q] = [at(from), at(to)]; ctx.fillStyle = WHITE; ctx.fill(poly([[q[0], q[1]], [p[0] - uy * t, p[1] + ux * t], [p[0] + uy * t, p[1] - ux * t]])); }
  // 마개 뒤의 흰 꼬리
  const tail = [[-206, 0.3], [-96, 0.75], [24, 0.05], [128, 0.62], [208, 0.2]]; ctx.fillStyle = WHITE; ctx.beginPath(); const at = (d, off) => [cx + ux * d - uy * off, cy + uy * d + ux * off]; ctx.moveTo(...at(-90, -214)); tail.forEach(([off, k]) => { ctx.lineTo(...at(-h * mix(1.3, 0.5, k), off)); if (off < 200) ctx.lineTo(...at(-h * 0.32, off + 52)); }); ctx.lineTo(...at(-90, 214)); ctx.closePath(); ctx.fill();
  stopper(ctx, cx, cy, 262, 0.72, { line: 15 });
  for (const [u, v, q, t] of [[0.2, 0.62, 22, 2.2], [0.44, 0.84, 28, 2.1], [0.12, 0.36, 15, 2.5], [0.78, 0.78, 18, 1.9]]) drop(ctx, w * u, h * v, q, t, { line: 8 });
}
// 둥실: 마개 자리에 풍선
function balloonFlask(ctx, w, h, x, y, k, { puff = 0.36, line = 12, gap = 16, fill = PINK } = {}) {
  const r = puff * k, cy = y - r * 1.36, p = new Path2D();
  flask(ctx, w, h, x, y, k, { line, level: 0.66, gap });
  p.moveTo(x - 0.17 * k, y + 0.075 * k); p.lineTo(x - 0.15 * k, y - 0.03 * k); p.bezierCurveTo(x - 0.13 * k, y - 0.1 * k, x - r * 1.04, cy + r * 0.86, x - r, cy); p.bezierCurveTo(x - r, cy - r * 1.42, x + r, cy - r * 1.42, x + r, cy); p.bezierCurveTo(x + r * 1.04, cy + r * 0.86, x + 0.13 * k, y - 0.1 * k, x + 0.15 * k, y - 0.03 * k); p.lineTo(x + 0.17 * k, y + 0.075 * k); p.quadraticCurveTo(x, y + 0.105 * k, x - 0.17 * k, y + 0.075 * k); p.closePath();
  ink(ctx, p, { line, fill }); tone(ctx, w, h, p, (u, v) => (Math.hypot(u - x + r * 0.4, v - cy + r * 0.5) / r - 1.02) * 0.46, { gap });
  ctx.fillStyle = WHITE; keep(ctx, () => { ctx.translate(x - r * 0.52, cy - r * 0.48); ctx.rotate(-0.72); ctx.fill(oval(0, 0, r * 0.26, r * 0.12)); });
  stroke(ctx, [[x - 0.15 * k, y - 0.012 * k], [x, y + 0.014 * k], [x + 0.15 * k, y - 0.012 * k]], line * 0.7); for (const u of [-0.08, 0, 0.08]) stroke(ctx, [[x + u * k, y - 0.05 * k], [x + u * 0.86 * k, y - 0.15 * k]], line * 0.6);
}
const balloon = (ctx, w, h) => balloonFlask(ctx, w, h, w / 2, 730, 740);

// 쏴아: 흐르는 물에 손을 씻는다
function tap(ctx, w, h) {
  ctx.fillStyle = WHITE; ctx.fillRect(0, 0, w, h);
  dots(ctx, w, h, { gap: 22, angle: Math.PI / 4, tone: (x, y) => clamp(0.4 - (y / h) * 0.6, 0, 0.4) });
  const X = 520, o = { line: 13, gap: 18 };
  // 손: 팔목, 손바닥, 엄지, 네 손가락
  finger(ctx, w, h, [[390, 930], [430, 800], [540, 730]], [70, 58, 42], { ...o, dark: 0.2 });
  const arm = tube([[-120, 1160], [140, 1060], [330, 990], [470, 960]], [138, 124, 132, 150]); ink(ctx, arm, { line: 14 }); tone(ctx, w, h, arm, (u, v) => (v - 960 + (u - 330) * 0.35) / 260, { gap: 18 });
  [[[500, 1072], [650, 1100], [772, 1156], 46, 36], [[540, 1010], [710, 1026], [866, 1066], 52, 40], [[550, 942], [730, 938], [912, 960], 53, 41], [[536, 880], [690, 850], [850, 850], 51, 40]].forEach(([a, b, c, r0, r1]) => finger(ctx, w, h, [a, b, c], [r0, r0 * 0.96, r1], { ...o, dark: 0.4, crease: [[[b[0] + 10, b[1] - 30], [b[0] + 20, b[1]], [b[0] + 10, b[1] + 26]]] }));
  ctx.fillStyle = WHITE; ctx.fill(round([[370, 900], [470, 850], [566, 880], [590, 960], [540, 1040], [430, 1060], [350, 990]]));
  stroke(ctx, [[382, 1010], [450, 1000], [520, 1044]], 10); stroke(ctx, [[420, 880], [470, 930], [560, 940]], 9);
  // 물줄기와 튀는 물
  const splash = flash(X - 18, 900, [190, 88], { n: 12, seed: 6, inner: 0.62, wild: 0.3 }); ink(ctx, splash, { line: 11, join: 'miter' });
  const water = tube([[X, 300], [X - 4, 560], [X - 10, 890]], [54, 50, 66]); ink(ctx, water, { line: 13 }); ctx.fillStyle = WHITE; ctx.fill(oval(X - 14, 902, 100, 40));
  tone(ctx, w, h, water, (x, y) => (x - X - 4) / 90, { gap: 14 }); for (const [a, b, c, t] of [[-26, 380, 640, 9], [-6, 470, 820, 7], [-34, 700, 860, 7]]) stroke(ctx, [[X + a, b], [X + a - 5, c]], t);
  for (const [a, b, q, t] of [[-250, -60, 22, -2.8], [-180, -130, 16, -2.3], [190, -120, 20, -0.8], [262, -50, 15, -0.4], [-60, 240, 22, 1.57], [60, 330, 28, 1.57], [-10, 420, 18, 1.57]]) drop(ctx, X + a, 900 + b, q, t, { line: 9 });
  // 수도꼭지
  const pipe = tube([[w + 160, 150], [760, 150], [590, 158], [X, 262]], [74, 72, 70, 68]); ink(ctx, pipe, { line: 14 }); tone(ctx, w, h, pipe, (x, y) => (y - 150) / 120, { gap: 15 });
  ctx.fillStyle = INK; ctx.fill(tube([[w + 100, 128], [780, 128], [640, 134]], [10, 10, 4])); const ring = new Path2D(); ring.roundRect(X - 92, 268, 184, 62, 18); ink(ctx, ring, { line: 13 }); ctx.fillStyle = INK; ctx.fillRect(X + 30, 270, 30, 58);
}
// 쨍그랑: 깨진 비커와 조각
function smash(ctx, w, h) {
  const x = w * 0.46, base = h - 40, r = 250, top = 420, edge = [[-r, 560], [-210, 470], [-150, 590], [-96, 500], [-30, 660], [30, 540], [92, 640], [150, 470], [204, 560], [r, top]];
  const p = new Path2D(); p.moveTo(x - r, base - 60); edge.forEach(([a, b]) => p.lineTo(x + a, b)); p.lineTo(x + r, base - 60); p.quadraticCurveTo(x + r, base, x + r - 70, base); p.lineTo(x - r + 70, base); p.quadraticCurveTo(x - r, base, x - r, base - 60); p.closePath();
  ink(ctx, p, { line: 13, join: 'miter' }); tone(ctx, w, h, p, (u, v) => ((u - x) / r) * 0.55 - 0.02, { gap: 18 });
  for (let i = 0; i < 4; i++) stroke(ctx, [[x + 40, base - 90 - i * 62], [x + (i % 2 ? 104 : 130), base - 90 - i * 62]], 10, INK, [1, 1]);
  stroke(ctx, [[x - 30, 660], [x - 60, 760], [x - 20, 820], [x - 70, 900]], 9); stroke(ctx, [[x + 92, 640], [x + 120, 700], [x + 96, 740]], 8);
  ctx.fillStyle = WHITE; ctx.fill(poly([[x - r + 40, 640], [x - r + 64, 620], [x - r + 64, base - 90], [x - r + 40, base - 90]]));
  for (const [a, b, s, t, wide] of [[-350, 430, 96, 0.5, 0.6], [-200, 236, 132, -1.9, 0.5], [-20, 372, 74, 1.5, 0.7], [70, 170, 122, -1.3, 0.46], [262, 262, 112, -0.7, 0.55], [420, 430, 92, 0.2, 0.6], [470, 150, 70, -0.4, 0.6], [-420, 170, 66, -2.6, 0.6], [430, 680, 62, 0.9, 0.7], [-430, 680, 56, 2.4, 0.7]]) {
    // 길쭉한 유리 조각: 날아가는 쪽이 뾰족하다
    const at = (u, v) => [x + a + (Math.cos(t) * u - Math.sin(t) * v * wide) * s, b + (Math.sin(t) * u + Math.cos(t) * v * wide) * s], g = poly([at(1.25, 0.1), at(-0.3, 0.92), at(-0.85, 0.3), at(-0.62, -0.78)]); ink(ctx, g, { line: 11, join: 'miter' });
    clip(ctx, g, () => { ctx.fillStyle = '#DADADA'; ctx.fill(poly([at(1.25, 0.1), at(-0.3, 0.92), at(-0.85, 0.3), at(-0.2, 0.16)])); }); stroke(ctx, [at(0.62, 0), at(-0.4, -0.38)], 6);
  }
}
// 소리 없는 칸: 창빛이 든 실험대에 물안경, 풍선을 씌운 플라스크, 눕혀 둔 마개
function quiet(ctx, w, h) {
  ctx.fillStyle = WHITE; ctx.fillRect(0, 0, w, h); const desk = h * 0.76, pane = (u, v, a, b) => poly([[u, v], [u + a, v], [u + a + b * 0.42, v + b], [u + b * 0.42, v + b]]);
  const lit = new Path2D(); for (const i of [0, 1]) for (const j of [0, 1]) lit.addPath(pane(430 + i * 330 + j * 118, 70 + j * 262, 290, 236));
  dots(ctx, w, h, { gap: 18, angle: Math.PI / 4, color: '#A8A8A8', tone: (x, y) => (y < desk ? mix(0.3, 0.1, y / desk) : 0) }); ctx.fillStyle = WHITE; ctx.fill(lit); ctx.fillRect(0, desk, w, h);
  ctx.fillStyle = INK; ctx.fillRect(0, desk - 6, w, 9); ctx.fillRect(0, desk + 54, w, 6);
  // 그림자
  const shade = (path) => tone(ctx, w, h, path, () => 0.42, { gap: 12 }); shade(oval(610, desk + 22, 250, 20)); shade(oval(1020, desk + 24, 250, 18)); shade(oval(1370, desk + 24, 130, 16));
  balloonFlask(ctx, w, h, 560, desk - 300 + 18, 300, { line: 7, gap: 12, puff: 0.34 });
  goggles(ctx, w, h, 980, desk - 66, 180);
  keep(ctx, () => { stopper(ctx, 1330, desk - 32, 54, 1.42, { line: 7 }); });
}
/** 실험용 물안경 */
function goggles(ctx, w, h, x, y, k, line = 8, gap = 12) {
  const band = tube([[x - k * 0.9, y - k * 0.05], [x - k * 1.28, y + k * 0.18], [x - k * 0.9, y + k * 0.42], [x, y + k * 0.46], [x + k * 0.9, y + k * 0.42], [x + k * 1.28, y + k * 0.18], [x + k * 0.9, y - k * 0.05]], [k * 0.045, k * 0.045, k * 0.045]); ink(ctx, band, { line: line * 0.8 });
  const p = new Path2D(), m = (u, v) => [x + u * k, y + v * k]; p.moveTo(...m(-0.8, -0.42)); p.quadraticCurveTo(...m(0, -0.52), ...m(0.8, -0.42)); p.quadraticCurveTo(...m(1.02, -0.36), ...m(1, -0.02)); p.quadraticCurveTo(...m(0.98, 0.4), ...m(0.62, 0.42)); p.quadraticCurveTo(...m(0.32, 0.43), ...m(0.2, 0.2)); p.quadraticCurveTo(...m(0, 0), ...m(-0.2, 0.2)); p.quadraticCurveTo(...m(-0.32, 0.43), ...m(-0.62, 0.42)); p.quadraticCurveTo(...m(-0.98, 0.4), ...m(-1, -0.02)); p.quadraticCurveTo(...m(-1.02, -0.36), ...m(-0.8, -0.42)); p.closePath(); ink(ctx, p, { line });
  for (const e of [-1, 1]) for (const u of [0.3, 0.42, 0.54]) stroke(ctx, [m(e * u, -0.445 + Math.abs(u) * 0.02), m(e * (u + 0.07), -0.44 + Math.abs(u) * 0.02)], line * 0.9, INK, [1, 1]);
  const q = new Path2D(); q.addPath(p, new DOMMatrix([0.86, 0, 0, 0.76, x * 0.14, y * 0.24 + k * 0.012])); keep(ctx, () => { ctx.strokeStyle = INK; ctx.lineWidth = line * 0.7; ctx.stroke(q); }); tone(ctx, w, h, q, (u, v) => 0.1 + ((u - x) / k) * 0.16 + ((v - y) / k) * 0.3, { gap });
  clip(ctx, q, () => { ctx.fillStyle = WHITE; for (const [a, b] of [[-0.72, 0.16], [-0.46, 0.06], [0.34, 0.14]]) ctx.fill(poly([m(a + 0.2, -0.6), m(a + 0.2 + b, -0.6), m(a + b - 0.22, 0.6), m(a - 0.22, 0.6)])); });
}

const plate = (w, h, k, draw, more) => ({ w: Math.round(w * k), h: Math.round(h * k), quality: 0.62, ...more, draw: (ctx) => { ctx.scale(Math.round(w * k) / w, Math.round(h * k) / h); draw(ctx, w, h); } });
export default {
  'comic-burst': plate(1600, 1600, 0.75, burst, { quality: 0.4 }),
  'comic-erupt': plate(1100, 1000, 1, erupt, { cut: true }),
  'comic-stopper': plate(620, 620, 0.9, flying, { cut: true, quality: 0.8 }),
  'comic-pour': plate(900, 1300, 0.9, pour),
  'comic-press': plate(1080, 1340, 0.9, press, { cut: true }),
  'comic-neck': plate(1600, 1100, 0.8, neck, { quality: 0.56 }),
  'comic-fly': plate(1100, 1240, 0.75, fly, { quality: 0.55 }),
  'comic-balloon': plate(760, 1500, 0.86, balloon, { cut: true }),
  'comic-tap': plate(960, 1340, 0.8, tap, { quality: 0.55 }),
  'comic-smash': plate(1200, 1100, 0.86, smash, { cut: true }),
  'comic-quiet': plate(1600, 760, 1, quiet),
};
