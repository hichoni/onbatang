// '햇빛이 그린 잎'(app/decks/sunprint.js)의 그림. 약물을 바른 종이에 식물을 올리고 햇빛에 그을린 청사진이다.
// 식물은 모두 흰빛에 비침만 달리해 그린다. 얇은 곳은 덜 희고, 겹친 곳은 더 희고, 종이에서 뜬 곳은 가장자리가 흐리다.
//   MINICAN_PLAYWRIGHT_PATH=<Playwright> node tools/plates/draw.mjs tools/plates/sunprint.mjs <결과 폴더> <이름들 또는 all> [draft|final]
import { cloud, clouds, dice, keep, smooth, touch } from './ink.js';

const PAPER = [243, 238, 225], DARK = [11, 40, 68], BLUE = [17, 58, 94], PALE = [45, 101, 143], WHITE = '241,245,242';
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const ease = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const white = (alpha) => `rgba(${WHITE},${alpha})`;
const grain = (x, y, s) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + s * 1274126177; h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 - 0.5; };

/**
 * 붓으로 약물을 바른 자리. 옆으로 길게 rows 번 바른다. m 은 [왼쪽, 위, 오른쪽, 아래]의 맨 종이 너비.
 * 돌려주는 함수는 그 점의 [덮인 정도 0~1, 짙기 1 안팎]
 */
function coat(w, h, { m = [30, 26, 30, 26], rows = 9, seed = 5, dry = 95 } = {}) {
  const r = dice(seed), H = (h - m[1] - m[3]) / rows;
  // 붓을 대는 왼쪽은 촉촉해서 뭉툭하고, 떼는 오른쪽은 마른 붓털 자국이 길게 남는다
  const lines = Array.from({ length: rows }, () => ({ l: m[0] + (r() - 0.4) * 26, r: w - m[2] - (r() - 0.45) * 40, wet: 10 + r() * 16, dry: dry * (0.35 + r() * 0.9), tone: (r() - 0.5) * 0.16 }));
  return (x, y) => {
    const wave = (cloud(x / 190, y / 300, seed) - 0.5) * 16, v = (y - m[1] + wave) / H, i = Math.max(0, Math.min(rows - 1, Math.floor(v))), line = lines[i], f = v - i, round = Math.abs(2 * f - 1) ** 5;
    const hair = cloud(x / 700, y / 3.1, seed + i) * 0.55 + cloud(x / 420, y / 11, seed + 40 + i) * 0.45, tooth = grain(x / 1.7, y / 1.7, 5) * 0.16 + (cloud(x / 5, y / 4, seed + 70) - 0.5) * 0.3;
    const from = x - line.l - round * 16, to = line.r - round * 26 - x, wet = ease(-0.08, 0.1, from / line.wet - hair * 1.1 - tooth * 0.4), frayed = ease(-0.1, 0.12, to / line.dry - (hair - 0.2) * 1.5 - tooth);
    const rough = (cloud(x / 21, y / 50, seed + 9) - 0.5) * 7 + (cloud(x / 4, 1, seed + 3) - 0.5) * 2.4, long = Math.min(y - m[1] + wave, h - m[3] - y - wave) + rough, edge = ease(-0.8, 1.4, long);
    const seam = Math.exp(-(((i ? f : 1) * H) ** 2) / 60) * 0.18 + Math.exp(-(((i < rows - 1 ? 1 - f : 1) * H) ** 2) / 320) * 0.09, pool = Math.exp(-Math.max(0, long) / 7) * 0.4 + Math.exp(-Math.max(0, from) / 12) * 0.3;
    const wash = (clouds(x / 330, y / 240, seed + 21, 4) - 0.5) * 0.95 + (cloud(x / 420, y / 5, seed + 30) - 0.5) * 0.12, thin = 0.3 * (1 - ease(0, line.dry * 1.6, to)) * hair;
    return [wet * frayed * edge, 1 + line.tone + seam + pool + wash - thin];
  };
}
/** 짙기 → 파랑. 1 이 #113A5E 쯤이다 */
const blueOf = (d) => (d < 1 ? mix(BLUE, PALE, Math.min(1, (1 - d) * 0.9)) : mix(BLUE, DARK, Math.min(1, (d - 1) * 1.5)));
/** 종이를 깔고 그 위에 파랑을 바른다 */
function sheet(ctx, w, h, more) {
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
  const at = coat(w, h, more);
  touch(ctx, w, h, (p, x, y) => {
    const [cover, d] = at(x, y), c = mix(PAPER, blueOf(d + grain(x * 2, y * 2, 8) * 0.05), cover); // 맨 종이는 장의 바탕색 그대로 두어 이음매가 보이지 않는다
    p.r = c[0]; p.g = c[1]; p.b = c[2]; p.a = 255;
  });
}

