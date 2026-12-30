// '겨울 뜨개'의 그림: 털실 한 가닥을 두께와 꼬임까지 그리는 붓 하나로 코, 바늘에 걸린 고리, 실뭉치, 엉킨 실, 장갑, 담요를 모두 그린다.
//   node tools/plates/draw.mjs tools/plates/knit.mjs <결과 폴더> <이름> draft|final
// 가닥마다 높이를 적어 두고(높이가 큰 가닥이 앞에 온다) 마지막에 한 번만 빛을 비춘다. 그래서 겹친 자리의 그늘이 저절로 맞는다.
import { dice, cloud, clouds } from './ink.js';

const NAVY = '#24304D', CREAM = '#EBDDC3', RED = '#A8392B', PINE = '#3D6B55', GOLD = '#D39A38', WOOD = '#BC8B55';
const TONES = [NAVY, CREAM, RED, PINE, GOLD, WOOD], N = 0, C = 1, R = 2, P = 3, G = 4, W = 5;
const linear = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), NONE = -1e6;

/** 높이 그림: 점마다 가장 높은 가닥의 높이(z)와 색(id), 결의 어둡기(tone)를 적는다. 자리는 그림의 px, 안에서는 k 배로 셈한다. */
class Yard {
  constructor(w, h, k = 2) { this.w = w; this.h = h; this.k = k; this.W = Math.round(w * k); this.H = Math.round(h * k); const n = this.W * this.H; this.z = new Float32Array(n).fill(NONE); this.id = new Uint8Array(n); this.tone = new Float32Array(n).fill(1); this.wool = new Uint8Array(n).fill(1); }
  /** 점들 [[x, y, z, 굵기의 반], …]을 잇는 털실 한 가닥. ply 는 꼬임의 깊이, light 는 이 가닥만의 밝기 */
  strand(pts, id, { ply = 0.3, phase = 0, light = 1, twist = 1.15, plies = 3, fibre = 0.05, wool = 1, turn = 1 } = {}) {
    const { k, W, H, z, tone } = this; let s = phase;
    // 꺾인 자리의 바깥쪽이 벌어지지 않게 꺾인 만큼만 가닥을 늘인다
    const bend = pts.map((p, i) => { if (!i || i === pts.length - 1) return 0; const [a, b] = [pts[i - 1], pts[i + 1]], q = Math.abs(Math.atan2(b[1] - p[1], b[0] - p[0]) - Math.atan2(p[1] - a[1], p[0] - a[0])); return Math.tan(Math.min(2.4, Math.min(q, 2 * Math.PI - q)) / 2); });
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay, az, ar] = pts[i].map((v) => v * k), [bx, by, bz, br] = pts[i + 1].map((v) => v * k), dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy); if (len < 1e-3) continue;
      const big = Math.max(ar, br), lo = -Math.min(big * 0.5, bend[i] * big + 0.6) / len, hi = 1 + Math.min(big * 0.5, bend[i + 1] * big + 0.6) / len, ux = dx / len, uy = dy / len;
      const x0 = Math.max(0, Math.floor(Math.min(ax, bx) - big - 1)), x1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx) + big + 1)), y0 = Math.max(0, Math.floor(Math.min(ay, by) - big - 1)), y1 = Math.min(H - 1, Math.ceil(Math.max(ay, by) + big + 1));
      for (let y = y0; y <= y1; y++) for (let x = x0, n = y * W + x0; x <= x1; x++, n++) {
        const px = x - ax, py = y - ay, t = (px * ux + py * uy) / len; if (t < lo || t > hi) continue;
        const u = clamp(t), r = ar + (br - ar) * u, v = (px * -uy + py * ux) / r; if (v <= -1 || v >= 1) continue;
        const round = Math.sqrt(1 - v * v); let h = az + clamp((bz - az) / len, -2.2, 2.2) * clamp(t, -0.4, 1.4) * len + r * round, shade = light;
        if (ply && wool) {
          const psi = s + (t * len * twist) / r + turn * Math.asin(v) * 1.25, bump = Math.sqrt(Math.abs(Math.sin((psi * plies) / 2)));
          const along = s / twist + (t * len) / r, hair = cloud(psi * 7, along * 0.7, 7) + cloud(psi * 17, along * 1.6, 9) - 1;
          h += r * (ply * (bump - 1) + fibre * hair * 0.5); shade *= 1 - ply * 0.55 * (1 - bump) + fibre * hair * 1.6;
        } else if (!wool) shade *= 0.93 + 0.16 * cloud(v * 5, (s + (t * len) / r) * 0.12, 21) - 0.1 * cloud(v * 14, (s + (t * len) / r) * 0.3, 4);
        if (h > z[n]) { z[n] = h; this.id[n] = id; tone[n] = shade; this.wool[n] = wool; }
      }
      s += (len * twist) / ((ar + br) / 2);
    }
  }
  /** 천의 뒤: 코와 코 사이로 비치는 어두운 곳. inside(x, y) 가 높이를 돌려주면 그 자리를 채운다(null 이면 비운다). */
  back(inside, id, shade = 0.4) { const { k, W, H } = this; for (let y = 0, n = 0; y < H; y++) for (let x = 0; x < W; x++, n++) { if (this.z[n] > NONE) continue; const h = inside(x / k, y / k); if (h === null) continue; this.z[n] = h * k; this.id[n] = typeof id === 'function' ? id(x / k, y / k) : id; this.tone[n] = typeof shade === 'function' ? shade(x / k, y / k) : shade; } }
  /** 빛을 비춰 투명한 바탕의 그림으로 만든다. size 는 가닥의 굵기쯤 되는 길이(그늘의 크기를 정한다). */
  develop({ size = 10, tones = TONES, key = 0.86, sky = 0.5, reach = 5, hollow = 0.5 } = {}) {
    const { W, H, z, k } = this, near = shade(z, W, H, Math.max(1, size * k * 0.3)), far = shade(z, W, H, size * k * 1.5);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), img = g.createImageData(W, H), d = img.data, base = tones.map(linear);
    const L = [-0.46, -0.62, 0.64], flat = Math.hypot(L[0], L[1]), lx = L[0] / flat, ly = L[1] / flat, slope = L[2] / flat, steps = [0.25, 0.5, 0.9, 1.5, 2.4, reach * 0.8, reach].map((v) => v * size * k);
    for (let y = 0, n = 0; y < H; y++) for (let x = 0; x < W; x++, n++) {
      const h = z[n]; if (h === NONE) continue;
      const get = (m, ok) => (ok && z[m] > NONE ? z[m] : h - 1.2), gx = clamp((get(n + 1, x < W - 1) - get(n - 1, x > 0)) / 2, -2.6, 2.6), gy = clamp((get(n + W, y < H - 1) - get(n - W, y > 0)) / 2, -2.6, 2.6), q = 1 / Math.hypot(gx, gy, 1);
      const lit = (-gx * L[0] - gy * L[1] + L[2]) * q, wool = this.wool[n], diff = wool ? clamp((lit + 0.32) / 1.32) : clamp((lit + 0.15) / 1.15);
      let dark = 0; for (const far of steps) { const sx = Math.round(x + lx * far), sy = Math.round(y + ly * far); if (sx < 0 || sy < 0 || sx >= W || sy >= H) break; const o = z[sy * W + sx]; if (o === NONE) continue; const over = (o - h - slope * far) / (0.35 * far + 2); if (over > dark) dark = over; }
      const ao = clamp(1.08 - near[n] * 0.62 / (size * k * 0.3) * 0.55, 0.25, 1.1) * clamp(1.05 - (far[n] / (size * k)) * hollow, 0.35, 1.08), sun = key * diff * (1 - 0.72 * clamp(dark));
      const power = (sun + sky * ao * (0.72 + 0.28 * q)) * this.tone[n] * (0.55 + 0.45 * ao), rim = wool ? 0.05 * (1 - q) ** 2 * ao : 0, b = base[this.id[n]], deep = clamp(1.15 - power, 0, 1) * 0.35;
      const shine = wool ? 0 : 0.35 * clamp(lit * 1.02) ** 26 * (1 - clamp(dark));
      for (let i = 0; i < 3; i++) d[n * 4 + i] = 255 * clamp(b[i] * power * (1 - deep + deep * b[i]) + rim + shine) ** (1 / 2.2);
      d[n * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0); return c;
  }
}
/** 둘레보다 얼마나 낮은가(0 이상). 반지름 r 로 흐린 높이와의 차이. 반으로 줄여 셈한다. */
function shade(z, W, H, r) {
  const f = Math.max(1, Math.min(8, Math.floor(r / 3))), w = Math.ceil(W / f), h = Math.ceil(H / f), a = new Float32Array(w * h), m = new Float32Array(w * h), out = new Float32Array(W * H);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, c = 0; for (let j = 0; j < f; j++) for (let i = 0; i < f; i++) { const X = x * f + i, Y = y * f + j; if (X >= W || Y >= H) continue; const v = z[Y * W + X]; if (v > NONE) { s += v; c++; } } a[y * w + x] = c ? s / (f * f) : 0; m[y * w + x] = c / (f * f); }
  const box = (src, n) => { const t = new Float32Array(src.length); for (const [len, step, lines, jump] of [[w, 1, h, w], [h, w, w, 1]]) { for (let l = 0; l < lines; l++) { let sum = 0; const o = l * jump; for (let i = -n; i <= n; i++) sum += src[o + clamp(i, 0, len - 1) * step]; for (let i = 0; i < len; i++) { t[o + i * step] = sum / (2 * n + 1); sum += src[o + Math.min(len - 1, i + n + 1) * step] - src[o + Math.max(0, i - n) * step]; } } src.set(t); } };
  const n = Math.max(1, Math.round(r / f)); for (let i = 0; i < 2; i++) { box(a, n); box(m, n); }
  for (let y = 0, i = 0; y < H; y++) { const v = Math.min(h - 1.001, Math.max(0, (y + 0.5) / f - 0.5)), j = Math.floor(v), t = v - j, j1 = Math.min(h - 1, j + 1); for (let x = 0; x < W; x++, i++) { if (z[i] === NONE) continue; const u = Math.min(w - 1.001, Math.max(0, (x + 0.5) / f - 0.5)), l = Math.floor(u), s = u - l, l1 = Math.min(w - 1, l + 1); const at = (q) => mix(mix(q[j * w + l], q[j * w + l1], s), mix(q[j1 * w + l], q[j1 * w + l1], s), t); const mm = at(m); out[i] = Math.max(0, (mm > 0.02 ? at(a) / mm : z[i]) - z[i]); } }
  return out;
}

