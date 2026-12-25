// 맞춤선: 끌거나 크기를 바꿀 때 다른 조각 · 장의 가장자리와 가운데, 같은 간격에 붙는 자리를 찾는다.
// DOM 을 모르는 계산만 둔다. 상자 { l, r, t, b } 와 거리는 모두 장의 너비 · 높이를 100 으로 본 값이다.
// 붙는 거리(tol)는 부르는 쪽이 "지금" 화면의 크기로 SNAP_PX 를 바꿔 넘긴다: 장을 확대하면 같은 6px 가 더 작은 거리가 된다.
import { handleAxes } from './resize.js';

/** 붙는 거리(화면 픽셀). */
export const SNAP_PX = 6;
/** 지금 화면에 놓인 장의 크기에서 px 만큼이 몇 % 인지: { x, y }. */
export const snapReach = (rect, px = SNAP_PX) => ({ x: px / (rect.width || 1) * 100, y: px / (rect.height || 1) * 100 });

/** 돌린 조각을 감싸는 상자. (x, y): 가운데(%), w · h: 돌리기 전 크기(px), rect: 장의 크기(px). */
export function visualBox({ x, y, w, h, rot = 0 }, rect) {
  const a = rot * Math.PI / 180, cos = Math.abs(Math.cos(a)), sin = Math.abs(Math.sin(a));
  const hw = (w * cos + h * sin) / 2 / rect.width * 100, hh = (w * sin + h * cos) / 2 / rect.height * 100;
  return { l: x - hw, r: x + hw, t: y - hh, b: y + hh };
}
/** 여러 상자를 감싸는 상자(없으면 null). */
export const unionBox = (boxes) => (boxes.length ? {
  l: Math.min(...boxes.map((q) => q.l)), r: Math.max(...boxes.map((q) => q.r)), t: Math.min(...boxes.map((q) => q.t)), b: Math.max(...boxes.map((q) => q.b)),
} : null);
export const shiftBox = (q, dx, dy) => ({ l: q.l + dx, r: q.r + dx, t: q.t + dy, b: q.b + dy });

// 한 방향에서 본 상자: lo · mid · hi 는 그 방향의 처음 · 가운데 · 끝, from · to 는 가로지르는 방향의 범위.
const along = (q, axis) => (axis === 'x'
  ? { lo: q.l, mid: (q.l + q.r) / 2, hi: q.r, from: q.t, to: q.b }
  : { lo: q.t, mid: (q.t + q.b) / 2, hi: q.b, from: q.l, to: q.r });
const beside = (a, b) => Math.min(a.to, b.to) - Math.max(a.from, b.from) > 0.01;      // 같은 줄(칸)에 있는가
const GAP_MIN = 0.1;                                                                   // 이보다 좁은 틈은 맞닿은 것으로 본다

/**
 * 끌기를 시작할 때 한 번: 맞춰 볼 상자들에서 방향마다 쓸 것을 미리 셈한다(움직일 때마다 화면을 다시 재지 않게).
 * pairs: 같은 줄에서 바로 옆에 있는 두 조각과 그 사이의 틈.
 */
export function guideField(boxes) {
  const side = (axis) => {
    const list = boxes.map((q) => along(q, axis)), pairs = [], seen = new Set();
    const keep = (i, j) => {
      const gap = list[j].lo - list[i].hi, key = `${i}:${j}`;
      if (gap < GAP_MIN || seen.has(key)) return;
      seen.add(key);
      pairs.push({ a: list[i], b: list[j], gap });
    };
    list.forEach((q, i) => {
      let next = -1, prev = -1;
      for (let j = 0; j < list.length; j++) {
        if (j === i || !beside(q, list[j])) continue;
        if (list[j].lo >= q.hi && (next < 0 || list[j].lo < list[next].lo)) next = j;
        if (list[j].hi <= q.lo && (prev < 0 || list[j].hi > list[prev].hi)) prev = j;
      }
      if (next >= 0) keep(i, next);
      if (prev >= 0) keep(prev, i);
    });
    return { list, pairs };
  };
  return { x: side('x'), y: side('y') };
}

// 움직이는 상자 q 의 바로 앞 · 바로 뒤 조각(가운데를 기준으로 본다: 조금 겹쳐도 이웃이다)
function neighbours(q, list) {
  let before = null, after = null;
  for (const k of list) {
    if (!beside(q, k)) continue;
    if (k.hi <= q.mid && (!before || k.hi > before.hi)) before = k;
    if (k.lo >= q.mid && (!after || k.lo < after.lo)) after = k;
  }
  return { before, after };
}

