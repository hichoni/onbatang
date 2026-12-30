// '검은 괘도' 의 그림. 교실 벽에 걸던 석판 인쇄 괘도처럼, 반으로 가른 호박꽃을 검은 종이에 크게 찍는다.
//   node tools/plates/draw.mjs tools/plates/chart.mjs <결과 폴더> [이름들] [draft|final]
// 크기: 씨방의 가운데가 (0, 0, 0), 위가 +y, 보는 쪽이 +z. 암꽃의 폭은 2.4 쯤이다. 꽃의 짜임은 호박(박과)의 것을 따른다:
// 통꽃이 다섯 갈래로 벌어지고, 암술머리는 셋이 저마다 두 쪽으로 갈라지고, 수술은 서로 붙어 기둥 하나가 된다. 씨방은 꽃받침 아래에 있다.
import { press, stamp, net, pipe, curve, stencil, ramp, ease, mix, hex } from './chart-ink.mjs';
import { cloud, clouds, dice, keep, smooth } from './ink.js';

const TAU = Math.PI * 2, SOOT = '#171512';
const PETAL = ramp('#7d3a10', '#b9620f', '#dc8a1c', '#eeae31', '#f7ca58', '#fbe08a'), THROAT = ramp('#5d2f0d', '#94500f', '#c27a1a', '#d99f2e', '#e8bd4c', '#f1d478'), OUTER = ramp('#5b4313', '#8f6a18', '#c08f22', '#dcae38', '#ecc95e', '#f5dc8c');
const GREEN = ramp('#1f2a18', '#36492a', '#526f39', '#6e8b4a', '#93aa66', '#bccb90'), FLESH = ramp('#7d8450', '#a9ae74', '#cfcf9c', '#e6e1bb', '#f3ebd0', '#fbf6e6'), RIM = ramp('#a5782b', '#cf9f42', '#e6c167', '#f3d98e', '#fae9b5', '#fdf3d3');
const STIGMA = ramp('#7a2f0c', '#b14f10', '#d8761a', '#ee9a30', '#f8bd58', '#fdde96'), OVULE = ramp('#8d6f45', '#bb9a68', '#dcc295', '#f0dfba', '#faf1d8', '#fffaec'), POLLEN = ramp('#7c340b', '#b3560d', '#dd8416', '#f2aa2c', '#fbc957', '#fee79c');

// 꽃잎 한 갈래의 잎맥: 가로 -1~1 이 한 갈래의 너비, 세로 0~1 이 밑에서 끝까지. 큰 맥 다섯이 밑에서 올라오고, 가지는 가장자리 쪽으로 휘며 갈라진다
const gray = (g, v) => { const c = Math.round(Math.max(0, Math.min(1, v)) * 255); g.globalCompositeOperation = 'lighten'; g.strokeStyle = g.fillStyle = `rgb(${c},${c},${c})`; };
let VEIN = null;
const veins = () => (VEIN ||= stencil(1300, 1500, (g, w, h) => {
  const r = dice(11);
  const run = (x, y, dir, bend, len, wide, deep, alpha = 1) => { // dir: 위쪽에서 벌어진 각(오른쪽이 +), bend: 끝까지 가는 동안 더 휘는 각
    const n = 30; let px = x, py = y, a = dir;
    for (let i = 0; i < n; i++) {
      const t = i / n, qx = px + (Math.sin(a) * len) / n, qy = py + (Math.cos(a) * len) / n; g.lineWidth = Math.max(1.4, wide * (1 - t * 0.8)); gray(g, alpha * (1 - t * 0.45)); g.beginPath(); g.moveTo(px, py); g.lineTo(qx, qy); g.stroke(); px = qx; py = qy; a += bend / n + (r() - 0.5) * 0.05;
      if (deep > 0 && i > 5 && i % 5 === 0) { const side = (i / 5) % 2 ? 1 : -1; run(px, py, a + side * (0.38 + r() * 0.16), side * 0.35, len * (0.36 - t * 0.16), wide * 0.55 * (1 - t * 0.4), deep - 1, alpha * 0.8); }
    }
  };
  run(w / 2, 0, 0, 0, h, 15, 0);
  for (const d of [-1, 1]) {
    run(w * (0.5 + d * 0.16), 0, d * 0.05, d * 0.42, h * 0.95, 10, 2); run(w * (0.5 + d * 0.33), 0, d * 0.03, d * 0.3, h * 0.78, 8, 2, 0.9); run(w * (0.5 + d * 0.46), 0, 0, -d * 0.1, h * 0.62, 6, 1, 0.8);
    for (let i = 0; i < 6; i++) run(w / 2, h * (0.36 + i * 0.09 + (d > 0 ? 0.035 : 0)), d * 0.42, d * 0.3, h * (0.3 - i * 0.032), 6.5 - i * 0.5, 1);
  }
}));

/**
 * 꽃부리: 통꽃 다섯 갈래. shape(s) → [반지름, 높이] 이고 s 는 밑에서 끝까지 0~1. first: 첫 갈래가 향하는 각(0 이 뒤쪽, 라디안)
 * half: 앞쪽 반을 잘라 낸다 · only: 갈래 하나만([각, 각의 폭])
 */