// 코 하나의 왼쪽 다리. 코의 너비와 높이를 1 로 본 자리 [가로(가운데가 0), 세로(위가 0), 높이, 굵기의 반](높이와 굵기는 코 너비가 1)
const LEG = [[-0.04, 1.34, -0.34, 0.15], [-0.075, 1.12, -0.12, 0.182], [-0.15, 0.86, 0.02, 0.205], [-0.22, 0.58, 0.06, 0.232], [-0.272, 0.3, 0.03, 0.242], [-0.3, 0.06, -0.06, 0.225], [-0.25, -0.16, -0.24, 0.19], [-0.15, -0.3, -0.42, 0.15]];
const through = (pts, step) => { const n = pts.length, at = (i) => pts[clamp(i, 0, n - 1)], out = []; for (let i = 0; i < n - 1; i++) { const [p, q, r, s] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; for (let j = 0; j < step; j++) { const t = j / step, t2 = t * t, t3 = t2 * t; out.push(q.map((_, d) => 0.5 * (2 * q[d] + (r[d] - p[d]) * t + (2 * p[d] - 5 * q[d] + 4 * r[d] - s[d]) * t2 + (3 * q[d] - p[d] - 3 * r[d] + s[d]) * t3))); } } out.push(pts[n - 1]); return out; };