// 후보 가운데 하나를 고른다: 가장 가까운 것. 거의 같으면(6px 가운데 0.25px) 장 가운데 → 장 가장자리 → 조각 → 간격 차례.
// 방금 붙어 있던 자리(hold)는 새 자리가 확실히 더 가까울 때만 놓는다(두 자리 사이에서 떨리지 않게).
function choose(found, tol, hold) {
  const near = found.filter((c) => Math.abs(c.d) <= tol);
  if (!near.length) return null;
  const least = Math.min(...near.map((c) => Math.abs(c.d)));
  const kept = hold && near.find((c) => c.part === hold.part && Math.abs(c.at - hold.at) < 1e-6 && Math.abs(c.d) <= least + tol / 4);
  if (kept) return kept;
  return near.filter((c) => Math.abs(c.d) <= least + tol / 24).sort((a, b) => a.rank - b.rank || Math.abs(a.d) - Math.abs(b.d))[0];
}

/**
 * 옮기기: 상자가 box 자리에 왔을 때 더 밀어 줄 거리 { dx, dy, hold }. 붙을 곳이 없으면 0.
 * hold: 바로 앞에서 돌려받은 것을 그대로 넘기면 붙은 자리가 흔들리지 않는다.
 */
export function snapMove(box, field, tol, hold = null) {
  const one = (axis) => {
    const q = along(box, axis), { list, pairs } = field[axis], size = q.hi - q.lo, found = [];
    const put = (part, at, rank) => found.push({ part, at, d: at - q[part], rank });
    put('mid', 50, 0); put('lo', 0, 1); put('hi', 100, 1);
    for (const k of list) {
      put('mid', k.mid, 2);
      put('lo', k.lo, 2); put('lo', k.hi, 2); put('hi', k.lo, 2); put('hi', k.hi, 2);
    }
    const { before, after } = neighbours(q, list);
    if (before && after && after.lo - before.hi - size > GAP_MIN * 2) put('mid', (before.hi + after.lo) / 2, 3);
    for (const { a, b, gap } of pairs) {
      if (b === before && beside(q, a)) put('lo', b.hi + gap, 3);
      if (a === after && beside(q, b)) put('hi', a.lo - gap, 3);
    }
    return choose(found, tol[axis], hold?.[axis]);
  };
  const x = one('x'), y = one('y');
  return { dx: x?.d || 0, dy: y?.d || 0, hold: { x, y } };
}

/**
 * 크기 바꾸기에서 상자가 어떻게 되는지(한도와 반올림은 빼고): 끈 거리(px) → 감싸는 상자(%).
 * g: { x, y(가운데 %), w, h(px), rot, handle, proportional, centered, fixedHeight(글에 맞춰 높이가 정해지는 글상자) }
 */
function resizedBox(g, rect, dx, dy) {
  const { x, y } = handleAxes(g.handle), a = (g.rot || 0) * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a), m = g.centered ? 2 : 1;
  const lx = dx * cos + dy * sin, ly = -dx * sin + dy * cos;
  let w = g.w + x * lx * m, h = g.fixedHeight ? g.h : g.h + y * ly * m;
  if (g.proportional) {
    const k = 1 + m * (x * g.w * lx + y * g.h * ly) / (x * x * g.w * g.w + y * y * g.h * g.h);
    w = g.w * k; h = g.h * k;
  }
  if (!(w > 1 && h > 1)) return null;
  const ox = g.centered ? 0 : x * (w - g.w) / 2, oy = g.centered ? 0 : y * (h - g.h) / 2;
  return visualBox({ x: g.x + (ox * cos - oy * sin) / rect.width * 100, y: g.y + (ox * sin + oy * cos) / rect.height * 100, w, h, rot: g.rot }, rect);
}

/**
 * 크기 바꾸기: 잡은 쪽 변이 붙을 자리가 되도록 고친 끈 거리(px) { dx, dy, hold }.
 * 기울인 조각은 눈에 보이는 상자의 변으로 견준다. 비율을 지키거나 기울어 있으면 두 방향을 따로 맞출 수 없어 더 가까운 쪽 하나에만 붙는다.
 */
