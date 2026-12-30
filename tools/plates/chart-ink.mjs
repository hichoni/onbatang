// 석판 괘도의 결로 입체를 찍는 붓. draw.mjs 의 장면(chart.mjs)에서 쓴다. 2D 캔버스의 점을 직접 계산하고, 그래픽카드는 쓰지 않는다.
// 하는 일: 면(그물)을 늘어놓고 → 앞에 보이는 면을 고르고 → 빛과 그늘을 대여섯 단계로 줄여 크레용 알갱이로 섞고 → 겹치는 자리에 먹선을 긋는다.
import { cloud, dice, smooth } from './ink.js';

export const hex = (v) => [1, 3, 5].map((i) => parseInt(v.slice(i, i + 2), 16));
/** 어두운 색에서 밝은 색으로 가는 단계 */
export const ramp = (...colors) => colors.map(hex);
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;

/** 면 하나: 가로 nu, 세로 nv 칸의 그물. at(u, v) 는 0~1 의 자리를 [x, y, z] 로 바꾼다(x 오른쪽, y 위, z 보는 쪽). o: look(색), clip(이 값이 0 보다 크면 잘려 나간다. (x, y, z, u, v)) */
export function net(nu, nv, at, o = {}) {
  const P = new Float32Array((nu + 1) * (nv + 1) * 3), C = o.clip ? new Float32Array((nu + 1) * (nv + 1)) : null;
  for (let j = 0, k = 0; j <= nv; j++) for (let i = 0; i <= nu; i++, k++) { const u = i / nu, v = j / nv, p = at(u, v); P[k * 3] = p[0]; P[k * 3 + 1] = p[1]; P[k * 3 + 2] = p[2]; if (C) C[k] = o.clip(p[0], p[1], p[2], u, v); }
  return { nu, nv, P, C, at, line: 1, ...o };
}
/** 굽은 관. path [[x, y, z], …], radius(v) 또는 radius(v, u) */
export function pipe(path, radius, { nu = 40, nv = 160, ...o } = {}) {
  const pts = smooth3(path, nv), T = [], A = []; let a = null;
  for (let i = 0; i <= nv; i++) {
    const p = pts[Math.max(0, i - 1)], q = pts[Math.min(nv, i + 1)], t = unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]]); T.push(t);
    a = a || unit(cross(t, Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])); const d = dot(a, t); a = unit([a[0] - t[0] * d, a[1] - t[1] * d, a[2] - t[2] * d]); A.push(a);
  }
  return net(nu, nv, (u, v) => { const i = Math.round(v * nv), p = pts[i], n = A[i], b = cross(T[i], n), r = radius(v, u), c = Math.cos(u * 6.2831853) * r, s = Math.sin(u * 6.2831853) * r; return [p[0] + n[0] * c + b[0] * s, p[1] + n[1] * c + b[1] * s, p[2] + n[2] * c + b[2] * s]; }, { wrap: true, ...o });
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** 점들을 부드럽게 지나는 n + 1 개의 고른 점 */
export function smooth3(path, n) {
  const m = path.length - 1, out = [], at = (i) => path[clamp(i, 0, m)];
  for (let k = 0; k <= n; k++) { const f = (k / n) * m, i = Math.min(m - 1, Math.floor(f)), t = f - i, t2 = t * t, t3 = t2 * t, [p, q, r, s] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; out.push(q.map((_, d) => 0.5 * (2 * q[d] + (r[d] - p[d]) * t + (2 * p[d] - 5 * q[d] + 4 * r[d] - s[d]) * t2 + (3 * q[d] - p[d] - 3 * r[d] + s[d]) * t3))); }
  return out;
}
/** 0~1 의 자리를 값으로 바꾸는 매끈한 곡선: curve([[자리, 값, 값…], …]) → (t) => [값…] */
export function curve(keys) {
  return (t) => { let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const at = (k) => keys[clamp(k, 0, keys.length - 1)], [p, q, r, s] = [at(i - 1), at(i), at(i + 1), at(i + 2)], f = clamp((t - q[0]) / (r[0] - q[0]), 0, 1.2), w = r[0] - q[0];
    return q.slice(1).map((_, d) => { const e = d + 1, m1 = p === q ? (r[e] - q[e]) / w : (r[e] - p[e]) / (r[0] - p[0]), m2 = s === r ? (r[e] - q[e]) / w : (s[e] - q[e]) / (s[0] - q[0]), f2 = f * f, f3 = f2 * f; return (2 * f3 - 3 * f2 + 1) * q[e] + (f3 - 2 * f2 + f) * w * m1 + (-2 * f3 + 3 * f2) * r[e] + (f3 - f2) * w * m2; }); };
}
/** 면에 입힐 먹그림: w × h 의 캔버스에 흰색으로 그리면 (u, v) 자리의 진하기 0~1 을 돌려주는 함수가 된다. v 는 아래에서 위로 센다 */
export function stencil(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.translate(0, h); g.scale(1, -1); g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; draw(g, w, h);
  const d = g.getImageData(0, 0, w, h).data, v = new Uint8Array(w * h); for (let i = 0; i < v.length; i++) v[i] = d[i * 4];
  return (u, t) => { const x = clamp(u) * (w - 1.01), y = (1 - clamp(t)) * (h - 1.01), i = x | 0, j = y | 0, a = x - i, b = y - j, k = j * w + i; return ((v[k] * (1 - a) + v[k + 1] * a) * (1 - b) + (v[k + w] * (1 - a) + v[k + w + 1] * a) * b) / 255; };
}