/**
 * 뜬 천 한 조각. at(가로 코, 세로 단) 은 그 자리의 [x, y, z, 코 너비]를, pick(c, r) 은 색(-1 이면 코가 없다)을 돌려준다.
 * loose 는 코가 흐트러진 정도, ply 는 꼬임의 깊이, relief 는 도드라진 정도, pair 는 두 다리의 꼬임을 마주 보게 한다
 */
function fabric(yard, cols, rows, at, pick, { ply = 0.3, loose = 0.03, seed = 5, step = 3, fibre = 0.05, relief = 1, pair = false } = {}) {
  const d = dice(seed), legs = [LEG, LEG.map(([x, y, z, r]) => [-x, y, z, r])];
  for (let r = rows - 1; r >= 0; r--) for (let c = 0; c < cols; c++) {
    const id = pick(c, r); if (id < 0) continue;
    const jx = (d() - 0.5) * loose, jy = (d() - 0.5) * loose, fat = 1 + (d() - 0.5) * loose * 2.4, light = 1 + (d() - 0.5) * 0.09;
    for (const [side, leg] of legs.entries()) { const phase = d() * 6.28, lean = (d() - 0.5) * loose; yard.strand(through(leg.map(([x, y, z, w]) => { const [X, Y, Z, S] = at(c + 0.5 + x + jx + lean * (y - 0.5), r + y + jy); return [X, Y, Z + z * S * relief, w * fat * S]; }), step), id, { ply, phase: pair ? 1.2 : phase, light, fibre, turn: pair && side ? -1 : 1 }); }
  }
}
const flat = (x0, y0, sw, sh, z = 0) => (c, r) => [x0 + c * sw, y0 + r * sh, z, sw];
const show = (ctx, c, w, h) => ctx.drawImage(c, 0, 0, w, h);
/** 바닥에 지는 그림자 */
function cast(ctx, c, w, h, { x = 6, y = 9, blur = 12, op = 0.35, color = '#3A2412' } = {}) {
  const m = document.createElement('canvas'); m.width = Math.ceil(w); m.height = Math.ceil(h); const g = m.getContext('2d'); g.drawImage(c, 0, 0, w, h); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, w, h);
  ctx.save(); ctx.globalAlpha = op; ctx.filter = `blur(${blur * 2}px)`; ctx.drawImage(m, x, y); ctx.restore();
}
/** 털실에서 삐져나온 잔털. 가닥이 있는 자리에서 시작해 둘레까지 조금 넘어간다 */
function fuzz(ctx, yard, count, { len = 14, op = 0.3, width = 0.7, seed = 11, tones = TONES } = {}) {
  const d = dice(seed), { k, W, H, z, id, wool } = yard; ctx.save(); ctx.lineCap = 'round'; ctx.lineWidth = width;
  for (let i = 0; i < count; i++) {
    const x = (d() * W) | 0, y = (d() * H) | 0, n = y * W + x; if (z[n] === NONE || !wool[n]) continue;
    const a = d() * 6.28, l = len * (0.4 + d()), b = a + (d() - 0.5) * 2.2, X = x / k, Y = y / k; ctx.strokeStyle = lighter(tones[id[n]], 0.35 + d() * 0.3); ctx.globalAlpha = op * (0.3 + 0.7 * d());
    ctx.beginPath(); ctx.moveTo(X, Y); ctx.quadraticCurveTo(X + Math.cos(a) * l * 0.5, Y + Math.sin(a) * l * 0.5, X + Math.cos(b) * l, Y + Math.sin(b) * l); ctx.stroke();
  }
  ctx.restore();
}
/** 왼쪽 위 (x, y) 에서 너비 w, 높이 h 인 자리의 가운데를 잡고 돌려서 그린다 */
const keepTurn = (ctx, x, y, w, h, a, fn) => { ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(a); ctx.translate(-w / 2, -h / 2); fn(); ctx.restore(); };
const lighter = (hex, t) => `rgb(${[1, 3, 5].map((i) => Math.round(mix(parseInt(hex.slice(i, i + 2), 16), 255, t))).join(',')})`;