/** 따로 그린 다음 한꺼번에 비치게 얹는다. alpha 는 비침, blur 는 종이에서 뜬 정도, box 는 그릴 자리만 [가운데 x, 가운데 y, 반지름](적으면 훨씬 빠르다) */
function layer(ctx, w, h, { alpha = 1, blur = 0, box } = {}, fn) {
  const k = ctx.canvas.width / w, edge = blur * 3 + 4, x = box ? Math.floor(box[0] - box[2] - edge) : 0, y = box ? Math.floor(box[1] - box[2] - edge) : 0, cw = box ? Math.ceil((box[2] + edge) * 2) : w, ch = box ? cw : h;
  const c = document.createElement('canvas'); c.width = cw * k; c.height = ch * k;
  const g = c.getContext('2d', { willReadFrequently: true }); g.scale(k, k); g.translate(-x, -y); g.lineCap = g.lineJoin = 'round';
  fn(g);
  keep(ctx, () => { ctx.globalAlpha *= alpha; ctx.filter = blur ? `blur(${blur * k}px)` : 'none'; ctx.drawImage(c, x, y, cw, ch); });
}
/** 점들을 길이로 고르게 따라가는 함수. t 0~1 → { x, y, a(나아가는 각) } */
function along(pts) {
  const line = smooth(pts, 40), sum = [0]; for (let i = 1; i < line.length; i++) sum.push(sum[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const all = sum[sum.length - 1], find = (d) => { let i = 1; while (i < line.length - 1 && sum[i] < d) i++; const t = (d - sum[i - 1]) / (sum[i] - sum[i - 1] || 1); return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t]; };
  const at = (t) => { const d = Math.max(0, Math.min(1, t)) * all, [x, y] = find(d), [ax, ay] = find(Math.max(0, d - 6)), [bx, by] = find(Math.min(all, d + 6)); return { x, y, a: Math.atan2(by - ay, bx - ax) }; };
  at.all = all; return at;
}
/** 끝으로 갈수록 가늘어지는 줄기 */
function stalk(ctx, at, wide, thin, color, from = 0, to = 1, steps = 90) {
  const left = [], right = []; for (let i = 0; i <= steps; i++) { const t = from + ((to - from) * i) / steps, p = at(t), r = (wide + (thin - wide) * (i / steps)) / 2; left.push([p.x - Math.sin(p.a) * r, p.y + Math.cos(p.a) * r]); right.unshift([p.x + Math.sin(p.a) * r, p.y - Math.cos(p.a) * r]); }
  ctx.beginPath(); [...left, ...right].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}

/** 깃꼴로 난 작은 잎 한 줄기(고사리의 옆 가지). 나아가는 쪽이 +x, len 길이, side 는 휘는 쪽 */
function pinna(g, len, side, { gap, wide, thin = 1, seed = 1, tone = 0.74, curl = 1 }) {
  const r = dice(seed), n = Math.max(3, Math.round(len / gap)), bend = (x) => -side * len * 0.13 * curl * (x / len) ** 2;
  for (let i = 0; i < n; i++) {
    const v = i / n, x = len * v ** 0.96, size = wide * (1 - v * 0.96) ** 0.72 * (i < 1 ? 0.86 : 1) * (0.95 + r() * 0.1), base = Math.min(gap * 0.93, size * 0.72) / 2;
    if (size < 1.2) continue;
    for (const s of [-1, 1]) keep(g, () => {
      g.translate(x, bend(x)); g.rotate(s * (1.2 - 0.34 * v) - side * 0.2 * v);
      // 뿌리 쪽이 넓고 끝이 둥근 작은 잎. 끝이 살짝 앞으로 굽는다
      const lean = -s * size * 0.13;
      g.beginPath(); g.moveTo(-s * 0 - 0.5, -base * 1.12); g.bezierCurveTo(size * 0.4, -base * 1.08 + lean * 0.4, size * 0.86, -base * 0.98 + lean, size, lean + base * 0.1); g.bezierCurveTo(size * 0.98, base * 0.8 + lean, size * 0.5, base * 1.02 + lean * 0.5, -0.5, base * 1.12); g.closePath();
      g.fillStyle = white(tone * (0.9 + r() * 0.16)); g.fill();
      if (size > 14) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(size * 0.5, lean * 0.4, size * 0.86, lean); g.lineWidth = Math.max(0.6, size * 0.028); g.strokeStyle = white(0.32); g.stroke(); }
    });
  }
  g.beginPath(); g.moveTo(-1, 0); for (let i = 1; i <= 20; i++) g.lineTo((len * i) / 20, bend((len * i) / 20)); g.lineWidth = Math.max(2.1, gap * 0.15) * thin; g.strokeStyle = white(0.92); g.stroke();
}
/** 고사리 한 줄기. 옆 가지마다 끝이 종이에서 조금씩 떠 있다 */
function fern(ctx, w, h, { line, reach, pairs = 25, from = 0.16, gap = 12.5, stem = 10, seed = 11, tilt = [1.42, 0.72], inner = 1 }) {
  const at = along(line), r = dice(seed);
  for (let i = 0; i < pairs; i++) {
    const u = i / pairs, t = from + (1 - from) * (1 - (1 - u) ** 1.34), size = reach * Math.min(1, 0.72 + 1.6 * u) * (1 - u) ** 0.8;
    for (const s of [-1, 1]) {
      const lift = r() < 0.36 ? 1.6 + r() * 3.2 : 0, p = at(t + (s > 0 ? 0.004 : 0)), len = Math.max(12, size * (0.93 + r() * 0.12) * (s > 0 ? inner : 1)), curl = 0.75 + r() * 0.7, dim = 0.86 + r() * 0.14;
      const angle = p.a + s * (tilt[0] + (tilt[1] - tilt[0]) * u + (r() - 0.5) * 0.12), key = seed + i * 2 + (s > 0 ? 1 : 0);
      const box = [p.x + Math.cos(angle) * len * 0.5, p.y + Math.sin(angle) * len * 0.5, len * 0.62 + 14], leaf = (g) => { g.translate(p.x, p.y); g.rotate(angle); pinna(g, len, s, { gap: Math.max(4.4, gap * (0.42 + 0.58 * Math.min(1, len / reach))), wide: len * 0.15 + 8, thin: 0.5 + len / reach, seed: key, curl }); };
      const part = (g, back) => { leaf(g); g.globalCompositeOperation = 'destination-in'; const fade = g.createLinearGradient(len * 0.25, 0, len * 0.8, 0); fade.addColorStop(back ? 0 : 1, 'rgba(0,0,0,0)'); fade.addColorStop(back ? 1 : 0, '#000'); g.fillStyle = fade; g.fillRect(-len, -len, len * 3, len * 2); };
      if (!lift) layer(ctx, w, h, { alpha: dim, blur: 0.35, box }, leaf);
      else { layer(ctx, w, h, { alpha: dim, blur: 0.35, box }, (g) => part(g, false)); layer(ctx, w, h, { alpha: dim * 0.9, blur: lift, box }, (g) => part(g, true)); }
    }
  }
  layer(ctx, w, h, { alpha: 0.97, blur: 0.35 }, (g) => stalk(g, at, stem, 1.2, white(1)));
}
/** 길을 따라 좁아지는 띠(풀잎). wide(t) 는 그 자리의 너비 */
function ribbon(g, at, wide, steps = 70) {
  const left = [], right = []; for (let i = 0; i <= steps; i++) { const t = i / steps, q = at(t), r = wide(t) / 2; left.push([q.x - Math.sin(q.a) * r, q.y + Math.cos(q.a) * r]); right.unshift([q.x + Math.sin(q.a) * r, q.y - Math.cos(q.a) * r]); }
  g.beginPath(); [...left, ...right].forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath();
}
const trace = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };

