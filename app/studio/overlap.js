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
  s.text('2027학년도 1학기\n3월 8일부터 12일까지 신청', wide ? 63 : 6, H - s.pick(4.6, 6, 9) - note, wide ? 36 : 88, small, { bold: true, color: INK, lh: 1.4 });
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

// 한 학기 표. 칸마다 두 토막으로 적어 두고, 좁은 장에서는 두 줄로 놓는다.
const TERM = [
  ['', '4월', '5월', '6월'],
  ['별 관측반', '달 모양|그리기', '봄 별자리|찾기', '밤하늘|관측회'],
  ['밴드부', '악기|정하기', '첫 곡|맞추기', '점심시간|공연'],
  ['보드게임반', '규칙|살펴보기', '판과 말|만들기', '새 게임|발표'],
  ['텃밭 요리반', '상추|심기', '물 주고|돌보기', '상추쌈|잔치'],
];
const risoTerm = (a) => {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', flat = H < 115;
  const end = s.text(wide ? '여름까지 이런 걸 해요' : '여름까지\n이런 걸 해요', 6, s.pick(5, flat ? 6 : 8, 12), 88, s.pick(7.6, flat ? 10 : 12.4, 14), { bold: true, color: PAPER, lh: 1.1 });
  // 달마다 알약을 하나씩 포개 찍는다. 겹친 자리는 주황으로 비친다.
  const x = s.pick(5, 4, 4), w = 100 - x * 2, first = s.pick(0.23, 0.265, 0.265), col = (w * (1 - first)) / 3, x1 = x + w * first;
  const size = s.pick(3.1, flat ? 3.5 : 3.8, 4), top = end + s.pick(3, flat ? 4 : 6, 10), low = H - s.pick(3, 4, 9), row = (low - top) / 5, pill = Math.min(row * 0.86, 15);
  const py = top + (row - pill) / 2, over = col * 0.13;
  s.shape('pill', x1 - over * 0.4, py, col + over, pill, SUN);
  s.shape('pill', x1 + col * 2 - over * 0.6, py, col + over, pill, SUN);
  s.shape('pill', x1 + col - over * 0.5, py, col + over, pill, PINK, { op: 88 });
  const looks = {};
  TERM.forEach((line, r) => line.forEach((_, c) => {
    looks[`${r}:${c}`] = { bl: 0, br: 0, ...(r === 0 ? { bt: 0, bb: 0, bold: true, color: INK, z: 1.4 } : r === 4 ? { bb: 0 } : {}), ...(r && c === 0 ? { bold: true, color: SUN, align: 'l' } : {}) };
  }));
  s.table(TERM.map((line, r) => line.map((v, c) => (!wide && r && c === 0 ? v.replace(' ', '\n') : v.replace('|', wide ? ' ' : '\n')))), x, top, w, low - top, { cols: [first * 3, 1 - first, 1 - first, 1 - first], size, color: PAPER, lc: PAPER, line: 0.2, looks });
  return s.items;
};