// 무늬 도안: # 은 무늬 색, 점은 바탕 색
const TREE = ['....#....', '...###...', '..#####..', '...###...', '..#####..', '.#######.', '..#####..', '.#######.', '#########', '....#....'];
const FIR = ['...#...', '..###..', '...#...', '..###..', '.#####.', '..###..', '.#####.', '#######', '...#...', '...#...'];
const HOUSE = ['.....#...##', '....###..##', '...#####.##', '..#########', '.##########', '###########', '##..###..##', '##..###..##', '###########', '###########'];
const SCHOOL = ['......#......', '.....###.....', '....#####....', '...#######...', '#############', '#############', '#..#..#..#..#', '#..#..#..#..#', '#############', '#####...#####'];
// 담요 가장자리에 두를 무늬: 가로 8코, 세로 9단
const EDGE = ['#.#.#.#.', '...#....', '..###...', '.#####..', '..###...', '.#####..', '#######.', '...#....', '#.#.#.#.'];
/** 무늬들을 한 줄로 세운 띠: [[도안, 시작 코], …] → (코, 단) 이 무늬인가 */
const band = (list, snow = []) => (c, r) => list.some(([m, at]) => m[r]?.[c - at] === '#') || snow.some(([x, y]) => x === c && y === r);

/** 바늘에 걸린 채 자라고 있는 뜨개: 표지. right 는 천의 오른쪽 끝, needle 은 바늘의 높이 */
function growing(ctx, w, h, { sw, sh, right, needle, thick, rows, pick, tip, tail }) {
  const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#F3E7D0'); g.addColorStop(1, '#E6D5B6'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  const y = new Yard(w, h), cols = Math.ceil(right / sw) + 1, x0 = right - cols * sw, top = needle + thick * 0.75;
  const wave = (c, r) => { const x = x0 + c * sw, Y = top + r * sh, edge = clamp((right - x) / (sw * 3)); return [x + (cloud(c * 0.12, r * 0.12, 3) - 0.5) * sw * 0.34, Y + (cloud(c * 0.1, r * 0.1, 8) - 0.5) * sh * 0.5, (clouds(c * 0.07, r * 0.07, 4) - 0.5) * sw * 0.9 - (1 - edge) ** 2 * sw * 0.35, sw]; };
  fabric(y, cols, rows, wave, (c, r) => pick(cols - 1 - c, r), { ply: 0.26, fibre: 0.05 });
  y.back((X, Y) => (X < right - sw * 0.2 && Y > needle ? -sw * 0.3 : null), (X, Y) => (Y < needle + sh * 3.5 ? R : N), 0.62);
  // 바늘과, 바늘을 넘어가는 고리
  const nz = thick * 0.55; y.strand([[-20, needle, nz, thick], [tip - thick * 4.6, needle, nz, thick], [tip - thick * 2.6, needle, nz, thick * 0.8], [tip - thick * 0.9, needle, nz, thick * 0.42], [tip, needle, nz, thick * 0.16]], W, { ply: 0, wool: 0 });
  const d = dice(3), yr = sw * 0.225; for (let c = 0; c < cols; c++) { const x = x0 + (c + 0.5) * sw + (d() - 0.5) * sw * 0.12, q = [[-0.22, 1.9, -0.6], [-0.16, 1.02, 0.35], [-0.06, 0.45, 0.94], [0.05, -0.2, 1.02], [0.14, -0.78, 0.66], [0.17, -1.16, -0.1], [0.15, -1.2, -0.7]].map(([a, b, z]) => [x + a * sw, needle + b * thick, nz + z * thick + yr * 0.5, yr * (1 + (d() - 0.5) * 0.08)]); y.strand(through(q, 4), pick(cols - 1 - c, 0), { ply: 0.3, phase: d() * 6 }); }
  if (tail) y.strand(through(tail.map(([a, b, z = 0]) => [a, b, z, yr]), 14), pick(0, 0), { ply: 0.3 });
  const c = y.develop({ size: sw * 0.45, reach: 6 }); cast(ctx, c, w, h, { x: sw * 0.35, y: sw * 0.5, blur: sw * 0.35, op: 0.42 }); show(ctx, c, w, h); fuzz(ctx, y, w * h / 260, { len: sw * 0.42, op: 0.2, width: 0.6 });
}


