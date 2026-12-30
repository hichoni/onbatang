// '전시실 한 벽' 벌의 평면 그림: 벽에 고이는 조명과 마룻바닥, 도화지에 연필로 그린 코끼리 밑그림.
import { cloud, clouds, dice, keep, paper, smooth, touch } from './ink.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------- 빈 전시실: 벽은 비치고(쪽의 바탕색이 벽이다) 빛과 그늘만 얹는다. 바닥은 앞으로 뻗은 마루 ----------
const FLOOR = 108;                                                       // 바닥의 높이(px). 16:9 에서 장 높이의 12%
function room(ctx, w, h) {
  const base = h - FLOOR;
  touch(ctx, w, h, (p, x, y) => {
    if (y < base) {
      // 천장 조명: 벽 위쪽이 넓게 밝고 아래와 양옆으로 갈수록 가라앉는다. 바닥 앞에는 가는 그늘 틈이 있다
      const side = Math.exp(-(((x - w / 2) / 900) ** 2)), down = 1 - step(h - 980, base - 60, y), low = step(base - 420, base, y) * 0.13, gap = y > base - 6 ? 0.45 : y > base - 40 ? (y - base + 40) / 34 * 0.06 : 0;
      const v = side * down * 0.09 - (1 - side) * 0.15 - low - gap; p.r = p.g = p.b = v > 0 ? 255 : 0; p.a = Math.abs(v) * 255; return;
    }
    // 마루: 눈높이 4.4m, 벽까지 12m 로 본 원근. 앞으로 올수록 널이 넓어진다
    const drop = (y - base) / 145.5, z = 12 - 4.4 / ((4.4 + drop) / 12), k = 12 / (12 - z), X = (x - w / 2) / 145.5 / k, plank = Math.floor(X / 0.19), u = X / 0.19 - plank, r1 = cloud(plank * 3.7, 1, 5), join = (z + r1 * 7) / 1.35, piece = Math.floor(join), e = Math.min(u, 1 - u) * 0.19 * 145.5 * k, f = (join - piece) * 1.35 * 40, t = cloud(plank * 7.3 + piece * 13.1, 2, 9);
    const grain = clouds(X * 90 + plank * 9, z * 2.2 + piece * 5, 7, 3) - 0.5, seam = Math.min(step(0.2, 1.5, e), step(0.2, 1.6, f)), near = step(0, 0.25, z);
    let v = (0.88 + t * 0.12 + grain * 0.13) * (0.66 + 0.34 * near) * (0.80 + 0.20 * seam); v *= 1.05 - 0.17 * step(250, 830, Math.abs(x - w / 2));
    p.r = clamp(206 * v, 0, 255); p.g = clamp(168 * v, 0, 255); p.b = clamp(122 * v, 0, 255); p.a = 238;
  });
}

