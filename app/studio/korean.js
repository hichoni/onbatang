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
    s.text(title, 7, 3.4 + (H - 56.25) * 0.5, 50, 11.8, { bold: true, color: MOSI, lh: 1.06 });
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

const BEEN = [['돌다리', 17, HONG], ['산성', 9, JJOK], ['향교', 3, JAJU]];

/** 떠나기 전에 물어본 것. 곳마다 표 하나로 그린 그림그래프라, 칸의 바탕색과 끝의 숫자를 바꾸면 된다. 칸 하나가 친구 한 명이다. */
function jogakSurvey(a) {
  const s = sheet(a), { H } = s, { patch, pair } = cloth(s), flat = H < 112;
  const about = '우리 반 24명에게 물었어요', bare = { bt: 0, br: 0, bb: 0, bl: 0, rs: 2 };
  // 두 줄에 열두 칸씩, 이름과 숫자 칸은 두 줄을 합친다
  const people = (x, y, w, h, size, name = size * 4.4, count = size * 4) => BEEN.forEach(([place, n, color], k) => {
    const looks = { '0:0': { ...bare, bold: true, align: 'l' }, '0:13': { ...bare, bold: true, align: 'r', z: 1.15 } }, step = h / 3;
    const lines = [0, 1].map((r) => [r ? '' : place, ...Array.from({ length: 12 }, (_, i) => { looks[`${r}:${i + 1}`] = { bgc: r * 12 + i < n ? color : '#DFDCD0', z: 0.5 }; return ''; }), r ? '' : `${n}명`]);
    s.table(lines, x - size * 0.5, y + step * k, w + size, step * 0.86, { cols: [name, ...Array(12).fill((w + size - name - count) / 12), count], size, color: JJOK, lc: MOSI, line: 0.5, looks });
  });
  if (s.mode === 'wide') {
    const low = H - 19;
    s.text('가 본 적\n있나요?', 7, 4.6, 34, 8.8, { bold: true, color: MOSI, lh: 1.1 });
    patch(42, 0, 58, low, MOSI);
    s.text(about, 46, 3.8, 50, 3.4, { bold: true, color: JJOK });
    people(46, 10.4, 50, low - 12, 3.2);
    patch(0, low, 42, 19, CHIJA);
    s.text('3명', 6.4, low + 3, 21, 11.6, { bold: true, color: JJOK, lh: 1.1 });
    s.text('향교에\n가 본 친구', 25.6, low + 5.4, 16, 3, { bold: true, color: JJOK, lh: 1.35 });
    pair(42, low, 19, HONG, OK, false); patch(61, low, 39, 19, JJOK);
    s.text('가장 낯선 향교부터\n찾아가요', 65, low + 4.4, 33, 3.6, { bold: true, color: MOSI, lh: 1.4 });
    pair(32, low - 10, 10, OK, CHIJA); patch(22, low - 10, 10, 10, HONG);
    return s.items;
  }
  const end = s.text('가 본 적\n있나요?', 7, s.pick(0, 6, 11), 64, s.pick(0, flat ? 11 : 13.4, 16), { bold: true, color: MOSI, lh: 1.1 }) + s.pick(0, flat ? 3 : 5, 9);
  const foot = s.pick(0, flat ? 21 : 27, 48), low = H - foot, note = s.pick(0, flat ? 3.6 : 4, 5), q = s.pick(0, end / 2, 20);
  pair(100 - q, 0, q, CHIJA, HONG); patch(100 - q, q, q, end - q, OK);
  patch(0, end, 100, low - end, MOSI);
  const top = s.text(about, 7, end + s.pick(0, flat ? 2.6 : 4, 7), 88, note, { bold: true, color: JJOK });
  const from = top + s.pick(0, flat ? 1.6 : 3, 6); people(7, from, 86, low - from - s.pick(0, flat ? 2.4 : 4, 7), s.pick(0, flat ? 3.8 : 4.2, 4.8));
  if (s.mode === 'even') {
    patch(0, low, 58, foot, CHIJA);
    s.text('3명', 6.4, low + foot * 0.2, 28, foot * 0.54, { bold: true, color: JJOK, lh: 1.1 });
    s.text('향교에\n가 본 친구', 9 + foot * 0.94, low + foot * 0.27, 49 - foot * 0.94, 3.8, { bold: true, color: JJOK, lh: 1.35 });
    patch(58, low, 42, foot, JJOK);
    s.text('가장 낯선\n향교부터 가요', 62, low + foot * 0.27, 35, 4.6, { bold: true, color: MOSI, lh: 1.35 });
    return s.items;
  }
  patch(0, low, 100, 28, CHIJA);
  s.text('3명', 6.4, low + 6, 40, 15, { bold: true, color: JJOK, lh: 1.1 });
  s.text('향교에\n가 본 친구', 36, low + 7.2, 40, 5.4, { bold: true, color: JJOK, lh: 1.35 });
  pair(0, low + 28, 20, HONG, OK, false); patch(20, low + 28, 80, 20, JJOK);
  s.text('가장 낯선 향교부터 가요', 26, low + 34, 70, 5.4, { bold: true, color: MOSI });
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

const SCHOOL = [['', '옛날 향교', '우리 학교'], ['배우는 곳', '명륜당', '교실'], ['배우는 것', '유교 책', '여러 과목'], ['묵는 곳', '동재와 서재', '우리 집']];

/** 표의 선을 바탕색으로 굵게 그어, 칸 하나하나가 이어 붙인 조각이 된다. */
function jogakSchool(a) {
  const s = sheet(a), { H } = s, { patch, pair } = cloth(s), flat = H < 112;
  const tint = [[JAJU, CHIJA, OK], [JJOK, MOSI, '#DCE8E0'], [JJOK, '#F8DFA6', MOSI], [JJOK, MOSI, '#DCE8E0']], looks = {};
  SCHOOL.forEach((line, r) => line.forEach((_, c) => { looks[`${r}:${c}`] = { bgc: tint[r][c], color: c ? JJOK : MOSI, bold: c < 2 || r === 0, ...(r && c === 1 ? { z: 1.15 } : r && !c ? { z: 0.88 } : {}) }; }));
  const table = (x, y, w, h, size, cols) => s.table(SCHOOL, x, y, w, h, { cols, size, color: JJOK, lc: HONG, line: GAP, looks });
  const note = '명륜당 마루에 앉아\n한 쪽씩 소리 내어 읽어요';
  if (s.mode === 'wide') {
    s.text('향교는\n옛날\n학교', 7, 4, 32, 10.6, { bold: true, color: MOSI, lh: 1.1 });
    pair(0, H - 13, 13, CHIJA, JAJU); patch(13, H - 13, 25, 13, JJOK);
    s.text('나라에서 고을마다\n세웠어요', 15.4, H - 10.2, 22, 2.7, { bold: true, color: MOSI, lh: 1.4 });
    table(38, 0, 62, H - 13, 3.5, [18.5, 24, 19.5]);
    patch(38, H - 13, 49, 13, CHIJA); pair(87, H - 13, 13, OK, MOSI, false);
    s.text(note, 42, H - 10.6, 44, 3.2, { bold: true, color: JJOK, lh: 1.4 });
    return s.items;
  }
  const end = s.text('향교는\n옛날 학교', 7, s.pick(0, 6, 11), 70, s.pick(0, flat ? 10.4 : 13, 15.6), { bold: true, color: MOSI, lh: 1.1 });
  const small = s.pick(0, flat ? 3.6 : 4.2, 5), top = s.text('나라에서 고을마다 세웠어요', 7, end + s.pick(0, 0.8, 2), 88, small, { color: MOSI, bold: true }) + s.pick(0, flat ? 2.6 : 5, 9);
  const foot = s.pick(0, flat ? 15 : 20, 30), q = s.pick(0, foot, 24);
  pair(100 - q * 1.1, 0, q * 1.1, CHIJA, JAJU);
  table(0, top, 100, H - foot - top, s.pick(0, flat ? 4 : 4.6, 5), [29, 38, 33]);
  patch(0, H - foot, 100 - q, foot, CHIJA); pair(100 - q, H - foot, q, OK, MOSI, false); if (foot - q > 2) patch(100 - q, H - foot + q, q, foot - q, JJOK);
  const read = s.pick(0, flat ? 3.8 : 4.6, 5.2);
  s.text(note, 7, H - foot + (foot - read * 2.8) / 2 - s.pick(0, 0, 1.6), 92 - q, read, { bold: true, color: JJOK, lh: 1.4 });
  return s.items;
}

/** 구불구불한 물길을 따라 돌 28개를 고르게 놓는다. 열 번째 돌만 붉다. */
function jogakBridge(a) {
  const s = sheet(a), { H } = s, { patch, pair, stitch } = cloth(s), flat = H < 112, wide = s.mode === 'wide';
  const number = s.pick(20.5, flat ? 22 : 29, 30), head = s.pick(30, flat ? 35 : 43.5, 55);
  // 돌이 놓일 길: 가로 장은 옆으로 한 번 휘고, 나머지는 옆으로 갔다가 되돌아온다
  const [y0, y1] = s.pick([0, 0], [head + (flat ? 6 : 8), H - (flat ? 20 : 26)], [head + 14, H - 47]);
  const way = (t) => (wide ? [3.5 + 93 * t, H * 0.655 - Math.sin(t * Math.PI * 2) * 5.4 - t * 4] : [50 - Math.cos(t * Math.PI * 2) * 39, y0 + (y1 - y0) * t]);
  // 굽은 곳에서도 이웃한 돌이 붙지 않게, 두 돌 사이의 곧은 거리가 모두 같은 간격을 찾는다
  const pts = Array.from({ length: 2001 }, (_, i) => way(i / 2000));
  const walk = (far) => { const at = [pts[0]]; for (const p of pts) { const q = at[at.length - 1]; if (Math.hypot(p[0] - q[0], p[1] - q[1]) >= far) at.push(p); } return at; };
  let gap = 1, over = 20;
  for (let i = 0; i < 24; i++) { const half = (gap + over) / 2; if (walk(half).length >= 28) gap = half; else over = half; }
  const stones = walk(gap), spot = (n) => stones[n];
  if (wide) { patch(62, 0, 24, 19, JJOK); pair(86, 0, 14, CHIJA, HONG); patch(86, 14, 14, 5, JAJU); }
  else { const q = s.pick(0, flat ? 17 : 21, 24); pair(100 - q, 0, q, CHIJA, HONG); patch(100 - q, q, q, q * 0.6, JAJU); }
  for (let n = 0; n < 28; n++) {
    const [x, y] = spot(n), w = gap * 0.76, h = wide ? w * [2.1, 2.6, 1.9, 2.4][n % 4] : w * [1, 0.86, 1.04, 0.92][n % 4];
    s.rect(x - w / 2, y - h / 2, w, h, n === 9 ? HONG : n === 0 || n === 27 ? CHIJA : JJOK, { rot: [-3, 2, 4, -2, 1][n % 5] });
  }
  const [rx, ry] = spot(9), stop = '열 번째 돌에서 멈추고\n물소리를 들어요', count = '한 걸음에 하나씩\n세면서 건너요';
  if (wide) {
    s.text('28', 5.8, 3.8, 34, number, { bold: true, color: JJOK, lh: 1.1 });
    s.text('돌다리에\n놓인 돌', 32.4, 7, 27, 6, { bold: true, color: JJOK, lh: 1.2 });
    s.text(count, 64.6, 5, 20, 2.8, { bold: true, color: MOSI, lh: 1.45 });
    stitch(rx, ry + 5, rx, H - 9.6, HONG);
    s.text(stop, rx + 2, H - 11, 46, 3.4, { bold: true, color: JJOK, lh: 1.35 });
    return s.items;
  }
  s.text('28', 5.4, s.pick(0, flat ? 4 : 5, 8), 60, number, { bold: true, color: JJOK, lh: 1.1 });
  s.text('돌다리에 놓인 돌', 7, head - s.pick(0, flat ? 6.6 : 7, 7), 74, s.pick(0, flat ? 5.6 : 7, 8), { bold: true, color: JJOK, lh: 1.2 });
  const size = s.pick(0, flat ? 3.6 : 4.2, 5), foot = s.pick(0, flat ? 14 : 18, 36);
  // 물길이 되돌아 나가는 안쪽에 글을 두고, 붉은 돌에서 바늘땀으로 잇는다
  const mid = (y0 + y1) / 2;
  const drop = mid - ry - gap * 0.8;
  s.shape('dash', rx - drop / 2, mid - drop / 2 - 0.31, drop, 0.62, HONG, { rot: 90 }); s.shape('dash', 54, mid - 0.31, rx - 54, 0.62, HONG);
  s.text(stop, 7, mid - size * 1.35, 46, size, { bold: true, color: JJOK, lh: 1.35 });
  patch(0, H - foot, 100, foot, JJOK);
  s.text(s.mode === 'tall' ? count : count.replace('\n', ' '), 7, H - foot + s.pick(0, (foot - size * 1.5) / 2, 9), 88, s.pick(0, size * 1.15, 6.4), { bold: true, color: MOSI, lh: 1.4 });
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

const MAKE = ['색종이 한 장을\n어슷하게 잘라요', '세모 한 장을\n짝과 바꿔요', '넷이 모여 붙이고\n이름을 지어요'];

/** 해 보기: 오른쪽(아래)의 큰 바람개비가 넷이 함께 만들 조각보다. */
function jogakMake(a) {
  const s = sheet(a), { H } = s, { pair, patch } = cloth(s), flat = H < 112;
  const quilt = (x, y, q) => { pair(x, y, q, CHIJA, HONG, false); pair(x + q, y, q, MOSI, OK, true); pair(x + q, y + q, q, HONG, CHIJA, false); pair(x, y + q, q, OK, MOSI, true); };
  const step = (i, x, y, q, size, w) => {
    if (i === 0) pair(x, y, q, CHIJA, CHIJA, false); else if (i === 1) pair(x, y, q, CHIJA, HONG, false); else { const h = q / 2; quilt(x, y, h); }
    s.text(MAKE[i], x + q + s.pick(2.4, 3, 5), y + (q - size * 2.7) / 2, w, size, { bold: true, color: MOSI, lh: 1.35 });
  };
  const need = '색종이, 가위, 풀 / 15분';
  if (s.mode === 'wide') {
    const q = Math.min(H / 2, 28.125), x = 100 - q * 2, more = H - q * 2;   // A4 가로는 아래에 띠가 하나 더 생긴다
    quilt(x, 0, q);
    s.text('넷이 만드는\n조각보', 7, 4.6, x - 9, 6.8, { bold: true, color: MOSI, lh: 1.14 });
    [0, 1, 2].forEach((i) => step(i, 6.6, 21.8 + more * 0.2 + i * (9.7 + more * 0.2), 8.2, 2.9, x - 19));
    if (more > 6) { patch(x, q * 2, q, more, JAJU); patch(x + q, q * 2, q, more, CHIJA); s.text('색종이, 가위, 풀', x + 3, q * 2 + more / 2 - 2.2, q - 5, 3.2, { bold: true, color: MOSI }); s.text('15분', x + q + 3, q * 2 + more / 2 - 2.2, q - 5, 3.2, { bold: true, color: JJOK }); }
    else s.text(need, 7, H - 4.8, x - 9, 2.6, { color: MOSI });
    return s.items;
  }
  // 정사각형은 왼쪽에 순서, 오른쪽에 조각보. 긴 장은 조각보를 위에 크게 깐다
  if (flat) {
    const q = 22;
    quilt(56, 0, q); patch(56, q * 2, q, H - q * 2, JAJU); patch(56 + q, q * 2, q, H - q * 2, CHIJA);
    s.text('색종이\n가위\n풀', 60, H - 21, 17, 4.4, { bold: true, color: MOSI, lh: 1.35 }); s.text('15분', 60 + q, H - 9.2, 17, 4.4, { bold: true, color: JJOK, lh: 1.35 });
    s.text('넷이\n만드는\n조각보', 7, 6, 46, 12, { bold: true, color: MOSI, lh: 1.1 });
    [0, 1, 2].forEach((i) => step(i, 6.6, 50 + i * 15.6, 12.4, 3.6, 34));
    return s.items;
  }
  const q = s.pick(0, Math.min(28, (H - 76) / 2), 42);
  quilt(100 - q * 2, 0, q);
  if (s.mode === 'even') {
    patch(0, 0, 100 - q * 2, q * 2, JAJU);
    const w = 100 - q * 2 - 10;
    s.text('넷이\n만드는\n조각보', 7, 6.4, w, 11.4, { bold: true, color: MOSI, lh: 1.12 });
  } else { patch(0, 0, 16, q, JAJU); patch(0, q, 16, q, CHIJA); s.text('넷이 만드는 조각보', 7, q * 2 + 6, 88, 9.8, { bold: true, color: MOSI }); }
  const from = q * 2 + s.pick(0, 5, 23), room = (H - from - s.pick(0, 11, 20)) / 3, m = Math.min(room * 0.86, 18);
  [0, 1, 2].forEach((i) => step(i, 6.6, from + room * i, m, s.pick(0, 4.4, 5), 88 - m));
  s.text(need, 7, H - s.pick(0, 9, 17), 88, s.pick(0, 3.8, 4.8), { color: MOSI });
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

const GUESS = ['공놀이가\n끝난 저녁', '주인을\n기다리는 공', '아무도 없는\n운동장'];

/** 제목만 듣고 떠올리기. 공이 튀어 가며 남긴 자국마다 우리 반의 대답을 하나씩 얹는다. */
function inkGuess(a) {
  const s = sheet(a), { H } = s, f = { font: SERIF }, flat = H < 112;
  const ground = H - s.pick(7, 10, 18), ball = s.pick(8, 11, 15), size = s.pick(3.4, 4, 5);
  s.text(s.pick('제목만 먼저 들어 보아요', '제목만 먼저\n들어 보아요'), 7, s.pick(4.4, 7, 11), 86, s.pick(7, flat ? 11 : 13, 15), { ...f, bold: true, color: INK, lh: 1.18 });
  s.text(s.pick('「남은 공」 하면 무엇이 떠오르나요?', '「남은 공」 하면 무엇이 떠오르나요?', '「남은 공」 하면\n무엇이 떠오르나요?'), s.pick(33, 7), s.pick(14.6, flat ? 35 : 41, 50), s.pick(60, 88), s.pick(3.4, 4.2, 5.6), { ...f, color: INK, lh: 1.5, align: s.pick('r', 'l') });
  s.rule(0, ground, 100, INK, 0.3);
  // 튀어 오를 때마다 낮아진다: [시작, 끝, 높이]
  const rise = s.pick(15.4 + (H - 56.25) * 0.8, flat ? 20 : 36, 56), floor = ground - ball / 2;
  const hops = [[-10, 33, rise], [33, 65, rise * 0.62], [65, 91, rise * 0.34]];
  hops.forEach(([from, to, high], k) => {
    const n = s.mode === 'wide' ? [5, 5, 4][k] : 4;
    for (let i = k ? 0 : 1; i < n; i++) {
      const t = i / n, x = from + (to - from) * t;
      s.dot(x, floor - high * 4 * t * (1 - t), ball * s.pick(0.62, 0.52, 0.44), INK, { op: 8 + k * 5 + i });
    }
    const mid = (from + to) / 2, w = s.pick(26, 30, 30);
    s.text(GUESS[k], Math.max(3, mid - w / 2), floor - high - ball * 0.31 - size * 2.8 - s.pick(0.6, 1.2, 2.4), w, size, { ...f, bold: true, color: INK, align: 'c', lh: 1.35 });
  });
  s.dot(91, floor, ball, INK);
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

// 시간이 흐를수록 바탕은 어두워지고 공은 올라간다: [때, 하는 말, 바탕, 글자색, 공]
const RISE = [
  ['방과 후', '아이들이\n돌아가요', PAPER, INK, INK],
  ['해 질 녘', '그네가\n멈춰요', '#C6C8C8', INK, INK],
  ['어두울 때', '어둠이\n공을 안아요', '#4B4E51', PAPER, INK],
  ['밤', '지붕 위에\n떠올라요', INK, PAPER, PAPER],
];

function inkRise(a) {
  const s = sheet(a), { H } = s, flat = H < 112;
  const name = s.pick(4, 4.4, 5), size = s.pick(3, 3.7, 4.5), tall = name * 1.3 + size * 2.8 + 1.2;
  // 제목이 색이 바뀌는 선에 걸리지 않게, 가로 장은 첫 칸을 넓히고 나머지는 제목 아래에서 칸을 시작한다
  const first = s.pick(35, 25), wide = (100 - first) / 3, from = (i) => (i ? first + wide * (i - 1) : 0), sky = s.pick(-1, flat ? 21 : 39, 47);
  const low = H - s.pick(6, 8, 15) - tall, step = Math.min(s.pick(5.6 + (H - 56.25) * 0.2, flat ? 9.6 : 15.5, 22), s.mode === 'wide' ? 99 : (low - sky - s.pick(0, 25, 30)) / 3);
  RISE.forEach(([when, what, bg, ink, ball], i) => {
    const x = from(i), room = i ? wide : first;
    if (i) s.rect(x, sky, i === 3 ? wide + 1 : wide + 0.1, H + 1 - sky, bg);
    const d = s.pick([8, 9, 11, 14.4], [9, 11, 14, 19], [11, 13, 16, 21])[i], y = low - step * i, left = i ? x + s.pick(3.4, 2.6, 2.4) : 7;
    s.dot(i ? x + wide / 2 : 7 + d / 2 + 2, y - d / 2 - s.pick(1.6, 3, 5), d, ball);
    const at = s.text(when, left, y, room - (left - x) - 0.4, name, { font: SERIF, bold: true, color: ink });
    s.text(what, left, at + 1, room - (left - x) - 0.4, size, { font: SERIF, color: ink, lh: 1.4 });
  });
  s.text(flat && s.mode !== 'wide' ? '공이 달이 되기까지' : '공이 달이\n되기까지', 7, s.pick(4.6, flat ? 6 : 7, 11), s.pick(27, 86), s.pick(6.4, flat ? 9.2 : 12, 13), { font: SERIF, bold: true, color: INK, lh: 1.18 });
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

// 연마다 정한 목소리 크기(1~5)와 읽는 법
const VOICE = [['1연', 3, '보통'], ['2연', 2, '작게'], ['3연', 1, '속삭임'], ['4연', 5, '환하게']];

/** 낭독: 공에서 나온 소리가 연마다 커지고 작아진다. 정한 크기는 아래 표에서 고친다. */
function inkVoice(a) {
  const s = sheet(a), { H } = s, f = { font: SERIF }, flat = H < 112;
  const end = s.text(s.pick('목소리 크기를 정해요', '목소리 크기를\n정해요'), 7, s.pick(4, 7, 11), s.pick(62, 88), s.pick(6.4, flat ? 11 : 13, 13.4), { ...f, bold: true, color: INK, lh: 1.15 });
  const small = s.pick(2.7, 3.8, 5), tall = s.pick(20.6, flat ? 27.4 : 29, 36), low = H - s.pick(3.6, 5, 13) - tall;
  const top = s.mode === 'wide' ? end : s.text('1은 속삭임, 5는 힘찬 소리', 7, end + 1, 88, small, { ...f, color: INK });
  if (s.mode === 'wide') s.text('1은 속삭임\n5는 힘찬\n소리', 7, low + 2, 13.4, small, { ...f, color: INK, lh: 1.5 });
  // 가로 장에서는 1연의 막대가 제목 아래에 들어올 만큼만 키운다
  const full = s.pick(Math.min((low - end - 4) / 0.8, low - 5), low - top - s.pick(0, 4, 14)), mid = low - s.pick(1.6, 2, 6) - full / 2;
  // 소리 막대: 연마다 여섯 개
  const x0 = s.pick(21, 20, 20), group = (93 - x0) / 4, bar = group / 6;
  VOICE.forEach(([, n], k) => [0.5, 0.8, 1, 0.72, 0.9, 0.55].forEach((v, i) => {
    const h = Math.max(bar, full * (n / 5) * (k === 3 ? [0.5, 0.66, 0.8, 1, 0.9, 0.7][i] : v)), w = bar * 0.5;
    s.tile(x0 + group * k + bar * i + bar * 0.25, mid - h / 2, w, h, INK, w / 2);
  }));
  const d = s.pick(8, 10, 11); s.dot(7 + d / 2, mid, d, INK);
  const lines = [0, 1, 2].map((r) => VOICE.map((v) => String(v[r]))), looks = {};
  lines.forEach((line, r) => line.forEach((_, c) => { looks[`${r}:${c}`] = { bt: r ? 0 : 1, br: 0, bb: 0, bl: 0, ...(r === 1 ? { bold: true, z: s.pick(1.6, 1.8, 2) } : {}), ...(r === 1 && c === 3 ? { color: SEAL } : {}) }; }));
  s.table(lines, x0, low, 93 - x0, tall, { size: s.pick(3.1, 3.8, 4.4), font: SERIF, color: INK, lc: INK, line: 0.3, looks });
  return s.items;
}

/** 해 보기: 빈 공 두 개에 내 말을 넣으면 시가 된다. */
function inkWrite(a) {
  const s = sheet(a), { H } = s, f = { font: SERIF, bold: true, lh: 1.2 }, flat = H < 112;
  const hole = (cx, cy, d, word, size) => { s.dot(cx, cy, d, PAPER); s.text(word, cx - d / 2, cy - size * 0.65, d, size, { font: SERIF, color: '#6A6D70', align: 'c' }); };
  const sample = '모두 돌아간 급식실에\n숟가락 하나 남아 있다';
  if (s.mode === 'wide') {
    const n = 8.2, d = 17, y1 = 20.6, y2 = 37 + (H - 56.25) * 0.4;
    s.text('빈 공에 내 말을 넣어요', 7, 4.6, 60, 4.6, { ...f, color: PAPER });
    s.text('모두 돌아간', 7, y1 - n * 0.6, 44, n, { ...f, color: PAPER }); hole(60.6, y1, d, '어디', 3.8); s.text('에', 71, y1 - n * 0.6, 10, n, { ...f, color: PAPER });
    hole(29.6, y2, d, '무엇', 3.8); s.text('하나 남아 있다', 40, y2 - n * 0.6, 54, n, { ...f, color: PAPER });
    s.tile(7, H - 8.6, 7, 4.4, SEAL, 0.5); s.text('보기', 7, H - 8.3, 7, 2.8, { font: SERIF, bold: true, color: PAPER, align: 'c' });
    s.text(sample.replace('\n', ' '), 16, H - 8.6, 60, 3.2, { font: SERIF, color: PAPER });
    return s.items;
  }
  const n = s.pick(0, flat ? 8.6 : 11, 13), d = s.pick(0, flat ? 19 : 25, 34), small = s.pick(0, flat ? 3.8 : 4.4, 5.4);
  const from = s.text('빈 공에 내 말을 넣어요', 7, s.pick(0, 7, 11), 88, s.pick(0, 4.6, 6), { ...f, color: PAPER }), low = H - s.pick(0, 7, 14) - small * 2.9;
  const room = (low - from) / 4, y = [0.6, 1.62, 2.5, 3.4].map((k) => from + room * k), line = (text, x, cy, w) => s.text(text, x, cy - n * 0.6, w, n, { ...f, color: PAPER });
  line('모두 돌아간', 7, y[0], 88);
  hole(s.pick(0, 62, 62), y[1], d, '어디', small); line('에', s.pick(0, 62, 62) + d / 2 + 2, y[1], 16);
  hole(7 + d / 2, y[2], d, '무엇', small); line('하나', 9 + d, y[2], 40);
  line('남아 있다', s.pick(0, 42, 34), y[3], 60);
  s.tile(7, low, small * 2.7, small * 1.6, SEAL, 0.6); s.text('보기', 7, low + small * 0.15, small * 2.7, small * 0.95, { font: SERIF, bold: true, color: PAPER, align: 'c' });
  s.text(sample, 7 + small * 3.4, low, 80 - small * 2, small, { font: SERIF, color: PAPER, lh: 1.45 });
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
    ['survey', '가 본 적 있나요', JAJU, jogakSurvey],
    ['route', '답사 길', JJOK, jogakRoute],
    ['school', '향교와 우리 학교', HONG, jogakSchool],
    ['bridge', '돌다리 세어 보기', OK, jogakBridge],
    ['look', '문화유산 하나 살펴보기', MOSI, jogakLook],
    ['make', '조각보 만들기', JJOK, jogakMake],
    ['feel', '느낀 점', CHIJA, jogakFeel],
  ]),
  ...family('ink', '먹과 여백', '시나 짧은 글 한 편을 천천히 함께 읽을 때', [
    ['cover', '표지', PAPER, inkCover],
    ['guess', '제목으로 떠올리기', PAPER, inkGuess],
    ['poem', '시 본문', PAPER, inkPoem],
    ['rise', '공이 달이 되기까지', PAPER, inkRise],
    ['words', '마음에 남은 말', INK, inkWords],
    ['voice', '낭독 목소리 정하기', PAPER, inkVoice],
    ['write', '빈 공 채워 쓰기', INK, inkWrite],
    ['ask', '물음 셋', PAPER, inkAsk],
  ]),
];