/** 실뭉치: 방향이 다른 묶음을 차례로 감는다 */
function ball(yard, cx, cy, B, id, { r = 0.062, seed = 1, wraps = 15, turns = 11 } = {}) {
  const d = dice(seed), yr = B * r;
  for (let g = 0; g < wraps; g++) {
    const a = d() * 6.28, tip = Math.acos(1 - 1.7 * d()) * (g > wraps - 3 ? 0.75 : 1), n = [Math.sin(tip) * Math.cos(a), Math.sin(tip) * Math.sin(a), Math.cos(tip)], u = Math.abs(n[2]) > 0.9 ? [1, 0, 0] : [n[1], -n[0], 0], ul = Math.hypot(...u), U = u.map((v) => v / ul), V = [n[1] * U[2] - n[2] * U[1], n[2] * U[0] - n[0] * U[2], n[0] * U[1] - n[1] * U[0]];
    const layer = B * (0.9 + 0.085 * (g / wraps)), mid = (d() - 0.5) * 0.5 * B, count = g > wraps - 3 ? 7 : turns;
    for (let i = 0; i < count; i++) {
      const off = mid + (i - (count - 1) / 2) * yr * 1.72 + (d() - 0.5) * yr * 0.5; if (Math.abs(off) > layer * 0.96) continue;
      const q = Math.sqrt(layer * layer - off * off), drift = (d() - 0.5) * yr * 2.4, pts = []; for (let k = 0; k <= 44; k++) { const t = (k / 44) * 6.2832, w = off + drift * Math.sin(t + i), P = [0, 1, 2].map((m) => n[m] * w + q * (U[m] * Math.cos(t) + V[m] * Math.sin(t))); pts.push([cx + P[0], cy + P[1], P[2] + B * 0.2, yr]); }
      let run = []; for (const p of [...pts, null]) { if (p && p[2] > -B * 0.05) { run.push(p); continue; } if (run.length > 1) yard.strand(run, id, { ply: 0.34, phase: d() * 6, light: 0.94 + d() * 0.12 }); run = []; }
    }
  }
  yard.back((x, y) => { const q = B * B * 0.77 - (x - cx) ** 2 - (y - cy) ** 2; return q > 0 ? Math.sqrt(q) * 0.96 + B * 0.2 : null; }, id, 0.5);
}
/** 장갑 한 짝을 그릴 천: 위가 둥근 통. half(v) 는 세로 v(0~1) 에서의 반 너비 */
function tube(yard, cols, rows, place, half, pick, more) {
  const len = rows; fabric(yard, cols, rows, (c, r) => { const v = clamp(r / len, 0.004, 1.06), u = ((c / cols) * 2 - 1) * 1.36, q = half(clamp(v)), a = Math.sin(u) / Math.sin(1.36), S = Math.max(0.35, ((2 * q) / cols) * (0.72 + 0.42 * Math.cos(u))); return place(a * q, v, Math.cos(u) * q * 0.42, S); }, pick, more);
}
const round = (v, top, full) => (v < top ? full * Math.sqrt(Math.max(0.02, 1 - (1 - v / top) ** 2)) : full);
function mitten(w, h, { cx, top, size, flip = 1, main, trim, motif, seed }) {
  const y = new Yard(w, h), H = size * 1.18, body = (v) => round(v, 0.36, size * 0.41) * (1 - 0.13 * clamp((v - 0.55) / 0.45)), thumb = (v) => round(v, 0.42, size * 0.15) * (1 + 0.12 * v);
  // 엄지는 손바닥 옆에서 비스듬히 나온다
  const ang = 0.62 * flip, tx = cx + flip * size * 0.62, ty = top + H * 0.36, tl = size * 0.62;
  tube(y, 8, 14, (a, v, z, S) => [tx + a * Math.cos(ang) - v * tl * Math.sin(ang), ty + a * Math.sin(ang) + v * tl * Math.cos(ang), z - size * 0.12, S], thumb, () => main, { seed: seed + 3, ply: 0.28, loose: 0.05 });
  tube(y, 20, 30, (a, v, z, S) => [cx + a, top + v * H, z, S], body, (c, r) => motif(c, r), { seed, ply: 0.28, loose: 0.04 });
  // 손목의 고무뜨기: 도드라진 줄과 들어간 줄
  const cuff = 13, ch = size * 0.36, cw = size * 0.37; for (let c = 0; c < cuff; c++) { const u = (((c + 0.5) / cuff) * 2 - 1) * 1.3, X = cx + (Math.sin(u) / Math.sin(1.36)) * cw * 1.08, S = ((2 * cw) / cuff) * (0.6 + 0.5 * Math.cos(u)) * 1.02; fabric(y, 1, 9, (a, r) => [X + (a - 0.5) * S, top + H * 0.985 + (r / 9) * ch, Math.cos(u) * cw * 0.42 + size * 0.02, S * 0.94], () => trim, { seed: seed + c, ply: 0.28 }); }
  y.back((X, Y) => { const v = (Y - top) / H; if (v > 1.0 && v < 1.0 + ch / H * 0.98) { const a = (X - cx) / (cw * 0.99); return Math.abs(a) < 1 ? Math.sqrt(1 - a * a) * cw * 0.3 : null; } if (v < 0.03 || v > 1.02) return null; const a = (X - cx) / (body(v) * 0.97); return Math.abs(a) < 1 ? Math.sqrt(1 - a * a) * size * 0.13 : null; }, (X, Y) => (Y > top + H * 0.99 ? trim : main), 0.6);
  return y;
}
/** 같은 난수로 고른 코 색의 담요 조각 */
const wool = (seed) => { const d = dice(seed), like = [0, 0, 0, 0].map(() => 0.35 + d() ** 2 * 2.4), sum = like.reduce((a, b) => a + b); return Array.from({ length: 35 }, () => { if (d() < 0.09) return N; let v = d() * sum, i = 0; while (v > like[i] && i < 3) v -= like[i++]; return [R, P, G, C][i]; }); };