// ---------- 연필 밑그림: 나무 코끼리(gallery.mjs 의 cutout)와 같은 몸에 다리만 넷이다 ----------
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * h * k / 6; };
const seg = ([x, y], [ax, ay, r1], [bx, by, r2]) => { const px = x - ax, py = y - ay, dx = bx - ax, dy = by - ay, t = clamp((px * dx + py * dy) / (dx * dx + dy * dy)); return Math.hypot(px - dx * t, py - dy * t) - (r1 + (r2 - r1) * t); };
const TRUNK = smooth([[-1.02, 1.22, 0.30], [-1.40, 0.98, 0.215], [-1.545, 0.64, 0.160], [-1.66, 0.40, 0.130], [-1.98, 0.33, 0.110], [-2.16, 0.47, 0.100]], 4).map(([x, y], i, all) => [x, y, 0.30 - 0.20 * (i / (all.length - 1)) ** 0.62]);
const body = (q) => { const [x, y] = q, k = Math.hypot((x - 0.22) / 1.04, (y - 1.16) / 0.62); let d = (k - 1) * 0.62; d = smin(d, Math.hypot(x + 0.84, y - 1.40) - 0.47, 0.22); let t = 9; for (let i = 1; i < TRUNK.length; i++) t = Math.min(t, seg(q, TRUNK[i - 1], TRUNK[i])); return smin(d, t, 0.10); };
const leg = (a, b, r1, r2) => (q) => seg(q, [...a, r1], [...b, r2]);
/** 모양의 둘레를 차례로 잇는다(칸마다 값이 0 이 되는 자리를 찾아 잇는다) */
function outline(d, [x0, y0, x1, y1], n = 0.03) {
  const cols = Math.ceil((x1 - x0) / n), rows = Math.ceil((y1 - y0) / n), v = Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: cols + 1 }, (_, i) => d([x0 + i * n, y0 + j * n]))), next = new Map();
  const cross = (a, b, i, j, di, dj) => { const t = a / (a - b); return [x0 + (i + di * t) * n, y0 + (j + dj * t) * n]; }, key = ([x, y]) => `${x.toFixed(4)},${y.toFixed(4)}`;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = v[j][i], b = v[j][i + 1], c = v[j + 1][i + 1], e = v[j + 1][i], pts = []; if (a < 0 !== b < 0) pts.push(cross(a, b, i, j, 1, 0)); if (b < 0 !== c < 0) pts.push(cross(b, c, i + 1, j, 0, 1)); if (e < 0 !== c < 0) pts.push(cross(e, c, i, j + 1, 1, 0)); if (a < 0 !== e < 0) pts.push(cross(a, e, i, j, 0, 1)); for (let m = 0; m + 1 < pts.length; m += 2) for (const [p, q] of [[pts[m], pts[m + 1]], [pts[m + 1], pts[m]]]) { const k = key(p); if (!next.has(k)) next.set(k, []); next.get(k).push(q); } }
  const lines = [], used = new Set(); for (const k of next.keys()) { if (used.has(k)) continue; let p = k.split(',').map(Number); const line = [p]; used.add(k); for (;;) { const q = (next.get(key(p)) || []).find((c) => !used.has(key(c))); if (!q) break; used.add(key(q)); line.push(q); p = q; } if (line.length > 6) lines.push([...line, line[0]]); }
  return lines;
}
/** 연필 선: 종이의 결에 걸려 끊기는 잔 알갱이를 촘촘히 찍는다 */
function pencil(ctx, pts, { width = 4, dark = 0.5, color = '58,54,52', seed = 1, wob = 2.4 } = {}) {
  const r = dice(seed); let gone = 0; const w0 = r() * 99;
  for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i], len = Math.hypot(bx - ax, by - ay) || 1, n = Math.max(1, Math.round(len / 0.55)); for (let k = 0; k < n; k++) { const t = k / n; gone += len / n; const press = 0.55 + 0.75 * cloud(gone / 90, w0, seed), ox = (cloud(gone / 46, w0 + 3, seed) - 0.5) * wob * 2, oy = (cloud(gone / 46, w0 + 7, seed) - 0.5) * wob * 2, nx = -(by - ay) / len, ny = (bx - ax) / len;
    for (let m = 0; m < 2; m++) { const o = (r() + r() - 1) * width * 0.62, x = ax + (bx - ax) * t + nx * o + ox, y = ay + (by - ay) * t + ny * o + oy, tooth = clouds(x / 2.1, y / 2.1, 31, 2); if (tooth < 0.31) continue; ctx.fillStyle = `rgba(${color},${dark * press * (0.35 + 0.65 * r())})`; ctx.fillRect(x, y, 1.25, 1.25); } } }
}
function sketch(ctx, w, h) {
  ctx.fillStyle = '#F2ECDD'; ctx.fillRect(0, 0, w, h);
  const S = w / 4.3, P = ([x, y]) => [(x + 2.42) * S, h * 0.80 - y * S], line = (pts, o) => pencil(ctx, pts.map(P), o), oval = (cx, cy, rx, ry, a = 0, b = 6.6) => Array.from({ length: 60 }, (_, i) => { const t = a + (b - a) * i / 59; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; });
  // 어림으로 잡은 얼개
  for (const [o, s] of [[oval(0.22, 1.16, 1.09, 0.66, 0.4, 7.4), 3], [oval(0.20, 1.18, 1.02, 0.60, 2, 8.6), 4], [oval(-0.84, 1.40, 0.50, 0.50, 1, 8), 5], [oval(-0.86, 1.38, 0.45, 0.46, 3, 9.6), 6]]) line(o, { width: 3.4, dark: 0.24, seed: s, wob: 4 });
  line([[-2.3, -0.02], [1.75, 0.0]], { width: 4, dark: 0.3, seed: 8 });
  // 뒤쪽 다리 둘, 앞쪽 다리 둘. 굵기도 길이도 조금씩 다르다
  const far = [leg([-0.02, 0.8], [0.02, 0.16], 0.19, 0.15), leg([0.50, 0.8], [0.44, 0.15], 0.19, 0.15)], close = [leg([-0.46, 0.8], [-0.52, 0.10], 0.22, 0.165), leg([0.92, 0.8], [1.02, 0.09], 0.22, 0.165)], box = [-2.6, -0.3, 1.8, 2.2];
  const front = (q) => { let d = body(q); for (const l of close) d = smin(d, l(q), 0.12); return Math.max(d, -q[1] - 0.02); };
  const hidden = (pts, d) => { const runs = [[]]; for (const p of pts) { if (d(p) > 0.012) runs.at(-1).push(p); else if (runs.at(-1).length) runs.push([]); } return runs.filter((x) => x.length > 3); };
  far.forEach((l, i) => outline((q) => Math.max(l(q), -q[1] + 0.07), box).forEach((c) => hidden(c, front).forEach((run) => { line(run, { width: 5.4, dark: 0.62, seed: 20 + i }); line(run, { width: 3.6, dark: 0.3, seed: 30 + i, wob: 5 }); })));
  for (const c of outline(front, box)) { line(c, { width: 7, dark: 0.92, seed: 11, wob: 2 }); line(c, { width: 4.4, dark: 0.5, seed: 12, wob: 6 }); }
  // 귀, 눈, 꼬리, 코의 주름, 발톱
  const ear = oval(-0.50, 1.36, 0.37, 0.41, 0.2, 7.0); line(ear, { width: 6.4, dark: 0.85, seed: 13 }); line(oval(-0.50, 1.35, 0.355, 0.40, 2.4, 9), { width: 3, dark: 0.25, seed: 14, wob: 5 });
  // 귀에만 빨간 색연필
  keep(ctx, () => { ctx.beginPath(); ear.map(P).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.clip(); for (let i = 0; i < 26; i++) { const x = -1.02 + i * 0.044; line([[x, 0.90], [x + 0.13, 1.3], [x + 0.30, 1.82]], { width: 12, dark: 0.95, color: '184,58,38', seed: 60 + i, wob: 4 }); } });
  line(oval(-1.06, 1.50, 0.034, 0.034, 0, 12), { width: 8, dark: 1, seed: 15, wob: 1 });
  line(smooth([[1.20, 1.34], [1.38, 1.14], [1.40, 0.86], [1.36, 0.74]], 12), { width: 6, dark: 0.85, seed: 16 }); for (let i = 0; i < 5; i++) line([[1.36, 0.76], [1.30 + i * 0.035, 0.60 - (i % 2) * 0.03]], { width: 4, dark: 0.8, seed: 40 + i, wob: 1 });
  [[-1.60, 0.93, 0.32, 0.03], [-1.685, 0.76, 0.28, 0.0], [-1.70, 0.60, 0.25, -0.03]].forEach(([x, y, l, d], i) => line(smooth([[x + 0.03, y], [x + l / 2, y - 0.035 + d / 2], [x + l * 0.8, y + d]], 10), { width: 4, dark: 0.6, seed: 50 + i, wob: 1 }));
  for (const [x, y] of [[-0.62, 0], [-0.52, 0], [0.91, 0], [1.01, 0]]) line(oval(x, y + 0.02, 0.045, 0.06, 0.1, 3.0), { width: 3, dark: 0.4, seed: 70 + Math.round(x * 100), wob: 1 });
  paper(ctx, w, h, 0.035, 8);
}

export default {
  'gallery-room': { w: 1600, h: 1500, cut: true, quality: 0.72, draw: room },
  'gallery-sketch': { w: 1100, h: 820, quality: 0.72, draw: sketch },
};
