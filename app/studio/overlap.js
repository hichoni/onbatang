// 겹쳐서 만드는 두 벌: 겹침 인쇄(별색을 포개 찍은 인쇄물) · 색면 구성(사분원과 반원을 격자에 채운 타일).
import { sheet, family, HEAVY } from './kit.js';

// ---------------------------------------------------------------- 겹침 인쇄
// 잉크는 세 가지뿐이다. 노랑을 깔고 파랑과 분홍을 비치게 얹으면 초록 · 주황 · 보라가 저절로 생긴다.
const PAPER = '#FFFFFF', BLUE = '#0067C6', PINK = '#FF4FA3', SUN = '#FFE100', INK = '#101B4B';
const OVER = { op: 78 };

/** 점무늬를 이어 붙여 넓은 망점을 만든다(한 장이 4 × 4 점). */
const screen = (s, x, y, cell, cols, rows, color, more = {}) => {
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) s.shape('dots', x + c * cell, y + r * cell, cell, cell, color, more);
};

const risoCover = (a) => {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide';
  const size = s.pick(20.8, 29, 29), lh = 1.06, small = s.pick(3, 3.9, 4.6), note = small * 1.4 * 2;
  const titleY = wide ? (H - size * lh * 2) / 2 : H - s.pick(0, 6, 9) - note - 2 - size * lh * 2;
  // 노랑 네모 · 파랑 동그라미 · 분홍 세모를 크게 포갠다. 겹친 자리에 초록, 주황, 보라가 생긴다.
  const d = s.pick(47, 66, 92), cx = s.pick(59, 45, 50), cy = s.pick(18, 30, 50);
  if (wide) s.rect(58, 15, 44, H - 13, SUN);
  else s.rect(cx, cy, 102 - cx, s.pick(0, 46, 74), SUN);
  s.dot(cx, cy, d, BLUE, { op: 86 });
  s.shape('tri', cx - d * 0.16, cy - d * s.pick(0.34, 0.3), d * 1.06, d * s.pick(0.84, 0.92), PINK, OVER);
  const cell = s.pick(10.6, 11, 14);
  screen(s, 100 - cell * 2, s.pick(0, 0, 4), cell, 2, 2, wide ? BLUE : INK);
  s.text('동아리\n모집', 5, titleY, 92, size, { bold: true, color: INK, lh });
  s.text('2027학년도 1학기\n3월 8일부터 12일까지 신청', wide ? 63 : 6, H - s.pick(4.6, 6, 9) - note, wide ? 33 : 88, small, { bold: true, color: INK, lh: 1.4 });
  return s.items;
};