const SKY = '#F1E4CB';
export default {
  // 표지(가로): 위의 바늘에서 붉은 단이 막 자라고, 아래에는 나무와 집이 선다. 제목이 앉을 가운데는 남색 민무늬다.
  'knit-cover': { w: 1600, h: 900, quality: 0.6, draw(ctx, w, h) {
    const list = [[TREE, 7], [SCHOOL, 18], [FIR, 33], [HOUSE, 42], [TREE, 55]], scene = band(list, [[4, 2], [16, 1], [32, 4], [31, 0], [41, 3], [54, 2], [53, 6], [4, 7], [16, 6]]);
    growing(ctx, w, h, { sw: 24, sh: 20.6, right: 1412, needle: 66, thick: 15, rows: 40, tip: 1540, tail: [[1398, 66, 8], [1428, 74, 6], [1452, 130, 0], [1470, 300], [1492, 520], [1500, 720], [1470, 940]], pick(c, r) {
      if (r < 3) return R; if (r === 3) return c % 2 ? R : N; if (r < 27) return N; if (r < 37) return scene(c, r - 27) ? C : N; if (r === 37) return C; return r === 38 ? (c % 2 ? C : R) : R;
    } });
  } },
  // 표지(세로로 긴 모양): 무늬가 바늘 바로 아래에 있어 어디에서 잘라도 아래쪽은 민무늬로 남는다
  'knit-tall': { w: 900, h: 1600, quality: 0.5, draw(ctx, w, h) {
    const scene = band([[TREE, 1], [SCHOOL, 12], [FIR, 26]], [[0, 2], [10, 1], [25, 3], [11, 5], [25, 0]]);
    growing(ctx, w, h, { sw: 29, sh: 25, right: 808, needle: 82, thick: 18, rows: 61, tip: 880, tail: [[792, 82, 8], [826, 92, 6], [846, 160, 0], [852, 420], [862, 800], [850, 1200], [866, 1660]], pick(c, r) {
      if (r < 2) return R; if (r === 2) return c % 2 ? R : N; if (r < 5) return N; if (r < 15) return scene(c, r - 5) ? C : N; if (r === 15) return C; return r === 16 ? (c % 2 ? C : N) : N;
    } });
  } },
  // 방학 다섯 주: 코 하나가 하루. 가로 일곱 코, 세로 다섯 단. 첫 코의 왼쪽 위는 (36, 56), 코 하나는 150 × 136
  'knit-days': { w: 1122, h: 816, cut: true, quality: 0.64, draw(ctx, w, h) {
    const y = new Yard(w, h), x0 = 36, y0 = 56, sw = 150, sh = 136, at = (c, r) => [x0 + c * sw, y0 + (r < 0 ? r * 0.3 : r > 5 ? 5 + (r - 5) * 0.12 : r) * sh, r < 0 || r > 5 ? -10 : 0, sw];
    fabric(y, 7, 5, at, () => N, { step: 9, ply: 0.42, fibre: 0.12, loose: 0.02, relief: 1.7, pair: true });
    for (const [Y, z] of [[y0 - 22, 6], [y0 + 5 * sh + 8, 10]]) fabric(y, 1, 14, (c, r) => [x0 + 7 * sw - 4 - clamp(r + 0.1, 0, 13.96) * 75, Y + (c - 0.5) * 54, z - (r > 13.9 || r < 0 ? 12 : 0), 58], () => N, { step: 7, ply: 0.42, fibre: 0.1 });
    // 오른쪽 끝은 두 가닥이 돌아 만나 닫힌다
    for (const [Y, z] of [[y0 - 22, 6], [y0 + 5 * sh + 8, 10]]) y.strand(through([[x0 + 7 * sw - 40, Y - 15, z + 2], [x0 + 7 * sw - 12, Y - 15, z + 4], [x0 + 7 * sw + 4, Y, z + 4], [x0 + 7 * sw - 12, Y + 15, z + 4], [x0 + 7 * sw - 40, Y + 15, z + 2]].map((q) => [...q, 12.5]), 8), N, { ply: 0.42, fibre: 0.1 });
    y.back((X, Y) => (X > x0 + 26 && X < x0 + 7 * sw - 26 && Y > y0 - 10 && Y < y0 + 5 * sh ? -34 : null), N, 0.95);
    const c = y.develop({ size: 60, reach: 3, key: 1.16, sky: 0.5, tones: ['#25345A', ...TONES.slice(1)] }); cast(ctx, c, w, h, { x: 9, y: 14, blur: 9, op: 0.42 }); show(ctx, c, w, h); fuzz(ctx, y, 2600, { len: 20, op: 0.26, width: 0.6 });
  } },
  // 네 가지 색 실뭉치: 빨강, 초록, 겨자, 크림이 네 칸에 하나씩
  'knit-balls': { w: 880, h: 880, cut: true, quality: 0.62, draw(ctx, w, h) {
    const y = new Yard(w, h); [[R, 1], [P, 9], [G, 23], [C, 41]].forEach(([id, seed], i) => ball(y, 212 + (i % 2) * 440, 206 + (i >> 1) * 440, 180, id, { seed }));
    const c = y.develop({ size: 11, reach: 9, hollow: 0.1 }); cast(ctx, c, w, h, { x: 7, y: 15, blur: 8, op: 0.45, color: '#0C0A0A' }); show(ctx, c, w, h); fuzz(ctx, y, 2600, { len: 15, op: 0.26, width: 0.6 });
  } },
  // 엉킨 실: 끊기지 않은 한 가닥
  'knit-tangle': { w: 1040, h: 760, cut: true, quality: 0.6, draw(ctx, w, h) {
    const y = new Yard(w, h), d = dice(29), pts = []; let px = -60, py = 560, a = -0.25, turn = 0;
    for (let i = 0; i < 1500; i++) {
      const t = i / 1500, free = t < 0.045 || t > 0.955; if (i % 26 === 0) turn = (d() - 0.42) * 0.36; const cx = 500, cy = 370, gx = cx - px, gy = (cy - py) * 1.5, far = Math.hypot(gx, gy) / 330;
      let pull = Math.atan2(gy, gx) - a; pull = Math.atan2(Math.sin(pull), Math.cos(pull)); a += free ? (t < 0.5 ? (Math.sin(i * 0.12) * 0.045) : -a * 0.08 + Math.sin(i * 0.12) * 0.03) : turn * 0.55 + Math.sign(pull) * Math.min(0.17, Math.max(0, far - 0.62) * 0.3);
      px += Math.cos(a) * 9; py += Math.sin(a) * 9; pts.push([px, py, free ? 0 : 20 + 76 * cloud(i * 0.035, 1.5, 12), 10.4]);
      if (t > 0.955 && px > w - 90) break;
    }
    // 오른쪽은 잘린 실 끝: 올이 조금 풀려 있다
    const [ex, ey] = pts.at(-1); for (let i = 0; i < 5; i++) { const f = (i - 2) * 0.24; y.strand(through([[ex - 8, ey, 1, 5], [ex + 12, ey + f * 14, 1, 4], [ex + 30 + d() * 8, ey + f * 40 + 3, 0, 2.2]], 6), R, { ply: 0.2, phase: i }); }
    y.strand(pts, R, { ply: 0.34, fibre: 0.08 });
    const c = y.develop({ size: 11.5, reach: 7 }); cast(ctx, c, w, h, { x: 8, y: 13, blur: 6, op: 0.42 }); show(ctx, c, w, h); fuzz(ctx, y, 3000, { len: 16, op: 0.26, width: 0.6 });
  } },
  // 빠진 코: 한 줄이 풀려 사다리가 생기고, 맨 아래에 고리 하나가 살아 있다
  'knit-drop': { w: 1240, h: 1240, quality: 0.54, draw(ctx, w, h) {
    const y = new Yard(w, h), sw = 56, sh = 48, gone = 14, until = 14, x0 = -26, y0 = -30, open = (r) => 0.62 * clamp((until + 1.6 - r) / 3);
    const at = (c, r) => { const side = c < gone + 0.5 ? -1 : 1, near = Math.exp(-Math.abs(c - gone - 0.5) / 2.4), push = side * open(r) * near; return [x0 + (c + push) * sw + (cloud(c * 0.2, r * 0.2, 3) - 0.5) * 11, y0 + r * sh + (cloud(c * 0.17, r * 0.17, 5) - 0.5) * 13, (clouds(c * 0.1, r * 0.1, 6) - 0.5) * 40 - near * open(r) * 22, sw]; };
    fabric(y, 24, 28, at, (c, r) => (c === gone && r <= until ? -1 : R), { step: 5, ply: 0.32, fibre: 0.08, loose: 0.05 });
    const d = dice(4); for (let r = 0; r < until; r++) { const [ax, ay] = at(gone - 0.3, r + 0.45), [bx] = at(gone + 1.3, r + 0.45), sag = (d() - 0.5) * 15; y.strand(through([[ax - 20, ay, -40], [ax + 12, ay + 3 + sag * 0.3, -20], [(ax + bx) / 2, ay + 8 + sag, -12], [bx - 12, ay + 2 - sag * 0.4, -20], [bx + 20, ay - 2, -40]].map((p) => [...p, 9.5 + d() * 1.6]), 9), R, { ply: 0.34, phase: d() * 6, fibre: 0.08 }); }
    // 살아 있는 고리: 위로 길게 빠져나와 있다
    const [lx, ly] = at(gone + 0.5, until + 1); y.strand(through([[lx - 3, ly + 40, -16], [lx - 13, ly + 10, 8], [lx - 27, ly - 34, 26], [lx - 31, ly - 84, 30], [lx - 17, ly - 124, 30], [lx + 6, ly - 132, 30], [lx + 28, ly - 110, 30], [lx + 32, ly - 66, 30], [lx + 24, ly - 26, 24], [lx + 12, ly + 12, 8], [lx + 3, ly + 40, -16]].map((p) => [...p, 12.4]), 9), R, { ply: 0.36, fibre: 0.08, light: 1.14 });
    // 고리를 지나 맨 아래 가로 실을 거는 나무 코바늘
    y.strand(through([[lx + 640, ly + 850, 130, 19], [lx + 330, ly + 420, 100, 19], [lx + 60, ly + 8, 58, 18], [lx + 22, ly - 62, 34, 15.5], [lx + 8, ly - 104, 6, 11], [lx + 0, ly - 140, -4, 9.5], [lx - 7, ly - 172, -2, 13], [lx - 13, ly - 192, -4, 10], [lx - 16, ly - 204, -8, 4]], 10), W, { ply: 0, wool: 0 });
    y.strand(through([[lx - 10, ly - 186, 0, 9], [lx - 24, ly - 178, 1, 7.5], [lx - 31, ly - 162, 1, 5], [lx - 32, ly - 152, 0, 2.5]], 8), W, { ply: 0, wool: 0 });
    const hole = (X) => Math.abs(X - lx) < 62; y.back((X, Y) => (hole(X) && Y < ly + 10 ? -46 : -22), R, (X, Y) => (hole(X) && Y < ly + 10 ? 0.42 : 0.85)); show(ctx, y.develop({ size: 25, reach: 4 }), w, h); fuzz(ctx, y, 3000, { len: 18, op: 0.18, width: 0.6 });
  } },
  // 장갑 한 켤레
  'knit-mitts': { w: 940, h: 860, cut: true, quality: 0.46, draw(ctx, w, h) {
    const row = band([[TREE, 5]]), look = (c, r) => (r === 8 || r === 21 ? R : r > 9 && r < 20 && row(c, r - 10) ? R : C), one = (o) => mitten(540, 760, { cx: 230, top: 40, size: 418, main: C, trim: R, motif: look, ...o });
    [[one({ seed: 5, flip: 1 }), -14, 60, -0.17], [one({ seed: 8, flip: -1, cx: 310 }), 402, 36, 0.13]].forEach(([y, x, Y, a]) => keepTurn(ctx, x, Y, 540, 760, a, () => { const c = y.develop({ size: 12, reach: 8 }); cast(ctx, c, 540, 760, { x: 8, y: 15, blur: 8, op: 0.42, color: '#0E1A14' }); show(ctx, c, 540, 760); fuzz(ctx, y, 1800, { len: 12, op: 0.26, width: 0.6 }); }));
  } },
  // 테두리 무늬 견본: 가로 8코마다 되풀이되는 나무. 표의 도안과 단이 맞는다(코 하나 80 × 72)
  'knit-swatch': { w: 720, h: 648, quality: 0.66, draw(ctx, w, h) {
    const y = new Yard(w, h); fabric(y, 11, 11, flat(-80, -72, 80, 72), (c, r) => (EDGE[clamp(r - 1, 0, 8)][(c + 6) % 8] === '#' ? P : C), { step: 7, ply: 0.34, fibre: 0.09 }); y.back(() => -22, C, 0.8);
    show(ctx, y.develop({ size: 34, reach: 3 }), w, h); fuzz(ctx, y, 1200, { len: 18, op: 0.2, width: 0.6 });
  } },
  // 스물네 명의 조각(7코 × 5단)을 이은 담요: 840코. 조각과 조각은 남색 한 코로 잇는다
  'knit-blanket': { w: 1400, h: 780, quality: 0.55, draw(ctx, w, h) {
    ctx.fillStyle = SKY; ctx.fillRect(0, 0, w, h);
    const y = new Yard(w, h), sw = 25, sh = 23.4, x0 = 62, y0 = 44, piece = Array.from({ length: 24 }, (_, i) => wool(100 + i * 7));
    const at = (c, r) => [x0 + c * sw + (cloud(c * 0.12, r * 0.2, 2) - 0.5) * 12, y0 + r * sh + (cloud(c * 0.09, 3, 5) - 0.5) * 16, Math.sin(c * 0.46 + cloud(c * 0.1, r * 0.05, 9) * 4) * 12 * (0.3 + r / 28), sw];
    fabric(y, 51, 27, at, (c, r) => { const a = c - 2, b = r - 2; if (a < 0 || b < 0 || a >= 47 || b >= 23 || a % 8 === 7 || b % 6 === 5) return N; return piece[Math.floor(b / 6) * 6 + Math.floor(a / 8)][(b % 6) * 7 + (a % 8)]; }, { ply: 0.26, step: 3 });
    y.back((X, Y) => (X > x0 + 8 && X < x0 + 51 * sw - 8 && Y > y0 && Y < y0 + 27 * sh ? -10 : null), N, 0.8);
    const d = dice(9); for (let c = 0; c < 51; c++) { const [X, Y, z] = at(c + 0.5, 27); for (let k = 0; k < 2; k++) y.strand(through([[X + (k - 0.5) * 6, Y - 12, z], [X + (k - 0.5) * 8 + (d() - 0.5) * 4, Y + 18, z], [X + (k - 0.5) * 11 + (d() - 0.5) * 10, Y + 48 + d() * 6, 0]].map((p) => [...p, 4.2]), 6), N, { ply: 0.3, phase: d() * 6 }); }
    const c = y.develop({ size: 11, reach: 6 }); cast(ctx, c, w, h, { x: 7, y: 13, blur: 9, op: 0.38 }); show(ctx, c, w, h); fuzz(ctx, y, 2000, { len: 10, op: 0.16, width: 0.6 });
  } },
};