function corolla(shape, { half = false, first = 0, join = 0.62, seed = 2, only, wave = 1, outside = OUTER, inside = PETAL, throat = THROAT } = {}) {
  const five = TAU / 5, lobe = (th) => { const v = ((((th - first) / five + 0.5) % 1) + 1) % 1; return v * 2 - 1; };
  const tip = (f) => { const a = Math.min(1, Math.abs(f)); return join + (1 - join) * Math.pow(1 - Math.pow(a, 1.7), 0.56) * (1 - 0.09 * ease(0, 0.26, a)); };
  const vein = veins(), from = only ? only[0] - only[1] : -Math.PI, to = only ? only[0] + only[1] : Math.PI;
  const at = (u, v) => {
    const th = mix(from, to, u), f = lobe(th), s = v * tip(f), k = ((Math.floor((th - first) / five + 0.5) % 5) + 5) % 5, [r0, y0] = shape(s), e = ease(0.45, 1, s), lip = ease(0.72, 1, v) * e;
    // 가운데 맥은 바깥으로 도드라지고, 갈래의 가장자리는 안으로 말리며 물결친다
    const keel = -0.05 * Math.pow(Math.abs(f), 2.2) * ease(0.1, 0.75, s) * 1.6 + 0.018 * Math.exp(-((f / 0.09) ** 2)) * s;
    const ruff = wave * lip * (0.05 * Math.sin(f * 7.5 + k * 2.3 + seed) + 0.032 * Math.sin(f * 15 + k * 1.7 + seed * 3)) + wave * e * 0.02 * Math.sin(f * 11 + s * 9 + k);
    const r = r0 + keel + ruff * 0.55, y = y0 + ruff * 0.8 + e * 0.05 * (cloud(k * 3.1 + 0.5, seed) - 0.5) * 2;
    return [Math.sin(th) * r, y, -Math.cos(th) * r];
  };
  return net(only ? 260 : 900, 260, at, {
    kin: 'corolla', jump: 0.09, clip: half ? (x, y, z) => z : null,
    look(p, u, v) {
      const th = mix(from, to, u), f = lobe(th), s = v * tip(f), inner = p.face > 0, vv = vein((f + 1) / 2, s);
      p.a = inner ? inside : outside; p.b = throat; p.t = inner ? 1 - ease(0.18, 0.62, s) : 0;
      const fibre = cloud(f * 46 + 90, s * 5 + 3, 9) - 0.5; p.tone = p.tone * 1.12 - 0.17 + fibre * 0.18 * (1 - 0.5 * s) + 0.12 * ease(0.94, 1, v) * ease(0.5, 0.8, s) + 0.2 * (vein((f + 1) / 2 + 0.006, s) - vv) - 0.2 * vv - (inner ? 0.16 * (1 - ease(0.05, 0.55, s)) : 0);
      p.ink = Math.max(p.ink, vv * 0.36 * (1 - 0.4 * s));
    },
  });
}
/** 잘린 자리에 보이는 꽃잎의 두께: 꽃부리 c 를 u 자리에서 자른 줄을 따라간다 */
const rimOf = (c, u0, thick = 0.02) => net(6, 240, (u, t) => { const v = 0.035 + t * 0.965, [x, y] = c.at(u0, v), [x2, y2] = c.at(u0, Math.min(1, v + 0.006)), [x1, y1] = c.at(u0, Math.max(0, v - 0.006)), l = Math.hypot(x2 - x1, y2 - y1) || 1, side = Math.sign(x), e = thick * (1.3 - 1.12 * v * v), o = u * 2 * e - e * 0.4; return [x + side * ((y2 - y1) / l) * o, y - side * ((x2 - x1) / l) * o, 0.006]; }, { ramp: RIM, bright: true, look: (p, u, v) => { p.tone = 0.62 + 0.16 * u - 0.12 * v + 0.05 * (cloud(v * 60, u * 3, 4) - 0.5); } });

/** 좁고 긴 꽃받침 조각 */
const sepal = (path, wide = 0.035) => { const c = curve(path.map((q, i) => [i / (path.length - 1), ...q])); return net(14, 90, (u, v) => { const [x, y, z] = c(v), [x2, y2] = c(Math.min(1, v + 0.01)), [x1, y1] = c(Math.max(0, v - 0.01)), l = Math.hypot(x2 - x1, y2 - y1) || 1, r = wide * Math.pow(Math.max(0, Math.sin(Math.min(1, v * 0.88 + 0.12) * Math.PI)), 0.6), o = (u - 0.5) * 2; return [x - ((y2 - y1) / l) * o * r, y + ((x2 - x1) / l) * o * r, z - 0.018 * (1 - o * o) * -1]; }, { ramp: GREEN, look: (p, u) => { p.tone += 0.05; p.ink = Math.max(p.ink, 0.5 * Math.exp(-(((u - 0.5) / 0.035) ** 2))); } }); };

/** 골이 진 자루 */
const stalk = (path, radius, ribs = 5, o = {}) => pipe(path, (v, u) => radius(v) * (1 + 0.09 * Math.cos(u * TAU * ribs)), { nu: 70, nv: 200, ramp: GREEN, look: (p, u, v) => { p.tone += (cloud(u * 60, v * 10, 4) - 0.5) * 0.14; p.ink = Math.max(p.ink, 0.34 * ease(0.82, 1, -Math.cos(u * TAU * ribs))); }, ...o });

