// 새 기본 틀 가운데 밤과 저녁의 두 벌: 밤하늘 궤도(orbit) · 해 질 녘(dusk).
import { sheet, family, SERIF } from './kit.js';

// ---------- 밤하늘 궤도 ----------
// 여덟 쪽이 같은 하늘을 본다. 오른쪽 아래 장 밖의 한 점에서 궤도가 퍼져 나가고, 토성이 쪽마다 자리를 옮긴다.
const NIGHT_SKY = '#1C1033', VIOLET = '#38206B', PEACH = '#FFB38A', LILAC = '#D9C8FF', PINK = '#FF6F91';

/** 가운데가 장 밖(오른쪽 아래)에 있는 큰 동그라미의 왼쪽 위 4분의 1. more 에 hollow 를 주면 궤도 선이 된다(곧은 변은 장 밖에 있다). */
const orbit = (s, cx, cy, r, color, more = {}) => { const side = r / 0.96; return s.shape('quarter', cx - side * 0.98, cy - side * 0.98, side, side, color, { fx: true, ...more }); };
const orbitLine = (s, cx, cy, r, color, line = 0.4, more = {}) => orbit(s, cx, cy, r, color, { hollow: true, line, lc: color, ...more });
/** 고리를 두른 행성: 고리는 아래쪽 반만 앞으로 지나간다(위쪽 반은 같은 색의 반원으로 다시 덮는다). */
function saturn(s, cx, cy, r, color, ring, { tilt = -18, line = r * 0.16, wide = 2.25, flat = 0.3 } = {}) {
  const w = r * 2 * wide, t = (tilt * Math.PI) / 180, side = (r * 0.997) / 0.96, thick = Math.min(4, Math.max(0.4, line));
  s.dot(cx, cy, r * 2, color);
  s.shape('circle', cx - w / 2, cy - (w * flat) / 2, w, w * flat, ring, { hollow: true, line: thick, lc: ring, rot: tilt });
  for (const k of [-1, 1]) {
    const dx = k * (side * 0.48 - 0.12), dy = -side * 0.48, x = cx + dx * Math.cos(t) - dy * Math.sin(t), y = cy + dx * Math.sin(t) + dy * Math.cos(t);
    s.shape('quarter', x - side / 2, y - side / 2, side, side, color, { rot: tilt, ...(k < 0 ? { fx: true } : {}) });
  }
  // 두 조각이 맞닿은 금으로 고리가 비치지 않게 덮는다
  s.dot(cx + 0.6 * r * Math.sin(t), cy - 0.6 * r * Math.cos(t), r * 0.6, color);
  return s;
}

function orbitCover(a) {
  const s = sheet(a), { H } = s, m = 7, cx = 104, cy = H + 4;
  const reach = s.pick(H * 1.26, Math.min(128, H * 1.02), 132);
  [1, 0.79, 0.59, 0.4].forEach((k, i) => orbit(s, cx, cy, reach * k, mix(NIGHT_SKY, VIOLET, 1 - 0.58 ** (i + 1))));
  // 토성은 궤도 선 위에 놓고, 작은 위성 하나가 같은 선을 따라온다
  const [px, py, r] = s.pick([80, 24.5, 13.5], [77, H * 0.68, 16], [62, 124, 26]), way = Math.hypot(cx - px, cy - py), turn = s.pick(12, 12, 12) * Math.PI / 180;
  orbitLine(s, cx, cy, way, LILAC, 0.4, { op: 70 });
  s.dot(cx - way * Math.cos(turn), cy - way * Math.sin(turn), s.pick(2.6, 3.6, 5), PINK);
  saturn(s, px, py, r, PEACH, PINK, { wide: s.pick(2.2, 2, 2.1) });
  let y = s.text('토성을\n만난 밤', m, s.pick(5.4, 7, 10), s.pick(56, 86), s.pick(13.2, H < 115 ? 20 : 25, 24), { bold: true, color: LILAC, lh: 1.08 });
  y = s.text('별과 행성 관측 발표', m + 0.4, y + s.pick(1.2, 3, 4), 60, s.pick(3.6, 4.6, 5.6), { color: PEACH, bold: true });
  const size = s.pick(3, 3.4, 4);
  s.text('2027년 10월 8일 금요일 저녁\n5학년 2반 별 보기 모둠', m + 0.4, s.pick(H - 4.6 - size * 2.9, H - 7 - size * 2.9, y + 3), 56, size, { color: LILAC, lh: 1.45 });
  return s.items;
}