const CLUBS = [
  ['별 관측반', '달과 별을 보고', '관측 일기를 써요', '화요일, 과학실'],
  ['밴드부', '악기를 하나씩 맡아', '한 곡을 완성해요', '수요일, 음악실'],
  ['보드게임반', '규칙을 새로 짜서', '게임을 만들어요', '목요일, 도서실'],
  ['텃밭 요리반', '상추를 길러서', '한 끼를 차려요', '금요일, 뒤뜰 텃밭'],
];
/** 동아리의 도형. 텃밭 요리반의 초록은 노랑 위에 파랑을 조금 어긋나게 찍어 만든다. */
const CLUB_MARKS = [
  (s, x, y, d) => s.dot(x + d / 2, y + d / 2, d, BLUE, { op: 86 }),
  (s, x, y, d) => s.shape('tri', x, y, d, d, PINK, OVER),
  (s, x, y, d, low = 0.27) => { s.rect(x + d * 0.03, y + d * 0.03, d * 0.94, d * 0.94, SUN); s.shape('dots', x + d * 0.12, y + d * low, d * 0.48, d * 0.48, INK); },
  (s, x, y, d) => { s.shape('quarter', x, y, d, d, SUN); s.shape('quarter', x + d * 0.04, y + d * 0.04, d, d, BLUE, { op: 74 }); },
];
const risoClubs = (a) => {
  const s = sheet(a), { H } = s;
  const end = s.text('네 동아리를 소개해요', 6, s.pick(5, 6, 9), 88, s.pick(7.6, 9.6, 10), { bold: true, color: INK, lh: 1.1 });
  if (s.mode === 'wide') {
    // 가운데에 겹친 도형 넷. 글은 자기 도형이 있는 쪽 귀퉁이에 놓는다.
    const span = Math.min(H - end - 5, 42), top = end + 2 + (H - end - 5 - span) / 2, d = span * 0.6, p = span - d, x = 50 - span / 2;
    [2, 0, 3, 1].forEach((i) => CLUB_MARKS[i](s, x + (i % 2) * p, top + (i >> 1) * p, d, 0.39));
    const tall = 5 * 1.25 + 3 * 1.4 * 2;
    CLUBS.forEach(([title, , what, when], i) => {
      const cx = i % 2 ? 73 : 6, cy = i < 2 ? top + 2.5 : top + span - tall - 1;
      const next = s.text(title, cx, cy, 24, 5, { bold: true, color: INK, lh: 1.25 });
      s.text(`${what}\n${when}`, cx, next, 24, 3, { color: INK, lh: 1.4 });
    });
    return s.items;
  }
  // 도형을 좌우로 어긋나게 사슬처럼 이어 겹치고, 저마다 옆에 글을 둔다.
  const room = H - end - s.pick(0, 7, 14), d = Math.min(room / 3.25, 50), row = (room - d) / 3, top = end + s.pick(0, 3, 6) + (d - row) / 2, x = s.pick(0, 6, 3), swing = s.pick(0, 10, 0);
  const lines = row > 22 ? 3 : 2, name = s.pick(0, 6, 7), body = s.pick(0, 3.5, 4.2), tall = name * 1.25 + body * 1.4 * lines;
  [2, 0, 3, 1].forEach((i) => CLUB_MARKS[i](s, x + (i % 2) * swing, top + row * (i + 0.5) - d / 2, d));
  CLUBS.forEach(([title, why, what, when], i) => {
    const tx = x + d + swing + 6, next = s.text(title, tx, top + row * (i + 0.5) - tall / 2, 94 - tx, name, { bold: true, color: INK, lh: 1.25 });
    s.text([...(lines === 3 ? [why] : []), what, when].join('\n'), tx, next, 94 - tx, body, { color: INK, lh: 1.4 });
  });
  return s.items;
};

const STEPS = [
  ['둘러봐요', '3월 4일(목) 5교시\n강당에서 네 동아리를\n모두 만나 봐요.'],
  ['적어 내요', '3월 12일(금)까지\n1순위와 2순위를 적어\n담임 선생님께 내요.'],
  ['모여요', '3월 19일(금) 6교시\n자기 동아리 교실로\n바로 가면 돼요.'],
];
const risoSteps = (a) => {
  const s = sheet(a), { H } = s;
  // 한 걸음 갈 때마다 잉크가 한 겹씩 더해진다: 노랑, 노랑 + 분홍, 노랑 + 분홍 + 파랑
  if (s.mode === 'wide') {
    s.rect(35, 16, 66, H - 15, PINK, { op: 82 });
    s.rect(68, -1, 33, H + 2, BLUE, { op: 86 });
    screen(s, 67.8, -0.2, 8.2, 4, 2, SUN);
    s.text('신청은 이렇게 해요', 6, 5, 60, 7.6, { bold: true, color: INK, lh: 1.1 });
    STEPS.forEach(([title, body], i) => {
      const x = [6, 39, 72][i], color = i === 2 ? PAPER : INK;
      s.text(String(i + 1), x, H - 41, 24, 19, { bold: true, color, lh: 1 });
      const y = s.text(title, x, H - 21, 25, 4.6, { bold: true, color, lh: 1.25 });
      s.text(body, x, y + 0.4, 28, 2.8, { color, lh: 1.4 });
    });
    return s.items;
  }
  const head = s.pick(0, 20, 30), row = (H - head) / 3;
  s.rect(-1, head + row, 102, H - head - row + 1, PINK, { op: 82 });
  s.rect(-1, head + row * 2, 102, row + 1, BLUE, { op: 86 });
  screen(s, 78, H - row / 2 - 11, 11, 2, 2, SUN);
  s.text('신청은 이렇게 해요', 6, s.pick(0, 6, 10), 88, 10.4, { bold: true, color: INK, lh: 1.1 });
  STEPS.forEach(([title, body], i) => {
    const color = i === 2 ? PAPER : INK, n = Math.min(row * 0.7, 30), y = head + row * i;
    s.text(String(i + 1), 6, y + (row - n) / 2, 24, n, { bold: true, color, lh: 1 });
    const t = s.pick(0, H < 115 ? 5.6 : 6.6, 7.6), b = s.pick(0, H < 115 ? 3.4 : 3.8, 4.5), tall = t * 1.25 + b * 1.4 * 3;
    const next = s.text(title, 36, y + (row - tall) / 2, 58, t, { bold: true, color, lh: 1.25 });
    s.text(body, 36, next, 42, b, { color, lh: 1.4 });
  });
  return s.items;
};