/** 길쭉한 알: 가운데 c, 길이 a, 폭 b, 두께 d, 기울기 rot. 끝이 뾰족한 정도 tip */
const seed = ([cx, cy, cz], a, b, d, rot, look, tip = 0.35, o = {}) => { const c = Math.cos(rot), s = Math.sin(rot); return net(20, 14, (u, v) => { const t = v * Math.PI, w = Math.sin(t), l = -Math.cos(t), k = 1 - tip * ease(0, 1, -l), x = l * a, y = Math.cos(u * TAU) * w * b * k, z = Math.sin(u * TAU) * w * d; return [cx + x * c - y * s, cy + x * s + y * c, cz + z]; }, { wrap: true, ramp: OVULE, look, ...o }); };

/** 암술머리 하나: 가운데가 골져 두 쪽으로 갈라진 살진 조각. az 는 향하는 각(0 이 앞), 겉에는 잔 돌기가 있다 */
const stigma = (az, y0, size = 1) => {
  const c = Math.cos(az), s = Math.sin(az);
  return net(150, 110, (u, v) => {
    const a = u * TAU, b = v * Math.PI, w = Math.sin(b); let t = Math.sin(a) * w, r = Math.cos(a) * w, y = -Math.cos(b);
    const up = ease(-0.9, 0.9, y), groove = Math.exp(-((t / 0.2) ** 2)) * ease(-0.7, 0.7, y + Math.max(0, r) * 0.6), bump = 1 + 0.045 * (cloud(t * 13 + 40, y * 13 + r * 9 + 40, 3) - 0.5) * 2;
    const wide = (0.05 + 0.12 * up) * (1 - 0.1 * groove), k = (1 - 0.27 * groove) * bump; t = t * wide * bump * 1.02; r = 0.02 + 0.09 * up + r * (0.045 + 0.07 * up) * k; y = y * 0.155 * k + 0.03 * Math.abs(t) / 0.17;
    return [(t * c + r * s) * size, y0 + y * size, (r * c - t * s) * size];
  }, { wrap: true, ramp: STIGMA, jump: 0.08, look: (p, u, v) => { const b = cloud(u * 74, v * 46, 6) * 0.6 + cloud(u * 150, v * 90, 9) * 0.4; p.tone = p.tone * 1.15 - 0.06 + (b - 0.5) * 0.42; } });
};

// 씨방: 달걀처럼 둥글고 위가 잘록하다. 0(자루에 닿는 곳)~1(꽃받침 밑)
const OVARY = curve([[0, 0.006, -0.72], [0.05, 0.034, -0.62], [0.09, 0.062, -0.52], [0.125, 0.1, -0.44], [0.16, 0.18, -0.4], [0.24, 0.285, -0.32], [0.42, 0.365, -0.1], [0.6, 0.345, 0.1], [0.78, 0.25, 0.29], [0.9, 0.172, 0.4], [1, 0.155, 0.5]]);
const BELL = curve([[0, 0.15, 0.49], [0.12, 0.21, 0.6], [0.3, 0.3, 0.84], [0.48, 0.42, 1.12], [0.64, 0.6, 1.38], [0.8, 0.86, 1.59], [0.92, 1.08, 1.7], [1, 1.22, 1.73]]);

/** 가른 씨방의 면: 껍질, 과육, 밑씨가 앉은 자리, 물이 오르는 줄 */
function ovaryFace() {
  // 가로 -0.45~0.45, 세로 -0.8~0.9
  const lines = stencil(1200, 2200, (g, w, h) => {
    const X = (x) => ((x + 0.45) / 0.9) * w, Y = (y) => ((y + 0.8) / 1.7) * h;
    const path = (pts, wide, alpha) => { const q = smooth(pts.map(([x, y]) => [X(x), Y(y)]), 16); gray(g, alpha); for (let i = 1; i < q.length; i++) { g.lineWidth = wide * (1 - 0.5 * (i / q.length)); g.beginPath(); g.moveTo(...q[i - 1]); g.lineTo(...q[i]); g.stroke(); } };
    for (const d of [-1, 1]) { path([[d * 0.02, -0.7], [d * 0.035, -0.5], [d * 0.13, -0.37], [d * 0.27, -0.2], [d * 0.315, -0.02], [d * 0.27, 0.16], [d * 0.17, 0.32], [d * 0.125, 0.42], [d * 0.13, 0.52]], 8, 0.6); path([[d * 0.01, -0.72], [d * 0.015, -0.5], [d * 0.05, -0.38], [d * 0.05, -0.2], [d * 0.03, 0], [d * 0.04, 0.2], [d * 0.05, 0.36], [d * 0.04, 0.55], [d * 0.034, 0.9]], 7, 0.6); path([[d * 0.05, -0.38], [d * 0.13, -0.32], [d * 0.24, -0.15]], 5, 0.4); path([[d * 0.05, 0.34], [d * 0.1, 0.27], [d * 0.21, 0.17]], 5, 0.4); }
  });
  const cut = (shape, nu, nv) => net(nu, nv, (u, v) => { const [r, y] = shape(v); return [(u * 2 - 1) * Math.max(0.004, r), y, 0]; }, {
    ramp: FLESH, bright: true, kin: 'cut',
    look(p, u, v) {
      const [r, y] = shape(v), x = (u * 2 - 1) * r, d = (1 - Math.abs(u * 2 - 1)) * r, skin = 1 - ease(0.011, 0.018, d), bed = ease(1.12, 0.84, Math.hypot((Math.abs(x) - 0.165) / 0.112, (y + 0.045) / 0.29));
      p.tone = 0.62 + 0.24 * ease(0.02, 0.09, d) - 0.22 * bed - 0.12 * ease(0.36, 0.9, y) - 0.2 * ease(-0.4, -0.66, y) + 0.06 * (0.5 - u) + (clouds(x * 22 + 30, y * 22 + 30, 4) - 0.5) * 0.18;
      p.b = GREEN; p.t = Math.max(skin, 0.34 * (1 - ease(0.02, 0.07, d))); if (skin > 0.5) p.tone = (y > 0.5 ? 0.7 : 0.42) + 0.2 * (0.5 - u);
      if (bed > 0) { p.b = skin > 0.5 ? GREEN : THROAT; p.t = Math.max(p.t, bed * 0.4); }
      p.ink = Math.max(p.ink, lines((x + 0.45) / 0.9, (y + 0.8) / 1.7) * 0.5 * (1 - skin));
    },
  });
  return [cut(OVARY, 240, 420), cut(curve([[0, 0.155, 0.495], [0.05, 0.1, 0.51], [0.16, 0.076, 0.56], [0.7, 0.062, 0.8], [1, 0.075, 0.92]]), 60, 120)];
}
/** 밑씨: 양쪽에 두 줄씩, 끝이 바깥을 본다 */
function ovules() {
  const out = [], r = dice(21);
  for (const d of [-1, 1]) for (const col of [0, 1]) for (let i = 0; i < (col ? 8 : 9); i++) {
    const n = col ? 8 : 9, y = -0.045 + ((i + 0.5) / n - 0.5) * (col ? 0.41 : 0.5), bulge = Math.sqrt(Math.max(0, 1 - ((y + 0.045) / 0.31) ** 2)), x = d * ((col ? 0.215 : 0.118) * (0.62 + 0.38 * bulge)), lean = -(y + 0.045) * 0.9;
    out.push(seed([x, y, 0.012], 0.04 + r() * 0.006, 0.0195 + r() * 0.002, 0.024, (d < 0 ? Math.PI : 0) + d * (lean * -0.6 + (r() - 0.5) * 0.2), (p) => { p.tone += 0.14; }, 0.5, { line: 0.6 }));
  }
  return out;
}

