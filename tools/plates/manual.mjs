// 말 없는 설명서: 원근 없이 비스듬히 내려다본 선 그림(달걀을 지키는 상자와 그 부품). draw.mjs 로 그린다.
// 물건을 세모 조각으로 만들어 깊이를 재고, 보이는 모서리만 골라 선으로 긋는다. 물건의 바깥 선은 안쪽 선의 두 배 굵기다.
// 길이는 모두 cm. x 는 오른쪽 위로, y 는 왼쪽 위로 멀어지고 z 는 위다. 색은 네 단계(윗면, 왼쪽 면, 오른쪽 면, 그늘)뿐이고, 지금 끼울 조각만 주황이다.
import { dice } from './ink.js';

const INK = '#161616';
const WHITE = ['#FFFFFF', '#E9E6DD', '#C9C5BA', '#ABA79B'], ORANGE = ['#FF8B45', '#FF6A13', '#DE5206', '#B84303'], BLACK = [INK, INK, INK, INK];
const { cos, sin, PI, hypot, min, max, floor, ceil, abs, round } = Math;

// 셈
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const turn = (axis, deg) => { const c = cos(deg * PI / 180), s = sin(deg * PI / 180), [i, j] = { x: [1, 2], y: [2, 0], z: [0, 1] }[axis]; return (p) => { const q = [...p]; q[i] = p[i] * c - p[j] * s; q[j] = p[i] * s + p[j] * c; return q; }; };
const move = (x, y, z) => (p) => [p[0] + x, p[1] + y, p[2] + z];
const chain = (...fns) => (p) => fns.reduce((q, f) => f(q), p);

// 모양: 고리(점의 줄)를 이어 붙인다. 위에서 볼 때 시계 반대 방향이면 겉이 밖을 본다
const loft = (A, B) => A.flatMap((a, i) => { const j = (i + 1) % A.length; return [[a, A[j], B[j]], [a, B[j], B[i]]]; });
const lofts = (...loops) => loops.slice(1).flatMap((l, i) => loft(loops[i], l));
const cap = (L, down) => { const c = L.reduce(add).map((v) => v / L.length); return L.map((p, i) => { const q = L[(i + 1) % L.length]; return down ? [c, q, p] : [c, p, q]; }); };
const M = 15;                                       // 둥근 모서리 하나를 나누는 수
const ringOf = (r, z, cx = 0, cy = 0) => Array.from({ length: 4 * (M + 1) }, (_, k) => { const c = floor(k / (M + 1)), i = k % (M + 1), t = (45 + 90 * c + (i / M - 0.5) * 90 * (M / (M + 1))) * PI / 180; return [cx + r * cos(t), cy + r * sin(t), z]; });
const square = (h, r, z) => Array.from({ length: 4 * (M + 1) }, (_, k) => { const c = floor(k / (M + 1)), i = k % (M + 1), t = (90 * c + (i / M) * 90) * PI / 180, m = (45 + 90 * c) * PI / 180; return [Math.sign(cos(m)) * (h - r) + r * cos(t), Math.sign(sin(m)) * (h - r) + r * sin(t), z]; });
const four = (h, z) => [[h, h, z], [-h, h, z], [-h, -h, z], [h, -h, z]];