function orbitThree(a) {
  const s = sheet(a), { H } = s, m = 7, cx = 103, cy = H + 3, roomy = H >= 115, by = (wide, square, tallish, long) => s.pick(wide, roomy ? tallish : square, long);
  const R = by([71, 50, 31], [80, 56, 34], [86, 61, 38], [120, 84, 49]);
  orbit(s, cx, cy, R[0], PEACH); orbit(s, cx, cy, R[1], VIOLET); orbit(s, cx, cy, R[2], NIGHT_SKY);
  const at = (r, deg) => [cx - r * Math.cos(deg * Math.PI / 180), cy - r * Math.sin(deg * Math.PI / 180)];
  const name = by(5.2, 6, 6.8, 8), note = by(3, 3.1, 3.3, 4), left = by(79, 79, 76.5, 70);
  const label = (x, y, title, text, color, w) => { const e = s.text(title, x, y, w, name, { bold: true, color, lh: 1.15 }); s.text(text, x, e + 0.4, w, note, { color, lh: 1.35 }); };
  const [vx, vy] = at(R[0], by(20, 23, 28, 50)), vd = by(4.4, 5, 6, 7); s.dot(vx, vy, vd, PINK);
  label(vx + vd, vy - name * 0.55, '직녀성', '약 25광년', NIGHT_SKY, by(17, 20, 24, 30));
  const [sx, sy] = at(R[1], by(47, 48, 52, 51)); saturn(s, sx, sy, by(4.2, 4.8, 4.6, 8), LILAC, PINK, { line: by(0.8, 0.9, 1, 1.4), wide: 2 });
  label(s.pick(left, left, sx + 18), sy - name * 0.8, '토성', '약 12억 km', LILAC, by(16, 16, 18, 24));
  const [ox, oy] = at(R[2], by(53, 56, 58, 62)), od = by(6.4, 7, 9, 13); s.dot(ox, oy, od, PEACH);
  label(left, oy + od * 0.86, '달', '약 38만 km', LILAC, by(16, 16, 18, 24));
  const y = s.text('먼 별에서\n가까운\n달까지', m, s.pick(6, 7, 10), s.pick(38, 80), by(8.6, 11, 15, 15), { bold: true, color: NIGHT_SKY, lh: 1.1 });
  const size = by(3, 3.2, 3.4, 4);
  s.text('멀리 있을수록\n바깥에 놓았어요', m, s.pick(H - 6 - size * 2.8, y + 2.2), s.pick(26, 27, 34), size, { color: NIGHT_SKY, lh: 1.4 });
  return s.items;
}

const NO_LINE = { bt: 0, br: 0, bb: 0, bl: 0 };
function orbitTable(a) {
  const s = sheet(a), { H } = s, m = 7;
  saturn(s, s.pick(88, 91, 70), s.pick(10, 13, 73), s.pick(8.6, 8.6, 16), PEACH, PINK, { wide: 2.1 });
  const y = s.text(s.pick('망원경으로 보니\n토성에 고리가 있었다', '망원경으로\n보니 토성에\n고리가 있었다'), m, s.pick(6, 7, 10), s.pick(62, 86), s.pick(6.6, H < 115 ? 10.8 : 12, 13), { bold: true, color: LILAC, lh: 1.12 });
  const size = s.pick(3.5, 4, 3.9), pad = size * 0.5, top = s.pick(y + 2, y + 3, 94), low = H - s.pick(6, 7, 10);
  const lines = [['', '눈으로 볼 때', '망원경으로 볼 때'], ['달', '반달보다 통통해요', '구덩이가 보여요'], ['토성', '노란 점이에요', '고리가 또렷해요'], ['직녀성', '하얀 점이에요', '여전히 점이에요']];
  const looks = {};
  lines.forEach((line, r) => line.forEach((_, c) => { looks[`${r}:${c}`] = { ...NO_LINE, ...(r === 0 ? { color: PEACH, valign: 'bottom', z: 0.86 } : {}), ...(r && !c ? { bold: true, ...(s.mode === 'wide' ? {} : { z: 1.15 }) } : {}), ...(r === 2 ? { bgc: PEACH, color: NIGHT_SKY, bold: true } : {}) }; }));
  // 토성의 줄은 장을 가로지르는 띠로 깔고, 글은 제목의 왼쪽 선에 맞춘다
  s.rect(-1, top + (low - top) * 0.5 - 0.5, 102, (low - top) / 4 + 1, PEACH);
  s.table(lines, m - pad, top, 87 + pad, low - top, { cols: s.pick([20, 32, 34], [17, 35, 34]), size, color: LILAC, lc: VIOLET, align: 'l', line: 0.3, looks });
  return s.items;
}

function orbitAsk(a) {
  const s = sheet(a), { H } = s, m = 7;
  const [px, py, r] = s.pick([90, 33, 22], [82, H * 0.77, 28], [75, 128, 40]);
  saturn(s, px, py, r, VIOLET, PINK, { line: s.pick(3.2, 3.2, 4), wide: s.pick(2, 1.9, 1.75) });
  const y = s.text('고리는 왜\n떨어지지\n않을까?', m, s.pick(6, 7, 10), s.pick(56, 86), s.pick(10, H < 110 ? 14.4 : 18, 20), { bold: true, color: NIGHT_SKY, lh: 1.1 });
  const size = s.pick(3, 3.4, 4.4);
  s.text('11월 5일 관측까지\n모둠마다 답을 찾아 와요', m + 0.4, s.pick(H - 6 - size * 2.9, y + 2, y + 4), 50, size, { color: NIGHT_SKY, lh: 1.45 });
  return s.items;
}

/** 반달보다 조금 통통한 달: 어두운 동그라미 위에 오른쪽 반과 가운데 볼록한 부분을 얹는다. */
function moon(s, cx, cy, d, light, dark) {
  const r = d / 2, side = r / 0.96;
  s.dot(cx, cy, d, dark);
  s.shape('quarter', cx - side * 0.05, cy - side * 0.95, side, side, light);
  s.shape('quarter', cx - side * 0.05, cy - side * 0.05, side, side, light, { fy: true });
  return s.shape('circle', cx - r * 0.42, cy - r * 0.985, r * 0.84, r * 1.97, light);
}