const ASKS = [
  ['두 곳에 들어가도 되나요?', '한 학기에 한 곳만 들어가요.', '2학기에 다른 곳으로 옮길 수 있어요.'],
  ['처음 해 보는데 괜찮을까요?', '네, 모두 기초부터 배워요.', '악기나 망원경을 다룰 줄 몰라도 돼요.'],
  ['준비물은 제가 사야 하나요?', '학교에서 마련해요.', '텃밭 요리반만 장갑을 가져와요.'],
  ['신청한 사람이 많으면요?', '1순위끼리 먼저 추첨해요.', '떨어지면 2순위 동아리로 가요.'],
];
const risoAsks = (a) => {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide';
  // 묻는 말풍선(노랑)과 답하는 말풍선(파랑)이 겹친다.
  const [bx, by, bw] = s.pick([18.5, 31, 32], [54, 12, 41], [46, 43, 48]);
  if (wide) s.shape('bubble2', -14, -7, 62, 50, SUN);
  else if (s.mode === 'even') s.shape('bubble2', -14, -18, 82, 64, SUN);
  else s.shape('bubble2', -16, -14, 100, 78, SUN);
  s.shape('bubble2', bx, by, bw, bw * 0.8, BLUE, { op: 86, fx: true });
  s.text('자주\n묻는 것', 6, s.pick(6, 6, 10), s.pick(40, 48, 70), s.pick(11.4, H < 115 ? 11.8 : 13.4, 17), { bold: true, color: INK, lh: 1.08 });
  const tip = s.pick(3, 3.4, 4.2);
  s.text('더 궁금하면\n담임 선생님께', bx, by + bw * 0.33 - tip * 1.35, bw, tip, { bold: true, color: PAPER, align: 'c', lh: 1.35 });
  const q = s.pick(4.2, H < 115 ? 4.7 : 5.2, 5.8), b = s.pick(3, H < 115 ? 3.4 : 3.5, 4.2), x = wide ? 57 : 6, w = wide ? 38 : 88;
  const y0 = s.pick(5.5, H < 115 ? 45 : 47.5, 84), foot = s.pick(5.5, 5, 8), gap = s.pick(2.6, 2.2, 2.4);
  const lines = (H - y0 - foot - gap * 3) / 4 > q * 1.25 + b * 1.4 * 2 ? 2 : 1, tall = q * 1.25 + b * 1.4 * lines;
  const step = (H - y0 - foot - tall) / 3;
  ASKS.forEach(([ask, ...answer], i) => {
    const next = s.text(ask, x, y0 + step * i, w, q, { bold: true, color: INK, lh: 1.25 });
    s.text(answer.slice(0, lines).join('\n'), x, next, w, b, { color: INK, lh: 1.4 });
  });
  return s.items;
};