const S = 5, WALL = 0.6, HIGH = 11, LID = 5.4;     // 상자: 가로의 반, 벽의 두께, 높이, 뚜껑 가로의 반
const HOLE = 1.6, PAD = 4.35, THICK = 3.2;           // 스펀지: 구멍의 반지름, 가로의 반, 두께
/** 위가 열린 상자. 바닥이 z = 0 */
const tray = (h = S, high = HIGH, w = WALL) => [...cap(four(h, 0), true), ...lofts(four(h, 0), four(h, high), four(h - w, high), four(h - w, w)), ...cap(four(h - w, w))];
/** 뚜껑: 뒤집은 얕은 상자. 윗면이 z = 2.6 */
const lidOf = () => tray(LID, 2.6, 0.32).map((t) => t.map(chain(turn('x', 180), move(0, 0, 2.6))));
const pad = (h = PAD, t = THICK, r = 0.9) => lofts(square(h, r, 0), square(h, r, t), ringOf(HOLE, t), ringOf(HOLE, 0), square(h, r, 0));
/** 달걀: 뾰족한 쪽이 위. 가운데가 0 */
const EA = 2.85, EB = 2.2, eggAt = (t, a) => { const c = cos(t), r = EB * sin(t) * (1 - 0.17 * c) * 1.01; return [r * cos(a), r * sin(a), EA * c]; };
const egg = () => { const N = 72, K = 96, out = []; for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const [t, u] = [i, i + 1].map((v) => (v / N) * PI), [a, b] = [j, j + 1].map((v) => (v / K) * 2 * PI), p = eggAt(t, a), q = eggAt(u, a), r = eggAt(u, b), s = eggAt(t, b); if (i < N - 1) out.push([p, q, r]); if (i) out.push([p, r, s]); } return out; };
/** 달걀이 반지름 HOLE 인 구멍에 얹혔을 때 달걀 가운데와 구멍 윗면의 거리 */
const SIT = (() => { let best = 0; for (let t = PI / 2; t < PI; t += 0.001) { const p = eggAt(t, 0); if (p[0] <= HOLE) { best = -p[2]; break; } } return best; })();
/** 낙하산: 네모난 비닐이 바람을 안고 부푼 모양 */
const sheetAt = (u, v, R, H) => { const pull = 1 - 0.1 * (1 - u * u) * v * v, pull2 = 1 - 0.1 * (1 - v * v) * u * u; return [R * u * pull2, R * v * pull, H * (1 - (Math.pow(abs(u), 2.2) + Math.pow(abs(v), 2.2)) / 2)]; };
const sheetOf = (R, H, N = 60) => { const out = []; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const at = (a, b) => sheetAt((a / N) * 2 - 1, (b / N) * 2 - 1, R, H), p = at(i, j), q = at(i + 1, j), r = at(i + 1, j + 1), s = at(i, j + 1); out.push([p, q, r], [p, r, s]); } return out; };
const tapeOf = () => { const N = 96, c = (r, z) => Array.from({ length: N }, (_, i) => [r * cos(i / N * 2 * PI), r * sin(i / N * 2 * PI), z]); return lofts(c(4, 0), c(4, 1.9), c(3.05, 1.9), c(3.05, 0), c(4, 0)); };

/**
 * 장면 하나를 그린다. view { az, el(도), k(1cm 의 px), at:[x, y](세상의 가운데가 놓일 px), th(바깥 선의 px) }
 * things [{ tris, to(자리를 옮기는 셈), tone(색 네 단계) }] · wires [{ pts, w(굵기 배수), color, dash, fill, over }]
 */