/** 반으로 가른 꽃부리와 잘린 자리 */
const cutBell = (shape, o) => { const c = corolla(shape, { half: true, ...o }); return [c, rimOf(c, 0.25), rimOf(c, 0.75)]; };
/** 반으로 가른 암꽃 */
const female = ({ low = -1.7, bend = 0.16 } = {}) => [
  ...cutBell(BELL, { first: 0.07, seed: 2 }),
  sepal([[-0.15, 0.5, 0.02], [-0.27, 0.57, 0.05], [-0.42, 0.72, 0.07], [-0.52, 0.93, 0.06], [-0.55, 1.08, 0.05]]), sepal([[0.15, 0.5, 0.02], [0.28, 0.55, 0.05], [0.45, 0.66, 0.07], [0.6, 0.84, 0.06], [0.68, 0.98, 0.05]]),
  ...ovaryFace(), ...ovules(),
  stigma(-1.02, 1.0, 1.22), stigma(1.02, 1.0, 1.22), stigma(Math.PI, 1.05, 1.18),
  stalk([[0, -0.36, -0.2], [0.002, -0.55, -0.11], [bend * 0.12, -0.8, -0.075], [bend * 0.5, -1.15, -0.07], [bend * 1.1, low, -0.07]], (v) => 0.078 + 0.07 * (1 - ease(0, 0.2, v))),
];

/** 수술: 셋이 아래에서 따로 올라와 위에서 붙는다. 머리에는 꽃밥이 구불구불 접혀 있다 */
const HEAD = curve([[0, 0.05, 0], [0.06, 0.112, 0.012], [0.25, 0.142, 0.12], [0.55, 0.138, 0.31], [0.8, 0.112, 0.47], [0.94, 0.066, 0.555], [1, 0.004, 0.58]]);
const stamens = (y0, k = 1) => {
  const wave = (u, v) => Math.cos(TAU * (12 * u + 0.5 * v + 0.26 * Math.sin(v * TAU * 1.5 + 0.6))), foot = (x, z) => pipe([[x * 1.25, y0, z * 1.25], [x * 1.05, y0 + 0.1 * k, z * 1.05], [x * 0.9, y0 + 0.2 * k, z * 0.9], [x * 0.8, y0 + 0.31 * k, z * 0.8]], (v) => (0.046 - 0.008 * v) * k, { nu: 32, nv: 60, ramp: RIM, look: (p, u, v) => { p.tone += (cloud(u * 30, v * 5, 2) - 0.5) * 0.16 - 0.05; } });
  return [foot(-0.065 * k, 0.03 * k), foot(0.065 * k, 0.03 * k), foot(0, -0.06 * k), net(420, 200, (u, v) => { const [r, y] = HEAD(v), q = r * k * (1 + 0.1 * wave(u, v) * ease(0, 0.1, v) * ease(1, 0.86, v)); return [Math.sin(u * TAU) * q, y0 + (0.27 + y) * k, Math.cos(u * TAU) * q]; }, { wrap: true, ramp: POLLEN, look: (p, u, v) => { const c = wave(u, v); p.tone = p.tone * 1.12 - 0.08 + (cloud(u * 220, v * 130, 7) - 0.5) * 0.4 - 0.16 * ease(0.2, -0.9, c); p.ink = Math.max(p.ink, 0.6 * ease(-0.86, -1, c) * ease(1, 0.9, v)); } })];
};
/** 반으로 가른 수꽃: 씨방이 없고 가는 자루가 곧장 내려간다 */
const CUP = curve([[0, 0.004, 0.02], [0.12, 0.03, 0.12], [0.35, 0.056, 0.27], [0.6, 0.085, 0.37], [0.82, 0.13, 0.45], [1, 0.155, 0.5]]);
const male = ({ low = -1.7, bend = -0.2, first = -0.1, sort = 5 } = {}) => {
  const cut = net(90, 160, (u, v) => { const [r, y] = CUP(v); return [(u * 2 - 1) * Math.max(0.004, r), y, 0]; }, { ramp: FLESH, bright: true, look: (p, u, v) => { const [r, y] = CUP(v), d = (1 - Math.abs(u * 2 - 1)) * r, skin = 1 - ease(0.011, 0.018, d); p.tone = 0.6 + 0.2 * ease(0.02, 0.06, d) - 0.18 * ease(0.3, 0.05, y) + 0.06 * (0.5 - u); p.b = GREEN; p.t = Math.max(skin, 0.4 * (1 - ease(0.02, 0.06, d))); if (skin > 0.5) p.tone = 0.42 + 0.2 * (0.5 - u); p.ink = Math.max(p.ink, 0.3 * Math.exp(-(((Math.abs(u * 2 - 1) - 0.5) / 0.05) ** 2))); } });
  return [
    ...cutBell(BELL, { first, seed: sort }),
    sepal([[-0.15, 0.5, 0.02], [-0.28, 0.55, 0.05], [-0.44, 0.67, 0.07], [-0.57, 0.86, 0.06], [-0.64, 1.02, 0.05]]), sepal([[0.15, 0.5, 0.02], [0.27, 0.57, 0.05], [0.4, 0.73, 0.07], [0.49, 0.93, 0.06], [0.51, 1.09, 0.05]]),
    cut, ...stamens(0.5),
    stalk([[0, 0.3, -0.12], [0, 0.2, -0.085], [bend * 0.02, -0.05, -0.066], [bend * 0.2, -0.5, -0.06], [bend * 0.6, -1.0, -0.06], [bend * 1.15, low, -0.06]], (v) => 0.054 + 0.016 * (1 - ease(0, 0.16, v))),
  ];
};

