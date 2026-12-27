// 글자가 주인공인 두 벌: 활자 포스터(수업 나눔의 날) · 학급 신문(학급 신문 호외).
import { sheet, family, SERIF } from './kit.js';

// ---------- 활자 포스터 ----------
const Y = '#FFD900', K = '#0B0B0B', W = '#FFFFFF', G = '#E9E9E6';
const LEAN = 20;                                     // 이 벌의 모든 사선이 기운 정도
const RAD = (LEAN * Math.PI) / 180, SIN = Math.sin(RAD), COS = Math.cos(RAD);
/** 기운 색면: 왼쪽 변이 (px, py)를 지난다. up · down 은 그 점에서 변을 따라 위아래로 뻗는 길이(도형 하나는 장 높이의 1.4배까지라, 넘으면 이어 붙인다). */
const slab = (s, px, py, w, up, down, color) => {
  const long = up + down, parts = Math.ceil(long / Math.min(138, s.H * 1.37)), each = long / parts + (parts > 1 ? 5 : 0);
  for (let i = 0; i < parts; i++) {
    // 가운데 점이 장 밖이면 편집기가 장 안으로 당긴다. 그래서 오른쪽을 다 덮는 만큼만 넓힌다.
    const mid = up - (long / parts) * (i + 0.5), wide = Math.min(w, (2 * (99.8 - px - SIN * mid)) / COS), cy = py - COS * mid + (SIN * wide) / 2;
    // 세로 자리는 장 높이의 0.1%까지만 적힌다. 그만큼 가로를 밀어 이어 붙인 변이 어긋나지 않게 한다.
    const cx = px + SIN * mid + (COS * wide) / 2 - (Math.round((cy / s.H) * 1000) / 1000 * s.H - cy) * (SIN / COS);
    s.rect(cx - wide / 2, cy - each / 2, wide, each, color, { rot: LEAN });
  }
};

function posterCover(a) {
  const s = sheet(a), H = s.H, note = '수요일, 모든 교실의\n문을 열어 둡니다';
  if (s.mode === 'wide') {
    // 첫 줄 오른쪽 빈자리에 날짜가 들어가서 제목을 줄마다 한 상자로 나눈다(상자끼리 겹치면 고르기 어렵다).
    const size = Math.min(22.4, H * 0.41), line = size * 1.105, top = (H - line * 2) / 2 + 0.2, cut = top + line;
    slab(s, 53, cut, 60, cut / COS + 17, 4, K);
    s.rect(-1, cut + 0.4, 102, H - cut, Y);
    s.text('5.19', 63.5, top + size * 0.02, 34, 15, { bold: true, color: W, lh: 1 });
    s.text(note, 64, top + size * 0.02 + 15.6, 32, 2.9, { color: W, bold: true, lh: 1.25 });
    s.text('수업', 5, top, 46, size, { bold: true, color: K, lh: 1.105, fit: false });
    s.text('나눔의 날', 5, cut, 94, size, { bold: true, color: K, lh: 1.105, fit: false });
    return s.items;
  }
  const size = 23.4, top = H - size * 2.12 - s.pick(0, 4, 9), cut = top - 0.4, small = s.pick(0, a > 0.9 ? 3.8 : 4.4, 5.4), y = s.pick(0, a > 0.9 ? 5 : 9);
  slab(s, 6, cut, 110, cut / COS + 42, 10, K);
  s.rect(-1, cut, 102, H - cut, Y);
  // 긴 장에서는 날짜를 두 줄로 쌓아 검정 색면을 채운다
  if (s.mode === 'tall') s.text('5.\n19', 30, 9, 64.5, 30, { bold: true, color: W, lh: 0.9, align: 'r', fit: false });
  else s.text('5.19', 30, y, 64.5, a > 0.9 ? 25 : 29, { bold: true, color: W, lh: 1, align: 'r' });
  s.text(note, 40, cut - small * 2.5 - s.pick(0, 4.6, 8), 54, small, { color: W, bold: true, align: 'r', lh: 1.25 });
  s.text('수업\n나눔의 날', 5, top, 94, size, { bold: true, color: K, lh: 1.06, fit: false });
  return s.items;
}

const DAY = [
  ['2', '09:50', '시 이어 쓰기', '3학년 2반 국어, 도서관'],
  ['3', '10:40', '동네 물길 그리기', '4학년 1반 사회, 교실'],
  ['5', '13:00', '종이 다리 시험', '5학년 3반 과학, 과학실'],
  ['6', '13:50', '나눔 모임', '모든 선생님, 도서관'],
];
function posterOrder(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', roomy = !wide && H >= 115;
  const head = s.pick(2.6, 21, 34), foot = s.pick(2.6, 2, 5), row = (H - head - foot) / 4, step = s.pick(13, 7, 5), from = 6, num = Math.min(row * s.pick(0.92, 0.82), s.pick(29, 24, 29));
  if (wide) s.rect(0, 0, 100, head + 0.4, K);
  DAY.forEach(([n, time, what, where], i) => {
    const x = from + step * i, y = head + row * i, last = i === 3, tx = x + num * 0.62 + 3;
    if (last) s.rect(x, y, 100 - x, row + foot, Y);
    s.rect(0, y, x, row + (last ? foot : 0.9), K);
    if (i || !wide) s.rect(x, y, 100 - x, 0.8, K);
    s.text(n, x + 1.6, y + (row - num) / 2 + 0.4 - num * 0.045, num * 0.8, num, { bold: true, color: K, lh: 1 });
    const big = s.pick(4.6, roomy ? 6 : 5.6, 6.8), small = s.pick(2.8, roomy ? 3.4 : 3.2, 4.2), hour = roomy ? small * 1.5 : 0, tall = hour + big * 1.2 + small * 1.35, ty = y + (row - tall) / 2 + 0.4 + hour, end = roomy ? 95 : 78;
    if (roomy) s.text(`${n}교시, ${time}`, tx, ty - hour, end - tx, small, { bold: true, color: K, lh: 1.35 });
    s.text(what, tx, ty, end - tx, big, { bold: true, color: K, lh: 1.2 });
    s.text(where, tx, ty + big * 1.2, end + (roomy ? 0 : 3) - tx, small, { color: K, lh: 1.35 });
    if (!roomy) {
      s.text(time, 78, ty, 16.5, big, { bold: true, color: K, lh: 1.2, align: 'r' });
      s.text(`${n}교시`, 80, ty + big * 1.2, 14.5, small, { color: K, lh: 1.35, align: 'r' });
    }
  });
  if (wide) s.text('하루\n순서', 6, H - 22.6, 28, 9, { bold: true, color: W, lh: 1.06 });
  else s.text('하루 순서', 5, s.pick(0, 3.5, 9), 90, s.pick(0, 14, 18), { bold: true, color: K, lh: 1.05 });
  return s.items;
}