const NORMALS = (m) => {
  const { nu, nv, P, wrap } = m, N = new Float32Array(P.length), id = (i, j) => (j * (nu + 1) + i) * 3;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const a = id(wrap && i === 0 ? nu - 1 : Math.max(0, i - 1), j), b = id(wrap && i === nu ? 1 : Math.min(nu, i + 1), j), c = id(i, Math.max(0, j - 1)), d = id(i, Math.min(nv, j + 1)), k = id(i, j);
    let ax = P[b] - P[a], ay = P[b + 1] - P[a + 1], az = P[b + 2] - P[a + 2]; const bx = P[d] - P[c], by = P[d + 1] - P[c + 1], bz = P[d + 2] - P[c + 2];
    let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const l = Math.hypot(x, y, z) || 1; N[k] = x / l; N[k + 1] = y / l; N[k + 2] = z / l;
  }
  return N;
};

/** 면들을 화면에 앉힌다. turn 은 [x, y, z] 를 [가로 px, 세로 px, 가까움] 으로 바꾼다. hit(칸 번호, 면 번호, u, v, 법선 세 값) */
function lay(W, H, parts, turn, Z, hit) {
  parts.forEach((m, n) => {
    const { nu, nv, P, C } = m, N = hit ? (m.N ||= NORMALS(m)) : null, count = (nu + 1) * (nv + 1), S = new Float32Array(count * 3), q = [0, 0, 0];
    for (let k = 0; k < count; k++) { turn(P[k * 3], P[k * 3 + 1], P[k * 3 + 2], q); S[k * 3] = q[0]; S[k * 3 + 1] = q[1]; S[k * 3 + 2] = q[2]; }
    const tri = (a, b, c, ua, va, ub, vb, uc, vc) => {
      const ax = S[a * 3], ay = S[a * 3 + 1], bx = S[b * 3], by = S[b * 3 + 1], cx = S[c * 3], cy = S[c * 3 + 1], area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(area) < 1e-9) return;
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), x1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), y1 = Math.min(H - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5, wb = ((px - ax) * (cy - ay) - (py - ay) * (cx - ax)) / area, wc = ((bx - ax) * (py - ay) - (by - ay) * (px - ax)) / area, wa = 1 - wb - wc; if (wa < -1e-4 || wb < -1e-4 || wc < -1e-4) continue;
        const z = wa * S[a * 3 + 2] + wb * S[b * 3 + 2] + wc * S[c * 3 + 2], i = y * W + x; if (z <= Z[i]) continue;
        if (C && wa * C[a] + wb * C[b] + wc * C[c] > 0) continue;
        Z[i] = z; if (hit) hit(i, n, wa * ua + wb * ub + wc * uc, wa * va + wb * vb + wc * vc, wa * N[a * 3] + wb * N[b * 3] + wc * N[c * 3], wa * N[a * 3 + 1] + wb * N[b * 3 + 1] + wc * N[c * 3 + 1], wa * N[a * 3 + 2] + wb * N[b * 3 + 2] + wc * N[c * 3 + 2]);
      }
    };
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1, u = i / nu, v = j / nv, U = (i + 1) / nu, V = (j + 1) / nv; tri(a, b, d, u, v, U, v, U, V); tri(a, d, c, u, v, U, V, u, V); }
  });
}

/** 가림이 있는 고른 흐림(가까움의 평균). 반지름 r */
function haze(Z, W, H, r) {
  const far = -1e8, run = (src, wt, n, m, step, jump) => { const o = new Float32Array(src.length), ow = new Float32Array(src.length); for (let j = 0; j < m; j++) { let s = 0, w = 0; const b = j * jump; for (let i = -r; i < n; i++) { if (i + r < n) { s += src[b + (i + r) * step]; w += wt[b + (i + r) * step]; } if (i - r - 1 >= 0) { s -= src[b + (i - r - 1) * step]; w -= wt[b + (i - r - 1) * step]; } if (i >= 0) { o[b + i * step] = s / (2 * r + 1); ow[b + i * step] = w / (2 * r + 1); } } } return [o, ow]; };
  let a = new Float32Array(Z.length), w = new Float32Array(Z.length); for (let i = 0; i < Z.length; i++) if (Z[i] > far) { a[i] = Z[i]; w[i] = 1; }
  for (let k = 0; k < 2; k++) { [a, w] = run(a, w, W, H, 1, W); [a, w] = run(a, w, H, W, W, 1); }
  for (let i = 0; i < a.length; i++) a[i] = w[i] > 1e-4 ? a[i] / w[i] : Z[i];
  return a;
}