/** 가로로 자른 씨방: 세 칸에 밑씨가 두 줄씩 마주 앉는다 */
const across = () => {
  const y = 0.04, R = 0.366, out = [], r = dice(8), lines = stencil(1200, 1200, (g, w) => { const X = (x) => (x / 0.4 + 1) * w / 2; g.lineCap = 'round'; for (let k = 0; k < 3; k++) for (const d of [-1, 1]) { const a = (k / 3) * TAU + 0.5, at = (rr, aa) => [X(Math.sin(a + d * aa) * rr), X(-Math.cos(a + d * aa) * rr)], q = smooth([at(0.012, 0), at(0.1, 0.1), at(0.2, 0.1), at(0.258, 0.3), at(0.24, 0.72), at(0.17, 0.86)], 14); for (let i = 1; i < q.length; i++) { gray(g, 0.7); g.lineWidth = 9 * (1 - 0.6 * i / q.length); g.beginPath(); g.moveTo(...q[i - 1]); g.lineTo(...q[i]); g.stroke(); } } for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU; gray(g, 0.6); g.beginPath(); g.arc(X(Math.sin(a) * 0.318), X(Math.cos(a) * 0.318), 4 + (i % 3), 0, 7); g.fill(); } });
  out.push(net(220, 160, (u, v) => { const [q, h] = OVARY(0.1 + v * 0.465); return [Math.sin(u * TAU) * q * (1 + 0.012 * Math.cos(u * TAU * 10)), h, Math.cos(u * TAU) * q * (1 + 0.012 * Math.cos(u * TAU * 10))]; }, { wrap: true, ramp: GREEN, look: (p, u, v) => { const s = ease(0.3, 0.9, Math.cos(u * TAU * 10) + (cloud(u * 90, v * 14, 3) - 0.5) * 1.5); p.tone = p.tone * 1.05 - 0.05 + 0.2 * s; } }));
  const [edge, top] = OVARY(0.565);
  out.push(net(260, 120, (u, v) => { const q = v * edge * (1 + 0.012 * Math.cos(u * TAU * 10)); return [Math.sin(u * TAU) * q, top + 0.001, Math.cos(u * TAU) * q]; }, { ramp: FLESH, bright: true, look: (p, u, v) => {
    const x = Math.sin(u * TAU) * v * edge, z = Math.cos(u * TAU) * v * edge, d = (1 - v) * edge, skin = 1 - ease(0.011, 0.018, d), a = ((((u - 0.5 / TAU) * 3 + 0.5) % 1) + 1) % 1 - 0.5, bed = ease(0.075, 0.12, v * edge) * ease(0.285, 0.25, v * edge) * ease(0.45, 0.38, Math.abs(a));
    p.tone = 0.66 + 0.22 * ease(0.02, 0.09, d) - 0.2 * bed + 0.1 * x + (clouds(x * 22 + 30, z * 22 + 30, 4) - 0.5) * 0.18; p.b = skin > 0.5 ? GREEN : bed > 0 ? THROAT : GREEN; p.t = Math.max(skin, bed * 0.4, 0.34 * (1 - ease(0.02, 0.07, d))); if (skin > 0.5) p.tone = 0.5 - 0.3 * x; p.ink = Math.max(p.ink, lines((x / 0.4 + 1) / 2, (1 - z / 0.4) / 2) * 0.55 * (1 - skin)); } }));
  for (let k = 0; k < 3; k++) for (const d of [-1, 1]) [[0.2, 0.128, 0.9], [0.32, 0.163, 0.7], [0.4, 0.205, 0.55], [0.62, 0.226, 0.1], [0.72, 0.18, -0.4]].forEach(([aa, q, lean], i) => {
    const a = -(k / 3) * TAU - 0.5 + Math.PI + d * aa, x = Math.sin(a) * q, z = Math.cos(a) * q, turn = Math.atan2(-z, x) - d * lean + (r() - 0.5) * 0.2, c = Math.cos(turn), n = Math.sin(turn), s = seed([0, 0, 0], 0.031, 0.0165, 0.018, 0, (p) => { p.tone += 0.12; }, 0.5, { line: 0.6 });
    for (let j = 0; j < s.P.length; j += 3) { const X = s.P[j], Y = s.P[j + 1], Z = s.P[j + 2]; s.P[j] = x + X * c - Y * n; s.P[j + 1] = top + 0.006 + Z; s.P[j + 2] = z - (X * n + Y * c); }
    out.push(s);
  });
  return out;
};

