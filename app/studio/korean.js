// 우리 옛 멋을 요즘 감각으로 옮긴 두 벌: 조각보(면을 잇는 색 조각) · 먹과 여백(시 속의 공 하나가 쪽마다 자리를 옮긴다).
import { sheet, family, SERIF } from './kit.js';

// ---- 조각보 ----
const MOSI = '#F3F1EA', JJOK = '#1F3B70', HONG = '#C23B2E', CHIJA = '#EFB02E', OK = '#9CC8B5', JAJU = '#6A2848';
const GAP = 0.8;   // 조각 사이의 틈

/** 조각을 놓는 붓. 장의 가장자리에 닿은 조각은 밖으로 조금 더 나가 틈이 남지 않게 한다. */
function cloth(s) {
  const patch = (x, y, w, h, color, more) => {
    const l = x <= 0.01 ? -1 : x + GAP / 2, t = y <= 0.01 ? -1 : y + GAP / 2;
    const r = x + w >= 99.99 ? 101 : x + w - GAP / 2, b = y + h >= s.H - 0.01 ? s.H + 1 : y + h - GAP / 2;
    return s.rect(l, t, r - l, b - t, color, more);
  };
  // 네모를 어슷하게 자른 세모. corner: 직각이 놓이는 모서리(tl · tr · bl · br)
  const half = (x, y, side, corner, color, more) => {
    const leg = side - GAP * 1.7, right = corner[1] === 'r', low = corner[0] === 'b';
    const cx = right ? x + side - GAP / 2 - leg / 4 : x + GAP / 2 + leg / 4, cy = low ? y + side - GAP / 2 - leg / 4 : y + GAP / 2 + leg / 4;
    const w = (leg * Math.SQRT2) / 0.96, h = leg / Math.SQRT2 / 0.96;
    return s.shape('tri', cx - w / 2, cy - h / 2, w, h, color, { rot: { tl: -45, tr: 45, br: 135, bl: -135 }[corner], ...more });
  };
  /** 어슷하게 나눈 네모 한 칸. up 이면 왼쪽 아래에서 오른쪽 위로 자른다. o1 · o2 는 비치는 정도 */
  const pair = (x, y, side, one, two, up = true, o1 = 100, o2 = 100) => { half(x, y, side, up ? 'tl' : 'tr', one, { op: o1 }); half(x, y, side, up ? 'br' : 'bl', two, { op: o2 }); };
  /** 바느질 땀: 두 점을 잇는다. 땀의 길이가 어디에서나 비슷하게, 긴 곳은 여러 도막으로 짧은 곳은 한 땀씩 놓는다. */
  const stitch = (x1, y1, x2, y2, color) => {
    const len = Math.hypot(x2 - x1, y2 - y1), h = 0.62, rot = Math.round((Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI);
    const n = len < 11 ? Math.max(1, Math.round(len / 3.4)) : Math.max(1, Math.round(len / 25)), step = len / n;
    for (let i = 0; i < n; i++) {
      const at = (i + 0.5) / n, cx = x1 + (x2 - x1) * at, cy = y1 + (y2 - y1) * at;
      if (len < 11) s.tile(cx - 1, cy - h / 2, 2, h, color, h / 2, { rot });
      else { const w = step - 1; s.shape('dash', cx - w / 2, cy - h / 2, w, h, color, { rot }); }
    }
  };
  return { patch, half, pair, stitch };
}

function jogakCover(a) {
  const s = sheet(a), { H } = s, { patch, pair, half } = cloth(s);
  const title = '우리 지역\n문화유산\n답사', who = '5학년 2반';
  if (s.mode === 'wide') {
    const low = H - 13;
    patch(0, 0, 60, low, JJOK);
    patch(60, 0, 16, 10, OK, { op: 50 }); pair(76, 0, 10, CHIJA, HONG); patch(86, 0, 14, 22, OK);
    patch(60, 10, 9, 19, CHIJA, { op: 55 }); patch(69, 10, 17, 12, JJOK, { op: 14 });
    patch(60, 29, 9, low - 29, JAJU); patch(69, 22, 17, low - 22, HONG);
    pair(86, 22, 14, JJOK, CHIJA, false, 100, 60); patch(86, 36, 14, low - 36, JAJU, { op: 22 });
    half(60, 10, 26, 'br', CHIJA, { op: 58 });
    patch(0, low, 34, 13, CHIJA); pair(34, low, 13, HONG, OK, true, 100, 55); patch(47, low, 27, 13, OK, { op: 60 });
    pair(74, low, 13, JAJU, JJOK, false, 100, 20); patch(87, low, 13, 13, CHIJA, { op: 70 });
    s.text(title, 7, 3.4, 50, 11.8, { bold: true, color: MOSI, lh: 1.06 });
    s.text('2027년 10월 15일', 7, low + 4.4, 26, 3, { bold: true, color: JJOK });
    s.text(who, 50.5, low + 4.4, 22, 3, { bold: true, color: JJOK });
    return s.items;
  }
  if (s.mode === 'even') {
    const top = H * 0.57, rest = H - top, q = Math.min(rest * 0.58, 30);
    patch(0, 0, 80, top, JJOK);
    patch(80, 0, 20, top * 0.3, OK); patch(80, top * 0.3, 20, top * 0.7 - 20, CHIJA, { op: 55 }); pair(80, top - 20, 20, HONG, JAJU, true, 100, 25);
    patch(0, top, 50, q, CHIJA); pair(50, top, q, HONG, OK, false, 100, 60); patch(50 + q, top, 50 - q, q * 0.55, JJOK, { op: 14 }); patch(50 + q, top + q * 0.55, 50 - q, rest - q * 0.55, JAJU);
    patch(0, top + q, 34, rest - q, OK, { op: 50 }); patch(34, top + q, 16 + q, rest - q, HONG);
    half(100 - q * 1.2, top, q * 1.2, 'tr', CHIJA, { op: 50 });
    s.text(title, 7, 7, 72, Math.min(15.4, (top - 12) / 3.24), { bold: true, color: MOSI, lh: 1.08 });
    s.text('2027년 10월 15일', 7, top + 5, 40, 4, { bold: true, color: JJOK });
    s.text(who, 7, top + q + 4, 26, 4, { bold: true, color: JJOK });
    return s.items;
  }
  const top = H * 0.45, r1 = 36, r2 = 26, y2 = top + r1, y3 = y2 + r2, q = Math.min(H - y3, 48);
  patch(0, 0, 100, top, JJOK);
  patch(0, top, 48, r1, CHIJA); pair(48, top, 36, HONG, OK, false, 100, 60); patch(84, top, 16, r1 + 10, JJOK, { op: 14 });
  patch(0, y2, 26, r2, JAJU); patch(26, y2, 58, r2, OK, { op: 55 }); patch(84, y2 + 10, 16, H - y2 - 10, HONG);
  pair(0, y3, q, CHIJA, JJOK, true, 60, 100); if (H - y3 - q > 2) patch(0, y3 + q, q, H - y3 - q, HONG);
  patch(q, y3, 84 - q, 16, HONG, { op: 85 }); patch(q, y3 + 16, 84 - q, H - y3 - 16, CHIJA, { op: 70 });
  half(58, y2, 42, 'br', CHIJA, { op: 55 });
  s.text(title, 7, 11, 86, 19.4, { bold: true, color: MOSI, lh: 1.08 });
  s.text('2027년\n10월 15일', 7, top + 7, 38, 5.4, { bold: true, color: JJOK });
  s.text(who, 31, y2 + 5, 40, 5.4, { bold: true, color: JJOK });
  return s.items;
}

const STOPS = [
  { name: '향교', time: '9시 30분', todo: '마루에 앉아\n책을 읽어요', bg: OK },
  { name: '돌다리', time: '10시 40분', todo: '돌을 세며\n천천히 건너요', bg: CHIJA },
  { name: '산성', time: '오후 1시', todo: '성벽을 따라\n한 바퀴 돌아요', bg: MOSI },
];
const WALKS = ['걸어서\n15분', '버스로\n20분'];

function jogakRoute(a) {
  const s = sheet(a), { H } = s, { patch, pair, stitch } = cloth(s);
  if (s.mode === 'wide') {
    s.text('세 곳을 잇는 답사 길', 7, 5.4, 68, 6.8, { bold: true, color: MOSI, lh: 1.1 });
    const xs = [0, 40, 77], ws = [27, 24, 23], low = H - 56.25, tops = [25, 20, 15].map((t) => t + Math.min(low * 0.4, 5)), ends = [H, H - 7, H - 9];
    const line = tops.map((t) => t + 8);
    STOPS.forEach((p, i) => {
      const x = xs[i], t = tops[i], left = i ? x + 3 : 7, w = ws[i] - (i ? 3 : 7);
      patch(x, t, ws[i], ends[i] - t, p.bg);
      s.text(p.time, left, t + 2.6, w, 2.9, { bold: true, color: JJOK });
      stitch(left + 2, line[i], x + ws[i], line[i], HONG);
      s.dot(left + 1.1, line[i], 2.2, HONG);
      s.text(p.name, left, line[i] + 2.2, w, 6.6, { bold: true, color: JJOK, lh: 1.1 });
      s.text(p.todo, left, line[i] + 10.6, w, 2.8, { color: JJOK, lh: 1.4 });
    });
    patch(27, tops[0] - 3, 13, H - tops[0] + 3, JAJU); patch(64, tops[1] - 3, 13, H - tops[1] + 3, HONG);
    patch(40, H - 7, 24, 7, OK, { op: 40 }); patch(77, H - 9, 9, 9, JAJU); patch(86, H - 9, 14, 9, CHIJA);
    pair(77, 0, tops[2], OK, HONG, true, 55, 100); patch(77 + tops[2], 0, 23 - tops[2], tops[2], CHIJA, { op: 85 });
    stitch(27, line[0], 40, line[1], MOSI); stitch(64, line[1], 77, line[2], MOSI);
    s.text(WALKS[0], 29.6, line[1] + 15, 9.6, 3, { bold: true, color: MOSI });
    s.text(WALKS[1], 66.6, line[1] + 15, 9.6, 3, { bold: true, color: MOSI });
    return s.items;
  }
  const flat = H < 112, wide = 64, side = 36;
  const end = s.text(flat ? '세 곳을 잇는 답사 길' : '세 곳을 잇는\n답사 길', 7, s.pick(0, 6, 11), 88, s.pick(0, flat ? 8.6 : 11.4, 15), { bold: true, color: MOSI, lh: 1.1 }) + s.pick(0, flat ? 3.4 : 5, 8);
  const row = (H - end) / 3, big = s.pick(0, flat ? 7.8 : 9, 10), small = s.pick(0, flat ? 3.3 : 3.7, 4.5);
  const y = [0, 1, 2].map((i) => end + row * i), drop = s.pick(0, 4.2, 7.5), line = y.map((v) => v + drop);
  patch(wide, y[0], side, row, JAJU); patch(0, y[1], side, row, HONG);
  patch(wide, y[2], side, row * 0.45, OK, { op: 45 }); patch(wide, y[2] + row * 0.45, side, row * 0.55, CHIJA);
  STOPS.forEach((p, i) => {
    const x = i === 1 ? side : 0, left = i === 1 ? x + 5 : 7, t = line[i] + s.pick(0, 2, 4);
    patch(x, y[i], wide, row, p.bg);
    s.text(p.name, left, t, 40, big, { bold: true, color: JJOK, lh: 1.1 });
    s.text(p.time, left + big * (p.name.length + 0.35), t + big * 0.95 - small * 1.05, x + wide - left - big * (p.name.length + 0.35) - 0.5, small, { bold: true, color: JJOK });
    s.text(p.todo, left, t + big * 1.15 + s.pick(0, 0.2, 2), wide - 12, small, { color: JJOK, lh: 1.35 });
  });
  const r = 86, l = s.pick(0, 18, 15.5);
  stitch(9.5, line[0], wide, line[0], HONG); stitch(wide, line[0], r, line[0], MOSI); stitch(r, line[0], r, y[1], MOSI);
  stitch(r, y[1], r, line[1], HONG); stitch(side, line[1], r - 2, line[1], HONG);
  stitch(l, line[1], side, line[1], MOSI); stitch(l, line[1], l, y[2], MOSI); stitch(l, y[2], l, line[2], HONG); stitch(l + 2, line[2], wide - 8, line[2], HONG);
  s.dot(8.4, line[0], 2.8, HONG); s.dot(r, line[1], 2.8, HONG); s.dot(wide - 7, line[2], 2.8, HONG);
  s.text(WALKS[0], wide + 4, y[1] - small * 3.5, 17, small, { bold: true, color: MOSI });
  s.text(WALKS[1], l + 3, y[2] - small * 3.5, 15, small, { bold: true, color: MOSI });
  return s.items;
}

const SEE = [
  ['아치 문', '돌을 둥글게 쌓아\n무게를 나눠요', HONG, MOSI],
  ['성벽', '아래로 갈수록\n돌이 커져요', JAJU, MOSI],
  ['문 위 누각', '나무 기둥이\n지붕을 받쳐요', CHIJA, JJOK],
];

function jogakLook(a) {
  const s = sheet(a), { H } = s, { patch, pair } = cloth(s);
  const mark = (i, x, y, m) => { s.rect(x, y, m, m, SEE[i][2]); s.text(String(i + 1), x, y + m * 0.1, m, m * 0.62, { bold: true, color: SEE[i][3], align: 'c' }); };
  if (s.mode === 'wide') {
    const low = H - 18.5;
    patch(42, 0, 46, low, OK);
    patch(88, 0, 12, 14, CHIJA, { op: 60 }); patch(88, 14, 12, low - 26, HONG); pair(88, low - 12, 12, JJOK, JAJU, true, 100, 25);
    s.text('산성\n남문', 7, 3.6, 34, 15.4, { bold: true, color: JJOK, lh: 1.05 });
    s.text('사진을 넣어요', 45, low - 6.6, 24, 3, { color: JJOK });
    [[62, 17], [48, 23], [68, 5]].forEach(([x, y], i) => mark(i, x, y, 4.6));
    [7, 42, 71].forEach((x, i) => {
      mark(i, x, low + 3.6, 4.6);
      s.text(SEE[i][0], x + 6.4, low + 3.4, 23, 3.8, { bold: true, color: JJOK });
      s.text(SEE[i][1], x + 6.4, low + 8.6, 22.5, 2.8, { color: JJOK, lh: 1.35 });
    });
    return s.items;
  }
  const photo = H * s.pick(0, 0.42, 0.42), side = s.pick(0, 18, 22), m = s.pick(0, 6.4, 9);
  patch(0, 0, 100 - side, photo, OK);
  patch(100 - side, 0, side, photo * 0.36, CHIJA, { op: 60 }); patch(100 - side, photo * 0.36, side, photo * 0.64 - side, HONG); pair(100 - side, photo - side, side, JJOK, JAJU, true, 100, 25);
  s.text('사진을 넣어요', 7, photo - s.pick(0, 8, 12), 40, s.pick(0, 3.4, 4.6), { color: JJOK });
  [[40, 0.5], [14, 0.56], [52, 0.16]].forEach(([x, y], i) => mark(i, x, photo * y, m));
  const end = s.text('산성 남문', 7, photo + s.pick(0, 2.5, 6), 88, s.pick(0, H < 112 ? 15 : 19.5, 19.8), { bold: true, color: JJOK, lh: 1.1 }) + s.pick(0, 3, 7);
  const step = (H - end - s.pick(0, 2, 6)) / 3;
  SEE.forEach(([name, text], i) => {
    const y = end + step * i, small = s.pick(0, H < 112 ? 3.4 : 3.9, 4.8);
    mark(i, 7, y, m);
    s.text(name, 10 + m, y + m * 0.1, 32, s.pick(0, 4.4, 5.6), { bold: true, color: JJOK });
    s.text(text, 52, y, 46, small, { color: JJOK, lh: 1.35 });
  });
  return s.items;
}

function jogakFeel(a) {
  const s = sheet(a), { H } = s, { patch, pair, stitch } = cloth(s);
  const say = (x, y, w, text, who, size) => s.text(who, x, s.text(text, x, y, w, size, { bold: true, color: MOSI, lh: 1.35 }) + size * 0.25, w, Math.max(2.9, size * 0.68), { color: MOSI });
  // 아직 꿰매지 않은 조각: 둘레에 시침질만 해 두었다
  const empty = (x, y, w, h, size, inset) => {
    s.rect(x + GAP / 2, y + GAP / 2, w - GAP, h - GAP, MOSI);
    const l = x + inset, r = x + w - inset, t = y + inset, b = y + h - inset;
    stitch(l, t, r, t, HONG); stitch(l, b, r, b, HONG); stitch(l, t, l, b, HONG); stitch(r, t, r, b, HONG);
    s.text('남은 한 조각에\n내 느낌을 적어요', l + s.pick(2.3, 3.6), t + s.pick(2.6, H < 112 ? 2.6 : 3.4, 5), r - l - s.pick(3, 4), size, { bold: true, color: JJOK, lh: 1.35 });
  };
  if (s.mode === 'wide') {
    const mid = H * 0.42;
    s.text('가장 오래\n기억에 남은 것', 7, 5.4, 48, 7.4, { bold: true, color: JJOK, lh: 1.12 });
    patch(52, 0, 48, mid, JJOK);
    patch(26, mid, 38, H - mid, HONG);
    patch(0, H - 26, 13, 26, OK); pair(13, H - 26, 13, JAJU, MOSI, true, 100, 55); patch(13, H - 13, 13, 13, JJOK);
    empty(64, mid, 29, H - mid - 9, 3.1, 2.4); patch(93, mid, 7, 14, OK); patch(93, mid + 14, 7, H - mid - 14, MOSI, { op: 45 }); patch(64, H - 9, 12, 9, JAJU); patch(76, H - 9, 17, 9, OK);
    say(56.4, 4.4, 41, '성벽 돌마다\n크기가 달라 놀랐다', '지우', 4.4);
    say(30, mid + 7, 33.6, '돌다리 아래\n물소리가 시원했다', '하람', 3.9);
    return s.items;
  }
  const flat = H < 112;
  const end = s.text('가장 오래\n기억에 남은 것', 7, s.pick(0, 6, 11), 88, s.pick(0, flat ? 10 : 12.6, 13.8), { bold: true, color: JJOK, lh: 1.12 }) + s.pick(0, 4, 9);
  const row = (H - end) / 3, big = s.pick(0, flat ? 4.4 : 5.6, 7.2), pad = s.pick(0, flat ? 2.2 : 3.8, 8);
  const y2 = end + row * 0.96, y3 = end + row * 1.9, q = Math.min(26, y3 - y2);
  patch(0, end, 82, y2 - end, JJOK); patch(82, end, 18, y2 - end, HONG);
  if (y3 - y2 - q > 3) patch(0, y2 + q, q, y3 - y2 - q, JJOK);
  pair(0, y2, q, OK, JAJU); patch(q, y2, 100 - q, y3 - y2, HONG);
  empty(0, y3, 68, H - y3, big * 0.86, 3.4); patch(68, y3, 32, (H - y3) * 0.4, JAJU); patch(68, y3 + (H - y3) * 0.4, 32, (H - y3) * 0.6, OK);
  say(7, end + pad, 73, '성벽 돌마다\n크기가 달라 놀랐다', '지우', big);
  say(q + 5, y2 + pad, 94 - q, '돌다리 아래\n물소리가 시원했다', '하람', big);
  return s.items;
}

// ---- 먹과 여백 ----
const PAPER = '#F7F7F5', INK = '#17181A', GRAY = '#8C8F92', SEAL = '#D13225';
/** 이름 도장 */
const stamp = (s, x, y, size) => { s.tile(x, y, size, size, SEAL, size * 0.09); s.text('6학년\n1반', x, y + size * 0.13, size, size * 0.3, { font: SERIF, bold: true, color: PAPER, align: 'c', lh: 1.22 }); };

function inkCover(a) {
  const s = sheet(a), { H } = s;
  const size = s.pick(11.4, 14.2, 17), from = H - size * 1.18 * 2 - s.pick(5, 6, 11);
  const d = s.pick(59, Math.min(94, H * 0.84), 122), cx = s.pick(76, 68, 62), cy = s.pick(13, Math.min(from - 4 - d / 2, 30), H * 0.26);
  s.dot(cx, cy, d, INK);
  s.text('시 한 편\n함께 읽기', 7, from, 86, size, { font: SERIF, bold: true, color: INK, lh: 1.18 });
  const v = s.pick(5.8, 8, 11.5);
  s.text('남\n은\n공', cx - v, cy - v * s.pick(1.2, H < 112 ? 0.95 : 1.7, 1.9), v * 2, v, { font: SERIF, color: PAPER, align: 'c', lh: 1.25 });
  const st = s.pick(7.4, 11, 14);
  stamp(s, 93 - st, H - st - s.pick(5.9, 8.4, 14.4), st);
  return s.items;
}

const POEM = ['아이들이 돌아간 운동장에\n공 하나 남아 있다', '그네가 천천히 멈추고\n발자국이 하나씩 식는다', '어둠이 다가와\n공을 가만히 안아 들더니', '지붕 위에\n둥글게 올려 두었다'];

function inkPoem(a) {
  const s = sheet(a), { H } = s;
  const ground = H - s.pick(7, 10, 18), ball = s.pick(8, 11, 15);
  s.rule(0, ground, 100, INK, 0.3);
  s.dot(s.pick(45, 82, 80), ground - ball / 2, ball, INK);
  const t = s.pick(12, 16, 21);
  s.text('남\n은\n공', 7, s.pick(4.6, 7, 11), t * 1.1, t, { font: SERIF, bold: true, color: INK, lh: 1.12 });
  if (s.mode === 'wide') POEM.forEach((p, i) => s.text(p, i < 2 ? 27 : 63.4, [6, 18.4, 14, 26.4][i], 36.4, 3.2, { font: SERIF, color: INK, lh: 1.6 }));
  else {
    const top = s.pick(0, 8.4, 14), room = (ground - ball - top - s.pick(0, 3, 12)) / 4;
    POEM.forEach((p, i) => s.text(p, 34, top + room * i, 65, s.pick(0, 4.5, 5.4), { font: SERIF, color: INK, lh: 1.55, max: room * 0.86 }));
  }
  return s.items;
}

function inkWords(a) {
  const s = sheet(a), { H } = s;
  const d = s.pick(59, 80, 96), cx = s.pick(76, 64, 66), cy = s.pick(13, Math.min(H * 0.27, 30), H * 0.24);
  s.dot(cx, cy, d, PAPER);
  const f = { font: SERIF, bold: true, lh: 1.15 }, g = { font: SERIF, color: PAPER };
  s.text('마\n음\n에\n\n남\n은\n\n말', 7, s.pick(4.8, 7, 11), 10, s.pick(3, 4.6, 6), { ...g, lh: 1.16 });
  const big = s.pick(13.6, 19, 21.6), note = s.pick(2.9, 3.6, 4.6), y1 = cy - big * s.pick(0.62, 0.7, 0.75), left = s.pick(cx - 24, 28, 28), w = s.pick(48, 72, 72);
  const e1 = s.text('둥글게', left, y1, w, big, { ...f, color: INK, align: 'c' });
  s.text('공이 달이 되는 순간이 보여요', left, e1 + 0.8, w, note, { font: SERIF, color: INK, align: 'c' });
  const m = s.pick(8.4, 12, 16), n = s.pick(5.4, 8, 10.5), low = H - s.pick(5.6, 6.6, 14), gap = note * 1.3 + 0.6;
  const y3 = low - gap - n * 1.15, y2 = s.pick(low - gap - m * 1.15, Math.min(H * 0.66, y3 - m * 0.9), H * 0.6), x3 = s.pick(42, 54, 46);
  s.text('떠난 자리가 조용해져요', 7, s.text('식는다', 7, y2, 40, m, { ...f, color: PAPER }) + 0.6, s.pick(33, 46, 60), note, g);
  s.text('어둠도 조심스러워요', x3, s.text('가만히', x3, y3, 40, n, { ...f, color: GRAY }) + 0.6, s.pick(40, 45, 52), note, g);
  return s.items;
}

const ASK = ['공은 왜 혼자\n남아 있었을까요?', '어둠에 안길 때\n공은 어떤 기분일까요?', '내가 두고 온 것은\n지금 어디에 있을까요?'];

function inkAsk(a) {
  const s = sheet(a), { H } = s, f = { font: SERIF, lh: 1.45 };
  if (s.mode === 'wide') {
    s.dot(3, H / 2, 78, INK);
    s.text('물음\n셋', 7, H / 2 - 14.4, 32, 12.4, { font: SERIF, bold: true, color: PAPER, lh: 1.14 });
    ASK.forEach((q, i) => {
      const y = H / 2 - 5.2 + (i - 1) * 16.4, x = [46, 52, 46][i];
      s.text(['하나', '둘', '셋'][i], x, y, 9, 3.6, { ...f, color: SEAL, bold: true });
      s.text(q, x + 9, y, 38, 3.6, { ...f, color: INK });
    });
    return s.items;
  }
  const flat = H < 112, d = s.pick(0, flat ? 88 : 104, 150), cy = H * s.pick(0, flat ? 0.02 : 0.06, 0.03);
  s.dot(s.pick(0, 30, 36), cy, d, INK);
  s.text('물음\n셋', 7, s.pick(0, 6, 13), 62, s.pick(0, flat ? 15 : 18, 24), { font: SERIF, bold: true, color: PAPER, lh: 1.12 });
  const from = cy + d / 2 + s.pick(0, 4, 9), step = (H - from - s.pick(0, 2, 6)) / 3, size = s.pick(0, flat ? 4.4 : 4.9, 5.8);
  ASK.forEach((q, i) => {
    s.text(['하나', '둘', '셋'][i], 7, from + step * i, 15, size, { ...f, color: SEAL, bold: true });
    s.text(q, 25, from + step * i, 72, size, { ...f, color: INK });
  });
  return s.items;
}

export const KOREAN = [
  ...family('jogakbo', '조각보', '지역 답사나 우리 문화 수업을 색 조각으로 엮어 보여 줄 때', [
    ['cover', '표지', MOSI, jogakCover],
    ['route', '답사 길', JJOK, jogakRoute],
    ['look', '문화유산 하나 살펴보기', MOSI, jogakLook],
    ['feel', '느낀 점', CHIJA, jogakFeel],
  ]),
  ...family('ink', '먹과 여백', '시나 짧은 글 한 편을 천천히 함께 읽을 때', [
    ['cover', '표지', PAPER, inkCover],
    ['poem', '시 본문', PAPER, inkPoem],
    ['words', '마음에 남은 말', INK, inkWords],
    ['ask', '물음 셋', PAPER, inkAsk],
  ]),
];