/** 강아지풀: 가는 줄기 끝에 털이 난 이삭, 줄기를 감싸고 휘는 긴 잎 */
function foxtail(ctx, w, h) {
  const r = dice(21), stem = along([[300, 1420], [306, 1100], [318, 760], [326, 520], [352, 360]]), ear = along([[352, 372], [372, 270], [420, 170], [500, 96], [560, 74]]);
  const blades = [[[[304, 1130], [262, 960], [176, 800], [82, 716], [18, 742]], 27], [[[316, 860], [356, 700], [434, 590], [520, 546], [592, 588]], 23], [[[302, 1240], [330, 1120], [398, 1030], [470, 1010]], 16]];
  for (const [line, wide] of blades) {
    const at = along(line), shape = (t) => wide * Math.min(1, 0.45 + t * 3) * (1 - t) ** 0.62 + 0.6;
    layer(ctx, w, h, { alpha: 0.96, blur: 0.4 }, (g) => { ribbon(g, at, shape); g.fillStyle = white(0.6); g.fill(); keep(g, () => { g.clip(); for (const k of [-0.36, -0.22, -0.1, 0.1, 0.22, 0.36]) { trace(g, Array.from({ length: 50 }, (_, i) => { const t = i / 49, q = at(t), o = shape(t) * k; return [q.x - Math.sin(q.a) * o, q.y + Math.cos(q.a) * o]; })); g.lineWidth = 0.9; g.strokeStyle = white(0.34); g.stroke(); } }); stalk(g, at, 3.4, 0.8, white(0.85)); });
  }
  layer(ctx, w, h, { alpha: 0.96, blur: 0.35 }, (g) => stalk(g, stem, 8, 4, white(1)));
  // 잎집: 줄기를 감싼 자리는 두 겹이라 더 희다
  layer(ctx, w, h, { alpha: 0.7, blur: 0.4 }, (g) => { stalk(g, stem, 14, 11, white(0.9), 0.02, 0.3); stalk(g, stem, 12, 9, white(0.9), 0.34, 0.56); });
  const body = (t) => 25 * Math.min(1, 0.5 + t * 5) * Math.min(1, (1.02 - t) * 2.6) ** 0.8;
  layer(ctx, w, h, { alpha: 0.9, blur: 0.4 }, (g) => { for (let i = 0; i < 760; i++) { const t = r() * 0.985, q = ear(t), side = (r() - 0.5) * 2, o = body(t) * side * 0.8, a = q.a + side * (0.55 + r() * 0.5), len = (46 + r() * 44) * (1 - t * 0.35), x = q.x - Math.sin(q.a) * o, y = q.y + Math.cos(q.a) * o; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * len * 0.55, y + Math.sin(a) * len * 0.55, x + Math.cos(a - side * 0.2) * len, y + Math.sin(a - side * 0.2) * len); g.lineWidth = 0.85; g.strokeStyle = white(0.5); g.stroke(); } });
  layer(ctx, w, h, { alpha: 0.95, blur: 0.4 }, (g) => { for (let i = 0; i < 330; i++) { const t = (i / 330) * 0.985, q = ear(t), side = Math.sin(i * 2.4), o = body(t) * side, a = q.a + side * 0.5; g.beginPath(); g.ellipse(q.x - Math.sin(q.a) * o, q.y + Math.cos(q.a) * o, 9.5, 4.8, a, 0, 7); g.fillStyle = white(0.46 + r() * 0.2); g.fill(); } });
}

