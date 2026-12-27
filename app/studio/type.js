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
    s.rect(0, cut + 0.4, 100, H - cut, Y);
    s.text('5.19', 63.5, top + size * 0.02, 34, 15, { bold: true, color: W, lh: 1 });
    s.text(note, 64, top + size * 0.02 + 15.6, 32, 2.9, { color: W, bold: true, lh: 1.25 });
    s.text('수업', 5, top, 46, size, { bold: true, color: K, lh: 1.105, fit: false });
    s.text('나눔의 날', 5, cut, 94, size, { bold: true, color: K, lh: 1.105, fit: false });
    return s.items;
  }
  const size = 23.4, top = H - size * 2.12 - s.pick(0, 4, 9), cut = top - 0.4, small = s.pick(0, a > 0.9 ? 3.8 : 4.4, 5.4), y = s.pick(0, a > 0.9 ? 5 : 9);
  slab(s, 6, cut, 110, cut / COS + 42, 10, K);
  s.rect(0, cut, 100, H - cut, Y);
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
    s.text(where, tx, ty + big * 1.2, end - tx, small, { color: K, lh: 1.35 });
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
    const size = Math.min(15.4, H * 0.27), top = (H - size * 3 * 1.08) / 2, cx = H > 62 ? 103.5 : 101, cy = H / 2, r = 34;
    wedge(s, cx, cy, r, W, true, false);
    wedge(s, cx, cy, r, Y, true, true);
    s.text('오늘 누가\n가장 많이\n말했나요?', 5, top, 70, size, { bold: true, color: Y, lh: 1.08, fit: false });
    s.text(ours, 77, cy - 3 - 3.3 * 2.7, 20, 3.3, { bold: true, color: K, lh: 1.35 });
    s.text(theirs, 77, cy + 3, 20, 3.3, { bold: true, color: K, lh: 1.35 });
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
  const news = [['사흘 만에 찾았다', '사라졌던 보리는\n책꽂이 뒤에 있었다.'], ['다친 곳은 없다', '상추 두 장을 먹고\n물속에서 푹 쉬었다.'], ['당번을 늘린다', '이제 둘씩 짝지어\n아침저녁 돌본다.']];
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
    s.text(body, x, y + 0.4, 34, 2.7, { font: SERIF, color: INK, lh: 1.42 });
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

function newsNext(a) {
  const s = sheet(a), H = s.H, x = s.pick(5, 6, 6), small = s.pick(2.9, 3.4, 4.6);
  const rows = ['보리의 여름 방학', '텃밭 토마토 세어 보기', '개학 날 급식 차림표'];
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
    ['cover', '표지', Y, posterCover], ['order', '하루 순서', W, posterOrder], ['ask', '큰 물음', K, posterAsk], ['end', '마무리', G, posterEnd],
  ]),
  ...family('news', '학급 신문', '우리 반 소식을 신문처럼 전할 때', [
    ['cover', '1면', P, newsFront], ['talk', '인터뷰', T, newsTalk], ['count', '숫자로 보는 기사', W, newsCount], ['next', '다음 호 안내', INK, newsNext],
  ]),
];