// 다 자란 호박을 세로로 가른 모습: 골이 진 껍질, 두꺼운 살, 실처럼 얽힌 속, 두 줄로 매달린 씨
const HIDE = ramp('#5e2c10', '#8f4a17', '#bf6c22', '#d98b36', '#e8ab58', '#f3cc88'), MEAT = ramp('#9c4a10', '#cb6a16', '#e78a22', '#f3a536', '#f9bf58', '#fdd684'), PITH = ramp('#6d2c0b', '#a0480f', '#cf6b18', '#e58c2c', '#f2ac4c', '#f9cb7c'), CORK = ramp('#3a3018', '#5e5128', '#857540', '#a89860', '#c7ba86', '#e2d9b0');
const GOURD = curve([[0, 0.002, -0.5], [0.05, 0.2, -0.565], [0.14, 0.52, -0.6], [0.28, 0.93, -0.45], [0.42, 1.12, -0.16], [0.55, 1.15, 0.1], [0.7, 1.0, 0.37], [0.84, 0.66, 0.54], [0.92, 0.34, 0.535], [0.965, 0.13, 0.44], [1, 0.002, 0.425]]);
const gourd = () => {
  const out = [], r = dice(31), rib = (a) => Math.pow(Math.abs(Math.cos(a * 6)), 0.55);
  out.push(net(700, 260, (u, v) => { const [q, y] = GOURD(v), a = u * TAU, k = 0.9 + 0.1 * rib(a); return [Math.sin(a) * q * k, y * (0.96 + 0.04 * rib(a)), Math.cos(a) * q * k]; }, { wrap: true, ramp: HIDE, clip: (x, y, z) => z, look: (p, u, v) => { const a = rib(u * TAU); p.tone += (clouds(u * 60, v * 16, 3) - 0.5) * 0.34 - 0.16 * ease(0.5, 0.1, a); p.ink = Math.max(p.ink, 0.6 * ease(0.32, 0.08, a)); } }));
  const wall = (x, y) => { const a = Math.atan2(y - 0.02, Math.abs(x)); return 0.62 + 0.04 * Math.sin(a * 5 + 1) + 0.03 * Math.sin(a * 11); };
  const strings = stencil(1800, 1100, (g, w, h) => { const X = (x) => (x / 1.2 + 1) * w / 2, Y = (y) => ((y + 0.62) / 1.24) * h, t = dice(3); for (const d of [-1, 1]) for (let i = 0; i < 95; i++) { const a = mix(-1.35, 1.35, t()), q0 = mix(0.05, 0.22, t()), x0 = d * mix(0.03, 0.16, t()), y0 = mix(-0.3, 0.3, t()) * 0.9, q = smooth([[X(x0), Y(y0)], [X(x0 + d * Math.cos(a) * q0 + (t() - 0.5) * 0.06), Y(y0 * 0.8 + Math.sin(a) * q0 * 0.5 + (t() - 0.5) * 0.08)], [X(d * Math.cos(a) * 0.52 + (t() - 0.5) * 0.08), Y(Math.sin(a) * 0.27 + (t() - 0.5) * 0.06)], [X(d * Math.cos(a) * 0.71), Y(Math.sin(a) * 0.36)]], 12); gray(g, 0.3 + t() * 0.7); for (let j = 1; j < q.length; j++) { g.lineWidth = mix(3, 6, t()) * (1 - 0.5 * j / q.length); g.beginPath(); g.moveTo(...q[j - 1]); g.lineTo(...q[j]); g.stroke(); } } });
  out.push(net(700, 300, (u, v) => { const w = u < 0.5 ? u * 2 : 2 - u * 2, [q, y] = GOURD(w), x = (u < 0.5 ? 1 : -1) * Math.max(0, q - 0.003); return [x * v, -0.02 + (y + 0.02) * v, 0]; }, { ramp: MEAT, bright: true, look: (p, u, m) => {
    const w = u < 0.5 ? u * 2 : 2 - u * 2, [q, y0] = GOURD(w), x = (u < 0.5 ? 1 : -1) * q * m, y = -0.02 + (y0 + 0.02) * m, in1 = ease(wall(x, y) + 0.02, wall(x, y) - 0.015, m), s = strings((x / 1.2 + 1) / 2, (y + 0.62) / 1.24), g = wall(x, y);
    const ray = cloud(Math.atan2(y, x) * 40 + 200, m * 5, 5) - 0.5;
    p.tone = 0.74 - 0.26 * ease(g + 0.18, g, m) + 0.06 * ease(0.8, 0.9, m) - 0.16 * ease(0.91, 0.965, m) + ray * 0.14 - 0.05 * x + (clouds(x * 14 + 30, y * 14 + 30, 4) - 0.5) * 0.14;
    if (in1 > 0) { p.b = PITH; p.t = in1; p.tone = mix(p.tone, 0.2 + 0.62 * s + 0.1 * (1 - m), in1); p.ink = Math.max(p.ink, 0.4 * Math.exp(-(((m - g) / 0.012) ** 2))); }
    if (m > 0.965) { p.b = HIDE; p.t = ease(0.965, 0.975, m); p.tone = 0.42 - 0.12 * x; }
  } }));
  // 씨: 납작하고 가장자리에 테가 있다. 끝이 바깥 벽을 본다
  for (const d of [-1, 1]) for (const [n, q, far] of [[8, 0.33, 1.02], [11, 0.53, 1.1]]) for (let i = 0; i < n; i++) { const a = mix(-far, far, (i + 0.5) / n) + (r() - 0.5) * 0.08, k = 0.97 + r() * 0.08, x = d * (Math.cos(a) * q * k + 0.06), y = Math.sin(a) * q * 0.58 * k - 0.02; out.push(seed([x, y, 0.02 + r() * 0.012], 0.071 + r() * 0.008, 0.039, 0.024, (d < 0 ? Math.PI : 0) + d * Math.atan2(Math.sin(a) * 0.6, Math.cos(a)) + Math.PI + (r() - 0.5) * 0.5, (p) => { p.tone = p.tone * 0.8 + 0.2; p.ink = Math.max(p.ink, 0.42 * Math.exp(-(((p.nz - 0.6) / 0.1) ** 2))); }, 0.42, { line: 0.8 })); }
  // 꼭지: 밑이 다섯 모로 벌어진다
  out.push(pipe([[0, 0.46, -0.27], [0, 0.53, -0.27], [0.01, 0.62, -0.27], [0.05, 0.74, -0.27], [0.13, 0.85, -0.26]], (v, u) => (0.075 + 0.1 * (1 - ease(0, 0.42, v)) + 0.018 * ease(0.8, 1, v)) * (1 + (0.24 - 0.12 * v) * Math.cos(u * TAU * 5)), { nu: 120, nv: 120, ramp: CORK, look: (p, u, v) => { p.tone += (cloud(u * 50, v * 9, 4) - 0.5) * 0.3; p.ink = Math.max(p.ink, 0.45 * ease(0.8, 1, -Math.cos(u * TAU * 5))); } }));
  return out;
};