function orbitSky(a) {
  const s = sheet(a), { H } = s, m = 7, roomy = H >= 115, land = H - s.pick(9.6, 15, 24);
  const top = s.pick(6, 7, 10), title = s.pick(8.2, roomy ? 16 : 13, 17), low = top + title * 2.2;
  // 높이는 실제 고도(토성 18도, 달 31도, 직녀성 65도)에 맞춘다
  const step = (land - s.pick(top + 6, low + (roomy ? 7 : 5), low + 12)) / 65, at = (deg) => land - deg * step;
  const [sx, mx, vx] = s.pick([17, 53, 81], [17, 54, 81], [19, 59, 82]);
  // 토성과 달이 함께 지나는 길: 지평선에서 떠서 달 자리에서 가장 높다
  const wide = (mx - sx) / Math.sqrt(1 - (18 / 31) ** 2), high = 31 * step;
  s.shape('circle', mx - wide, land - high, wide * 2, high * 2, mix(NIGHT_SKY, VIOLET, 0.8));
  s.shape('circle', mx - wide, land - high, wide * 2, high * 2, LILAC, { hollow: true, line: 0.4, lc: LILAC, op: 70 });
  [[93, 40], [66, 58], [95, 80], [5, 42], [36, 50]].forEach(([x, deg], i) => { if (s.mode !== 'wide' || i < 3) s.shape('spark', x, at(deg), 2.2, 2.2, LILAC); });
  ridge(s, -20, land, 140, mix(NIGHT_SKY, '#000000', 0.45));
  saturn(s, sx, at(18), s.pick(4, 5, 6.4), PEACH, PINK, { wide: 2 });
  moon(s, mx, at(31), s.pick(8, 10, 13), PEACH, VIOLET);
  s.shape('spark', vx - s.pick(3.4, 4.6, 6), at(65) - s.pick(3.4, 4.6, 6), s.pick(6.8, 9.2, 12), s.pick(6.8, 9.2, 12), LILAC);
  s.text('저녁 8시에\n올려다보니', m, top, s.pick(56, 86), title, { bold: true, color: LILAC, lh: 1.1 });
  const name = s.pick(4.2, 5, 6.4), note = s.pick(3, 3.4, 4.2);
  const label = (x, y, head, text) => { const e = s.text(head, x - 15, y, 30, name, { bold: true, color: PEACH, align: 'c', lh: 1.15 }); s.text(text, x - 15, e + 0.2, 30, note, { color: LILAC, align: 'c' }); };
  label(mx, at(31) + s.pick(4.6, 6, 8), '달', '중간 높이');
  label(vx, at(65) + s.pick(4, 5.4, 7), '직녀성', '아주 높이');
  const sideX = sx + s.pick(9.4, 11.6, 14.6);
  s.text('토성', sideX, at(18) + s.pick(-2, -2, -2), 20, name, { bold: true, color: PEACH, lh: 1.15 });
  s.text('낮게', sideX, at(18) + s.pick(-2, -2, -2) + name * 1.15 + 0.2, 20, note, { color: LILAC });
  const wind = s.pick(4, 5, 7);
  [['동쪽', sx], ['남쪽', mx], ['서쪽', vx]].forEach(([text, x]) => s.text(text, x - 10, land + (H - land) * 0.54 - wind * 0.65 + (x === mx ? 0 : s.pick(0.6, 1, 1)), 20, wind, { bold: true, color: LILAC, align: 'c' }));
  return s.items;
}

/** 앞에서 본 주먹: 손가락 네 개가 보이는 둥근 네모와 그 앞을 덮는 엄지 */
function fist(s, x, y, w, h, color, gap) {
  s.tile(x, y, w, h, color, h * 0.32);
  for (const k of [1, 2, 3]) s.shape('rect', x + (w * k) / 4 - h * 0.26, y + h * 0.36 - 0.2, h * 0.52, 0.4, gap, { rot: 90 });
  return s.shape('rect', x + w * 0.12, y + h * 0.56, w * 0.6, h * 0.3, color, { r: 100, line: 0.4, lc: gap });
}

function orbitFist(a) {
  const s = sheet(a), { H } = s, m = 7, roomy = H >= 115;
  const land = H - s.pick(9.4, roomy ? 15 : 12, 22), fh = s.pick(8.2, roomy ? 11.6 : 9.4, 15), fw = fh * 1.36;
  const [x1, x2] = s.pick([67, 87], [58, 83], [32, 72]);
  ridge(s, s.pick(47, -20), land, s.pick(90, 140), NIGHT_SKY);
  const pile = (x, n) => { for (let i = 0; i < n; i++) fist(s, x - fw / 2 + (i % 2 ? 0.7 : -0.7), land + 0.5 - fh * (i + 1) + 0.12 * i, fw, fh - 0.4, VIOLET, PEACH); return land - fh * n; };
  const r = s.pick(4.6, 6, 8);
  saturn(s, x1, pile(x1, 2) - r * 1.25, r, LILAC, PINK, { wide: 1.95 });
  s.dot(x2, pile(x2, 3) - r * 1.1, r * 1.9, LILAC);
  const tag = s.pick(3.4, 4, 5.4);
  s.text('토성 두 개', x1 - 13, land + (H - land) * 0.56 - tag * 0.65, 26, tag, { bold: true, color: LILAC, align: 'c' });
  s.text('달 세 개', x2 - 12, land + (H - land) * 0.56 - tag * 0.65, 24, tag, { bold: true, color: LILAC, align: 'c' });
  const y = s.text('주먹으로\n높이 재기', m, s.pick(6, 7, 10), s.pick(46, 86), s.pick(H < 60 ? 8.8 : 10, roomy ? 16 : 13, 19), { bold: true, color: NIGHT_SKY, lh: 1.1 });
  const size = s.pick(3, 3.6, 5), wayY = y + s.pick(1.2, 2, 4);
  const e = s.text(s.pick('1. 팔을 쭉 뻗고 주먹을 쥐어요\n2. 눈높이부터 별까지 쌓아요\n3. 주먹 하나가 약 10도예요', '1. 주먹을 쭉 뻗어요\n2. 눈높이부터 쌓아요\n3. 하나가 약 10도예요', '1. 팔을 쭉 뻗고 주먹을 쥐어요\n2. 눈높이부터 별까지 쌓아요\n3. 주먹 하나가 약 10도예요'), m, wayY, s.pick(46, 36, 86), size, { color: NIGHT_SKY, lh: 1.5 });
  s.text(s.pick('지금 재 봐요. 칠판 위 끝은\n주먹 몇 개 높이인가요?', '지금 재 봐요.\n칠판 위 끝은\n주먹 몇 개인가요?', '지금 재 봐요. 칠판 위 끝은\n주먹 몇 개 높이인가요?'), m, s.pick(H - 5.4 - 3.3 * 2.8, e + 4, e + 3), s.pick(40, 36, 86), s.pick(3.3, 3.8, 5.4), { bold: true, color: NIGHT_SKY, lh: 1.4 });
  return s.items;
}