function paint(ctx, w, h, { az = 45, el = 35.264, k, at, th }, things, wires = []) {
  const Z = ctx.canvas.width / w, W = ctx.canvas.width, H = ctx.canvas.height, ca = cos(az * PI / 180), sa = sin(az * PI / 180), ce = cos(el * PI / 180), se = sin(el * PI / 180);
  const see = ([x, y, z]) => { const d = x * sa + y * ca; return [at[0] + (x * ca - y * sa) * k, at[1] - (z * ce + d * se) * k, (d * ce - z * se) * k]; };
  const eye = [sa * ce, ca * ce, -se], light = unit([-0.5, -0.16, 0.85]);
  const zb = new Float32Array(W * H).fill(1e9), ids = new Uint8Array(W * H), img = ctx.getImageData(0, 0, W, H), px = img.data, edges = [];
  things.forEach(({ tris, to = (p) => p, tone = WHITE }, n) => {
    const id = n + 1, faces = tris.map((t) => { const p = t.map(to), c = cross(sub(p[1], p[0]), sub(p[2], p[0])), size = hypot(...c); return { p, n: size > 1e-9 ? c.map((v) => v / size) : null, size }; }).filter((f) => f.n), key = (p) => p.map((v) => round(v * 2000)).join(), corner = new Map(), joint = new Map();
    for (const f of faces) { f.key = f.p.map(key); f.key.forEach((q) => (corner.get(q) || corner.set(q, []).get(q)).push(f)); }
    const rgb = tone.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
    const shade = (nn) => { const t = dot(nn, light), s = (e) => min(1, max(0, (t - e) / 0.012 + 0.5)), a = s(0.66), b = s(0.33), c = s(-0.02); return [0, 1, 2].map((i) => { const low = rgb[3][i] + (rgb[2][i] - rgb[3][i]) * c, mid = low + (rgb[1][i] - low) * b; return mid + (rgb[0][i] - mid) * a; }); };
    for (const f of faces) {
      f.front = dot(f.n, eye) < 0;
      const nn = f.key.map((q) => { let s = [0, 0, 0]; for (const g of corner.get(q)) if (dot(g.n, f.n) > 0.8) s = add(s, g.n.map((v) => v * g.size)); return unit(s); }), side = f.front ? 1 : -1;
      f.key.forEach((q, i) => { const r = f.key[(i + 1) % 3], e = q < r ? `${q}|${r}` : `${r}|${q}`; (joint.get(e) || joint.set(e, { a: f.p[i], b: f.p[(i + 1) % 3], f: [] }).get(e)).f.push(f); });
      const [A, B, C] = f.p.map((p) => { const s = see(p); return [s[0] * Z, s[1] * Z, s[2]]; }), area = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (abs(area) < 1e-6) continue;
      const flat = dot(nn[0], nn[1]) > 0.99999 && dot(nn[0], nn[2]) > 0.99999 ? shade(nn[0].map((v) => v * side)) : null;
      const x0 = max(0, floor(min(A[0], B[0], C[0]))), x1 = min(W - 1, ceil(max(A[0], B[0], C[0]))), y0 = max(0, floor(min(A[1], B[1], C[1]))), y1 = min(H - 1, ceil(max(A[1], B[1], C[1])));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const u = ((B[0] - x) * (C[1] - y) - (B[1] - y) * (C[0] - x)) / area, v = ((C[0] - x) * (A[1] - y) - (C[1] - y) * (A[0] - x)) / area, t = 1 - u - v; if (u < -1e-6 || v < -1e-6 || t < -1e-6) continue;
        const z = u * A[2] + v * B[2] + t * C[2], i = y * W + x; if (z >= zb[i]) continue;
        zb[i] = z; ids[i] = id; const c = flat || shade(unit([0, 1, 2].map((q) => (nn[0][q] * u + nn[1][q] * v + nn[2][q] * t) * side)));
        px[i * 4] = c[0]; px[i * 4 + 1] = c[1]; px[i * 4 + 2] = c[2]; px[i * 4 + 3] = 255;
      }
    }
    for (const { a, b, f } of joint.values()) { const edge = f.length === 1 || f[0].front !== f[1].front; if (edge || (f[0].front && dot(f[0].n, f[1].n) < 0.8)) edges.push({ a: see(a), b: see(b), edge, id, flat: f.length === 1 }); }
  });
  ctx.putImageData(img, 0, 0); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const zAt = (x, y) => { let far = -1e9; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = round(x * Z) + i, Y = round(y * Z) + j; far = max(far, zb[min(H - 1, max(0, Y)) * W + min(W - 1, max(0, X))]); } return far; };
  const idAt = (x, y) => ids[min(H - 1, max(0, round(y * Z))) * W + min(W - 1, max(0, round(x * Z)))], slack = 0.05 * k;
  const draw = (pts, width, color, dash, from = 0) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.setLineDash(dash || []); ctx.lineDashOffset = from; ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke(); };
  // 얇은 안쪽 선을 먼저, 굵은 바깥 선을 나중에
  const runs = [];
  for (const e of edges) {
    const len = hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]), n = max(1, ceil(len / 1.5)), nx = -(e.b[1] - e.a[1]) / (len || 1) * 2.5, ny = (e.b[0] - e.a[0]) / (len || 1) * 2.5; let run = null;
    for (let i = 0; i <= n; i++) {
      const p = i < n ? mix(e.a, e.b, (i + 0.5) / n) : null, seen = p && p[2] <= zAt(p[0], p[1]) + slack, bold = seen && e.edge && (idAt(p[0] + nx, p[1] + ny) !== idAt(p[0] - nx, p[1] - ny));
      if (run && (!seen || run.bold !== bold)) { run.to = mix(e.a, e.b, i / n); runs.push(run); run = null; }
      if (seen && !run) run = { from: mix(e.a, e.b, i / n), bold };
    }
  }
  for (const bold of [false, true]) for (const r of runs) if (r.bold === bold) draw([r.from, r.to], bold ? th : th / 2, INK);
  for (const { pts, w: wide = 0.5, color = INK, dash, fill, over } of wires) {
    const line = pts.map(see), dense = []; line.forEach((p, i) => { if (!i) return dense.push(p); const q = line[i - 1], n = max(1, ceil(hypot(p[0] - q[0], p[1] - q[1]) / 2)); for (let j = 1; j <= n; j++) dense.push(mix(q, p, j / n)); });
    const seen = dense.map((p) => over || p[2] <= zAt(p[0], p[1]) + slack);
    if (fill) { if (seen.every(Boolean)) { ctx.beginPath(); dense.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); } continue; }
    let run = [], from = 0, go = 0; dense.forEach((p, i) => { if (i) go += hypot(p[0] - dense[i - 1][0], p[1] - dense[i - 1][1]); if (seen[i]) { if (!run.length) from = go; run.push(p); } if ((!seen[i] || i === dense.length - 1) && run.length) { if (run.length > 1) draw(run, wide * th, color, dash?.map((v) => v * th), from); run = []; } });
  }
  ctx.setLineDash([]);
  return see;
}

