// 모양 한 번에 바꾸기의 셈: 자료에 쓰인 색과 글꼴을 모으고, 학교 색과 글꼴로 모든 장을 바꾼다. 화면을 모르는 순수 함수만 둔다.
// 자리 · 크기 · 잠금은 건드리지 않는다. 잠근 조각도 색과 글꼴은 바꾼다(잠금은 자리를 지키는 것이다).
// 색은 OKLCH(밝기 L, 진하기 C, 색상 h)로 다룬다. 사람 눈에 비슷한 밝기가 비슷한 수가 되어, 밝고 어두운 차례를 지키며 색상만 옮길 수 있다.
import { settings, backgroundOf, cleanColor, firstSize, fontList, shaped, DEFAULT_FONT, COLORS } from '../src/model.js';
import { openShape, wordsPad } from '../src/shapes.js';
import { artColorable } from '../src/art.js';
import { chartColors } from '../src/chart.js';
import { cleanRuns } from '../src/runs.js';
import { tableOwners, isHeadCell, TABLE_HEAD } from '../src/table.js';
import { linkLabelAt, linkLabelSize } from '../src/links.js';

const INK = COLORS[0].hex, WHITE = '#ffffff', CHART_TEXT = '#273f3a';
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const itemsOf = (slide) => (Array.isArray(slide?.items) ? slide.items : []);
const listOf = (slides) => (Array.isArray(slides) ? slides : []);