/** 단풍잎: 일곱 갈래, 가장자리에 잔 톱니 */
function maple(ctx, w, h) {
  const r = dice(8), cx = 500, cy = 640, LOBES = [[0, 596, 78], [0.66, 536, 75], [-0.64, 552, 76], [1.31, 424, 64], [-1.29, 436, 65], [2.0, 236, 40], [-1.98, 246, 41]];
  const half = (t) => 5.9 * t ** 1.05 * (1 - t) ** 1.42;
  const lobes = LOBES.map(([turn, len, wide], n) => {
    const bend = (r() - 0.5) * 0.12, at = (t, o) => { const a = -Math.PI / 2 + turn + bend * t * t, x = Math.cos(a) * len * t, y = Math.sin(a) * len * t; return [cx + x - Math.sin(a) * o, cy + y + Math.cos(a) * o]; }, teeth = Math.round(10 + len / 32), sides = [[], []], veins = [];
    for (const s of [1, -1]) for (let k = 0; k < teeth; k++) { const a = 0.05 + (0.95 * k) / teeth, b = a + (0.95 / teeth) * 0.86, jag = 0.86 + r() * 0.1; sides[s > 0 ? 0 : 1].push(at(a, s * wide * half(a) * jag), at(b, s * (wide * half(b) * 1.06 + 1.6))); if (a > 0.36 && k < teeth - 1) veins.push([at(Math.max(0.03, a - 0.11), 0), at((a + b) / 2 - 0.03, s * wide * half(a) * 0.55), at(b - 0.01, s * wide * half(b) * 1.02)]); }
    return { path: [at(0, 0), ...sides[0], at(1, 0), ...sides[1].reverse()], veins, rib: Array.from({ length: 24 }, (_, i) => at(i / 23, 0)), n };
  });
  layer(ctx, w, h, { alpha: 0.74, blur: 0.5 }, (g) => { g.fillStyle = white(1); for (const l of lobes) { trace(g, l.path); g.closePath(); g.fill(); } g.beginPath(); g.arc(cx, cy, 38, 0, 7); g.fill(); });
  layer(ctx, w, h, { alpha: 0.9, blur: 0.35 }, (g) => { for (const l of lobes) { const at = along(l.rib); stalk(g, at, 6, 1, white(0.95)); g.lineWidth = 1.4; g.strokeStyle = white(0.36); for (const v of l.veins) { g.beginPath(); g.moveTo(...v[0]); g.quadraticCurveTo(...v[1], ...v[2]); g.stroke(); } } });
  layer(ctx, w, h, { alpha: 0.97, blur: 0.4 }, (g) => stalk(g, along([[cx, cy], [cx + 10, cy + 120], [cx + 46, cy + 240], [cx + 108, cy + 344]]), 7, 10, white(1)));
}

/** 토끼풀: 작은잎 석 장이 모인 잎 셋과 둥근 꽃 하나. 잎마다 옅은 무늬가 있다 */
function clover(ctx, w, h) {
  const r = dice(5);
  const leaf = (x, y, size, turn, foot) => {
    layer(ctx, w, h, { alpha: 0.95, blur: 0.35 }, (g) => stalk(g, along(foot), 7, 4.6, white(1)));
    for (const [i, k] of [[0, 1], [1, 0.94], [2, 0.96]]) layer(ctx, w, h, { alpha: 0.92, blur: i === 1 ? 1.5 : 0.45, box: [x, y, size * 1.3] }, (g) => {
      g.translate(x, y); g.rotate(turn + (i * Math.PI * 2) / 3 + (r() - 0.5) * 0.16); const L = size * k, W = L * 0.5;
      const path = () => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(L * 0.22, -W * 0.5, L * 0.45, -W * 1.06, L * 0.78, -W * 0.98); g.bezierCurveTo(L * 1.0, -W * 0.9, L * 1.06, -W * 0.28, L * 0.95, 0); g.bezierCurveTo(L * 1.06, W * 0.28, L * 1.0, W * 0.9, L * 0.78, W * 0.98); g.bezierCurveTo(L * 0.45, W * 1.06, L * 0.22, W * 0.5, 0, 0); g.closePath(); };
      path(); g.fillStyle = white(0.68); g.fill(); keep(g, () => { path(); g.clip();
        g.lineWidth = 1; g.strokeStyle = white(0.22); for (const s of [-1, 1]) for (let j = 1; j < 17; j++) { const u = j / 17; g.beginPath(); g.moveTo(L * u * 0.86, 0); g.quadraticCurveTo(L * (u * 0.86 + 0.16), s * W * 0.5, L * (u * 0.8 + 0.34), s * W * 1.05); g.stroke(); }
        g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(L * 0.3, -W); g.quadraticCurveTo(L * 0.66, -W * 0.3, L * 0.7, 0); g.quadraticCurveTo(L * 0.66, W * 0.3, L * 0.3, W); g.filter = 'blur(9px)'; g.lineWidth = L * 0.13; g.strokeStyle = 'rgba(0,0,0,.3)'; g.stroke(); g.filter = 'none'; });
      g.beginPath(); g.moveTo(0, 0); g.lineTo(L * 0.94, 0); g.lineWidth = 2.2; g.strokeStyle = white(0.75); g.stroke();
    });
  };
  leaf(300, 420, 218, -1.62, [[430, 1290], [418, 980], [370, 680], [300, 420]]);
  leaf(600, 660, 168, -1.2, [[446, 1290], [470, 1080], [530, 850], [600, 660]]);
  leaf(196, 830, 140, -1.9, [[420, 1290], [372, 1130], [270, 960], [196, 830]]);
  const fx = 590, fy = 232, foot = [[438, 1290], [470, 900], [540, 560], [fx, fy + 22]];
  layer(ctx, w, h, { alpha: 0.95, blur: 0.35 }, (g) => stalk(g, along(foot), 8, 5.5, white(1)));
  // 꽃: 가는 꽃송이가 가운데에서 사방으로 난다. 아래쪽 것은 처진다
  layer(ctx, w, h, { alpha: 0.95, blur: 0.5 }, (g) => { for (let i = 0; i < 170; i++) { const a = -Math.PI / 2 + (r() - 0.5) * Math.PI * 1.86, near = 6 + r() * 26, len = 34 + r() * 26, sag = Math.sin(a) > 0.1 ? 1 : 0; keep(g, () => { g.translate(fx + Math.cos(a) * near, fy + 16 + Math.sin(a) * near); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.5, -6.5, len, 1.5); g.quadraticCurveTo(len * 0.55, 6.5, 0, 0); g.fillStyle = white(sag ? 0.26 : 0.32); g.fill(); }); } });
}