// 재질을 알려 주는 잔 그림
/** 골판지: 상자 테두리의 물결 */
const ripple = (h, high, w, to = (p) => p, inner = 0.5) => four(h - w / 2, high).map((a, i, all) => { const b = all[(i + 1) % 4], n = round(hypot(...sub(b, a)) / 0.62) * 2, out = [sin, cos], side = unit(cross(sub(b, a), [0, 0, 1])); return { w: 0.28 * inner * 2, pts: Array.from({ length: n * 4 + 1 }, (_, j) => { const t = j / (n * 4), p = mix(a, b, t), v = sin(t * n * PI) * w * 0.34; return to([p[0] + side[0] * v, p[1] + side[1] * v, high]); }) }; });
/** 스펀지의 작은 구멍들: 윗면과 두 옆면 */
const pores = (to, { seed = 1, h = PAD, t = THICK, color = INK, many = 1, hole = HOLE } = {}) => {
  const r = dice(seed), out = [], spot = (f, s) => { const n = 14, sq = 0.65 + r() * 0.5, sp = r() * PI; out.push({ fill: color, pts: Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI, x = cos(a) * s, y = sin(a) * s * sq; return to(f(x * cos(sp) - y * sin(sp), x * sin(sp) + y * cos(sp))); }) }); };
  const spread = (n, U, V, ok, f) => { const got = []; for (let i = 0; i < n * 30 && got.length < n; i++) { const u = (r() * 2 - 1) * U, v = (r() * 2 - 1) * V; if (!ok(u, v) || got.some((g) => hypot(g[0] - u, g[1] - v) < 0.95)) continue; got.push([u, v]); const s = r() < 0.3 ? 0.17 : 0.09; spot((x, y) => f(u + x, v + y), s); } };
  spread(46 * many, h - 0.6, h - 0.6, (u, v) => hypot(u, v) > hole + 0.6 && !(abs(u) > h - 1 && abs(v) > h - 1), (u, v) => [u, v, t]);
  for (const f of [(u, v) => [-h, u, v + t / 2], (u, v) => [u, -h, v + t / 2]]) spread(16 * many, h - 1.3, t / 2 - 0.45, () => true, f);
  return out;
};
const line = (a, b, more = {}) => ({ pts: [a, b], ...more });

const scene = (w, h, view, make, more = {}) => ({ w, h, quality: 0.8, ...more, draw(ctx) { if (!more.cut) { ctx.fillStyle = more.bg; ctx.fillRect(0, 0, w, h); } const { things, wires } = make(); paint(ctx, w, h, view, things, wires); } });