// ---------------------------------------------------------------- 색면 구성
const RED = '#E63B2E', NAVY = '#1E3A9E', ROSE = '#F6B8D1', GREEN = '#0F7B53', SAND = '#F1EFEA';

// 타일 한 칸 안의 그림. 부채꼴 그림은 가장자리가 2% 비어 있어 그만큼 키워 칸의 모서리에 꼭 맞춘다.
const quarter = (s, x, y, t, color, rot) => { const w = t / 0.955 + 0.12, o = (w - t) / 2; s.shape('quarter', x - o, y - o, w, w, color, rot ? { rot } : {}); };
/** 반원: 부채꼴 둘을 틈이 보이지 않게 아주 조금 포갠다. side 는 평평한 면이 붙는 쪽('b' 아래 · 't' 위 · 'l' 왼쪽 · 'r' 오른쪽) */
const half = (s, x, y, t, color, side) => {
  const h = t / 2, e = 0.12, f = 0.04;   // e: 서로 포개는 만큼 · f: 평평한 면을 칸 밖으로 살짝 내미는 만큼(바탕이 실금처럼 비치지 않게)
  if (side === 'b') { quarter(s, x + e, y + h + f, h, color, -90); quarter(s, x + h - e, y + h + f, h, color, 0); }
  if (side === 't') { quarter(s, x + e, y - f, h, color, 180); quarter(s, x + h - e, y - f, h, color, 90); }
  if (side === 'l') { quarter(s, x - f, y + e, h, color, 0); quarter(s, x - f, y + h - e, h, color, 90); }
  if (side === 'r') { quarter(s, x + h + f, y + e, h, color, -90); quarter(s, x + h + f, y + h - e, h, color, 180); }
};
/** 도현체 제목. 글자의 폭이 좁아서 칸 너비로 줄이지 않고 정한 크기 그대로 놓는다. */
const title = (s, text, x, y, w, size, color) => s.text(text, x, y, w, size, { font: HEAVY, color, lh: 0.98, fit: false });
/** 편집기가 받는 값(가운데는 높이의 0.1%, 크기는 0.1)에 맞춘 세로 자리. 맞닿는 조각 사이에 실금이 생기지 않는다. */
const settle = (H, from, to) => {
  let best = null;
  for (let i = -2; i <= 2; i++) {
    const h = Math.round((to - from + i / 10) * 10) / 10, y = (Math.round(((from + to) / 2 / H) * 1000) / 1000) * H - h / 2;
    const off = Math.max(Math.abs(y - from), Math.abs(y + h - to));
    if (!best || off < best.off) best = { y, h, off };
  }
  return best;
};
/** 타일 깔기: [열, 행, 칸 수, 바탕, 그림, 색, 방향]. 그림: q 사분원 · h 반원 · o 동그라미 · x 색면만 */
const tiles = (s, x0, y0, t, list) => list.forEach(([c, r, n, base, kind, color, turn]) => {
  const line = (v) => Math.round(v * 5) / 5, x = line(x0 + c * t), w = line(x0 + (c + n) * t) - x, { y, h } = settle(s.H, y0 + r * t, y0 + (r + n) * t);
  if (base) s.rect(x, y, w, h, base);
  if (kind === 'q') quarter(s, x, y, w, color, turn);
  if (kind === 'h') half(s, x, y, w, color, turn);
  if (kind === 'o') s.dot(x + w / 2, y + w / 2, w * (turn || 1), color);
});