/** 은행잎: 부채꼴. 잎맥이 밑에서부터 두 갈래로 갈라져 나간다. 글을 올릴 수 있게 거의 희다 */
function ginkgo(ctx, w, h) {
  const bx = 820, by = 1010, SPAN = 1.42, R = 880;
  const edge = (a) => { const u = a / SPAN, cut = Math.exp(-(((a - 0.1) / 0.035) ** 2)) * 0.17 + Math.exp(-(((a - 0.1) / 0.13) ** 2)) * 0.07; return R * (1 - 0.12 * Math.abs(u) ** 2.6 - 0.3 * (1 - Math.sqrt(1 - Math.min(1, Math.max(0, (Math.abs(u) - 0.84) / 0.16)) ** 2)) - cut + (cloud(a * 7 + 9, 2, 3) - 0.5) * 0.06 + (cloud(a * 26 + 9, 5, 4) - 0.5) * 0.02); };
  const spot = (a, k) => { const squeeze = 1 + 0.16 * (1 - k) * (a / SPAN) ** 2, d = edge(a) * k; return [bx + Math.sin(a * (0.72 + 0.28 * k ** 0.6) * squeeze) * d, by - Math.cos(a * (0.72 + 0.28 * k ** 0.6) * squeeze) * d]; };
  const outline = [...Array.from({ length: 41 }, (_, i) => spot(-SPAN, i / 40)), ...Array.from({ length: 260 }, (_, i) => spot(-SPAN + (2 * SPAN * i) / 259, 1)), ...Array.from({ length: 41 }, (_, i) => spot(SPAN, 1 - i / 40))];
  layer(ctx, w, h, { alpha: 1, blur: 0.7 }, (g) => {
    trace(g, outline); g.closePath(); g.fillStyle = white(0.955); g.fill(); keep(g, () => { trace(g, outline); g.closePath(); g.clip(); g.globalCompositeOperation = 'destination-out';
      // 모두 한 길로 이어 한 번에 그으면 갈라지기 앞의 겹친 자리가 진해지지 않는다
      g.beginPath();
      for (let i = 0; i <= 168; i++) {
        const level = i % 8 === 0 ? 0 : i % 4 === 0 ? 0.2 : i % 2 === 0 ? 0.4 : 0.62, room = level > 0.5 ? 2 : level > 0.3 ? 4 : 8, turn = (n) => SPAN * 0.985 * (n / 84 - 1), a = turn(i), from = turn(Math.floor(i / room) * room);
        for (let k = level, n = 0; k <= 1.001; k += 0.02, n++) { const t = level ? Math.min(1, (k - level) / 0.2) : 1, q = spot(from + (a - from) * t * t * (3 - 2 * t), Math.min(0.995, k)); if (n) g.lineTo(...q); else g.moveTo(...q); }
      }
      g.lineWidth = 1.5; g.strokeStyle = 'rgba(0,0,0,.17)'; g.stroke(); });
  });
  layer(ctx, w, h, { alpha: 0.98, blur: 0.4 }, (g) => { stalk(g, along([[bx, by - 26], [bx + 4, by + 60], [bx + 50, by + 180], [bx + 150, by + 300]]), 17, 11, white(1)); trace(g, [[bx - 34, by - 34], [bx, by + 26], [bx + 34, by - 34]]); g.closePath(); g.fillStyle = white(1); g.fill(); });
}