// 표지: 왼쪽 아래에서 오른쪽 위로 뚜껑, 스펀지, 달걀, 스펀지, 상자가 한 줄로 떠 있다. 조립하는 방향이 x 축이다
const lie = turn('y', -90);                         // 위를 보던 것이 -x(왼쪽 아래)를 본다
const GUIDE = { w: 0.5, dash: [2.2, 2] };
const cover = () => {
  const box = chain(lie, move(26, 0, 0)), p1 = chain(lie, move(10.4, 0, 0)), p2 = chain(lie, move(-7.2, 0, 0)), lid = chain(lie, move(-18, 0, 0));
  return { things: [{ tris: tray(), to: box }, { tris: pad(), to: p1 }, { tris: egg(), to: lie, tone: ORANGE }, { tris: pad(), to: p2 }, { tris: lidOf(), to: lid }],
    wires: [...ripple(S, HIGH, WALL, box), ...pores(p1, { seed: 3 }), ...pores(p2, { seed: 8 }), line([25, 0, 0], [-18, 0, 0], GUIDE)] };
};
/** 긴 종이의 표지: 같은 부품이 아래위로 떠 있다 */
const tower = () => {
  const p1 = move(0, 0, 15), p2 = move(0, 0, 29.5), eg = move(0, 0, 24), lid = move(0, 0, 38);
  return { things: [{ tris: tray() }, { tris: pad(), to: p1 }, { tris: egg(), to: eg, tone: ORANGE }, { tris: pad(), to: p2 }, { tris: lidOf(), to: lid }],
    wires: [...ripple(S, HIGH, WALL), ...pores(p1, { seed: 3 }), ...pores(p2, { seed: 8 }), line([0, 0, 2], [0, 0, 39], GUIDE)] };
};

/** 뚜껑을 덮은 상자. 쌓을 때 한 층의 높이는 CLOSED */
const CLOSED = 11.4, shut = (to = (p) => p, tone) => [{ tris: tray(), to, tone }, { tris: lidOf(), to: chain(move(0, 0, CLOSED - 2.6), to), tone }];
/** 상자를 n 층으로 쌓은 기둥(지난해 기록의 막대). 틀에서는 위에서부터 필요한 층만 잘라 쓴다 */
const pile = (n, tone) => () => ({ things: Array.from({ length: n }, (_, i) => shut(move(0, 0, i * CLOSED), tone)).flat(), wires: [] });

/** 준비물: 펼친 비닐 위에 모두 올려 둔 모습. 크기의 비가 실제와 같다 */
const flat = (h) => [[[-h, -h, 0], [h, -h, 0], [h, h, 0]], [[-h, -h, 0], [h, h, 0], [-h, h, 0]]];
const wave = (x, y, n = 60) => ({ w: 0.62, pts: Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [x + t * 13, y + sin(t * PI * 3) * 1.05 * (0.5 + t * 0.5), 0.02]; }) });
const parts = () => {
  const box = move(8.5, 8.5, 0), lid = move(-7.5, 11, 0), p1 = move(11.5, -7.5, 0), p2 = chain(turn('z', 14), move(11, -8, THICK)), eg = chain(turn('x', 90), turn('z', -28), move(-12.8, -1.4, EB)), tape = move(-14, -12, 0), R = 20;
  const patch = [-1, 1].flatMap((a) => [-1, 1].map((b) => ({ w: 0.4, pts: [[a * R, b * (R - 3), 0.02], [a * (R - 3), b * R, 0.02]] })));
  return { things: [{ tris: flat(R) }, { tris: tray(), to: box }, { tris: lidOf(), to: lid }, { tris: pad(), to: p1 }, { tris: pad(), to: p2 }, { tris: egg(), to: eg, tone: ORANGE }, { tris: tapeOf(), to: tape }],
    wires: [...ripple(S, HIGH, WALL, box), ...pores(p1, { seed: 3 }), ...pores(p2, { seed: 8 }), ...patch, line([0, -R, 0.02], [0, R, 0.02], { w: 0.22 }), line([-R, 0, 0.02], [R, 0, 0.02], { w: 0.22 }), ...[0, 1, 2, 3].map((i) => wave(-7.5, -8.4 - i * 2.6))] };
};

/** 첫째 순서: 스펀지가 열린 상자 위에 떠 있다 */
const step1 = () => {
  const up = move(0, 0, 17.6);
  return { things: [{ tris: tray() }, { tris: pad(), to: up, tone: ORANGE }], wires: [...ripple(S, HIGH, WALL), ...pores(up, { seed: 3 }), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => line([a * (PAD - 0.5), b * (PAD - 0.5), WALL], [a * (PAD - 0.5), b * (PAD - 0.5), 17.6], GUIDE))] };
};