// 노랑 띠(위)와 분홍 띠(오른쪽)를 엇갈려 찍으면 네 칸의 색이 저절로 갈린다.
const PICKS = [['밖에서 차분하게', '별 관측반'], ['밖에서 떠들썩하게', '텃밭 요리반'], ['안에서 차분하게', '보드게임반'], ['안에서 떠들썩하게', '밴드부']];
const risoPick = (a) => {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', flat = H < 115;
  const x0 = wide ? 40 : 0, y0 = s.pick(0, flat ? 37 : 48, 74), cw = (100 - x0) / 2, ch = (H - y0) / 2, sm = s.pick(3, 3.4, 4.2), big = s.pick(5, 6.6, 8);
  const from = s.pick(3.4, 4, 7), d = Math.min(cw * 0.72, ch - from - sm * 1.3 - big * 1.2 - s.pick(0.6, 1.8, 2.4));   // 도형은 글 아래에 남는 만큼
  s.rect(x0, y0 - 1, 101 - x0, ch + 1, SUN);
  s.rect(x0 + cw, y0 - 1, cw + 1, H - y0 + 2, PINK, OVER);
  const at = (i, over = 0) => [x0 + cw * (i % 2 + 1) - d * (1 - over), y0 + ch * ((i >> 1) + 1) - d * (1 - over)];
  { const [x, y] = at(0, 0.14); s.dot(x + d / 2, y + d / 2, d, BLUE, { op: 86 }); }
  { const [x, y] = at(1, 0.022); s.shape('quarter', x, y, d, d, BLUE, { op: 80, rot: -90 }); }
  { const [x, y] = at(2); screen(s, x, y, d / 2, 2, 2, INK); }
  { const [x, y] = at(3, 0.04); s.shape('tri', x, y, d, d, BLUE, { op: 86 }); }
  PICKS.forEach(([how, club], i) => {
    const x = x0 + cw * (i % 2) + s.pick(3, 6, 6), y = y0 + ch * (i >> 1) + from;
    s.text(club, x, s.text(how, x, y, cw - 5, sm, { color: INK }), cw - 5, big, { bold: true, color: INK, lh: 1.2 });
  });
  const ask = s.pick(3.2, flat ? 3.4 : 4, 4.8), qs = ['밖이 좋으면 위쪽,\n안이 좋으면 아래쪽', '차분하면 왼쪽,\n떠들썩하면 오른쪽'];
  s.text(wide ? '나는 어느\n쪽일까요?' : s.mode === 'tall' ? '나는\n어느 쪽일까요?' : '나는 어느 쪽일까요?', 6, s.pick(6, flat ? 6 : 8, 12), wide ? 33 : 88, s.pick(7.2, 10.4, 13), { bold: true, color: INK, lh: 1.12 });
  if (wide) {
    const y = H - 25;
    qs.forEach((q, i) => s.text(q, 6, y + i * 10.6, 33, ask, { color: INK, lh: 1.4 }));
  } else qs.forEach((q, i) => s.text(q, 6 + i * 47, y0 - s.pick(0, flat ? 5 : 8, 13) - ask * 2.8, 42, ask, { color: INK, lh: 1.4 }));
  return s.items;
};