/** 코스모스: 얇은 꽃잎 여덟 장이 서로 겹치고, 실처럼 가는 잎이 달린다 */
function cosmos(ctx, w, h, [cx, cy], L, foot) {
  const r = dice(17), stem = along([[cx, cy], ...foot]);
  layer(ctx, w, h, { alpha: 0.95, blur: 0.4 }, (g) => { stalk(g, stem, 7, 10, white(1));
    for (const [t, side, size] of [[0.44, 1, 0.9], [0.5, -1, 0.78]]) { const q = stem(t), axis = q.a + Math.PI + side * 0.85, bone = along([[q.x, q.y], [q.x + Math.cos(axis) * 110 * size, q.y + Math.sin(axis) * 110 * size], [q.x + Math.cos(axis + side * 0.3) * 250 * size, q.y + Math.sin(axis + side * 0.3) * 250 * size]]); stalk(g, bone, 3.6, 1.6, white(0.95));
      for (let i = 1; i < 8; i++) for (const s of [-1, 1]) { const b = bone(i / 8.4), a = b.a + s * (0.62 + r() * 0.2), len = 96 * size * (1 - i / 10) * (0.8 + r() * 0.4), x = b.x + Math.cos(a) * len, y = b.y + Math.sin(a) * len; g.lineWidth = 2.1; g.strokeStyle = white(0.85); g.beginPath(); g.moveTo(b.x, b.y); g.quadraticCurveTo(b.x + Math.cos(a) * len * 0.5, b.y + Math.sin(a) * len * 0.5, x + Math.cos(b.a) * len * 0.14, y + Math.sin(b.a) * len * 0.14); g.stroke(); } } });
  for (const i of [0, 3, 6, 1, 4, 7, 2, 5]) {
    const turn = (i * Math.PI) / 4 + 0.2 + (r() - 0.5) * 0.12, len = L * (0.95 + r() * 0.09), W = len * (0.36 + r() * 0.03), soft = i === 6 ? 2.4 : 0.6;
    layer(ctx, w, h, { alpha: 0.96, blur: soft, box: [cx + Math.cos(turn) * len * 0.5, cy + Math.sin(turn) * len * 0.5, len * 0.72] }, (g) => {
      g.translate(cx, cy); g.rotate(turn);
      const path = () => { g.beginPath(); g.moveTo(0, -7); g.bezierCurveTo(len * 0.22, -W * 0.34, len * 0.42, -W, len * 0.74, -W); g.bezierCurveTo(len * 0.88, -W, len * 0.95, -W * 0.8, len * 0.985, -W * 0.52); g.quadraticCurveTo(len * 0.955, -W * 0.34, len * 0.962, -W * 0.24); g.quadraticCurveTo(len * 1.03, -W * 0.06, len * 1.02, W * 0.05); g.quadraticCurveTo(len * 0.965, W * 0.18, len * 0.965, W * 0.27); g.quadraticCurveTo(len * 1.0, W * 0.4, len * 0.98, W * 0.56); g.bezierCurveTo(len * 0.95, W * 0.82, len * 0.88, W, len * 0.74, W); g.bezierCurveTo(len * 0.42, W, len * 0.22, W * 0.34, 0, 7); g.closePath(); };
      path(); const tone = g.createLinearGradient(0, 0, len, 0); tone.addColorStop(0, white(0.62)); tone.addColorStop(0.35, white(0.42)); tone.addColorStop(1, white(0.34)); g.fillStyle = tone; g.fill();
      keep(g, () => { path(); g.clip(); for (let k = -6; k <= 6; k++) { const o = k / 6.4; g.beginPath(); g.moveTo(0, o * 7); g.bezierCurveTo(len * 0.25, o * W * 0.36, len * 0.42, o * W * 0.98, len * 0.98, o * W * (0.96 + r() * 0.05)); g.lineWidth = k % 3 ? 1.1 : 1.9; g.strokeStyle = white(k % 3 ? 0.14 : 0.24); g.stroke(); } });
    });
  }
  layer(ctx, w, h, { alpha: 0.97, blur: 0.5 }, (g) => { for (let i = 0; i < 150; i++) { const d = Math.sqrt(i / 150) * L * 0.135, a = i * 2.39996, len = 13 + r() * 6; keep(g, () => { g.translate(cx + Math.cos(a) * d, cy + Math.sin(a) * d); g.rotate(a); g.beginPath(); g.ellipse(0, 0, len * 0.55, 4.2, 0, 0, 7); g.fillStyle = white(0.62 + r() * 0.3); g.fill(); }); } });
}
/** 사철나무 가지: 두껍고 매끈한 잎이 빛을 막아 온통 희다 */
function spindle(ctx, w, h, line, size) {
  const r = dice(9), stem = along(line);
  layer(ctx, w, h, { alpha: 0.98, blur: 0.4 }, (g) => stalk(g, stem, 13, 5, white(1)));
  const leaf = (x, y, turn, len, soft) => layer(ctx, w, h, { alpha: 0.985, blur: soft, box: [x + Math.cos(turn) * len * 0.55, y + Math.sin(turn) * len * 0.55, len * 0.7] }, (g) => {
    g.translate(x, y); g.rotate(turn); const W = len * 0.285, foot = len * 0.09, up = [], down = [], half = (t) => W * 1.9 * t ** 0.72 * Math.sqrt(Math.max(0, 1 - t ** 2.6)) * (1 - 0.36 * t);
    for (let i = 0; i <= 120; i++) { const t = i / 120, o = half(t) + (t > 0.3 && t < 0.96 ? Math.abs(Math.sin(t * 40)) * 1.5 : 0); up.push([foot + (len - foot) * t, -o]); down.unshift([foot + (len - foot) * t, o]); }
    trace(g, [[0, -3.6], ...up, ...down, [0, 3.6]]); g.closePath(); g.fillStyle = white(1); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.strokeStyle = 'rgba(0,0,0,.13)'; g.lineWidth = 2.6; trace(g, [[foot, 0], [len * 0.94, 0]]); g.stroke(); g.lineWidth = 1.4; g.strokeStyle = 'rgba(0,0,0,.07)';
    for (let i = 1; i < 7; i++) for (const s of [-1, 1]) { const t = i / 7.4; g.beginPath(); g.moveTo(foot + (len - foot) * t, 0); g.quadraticCurveTo(foot + (len - foot) * (t + 0.09), s * W * 0.4, foot + (len - foot) * (t + 0.15), s * half(t + 0.15) * 0.8); g.stroke(); }
  });
  [0.26, 0.54, 0.8].forEach((t, i) => { for (const s of [-1, 1]) { const q = stem(t); leaf(q.x, q.y, q.a + s * (1.02 - i * 0.1 + r() * 0.12), size * (1 - i * 0.1) * (0.95 + r() * 0.1), i === 1 && s > 0 ? 2.2 : 0.5); } });
  const q = stem(1); leaf(q.x, q.y, q.a - 0.44, size * 0.66, 0.5); leaf(q.x, q.y, q.a + 0.5, size * 0.58, 0.5);
}
/** 식물을 따로 그려 손질한 다음 파란 종이 위에 찍는다 */
function printOn(ctx, w, h, plant, more) {
  const c = document.createElement('canvas'); c.width = ctx.canvas.width; c.height = ctx.canvas.height; const g = c.getContext('2d'); g.scale(c.width / w, c.height / h); plant(g); finish(g, w, h, { step: 2, ...more }); ctx.drawImage(c, 0, 0, w, h);
}