/** 동그라미의 4분의 1. (cx, cy)는 동그라미의 가운데, left · low 는 왼쪽 · 아래쪽 조각 */
const wedge = (s, cx, cy, r, color, left, low) => {
  const side = r / 0.96, near = side * 0.02, far = side * 0.98;
  s.shape('quarter', cx - (left ? far : near), cy - (low ? near : far), side, side, color, { ...(left ? { fx: true } : {}), ...(low ? { fy: true } : {}) });
};
function posterAsk(a) {
  // 말한 시간을 재어 만드는 원그래프: 흰 조각은 선생님, 노란 조각은 아이들
  const s = sheet(a), H = s.H, ours = '선생님이\n말한 시간과', theirs = '아이들이\n말한 시간을\n재어 보세요.';
  if (s.mode === 'wide') {
    const size = Math.min(15.4, H * 0.27), top = (H - size * 3 * 1.08) / 2, cx = 103.5, cy = H / 2, r = 34;
    wedge(s, cx, cy, r, W, true, false);
    wedge(s, cx, cy, r, Y, true, true);
    s.text('오늘 누가\n가장 많이\n말했나요?', 5, top, 70, size, { bold: true, color: Y, lh: 1.08, fit: false });
    s.text(ours, 78, cy - 3 - 3.3 * 2.7, 20, 3.3, { bold: true, color: K, lh: 1.35 });
    s.text(theirs, 78, cy + 3, 20, 3.3, { bold: true, color: K, lh: 1.35 });
    return s.items;
  }
  const square = a > 0.9, long = H > 135, top = s.pick(0, square ? 4.8 : 6, 11), size = s.pick(0, square ? 19 : 20.6, 20.8);
  const r = s.pick(0, square ? 31 : long ? 62 : 48, 80), cx = s.pick(0, square ? 72 : long ? 50 : 56, 50), small = s.pick(0, square ? 3.4 : long ? 5.2 : 4.6, 5.8), y = H - small * 1.35 * 3 - s.pick(0, 5.5, 13);
  wedge(s, cx, H, r, W, true, false);
  wedge(s, cx, H, r, Y, false, false);
  s.text('오늘 누가\n가장 많이\n말했나요?', 5, top, 94, size, { bold: true, color: Y, lh: 1.05, fit: false });
  s.text(ours, cx - small * 5.9, y, small * 5.7, small, { bold: true, color: K, lh: 1.35 });
  s.text(theirs, cx + small * 0.8, y, small * 6, small, { bold: true, color: K, lh: 1.35 });
  return s.items;
}

// 5교시 과학 수업의 맛보기. 기운 색면이 아래로 갈수록 넓어지는 자리에 가장 큰 숫자를 세운다.
const BRIDGE = { kind: 'hbar', labels: ['그냥 편 종이', '둥글게 휜 종이', '양옆 세운 종이', '주름 접은 종이'], series: [{ name: '버틴 동전', values: [2, 11, 24, 53] }], palette: 'mono', unit: '개', color: K };
function posterBridge(a) {
  const s = sheet(a), H = s.H, name = '종이 한 장의 힘', note = '주름 접은\n종이 한 장이\n버틴 동전 수';
  if (s.mode === 'wide') {
    const low = 62, edge = (y) => low + (H - y) * (SIN / COS);
    slab(s, low, H, 40, H / COS + 12, 3, Y);
    s.text(name, 5, 4.2, 72, 9.6, { bold: true, color: K, lh: 1.1 });
    s.text('5교시 과학 시간에 이어서 할 시험입니다.', 5, 16, 66, 2.9, { color: K });
    s.chart(2.4, 21.4, 60.6, H - 23.4, BRIDGE);
    s.text(note, edge(H - 40) + 2, H - 39, 21, 2.9, { bold: true, color: K, lh: 1.3 });
    s.text('53', 63, H - 26.6, 33.4, 20.6, { bold: true, color: K, lh: 1, align: 'r', fit: false });
    return s.items;
  }
  // 색면을 먼저 깔고 위쪽을 흰 종이로 덮어, 아래 띠에만 남긴다
  const band = s.pick(0, a > 0.9 ? 30 : 36, 46), small = s.pick(0, 4, 5.2), num = s.pick(0, a > 0.9 ? 24.6 : 30, 30);
  slab(s, 44, H, 90, band / COS + 40, 6, Y);
  s.rect(-1, -1, 102, H - band + 1, W);
  const end = s.text(name, 5, s.pick(0, 5, 10), 91, 13, { bold: true, color: K, lh: 1.1 });
  const y = s.text('5교시 과학 시간에\n이어서 할 시험입니다.', 5, end + 1.4, 90, s.pick(0, 3.4, 4.8), { color: K, lh: 1.35 });
  s.chart(2, y + 2, 95, H - band - y - 4, BRIDGE);
  s.text(note, 5, H - s.pick(0, 6, 12) - small * 3.9, 42, small, { bold: true, color: K, lh: 1.3 });
  s.text('53', 54, H - band / 2 - num * 0.6, 42, num, { bold: true, color: K, lh: 1, align: 'r', fit: false });
  return s.items;
}