// 둘째 순서: 상자와 스펀지를 반으로 잘라 속을 보여 준다. 잘린 상자는 까맣게, 잘린 스펀지는 빗금으로
const along = (A, B) => A.slice(1).flatMap((_, i) => [[A[i], A[i + 1], B[i + 1]], [A[i], B[i + 1], B[i]]]);
const plate = (x0, x1, z0, z1) => [[[x0, 0, z0], [x1, 0, z0], [x1, 0, z1]], [[x0, 0, z0], [x1, 0, z1], [x0, 0, z1]]];
const halfTray = (w = WALL) => { const P = (h, d, z) => [[h, 0, z], [h, d, z], [-h, d, z], [-h, 0, z]], i = S - w; return [...along(P(S, S, 0), P(S, S, HIGH)), ...along(P(S, S, HIGH), P(i, i, HIGH)), ...along(P(i, i, HIGH), P(i, i, w)), [P(i, i, w)[0], P(i, i, w)[1], P(i, i, w)[2]], [P(i, i, w)[0], P(i, i, w)[2], P(i, i, w)[3]]]; };
const trayCut = (w = WALL) => [...plate(-S, -S + w, 0, HIGH), ...plate(S - w, S, 0, HIGH), ...plate(-S + w, S - w, 0, w)];
const halfPad = () => {
  const N = 60, r = 0.9, edge = (t) => { const c = cos(t), s = sin(t); let a = 0, b = 9; for (let i = 0; i < 40; i++) { const m = (a + b) / 2, q = [max(abs(m * c) - PAD + r, 0), max(abs(m * s) - PAD + r, 0)]; if (hypot(...q) < r) a = m; else b = m; } return a; };
  const P = (z, inner) => Array.from({ length: N + 1 }, (_, i) => { const t = (i / N) * PI, d = inner ? HOLE : edge(t); return [d * cos(t), d * sin(t), z]; });
  return [...along(P(0), P(THICK)), ...along(P(THICK), P(THICK, 1)), ...along(P(THICK, 1), P(0, 1))];
};
const padCut = () => [...plate(-PAD, -HOLE, 0, THICK), ...plate(HOLE, PAD, 0, THICK)];
const hatch = (to, x0, x1, z1, gap = 0.62) => { const out = []; for (let c = x0 - z1; c < x1; c += gap) { const a = max(x0, c), b = min(x1, c + z1); if (b - a > 0.12) out.push({ w: 0.26, pts: [to([a, -0.01, a - c]), to([b, -0.01, b - c])] }); } return out; };
const sit = () => {
  const p = move(0, 0, WALL), eg = move(0, 0, WALL + THICK + SIT);
  return { things: [{ tris: halfTray() }, { tris: trayCut(), tone: BLACK }, { tris: halfPad(), to: p }, { tris: padCut(), to: p }, { tris: egg(), to: eg, tone: ORANGE }], wires: [...hatch(p, -PAD, -HOLE, THICK), ...hatch(p, HOLE, PAD, THICK)] };
};
/** 작은 전체 모습: 스펀지가 든 상자 위에 달걀이 떠 있다 */
const peek = () => { const p = move(0, 0, WALL), eg = move(0, 0, 16.5); return { things: [{ tris: halfTray() }, { tris: trayCut(), tone: BLACK }, { tris: halfPad(), to: p }, { tris: padCut(), to: p }, { tris: egg(), to: eg, tone: ORANGE }], wires: [line([0, 0, 1], [0, 0, 14], GUIDE), ...hatch(p, -PAD, -HOLE, THICK, 0.9), ...hatch(p, HOLE, PAD, THICK, 0.9)] }; };