// ---------- 색의 셈 ----------
const toLinear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toGamma = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
const linear = (hex) => [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255));
const lchCache = new Map();
/** '#rrggbb' → { L, C, h, a, b, Y(밝은 정도: 대비를 잴 때) } */
function lch(hex) {
  let out = lchCache.get(hex);
  if (out) return out;
  const [r, g, b] = linear(hex);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  out = { L, C: Math.hypot(A, B), h: (Math.atan2(B, A) * 180 / Math.PI + 360) % 360, a: A, b: B, Y: 0.2126 * r + 0.7152 * g + 0.0722 * b };
  if (lchCache.size > 4000) lchCache.clear();
  lchCache.set(hex, out);
  return out;
}
function rgbOf(L, C, h) {
  const a = C * Math.cos(h * Math.PI / 180), b = C * Math.sin(h * Math.PI / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
/** 화면에 없는 색이 되면 밝기와 색상은 두고 진하기만 줄인다. */
function hexOf(L, C, h) {
  L = clamp(L, 0, 1);
  const inside = (c) => rgbOf(L, c, h).every((v) => v >= -0.0005 && v <= 1.0005);
  let c = Math.max(0, C);
  if (!inside(c)) { let lo = 0, hi = c; for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2; if (inside(mid)) lo = mid; else hi = mid; } c = lo; }
  return `#${rgbOf(L, c, h).map((v) => Math.round(clamp(toGamma(clamp(v, 0, 1)), 0, 1) * 255).toString(16).padStart(2, '0')).join('')}`;
}
/** 두 색이 눈에 얼마나 달라 보이는지(0 이면 같다. 0.05 아래면 붙여 놓았을 때 가르기 어렵다). */
const apart = (x, y) => { const p = lch(x), q = lch(y); return Math.hypot(p.L - q.L, p.a - q.a, p.b - q.b); };
const hueGap = (x, y) => { const d = Math.abs(x - y) % 360; return d > 180 ? 360 - d : d; };
const blend = (top, under, op) => (op >= 1 ? top : `#${[1, 3, 5].map((i) => Math.round(parseInt(top.slice(i, i + 2), 16) * op + parseInt(under.slice(i, i + 2), 16) * (1 - op)).toString(16).padStart(2, '0')).join('')}`);
/** 두 색의 대비(1~21). 글은 4.5, 큰 글은 3 이 넘어야 편하게 읽힌다. 색이 아닌 값이면 1. */
export function contrast(a, b) {
  const x = cleanColor(a, ''), y = cleanColor(b, '');
  if (!x || !y) return 1;
  const p = lch(x).Y, q = lch(y).Y;
  return (Math.max(p, q) + 0.05) / (Math.min(p, q) + 0.05);
}

// ---------- 어디에 무엇이 놓였나 ----------
// 글 밑의 색을 알 수 있는 도형. 여기에 없는 그림 도형(노트북 · 지도 …)은 하얀 면이 섞여 있어 밑의 색을 모르는 것으로 본다.
const BOXES = new Set(['rect', 'round', 'pill', 'line', 'note', 'highlight', 'block', 'bubble', 'bubble2', 'ribbon', 'badge', 'flag', 'arrow', 'arrow2', 'both']);
const ROUNDS = new Set(['circle', 'tri', 'star', 'heart', 'diamond', 'hexagon', 'quarter', 'cloud', 'hill', 'blob', 'thought', 'drop', 'pin']);
const HOLES = new Set(['ring', 'dash', 'dots', 'rays', 'curve', 'elbow', 'cycle', 'underline', 'check', 'trail', 'brush', 'curl', 'quote', 'spark']);
const opOf = (it) => (Number.isFinite(it.op) ? clamp(it.op, 0, 100) / 100 : 1);
const colorOf = (it) => cleanColor(it.color, it.t === 'shape' ? '#1c7ed6' : INK);
/** 도형의 면 색(속이 비었으면 ''). 글을 담은 도형은 채움색이 bgc 이고 color 는 글자색이다. 도형이 아니면 ''. */
const faceOf = (it) => (it?.t === 'shape' ? (it.hollow ? '' : colorOf(it)) : shaped(it) ? it.bgc || '' : '');
const bgOf = (slide) => cleanColor(backgroundOf(slide?.bg)?.bg, WHITE);
const drawnColors = (c) => {
  const pack = chartColors(c), n = c.kind === 'pie' || c.kind === 'donut' ? c.labels?.length : c.series?.length;
  return Array.from({ length: n || 1 }, (_, i) => pack[i % pack.length]);
};
/** 조각의 가운데를 원점으로 본 자리(너비와 높이를 1 로). 기울기를 되돌린다. */
function local(it, x, y, aspect) {
  const dx = x - it.x, dy = (y - it.y) / aspect, r = -(it.rot || 0) * Math.PI / 180;
  return [(dx * Math.cos(r) - dy * Math.sin(r)) / (it.w || 1), (dx * Math.sin(r) + dy * Math.cos(r)) * aspect / (it.h || 1)];
}
const within = (it, x, y, aspect, round = false) => { const [u, v] = local(it, x, y, aspect); return round ? (2 * u) ** 2 + (2 * v) ** 2 <= 1 : Math.abs(u) <= 0.5 && Math.abs(v) <= 0.5; };
function cellUnder(it, x, y, aspect) {
  const [u, v] = local(it, x, y, aspect), find = (list, at) => { const total = list.reduce((a, b) => a + b, 0); let left = (at + 0.5) * total; const i = list.findIndex((n) => (left -= n) <= 0); return i < 0 ? list.length - 1 : i; };
  const r = find(it.rows, v), c = find(it.cols, u), own = tableOwners(it)[r * it.cols.length + c];
  return cellFill(it, own);
}
const cellFill = (it, at) => { const C = it.cols.length; return it.cells[at]?.bgc || (isHeadCell(it, Math.floor(at / C), at % C) ? it.hbg || TABLE_HEAD : ''); };
/** 자리 (x, y) 에서 items 의 앞쪽 upto 개까지 그린 색. 사진이나 영상처럼 알 수 없으면 null. least 보다 얇은 것은 줄로 보고 넘어간다. */
function paintAt(base, items, upto, x, y, aspect, least = 0) {
  let color = base;
  const lay = (hex, op) => { color = op >= 0.99 ? hex : color ? blend(hex, color, op) : op >= 0.8 ? hex : null; };
  for (let i = 0; i < upto; i++) {
    const it = items[i];
    if (!it) continue;
    if (it.t === 'shape' || shaped(it)) {
      if (!faceOf(it) || HOLES.has(it.shape) || Math.min(it.w, it.h / aspect) < least || opOf(it) < 0.02) continue;
      if (!within(it, x, y, aspect, !BOXES.has(it.shape))) continue;
      if (BOXES.has(it.shape) || ROUNDS.has(it.shape)) lay(faceOf(it), opOf(it)); else color = null;
    } else if (it.t === 'image') { if (it.deco !== 'cut' && within(it, x, y, aspect, it.mask === 'circle')) color = null; }
    else if (it.t === 'yt' || it.t === 'web') { if (within(it, x, y, aspect)) color = null; }
    else if (it.t === 'table') { if (within(it, x, y, aspect)) { const fill = cellUnder(it, x, y, aspect); if (fill) lay(fill, opOf(it)); } }
    else if (it.t === 'text' && it.bgc) { const b = inkBox(it, aspect); if (Math.abs(x - b.x) <= b.w / 2 + it.size / 2 && Math.abs(y - b.y) <= b.h / 2) lay(it.bgc, opOf(it)); }
  }
  return color;
}
const baseOf = (slide) => (slide?.live || slide?.video || slide?.web ? null : bgOf(slide));
const wide = (text) => { let n = 0; for (const ch of text) n += /\s/.test(ch) ? 0.3 : ch.charCodeAt(0) < 0x2e80 ? 0.56 : 0.95; return n; };
/** 글이 실제로 차지하는 네모의 어림(글상자는 글보다 훨씬 넓을 때가 많다). 글을 담은 도형은 글이 놓이는 안쪽 칸에서 어림한다. */
function inkBox(it, aspect) {
  const pad = shaped(it) ? wordsPad(it, aspect) : null, size = it.size || 7, w = pad ? it.w - pad.l - pad.r : it.w || 80;
  const midX = pad ? it.x + (pad.l - pad.r) / 2 : it.x, midY = pad ? it.y + (pad.t - pad.b) / 2 * aspect : it.y, room = pad ? it.h - (pad.t + pad.b) * aspect : it.h;
  let lines = 0, most = 0;
  for (const part of String(it.text || '').split('\n')) { const n = wide(part) * size, k = it.nowrap ? 1 : Math.max(1, Math.ceil(n / w - 0.05)); lines += k; most = Math.max(most, k > 1 ? w : n); }
  const width = it.nowrap ? most : Math.min(w, most), h = lines * size * (it.lh || 1.3) * aspect;
  const x = it.align === 'l' ? midX - w / 2 + width / 2 : it.align === 'r' ? midX + w / 2 - width / 2 : midX;
  const y = room > h && it.valign && it.valign !== 'middle' ? midY + (it.valign === 'top' ? -1 : 1) * (room - h) / 2 : midY;
  return { x, y, w: width, h, lines };
}
/** 글 밑의 색을 살필 자리들. */
function spotsOf(it, aspect) {
  if (it.t !== 'text') return [[it.x, it.y]];
  const b = inkBox(it, aspect), turn = (dx, dy) => { const r = (it.rot || 0) * Math.PI / 180, cx = b.x - it.x + dx, cy = (b.y - it.y + dy) / aspect; return [it.x + cx * Math.cos(r) - cy * Math.sin(r), it.y + (cx * Math.sin(r) + cy * Math.cos(r)) * aspect]; };
  const out = [0, -0.14, 0.14, -0.28, 0.28, -0.42, 0.42].map((k) => turn(k * b.w, 0));
  if (b.lines > 1) out.push(turn(0, -0.36 * b.h), turn(0, 0.36 * b.h));
  // 어림한 네모가 장 밖으로 나가면 그 자리에는 그림도 글도 없다. 장 안의 자리만 본다.
  const seen = out.filter(([x, y]) => x >= 0 && x <= 100 && y >= 0 && y <= 100);
  return seen.length ? seen : out;
}

// ---------- 쓰인 색 모으기 ----------
/** 한 장에 쓰인 색을 하나씩 알린다: add(색, 쓰인 곳, 넓이). 넓이는 장 전체를 1 로 본 어림이다. */
function visit(slide, aspect, add) {
  const items = itemsOf(slide);
  let left = 1;
  for (const it of items) if ((it?.t === 'image' && it.deco !== 'cut') || it?.t === 'yt' || it?.t === 'web') left = Math.min(left, 1 - clamp(shown(it), 0, 1));
  if (!slide?.live && !slide?.video && !slide?.web) add(bgOf(slide), 'bg', Math.max(0.02, left));
  else if (slide.bg !== undefined) add(bgOf(slide), 'bg', 0.02);
  const addShape = (it, op) => {
    const area = shown(it) * op, face = faceOf(it);
    if (face) add(face, 'fill', area * (BOXES.has(it.shape) ? 1 : 0.65));
    if (it.line > 0) add(it.lc || face || colorOf(it), 'line', Math.min(area, 2 * (it.w * it.line * aspect + it.h * it.line) / 10000 * op));
  };
  for (const it of items) {
    if (!it) continue;
    const op = opOf(it), chars = (n, size) => n * size * size * aspect * 0.3 / 10000 * op;
    if (it.t === 'text') {
      const n = String(it.text || '').replace(/\s/g, '').length, runs = (it.runs || []).filter((r) => r.c), inRuns = runs.reduce((k, r) => k + r.e - r.s, 0);
      add(colorOf(it), 'text', chars(Math.max(0, n - inRuns), it.size || 7));
      for (const r of runs) add(r.c, 'text', chars(r.e - r.s, it.size || 7));
      if (shaped(it)) addShape(it, op);
      else if (it.bgc) { const b = inkBox(it, aspect); add(it.bgc, 'fill', b.w * b.h / 10000 * op); }
      if (it.stroke) add(it.stroke, 'line', chars(n, it.size || 7) * 0.4);
    } else if (it.t === 'shape') addShape(it, op);
    else if (it.t === 'art') { if (artColorable(it.art)) add(colorOf(it), 'line', shown(it) * 0.25 * op); }
    else if (it.t === 'math') add(colorOf(it), 'text', shown(it) * 0.15 * op);
    else if (it.t === 'link') add(colorOf(it), 'line', 0.002 + Math.hypot(it.w || 0, (it.h || 0) / aspect) * (it.line || 0.5) * aspect / 10000 * op);
    else if (it.t === 'chart') {
      const drawn = drawnColors(it), pie = it.kind === 'pie' || it.kind === 'donut';
      for (const c of drawn) add(c, 'chart', shown(it) * (pie ? 0.4 : 0.25) / drawn.length * op);
      add(it.color || CHART_TEXT, 'text', shown(it) * 0.03 * op);
    } else if (it.t === 'table') {
      const C = it.cols.length, owners = tableOwners(it), sum = (list) => list.reduce((a, b) => a + b, 0), W = sum(it.cols), H = sum(it.rows);
      it.cells.forEach((cell, at) => {
        if (owners[at] !== at) return;
        const fill = cellFill(it, at), n = String(cell.text || '').replace(/\s/g, '').length, size = it.size * (cell.z || 1);
        const area = sum(it.cols.slice(at % C, at % C + (cell.cs || 1))) / W * sum(it.rows.slice(Math.floor(at / C), Math.floor(at / C) + (cell.rs || 1))) / H * shown(it);
        if (fill) add(fill, 'fill', area * op);
        if (n) add(cell.color || colorOf(it), 'text', chars(n, size));
        for (const r of cell.runs || []) if (r.c) add(r.c, 'text', chars(r.e - r.s, size));
      });
      if (it.line > 0) add(cleanColor(it.lc, '#5a6376'), 'line', (it.w * it.rows.length * aspect + it.h * C) * it.line / 10000 * op);
    }
  }
}
/** 장 안에 보이는 넓이(장 전체가 1). 장 밖으로 나간 곳은 뺀다. */
const shown = (it) => {
  const side = (at, len) => Math.max(0, Math.min(100, at + len / 2) - Math.max(0, at - len / 2));
  return side(it.x, it.w || 0) * side(it.y, it.h || 0) / 10000;
};
function tally(slides, aspect) {
  const all = new Map();
  for (const slide of slides) visit(slide, aspect, (raw, role, weight) => {
    const hex = cleanColor(raw, '');
    if (!hex) return;
    const row = all.get(hex) || { hex, weight: 0, count: 0, roles: new Set(), by: { bg: 0, text: 0, fill: 0, line: 0, chart: 0 } };
    row.weight += weight; row.count++; row.roles.add(role); row.by[role] += weight;
    all.set(hex, row);
  });
  return all;
}
const ROLES = ['bg', 'text', 'fill', 'line', 'chart'];
/** 자료에 쓰인 색 [{ hex, weight, count, roles }]. 많이 쓴 차례. weight 는 모두 더하면 1. */
export function deckColors(slides, { aspect = settings().aspect } = {}) {
  const rows = [...tally(listOf(slides), aspect).values()], total = rows.reduce((n, r) => n + r.weight, 0) || 1;
  return rows.sort((a, b) => b.weight - a.weight || b.count - a.count || (a.hex < b.hex ? -1 : 1))
    .map(({ hex, weight, count, roles }) => ({ hex, weight: Math.round(weight / total * 10000) / 10000, count, roles: ROLES.filter((r) => roles.has(r)) }));
}

// ---------- 학교 색에 짝짓기 ----------
// 종이처럼 밝고 누르스름한 색은 어느 학교 색과도 어울려 무채색으로 본다. 푸르거나 붉은 기가 도는 밝은 색은 옅은 색조로 보고 따라 바꾼다.
function isNeutral({ L, C, h }) {
  if (L > 0.985 && C < 0.02) return true;
  if (L > 0.86) return h > 55 && h < 112 ? C < 0.055 : C < 0.009;
  return C < (L < 0.3 ? 0.036 : 0.026);
}
const familyOf = (hex) => ({ hex, ...lch(hex) });
/** 어두워지면 밤색이 되는 색(노랑 · 주황)인가. */
const muddy = (f) => f.L > 0.58 && f.C > 0.04 && f.h > 40 && f.h < 120;
/** 학교 색과 같은 색상에서 밝기 L 인 색. 노랑은 어두워지면 풀빛이 되므로 주황 쪽으로 조금 돌린다. */
function tone(family, L, C = family.C) {
  let h = family.h;
  if (h > 75 && h < 118 && L < family.L - 0.12) h -= (h - 68) * clamp((family.L - 0.12 - L) / 0.35, 0, 1);
  // 흐린 노랑은 카키색으로 보이므로 밝은 쪽에서는 조금 더 맑게
  if (muddy(family) && L > 0.72 && L < 0.93 && L > family.L - 0.1) { L = Math.min(0.93, L + 0.07); C = Math.max(C, Math.min(family.C, 0.085)); }
  return hexOf(L, Math.min(C, L > 0.9 ? 0.05 : L < 0.3 ? 0.11 : 1), h);
}
/** 묶음 안의 밝기를 옮긴다: 대표색의 밝기 from 이 to 가 되고, 어두운 색은 어두운 채로, 옅은 색은 옅은 채로 남는다. 차례는 바뀌지 않는다. */
function shiftL(l, from, to) {
  const d = to - from;
  if (l === from) return to;
  if (l > from) return d > 0 ? to + (l - from) / (1 - from) * (1 - to) : l + d * 0.75 * ((1 - l) / (1 - from)) ** 1.6;
  if (d < 0) return Math.max(Math.min(l, 0.13), to * (l / from) ** 0.8);
  return l > 0.2 ? l + d * 0.75 * ((l - 0.2) / Math.max(0.01, from - 0.2)) ** 2 : l;
}
/** 색이 있는 색들을 색상끼리 묶는다. 넓게 쓴 것부터 가까운 묶음에 넣고, 가까워진 묶음끼리 합친다. */
function groupHues(rows) {
  const groups = [];
  const put = (g, row) => { const k = row.pull; g.x += Math.cos(row.h * Math.PI / 180) * k; g.y += Math.sin(row.h * Math.PI / 180) * k; g.rows.push(row); g.h = (Math.atan2(g.y, g.x) * 180 / Math.PI + 360) % 360; };
  for (const row of rows.slice().sort((a, b) => b.pull - a.pull)) {
    const near = groups.map((g) => [hueGap(g.h, row.h), g]).sort((a, b) => a[0] - b[0])[0];
    // 흐린 색은 색상이 흔들려 보이므로 조금 더 멀어도 같은 묶음으로 본다
    if (near && near[0] < (row.C < 0.06 ? 38 : 27)) put(near[1], row);
    else { const g = { x: 0, y: 0, rows: [] }; put(g, row); groups.push(g); }
  }
  for (let again = true; again;) {
    again = false;
    for (let i = 0; i < groups.length && !again; i++) for (let j = i + 1; j < groups.length; j++) if (hueGap(groups[i].h, groups[j].h) < 20) { for (const row of groups[j].rows) put(groups[i], row); groups.splice(j, 1); again = true; break; }
  }
  return groups;
}
/** 서로 맞닿은 색의 짝 [{ a, b, weight, text(글과 바탕인지) }]. 조각과 그 밑의 색, 나란히 놓인 도형끼리. */
function touching(slides, aspect) {
  const pairs = new Map();
  const join = (a, b, weight, text = false) => { if (!a || !b || a === b) return; const key = a < b ? `${a}|${b}` : `${b}|${a}`, row = pairs.get(key) || { a: key.slice(0, 7), b: key.slice(8), weight: 0, text }; row.weight += weight; row.text ||= text; pairs.set(key, row); };
  for (const slide of slides) {
    const items = itemsOf(slide), base = baseOf(slide);
    items.forEach((it, i) => {
      const face = faceOf(it), solid = !!face;
      if (!it || !(solid || it.t === 'text' || it.t === 'link' || (it.t === 'shape' && it.lc) || (it.t === 'art' && artColorable(it.art)))) return;
      const color = it.t === 'shape' && it.hollow ? it.lc : colorOf(it), size = Math.sqrt(it.t === 'text' ? 0.05 : shown(it) + 0.0004);
      const under = it.t === 'text' && it.bgc ? it.bgc : paintAt(base, items, i, it.x, it.y, aspect);
      if (shaped(it)) {
        // 글을 담은 도형: 면(속이 비었으면 테두리)은 밑의 색과, 글은 그 면과 맞닿는다
        const ground = paintAt(base, items, i, it.x, it.y, aspect);
        join(face || it.lc, ground, Math.sqrt(shown(it) + 0.0004));
        join(color, face && !openShape(it.shape) ? face : ground, size, true);
      } else join(color, under, size, it.t === 'text');
      if (it.t === 'text') for (const r of it.runs || []) if (r.c) join(r.c, color, 0.05);
      if (!solid) return;
      for (let k = Math.max(0, i - 6); k < i; k++) {
        const o = items[k];
        if (!faceOf(o)) continue;
        const gx = Math.abs(o.x - it.x) - (o.w + it.w) / 2, gy = (Math.abs(o.y - it.y) - (o.h + it.h) / 2) / aspect;
        if (gx < 2 && gy < 2) join(face, faceOf(o), Math.sqrt(Math.min(shown(o), shown(it))) * 0.5);
      }
    });
  }
  return [...pairs.values()];
}
/** 붙어 있던 두 색이 바뀐 뒤에 모자란 만큼(0 이면 넉넉히 구별된다). */
const shortBy = (a, b, na, nb, text = false) => {
  const was = apart(a, b), gap = was < 0.05 ? 0 : Math.max(0, clamp(was * 0.4, 0.06, 0.11) - apart(na, nb));
  // 글과 그 바탕은 색만 달라서는 읽히지 않는다. 글 색은 나중에 고칠 수 있으므로 조금만 셈에 넣는다.
  return gap + (text ? Math.max(0, Math.min(contrast(a, b), 4.6) - contrast(na, nb)) * 0.015 : 0);
};

/**
 * 이 학교 색을 이미 입힌 장들. 쓰인 색이 모두 무채색이거나 두 학교 색의 밝고 어두운 색인 장이고, 그런 장 가운데 대표색 그대로인 곳이 있을 때만 그렇게 본다.
 * 이런 장을 빼고 짝지어야 같은 묶음을 다시 입혀도 두 색이 서로 바뀌지 않고, 한 장에만 먼저 입힌 자료도 나머지 장이 제대로 바뀐다.
 * 두 학교 색 가운데 하나만 들어 있는 장은 입힌 것으로 보지 않는다: 한 색만 바꾸거나 한 색이 같은 다른 묶음을 입힐 때 바뀌지 않게 된다.
 */
function wornSlides(slides, M, A, P, aspect) {
  const worn = new Set();
  if (!M) return worn;
  const kin = [M, A].map(familyOf).filter((f) => f.C > 0.012);
  const ours = (hex) => { const c = lch(hex); return hex === P || hex === M || hex === A || isNeutral(c) || kin.some((f) => c.C <= f.C * 1.12 && (hueGap(f.h, c.h) < 4 || apart(hex, tone(f, c.L, c.C)) < 0.015)); };
  const rows = slides.map((slide) => [slide, [...tally([slide], aspect).values()].filter((r) => ROLES.some((k) => k !== 'chart' && r.by[k])).map((r) => r.hex)]);
  const okay = rows.filter(([, colors]) => colors.every(ours)), has = (hex) => okay.some(([, colors]) => colors.includes(hex));
  // 대표색이 차트에만 쓰인 자료는 모든 장이 맞고 강조색이 있을 때 입힌 것으로 본다
  if (has(M) || (okay.length === rows.length && has(A) && !isNeutral(lch(A)))) for (const [slide] of okay) worn.add(slide);
  return worn;
}

/**
 * 옛 색 → 새 색. 무채색은 그대로 두고(paper 를 주면 가장 넓은 밝은 바탕만 종이색으로), 색이 있는 것은 색상끼리 묶어
 * 가장 넓은 묶음을 대표색, 다음 묶음을 강조색으로 옮긴다. 묶음의 대표는 학교 색 그대로가 된다. 바뀌지 않는 색은 넣지 않는다.
 */
export function matchColors(slides, { main, accent, paper } = {}, { aspect = settings().aspect } = {}) {
  const out = new Map();
  const M = cleanColor(main, ''), A = cleanColor(accent, '') || M, P = cleanColor(paper, '');
  const rowsOf = (from) => [...tally(from, aspect).values()].filter((r) => ROLES.some((k) => k !== 'chart' && r.by[k])).map((r) => ({ ...r, weight: r.weight - r.by.chart, ...lch(r.hex) }));
  const every = listOf(slides), worn = wornSlides(every, M, A, P, aspect), list = worn.size ? every.filter((slide) => !worn.has(slide)) : every;
  if (P) toPaper(rowsOf(every), P, out);
  const all = rowsOf(list);
  const rows = all.filter((r) => !out.has(r.hex) && !isNeutral(r));
  if (!M || !rows.length) return clean(out);
  const mainF = familyOf(M), accentF = familyOf(A);
  for (const r of rows) {
    // 글자색으로만 쓴 어두운 색은 먹색이다. 수가 많아도 자료의 색을 정하지 않는다.
    r.deep = r.L < 0.32 || (r.L < 0.42 && r.C < 0.09);
    r.pale = r.L > 0.86 && r.C < 0.1;
    r.ink = r.L < 0.42 && r.by.text > (r.weight - r.by.text) * 0.8;
    // 옅은 색은 넓어도 눈에 덜 띈다
    r.pull = Math.max(1e-6, r.weight * clamp(r.C / 0.13, r.deep && mainF.L < 0.45 ? 0.7 : 0.12, 1) * (r.L > 0.88 ? 0.35 : 1) * (r.ink ? 0.12 : r.deep && mainF.L >= 0.45 ? 0.45 : 1));
  }
  const groups = groupHues(rows.filter((r) => !r.ink));
  let loose = rows.filter((r) => r.ink);
  for (const g of groups) g.pull = g.rows.reduce((n, r) => n + r.pull, 0);
  groups.sort((a, b) => b.pull - a.pull);

  // 묶음의 대표: 많이 쓰고, 진하고, 학교 색과 밝기가 비슷한 색. 옅은 바탕이 짙은 학교 색이 되면 자료의 느낌이 뒤집힌다.
  const head = (g, f) => g.rows.map((r) => ({ r, fit: (r.weight * clamp(r.C / 0.13, 0.12, 1)) ** 0.7 * Math.exp(-(((r.L - f.L) / 0.42) ** 2)) * (r.deep || r.ink ? (f.L > 0.5 ? 0.05 : 0.35) : r.pale ? 0.05 : 1) })).sort((a, b) => b.fit - a.fit)[0];
  // 어두운 바탕뿐인 묶음은 밝은 학교 색의 대표가 되지 못하고(밤하늘 바탕이 노란 바탕이 되지 않게), 옅은 바탕뿐인 묶음은 짙은 학교 색의 대표가 되지 못한다.
  // 그런 묶음은 밝기를 그대로 두고 색조만 따르며, 그다음 묶음이 학교 색을 맡는다.
  const usable = (g, f, strict = true) => g.rows.some((r) => (r.deep || r.ink ? f.L <= 0.5 : (r.L < 0.8 || r.C > 0.1 || f.L > r.L - 0.2) && !(strict && r.L > 0.8 && r.C < 0.075 && f.C > 0.09)));
  const first = groups.find((g) => usable(g, mainF)) || groups.find((g) => usable(g, mainF, false)) || (loose.length && mainF.L <= 0.5 ? { h: loose[0].h, rows: [] } : null);
  // 먹색은 대표색의 짙은 색이 된다. 대표 묶음과 색상이 같으면 그 묶음 안의 밝고 어두운 차례에 함께 넣는다.
  if (first) { const same = loose.filter((r) => hueGap(first.h, r.h) < 27); first.rows.push(...same); loose = loose.filter((r) => !same.includes(r)); }
  const rest = groups.filter((g) => g !== first);
  const second = rest.filter((g) => usable({ rows: g.rows.filter((r) => !r.pale) }, accentF)).sort((a, b) => like(b) - like(a))[0];
  // 강조색과 색상이 비슷한 묶음이면 조금 덜 썼어도 강조색으로 고른다
  function like(g) { return g.pull * (accentF.C > 0.04 && hueGap(g.h, accentF.h) < 32 ? 1.8 : 1); }

  const plan = new Map();     // 색 → { family, hex, fixed }
  const place = (g, f) => {
    const { r: top } = head(g, f);
    for (const r of g.rows) {
      if (r === top) { plan.set(r.hex, { family: f, hex: f.hex, fixed: true, row: r }); continue; }
      if (r.L < 0.6 && darkHome(f) !== f) { plan.set(r.hex, keep(r, darkHome(f))); continue; }
      const L = shiftL(r.L, top.L, f.L), C = f.C < 0.03 ? Math.min(r.C, f.C) : Math.min(r.C * clamp(f.C / Math.max(top.C, 0.02), 0.4, 1.6), f.C * 1.1);
      plan.set(r.hex, { family: f, hex: tone(f, L, C), fixed: false, row: r });
    }
  };
  function keep(r, f) { return { family: f, hex: tone(f, r.L, f.C < 0.03 ? Math.min(r.C, f.C) : Math.min(r.C, f.C * 1.05)), fixed: false, row: r }; }
  // 학교 색이 노랑이나 주황이면 어두운 자리는 다른 학교 색의 짙은 색으로 채운다
  function darkHome(f) { const other = f === mainF ? accentF : mainF; return muddy(f) && !muddy(other) ? other : f; }
  if (first) place(first, mainF);
  if (second) place(second, accentF);
  for (const r of loose) plan.set(r.hex, keep(r, darkHome(mainF)));

  const pairs = touching(list, aspect).sort((a, b) => b.weight - a.weight), near = new Map();
  for (const p of pairs) for (const [x, y] of [[p.a, p.b], [p.b, p.a]]) near.set(x, [...(near.get(x) || []), { other: y, weight: p.weight, text: p.text }]);
  const now = (hex) => plan.get(hex)?.hex || out.get(hex) || hex;
  const load = new Map([...near].map(([hex, list]) => [hex, list.reduce((n, p) => n + p.weight, 0)]));
  const strain = (hex, made) => (near.get(hex) || []).reduce((n, { other, weight, text }) => n + shortBy(hex, other, made, now(other), text) * weight, 0) / (load.get(hex) || 1);
  // 남은 묶음: 밝기는 그대로 두고 대표색이나 강조색의 색조로. 이웃과 더 잘 구별되는 쪽, 비슷하면 대표색 쪽이다.
  for (const g of groups) {
    if (g === first || g === second) continue;
    const cost = (f, bias) => bias + g.rows.reduce((n, r) => n + (r.L < 0.62 && darkHome(f) !== f ? 0.5 : 0), 0) + g.rows.reduce((n, r) => n + strain(r.hex, keep(r, f).hex), 0) - (f.C > 0.04 && hueGap(g.h, f.h) < 32 ? 0.01 : 0);
    const f = cost(accentF, 0.003) < cost(mainF, 0) ? accentF : mainF;
    for (const r of g.rows) plan.set(r.hex, keep(r, f));
  }
  // 붙어 있는 두 색이 뭉개지면 덜 쓴 쪽의 밝기를 조금 옮긴다(학교 색 그대로인 것은 두고)
  for (let round = 0; round < 3; round++) {
    let moved = false;
    for (const p of pairs) {
      if (!shortBy(p.a, p.b, now(p.a), now(p.b), p.text)) continue;
      for (const one of [p.a, p.b].map((h) => plan.get(h)).filter((v) => v && !v.fixed).sort((a, b) => a.row.weight - b.row.weight)) {
        const hex = one.row.hex, { L, C } = lch(one.hex);
        let best = { cost: strain(hex, one.hex), hex: one.hex, family: one.family };
        for (const f of new Set([one.family, mainF, accentF])) for (const d of [0, 0.05, -0.05, 0.1, -0.1, 0.15, -0.15, 0.2, -0.2]) {
          const to = L + d;
          if ((to < 0.6 && darkHome(f) !== f) || to < 0.12 || to > 0.975 || (one.row.L < 0.4 && to > 0.5) || (one.row.L > 0.88 && to < 0.82)) continue;
          const made = tone(f, to, f === one.family ? C : Math.min(one.row.C, f.C)), cost = strain(hex, made) + Math.abs(d) * (d < 0 && one.row.L > 0.7 ? 0.06 : 0.02) + (f === one.family ? 0 : 0.002);
          if (cost < best.cost - 1e-9) best = { cost, hex: made, family: f };
        }
        if (best.hex !== one.hex) { one.hex = best.hex; one.family = best.family; moved = true; }
        if (!shortBy(p.a, p.b, now(p.a), now(p.b))) break;
      }
    }
    if (!moved) break;
  }
  // 글이 놓이는 바탕이 하양도 먹색도 잘 안 읽히는 어중간한 밝기면 읽히는 쪽으로 조금 옮긴다
  const stage = new Set(pairs.flatMap((p) => [p.a, p.b]));
  for (const v of plan.values()) {
    const { by, hex } = v.row, reads = (c) => Math.max(contrast(c, WHITE), contrast(c, INK)) >= 4.6;
    if (v.fixed || !stage.has(hex) || by.bg + by.fill <= 0 || reads(v.hex)) continue;
    const { L, C } = lch(v.hex);
    for (let d = 0.01; d < 0.12; d += 0.01) { const made = [-d, d].map((k) => tone(v.family, L + k, C)).find(reads); if (made) { v.hex = made; break; } }
  }
  for (const [hex, v] of plan) out.set(hex, v.hex);
  return clean(out);
}
const clean = (map) => { for (const [a, b] of map) if (a === b) map.delete(a); return map; };
/** 가장 넓은 밝은 바탕과 그와 거의 같은 색들을 종이색으로. 조금씩 다르던 만큼은 그대로 다르게 둔다. */
function toPaper(rows, paper, out) {
  const light = rows.filter((r) => r.L > 0.88 && r.by.bg && (isNeutral(r) || r.C < 0.045)).sort((a, b) => b.by.bg - a.by.bg)[0];
  if (!light) return;
  const p = lch(paper);
  out.set(light.hex, paper);
  for (const r of rows) {
    if (r === light || r.L < 0.88 || r.hex === WHITE || !isNeutral(r) || apart(r.hex, light.hex) > 0.05 || !(r.by.bg || r.by.fill)) continue;
    out.set(r.hex, hexOf(clamp(p.L + r.L - light.L, 0, 1), Math.max(0, p.C + r.C - light.C), p.C > 0.01 ? p.h : r.h));
  }
}

/** 항목마다 구별되는 색 n 개. 첫째는 대표색, 둘째는 강조색이고, 그다음은 두 색의 밝고 어두운 색에서 앞의 것들과 가장 다른 것을 고른다. on: 차트가 놓인 바탕색. */
export function seriesColors({ main, accent } = {}, n = 1, { on = WHITE } = {}) {
  const M = cleanColor(main, INK), A = cleanColor(accent, '') || M, base = cleanColor(on, WHITE), count = Math.max(0, Math.floor(Number(n) || 0));
  const families = [familyOf(M), familyOf(A)], dark = lch(base).L < 0.55;
  // 짙은 바탕에서는 더 또렷한 색만 쓴다. 그런 색이 모자라 서로 비슷해지면 조금씩 덜 또렷한 색까지 넓혀 고른다.
  const make = (least) => {
    const seen = (hex) => contrast(hex, WHITE) >= 1.25 && contrast(hex, base) >= least && apart(hex, base) >= 0.12 && apart(hex, WHITE) >= 0.12;
    const tones = [];
    for (const f of families) for (let L = 0.3; L <= 0.88; L += 0.04) { const hex = tone(f, L, f.C * (L > 0.75 ? 0.8 : 1)); if (seen(hex)) tones.push({ hex, off: muddy(f) && L < 0.6 ? 0.06 : 0 }); }
    const nearest = (hex) => (seen(hex) || !tones.length ? hex : tones.slice().sort((a, b) => apart(a.hex, hex) - apart(b.hex, hex))[0].hex);
    const out = [];
    while (out.length < count) {
      if (!out.length) { out.push(nearest(M)); continue; }
      if (out.length === 1 && apart(nearest(A), out[0]) >= 0.14) { out.push(nearest(A)); continue; }
      // 앞의 모든 색과 떨어지고, 바로 앞(마지막이면 처음과도: 원 차트에서 만난다)과는 더 떨어진 색
      const last = out.at(-1), end = out.length === count - 1;
      const score = ({ hex, off }) => Math.min(...out.map((c) => apart(c, hex)), 0.2) + 0.6 * Math.min(0.3, apart(hex, last), end ? apart(hex, out[0]) : 1) - off;
      out.push(tones.length ? tones.reduce((best, t) => (score(t) > score(best) + 1e-9 ? t : best)).hex : M);
    }
    return out;
  };
  let out = [];
  for (const least of dark ? [3.6, 2.8, 2, 1.4] : [1.25]) { out = make(least); if (new Set(out).size === out.length && out.every((c, i) => contrast(c, base) >= least && (!i || apart(c, out[i - 1]) >= 0.1))) break; }
  return out;
}

// ---------- 글꼴 ----------
/**
 * 그 장의 글상자 가운데 제목인 것들. 본문(글자 수로 본 가운데 크기)보다 뚜렷이 크고 짧은 글이다.
 * 쪽 번호와 모든 장의 짧은 글(foot)은 보지 않는다. 도형 안의 글은 본문의 크기를 셀 때만 보고, 장에 다른 글이 없을 때만 제목으로 친다.
 */
function titlesOf(slide) {
  const said = itemsOf(slide).filter((it) => it?.t === 'text' && !it.foot && String(it.text || '').trim()), plain = said.filter((it) => !shaped(it)), texts = plain.length ? plain : said, out = new Set();
  if (!texts.length) return out;
  const length = (it) => String(it.text).replace(/\s/g, '').length, sizes = said.slice().sort((a, b) => firstSize(a) - firstSize(b)), half = said.reduce((n, it) => n + length(it), 0) / 2;
  let passed = 0, body = firstSize(sizes[0]);
  for (const it of sizes) { passed += length(it); body = firstSize(it); if (passed >= half) break; }
  // "312" 같은 큰 숫자는 제목보다 더 크게 놓이기도 하므로, 가장 큰 글은 낱말이 든 글에서 찾는다
  const mine = sizes.filter((it) => texts.includes(it)), most = firstSize(mine.filter((it) => /[\uac00-\ud7a3A-Za-z]{2}/.test(it.text)).at(-1) || mine.at(-1)), small = firstSize(sizes[0]);
  for (const it of texts) {
    const n = length(it), size = firstSize(it), top = size >= most * 0.92;
    const bigger = size >= body * 1.3 && size >= most * 0.5 && n <= 60;
    // 글이 제목과 짧은 덧글뿐이면 가운데 크기가 제목의 크기다. 글상자가 하나뿐이면 크기와 길이만 본다.
    const alone = top && n <= 40 && (small <= most * 0.8 || (said.length <= 3 && size >= 5));
    if (bigger || alone) out.add(it);
  }
  return out;
}
/** 가장 많이 쓴 글꼴 { title, body } (글꼴의 id. 글이 없거나 가져온 글꼴이면 ''). 쪽 번호와 모든 장의 짧은 글은 세지 않는다. */
export function deckFonts(slides) {
  const title = new Map(), body = new Map(), add = (map, font, n) => map.set(font, (map.get(font) || 0) + n);
  for (const slide of listOf(slides)) {
    const titles = titlesOf(slide);
    for (const it of itemsOf(slide)) {
      if (it?.t === 'text') { const n = it.foot ? 0 : String(it.text || '').replace(/\s/g, '').length; if (n) add(titles.has(it) ? title : body, it.typeface ? '' : it.font || DEFAULT_FONT, titles.has(it) ? 1 : n); }
      else if (it?.t === 'table') { const n = it.cells.reduce((k, c) => k + (c?.text?.length || 0), 0); if (n) add(body, it.font || DEFAULT_FONT, n); }
    }
  }
  const most = (map) => [...map].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
  return { title: most(title), body: most(body) };
}
function refont(it, font) {
  if (!font) return it;
  if (it.t === 'link') {
    if (!it.label || (it.labelFont || DEFAULT_FONT) === font) return it;
    const { labelFont, ...rest } = it;
    return font === DEFAULT_FONT ? rest : { ...rest, labelFont: font };
  }
  if ((it.t !== 'text' && it.t !== 'table') || (it.font === font && !it.typeface)) return it;
  const { typeface, ...rest } = it;
  return { ...rest, font };
}

// ---------- 색 입히기 ----------
/** 조각 하나의 색을 to(옛 색) 로 바꾼다. 바뀐 것이 없으면 받은 그대로. */
function recolor(it, to) {
  const patch = {}, set = (key, hex) => { const made = to(hex); if (made !== hex) patch[key] = made; };
  if (it.t === 'text') {
    set('color', colorOf(it));
    if (it.bgc) set('bgc', it.bgc);
    if (it.lc) set('lc', it.lc);
    if (it.stroke) set('stroke', it.stroke);
    if (it.runs?.some((r) => r.c && to(r.c) !== r.c) || (it.runs && patch.color)) patch.runs = it.runs.map((r) => (r.c ? { ...r, c: to(r.c) } : r));
  } else if (it.t === 'shape') { set('color', colorOf(it)); if (it.lc) set('lc', it.lc); }
  else if (it.t === 'art') { if (artColorable(it.art)) set('color', colorOf(it)); }
  else if (it.t === 'math' || it.t === 'link') set('color', colorOf(it));
  else if (it.t === 'chart') {
    set('color', it.color || CHART_TEXT);
    const drawn = drawnColors(it), own = it.colors?.length > drawn.length ? it.colors : drawn, made = own.map(to);
    if (made.some((c, i) => c !== own[i])) patch.colors = made;
  } else if (it.t === 'table') {
    set('color', colorOf(it)); set('lc', cleanColor(it.lc, '#5a6376'));
    if (it.hr || it.hc || it.hbg) set('hbg', it.hbg || TABLE_HEAD);
    const cells = it.cells.map((c) => {
      const next = { ...c };
      let hit = false;
      for (const key of ['bgc', 'color']) if (c[key] && to(c[key]) !== c[key]) { next[key] = to(c[key]); hit = true; }
      if (c.runs?.some((r) => r.c && to(r.c) !== r.c)) { next.runs = c.runs.map((r) => (r.c ? { ...r, c: to(r.c) } : r)); hit = true; }
      return hit ? next : c;
    });
    if (cells.some((c, i) => c !== it.cells[i])) patch.cells = cells;
  }
  return Object.keys(patch).length ? { ...it, ...patch } : it;
}
/** 저장할 때와 같은 모양으로 맞춘다: 전체와 같아진 칸 · 구간의 색과 기본값은 적지 않는다. */
function settle(it) {
  if (it.t === 'text' && it.runs) {
    const { runs, ...rest } = it, made = cleanRuns(it.text, runs, it);
    return made.length ? { ...rest, runs: made } : rest;
  }
  if (it.t === 'chart' && it.color === CHART_TEXT) { const { color, ...rest } = it; return rest; }
  if (it.t !== 'table') return it;
  const { hbg, ...rest } = it, C = it.cols.length;
  const cells = it.cells.map((cell, at) => {
    const { color, runs, ...left } = cell, own = color && color !== it.color ? { color } : {};
    const made = runs ? cleanRuns(cell.text, runs, { bold: cell.bold ?? isHeadCell(it, Math.floor(at / C), at % C), italic: cell.italic, under: cell.under, color: own.color || it.color }) : [];
    return color || runs ? { ...left, ...own, ...(made.length ? { runs: made } : {}) } : cell;
  });
  return { ...rest, cells, ...(hbg && hbg !== TABLE_HEAD ? { hbg } : {}) };
}

/** 글이 편하게 읽히는 대비. 큰 글은 조금 낮아도 된다. */
const needOf = (size, bold) => (size >= 4 || (bold && size >= 3.2) ? 3 : 4.5);
/** 바꾸기 전에 읽히던 만큼 지금도 읽혀야 할 대비. 아주 또렷하던 큰 글은 조금 더 바라고, 전에도 흐리던 글은 전만큼만. */
const goalOf = (was, need) => (was >= need ? Math.max(need, Math.min(4.5, was * 0.6)) : was * 0.9);

/** 읽기 어려워진 글 색을 다시 고르는 이. kit: 학교 색 묶음(없으면 하양과 먹색에서만 고른다). */
function picker(kit) {
  const families = kit ? [familyOf(kit.main), familyOf(kit.accent)] : [];
  const pool = [{ hex: WHITE }, { hex: INK }, { hex: '#0b0d12', last: 0.3 }];
  families.forEach((f, i) => {
    pool.push({ hex: f.hex, f: i, own: true });
    for (const L of [0.96, 0.92, 0.87, 0.82, 0.76, 0.7, 0.64, 0.58, 0.5, 0.44, 0.38, 0.32, 0.26]) {
      const hex = tone(f, L), { h, C } = lch(hex);
      pool.push({ hex, f: i, last: (L < 0.6 && C > 0.05 && h > 45 && h < 120 ? 0.3 : 0) + (L > 0.55 && L < 0.8 ? 0.15 : 0) });       // 밤색 글은 되도록 고르지 않는다
    }
  });
  /**
   * was: 바꾸기 전 색 · wish: 바뀌려던 색 · unders: 밑의 색들 · goal: 바라는 대비 · need: 꼭 넘을 대비 · not: 피할 색(강조한 구간이 나머지 글과 같아지지 않게)
   * 색이 있던 글은 학교 색 그대로이거나 같은 색조의 옅은 색 · 짙은 색에서, 무채색이던 글은 하양과 먹색에서 먼저 고른다.
   */
  return (was, wish, unders, goal, need, not = '') => {
    const w = lch(wish), plain = isNeutral(lch(was)), low = (hex, list = unders) => Math.min(...list.map((u) => contrast(hex, u)));
    const home = plain || !families.length ? -1 : hueGap(families[0].h, w.h) <= hueGap(families[1].h, w.h) ? 0 : 1;
    const cost = (c) => apart(c.hex, wish) * 0.5 + (c.last || 0) + clamp(6 - low(c.hex), 0, 3) * 0.05
      + (plain ? (c.f === undefined ? 0 : 0.4) : c.f === undefined ? 0.2 : (c.f === home ? 0 : 0.12) - (c.own ? 0.08 : 0))
      + (not && apart(c.hex, not) < 0.1 ? 0.6 : 0);
    const choose = (list, least) => pool.filter((c) => low(c.hex, list) >= least * 1.01).sort((a, b) => cost(a) - cost(b))[0]?.hex;
    // 두 바탕에 걸친 글이라 모두에서 읽히는 색이 없으면, 양쪽에서 알아볼 만한 중간 색으로 한다. 끝만 조금 걸친 글은 가운데가 놓인 쪽에 맞춘다
    return choose(unders, goal) || choose(unders, need) || (unders.filter((u) => u !== unders[0]).length > unders.length * 0.3 && choose(unders, need <= 3 ? 2.2 : 3)) || choose(unders.slice(0, 1), goal) || choose(unders.slice(0, 1), need) || pool.slice().sort((a, b) => low(b.hex) - low(a.hex))[0].hex;
  };
}

/** 한 장의 색을 바꾸고 읽기 어려워진 글을 고친다. → { items, fixed } */
function dress(slide, bg, { to, kit, pick, aspect, settled }) {
  const before = itemsOf(slide), items = [], baseWas = baseOf(slide), base = baseWas && bg;
  let fixed = 0;
  const look = (list, start, i, x, y, least) => paintAt(start, list, i, x, y, aspect, least);
  /** 글 하나: 밑의 색이 [전, 지금] 짝으로 오고, 읽히면 받은 색을, 아니면 새 색을 준다. */
  const read = (was, now, spots, need, edge = null, not = '') => {
    const known = spots.filter(([a, b]) => a && b), seen = (hex, under, line) => Math.max(contrast(hex, under), line ? contrast(hex, line) : 0);
    if (settled(was)) return now;
    const goals = known.map(([a]) => goalOf(seen(was, a, edge?.[0]), need));
    if (known.some(([, b], k) => seen(now, b, edge?.[1]) < goals[k] - 0.005)) {
      fixed++;
      return pick(was, now, known.map(([, b]) => b), Math.max(need, ...goals), need, not);
    }
    // 사진 위의 글은 밑의 색을 모른다. 밝던 글은 밝게, 어둡던 글은 어둡게 둔다.
    if (known.length < spots.length && now !== was && Math.abs(lch(now).L - lch(was).L) > 0.09) {
      const from = lch(was), made = lch(now);
      const hex = hexOf(from.L, Math.min(made.C, Math.max(from.C, 0.05)), made.h);
      if (known.every(([, b], k) => contrast(hex, b) >= goals[k] - 0.005)) { fixed++; return hex; }
    }
    return now;
  };
  before.forEach((old, i) => {
    let it = old ? recolor(old, to) : old;
    if (!it) { items.push(it); return; }
    const pairs = (spots, least) => spots.map(([x, y]) => [look(before, baseWas, i, x, y, least), look(items, base, i, x, y, least)]);
    if (it.t === 'text' && String(it.text || '').trim()) {
      // 글을 담은 도형은 도형의 색을 먼저 정하고, 글은 그 색 위에서 읽히는지 본다
      if (kit && shaped(it)) {
        const spot = pairs([[it.x, it.y]], 0)[0], ringed = it.line > 0 && it.lc && spot[1] && apart(it.lc, spot[1]) > 0.1;
        if (!it.bgc) { if (it.lc && old.lc) it = stand(old, it, spot, 1.35, 'lc'); } else if (!ringed) it = stand(old, it, spot, Math.min(it.w, it.h / aspect) < 1.2 ? 1.7 : 1.12, 'bgc');
      }
      const need = needOf(it.size, it.bold), spots = old.bgc && !(shaped(it) && openShape(it.shape)) ? [[old.bgc, it.bgc]] : pairs(spotsOf(it, aspect), it.size * 0.55);
      const edge = old.stroke ? [old.stroke, it.stroke] : null, color = read(colorOf(old), colorOf(it), spots, need, edge);
      const runs = it.runs?.map((r, k) => { if (!r.c) return r; const c = read(old.runs[k].c, r.c, spots, needOf(it.size, r.b ?? it.bold), edge, color); return c === r.c ? r : { ...r, c }; });
      if (color !== colorOf(it) || runs?.some((r, k) => r !== it.runs[k])) it = { ...it, color, ...(runs ? { runs } : {}) };
      // 글 테두리가 글과 같아지면 글자가 뭉친다
      if (edge && contrast(it.stroke, it.color) < Math.min(2, contrast(old.stroke, colorOf(old)) * 0.9)) it = { ...it, stroke: contrast(it.color, WHITE) >= contrast(it.color, INK) ? WHITE : INK };
    } else if (it.t === 'math') {
      const color = read(colorOf(old), colorOf(it), pairs([[it.x, it.y]], 1), 3);
      if (color !== colorOf(it)) it = { ...it, color };
    } else if (it.t === 'table') {
      const spot = pairs([[it.x, it.y]], 1)[0];
      it = readTable(old, it, spot, read);
      if (kit && it.line > 0 && it.lc && old.lc) it = stand(old, it, spot, 1.35, 'lc');
    } else if (it.t === 'chart') {
      const [a, b] = pairs([[it.x, it.y]], 1)[0], color = read(old.color || CHART_TEXT, it.color || CHART_TEXT, [[a, b]], 4.5);
      if (color !== (it.color || CHART_TEXT)) it = { ...it, color };
      // 사진 위의 차트는 밑의 색을 모른다. 차트의 글이 밝으면 짙은 사진으로 보고 막대도 밝은 색에서 고른다.
      if (kit) { const colors = seriesColors(kit, drawnColors(it).length, { on: b || (lch(color).L > 0.75 ? INK : WHITE) }); if (colors.join() !== drawnColors(it).join() || (it.colors && it.colors.length !== colors.length)) it = { ...it, colors }; }
    } else if (it.t === 'link') {
      const color = colorOf(it), at = it.label && it.pts ? linkLabelAt(it, aspect) : null, spot = at && it.labelStyle === 'none' ? pairs([at], 1)[0] : [WHITE, WHITE];
      if (it.label) { const made = read(colorOf(old), color, [spot], needOf(linkLabelSize(it), true)); if (made !== color) it = { ...it, color: made }; }
      if (kit) it = stand(old, it, pairs([[it.x, it.y]], 1)[0], 2);
    } else if (kit && it.t === 'shape' && it.hollow && it.lc && old.lc) it = stand(old, it, pairs([[it.x, it.y]], 0)[0], 1.35, 'lc');
    else if (kit && ((it.t === 'art' && artColorable(it.art)) || (it.t === 'shape' && !it.hollow))) {
      const thin = it.t === 'art' || Math.min(it.w, it.h / aspect) < 1.2;
      const [a, b] = pairs([[it.x, it.y]], 0)[0], ringed = it.line > 0 && b && apart(it.lc || colorOf(it), b) > 0.1;
      if (!ringed) it = stand(old, it, [a, b], thin ? 1.7 : 1.12);
    }
    items.push(it === old ? old : settle(it));
  });
  /** 도형과 아이콘이 바탕에 묻히면 같은 색조에서 밝기를 벌린다. 글이 아니므로 다시 고른 수에는 넣지 않는다. */
  function stand(old, it, [a, b], least, key = 'color') {
    const was = key === 'color' ? colorOf(old) : old[key], now = key === 'color' ? colorOf(it) : it[key];
    if (!a || !b || contrast(was, a) < least * 1.05 && apart(was, a) < 0.1) return it;
    const ok = (hex) => apart(hex, b) >= Math.min(0.09, apart(was, a) * 0.6) && (contrast(hex, b) >= Math.min(least, contrast(was, a) * 0.8) || (least < 1.3 && apart(hex, b) >= 0.11));
    if (ok(now)) return it;
    const n = lch(now), family = familyOf(now), away = n.L >= lch(b).L ? 1 : -1;
    for (const dir of [away, -away]) for (let d = 0.04; d <= 0.6; d += 0.04) {
      const L = n.L + dir * d;
      if (L < 0.1 || L > 0.98) break;
      const hex = tone(family, L, n.C);
      if (ok(hex)) return { ...it, [key]: hex };
    }
    return it;
  }
  return { items, fixed };
}
/** 표: 칸마다 바탕이 다를 수 있다. 먼저 표 전체의 글 색을 보고, 그 색이 맞지 않는 칸만 따로 고친다. */
function readTable(old, it, [a, b], read) {
  const C = it.cols.length, owners = tableOwners(it), out = { ...it, cells: it.cells.slice() };
  const own = (t, at, plain) => cellFill(t, at) || plain;
  const plain = it.cells.findIndex((c, at) => owners[at] === at && c.text && !c.color && !cellFill(it, at) && !cellFill(old, at));
  let hit = false;
  if (plain >= 0) { const made = read(colorOf(old), colorOf(it), [[a, b]], needOf(it.size, false)); if (made !== colorOf(it)) { out.color = made; hit = true; } }
  it.cells.forEach((cell, at) => {
    if (owners[at] !== at || !cell.text) return;
    const was = old.cells[at], under = [own(old, at, a), own(it, at, b)], need = needOf(it.size * (cell.z || 1), cell.bold ?? isHeadCell(it, Math.floor(at / C), at % C));
    if (at === plain) under[1] = b;
    const base = cell.color || colorOf(out), color = read(was.color || colorOf(old), base, [under], need);
    const runs = cell.runs?.map((r, k) => { if (!r.c) return r; const c = read(was.runs[k].c, r.c, [under], need, null, color); return c === r.c ? r : { ...r, c }; });
    if (color === base && !runs?.some((r, k) => r !== cell.runs[k])) return;
    out.cells[at] = { ...cell, ...(color !== base ? { color } : {}), ...(runs ? { runs } : {}) };
    hit = true;
  });
  return hit ? out : it;
}

/**
 * 모든 장의 색과 글꼴을 한 번에 바꾼다.
 * - colors { main, accent, paper? }: matchColors 로 짝짓고, 차트에는 구별되는 색을 주고, 읽기 어려워진 글 색을 다시 고른다. map 도 함께 주면 그 색은 map 을 따른다.
 * - map(Map 또는 { 옛 색: 새 색 }) 만 주면 적힌 색만 바꾼다. 바탕이 바뀌어 읽기 어려워진 다른 글은 하양이나 먹색으로 고치되, 직접 고른 글 색은 그대로 둔다. fix: false 면 고치지 않는다.
 * - titleFont · bodyFont: 글꼴의 id. 비었거나 모르는 글꼴이면 그대로 둔다. 표와 연결선 위의 글은 본문이다.
 * → { slides(바뀌지 않은 장은 같은 객체), changed(바뀐 장 수), fixed(다시 고른 글 색 수) }
 */
export function restyleDeck(slides, { map = null, colors = null, titleFont = '', bodyFont = '', fix = true, aspect = settings().aspect } = {}) {
  const list = listOf(slides), known = new Set(fontList().map((f) => f.id)), fonts = { title: known.has(titleFont) ? titleFont : '', body: known.has(bodyFont) ? bodyFont : '' };
  const main = cleanColor(colors?.main, ''), kit = main ? { main, accent: cleanColor(colors.accent, '') || main } : null;
  const wanted = new Map(colors ? matchColors(list, colors, { aspect }) : []), asked = new Set();
  const worn = kit ? wornSlides(list.filter((s) => s && typeof s === 'object'), kit.main, kit.accent, cleanColor(colors.paper, ''), aspect) : new Set(), calm = worn.size ? new Map(matchColors(list, { paper: colors.paper }, { aspect })) : null;
  for (const [from, into] of map instanceof Map ? map : Object.entries(map || {})) {
    const a = cleanColor(from, ''), b = cleanColor(into, '');
    if (a && b) { wanted.set(a, b); calm?.set(a, b); asked.add(a); }
  }
  const paint = wanted.size > 0 || !!kit, pick = picker(kit);
  const settled = (hex) => !fix || (!colors && asked.has(hex));
  let changed = 0, fixed = 0;
  const next = list.map((slide) => {
    if (!slide || typeof slide !== 'object') return slide;
    let items = itemsOf(slide), bg = slide.bg;
    if (paint) {
      const map = worn.has(slide) ? calm : wanted, to = (hex) => map.get(hex) || hex;
      const was = bgOf(slide), now = to(was);
      if (now !== was) bg = now;
      const made = dress(slide, now, { to, kit, pick, aspect, settled });
      items = made.items; fixed += made.fixed;
    }
    if (fonts.title || fonts.body) {
      const titles = titlesOf(slide), old = itemsOf(slide);
      items = items.map((it, i) => (it ? refont(it, titles.has(old[i]) ? fonts.title : fonts.body) : it));
    }
    const old = itemsOf(slide);
    if (bg === slide.bg && items.every((it, i) => it === old[i])) return slide;
    changed++;
    return { ...slide, ...(bg !== slide.bg ? { bg } : {}), items: items.every((it, i) => it === old[i]) ? slide.items : items };
  });
  return { slides: next, changed, fixed };
}