/** 괘도 위아래의 나무 봉 두 개를 위아래로 붙여 그린다. 위의 것에는 걸이 끈이 두 군데 감겨 있다 */
function rods(ctx, w, h) {
  const t = h / 2, r = dice(6);
  for (const top of [0, t]) keep(ctx, () => {
    ctx.beginPath(); ctx.rect(0, top, w, t); ctx.clip(); ctx.translate(0, top);
    const g = ctx.createLinearGradient(0, 0, 0, t); [[0, '#2f1c0d'], [0.06, '#6d4422'], [0.2, '#b17a45'], [0.33, '#dbab71'], [0.45, '#c08950'], [0.64, '#8a5830'], [0.84, '#53331a'], [1, '#22140a']].forEach(([k, c]) => g.addColorStop(k, c)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, t);
    for (let i = 0; i < 170; i++) { const y = r() * t, x = r() * w * 1.2 - w * 0.1, l = 140 + r() * 700, a = (r() - 0.5) * 3, near = Math.abs(y / t - 0.4) * 1.6; ctx.strokeStyle = r() < 0.7 ? '#3a210e' : '#f0cf9b'; ctx.globalAlpha = (0.1 + r() * 0.28) * (1 - Math.min(0.7, near * 0.6)); ctx.lineWidth = (0.5 + r() * 1.5) * (1.2 - Math.min(0.8, near)); ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(x + l * 0.3, y + a, x + l * 0.6, y - a, x + l, y + a * 0.6); ctx.stroke(); }
    ctx.globalAlpha = 1;
    if (!top) for (const x of [w * 0.3, w * 0.7]) for (let i = 0; i < 4; i++) { const cx = x + (i - 1.5) * 8.6, path = [[cx - 3, -3], [cx + 0.5, t * 0.3], [cx + 2, t * 0.65], [cx + 1, t + 3]]; [['#1b0f06', 10.5], ['#8d7448', 8], ['#d9c599', 5.4], ['#f4e6c4', 1.8]].forEach(([c, v]) => { ctx.strokeStyle = c; ctx.lineWidth = v; ctx.beginPath(); smooth(path, 8).forEach(([X, Y], n) => (n ? ctx.lineTo(X - (v < 2 ? 1.4 : 0), Y) : ctx.moveTo(X - (v < 2 ? 1.4 : 0), Y))); ctx.stroke(); }); ctx.strokeStyle = '#7c6236'; ctx.lineWidth = 1.1; for (let y = 1; y < t; y += 5.2) { ctx.beginPath(); ctx.moveTo(cx - 2.6, y + 3); ctx.lineTo(cx + 4, y); ctx.stroke(); } const sh = ctx.createLinearGradient(0, 0, 0, t); sh.addColorStop(0, 'rgba(20,10,4,.6)'); sh.addColorStop(0.25, 'rgba(20,10,4,0)'); sh.addColorStop(0.6, 'rgba(20,10,4,.1)'); sh.addColorStop(1, 'rgba(20,10,4,.75)'); ctx.fillStyle = sh; ctx.fillRect(cx - 5, 0, 12, t); }
  });
}