/** 스물네 명 가운데 한 명. 검은 점 하나가 아이 하나다. */
function posterOne(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', cols = H > 115 ? 6 : 8, rows = 24 / cols, tall = s.mode === 'tall';
  const d = s.pick(7.2, cols === 6 ? 11.6 : 8.6), step = (90 - d) / (cols - 1), top = s.pick(4.6, 5, 11), lift = wide ? Math.min(step, (H - 30.6 - d) / 2) : step, big = d * 1.9;
  const at = (c, r) => [5 + d / 2 + step * c, top + d / 2 + lift * r], [pc, pr] = cols === 6 ? [4, 1] : [5, 1], [px, py] = at(pc, pr);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (c !== pc || r !== pr) s.dot(...at(c, r), d, K);
  s.dot(px, py, big, W);
  const tag = big * 0.2;
  s.text('이\n아이', px - big / 2, py - tag * 1.15, big, tag, { bold: true, color: K, align: 'c', lh: 1.15 });
  const y = top + d + lift * (rows - 1), name = '한 아이만\n따라가 보세요', ask = '이런 때를 적어 주세요', when = '처음 손을 든 때\n막혀서 멈춘 때\n친구에게 물어본 때';
  if (wide) {
    const low = H - 4.6;
    s.text(name, 5, low - 9 * 2.16 + 0.8, 64, 9, { bold: true, color: K, lh: 1.08 });
    s.text(ask, 68, low - 18.4, 30, 3, { color: K });
    s.text(when, 68, low - 14, 29, 3.4, { bold: true, color: K, lh: 1.4 });
    return s.items;
  }
  const size = 14.4, body = s.pick(0, H > 115 ? 4.2 : 4, 6), gap = s.pick(0, 2.4, 5), all = size * 2.16 + gap + body * (tall ? 5.6 : 4.2);
  const ty = y + (H - s.pick(0, 5, 11) - y - all) * (tall ? 0.6 : 0.75), end = s.text(name, 5, ty, 92, size, { bold: true, color: K, lh: 1.08 });
  if (tall) { s.text(when, 5, s.text(ask, 5, end + gap, 90, body * 0.8, { color: K, lh: 1.6 }), 90, body, { bold: true, color: K, lh: 1.4 }); return s.items; }
  s.text('이런 때를\n적어 주세요', 5, end + gap, 34, body, { color: K, lh: 1.4 });
  s.text(when, 42, end + gap, 54, body, { bold: true, color: K, lh: 1.4 });
  return s.items;
}

// 지난해 기록. 숫자는 모두 표의 칸이라 눌러서 바로 고친다.
const SPOKE = [['40분 수업에서', '선생님', '아이들'], ['국어, 이야기 바꾸기', '26분', '8분'], ['사회, 우리 동네 지도', '19분', '12분'], ['과학, 그림자 놀이', '9분', '23분']];
function posterLast(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', size = s.pick(3, 3.4, 4.4), top = s.pick(4.6, 5, 11);
  const y = s.text(wide ? '지난해에 재어 보니' : '지난해에\n재어 보니', 5, top, 92, s.pick(9, 17.6, 19), { bold: true, color: K, lh: 1.08 }) + s.pick(1, 3, 7);
  const foot = s.pick(7.4, 9.4, 19), room = H - y - foot, big = Math.min((room / 3.5 - size * 0.6 - 0.8) / 1.35, s.pick(8.6, 9.8, 12)) / size, looks = {};
  const lines = SPOKE.map((row) => (wide ? row : [row[0].replace(', ', '\n'), row[1], row[2]]));
  lines.forEach((row, r) => row.forEach((_, c) => {
    looks[`${r}:${c}`] = { bt: r ? 1 : 0, br: 0, bb: 0, bl: 0, ...(c ? {} : { align: 'l' }), ...(r ? { bold: true, z: c ? big : wide ? 1.45 : 1.15 } : {}), ...(r === 3 ? { bgc: Y } : {}) };
  }));
  s.table(lines, 5 - size / 2, y, 95 + size / 2, room, { cols: wide ? [5, 2.6, 2.6] : [3.5, 3, 3], rows: [0.5, 1, 1, 1], size, looks, color: K, lc: K, line: 0.6 });
  s.text(s.mode === 'tall' ? '나머지는 읽고 쓰고\n만든 시간입니다.' : '나머지는 읽고 쓰고 만든 시간입니다.', 5, H - foot + s.pick(1.8, 2.6, 4), 90, s.pick(2.8, 3.4, 4.8), { color: K });
  return s.items;
}

// 나눔 모임 스무 분. 할 일이 커질수록 색면도 숫자도 커진다.
const MEET = [
  ['3분', '혼자 적어요', '본 것 하나와\n궁금한 것 하나'],
  ['7분', '짝과 바꿔요', '마음에 든 곳에\n밑줄을 그어요'],
  ['10분', '넷이 모여 골라요', '내일 우리 반에서\n바로 해 볼 것 한 가지'],
];
function posterMeet(a) {
  const s = sheet(a), H = s.H, ink = [W, K, K];
  if (s.mode === 'wide') {
    const low = [-14, 23, 49], edge = (i, y) => (i ? low[i] + (H - y) * (SIN / COS) + 2.6 : 5), base = H - 21.4;
    slab(s, low[1], H, 36, H / COS + 13, 2, Y);
    slab(s, low[2], H, 50, H / COS + 13, 2, W);
    s.text('나눔 모임', 5, 4.6, 32, 7, { bold: true, color: Y, lh: 1.1 });
    s.text('6교시, 도서관', 72, 5.6, 23, 3, { bold: true, color: K, align: 'r' });
    MEET.forEach(([min, what, how], i) => {
      const size = [10, 12.4, 15.4][i], y = base - size * 1.06;
      s.text(min, edge(i, y + size * 0.16), y, 37, size, { bold: true, color: ink[i], lh: 1.06, fit: false });
      const ty = base + 1.4, next = s.text(what, edge(i, ty), ty, i === 2 ? 40 : 21, [3.5, 3.8, 5][i], { bold: true, color: ink[i], lh: 1.3 });
      s.text(how, edge(i, next + 0.6), next + 0.6, i === 2 ? 40 : 21, [3, 3, 3.3][i], { color: ink[i], lh: 1.4 });
    });
    return s.items;
  }
  const top = s.pick(0, 5, 11), size = s.pick(0, 14, 17), head = top + size * 1.1 + s.pick(0, 1, 3), room = H - head;
  s.text('나눔 모임', 5, top, 90, size, { bold: true, color: Y, lh: 1.1 });
  let y = head;
  MEET.forEach(([min, what, how], i) => {
    const h = room * [0.26, 0.32, 0.42][i], n = Math.min(h * 0.62, [14, 17.6, 20.4][i]), t = s.pick(0, [4.4, 5, 5.6][i], [5.2, 5.6, 5.8][i]), b = s.pick(0, [3.3, 3.4, 3.6][i], 4.2), tall = t * 1.3 + b * 2.8;
    if (i) s.rect(-1, y, 102, H - y, i === 1 ? Y : W);
    s.text(min, 5, y + (h - n) / 2 - n * 0.02, 48, n, { bold: true, color: ink[i], lh: 1, fit: false });
    const next = s.text(what, 53, y + (h - tall) / 2, 44, t, { bold: true, color: ink[i], lh: 1.3 });
    s.text(how, 53, next, 44, b, { color: ink[i], lh: 1.4 });
    y += h;
  });
  return s.items;
}