function orbitRise(a) {
  const s = sheet(a), { H } = s, m = 7, roomy = H >= 115, way = s.pick(H * 0.92, 84, 110);
  [1, 0.72, 0.44].forEach((k, i) => orbit(s, 104, H + 4, way * k, mix(NIGHT_SKY, VIOLET, 0.25 + i * 0.22)));
  // 토성이 뜬 높이(도)를 한 시간마다 잰 꺾은선
  const chart = { kind: 'line', labels: ['저녁 7시', '8시', '9시', '10시'], series: [{ name: '토성의 높이', values: [6, 18, 30, 41] }], palette: 'warm', unit: '도', color: LILAC };
  const size = s.pick(3, 3.6, 4.8), note = '토성의 높이를 한 시간마다 쟀어요';
  const y = s.text(s.pick('한 시간에 주먹 하나만큼', '한 시간에\n주먹 하나만큼'), m, s.pick(4.4, 7, 10), s.pick(62, 86), s.pick(6.4, roomy ? 14 : 12, 14.4), { bold: true, color: LILAC, lh: 1.12 });
  if (s.mode === 'wide') s.text('토성의 높이를\n한 시간마다 쟀어요', 66, 4.4, 27, size, { color: PEACH, align: 'r', lh: 1.35 });
  const e = s.mode === 'wide' ? y : s.text(note, m, y + s.pick(0, 1.6, 3), 86, size, { color: PEACH });
  s.chart(3.5, e + s.pick(1.6, 3, 5), 92, H - e - s.pick(2.8, 8, 16), chart);
  return s.items;
}

function orbitNine(a) {
  const s = sheet(a), { H } = s, m = 7, roomy = H >= 115;
  const [cx, cy, r] = s.pick([72, H * 0.48, 19.5], [50, H - (roomy ? 43 : 29), roomy ? 33 : 24], [50, 118, 38]);
  saturn(s, cx, cy, r, PEACH, VIOLET, { line: s.pick(2.4, 2.8, 3.4), wide: s.pick(1.72, 1.75, 1.75) });
  // 지구 아홉 개의 지름을 더하면 토성 지름에 조금 못 미친다(12만 km ÷ 1만 3천 km = 9.4)
  const d = (r * 2) / 9.45;
  for (let i = 0; i < 9; i++) s.dot(cx + d * (i - 4), cy - r * 0.04, d * 0.95, NIGHT_SKY);
  const y = s.text(s.pick('지구를\n아홉 개\n늘어놓은\n크기', '지구를 아홉 개\n늘어놓은 크기'), m, s.pick(6, 7, 10), s.pick(33, 86), s.pick(H < 60 ? 7.4 : 8, roomy ? 14.6 : 12, 15), { bold: true, color: NIGHT_SKY, lh: 1.1 });
  const size = s.pick(3, 3.4, 4.8);
  s.text('토성 지름 약 12만 km\n지구 지름 약 1만 3천 km', m, s.pick(H - 6 - size * 2.8, y + 2, y + 4), s.pick(40, 60, 70), size, { bold: true, color: NIGHT_SKY, lh: 1.4 });
  return s.items;
}