const blockCover = (a) => {
  const s = sheet(a), { H } = s;
  if (s.mode === 'wide') {
    const t = H / 4, x = 100 - t * 3, w = x - 6 - 3, size = Math.min(18.5, w / 2.6);
    tiles(s, x, 0, t, [
      [0, 0, 1, RED, 'q', SAND, 90], [1, 0, 2, NAVY, 'q', RED, 0],
      [0, 1, 1, GREEN, 'o', ROSE, 0.5],
      [0, 2, 2, SAND, 'q', GREEN, -90], [2, 2, 1, RED, 'h', ROSE, 'b'],
      [2, 3, 1, NAVY, 'q', SAND, 180],
    ]);
    title(s, '학교\n예술제', 5.4, 5, w + 1, size, NAVY);
    s.text('2027년 10월 22일 금요일\n저녁 6시, 강당', 6, H - 6 - 9, w, 3.4, { bold: true, color: NAVY, lh: 1.35 });
    return s.items;
  }
  const t = 25, rows = H > 160 ? 4 : H > 120 ? 3 : 2;
  tiles(s, 0, 0, t, [
    [0, 0, 1, RED, 'q', SAND, 90], [1, 0, 2, NAVY, 'q', RED, 0], [3, 0, 1, GREEN, 'o', ROSE, 0.5],
    [0, 1, 1, SAND, 'h', GREEN, 'l'], [3, 1, 1, RED, 'h', ROSE, 'b'],
    ...(rows > 2 ? [[0, 2, 1, NAVY, 'o', ROSE, 0.5], [1, 2, 1, RED, 'q', SAND, 180], [2, 2, 1, SAND, 'q', NAVY, -90], [3, 2, 1, GREEN, 'q', RED, 0]] : []),
    ...(rows > 3 ? [[0, 3, 1, GREEN, 'q', SAND, 0], [1, 3, 1, NAVY, 'h', RED, 't'], [2, 3, 1, RED, 'q', ROSE, 90], [3, 3, 1, SAND, 'h', NAVY, 'r']] : []),
  ]);
  const y = rows * t, room = H - y, one = room < 56, small = s.pick(0, 4, 5);
  const size = one ? 21.4 : Math.min(33, (room - small * 2.7 - 14) / 1.96);
  title(s, one ? '학교 예술제' : '학교\n예술제', 5.4, y + (one ? 6 : 4), 92, size, NAVY);
  s.text('2027년 10월 22일 금요일\n저녁 6시, 강당', 6, H - s.pick(0, 6, 8) - small * 2.7, 88, small, { bold: true, color: NAVY, lh: 1.35 });
  return s.items;
};