/** 아까시나무 잎: 긴 축 양쪽으로 둥근 작은잎이 마주 난다. draw(g, 길이, 너비) 가 작은잎 하나를 그린다 */
const LOCUST = along([[452, 676], [690, 610], [980, 614], [1250, 662], [1434, 654]]);
function locust(g, leaflet, axis) {
  const r = dice(27), n = 9; axis(g);
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const q = LOCUST(0.1 + (i / n) * 0.88 + (s > 0 ? 0.012 : 0)), len = 178 * (0.74 + 0.5 * Math.sin(((i + 1.4) / (n + 1.6)) * Math.PI) ** 0.9) * 0.86 * (0.95 + r() * 0.1), turn = q.a + s * (1.32 - i * 0.045 + (r() - 0.5) * 0.12); keep(g, () => { g.translate(q.x, q.y); g.rotate(turn); leaflet(g, len, len * 0.23); }); }
  const q = LOCUST(1); keep(g, () => { g.translate(q.x, q.y); g.rotate(q.a + 0.05); leaflet(g, 132, 32); });
}
const oval = (g, len, W) => { g.beginPath(); g.moveTo(8, 0); g.bezierCurveTo(len * 0.12, -W * 1.12, len * 0.5, -W * 1.24, len * 0.86, -W * 0.72); g.quadraticCurveTo(len * 0.99, -W * 0.36, len * 0.985, 0); g.quadraticCurveTo(len * 0.99, W * 0.36, len * 0.86, W * 0.72); g.bezierCurveTo(len * 0.5, W * 1.24, len * 0.12, W * 1.12, 8, 0); g.closePath(); };
/** 만드는 차례 네 칸: 노란 약물을 바르고, 잎을 올리고, 햇빛에 짙어지고, 물에 씻으면 파랗게 남는다. 잎 하나가 칸을 가로지른다 */
function steps(ctx, w, h) {
  const WET = [203, 194, 96], DRY = [176, 178, 104], SUN = [70, 100, 108], at = coat(w * 1.4, h, { m: [44, 34, 0, 150], rows: 5, seed: 14, dry: 10 }), last = coat(330, 190, { m: [58, 6, 12, 22], rows: 1, seed: 44, dry: 170 });
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
  touch(ctx, w, h, (p, x, y) => {
    const tiny = grain(x * 2, y * 2, 8), pulp = 1 + (clouds(x / 120, y / 120, 77, 3) - 0.5) * 0.03 + tiny * 0.014, bare = PAPER.map((v) => v * pulp); let c;
    if (x < 400) { let [cover, d] = at(x, y); if (y > h - 176) { const [more, e] = last(x, y - h + 176); if (more > cover) { cover = more; d = e; } } c = mix(bare, WET.map((v, i) => v * (1 - (d - 1) * [0.3, 0.36, 0.7][i])), cover); }
    else { const [, d] = coat400(x, y), k = d - 1 + tiny * 0.04; c = x < 800 ? DRY.map((v) => v * (1 - k * 0.24)) : x < 1200 ? SUN.map((v) => v * (1 - k * 0.42)) : blueOf(1 + k); }
    p.r = c[0]; p.g = c[1]; p.b = c[2]; p.a = 255;
  });
  const green = (g, len, W) => { oval(g, len, W); g.fillStyle = '#4c6632'; g.fill(); keep(g, () => { oval(g, len, W); g.clip(); g.fillStyle = 'rgba(214,224,150,.16)'; g.fillRect(0, -W * 2, len, W * 2); g.lineWidth = 1.2; g.strokeStyle = 'rgba(214,224,150,.24)'; for (let i = 1; i < 8; i++) for (const s of [-1, 1]) { g.beginPath(); g.moveTo((len * i) / 9, 0); g.lineTo((len * i) / 9 + W * 0.7, s * W * 1.1); g.stroke(); } }); g.beginPath(); g.moveTo(0, 0); g.lineTo(len * 0.95, 0); g.lineWidth = 2.4; g.strokeStyle = '#8fa05a'; g.stroke(); };
  keep(ctx, () => { ctx.beginPath(); ctx.rect(400, 0, 800, h); ctx.clip();
    layer(ctx, w, h, { alpha: 0.42, blur: 6 }, (g) => { g.translate(9, 13); locust(g, (q, len, W) => { oval(q, len, W); q.fillStyle = '#1c2616'; q.fill(); }, (q) => stalk(q, LOCUST, 10, 4, '#1c2616')); });
    layer(ctx, w, h, { alpha: 1, blur: 0.3 }, (g) => locust(g, green, (q) => stalk(q, LOCUST, 9, 3.4, '#7c8c4a'))); });
  keep(ctx, () => { ctx.beginPath(); ctx.rect(1200, 0, 400, h); ctx.clip();
    printOn(ctx, w, h, (g) => { layer(g, w, h, { alpha: 0.95, blur: 0.5 }, (q) => locust(q, (z, len, W) => { oval(z, len, W); z.fillStyle = white(0.72); z.fill(); keep(z, () => { oval(z, len, W); z.clip(); z.lineWidth = 1.2; z.strokeStyle = white(0.4); for (let i = 1; i < 10; i++) for (const s of [-1, 1]) { z.beginPath(); z.moveTo((len * i) / 11, 0); z.lineTo((len * i) / 11 + W * 0.7, s * W * 1.1); z.stroke(); } }); z.beginPath(); z.moveTo(0, 0); z.lineTo(len * 0.95, 0); z.lineWidth = 2.6; z.strokeStyle = white(0.9); z.stroke(); }, (z) => stalk(z, LOCUST, 9, 3.4, white(1)))); }, { amount: 0.24, seed: 7 }); });
}
const coat400 = coat(1600, 900, { m: [-200, -40, -200, -40], rows: 8, seed: 23 });