// 셋째 순서와 마지막 쪽: 네 모서리에 실을 묶은 낙하산. sail 과 body 는 낙하산과 상자를 기울이는 셈
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
const flying = ({ R = 11.5, puff = 6.5, high = 27, sail = (p) => p, body = (p) => p, thread = '#FF6A13' } = {}) => {
  const top = chain(sail, move(0, 0, high)), edge = (n) => Array.from({ length: 41 }, (_, i) => { const t = (i / 20 - 1) * n; return [[t, -n], [n, t], [-t, n], [-n, -t]].map(([u, v]) => top(add(sheetAt(u, v, R, puff), [0, 0, 0.03]))); });
  const ties = CORNERS.map(([a, b]) => [body([a * LID, b * LID, CLOSED - 1.3]), top(sheetAt(a, b, R, puff))]), seam = (f) => ({ w: 0.24, pts: Array.from({ length: 61 }, (_, i) => top(add(f(i / 30 - 1), [0, 0, 0.03]))) });
  return { things: [...shut(body), { tris: sheetOf(R, puff), to: top }],
    wires: [seam((t) => sheetAt(t, 0, R, puff)), seam((t) => sheetAt(0, t, R, puff)), ...[0, 1, 2, 3].map((k) => ({ w: 0.24, pts: edge(0.92).map((q) => q[k]) })),
      ...ties.flatMap(([a, b]) => (thread === INK ? [line(a, b, { w: 0.7 })] : [line(a, b, { w: 1.25 }), line(a, b, { w: 0.62, color: thread })])), ...ties.flatMap(([a]) => [{ w: 1.7, pts: [a, add(a, [0, 0, 0.05])] }])] };
};
const level = () => flying();
const tilted = () => flying({ sail: chain(turn('y', -14), turn('x', 6)), body: chain(move(0, 0, -6), turn('y', 26), turn('x', -14), move(2.5, 0, 6)) });

/** 첫째 순서에 필요한 부품 하나 */
const need = () => { const p = move(0, 0, -THICK / 2); return { things: [{ tris: pad(), to: p, tone: ORANGE }], wires: pores(p, { seed: 3 }) }; };

/** 세모 점 종이: 점을 이으면 상자를 비스듬히 그리기 쉽다 */
const dotted = (ctx, w, h, gap = 62) => { ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#857F72'; const high = gap * cos(PI / 6); for (let i = 0, x = gap / 2; x < w; i++, x += high) for (let y = (i % 2 ? gap : gap / 2); y < h; y += gap) { ctx.beginPath(); ctx.arc(x, y, 4.4, 0, 7); ctx.fill(); } };

export default {
  'manual-cover': scene(1600, 900, { az: 30, el: 28, k: 37, at: [700, 590], th: 8 }, cover, { cut: true }),
  'manual-tower': scene(900, 1200, { k: 27, at: [450, 1090], th: 8 }, tower, { cut: true }),
  'manual-pile': scene(400, 1184, { k: 25.4, at: [200, 1063], th: 12 }, pile(4), { cut: true }),
  'manual-pile-now': scene(400, 1420, { k: 25.4, at: [200, 1299], th: 12 }, pile(5, ORANGE), { cut: true }),
  'manual-parts': scene(1600, 1050, { k: 27.8, at: [800, 577], th: 7.5 }, parts, { cut: true }),
  'manual-step1': scene(1200, 1080, { az: 37, el: 33, k: 47, at: [560, 1010], th: 9 }, step1, { cut: true }),
  'manual-sit': scene(1000, 1000, { az: 24, el: 20, k: 78, at: [480, 860], th: 11 }, sit, { bg: '#FFFFFF' }),
  'manual-peek': scene(500, 760, { az: 24, el: 24, k: 33, at: [235, 650], th: 10 }, peek, { cut: true }),
  'manual-level': scene(900, 1000, { az: 37, el: 22, k: 17, at: [450, 745], th: 8 }, level, { cut: true }),
  'manual-tilt': scene(900, 1000, { az: 37, el: 22, k: 17, at: [450, 745], th: 8 }, tilted, { cut: true }),
  'manual-drop': scene(1400, 1300, { az: 32, el: 17, k: 34, at: [690, 1225], th: 9.5 }, () => flying({ R: 14, puff: 8, high: 24, thread: INK }), { cut: true }),
  'manual-pad': scene(400, 320, { k: 30, at: [200, 160], th: 11 }, need, { cut: true }),
  'manual-dots': { w: 1000, h: 800, quality: 0.8, draw: (ctx, w, h) => dotted(ctx, w, h) },
};