function posterEnd(a) {
  // 노란 색면 위에 같은 기울기로 놓인 쪽지 한 장. 쪽지에는 보기 글이 적혀 있다.
  const s = sheet(a), H = s.H, ask = '본 것 한 가지를\n쪽지에 적어 주세요.', where = '1층 도서관 문에\n붙이면 됩니다.', memo = '질문이 좋았어요';
  const note = (cx, cy, w, h, size) => { s.rect(cx - w / 2 - 5 + COS * 5, cy - h / 2 + SIN * 5, w + 10, h, W, { rot: LEAN }); s.text(memo, cx - w * 0.46, cy - size * 0.65, w * 0.92, size, { bold: true, color: K, align: 'c', rot: LEAN }); };
  if (s.mode === 'wide') {
    slab(s, 30, H, 80, H / COS + 30, 6, Y);
    note(78, H * 0.22, 38, 18, 4.8);
    s.text('고맙습니다', 5, H - 26.5, 95, 19.8, { bold: true, color: K, lh: 1.05, fit: false });
    const y = s.text(ask, 5, 5.5, 40, 4.4, { bold: true, color: K, lh: 1.25 });
    s.text(where, 5, y + 1.4, 36, 2.9, { color: K, lh: 1.4 });
    return s.items;
  }
  const square = a > 0.9, size = 19.6, rows = square ? '고맙습니다' : '와 주신\n모든 분께\n고맙습니다', top = H - size * rows.split('\n').length * 1.06 - s.pick(0, 4, 9), big = s.pick(0, square ? 5 : 5.4, 7);
  slab(s, s.pick(0, square ? 36 : 32, 14), H, 110, H / COS + 45, 6, Y);
  if (square) note(72, 46, 48, 26, 6);
  else note(s.pick(0, 78, 72), s.pick(0, H > 135 ? 45 : 37, 66), s.pick(0, 48, 64), s.pick(0, 24, 34), s.pick(0, 6, 8));
  const y = s.text(ask, 5, s.pick(0, 6, 11), 88, big, { bold: true, color: K, lh: 1.25 });
  s.text(where, 5, y + big * 0.4, 60, s.pick(0, 3.3, 4.6), { color: K, lh: 1.4 });
  s.text(rows, 5, top, 95, size, { bold: true, color: K, lh: 1.06, fit: false });
  return s.items;
}

// ---------- 학급 신문 ----------
const P = '#FBE9DD', INK = '#1C1A19', T = '#0E5A5E';
const NONE = { bt: 0, br: 0, bb: 0, bl: 0 };
/** 머리카락처럼 가는 가로줄 · 세로줄(도형은 이만큼 가늘어지지 않아서 표의 선을 쓴다). */
const hair = (s, x, y, w, color = INK, line = 0.14) => s.items.push({ t: 'table', x: x + w / 2, y: ((y + 0.5) / s.H) * 100, w, h: 100 / s.H, size: 0.5, cols: [1], rows: [1], cells: [{ ...NONE, bt: 1 }], line, lc: color });
/** 신문의 단: 칸마다 [작은 제목, 글]. 칸 사이에 가는 줄이 선다. */
const columns = (s, list, x, y, w, h, size, color = INK, cols = list.map(() => 1)) => s.items.push({
  t: 'table', x: x + w / 2 - size * 0.25, y: ((y + h / 2) / s.H) * 100, w: w + size * 0.5, h: (h / s.H) * 100, size, color, lc: color, line: 0.14, font: SERIF, align: 'l', valign: 'top',
  cols, rows: [1],
  cells: list.map(([title, body], i) => ({ ...NONE, ...(i ? { bl: 1 } : {}), text: `${title}\n${body}`, runs: [{ s: 0, e: title.length, b: true }] })),
});

function newsFront(a) {
  const s = sheet(a), H = s.H, side = s.pick(13, 15, 17), R = 100 - side, x = s.pick(5, 5, 6), w = R - x - 4, small = s.pick(2.7, 2.9, 3.6), name = side * 0.74;
  s.rect(R, 0, side, H, T);
  s.text('학\n급\n신\n문', R, 2.6, side, name, { font: SERIF, bold: true, color: W, align: 'c', lh: s.pick(1.1, 1.12, 1.25) });
  s.rect(R, H - side * 0.72, side, side * 0.72, INK);
  s.text('호외', R, H - side * 0.72 + side * 0.09, side, name * 0.56, { font: SERIF, bold: true, color: P, align: 'c', lh: 1.2 });
  const top = s.pick(3.2, 4, 7);
  s.text('2027년 7월 9일 금요일', x, top, w / 2, small, { color: INK, font: SERIF });
  s.text('3학년 2반', x + w / 2, top, w / 2, small, { color: INK, font: SERIF, align: 'r' });
  const y0 = top + small * 1.3 + 1;
  hair(s, x, y0, w, INK, 0.35);
  const size = s.pick(14, 19.4, 19), y1 = y0 + 1;
  const end = s.text('거북이\n돌아왔다', x - 0.6, y1, w + 3, size, { font: SERIF, bold: true, color: INK, lh: 1.08, fit: false });
  const news = [['사흘 만에 찾았다', '사라졌던 보리는\n그림책 뒤에 있었다.'], ['다친 곳은 없다', '상추 두 장을 먹고\n물속에서 푹 쉬었다.'], ['당번을 늘린다', '이제 둘씩 짝지어\n아침저녁 돌본다.']];
  if (s.mode === 'wide') {
    // 셋째 단과 사진의 왼쪽을 맞춘다
    const foot = 14.6, body = 2.8, px = 59.4, low = H - foot - 2.6, third = px - x;
    s.rect(px, y1 + 1, x + w - px, low - y1 - 1, T);
    s.text('사진을 넣어요', px + 1.8, low - 4.8, 19, 2.6, { color: W });
    if (H > 62) s.text('사라진 지 사흘 만인 금요일 아침,\n3모둠 하늘이가 가장 먼저 봤다.', x, end + 2.6, 50, 3.7, { font: SERIF, color: INK, bold: true, lh: 1.4 });
    hair(s, x, H - foot - 1, w, INK);
    columns(s, news, x, H - foot, w, foot - 2.6, body, INK, [third / 2, third / 2, w + body * 0.5 - third]);
    return s.items;
  }
  const foot = s.pick(0, 19, 67), py = end + 2;
  s.rect(x, py, w, H - foot - py - 3, T);
  s.text('사진을 넣어요', x + 2, H - foot - 5 - small * 1.3, 40, small, { color: W });
  if (s.mode === 'even') columns(s, news.slice(0, 2), x, H - foot, w, foot - 4, 3.1);
  else news.forEach((n, i) => { if (i) hair(s, x, H - foot + i * 21.6 - 1.4, w); columns(s, [n], x, H - foot + i * 21.6, w, 18, 4.1); });
  return s.items;
}