/**
 * 마지막 손질: 비치는 곳에 연한 파랑을 섞고(회색으로 보이지 않게), 종이와 덜 닿은 곳은 얼룩덜룩하게 파랑이 돈다.
 * 비침은 완성할 크기로 줄인 다음 step 씩 끊는다. 비침은 손실 없이 저장되어서 단계가 적을수록 파일이 작다.
 */
function finish(ctx, w, h, { amount = 0.2, seed = 4, size = 150, step = 12 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(ctx.canvas, 0, 0, w, h);
  touch(g, w, h, (p, x, y) => {
    if (p.a < step / 2) { p.r = 200; p.g = 220; p.b = 232; p.a = 0; return; }
    const v = mix(mix([150, 192, 218], [243, 247, 244], ease(0.25, 0.95, p.a / 255)), [104, 158, 193], amount * ease(0.42, 0.75, clouds(x / size, y / size, seed, 3)));
    p.r = v[0]; p.g = v[1]; p.b = v[2]; p.a = Math.min(255, Math.round(p.a / step) * step);
  });
  ctx.clearRect(0, 0, w, h); ctx.imageSmoothingEnabled = false; ctx.drawImage(c, 0, 0, w, h);
}

const SHEET = { m: [34, 30, 34, 30], rows: 8, seed: 5 };

export default {
  // 붓 자국이 둘레에 남은 파란 종이
  'sunprint-sheet': { w: 1600, h: 900, quality: 0.8, draw(ctx, w, h) { sheet(ctx, w, h, SHEET); } },
  // 위 종이의 맨 종이 둘레만. 식물 위에 덮으면 약물을 바르지 않은 곳에는 아무것도 찍히지 않는다
  'sunprint-rim': { w: 1600, h: 900, cut: true, quality: 0.8, draw(ctx, w, h) {
    const at = coat(w, h, SHEET), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true });
    touch(g, w, h, (p, x, y) => { [p.r, p.g, p.b] = PAPER; p.a = Math.min(255, Math.round((1 - at(x + 0.25, y + 0.25)[0]) * 8) * 32); });
    ctx.imageSmoothingEnabled = false; ctx.drawImage(c, 0, 0, w, h);
  } },
  // 휘어진 고사리
  'sunprint-fern': { w: 1600, h: 900, cut: true, quality: 0.6, draw(ctx, w, h) {
    fern(ctx, w, h, { line: [[128, 960], [148, 720], [246, 460], [470, 262], [800, 160], [1150, 158], [1480, 268]], reach: 322, pairs: 32, gap: 13, stem: 12, inner: 0.82, from: 0.185 });
    finish(ctx, w, h);
  } },
  'sunprint-grass': { w: 620, h: 1400, cut: true, quality: 0.6, draw(ctx, w, h) { foxtail(ctx, w, h); finish(ctx, w, h, { amount: 0.12, seed: 6 }); } },
  'sunprint-maple': { w: 1000, h: 1000, cut: true, quality: 0.6, draw(ctx, w, h) { maple(ctx, w, h); finish(ctx, w, h, { amount: 0.1, seed: 9, size: 220 }); } },
  'sunprint-clover': { w: 800, h: 1280, cut: true, quality: 0.6, draw(ctx, w, h) { clover(ctx, w, h); finish(ctx, w, h, { amount: 0.16, seed: 3 }); } },
  'sunprint-ginkgo': { w: 1640, h: 1300, cut: true, quality: 0.6, draw(ctx, w, h) { ginkgo(ctx, w, h); finish(ctx, w, h, { amount: 0.05, seed: 12, size: 320 }); } },
  // 바르기, 올리기, 쬐기, 씻기
  'sunprint-steps': { w: 1600, h: 900, quality: 0.78, draw: steps },
  // 왼쪽 반은 비치는 코스모스, 오른쪽 반은 빛을 막은 사철나무
  'sunprint-pair': { w: 1600, h: 900, quality: 0.78, draw(ctx, w, h) {
    sheet(ctx, w, h, { m: [-200, -40, -200, -40], rows: 8, seed: 23 });
    printOn(ctx, w, h, (g) => cosmos(g, w, h, [452, 268], 322, [[572, 452], [668, 660], [716, 960]]), { amount: 0.16, seed: 5 });
    printOn(ctx, w, h, (g) => spindle(g, w, h, [[1690, 1050], [1520, 872], [1350, 716], [1190, 566]], 312), { amount: 0.05, seed: 6 });
  } },
  // 고사리 옆 가지 몇 개를 아주 가까이에서
  'sunprint-close': { w: 900, h: 1200, quality: 0.76, draw(ctx, w, h) {
    sheet(ctx, w, h, { m: [-200, -60, -300, -60], rows: 7, seed: 61 });
    printOn(ctx, w, h, (g) => fern(g, w, h, { line: [[70, 1420], [150, 1060], [300, 660], [520, 240], [760, -160], [900, -420]], reach: 760, pairs: 15, from: 0.04, gap: 40, stem: 26, seed: 40, tilt: [1.36, 0.9] }), { amount: 0.26, seed: 8, size: 240 });
  } },
};