const ACTS = [
  ['6:00', '여는 북소리', '3학년 난타'],
  ['6:15', '봄날의 리코더', '4학년 합주'],
  ['6:30', '달을 나르는 우체부', '5학년 그림자극'],
  ['6:55', '다 같이 부르는 노래', '전교생 합창'],
];
// 순서표의 줄마다 붙는 타일. 셋째 줄의 달이 다음 쪽에서 크게 뜬다.
const ACT_TILES = [[RED, 'h', NAVY, 'b'], [GREEN, 'q', ROSE, -90], [NAVY, 'o', SAND, 0.76], [RED, 'h', SAND, 'l']];
const blockProgram = (a) => {
  // 가로 화면은 제목 줄만 반 칸 더 높다(위 여백). 그 반 칸은 무늬도 색면으로 이어 준다.
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', up = wide ? 0.5 : 0, t = H / (5 + up), cols = wide ? (t > 12.5 ? 3 : 4) : t > 26 ? 1 : 2, x = 100 - t * cols, w = x - 6 - 3;
  const list = [[0, 0, 1, ROSE, 'q', GREEN, 0], ...ACT_TILES.map((look, i) => [0, i + 1, 1, ...look])];
  if (cols === 4) list.push([1, 0, 3, NAVY, 'q', RED, -90], [1, 3, 2, ROSE, 'q', NAVY, 180], [3, 3, 1, GREEN, 'o', ROSE, 0.5], [3, 4, 1, SAND, 'q', RED, 90]);
  if (cols === 3) list.push([1, 0, 2, NAVY, 'q', RED, 180], [1, 2, 1, SAND, 'q', NAVY, 0], [2, 2, 1, GREEN, 'o', ROSE, 0.5], [1, 3, 2, ROSE, 'q', NAVY, -90]);
  if (cols === 2) list.push([1, 0, 1, NAVY, 'q', RED, 180], [1, 1, 1, SAND, 'q', NAVY, 0], [1, 2, 1, RED, 'q', SAND, 90], [1, 3, 1, GREEN, 'o', ROSE, 0.5], [1, 4, 1, ROSE, 'q', NAVY, -90]);
  if (wide) {
    const [l, m] = [x, x + t].map((v) => Math.round(v * 5) / 5);
    s.rect(l, -1, m - l, t * up + 2, ROSE); s.rect(m, -1, 101 - m, t * up + 2, NAVY);
  }
  tiles(s, x, t * up, t, list);
  if (wide) title(s, '오늘의 순서', 6, (t * 1.5 - 8.6) / 2 + 0.6, w, 8.6, NAVY);
  else { const size = Math.min(w / 4.6, t * 0.6, 12); title(s, '오늘의 순서', 6, (t - size) / 2, w, size, NAVY); }
  ACTS.forEach(([time, name, who], i) => {
    const y = t * (i + 1 + up);
    s.rule(6, y, x - 6, NAVY, 0.2);
    if (s.mode === 'wide') {
      const top = y + (t - 8) / 2 - 0.5;
      s.text(time, 6, top - 0.3, 12, 5.4, { font: HEAVY, color: GREEN, lh: 1 });
      s.text(name, 19, top, w - 13, 3.7, { bold: true, color: NAVY, lh: 1.25 });
      s.text(who, 19, top + 4.6, w - 13, 2.7, { color: NAVY });
    } else {
      const big = s.pick(0, H < 115 ? 4.5 : 4.8, 6.4), sm = s.pick(0, 3.2, 4.2), tall = big * 2.4 + sm * 1.3, top = y + (t - tall) / 2;
      s.text(time, 6, top, w, big * 1.1, { font: HEAVY, color: GREEN, lh: 1.09 });
      const next = s.text(name, 6, top + big * 1.2, w, big, { bold: true, color: NAVY, lh: 1.2 });
      s.text(who, 6, next, w, sm, { color: NAVY });
    }
  });
  return s.items;
};

const blockStage = (a) => {
  const s = sheet(a), { H } = s, who = '세 번째 무대, 5학년 3반', body = '손전등과 종이 인형으로\n꾸민 그림자극이에요.';
  if (s.mode === 'wide') {
    const cx = 71.9, r = Math.min(H * 0.88, 50);
    s.rect(cx, -1, 101 - cx, H / 2 + 1.3, ROSE); s.rect(cx, H / 2, 101 - cx, H / 2 + 1, RED);
    s.dot(cx, H / 2, r, SAND);
    s.text('사진을 넣어요', cx - 15, H / 2 - 2, 30, 2.9, { color: NAVY, align: 'c' });
    title(s, '달을\n나르는\n우체부', 6, 4.6, 40, 10.9, SAND);
    s.text(who, 6, H - 17.4, 36, 3, { bold: true, color: ROSE });
    s.text(body, 6, H - 13.2, 36, 3, { color: SAND, lh: 1.4 });
    return s.items;
  }
  const one = H < 115, size = s.pick(0, one ? 11.6 : 15.6, 18.5), small = s.pick(0, 3.6, 4.6), foot = s.pick(0, 6, 9);
  const y = H - foot - small * 4.1 - 3 - size * (one ? 1 : 1.96), d = Math.min(y - 8, 88);
  s.rect(50, -1, 51, y / 2 - 1, ROSE); s.rect(50, y / 2 - 2, 51, y / 2 - 1, RED);
  s.dot(50, (y - 3) / 2, d, SAND);
  s.text('사진을 넣어요', 25, (y - 3) / 2 - small * 0.65, 50, small, { color: NAVY, align: 'c' });
  title(s, one ? '달을 나르는 우체부' : '달을 나르는\n우체부', 6, y, 92, size, SAND);
  s.text(who, 6, H - foot - small * 4.1, 88, small, { bold: true, color: ROSE });
  s.text(body, 6, H - foot - small * 2.8, 88, small, { color: SAND, lh: 1.4 });
  return s.items;
};