function newsTalk(a) {
  // 사진 자리에 얹은 큰 따옴표가 이 쪽의 얼굴이다. 따온 말에는 따옴표를 다시 적지 않는다.
  const s = sheet(a), H = s.H, who = '처음 본 사람, 3모둠 하늘이', said = '책을 꺼내는데\n돌이 걸어갔어요';
  const qa = [['어디에서 봤나요?', '책꽂이 맨 아래 칸이요.\n그림책 뒤에 있었어요.'], ['그때 어떻게 했나요?', '소리 안 내고 선생님을\n손짓으로 불렀어요.']];
  if (s.mode === 'wide') {
    s.rect(0, 0, 27, H, P);
    s.shape('quote', 4.4, 4, 18.5, 14.4, T);
    s.text('사진을 넣어요', 5, H - 7.4, 18, 2.6, { color: INK });
    s.text(who, 32, 3.4, 60, 2.9, { color: P, font: SERIF });
    hair(s, 32, 8.6, 63, P, 0.35);
    const size = 9.7;
    s.text(said, 32, (H - 8.6 - 17) / 2 + 8.2 - size * 1.2, 68, size, { font: SERIF, bold: true, color: P, lh: 1.2, fit: false });
    columns(s, qa, 32, H - 17, 63, 13, 3, P);
    return s.items;
  }
  const size = 13.4, foot = s.pick(0, 18, 60), quote = H - foot - size * 2.4 - s.pick(0, 3, 6), top = quote - s.pick(0, 8, 13), edge = top - s.pick(0, 4, 6), mark = Math.min(s.pick(0, 40, 46), (edge - 14) / 0.78);
  s.rect(0, 0, 100, edge, P);
  s.shape('quote', 5.4, s.pick(0, 5, 9), mark, mark * 0.78, T);
  s.text('사진을 넣어요', 54, edge - s.pick(0, 6.4, 9), 40, s.pick(0, 2.9, 3.8), { color: INK, align: 'r' });
  s.text(who, 6, top, 88, s.pick(0, 3.4, 4.6), { color: P, font: SERIF });
  hair(s, 6, top + s.pick(0, 6, 8.4), 88, P, 0.35);
  s.text(said, 5.4, quote, 94, size, { font: SERIF, bold: true, color: P, lh: 1.2, fit: false });
  if (s.mode === 'even') columns(s, qa, 6, H - foot, 88, foot - 4, 3.3, P);
  else qa.forEach((q, i) => { hair(s, 6, H - foot + i * 27, 88, P); columns(s, [q], 6, H - foot + i * 27 + 2, 88, 22, 5, P); });
  return s.items;
}

function newsCount(a) {
  const s = sheet(a), H = s.H, x = s.pick(5, 6, 6), right = s.pick(38, 50, 50), tail = s.pick(95, 94, 94) - right;
  const chart = { kind: 'hbar', labels: ['책꽂이', '사물함', '화분 사이', '신발장'], series: [{ name: '찾아본 사람', values: [9, 6, 5, 4] }], palette: 'mono', unit: '명', color: INK };
  const small = s.pick(2.9, 3.2, 4.4), body = '화요일 아침에 사라져\n금요일 아침에 돌아왔다.', where = '스물네 명이 찾아본 곳';
  const y0 = s.pick(8.4, 9.4, 14.4), big = s.pick(28, 30), n = s.pick(0.6, -0.4, 4);
  s.text('72', x - 1.4, n, 42, big, { font: SERIF, bold: true, color: T, lh: 1.45, fit: false });
  s.text('숫자로 보는 기사', right, s.pick(3.2, 4, 7), tail, small, { color: INK, font: SERIF });
  hair(s, right, y0, tail, INK, 0.35);
  if (s.mode === 'wide') {
    const y = s.text('시간 만의 만남', x, n + 37, 31, 4.6, { font: SERIF, bold: true, color: INK, lh: 1.3 });
    s.text(body, x, y + 0.4, 33.4, 2.9, { font: SERIF, color: INK, lh: 1.42 });
    s.text(where, right, y0 + 2, tail, 4.8, { font: SERIF, bold: true, color: INK, lh: 1.3 });
    s.chart(right - 1.6, y0 + 9.4, tail + 3.6, H - y0 - 11.6, chart);
    return s.items;
  }
  if (s.mode === 'even') {
    s.text('시간 만의\n만남', right, y0 + 3, tail, 7.8, { font: SERIF, bold: true, color: INK, lh: 1.2 });
    s.text(body, right, y0 + 23.6, tail, 3.2, { font: SERIF, color: INK, lh: 1.4 });
  } else {
    s.text('시간 만의 만남', x, n + 42, 88, 10, { font: SERIF, bold: true, color: INK, lh: 1.2 });
    s.text(body, x, n + 56, 88, 4.8, { font: SERIF, color: INK, lh: 1.45 });
  }
  const y = s.pick(0, a > 0.9 ? 47.4 : 50, 82);
  hair(s, x, y - 2, 100 - x * 2);
  s.text(where, x, y, 88, s.pick(0, 5.4, 6.8), { font: SERIF, bold: true, color: INK, lh: 1.3 });
  s.chart(x - 1.5, y + s.pick(0, 8, 11), 91, H - y - s.pick(0, 11, 17), chart);
  return s.items;
}