// ---------- 해 질 녘 ----------
// 색 띠를 겹쳐 하늘을 만든다. 쪽을 넘길수록 해가 기울어 마지막 쪽에서는 언덕 너머로 진다.
const INDIGO = '#2B2A5E', PLUM = '#7A3B69', CORAL = '#E8746A', APRICOT = '#F9B384', CREAM = '#FFE3B3';
const mix = (from, to, k) => `#${[1, 3, 5].map((i) => Math.round(parseInt(from.slice(i, i + 2), 16) * (1 - k) + parseInt(to.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;
/** 언덕: 꼭대기가 top 인 둥근 능선(동그라미의 가운데는 장 아래 끝에 둔다) */
const ridge = (s, x, top, w, color) => s.shape('circle', x, top, w, (s.H - top) * 2, color);
/** 색 여럿 사이를 고르게 지나는 색(k: 0~1) */
const glow = (colors, k) => { const at = Math.min(0.9999, Math.max(0, k)) * (colors.length - 1), i = Math.floor(at); return mix(colors[i], colors[i + 1], at - i); };

function duskCover(a) {
  const s = sheet(a), { H } = s, m = 7, land = H * s.pick(0.72, 0.76, 0.8), n = 14;
  // 띠는 지평선에 가까울수록 얇아진다
  for (let i = 1; i < n; i++) { const y = land * (1 - (1 - i / n) ** 1.35); s.rect(-1, y, 102, H - y + 1, glow([INDIGO, mix(INDIGO, PLUM, 0.6), PLUM, CORAL, APRICOT], i / (n - 1))); }
  const d = s.pick(25, 40, 50), sx = s.pick(80, 66, 60);
  s.dot(sx, land - d * 0.16, d, CREAM);
  ridge(s, 40, land - H * 0.055, 116, mix(PLUM, CORAL, 0.45));
  ridge(s, s.pick(12, 2, -6), land - H * 0.012, 122, PLUM);
  ridge(s, s.pick(-50, -46, -40), land + H * s.pick(0.014, 0.03), 130, INDIGO);
  s.text('함께 본\n마지막 노을', m, s.pick(5.5, 7, 12), s.pick(66, 92), s.pick(11.8, 17.9), { font: SERIF, bold: true, color: CREAM, lh: 1.14, fit: false });
  const size = s.pick(3, 3.4, 4);
  s.text('6학년 3반 졸업 여행 이야기\n2027년 10월 14일부터 15일까지', m, H - s.pick(4.4, 7, 10) - size * 1.4 * 2, 60, size, { font: SERIF, bold: true, color: CREAM, lh: 1.4 });
  return s.items;
}

// 셋째 값은 해의 높이(10월 중순. 한낮인 12시가 가장 높다)
const DAY = [['9시', '학교 앞에서\n버스 출발', 0.6], ['12시', '바닷가에서\n칼국수', 1], ['2시', '모둠끼리\n모래성 쌓기', 0.86], ['4시', '방파제 따라\n걷기', 0.44], ['5시 50분', '언덕에 앉아\n노을 보기', 0]];
const DAY_SKY = [CREAM, mix(CREAM, APRICOT, 0.8), APRICOT, CORAL, PLUM];
function duskDay(a) {
  const s = sheet(a), { H } = s, m = 7, n = 15, title = (w, size) => s.text('해를 따라간 하루', m, s.pick(6, 7, 11), w, size, { font: SERIF, bold: true, color: INDIGO, lh: 1.14 });
  if (s.mode !== 'wide') {
    // 좁은 장: 시간이 위에서 아래로 흐르고, 마지막 시간은 해가 지는 언덕에 놓인다
    const land = H * (H < 115 ? 0.82 : 0.84), d = s.pick(32, H < 115 ? 32 : 42, 52), from = s.pick(22, H < 115 ? 22 : 25, 34), low = land - d * 0.6, row = (low - from) / 4;
    for (let i = 1; i < n; i++) { const y = from + ((land - from) * i) / n; s.rect(-1, y, 102, H - y + 1, glow(DAY_SKY, i / (n - 1))); }
    s.dot(s.pick(74, 74, 68), land - d * 0.08, d, CREAM);
    ridge(s, -20, land, 140, INDIGO);
    title(86, 11.4);
    DAY.forEach(([time, what], i) => {
      const last = i === 4, big = s.pick(6.4, 6.4, 8), small = s.pick(4.6, 4.6, 5), y = last ? land + (H - land) * 0.36 : from + row * (i + 0.5) - big * 0.6, color = last ? CREAM : INDIGO;
      s.text(time, m, y, 30, big, { font: SERIF, bold: true, color, lh: 1.2 });
      s.text(what.replace('\n', ' '), s.pick(37, 37, 40), y + big * 0.6 - small * 0.65, 56, small, { font: SERIF, bold: true, color });
    });
    return s.items;
  }
  const land = H * 0.66, col = 86 / 5, size = [7, 8, 9, 11, 17];
  for (let i = 1; i < n; i++) { const x = (100 * i) / n; s.rect(x, -1, 101 - x, H + 2, glow(DAY_SKY, i / (n - 1))); }
  DAY.forEach(([, , high], i) => s.dot(m + col * i + size[i] / 2, land - high * H * 0.255, size[i], i > 2 ? CREAM : CORAL));
  s.rect(-1, land, 102, H - land + 1, INDIGO);
  title(60, 8);
  DAY.forEach(([time, what], i) => { const x = m + col * i, e = s.text(time, x, land + 2.6, col + 1, 4.4, { font: SERIF, color: APRICOT, bold: true, lh: 1.2, fit: false }); s.text(what, x, e + 0.6, col, 3, { font: SERIF, bold: true, color: CREAM, lh: 1.35 }); });
  return s.items;
}

function duskPhotos(a) {
  const s = sheet(a), { H } = s, m = 7, n = 9, land = H - s.pick(9.4, 14, 18);
  for (let i = 1; i < n; i++) { const y = land * (1 - (1 - i / n) ** 1.3); s.rect(-1, y, 102, H - y + 1, glow([CREAM, mix(CREAM, APRICOT, 0.6), APRICOT], i / (n - 1))); }
  if (s.mode === 'wide') s.dot(53, land + 1, 18, CREAM);
  s.rect(-1, land, 102, H - land + 1, INDIGO);
  const DEEP = mix(PLUM, CORAL, 0.18), WARM = mix(CORAL, APRICOT, 0.2);
  const photo = (x, y, w, h, color, ink) => { s.rect(x, y, w, h, color); s.text('사진을 넣어요', x + 1.8, Math.max(y + 1.4, 4), Math.min(30, w - 3), s.pick(2.8, 3, 3.4), { color: ink }); };
  const cap = (text, x, y, w, color = CREAM) => s.text(text, x, y, w, s.pick(3, 3.4, 4), { font: SERIF, bold: true, color, lh: 1.4 });
  const y = s.text(s.mode === 'even' && H < 115 ? '다시 보는 세 장면' : '다시 보는\n세 장면', m, s.pick(6, 7, 10), s.pick(34, 86), s.pick(8, 13, 17), { font: SERIF, bold: true, color: INDIGO, lh: 1.12 });
  if (s.mode === 'wide') {
    // 가운데 사진은 위로, 오른쪽 사진은 옆으로 장 밖까지 이어진다
    photo(m, 27, 32, land - 26.8, WARM, INDIGO); photo(42, -1, 22, 32, DEEP, CREAM); photo(67, 12, 34, land - 11.8, PLUM, CREAM);
    cap('무너진 모래성', m, land + 1.6, 32); cap('버스 안 노래', 42, 32, 22, INDIGO); cap('노을 앞 우리 반 24명', 67, land + 1.6, 32.6);
  } else {
    const top = y + s.pick(4, 4, 6), space = land - top - s.pick(8, 8, 11), half = top + space * 0.56, next = half + s.pick(8, 8, 11);
    if (H >= 115) s.dot(79, top + 1, s.pick(0, 27, 32), CORAL);
    photo(m, top, 94, half - top, PLUM, CREAM); cap('노을 앞 우리 반 24명', m, half + 1.4, 60, INDIGO);
    photo(m, next, 46, land - next, WARM, INDIGO); photo(56, next, 45, land - next, DEEP, CREAM);
    cap('무너진 모래성', m, land + 1.6, 46); cap('버스 안 노래', 56, land + 1.6, 37);
  }
  return s.items;
}

function duskLetter(a) {
  const s = sheet(a), { H } = s, m = 7;
  // 노을의 띠가 편지지의 줄이 된다: 띠의 높이와 글의 줄 간격이 같다
  const text = s.pick('해가 다 질 때까지 아무도\n먼저 일어나지 않았던 저녁을 기억해.\n중학교는 달라도 노을은 같은 시간에 져.\n문득 하늘이 붉어지면 서로 떠올려 주자.', '해가 다 질 때까지\n아무도 먼저 일어나지\n않았던 저녁을 기억해.\n중학교는 달라도\n노을은 같은 시간에 져.\n문득 하늘이 붉어지면\n서로 떠올려 주자.');
  const lines = text.split('\n').length + 1, hill = H * s.pick(0.89, 0.9, 0.9), top = s.pick(17, H < 115 ? 23 : 25, 34), low = hill - s.pick(7, H < 115 ? 9 : 16, 20), band = (low - top) / lines;
  for (let i = 0; i < lines; i++) { const y = top + band * i; s.rect(-1, y, 102, H - y + 1, glow([mix(INDIGO, PLUM, 0.2), PLUM], i / (lines - 1))); }
  const thin = 6, step = (hill + s.pick(1, 2) - low) / thin;
  for (let i = 0; i < thin; i++) { const y = low + step * i; s.rect(-1, y, 102, H - y + 1, glow([mix(PLUM, CORAL, 0.5), CORAL, APRICOT], i / (thin - 1))); }
  const d = s.pick(15, H < 115 ? 20 : 28, 36); s.dot(s.pick(76, 74, 70), hill + d * 0.16, d, CREAM);
  ridge(s, -20, hill, 140, INDIGO);
  s.text('잘 가, 노을아', m, s.pick(4.6, 7, 11), 86, s.pick(9.6, 13.4), { font: SERIF, bold: true, color: CREAM, lh: 1.14 });
  const size = s.pick(3.7, Math.min(5.8, band * 0.62), 6.8);
  s.text(text, m, top, 86, size, { font: SERIF, bold: true, color: CREAM, lh: Math.round((band / size) * 1000) / 1000 });
  s.text('6학년 3반 친구들이', 43, low - band * 0.5 - size * 0.65, 50, size, { font: SERIF, bold: true, color: CREAM, align: 'r' });
  return s.items;
}

function duskCastle(a) {
  const s = sheet(a), { H } = s, m = 7, roomy = H >= 115, sea = s.pick(H < 60 ? 24 : H * 0.44, H * 0.49, 86), row = (H - sea - s.pick(2.2, 5, 9)) / 5, deep = (k) => glow([PLUM, INDIGO], k);
  // 해와 모래밭, 그 위의 모래성
  const u = s.pick(1, roomy ? 1.35 : 1.15, 1.8), cx = s.pick(77, roomy ? 78 : 74, 70), foot = sea - 1.2 * u;
  s.dot(cx + 9 * u, foot - 13 * u, 15 * u, CREAM);
  s.shape('circle', cx - 46 * u, foot - 1.4 * u, 100 * u, 12 * u, mix(APRICOT, CREAM, 0.55));
  const SAND = mix(CORAL, PLUM, 0.22), block = (x, w, h, color = CORAL) => s.rect(cx + x * u, foot - h * u, w * u, h * u, color), roof = (x, h, w) => s.shape('tri', cx + x * u, foot - (h + w * 0.8) * u, w * u, w * 0.82 * u, PLUM);
  block(-10, 20, 7); block(-13, 6, 11.4); block(7, 6, 11.4); block(-4, 8, 13.4, SAND);
  roof(-13.6, 11.2, 7.2); roof(6.4, 11.2, 7.2);
  for (const k of [-4, -1, 2]) block(k, 2, 15.4, SAND);
  s.shape('circle', cx - 1.7 * u, foot - 4.6 * u, 3.4 * u, 3.4 * u, INDIGO); s.rect(cx - 1.7 * u, foot - 2.9 * u, 3.4 * u, 2.9 * u, INDIGO);
  // 물결: 줄마다 바다가 한 칸씩 깊어진다
  for (let i = 0; i < 7; i++) s.shape('circle', -5 + i * 16, sea - s.pick(1.3, 1.8, 2.4), 18, s.pick(5, 7, 9), PLUM);
  for (let i = 0; i < 5; i++) { const y = sea + row * i + (i ? s.pick(1, 1.6, 2) : 0.8); s.rect(-1, y, 102, H - y + 1, deep(i / 4)); }
  s.text('밀물 앞에서\n버틴 시간', m, s.pick(4.8, 7, 11), s.pick(50, 86), s.pick(H < 60 ? 7.6 : 9, roomy ? 12.8 : 12, 16), { font: SERIF, bold: true, color: INDIGO, lh: 1.14 });
  const lines = [['모둠', '모래성 이름', '버틴 시간'], ['4모둠', '거북 마을', '8분'], ['1모둠', '고래 등대', '12분'], ['3모둠', '세 겹 성', '25분'], ['2모둠', '문어 탑', '31분']], looks = {}, size = s.pick(H < 60 ? 3.1 : 3.6, 4.2, 5.2);
  lines.forEach((line, r) => line.forEach((_, c) => { looks[`${r}:${c}`] = { ...NO_LINE, ...(r ? { bold: true } : { z: 0.88 }), ...(r === 4 ? { color: APRICOT, z: 1.12 } : {}), ...(c === 2 ? { align: 'r' } : {}) }; }));
  s.table(lines, m - size * 0.5, sea + s.pick(1, 1.6, 2), 86 + size, row * 5, { cols: [24, 40, 28], size, font: SERIF, color: CREAM, lc: PLUM, align: 'l', line: 0.2, looks });
  return s.items;
}

function duskMinutes(a) {
  const s = sheet(a), { H } = s, m = 7, roomy = H >= 115, sea = H * s.pick(0.7, 0.66, 0.64), d = s.pick(H * 0.76, 66, 80), cy = sea - d * 0.3;
  // 해에서 번져 나오는 빛의 고리
  [2.9, 2.35, 1.85, 1.4].forEach((k, i) => s.dot(50, cy, d * k, glow([PLUM, CORAL, APRICOT], (i + 1) / 5)));
  s.dot(50, cy, d, CREAM);
  s.rect(-1, sea, 102, H - sea + 1, INDIGO);
  // 바다에 비친 빛
  const glint = s.pick([[30, 1.2], [20, 1], [11, 0.8]], [[56, 1.6], [38, 1.4], [20, 1.2]], [[66, 2], [46, 1.8], [26, 1.4]]), gap = s.pick(2.6, 3.4, 4.6);
  glint.forEach(([w, h], i) => s.shape('rect', 50 - w / 2, sea + gap * (i + 0.45), w, h, [CREAM, APRICOT, CORAL][i], { r: 100 }));
  const big = s.pick(H < 60 ? 20 : 24, 30);
  s.text('3분', 15, cy - d * 0.1 - big * 0.6, 70, big, { font: SERIF, bold: true, color: INDIGO, align: 'c', lh: 1.2, fit: false });
  const size = s.pick(3.4, roomy ? 4.8 : 4.4, 5.8), say = (text, x, y, w, align, color) => s.text(text, x, y, w, size, { font: SERIF, bold: true, color, align, lh: 1.4 });
  if (s.mode === 'wide') { const y = H - s.pick(4.6) - size * 2.8; say('해가 바다에 닿고\n다 사라질 때까지', m, y, 34, 'l', APRICOT); say('스물네 명이 아무 말도\n하지 않았어요', 59, y, 34, 'r', CREAM); return s.items; }
  const y0 = sea + gap * 3.4 + s.pick(0, roomy ? 4 : 0.6, 8), e = say('해가 바다에 닿고\n다 사라질 때까지', m, y0, 86, 'c', APRICOT);
  say('스물네 명이 아무 말도 하지 않았어요', m, e + s.pick(0, roomy ? 2 : 0.4, 3), 86, 'c', CREAM);
  return s.items;
}

function duskVote(a) {
  const s = sheet(a), { H } = s, m = 7, roomy = H >= 115, land = H - s.pick(1.6, 7, 14);
  const chart = { kind: 'bar', labels: ['노을 보기', '모래성 쌓기', '버스 안 노래', '칼국수'], series: [{ name: '고른 사람', values: [11, 6, 4, 3] }], palette: 'warm', unit: '명', color: CREAM };
  // 해가 넘어간 뒤의 하늘: 땅 가까이에만 붉은 띠가 남아 있다
  const thin = s.pick(3, 5), band = s.pick(0.8, 1.7, 2.4), low = land - band * thin;
  for (let i = 0; i < thin; i++) { const y = low + band * i; s.rect(-1, y, 102, H - y + 1, glow([mix(INDIGO, PLUM, 0.5), PLUM, CORAL], i / (thin - 1))); }
  s.rect(-1, land, 102, H - land + 1, mix(INDIGO, '#000000', 0.35));
  s.pick([[60.5, 3.4], [65.5, 8.4]], [[90, 8], [72, 5], [80, 21]], [[88, 10], [68, 6], [90, 44]]).forEach(([x, y]) => s.shape('spark', x, y, s.pick(2.4, 3.4, 4.4), s.pick(2.4, 3.4, 4.4), CREAM));
  const size = s.pick(3, 3.6, 4.8), o = { font: SERIF, bold: true, color: CREAM, lh: 1.14 };
  const y = s.text(s.pick('가장 오래 남은 장면', '가장 오래\n남은 장면'), m, s.pick(4, 7, 11), s.pick(56, 86), s.pick(6.4, roomy ? 14 : 12, 17), o);
  if (s.mode === 'wide') s.text('돌아오는 버스에서\n24명이 한 표씩', 63, 3.6, 30, size, { ...o, color: APRICOT, align: 'r', lh: 1.35 });
  const e = s.mode === 'wide' ? y : s.text('돌아오는 버스에서 24명이 한 표씩', m, y + s.pick(0, 1.4, 3), 86, size, { ...o, color: APRICOT, lh: 1.4 });
  s.chart(3.5, e + s.pick(1.4, 3, 6), 92, low - e - s.pick(1.8, 4, 8), chart);
  return s.items;
}

function duskCard(a) {
  const s = sheet(a), { H } = s, m = 7, roomy = H >= 115, o = { font: SERIF, bold: true, color: INDIGO };
  const y = s.text(s.pick('옆 친구에게\n노을 엽서\n한 장', '옆 친구에게\n노을 엽서 한 장'), m, s.pick(6, 7, 11), s.pick(33, 86), s.pick(6.8, roomy ? 12.6 : 11, 13.6), { ...o, lh: 1.16 });
  const size = s.pick(3.2, 3.8, 5), time = s.pick('1분 생각하고\n3분 쓰고\n1분 바꿔 읽어요', '1분 생각하고 3분 쓰고 1분 바꿔 읽어요');
  const e = s.text(time, m, s.pick(H - 6 - size * 4.2, y + 1.4, y + 3), s.pick(32, 86), size, { ...o, lh: 1.4 });
  // 엽서는 오른쪽으로 장 밖까지 이어진다
  const x = s.pick(42, m, m), top = s.pick(6, e + (roomy ? 5 : 3), e + 7), w = 104 - x, h = H - top - s.pick(6, 7, 13), pad = s.pick(4, 5, 6);
  s.rect(x + 1.2, top + 1.2, w, h, PLUM); s.rect(x, top, w, h, CREAM);
  // 우표: 작은 노을
  const sw = s.pick(11, 16, 20), sh = sw * 1.2, sx = 94 - sw, sy = top + pad;
  s.rect(sx - 0.8, sy - 0.8, sw + 1.6, sh + 1.6, '#FFFFFF');
  s.rect(sx, sy, sw, sh, PLUM); s.rect(sx, sy + sh * 0.34, sw, sh * 0.66, CORAL); s.rect(sx, sy + sh * 0.56, sw, sh * 0.44, APRICOT);
  s.dot(sx + sw * 0.56, sy + sh * 0.7, sw * 0.5, CREAM); s.rect(sx, sy + sh * 0.74, sw, sh * 0.26, INDIGO);
  const inner = 94 - x - pad, line = (h - pad * 2) / 6, big = Math.min(s.pick(4, 5, 6.4), line * 0.62), left = x + pad;
  const put = (i, text, dx = 0) => s.text(text, left + dx, top + pad + line * (i + 0.5) - big * 0.65, inner - dx, big, o), blank = (i, wide) => s.rule(left, top + pad + line * (i + 0.5) + big * 0.62, wide, PLUM, 0.35);
  const name = big * 4.4, long = big * s.pick(5.4, 6.6);
  blank(0, name); put(0, '에게', name + 1);
  put(1, '모래성을 쌓을 때');
  blank(2, long); put(2, '해 줘서', long + 1.4);
  put(3, '정말 고마웠어.');
  put(4, '중학교에 가서도');
  blank(5, long); put(5, '하자.', long + 1.4);
  return s.items;
}

export const NIGHT = [
  ...family('orbit', '밤하늘 궤도', '별과 행성 관측이나 과학 탐구를 발표할 때', [
    ['cover', '표지', NIGHT_SKY, orbitCover], ['sky', '하늘 지도', NIGHT_SKY, orbitSky], ['fist', '높이 재기 활동', PEACH, orbitFist], ['rise', '꺾은선 기록', NIGHT_SKY, orbitRise],
    ['three', '세 가지 관측', LILAC, orbitThree], ['table', '비교 표', NIGHT_SKY, orbitTable], ['nine', '크기 비교', PINK, orbitNine], ['ask', '마무리 질문', PEACH, orbitAsk],
  ]),
  ...family('dusk', '해 질 녘', '졸업 여행이나 추억을 돌아보며 이야기할 때', [
    ['cover', '표지', INDIGO, duskCover], ['day', '하루 일정', CREAM, duskDay], ['castle', '모둠 기록 표', APRICOT, duskCastle], ['minutes', '큰 숫자', PLUM, duskMinutes],
    ['photos', '사진 세 장', CREAM, duskPhotos], ['vote', '막대 차트', INDIGO, duskVote], ['card', '엽서 쓰기 활동', mix(CORAL, APRICOT, 0.12), duskCard], ['letter', '편지 마무리', INDIGO, duskLetter],
  ]),
];