const TOOTH = (() => { const n = 512, r = dice(77), a = new Float32Array(n * n), b = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = r(); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += a[((y + j) & 511) * n + ((x + i) & 511)] * (i || j ? (i && j ? 0.5 : 1) : 2); b[y * n + x] = clamp((s / 8 - 0.5) * 2.1 + 0.5); } return (x, y) => b[(y & 511) * n + (x & 511)]; })();

/**
 * 찍는다. cam { at: [x, y] 가운데, wide: 가로에 들어올 너비, tilt: 내려다보는 각(도), yaw } · parts 면들
 * light 빛이 오는 쪽 · grain 알갱이의 세기 · steps 색 단계를 가르는 세기(0~1) · line 먹선 굵기 · ink 먹색 · bg 바탕색(없으면 투명) · only 'line' 이면 먹선만 남긴다
 * 면의 look(p, u, v) 은 p 를 고친다: p.tone(밝기 0~1) · p.a, p.b(색 단계 둘) · p.t(둘을 섞는 정도) · p.ink(먹 0~1). 읽는 값: p.face(그물의 앞이면 1, 뒤면 -1) · p.lit(그늘 0 ~ 볕 1)
 */
export function press(ctx, w, h, { cam, parts, light = [-0.5, 0.62, 0.62], grain = 0.2, steps = 0.6, line = 1, ink = '#1b130c', bg, only, shade = 1, ambient = 0.2, deep = 0.55 }) {
  const W = ctx.canvas.width, H = ctx.canvas.height, k = W / w, S = W / cam.wide, tl = ((cam.tilt || 0) * Math.PI) / 180, yw = ((cam.yaw || 0) * Math.PI) / 180, ct = Math.cos(tl), st = Math.sin(tl), cy = Math.cos(yw), sy = Math.sin(yw), [ox, oy] = cam.at;
  const Z = new Float32Array(W * H).fill(-1e9), ID = new Int16Array(W * H).fill(-1), U = new Float32Array(W * H), V = new Float32Array(W * H), NX = new Float32Array(W * H), NY = new Float32Array(W * H), NZ = new Float32Array(W * H);
  const eye = (x, y, z, q) => { const X = x * cy + z * sy, d = -x * sy + z * cy; q[0] = W / 2 + (X - ox) * S; q[1] = H / 2 - (y * ct - d * st - oy) * S; q[2] = y * st + d * ct; };
  lay(W, H, parts, eye, Z, (i, n, u, v, x, y, z) => { const X = x * cy + z * sy, d = -x * sy + z * cy; ID[i] = n; U[i] = u; V[i] = v; NX[i] = X; NY[i] = y * ct - d * st; NZ[i] = y * st + d * ct; });
  // 빛에서 본 그림: 그늘
  const L = unit(light), lr = unit(cross([0, 1, 0], L)), lu = cross(L, lr), M = 1100, far = cam.span || cam.wide, SZ = new Float32Array(M * M).fill(-1e9), back = [0, 0, 0];
  const world = (px, py, z, q) => { const X = (px - W / 2) / S + ox, Y = -(py - H / 2) / S + oy, y = Y * ct + z * st, d = -Y * st + z * ct; q[0] = X * cy - d * sy; q[1] = y; q[2] = X * sy + d * cy; };
  world(W / 2, H / 2, 0, back); const mid = [dot(back, lr), dot(back, lu)], LS = M / (far * 1.5);
  const lamp = (x, y, z, q) => { q[0] = M / 2 + (x * lr[0] + y * lr[1] + z * lr[2] - mid[0]) * LS; q[1] = M / 2 - (x * lu[0] + y * lu[1] + z * lu[2] - mid[1]) * LS; q[2] = x * L[0] + y * L[1] + z * L[2]; };
  if (shade) lay(M, M, parts.filter((m) => !m.clear), lamp, SZ);
  const soft = haze(Z, W, H, Math.round(W * 0.018)), wide = haze(Z, W, H, Math.round(W * 0.05));
  // 빛의 방향을 화면의 방향으로
  const lx = L[0] * cy + L[2] * sy, ld = -L[0] * sy + L[2] * cy, ly = L[1] * ct - ld * st, lz = L[1] * st + ld * ct;
  const img = ctx.createImageData(W, H), D = img.data, p = { tone: 0, a: null, b: null, t: 0, ink: 0, x: 0, y: 0, nz: 0, face: 1, lit: 1 }, q = [0, 0, 0], s = [0, 0, 0], INK = hex(ink), BG = bg ? hex(bg) : null;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
    const o = i * 4, n = ID[i]; if (n < 0) { if (BG) { D[o] = BG[0]; D[o + 1] = BG[1]; D[o + 2] = BG[2]; D[o + 3] = 255; } continue; }
    const m = parts[n]; let nx = NX[i], ny = NY[i], nz = NZ[i]; const l = Math.hypot(nx, ny, nz) * (nz < 0 ? -1 : 1) || 1; p.face = l < 0 ? -1 : 1; nx /= l; ny /= l; nz /= l;
    const z = Z[i], d = nx * lx + ny * ly + nz * lz; let lit = 1;
    if (shade && !m.bright) {
      world(x, y, z, q); lamp(q[0], q[1], q[2], s); const sx = s[0] | 0, sy2 = s[1] | 0, bias = 0.035 + 0.05 * (1 - Math.abs(d)); let sum = 0;
      for (let j = -3; j <= 3; j++) for (let a = -3; a <= 3; a++) { const X = sx + a * 7, Y = sy2 + j * 7; if (X < 0 || Y < 0 || X >= M || Y >= M || SZ[Y * M + X] < s[2] + bias) sum++; } lit = sum / 49;
    }
    const dark = clamp((soft[i] - z) * 3.4, 0, 1) * 0.5 + clamp((wide[i] - z) * 1.6, 0, 1) * 0.5;
    p.tone = clamp((ambient + (1 - ambient) * Math.pow(d * 0.5 + 0.5, 1.7) * (0.42 + 0.58 * lit)) * (1 - dark * deep) * 1.08); p.a = p.b = m.ramp || null; p.t = 0; p.ink = 0; p.x = x / k; p.y = y / k; p.nz = nz; p.lit = lit;
    if (m.look) m.look(p, U[i], V[i]);
    // 먹선: 면이 바뀌거나 갑자기 멀어지는 자리. 굵기는 손으로 그은 듯 조금씩 다르다
    let edge = 0; const r = line * m.line * k * (0.7 + 1.1 * cloud(x / k / 46, y / k / 46, 5));
    if (r > 0) for (let e = 0; e < 8 && !edge; e++) { const X = Math.round(x + Math.cos(e * 0.785) * r), Y = Math.round(y + Math.sin(e * 0.785) * r); if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const g = Y * W + X, c = ID[g]; if (c < 0) { if (only) edge = 1; continue; } if (c !== n) { if (!(m.kin && m.kin === parts[c].kin)) edge = Z[g] > z - 0.004 || only ? 1 : 0.75; } else if (Math.abs(Z[g] - z) > (m.jump || 0.05)) edge = 1; else if (NX[g] * NX[i] + NY[g] * NY[i] + NZ[g] * NZ[i] < 0.35) edge = 0.7; }
    const tooth = TOOTH(x, y), dry = clamp(Math.max(p.ink, edge) * (0.86 + 0.5 * tooth) * 1.0);
    if (only) { const a = clamp((dry - 0.12) * 1.5); D[o] = INK[0]; D[o + 1] = INK[1]; D[o + 2] = INK[2]; D[o + 3] = a * 255; if (p.fill) { D[o] = mix(p.fill[0], INK[0], a); D[o + 1] = mix(p.fill[1], INK[1], a); D[o + 2] = mix(p.fill[2], INK[2], a); D[o + 3] = 255; } continue; }
    const A = p.a, B = p.b, top = A.length - 1, f = clamp(p.tone + (tooth - 0.5) * grain) * top, c = Math.min(top - 1, f | 0), rest = f - c, e = mix(rest, ease(0.5 - 0.5 * (1 - steps * 0.8), 0.5 + 0.5 * (1 - steps * 0.8), rest), steps > 0 ? 1 : 0), t = p.t;
    for (let ch = 0; ch < 3; ch++) { let v = mix(A[c][ch], A[c + 1][ch], e); if (t > 0) v = mix(v, mix(B[c][ch], B[c + 1][ch], e), t); D[o + ch] = mix(v, INK[ch], dry); }
    D[o + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

/** 그림의 한 칸(x, y, w, h)에만 찍는다. 다른 칸과 겹치면 나중 것이 위에 놓인다 */
export function stamp(ctx, x, y, w, h, o) { const k = ctx.canvas.width / o.sheet, c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); press(c.getContext('2d'), w, h, o); ctx.drawImage(c, x, y, w, h); }