/** 쪽머리: 작은 글 한 줄과 굵은 줄. 줄의 y 를 돌려준다. */
const mast = (s, left, right, x, w, color) => {
  const small = s.pick(2.8, 3.2, 4.2), y = s.pick(3.2, 4, 7), line = y + small * 1.3 + 1.2;
  s.text(left, x, y, right ? w * 0.5 : w, small, { color, font: SERIF });
  if (right) s.text(right, x + w * 0.5, y, w * 0.5, small, { color, font: SERIF, align: 'r' });
  hair(s, x, line, w, color, 0.35);
  return line;
};

// 보리가 지나간 길: 교실 그림 위의 요일이 옆 표의 요일과 짝이다.
const DAYS = [['화', '창가 수조가 비었다'], ['수', '화분 흙에 발자국'], ['목', '사물함 앞에 물방울'], ['금', '책꽂이에서 발견']];
function newsWay(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', x = s.pick(5, 6), y0 = mast(s, '날마다 남은 흔적', '7월 6일부터 9일까지', x, 100 - x * 2, INK);
  const size = s.pick(7.6, 11.4), lx = wide ? 60 : x, lw = 100 - x - lx;
  const end = s.text(wide ? '보리가\n지나간 길' : '보리가 지나간 길', lx - 0.4, y0 + s.pick(1.8, 1.6, 4), lw + 2, size, { font: SERIF, bold: true, color: INK, lh: 1.16 });
  const body = s.pick(2.9, 3.7, 4.8), two = !wide && H < 115, listH = wide ? H - end - 4.6 : s.pick(0, two ? 17 : 35, 54), ly = wide ? end + 1.4 : H - listH - s.pick(0, 4, 9);
  const looks = {};
  // 정사각형에서는 두 줄로 접는다
  const lines = two ? [[...DAYS[0], ...DAYS[1]], [...DAYS[2], ...DAYS[3]]] : DAYS;
  lines.forEach((row, r) => row.forEach((_, c) => { looks[`${r}:${c}`] = { ...NONE, ...(r ? { bt: 1 } : {}), ...(c % 2 ? {} : { bold: true, z: s.pick(1.1, 1.3), color: T }) }; }));
  s.table(lines, lx, ly, lw, listH, { cols: two ? [1, 4.6, 1, 4.6] : [1, s.pick(5.6, 8)], size: two ? 3.4 : body, looks, font: SERIF, color: INK, lc: INK, line: 0.14, align: 'l' });
  const mx = x, my = wide ? y0 + 3 : end + s.pick(0, 2, 5), mw = wide ? 50 : 88, mh = wide ? H - my - 5 : ly - my - s.pick(0, 2.4, 6);
  const X = (u) => mx + mw * u, Yy = (v) => my + mh * v, u = Math.min(mw / 50, mh / 40), tag = s.pick(2.6, 3, 3.9);
  const mark = (text, cu, cv, color = INK) => s.text(text, X(cu) - 8, Yy(cv) - tag * 0.65, 16, tag, { font: SERIF, bold: true, color, align: 'c' });
  s.rect(mx, my, mw, mh, W, { line: 0.4, lc: INK });
  s.rect(X(0.3), my, mw * 0.4, mh * 0.035, INK);
  mark('칠판', 0.5, 0.1);
  for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) s.rect(X(0.32 + c * 0.2), Yy(0.23 + r * 0.2), mw * 0.16, mh * 0.13, P);
  s.rect(mx, Yy(0.12), mw * 0.15, mh * 0.17, T);
  mark('수조', 0.075, 0.205, W);
  s.dot(X(0.055), Yy(0.66), 5 * u, T);
  mark('화분', 0.1, 0.82);
  s.rect(X(0.24), Yy(0.86), mw * 0.42, mh * 0.14, INK);
  mark('사물함', 0.45, 0.93, W);
  s.rect(X(0.86), Yy(0.34), mw * 0.14, mh * 0.42, INK);
  s.text('책\n꽂\n이', X(0.93) - 5, Yy(0.55) - tag * 1.8, 10, tag, { font: SERIF, bold: true, color: W, align: 'c', lh: 1.2 });
  // 발자국은 요일 사이에만 찍는다
  const stops = [[0.235, 0.2], [0.195, 0.66], [0.47, 0.765], [0.785, 0.55]];
  stops.slice(1).forEach(([bu, bv], i) => {
    const [au, av] = stops[i], dx = mw * (bu - au), dy = mh * (bv - av), far = Math.hypot(dx, dy), pad = 3 * u;
    for (let k = 1; k <= 3; k++) { const t = (pad + ((far - pad * 2) * k) / 4) / far; s.dot(X(au) + dx * t, Yy(av) + dy * t, Math.max(2, 1.4 * u), T); }
  });
  stops.forEach(([cu, cv], i) => {
    const d = 6.4 * u, f = d * 0.56;
    s.dot(X(cu), Yy(cv), d, i === 3 ? T : P, { line: 0.4, lc: i === 3 ? T : INK });
    s.text(DAYS[i][0], X(cu) - 5, Yy(cv) - f * 0.65, 10, f, { font: SERIF, bold: true, color: i === 3 ? W : INK, align: 'c' });
  });
  return s.items;
}