/** 지난 학기 신청 수. 차트의 숫자를 바꾸면 큰 숫자도 함께 고친다. */
const risoCrowd = (a) => {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', flat = H < 115;
  const chart = { kind: 'bar', labels: ['별 관측반', '밴드부', '보드게임반', '텃밭 요리반'], series: [{ name: '뽑는 자리', values: [20, 20, 20, 20] }, { name: '지난 학기 신청', values: [18, 31, 26, 15] }], palette: 'basic', unit: '명', color: INK };
  const head = '밴드부가\n가장 붐볐어요', body = '스무 자리에 서른한 명이\n신청했어요. 2순위까지\n생각해 두면 좋아요.';
  if (wide) {
    const d = 38, cy = H * 0.36;
    s.dot(15, cy - 2, d, SUN); s.dot(22, cy + 3, d * 0.8, PINK, OVER);
    s.text('31명', 4.6, cy - 9, 42, 16.4, { bold: true, color: INK, lh: 1.1 });
    s.text(body, 6, H - 17, 38, 3, { color: INK, lh: 1.4 });
    s.text('밴드부가 가장 붐볐어요', 43, 4.6, 52, 5.2, { bold: true, color: INK, lh: 1.2 });
    s.chart(40, 12, 59, H - 14, chart);
    return s.items;
  }
  const d = s.pick(0, flat ? 44 : 56, 74), cy = d * 0.42, size = s.pick(0, flat ? 19 : 24, 30), small = s.pick(0, 3.4, 4.4);
  s.dot(28, cy, d, SUN); s.dot(40, cy + d * 0.14, d * 0.78, PINK, OVER);
  s.text('31명', 5, cy - size * 0.55, 70, size, { bold: true, color: INK, lh: 1.1 });
  const tx = s.pick(0, 63, 6), ty = s.pick(0, flat ? 7 : 11, d + 6);
  const end = s.text(head, tx, ty, s.pick(0, 33, 88), s.pick(0, 5, 9), { bold: true, color: INK, lh: 1.2 });
  const next = s.text(body, tx, end + s.pick(0, 2, 2), s.pick(0, 34, 88), small, { color: INK, lh: 1.45 });
  const top = Math.max(next, cy + d * 0.53) + s.pick(0, 3, 6);
  s.chart(4, top, 92, H - top - s.pick(0, 4, 9), chart);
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

const FORM = [['이름', '4학년 2반 하늘'], ['1순위', '별 관측반'], ['까닭', '달을 크게 보고 싶어요'], ['2순위', '텃밭 요리반'], ['까닭', '직접 길러 먹고 싶어요']];
const risoForm = (a) => {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', flat = H < 115;
  // 신청서 뒤로 노랑과 분홍 종이가 조금씩 어긋나 있다.
  const [x, y, w, h] = wide ? [42, 6, 51, H - 13] : [8, s.pick(0, flat ? 39 : 50, 72), 82, H - s.pick(0, flat ? 47 : 60, 88)], o = s.pick(3, 3.4, 4);
  screen(s, 100 - s.pick(8, 14, 18), s.pick(-2, 4, 8), s.pick(8, 11, 14), 1, 2, SUN);
  s.rect(x + o, y + o, w, h, SUN);
  s.rect(x - o, y + o * 1.7, w, h, PINK, { op: 86 });
  s.rect(x, y, w, h, PAPER);
  const size = s.pick(3, flat ? 3.9 : 4.3, 4.8), pad = s.pick(3, 4, 5), lab = size * 1.35;
  const y1 = s.text('동아리 신청서', x + pad, y + pad * 0.8, w - pad * 2, lab, { bold: true, color: INK, align: 'c' }) + pad * 0.5;
  const looks = {};
  FORM.forEach((_, r) => { looks[`${r}:0`] = { bold: true, bl: 0, align: 'c' }; looks[`${r}:1`] = { br: 0, color: r ? BLUE : INK, bold: r === 1 || r === 3 }; });
  s.table(FORM, x + pad, y1, w - pad * 2, y + h - pad - y1, { cols: [0.24, 0.76], size, color: INK, lc: INK, line: 0.16, align: 'l', looks });
  const small = s.pick(3.2, 3.6, 4.6), body = wide ? '짝에게 까닭을 먼저\n말해 봐요. 그다음\n3분 동안 적어요.' : '짝에게 까닭을 먼저 말해 봐요.\n그다음 3분 동안 적어요.';
  const end = s.text(wide ? '신청서를\n미리\n써 봐요' : '신청서를\n미리 써 봐요', 6, s.pick(6, flat ? 5 : 8, 12), wide ? 34 : 76, s.pick(8.6, flat ? 9.6 : 12, 14), { bold: true, color: PAPER, lh: 1.12 });
  if (wide) s.text(body, 6, H - 6 - small * 4.2, 34, small, { color: PAPER, lh: 1.4 });
  else s.text(body, 6, end + s.pick(0, 1.4, 3), 80, small, { color: PAPER, lh: 1.4 });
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
  const q = s.pick(3.4, H < 115 ? 4.7 : 5.2, 5.8), b = s.pick(3, H < 115 ? 3.4 : 3.5, 4.2), x = wide ? 54 : 6, w = wide ? 43 : 88;
  const y0 = s.pick(5.5, H < 115 ? 45 : 47.5, 84), foot = s.pick(5.5, 5, 8), gap = s.pick(2.6, 2.2, 2.4);
  const lines = !wide && (H - y0 - foot - gap * 3) / 4 > q * 1.25 + b * 1.4 * 2 ? 2 : 1, tall = q * 1.25 + b * 1.4 * lines;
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
  if (base) s.rect(x, y, w, h + 0.2, base);   // 아래 칸과 맞닿는 곳에 실금이 비치지 않게 조금 내민다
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
  if (wide) title(s, '공연 순서', 6, (t * 1.5 - 8.6) / 2 + 0.6, w, 8.6, NAVY);
  else { const size = Math.min(w / 4.6, t * 0.6, 12); title(s, '공연 순서', 6, (t - size) / 2, w, size, NAVY); }
  ACTS.forEach(([time, name, who], i) => {
    const y = t * (i + 1 + up);
    s.rule(6, y, x - 6, NAVY, 0.2);
    if (s.mode === 'wide') {
      const top = y + (t - 8) / 2 - 0.5;
      s.text(time, 6, top + 0.2, 12, 5.4, { font: HEAVY, color: GREEN, lh: 1 });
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

/** 연습한 횟수. 차트의 숫자를 바꾸면 큰 숫자(합계)도 함께 고친다. */
const blockPractice = (a) => {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide';
  const chart = { kind: 'hbar', labels: ['난타', '리코더', '그림자극', '합창'], series: [{ name: '연습한 횟수', values: [18, 14, 22, 6] }], palette: 'basic', unit: '번', color: NAVY };
  const about = '9월부터 네 무대가\n연습한 횟수예요', top = '그림자극은 스물두 번이나 모였어요';
  if (wide) {
    const t = 18.8, w = t * 2, y = H - t;
    s.rect(-1, -1, w + 1, y + 1, RED);
    tiles(s, 0, y, t, [[0, 0, 1, NAVY, 'q', ROSE, 0], [1, 0, 1, SAND, 'h', GREEN, 'r']]);
    title(s, '60번', 5, (y - 11.4 - 15.4) / 2, w, 15.4, SAND);
    s.rect(-1, y - 11.4, w + 1, 11.6, NAVY);
    s.text(about, 5, y - 10, w - 6, 3.1, { bold: true, color: SAND, lh: 1.4 });
    title(s, top, w + 5, 5.4, 95 - w, Math.min(4.8, (88.6 - w) / 12), NAVY);
    s.chart(w + 3, 13, 95 - w, H - 16, chart);
    return s.items;
  }
  const t = H > 160 ? 50 : H > 115 ? 100 / 3 : 25, side = 100 - t, tall = H > 160 ? t * 1.4 : H > 115 ? t * 1.3 : 36, small = s.pick(0, 3.6, 4.6);
  s.rect(-1, -1, side + 1.1, tall + 1, RED);
  tiles(s, side, 0, t, [[0, 0, 1, NAVY, 'q', ROSE, 0]]);
  s.rect(side, t - 0.1, t + 1, tall - t + 0.1, GREEN);
  title(s, '60번', 6, (tall - s.pick(0, 26, 21)) / 2, side, s.pick(0, 26, 21), SAND);
  s.rect(-1, tall, 102, small * 2.8 + s.pick(0, 5, 8), NAVY);
  const y = s.text(about, 6, tall + s.pick(0, 2.5, 4), 88, small, { bold: true, color: SAND, lh: 1.4 }) + s.pick(0, 2.5, 4) + s.pick(0, H < 115 ? 4 : 6, 9);
  title(s, top, 6, y, 90, s.pick(0, 5.6, 6.4), NAVY);
  s.chart(4, y + s.pick(0, 7.4, 11), 91, H - y - s.pick(0, 10.4, 20), chart);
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

const LIGHT = [['손전등', '무대 뒤에서\n불을 켜요'], ['구멍 낸 종이', '손전등에 가까울수록\n달이 커져요'], ['하얀 천', '천에 닿은 빛이\n달이 돼요']];
const blockLight = (a) => {
  // 손전등의 빛이 종이 구멍을 지나 천에 닿는 그림. 가로 장은 왼쪽에서 오른쪽으로, 나머지는 아래에서 위로 비춘다.
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', flat = H < 115;
  const name = s.pick(4.6, flat ? 5 : 5.8, 7), small = s.pick(3, flat ? 3.4 : 3.8, 4.6);
  const say = (i, x, y, w, color) => s.text(LIGHT[i][1], x, s.text(LIGHT[i][0], x, y, w, name, { font: HEAVY, color, lh: 1.2 }) + 0.6, w, small, { color, lh: 1.4 });
  if (wide) {
    const cy = 14 + (H - 14 - 19) / 2, d = 21, x3 = 67, x0 = 13.5, xp = 37, gap = d * (xp - x0) / (x3 - x0);
    s.rect(x3, -1, 101 - x3, H + 2, NAVY);
    s.shape('tri', (x0 + x3) / 2 - d / 2, cy - (x3 - x0) / 2, d, x3 - x0 + 2, ROSE, { rot: -90 });
    s.rect(xp - 1, cy - 10.5, 2.4, 10.5 - gap / 2, RED); s.rect(xp - 1, cy + gap / 2, 2.4, 10.5 - gap / 2, RED);
    s.rect(-1, cy - 3, 10.6, 6, GREEN); half(s, 2.9, cy - 5, 10, GREEN, 'r');
    s.rect(12.8, cy - 5, 1.4, 10, NAVY);
    s.dot((x3 + 100) / 2, cy, d, SAND);
    title(s, '달은 이렇게 떠요', 6, 5, 60, 8.6, NAVY);
    const y = H - 18.8;
    say(0, 6, y, 22, NAVY); say(1, 32, y, 33, NAVY); say(2, x3 + 5, y, 27, SAND);
    return s.items;
  }
  const long = s.mode === 'tall', d = s.pick(0, flat ? 28 : 38, 42), cx = 28, top = s.pick(0, flat ? 49 : 65, 76), lamp = H - s.pick(0, 15, 20), mid = top + (lamp - top) * (H < 130 ? 0.5 : 0.6), gap = d * (lamp - mid) / (lamp - top), tx = 56;
  s.shape('tri', cx - d / 2, top - 1.6, d, lamp - top + 1.6, ROSE, { rot: 180 });   // 빛의 윗변은 천 뒤로 조금 숨긴다
  s.rect(-1, -1, 102, top + 1, NAVY);
  s.rect(4, mid - 1.2, cx - gap / 2 - 4, 2.4, RED); s.rect(cx + gap / 2, mid - 1.2, 52 - cx - gap / 2, 2.4, RED);
  s.rect(cx - 7, lamp - 0.6, 14, 1.8, NAVY); half(s, cx - 7, lamp + 1.1, 14, GREEN, 't'); s.rect(cx - 4, lamp + 5, 8, H - lamp, GREEN);
  s.dot(cx, top - d / 2 - 3, d, SAND);
  title(s, long ? '달은\n이렇게\n떠요' : '달은 이렇게 떠요', long ? tx : 6, s.pick(0, flat ? 5 : 8, 10), long ? 40 : 90, s.pick(0, flat ? 10 : 12, 11), SAND);
  say(2, tx, top - s.pick(0, flat ? 9 : 13, 6) - name * 1.2 - small * 2.8, 41, SAND);
  say(1, tx, mid - name * 0.7 - small, 41, NAVY);
  say(0, tx, H - s.pick(0, 4, 8) - name * 1.2 - small * 2.8, 41, NAVY);
  return s.items;
};

// 여덟 박 장단. 칸의 차례를 바꾸면 다른 장단이 된다: 쿵(발) · 짝(손뼉) · 쉼
const BEATS = ['쿵', '쿵', '짝', '쉼', '쿵', '짝', '짝', '쉼'];
const blockBeat = (a) => {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', tall = s.mode === 'tall', flat = H < 115;
  const cols = tall ? 2 : 4, t = s.pick(Math.min(18, (H - 20) / 2), 25, 28), x = 100 - t * cols, y = s.pick(H - t * 2, flat ? 23 : 38, H - t * 4);
  s.rect(x, y, 101 - x, t * (tall ? 4 : 2), SAND);
  BEATS.forEach((beat, i) => {
    const c = i % cols, r = Math.floor(i / cols), size = t * 0.36, by = y + r * t;
    tiles(s, x, y, t, [beat === '쿵' ? [c, r, 1, ROSE, 'o', NAVY, 0.84] : beat === '짝' ? [c, r, 1, SAND, 'q', GREEN, 0] : [c, r, 1, SAND, 'o', RED, 0.24]]);
    if (beat !== '쉼') s.text(beat, x + c * t + (beat === '짝' ? -t * 0.1 : 0), by + t * (beat === '짝' ? 0.58 : 0.5) - size * 0.5, t, size, { font: HEAVY, color: SAND, align: 'c', lh: 1 });
  });
  const how = ['쿵은 발 구르기', '짝은 손뼉 치기', '점은 한 번 쉬기'], when = wide || tall ? '마지막 노래 때\n다 같이 쳐요' : '마지막 노래 때 다 같이 쳐요';
  if (wide || tall) {
    const small = s.pick(3, 4.4), h = t * (wide ? 2 : 4);
    s.rect(-1, y, x + 1.1, h + 1, NAVY);
    const next = s.text(when, 6, y + s.pick(4, 9), x - 8, s.pick(3.2, 5), { bold: true, color: ROSE, lh: 1.4 });
    if (wide) s.text(how.join('\n'), 6, H - 6 - small * 4.8, x - 7, small, { color: SAND, lh: 1.6 });
    else how.forEach((line, i) => s.text(line.replace('은 ', '은\n'), 6, next + 8 + i * 19, x - 8, small, { color: SAND, lh: 1.4 }));
    title(s, wide ? '같이 장단을 쳐 봐요' : '같이\n장단을\n쳐 봐요', 6, wide ? (y - 11) / 2 : (y - 44) / 2 + 1, 90, wide ? 11 : 15, SAND);
    return s.items;
  }
  title(s, '같이 장단을 쳐 봐요', 6, (y - 11.4) / 2, 92, 11.4, SAND);
  s.rect(-1, y + 50, 102, H - y - 49, NAVY);
  const big = flat ? 3.8 : 5, small = flat ? 3.4 : 4.2, room = H - y - 50, high = big * 1.4 + small * 4.8 + 1, top = y + 50 + (room - high) / 2;
  s.text(how.join('\n'), 6, s.text(when, 6, top, 88, big, { bold: true, color: ROSE, lh: 1.4 }) + 1, 88, small, { color: SAND, lh: 1.6 });
  return s.items;
};

const SEATS = [['1, 2학년\n가족', GREEN, SAND], ['3, 4학년\n가족', SAND, NAVY], ['5, 6학년\n가족', NAVY, SAND]];
const blockSeats = (a) => {
  // 위에서 내려다본 강당. 반원은 앉은 사람의 머리, 네모는 의자다.
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', flat = H < 115;
  const x = wide ? 40 : 0, y = s.pick(0, flat ? 31 : 44, 66), t = (100 - x) / 3, stage = s.pick(H * 0.2, flat ? 13 : 17, 22), kids = s.pick(H * 0.15, flat ? 9 : 12, 16), big = s.pick(4, 5, 5.6);
  s.rect(x, y - 1, 101 - x, stage + 1, RED);
  title(s, '무대', x + (100 - x) / 2 - 10, y + (stage - big * 1.5) / 2, 20, big * 1.5, SAND); s.items.at(-1).align = 'c';
  s.shape('pill', x + (100 - x) * 0.18, y + stage + kids * 0.2, (100 - x) * 0.64, kids * 0.6, SAND);
  s.text('무대에 서는 어린이', x, y + stage + (kids - big * 1.04) / 2, 100 - x, big * 0.8, { bold: true, color: NAVY, align: 'c' });
  SEATS.forEach(([who, color, ink], i) => {
    const sx = x + t * i, sy = y + stage + kids;
    half(s, sx, sy - t / 2, t, color, 'b');
    s.rect(sx, sy + t / 2 - 0.3, t + (i === 2 ? 1 : 0.1), H - sy - t / 2 + 1.3, color);
    s.text(who, sx, sy + t / 2 + (H - sy - t / 2 - big * 2.6) / 2 - 1.4, t, big, { bold: true, color: ink, align: 'c' });
  });
  const small = s.pick(3.1, 3.6, 4.8), body = '5시 40분부터 들어와요.\n한 가족에 네 자리씩\n나란히 앉으면 돼요.';
  if (wide) {
    title(s, '어디에\n앉을까요?', 6, 5.4, 34, 8.4, NAVY);
    s.text(body, 6, H - 6 - small * 4.35, 33, small, { color: NAVY, lh: 1.45 });
  } else {
    const end = title(s, '어디에 앉을까요?', 6, s.pick(0, flat ? 5 : 8, 13), 92, s.pick(0, flat ? 10 : 12.4), NAVY);
    s.text('5시 40분부터 들어와요.\n한 가족에 네 자리씩 나란히 앉으면 돼요.', 6, end + s.pick(0, 2, 4), 88, s.pick(0, flat ? 3.6 : 4.2, 4.6), { color: NAVY, lh: 1.45 });
  }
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
    ['term', '한 학기 표', BLUE, risoTerm], ['pick', '나에게 맞는 곳', PAPER, risoPick],
    ['crowd', '신청 수 차트', PAPER, risoCrowd], ['steps', '신청하는 순서', SUN, risoSteps],
    ['form', '신청서 써 보기', BLUE, risoForm], ['asks', '자주 묻는 물음', PINK, risoAsks]]),
  ...family('block', '색면 구성', '예술제나 전시회처럼 눈에 띄어야 하는 자료에', [
    ['cover', '표지', ROSE, blockCover], ['program', '프로그램', SAND, blockProgram],
    ['practice', '연습 횟수 차트', ROSE, blockPractice], ['stage', '무대 소개', NAVY, blockStage],
    ['light', '원리 그림', SAND, blockLight], ['beat', '함께 하는 장단', RED, blockBeat],
    ['seats', '자리 안내', ROSE, blockSeats], ['invite', '초대 안내', GREEN, blockInvite]]),
];