const FACTS = [['언제', '10월 22일 저녁 6시'], ['어디서', '강당, 5시 40분 입장'], ['자리', '한 가족에 네 자리'], ['신청', '15일까지 신청서 내기']];
const blockInvite = (a) => {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', drop = (H - 56.25) * 0.4;   // A4 가로처럼 키가 크면 글을 조금 내린다
  if (wide) {
    tiles(s, 0, H - 25, 12.5, [[0, 0, 2, RED, 'q', ROSE, 0], [2, 0, 1, NAVY, 'h', SAND, 'b'], [2, 1, 1, SAND, 'q', RED, 90], [3, 0, 2, ROSE, 'h', NAVY, 't'], [5, 0, 1, SAND, 'q', NAVY, 180], [5, 1, 1, RED, 'o', ROSE, 0.5], [6, 0, 2, NAVY, 'q', RED, -90]]);
    title(s, '가족과\n함께 오세요', 6, 4.8 + drop, 48, 10.6, SAND);
  } else {
    const rows = H > 160 ? 3 : 2;
    tiles(s, 0, H - rows * 25, 25, [[0, 0, 1, NAVY, 'h', SAND, 'b'], [1, 0, 1, SAND, 'q', RED, 90], [2, 0, 2, ROSE, 'h', NAVY, 't'], [0, 1, 1, RED, 'o', ROSE, 0.5], [1, 1, 1, NAVY, 'q', ROSE, 0],
      ...(rows > 2 ? [[0, 2, 1, SAND, 'q', NAVY, 180], [1, 2, 1, RED, 'q', SAND, -90], [2, 2, 1, NAVY, 'q', RED, 0], [3, 2, 1, SAND, 'h', RED, 'r']] : [])]);
    title(s, H < 115 ? '가족과 함께 오세요' : '가족과\n함께 오세요', 6, s.pick(0, 5, 8), 92, s.pick(0, H > 115 ? 17 : 11.6, 19), SAND);
  }
  const small = s.pick(3, H > 115 ? 4.3 : 3.8, 5.2), step = small * s.pick(1.86, 1.7, 1.9), end = wide ? 5.8 + drop : H - (H > 160 ? 75 : 50) - s.pick(0, 3, 8) - step * 4;
  const x = wide ? 56 : 6, gap = small * 3.6;
  FACTS.forEach(([label, text], i) => {
    s.text(label, x, end + step * i, gap, small, { bold: true, color: SAND });
    s.text(text, x + gap, end + step * i, 94 - x - gap, small, { color: SAND });
  });
  return s.items;
};

export const OVERLAP = [
  ...family('riso', '겹침 인쇄', '동아리 모집이나 행사 소개를 산뜻하게', [
    ['cover', '표지', PAPER, risoCover], ['clubs', '네 곳 소개', PAPER, risoClubs],
    ['steps', '신청하는 순서', SUN, risoSteps], ['asks', '자주 묻는 물음', PINK, risoAsks]]),
  ...family('block', '색면 구성', '예술제나 전시회처럼 눈에 띄어야 하는 자료에', [
    ['cover', '표지', ROSE, blockCover], ['program', '프로그램', SAND, blockProgram],
    ['stage', '무대 소개', NAVY, blockStage], ['invite', '초대 안내', GREEN, blockInvite]]),
];