// 이름 두 글자 사이에 보리가 앉는다.
const FACTS = [['나이', '네 살'], ['등딱지 길이', '17cm'], ['좋아하는 것', '상추와 햇볕'], ['싫어하는 것', '큰 소리']];
function newsWho(a) {
  const s = sheet(a), H = s.H, x = s.pick(5, 6), w = 100 - x * 2, y0 = mast(s, '우리 반 식구를 소개합니다', '', x, w, P);
  const facts = (list, fy, fh, size) => {
    const looks = {};
    list.forEach((_, c) => { looks[`0:${c}`] = { ...NONE, ...(c ? { bl: 1 } : {}), valign: 'bottom' }; looks[`1:${c}`] = { ...NONE, ...(c ? { bl: 1 } : {}), bold: true, z: 1.25, valign: 'top' }; });
    s.table([list.map((f) => f[0]), list.map((f) => f[1])], x - size * 0.25, fy, w + size * 0.5, fh, { rows: [0.8, 1], size, looks, font: SERIF, color: P, lc: P, line: 0.14, align: 'l' });
  };
  const name = (text, nx, ny, size) => s.text(text, nx, ny, size * 1.04, size, { font: SERIF, bold: true, color: P, lh: 1.1, fit: false });
  if (s.mode === 'wide') {
    const foot = 15, size = 26, mid = (y0 + H - foot) / 2 - 1.8, turtle = Math.min(100 - x * 2 - size * 2, H - foot - y0 - 4);
    name('보', x - 1, mid - size * 0.57, size);
    name('리', 100 - x - size + 1, mid - size * 0.57, size);
    s.art('fe:turtle', 50 - turtle / 2, mid - turtle / 2, turtle);
    hair(s, x, H - foot, w, P);
    facts(FACTS, H - foot + 1.4, foot - 4, 2.9);
    return s.items;
  }
  const each = s.pick(0, 17, 25), foot = each * 2 + s.pick(0, 3, 8), mid = (y0 + H - foot) / 2, size = Math.min(30, (H - foot - y0 - 1) / 2.34), turtle = 56, body = s.pick(0, 3.7, 4.8);
  name('보', x - 1, mid - size * 1.12, size);
  name('리', x - 1, mid, size);
  s.art('fe:turtle', 39, mid - turtle / 2, turtle);
  [0, 1].forEach((i) => { hair(s, x, H - foot + each * i, w, P); facts(FACTS.slice(i * 2, i * 2 + 2), H - foot + each * i + 1, each - 3, body); });
  return s.items;
}

const WEEK = ['월', '화', '수', '목', '금'];
function newsCare(a) {
  // 번호 차례로 둘씩. 표의 숫자만 고치면 우리 반 당번표가 된다.
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', tall = s.mode === 'tall', side = 19, x = s.pick(side + 5, 6), w = 100 - s.pick(5, 6) - x;
  const pair = (n) => `${n}번\n${n + 1}번`, one = (n) => `${n}번, ${n + 1}번`;
  let top;
  if (wide) {
    s.rect(0, 0, side, H, INK);
    s.text('당\n번\n표', 0, (H - 14 * 3.6) / 2, side, 14, { font: SERIF, bold: true, color: P, align: 'c', lh: 1.2 });
    top = mast(s, '이제 둘씩 돌본다', '7월 12일부터', x, w, INK) + 1.4;
  } else {
    const band = s.pick(0, 23, 42), size = s.pick(0, 14.4, 16.6);
    s.rect(0, 0, 100, band, INK);
    s.text('돌봄 당번표', x - 0.6, band - size * 1.2 - s.pick(0, 2.6, 5), 92, size, { font: SERIF, bold: true, color: P, lh: 1.2 });
    top = band + s.pick(0, 2, 5);
  }
  const size = s.pick(2.9, H < 115 ? 3.6 : 4, 4.8), foot = s.pick(15.6, H < 115 ? 20 : 25, 34), looks = {};
  const lines = tall
    ? [['', '아침', '저녁'], ...WEEK.map((d, i) => [d, one(i * 4 + 1), one(i * 4 + 3)])]
    : [['', ...WEEK], ['아침', ...WEEK.map((_, i) => pair(i * 4 + 1))], ['저녁', ...WEEK.map((_, i) => pair(i * 4 + 3))]];
  lines.forEach((row, r) => row.forEach((_, c) => {
    const day = tall ? c === 0 && r : r === 0 && c, slot = tall ? r === 0 : c === 0;
    looks[`${r}:${c}`] = { ...NONE, ...(r ? { bt: 1 } : {}), ...(c && !tall ? { bl: 1 } : {}), ...(day ? { bold: true, z: tall ? 1.6 : 2, color: T } : slot ? { bold: true } : {}) };
  }));
  s.table(lines, x, top, w, H - foot - top - 1, { cols: tall ? [1, 2.4, 2.4] : [1.05, 1, 1, 1, 1, 1], rows: tall ? [0.7, 1, 1, 1, 1, 1] : [0.86, 1, 1], size, looks, font: SERIF, color: INK, lc: INK, line: 0.14 });
  hair(s, x, H - foot, w, INK, 0.35);
  columns(s, [['아침에 할 일', '상추 한 장을 주고\n물 온도를 적는다.'], ['저녁에 할 일', '수조 뚜껑을 닫고\n걸쇠를 꼭 건다.']], x, H - foot + 1.2, w, foot - s.pick(3, 5, 9), s.pick(2.9, 3.6, 4.8));
  return s.items;
}