const VIEW = { at: [0.02, 0.485], wide: 2.7, tilt: 14 }, LIGHT = { ambient: 0.14, deep: 0.7 };
export default {
  'chart-female': { w: 1200, h: 1400, cut: true, quality: 0.84, draw: (ctx, w, h) => press(ctx, w, h, { cam: VIEW, parts: female(), ...LIGHT }) },
  'chart-male': { w: 1100, h: 1283, cut: true, quality: 0.76, draw: (ctx, w, h) => press(ctx, w, h, { cam: VIEW, parts: male(), ...LIGHT }) },
  'chart-parts': { w: 1690, h: 660, cut: true, quality: 0.78, draw: (ctx, w) => {
    const at = (x, y, sw, sh, o) => stamp(ctx, x, y, sw, sh, { sheet: w, ...LIGHT, ...o });
    at(0, 0, 480, 660, { cam: { at: [0, 1.4], wide: 1.26, tilt: 43 }, parts: [corolla(BELL, { only: [0, TAU / 10], seed: 2 })] });
    at(520, 230, 290, 430, { cam: { at: [0, 0.86], wide: 0.62, tilt: 10 }, parts: [stigma(-1.02, 1.0, 1.22), stigma(1.02, 1.0, 1.22), stigma(Math.PI, 1.05, 1.18), pipe([[0, 0.4, 0], [0, 0.6, 0], [0, 0.75, 0], [0, 0.95, 0]], (v) => 0.07 + 0.012 * (1 - v), { ramp: FLESH, look: (p, u, v) => { p.b = GREEN; p.t = 0.5 * (1 - v); p.tone += (cloud(u * 50, v * 6, 2) - 0.5) * 0.14; } })] });
    at(820, 230, 250, 430, { cam: { at: [0, 0.92], wide: 0.54, tilt: 12 }, parts: stamens(0.5) });
    at(1206, 190, 474, 470, { cam: { at: [0, -0.084], wide: 0.82, tilt: 46 }, parts: across() });
  } },
  'chart-ovary': { w: 1600, h: 1250, quality: 0.74, draw: (ctx, w, h) => press(ctx, w, h, { cam: { at: [-0.32, -0.115], wide: 1.22, tilt: 14, span: 2.7 }, bg: SOOT, parts: female(), ...LIGHT, line: 1.3 }) },
  'chart-top': { w: 1000, h: 1250, quality: 0.76, draw: (ctx, w, h) => press(ctx, w, h, { cam: { at: [0, 0.6], wide: 2.6, tilt: 70 }, bg: SOOT, parts: [corolla(BELL, { first: 0.1, seed: 5 }), net(60, 8, (u, v) => [Math.sin(u * TAU) * v * 0.17, 0.52, Math.cos(u * TAU) * v * 0.17], { ramp: THROAT, kin: 'corolla', look: (p) => { p.tone -= 0.2; } }), ...stamens(0.5)], ...LIGHT }) },
  'chart-line': { w: 1000, h: 1250, cut: true, quality: 0.7, draw: (ctx, w, h) => { press(ctx, w, h, { cam: { ...VIEW, at: [0.02, 0.44], wide: 2.56 }, parts: female(), only: 'line', line: 2.5, ink: SOOT }); ctx.fillStyle = SOOT;
    // 짚는 줄: 꽃잎, 암술머리, 암술대, 밑씨, 씨방은 오른쪽으로, 꽃받침은 왼쪽으로. 이름 칸은 틀에서 줄 끝에 얹는다(app/decks/chart.js 의 POINTS)
    for (const [x, y, right] of [[652, 64, 1], [560, 350, 1], [512, 528, 1], [572, 746, 1], [575, 928, 1], [292, 480, 0]]) { ctx.beginPath(); ctx.arc(x, y, 6.5, 0, 7); ctx.fill(); ctx.fillRect(right ? x : 76, y - 1.7, right ? w - x : x - 76, 3.4); }
  } },
  'chart-rod': { w: 1600, h: 104, quality: 0.8, draw: rods },
  'chart-gourd': { w: 1600, h: 1120, cut: true, quality: 0.74, draw: (ctx, w, h) => press(ctx, w, h, { cam: { at: [0, 0.08], wide: 2.5, tilt: 10 }, parts: gourd(), ...LIGHT }) },
  // 여섯 송이 가운데 하나가 암꽃: 수꽃 다섯과 암꽃 하나를 줄지어 세운다
  'chart-row': { w: 1600, h: 306, cut: true, quality: 0.74, draw: (ctx, w, h) => { const cell = w / 6; [0, 1, 2, 3, 4, 5].forEach((i) => stamp(ctx, i * cell + 2, 0, cell - 4, h, { sheet: w, cam: { at: [0, 0.56], wide: 2.6, tilt: 14 }, parts: i === 4 ? female({ low: -2.1, bend: 0.1 }) : male({ low: -2.1, bend: [-0.16, 0.12, -0.05, 0.18, 0, -0.14][i], first: [-0.1, 0.16, 0.02, -0.18, 0, 0.1][i], sort: [5, 9, 13, 21, 0, 27][i] }), ...LIGHT, line: 0.7 })); } },
};