export function snapResize(g, rect, dx, dy, field, tol, hold = null) {
  const none = { dx, dy, hold: null }, raw = resizedBox(g, rect, dx, dy);
  if (!raw) return none;
  const own = handleAxes(g.handle), ax = own.x, ay = g.fixedHeight && !g.proportional ? 0 : own.y;
  const a = (g.rot || 0) * Math.PI / 180;
  const way = { x: ax * Math.cos(a) - ay * Math.sin(a), y: ax * Math.sin(a) + ay * Math.cos(a) };      // 잡은 쪽이 화면에서 향하는 곳
  const square = Math.abs(Math.sin(2 * a)) < 1e-6, free = square && !g.proportional;
  const edge = (axis) => (way[axis] > 0 ? 'hi' : 'lo');
  const pickOne = (axis) => {
    if (Math.abs(way[axis]) < 0.02) return null;
    const q = along(raw, axis), part = edge(axis), { list, pairs } = field[axis], found = [];
    const put = (at, rank) => found.push({ part, at, d: at - q[part], rank });
    put(50, 0); put(0, 1); put(100, 1);
    for (const k of list) { put(k.lo, 2); put(k.hi, 2); put(k.mid, 2); }
    const { before, after } = neighbours(q, list);
    for (const { a: p, b: n, gap } of pairs) {
      if (part === 'lo' && n === before && beside(q, p)) put(n.hi + gap, 3);
      if (part === 'hi' && p === after && beside(q, n)) put(p.lo - gap, 3);
    }
    if (!g.centered && before && after) {
      const other = part === 'hi' ? q.lo - before.hi : after.lo - q.hi;
      if (other > GAP_MIN) put(part === 'hi' ? after.lo - other : before.hi + other, 3);
    }
    return choose(found, tol[axis], hold?.[axis]);
  };
  let want = { x: pickOne('x'), y: pickOne('y') };
  if (!free && want.x && want.y) want = Math.abs(want.x.d) / tol.x <= Math.abs(want.y.d) / tol.y ? { x: want.x, y: null } : { x: null, y: want.y };
  let to = { x: dx, y: dy };
  const kept = { x: null, y: null };
  for (const axis of ['x', 'y']) {
    const c = want[axis];
    if (!c) continue;
    // 변의 자리는 끈 거리에 곧게 비례한다: 두 번 재어 기울기를 구하고 한 번에 간다.
    const at = (v) => { const q = resizedBox(g, rect, axis === 'x' ? v : to.x, axis === 'y' ? v : to.y); return q ? along(q, axis)[c.part] : NaN; };
    const v0 = to[axis], f0 = at(v0), slope = at(v0 + 1) - f0;
    if (!(Math.abs(slope) > 1e-4)) continue;
    const v = v0 + (c.at - f0) / slope;
    if (!(Math.abs(at(v) - c.at) < tol[axis] / 60)) continue;
    to = { ...to, [axis]: v };
    kept[axis] = c;
  }
  return { dx: to.x, dy: to.y, hold: kept };
}

/**
 * 다 옮긴 상자(box)에 그릴 것: 맞은 선들과 같은 간격 표시.
 * lines: [{ axis: 'x'(세로선) · 'y'(가로선), at, from, to, page('center' · 'edge' · '') }] · gaps: [{ axis, from, to, at }]
 * edges: 크기를 바꾸는 중이면 { x: 'lo' | 'hi' | null, y: … }(그 변만 본다). reach: 맞은 것으로 볼 차이 { x, y }.
 */
export function guideMarks(box, field, reach, edges = null) {
  const lines = [], gaps = [];
  for (const axis of ['x', 'y']) {
    const q = along(box, axis), cross = along(box, axis === 'x' ? 'y' : 'x'), near = reach[axis], { list, pairs } = field[axis];
    const parts = edges ? (edges[axis] ? [edges[axis]] : []) : ['lo', 'mid', 'hi'];
    for (const part of parts) {
      const v = q[part], same = (at) => Math.abs(at - v) <= near;
      const page = same(50) && (edges || part === 'mid') ? 'center' : (same(0) && part !== 'mid') || (same(100) && part !== 'mid') ? 'edge' : '';
      const hit = list.filter((k) => (edges ? same(k.lo) || same(k.hi) || same(k.mid) : part === 'mid' ? same(k.mid) : same(k.lo) || same(k.hi)));
      if (!page && !hit.length) continue;
      // 선은 맞은 상대의 자리에 긋는다(움직이는 쪽은 반올림만큼 어긋나 있을 수 있다).
      const at = page === 'center' ? 50 : page ? Math.round(v / 100) * 100 : hit.flatMap((k) => [k.lo, k.mid, k.hi]).reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));
      if (lines.some((l) => l.axis === axis && Math.abs(l.at - at) <= near)) continue;
      lines.push({ axis, at, page, from: page ? 0 : Math.min(cross.lo, ...hit.map((k) => k.from)), to: page ? 100 : Math.max(cross.hi, ...hit.map((k) => k.to)) });
    }
    if (!parts.length) continue;
    const { before, after } = neighbours(q, list);
    const mark = (a, b) => {
      const at = (Math.max(a.from, b.from) + Math.min(a.to, b.to)) / 2;
      if (!gaps.some((g) => g.axis === axis && Math.abs(g.from - a.hi) < 1e-6 && Math.abs(g.to - b.lo) < 1e-6)) gaps.push({ axis, from: a.hi, to: b.lo, at });
    };
    const left = before ? q.lo - before.hi : 0, right = after ? after.lo - q.hi : 0;
    if (left > GAP_MIN && right > GAP_MIN && Math.abs(left - right) <= near * 2) { mark(before, q); mark(q, after); }
    for (const { a, b, gap } of pairs) {
      if (b === before && left > GAP_MIN && Math.abs(gap - left) <= near && beside(q, a)) { mark(a, b); mark(b, q); }
      if (a === after && right > GAP_MIN && Math.abs(gap - right) <= near && beside(q, b)) { mark(q, a); mark(a, b); }
    }
  }
  return { lines, gaps };
}