// 낱말 풀이. 숫자는 낱말이 시작하는 칸, 점은 빈칸, #은 막힌 칸이다.
// 답: 가로 1 거북이, 3 기록장, 5 그림물감 / 세로 1 거울, 2 이야기, 4 장난감
const PUZZLE = ['1.2##', '.#.##', '##3.4', '####.', '#5...'];
const CLUES = [
  ['가로 1', '보리는 이 동물이다'], ['가로 3', '날마다 적는 공책'], ['가로 5', '붓으로 칠하는 재료'],
  ['세로 1', '얼굴을 비추는 물건'], ['세로 2', '잠들기 전에 듣는 것'], ['세로 4', '인형, 팽이, 블록'],
];
function newsQuiz(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', x = s.pick(5, 6), looks = {};
  const lines = PUZZLE.map((row, r) => [...row].map((ch, c) => {
    looks[`${r}:${c}`] = ch === '#' ? { bgc: T } : { bgc: W, align: 'l', valign: 'top' };
    return /\d/.test(ch) ? ch : '';
  }));
  const board = (bx, by, side) => s.table(lines, bx, by, side, side, { size: s.pick(2.8, 3, 4), looks, font: SERIF, color: INK, lc: INK, line: 0.3 });
  const clues = (cx, cy, cw, ch, size) => {
    // 정사각형에서는 가로와 세로를 나란히 놓는다
    const look = {}, pairs = !wide && H < 115, rows = pairs ? [0, 1, 2].map((r) => [...CLUES[r], ...CLUES[r + 3]]) : CLUES;
    rows.forEach((row, r) => row.forEach((_, c) => { look[`${r}:${c}`] = { ...NONE, ...(r % 3 ? {} : { bt: 1 }), ...(c % 2 ? {} : { bold: true, color: T }) }; }));
    s.table(rows, cx, cy, cw, ch, { cols: pairs ? [1, 2.5, 1, 2.5] : [1, s.pick(2.7, 3)], size, looks: look, font: SERIF, color: INK, lc: INK, line: 0.14, align: 'l' });
  };
  if (wide) {
    const side = Math.min(H - 10, 48), rx = x + side + 5, rw = 95 - rx;
    board(x, (H - side) / 2, side);
    const y0 = mast(s, '쉬는 시간', '답은 다음 호에', rx, rw, INK);
    const end = s.text('낱말 풀이', rx - 0.4, y0 + 1.4, rw + 1, 8.4, { font: SERIF, bold: true, color: INK, lh: 1.2 });
    clues(rx, end + 1, rw, H - end - 5, 2.7);
    return s.items;
  }
  // 제목을 세로로 세워 칸 옆에 둔다
  const by = mast(s, '쉬는 시간', '답은 다음 호에', x, 88, INK) + s.pick(0, 3, 6), square = H < 115, side = square ? 55 : s.pick(0, H < 133 ? 58 : 64, 68), foot = s.pick(0, 4, 9);
  if (square) {
    s.text('낱\n말', x - 0.6, by - 1, 17, 15.4, { font: SERIF, bold: true, color: INK, lh: 1.16 });
    s.text('풀\n이', x + 13.8, by + 18.6, 17, 15.4, { font: SERIF, bold: true, color: INK, lh: 1.16 });
  } else s.text('낱\n말\n풀\n이', x - 0.6, by - 1.4, 17, side * 0.229, { font: SERIF, bold: true, color: INK, lh: 1.12, fit: false });
  board(94 - side, by, side);
  const cy = by + side + s.pick(0, square ? 3 : 5, 7), room = H - cy - foot;
  clues(x, cy, 88, room, s.pick(0, square ? 3 : 3.6, 5));
  return s.items;
}

function newsNext(a) {
  const s = sheet(a), H = s.H, x = s.pick(5, 6, 6), small = s.pick(2.9, 3.4, 4.6);
  const rows = ['보리의 여름 방학', '텃밭 토마토 세어 보기', '낱말 풀이의 답'];
  const list = (lx, y, w, step, size) => rows.forEach((row, i) => { if (i) hair(s, lx, y + step * i, w, P); s.text(row, lx, y + step * i + (step - size * 1.3) / 2, w, size, { font: SERIF, bold: true, color: P }); });
  s.text('다음 호 나오는 날', x, s.pick(3.2, 4, 7), 50, small, { color: P, font: SERIF });
  const y0 = s.pick(8.4, 9.8, 15);
  hair(s, x, y0, 100 - x * 2, P, 0.35);
  const ad = '기자 두 명을 찾습니다', how = '교실 뒤 노란 상자에\n이름을 써서 넣어 주세요.';
  if (s.mode === 'wide') {
    s.text('8월\n27일', x - 1, y0 + 1.4, 50, Math.min(20.5, (H - y0) * 0.41), { font: SERIF, bold: true, color: P, lh: 1.08, fit: false });
    const box = H * 0.37;
    list(52, y0 + 1, 43, (H - box - y0 - 2) / 3, 4.2);
    s.rect(52, H - box, 48, box, T);
    const y = s.text(ad, 55, H - box + 3.4, 42, 4.6, { font: SERIF, bold: true, color: W, lh: 1.3 });
    s.text(how, 55, y + 1.2, 42, 2.8, { font: SERIF, color: W, lh: 1.45 });
    return s.items;
  }
  const end = s.text(a > 0.9 ? '8월 27일' : '8월\n27일', x - 1.2, y0 + s.pick(0, a > 0.9 ? 1.6 : 0.6, 3), 94, s.pick(0, a > 0.9 ? 20.4 : 24, 30), { font: SERIF, bold: true, color: P, lh: 1.08, fit: false });
  const box = s.pick(0, 24, 42), step = (H - box - end - s.pick(0, 3, 8)) / 3;
  hair(s, x, end + s.pick(0, 1, 4), 88, P);
  list(x, end + s.pick(0, 1.4, 5), 88, step, s.pick(0, 5.2, 6.8));
  s.rect(0, H - box, 100, box, T);
  const y = s.text(ad, x, H - box + s.pick(0, 4, 7), 88, s.pick(0, 5.6, 7.4), { font: SERIF, bold: true, color: W, lh: 1.3 });
  s.text(how, x, y + 1.2, 88, s.pick(0, 3.3, 4.6), { font: SERIF, color: W, lh: 1.45 });
  return s.items;
}

export const TYPE = [
  ...family('poster', '활자 포스터', '교내 수업 공개나 행사를 크게 알릴 때', [
    ['cover', '표지', Y, posterCover], ['order', '하루 순서', W, posterOrder], ['bridge', '숫자와 차트', W, posterBridge], ['one', '볼 것 하나', Y, posterOne],
    ['ask', '큰 물음', K, posterAsk], ['last', '지난해 기록 표', W, posterLast], ['meet', '나눔 모임 활동', K, posterMeet], ['end', '마무리', G, posterEnd],
  ]),
  ...family('news', '학급 신문', '우리 반 소식을 신문처럼 전할 때', [
    ['cover', '1면', P, newsFront], ['talk', '인터뷰', T, newsTalk], ['way', '교실 지도', P, newsWay], ['count', '숫자로 보는 기사', W, newsCount],
    ['who', '식구 소개', T, newsWho], ['care', '당번표', W, newsCare], ['quiz', '낱말 풀이', P, newsQuiz], ['next', '다음 호 안내', INK, newsNext],
  ]),
];
