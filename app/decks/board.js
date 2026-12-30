// '곧 출발합니다': 글자 조각이 넘어가는 안내판이 이끄는 수학여행 안내. 중학교 2학년이 버스 네 대로 1박 2일을 다녀온다(2027년 5월 20일 목요일, 21일 금요일).
// 판은 그림(app/plates/board-*.webp)이고 글자는 모두 고칠 수 있는 글이다. 큰 글자는 한 칸에 한 글자씩 들어간다: 글자 사이를 한 칸 띄우고, 빈 칸은 한글 너비의 빈칸(HOLE)으로 적는다.
// 카카오큰글씨의 한글은 너비가 모두 같아서(글자 크기의 0.894배, 띄어쓰기 0.204배) 글자 크기를 칸 너비 ÷ 1.098 로 두면 칸마다 꼭 하나씩 놓인다. 숫자는 너비가 달라 따로 놓는다.
// 가로로 긴 장은 한 칸이 100 ÷ 7, 세로로 긴 장은 25 다. 색은 지금 떠나는 줄에만 주황을 쓴다.
import { sheet, deck } from './kit.js';
import { plateRatio } from '../plates/index.js';

const BIG = 'kakao-big-sans', HOLE = '\u3000';
const NIGHT = '#111312', INK = '#17140F', WHITE = '#F4F0E4', ORANGE = '#FF9A2E', GRAY = '#B4B8B2', SEAM = '#0B0C0B', PAPER = '#EDE7D9';
const C = 100 / 7, R = 14.0625;                 // 가로로 긴 장의 한 칸: 너비와 높이
const Q = 25, QR = R * 1.75;                     // 세로로 긴 장의 한 칸, 가로 판을 네 칸만 잘라 썼을 때의 높이

const ALT = {
  cover: '검은 글자판 가운데 한 줄이 왼쪽부터 주황색으로 넘어가고 있는 안내판', blank: '비어 있는 검은 안내판', rows: '넓은 칸이 줄지어 있는 검은 안내판', orange: '모든 칸이 주황색으로 바뀐 안내판', cream: '비어 있는 크림색 안내판',
  seam: '칸 가운데의 가는 틈', cuts: '막대를 아홉 칸으로 자르는 세로줄', boots: '주황색 고무장화 한 켤레와 검은 물병', dusk: '해 질 녘 갯벌에 늘어선 말뚝과 바위섬 위의 등대', bus: '크림색 바탕에 주황 띠를 두른 버스', shell: '위에서 내려다본 주황색 버스, 앞쪽에 핸들과 문이 보인다',
};

/** 그림에서 (u, v, uw, vh)만큼을 잘라 (x, y)에 너비 w 로 놓는다. 그림의 자리는 그림의 너비를 100 으로 본 값이다. 돌려주는 값은 아래 끝 y */
function piece(s, id, alt, [u, v, uw, vh], x, y, w, more = {}) {
  const high = 100 / plateRatio(id), h = (w * vh) / uw;
  s.photo(id, x, y, w, h, { at: [(u + uw / 2) / 100, (v + vh / 2) / high], zoom: Math.max(1, uw / 100 >= vh / high ? 100 / uw : high / vh), deco: 'cut', alt, ...more });
  return y + h;
}
/** 세로로 긴 장의 빈 판을 y 부터 아래로 잇는다. S 는 네 칸짜리 줄(25), W 는 넓은 칸 두 줄(12.5씩). 장 밖으로 넘치는 만큼은 자른다 */
function strip(s, kinds, y) {
  for (const k of kinds) { const h = Math.min(Q, s.H - y); if (h > s.H * 0.05) piece(s, 'board-tall', ALT.blank, [0, k === 'W' ? Q * 5 : Q, 100, h], 0, y, 100); y += h; }
}
/** 큰 글자: 칸마다 한 글자. word 의 띄어쓰기는 빈 칸이 된다. 숫자는 한 글자씩만 넣는다 */
function big(s, word, x, y, cw, ch, color = WHITE) {
  const n = [...word].length, size = Math.floor((cw / 1.098) * 100) / 100, digit = /^\d$/.test(word), left = digit ? x : x + (cw - size * 0.894) / 2;
  s.text([...word].map((c) => (c === ' ' ? HOLE : c)).join(' '), left, y + ch / 2 - size * 0.645, digit ? cw : Math.min(100 - left, n * cw), size, { font: BIG, color, lh: 1.2, fit: false, align: digit ? 'c' : 'l' });
}
/** 글자 위로 지나가는 틈과 그늘(n 칸) */
const seams = (s, x, y, cw, n) => piece(s, 'board-seam', ALT.seam, [0, R * 3, C * n, R], x, y, cw * n);
/** 넓은 칸의 낱말. 칸의 가운데 높이에 놓는다 */
const word = (s, text, x, y, w, h, size, color = WHITE, more = {}) => s.text(text, x, y + h / 2 - size * 0.645, w, size, { font: BIG, color, lh: 1.2, ...more });
const cut = (s, x, y, w, thick = 0.36) => s.rect(x, y - thick / 2, w, thick, SEAM);
/** 큰 칸(너비 cw)의 가운데 틈만. y 는 칸의 가운데 */
const slit = (s, x, y, cw, n) => { const k = cw / C, high = 4; piece(s, 'board-seam', ALT.seam, [0, R * 4.5 - high / 2, C * n, high], x, y - (high * k) / 2, cw * n); };

// 1. 표지: 3호차 줄이 주황으로 넘어가는 순간
const FACTS = [['5월 20일 목요일', '8시 20분', '1박 2일 수학여행'], ['솔바람중학교', '2학년 모두', '갯벌, 염전, 등대']];
function cover(a) {
  const s = sheet(a), { H } = s;
  if (s.mode === 'wide') {
    s.photo('board-cover', 0, 0, 100, H, { at: [0.5, H / 2 / (100 / plateRatio('board-cover'))], alt: ALT.cover });
    big(s, '3', 0, R, C, R, INK); big(s, '호차', C, R, C, R, INK); seams(s, 0, R, C, 3);
    big(s, '곧 출발합니다', 0, R * 2, C, R); seams(s, 0, R * 2, C, 7);
    FACTS.forEach((line, r) => { const y = R * 3 + (R / 2) * r; line.forEach((t, c) => word(s, t, C * 2 * c + 2, y, C * (c === 2 ? 3 : 2) - 3, R / 2, 3.4, r ? GRAY : WHITE)); });
    return s.items;
  }
  const from = s.pick(0, H < 112 ? 2 : 1, 0), at = (r) => (r - from) * Q, high = 100 / plateRatio('board-tall');
  s.photo('board-tall', 0, 0, 100, H, { at: [0.5, (from * Q + H / 2) / high], alt: ALT.cover });
  big(s, '3', 0, at(2), Q, Q, INK); big(s, '호차', Q, at(2), Q, Q, INK); seams(s, 0, at(2), Q, 3);
  big(s, '곧 출발', 0, at(3), Q, Q); seams(s, 0, at(3), Q, 4);
  big(s, '합니다', 0, at(4), Q, Q); seams(s, 0, at(4), Q, 4);
  ['5월 20일 목요일 8시 20분', '솔바람중학교 2학년 수학여행'].forEach((t, r) => { word(s, t, 4, at(5) + 12.5 * r, 93, 12.5, 6.4, r ? GRAY : WHITE); });
  return s.items;
}

// 2. 첫날 갈 곳: 때, 곳, 하는 일이 여섯 줄로 뜬다. 지금 떠나는 줄만 주황이다
const PLAN = [['08:20', '학교', '출발'], ['10:00', '갯벌', '조개 관찰'], ['12:30', '솔숲', '도시락'], ['14:00', '염전', '소금 모으기'], ['17:00', '숙소', '짐 풀고 저녁'], ['19:00', '등대', '노을 보기']];
function plan(a) {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', looks = {};
  PLAN.forEach((line, r) => line.forEach((_, c) => { looks[`${r}:${c}`] = { align: 'l', z: 2.5, ...(r ? (c === 2 ? { color: GRAY } : {}) : { color: ORANGE }) }; }));
  const style = { font: BIG, color: WHITE, line: 0, looks };
  if (wide) {
    piece(s, 'board-cover', ALT.blank, [0, 0, 100, R], 0, 0, 100);
    big(s, '첫날 갈 곳', 0, 0, C, R); seams(s, 0, 0, C, 7);
    piece(s, 'board-rows', ALT.rows, [0, 0, 100, H - R], 0, R, 100);
    s.table(PLAN, 1.1, R, 98.9, (R / 2) * 6, { cols: [C * 2, C * 2, C * 3 - 1.1], size: 1.75, ...style });
    return s.items;
  }
  const tops = H < 112 ? 1 : s.pick(0, 2, 3), y = tops * Q, skip = s.pick(0, 0, 1), row = 12.5;
  strip(s, 'SSS'.slice(0, tops), 0);
  if (tops === 1) { big(s, '첫날', 0, 0, Q, Q); seams(s, 0, 0, Q, 4); } else { const t = (tops - 2) * Q; big(s, '첫날', 0, t, Q, Q); seams(s, 0, t, Q, 4); big(s, '갈 곳', 0, t + Q, Q, Q); seams(s, 0, t + Q, Q, 4); }
  piece(s, 'board-lines', ALT.rows, [0, 0, 100, H - y], 0, y, 100);
  s.table(PLAN, 1.4, y + row * skip, 98.6, row * 6, { cols: [Q, 37.5, 36.1], size: 2.4, ...style });
  return s.items;
}

// 3. 큰 한마디: 판 전체가 주황으로 바뀐다
function gate(a) {
  const s = sheet(a), { H } = s;
  if (s.mode === 'wide') {
    const ch = 28.125, z = 23;
    const one = (t, c, r) => s.text(t, Q * c, ch * r + ch / 2 - z * 0.645, Q, z, { font: BIG, color: INK, lh: 1.2, fit: false, align: 'c' });
    s.photo('board-orange', 0, 0, 100, H, { at: [0.5, H / 2 / (100 / plateRatio('board-orange'))], alt: ALT.orange });
    one('8', 0, 0); one('시', 1, 0); one('2', 0, 1); one('0', 1, 1); one('분', 2, 1);
    slit(s, 0, ch / 2, Q, 2); slit(s, 0, ch * 1.5, Q, 3);
    [['8시까지', '운동장으로'], ['버스 네 대', '함께 출발']].forEach((lines, i) => lines.forEach((t, r) => s.text(t, Q * (2 + i) + 2.4, ch / 2 + (r ? 1.5 : -6.7), 22, 4, { color: INK, bold: true, lh: 1.3 })));
    if (H > 62) ['짐은 버스 짐칸에 싣기', '늦으면 담임 선생님께 전화'].forEach((t, i) => word(s, t, 50 * i + 2.6, ch * 2, 46, 7.2, 3.9, INK));
    return s.items;
  }
  const cw = 100 / 3, ch = 37.5, z = 30, from = H < 112 ? 5 : s.pick(0, 4, 3), y = ch * 2;
  const one = (t, c, r) => s.text(t, cw * c, ch * r + ch / 2 - z * 0.645, cw, z, { font: BIG, color: INK, lh: 1.2, fit: false, align: 'c' });
  piece(s, 'board-orange', ALT.orange, [0, 0, 75, 56.25], 0, 0, 100);
  one('8', 0, 0); one('시', 1, 0); one('2', 0, 1); one('0', 1, 1); one('분', 2, 1);
  slit(s, 0, ch / 2, cw, 2); slit(s, 0, ch * 1.5, cw, 3);
  strip(s, from === 5 ? 'W' : from === 4 ? 'SWS' : 'SSWS', y);
  if (from < 5) { big(s, '출발', 0, y + (4 - from) * Q, Q, Q); seams(s, 0, y + (4 - from) * Q, Q, 4); }
  ['8시까지 운동장에 모이기', '버스 네 대가 함께 떠납니다'].forEach((t, r) => { const top = y + (5 - from) * Q + 12.5 * r; word(s, t, 4, top, 93, 12.5, 6.4, r ? GRAY : WHITE); });
  return s.items;
}

// 4. 버스 자리: 위에서 내려다본 버스. 앞쪽 왼쪽이 운전석이고 맨 뒷줄만 다섯 자리다
const seatAt = (line, side) => (line === 10 ? 41 + [0, 1, 2, 3, 4][side] : side === 2 ? 0 : line * 4 + [1, 2, 0, 3, 4][side]);
function seats(a) {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', tall = s.mode === 'tall';
  const seat = (line, side) => { const n = seatAt(line, side); return n ? [String(n), n <= 2 ? { bgc: ORANGE, color: INK } : n <= 8 ? { bgc: WHITE, color: INK } : { bgc: '#3B403E' }] : ['', {}]; };
  // 가로 장에서는 버스가 왼쪽을 보고, 세로 장에서는 위를 본다. 사람이 앞을 볼 때 왼쪽 창가가 1번이다
  const grid = wide ? Array.from({ length: 5 }, (_, r) => Array.from({ length: 11 }, (_, c) => seat(c, 4 - r))) : Array.from({ length: 11 }, (_, r) => Array.from({ length: 5 }, (_, c) => seat(r, c)));
  const looks = {}; grid.forEach((line, r) => line.forEach(([, look], c) => { looks[`${r}:${c}`] = { ...look, z: 2.6 }; }));
  const body = '#171918', style = { font: BIG, color: WHITE, lc: body, line: 0.8, looks };
  const lines = grid.map((line) => line.map(([t]) => t));
  // 표의 바깥 줄이 마지막 열의 너비를 먹으므로 그 열만 줄 두께만큼 넓힌다. 두 자리 숫자가 꺾이지 않는다
  const cols = (n, w) => Array.from({ length: n }, (_, c) => (w - style.line) / n + (c === n - 1 ? style.line : 0));
  // 몸통은 그림이다. 거울이 나온 자리(pad)를 빼고 재고, 그 안에 좌석 표를 얹는다
  if (wide) {
    const w = 93.2, h = 33.4, x = 3.4, y = H - h - (H > 62 ? 6 : 3), tx = x + 12.4, tw = 78.6, ty = y + 2, th = h - 4;
    s.text('3호차', x - 0.7, H > 62 ? 4.4 : 0.4, 50, H > 62 ? 18 : 15.4, { font: BIG, color: INK, lh: 1.2, fit: false });
    if (H > 62) s.text('1번과 2번은 선생님 자리입니다.\n3번부터 8번까지는 멀미하는\n사람이 먼저 고르고, 나머지는\n뽑기로 정합니다.', 53, 5.9, 43, 3.2, { color: INK, bold: true, lh: 1.5, fit: false });
    else s.text('1번과 2번은 선생님 자리입니다.\n3번부터 8번까지는 멀미하는 사람이\n먼저 고르고, 나머지는 뽑기로 정합니다.', 46.4, 2.6, 52, 3, { color: INK, bold: true, lh: 1.5, fit: false });
    s.cutout('board-shell', x - 2.6, y - 2.6, w + 5.2, { alt: ALT.shell });
    s.table(lines, tx, ty, tw, th, { cols: cols(11, tw), size: 1.2, ...style });
    return s.items;
  }
  // 세로로 긴 장의 몸통은 길이가 너비의 2.2배다
  const one = H < 112, top = tall ? 41 : 5, h = Math.min(H - top - 5, tall ? 132 : 119), w = h / 2.2, x = 95.4 - w, y = top + (H - top - 5 - h) / 2, pad = 0.26 / 4.2 * w;
  s.text(tall ? '3호차' : '3\n호차', 3, tall ? 7 : one ? 1 : 3, tall ? 90 : 45, tall ? 27 : one ? 20 : 18.5, { font: BIG, color: INK, lh: 1.06, fit: false });
  s.text(tall ? '1번과\n2번은\n선생님\n자리입니다.\n\n멀미하는\n사람은\n3번부터\n8번까지\n먼저\n고릅니다.' : '1번과 2번은\n선생님\n자리입니다.\n\n멀미하는\n사람이 3번부터\n8번까지 먼저\n고르고, 나머지는\n뽑기로 정합니다.', 3.6, tall ? 46 : y + h - 9 * 1.45 * (one ? 3.7 : 3.9) + (one ? 0.6 : 0), tall ? 28 : one ? 44 : 34, tall ? 4.4 : one ? 3.7 : 3.9, { color: INK, bold: true, lh: 1.45 });
  s.cutout('board-upright', x - pad, y - pad, w + pad * 2, { alt: ALT.shell });
  const u = w / 42, th = h - 15.4 * u - 2 * u;
  s.table(lines, x + 2.4 * u, y + 15.4 * u, w - 4.8 * u, th, { cols: cols(5, w - 4.8 * u), size: one ? 1.12 : tall ? 1.75 : 1.55, ...style });
  return s.items;
}

// 5. 차트: 막대를 십 분짜리 칸으로 자른다. 막대의 자리는 차트가 글을 놓는 셈(src/chart.js, 글자 크게)과 같게 잰다
const LEGS = [['갯벌까지', 90], ['염전까지', 20], ['숙소까지', 20], ['학교까지', 90]];
function legs(a) {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', tall = s.mode === 'tall', one = !wide && H < 112;
  const chart = (x, y, w, h) => {
    const m = Math.min(w, h) / 100, f = Math.min(w * 0.054, h * 0.096), left = x + 3.4 * m + 4.6 * 0.86 * f + 1.8 * m, right = x + w - 3.4 * m - (2 * 0.57 + 0.95 + 0.4) * 0.9 * f;
    const top = y + 3 * m, group = (h - 5.4 * m) / 4, bar = group * 0.72 * 0.88;
    s.chart(x, y, w, h, { kind: 'hbar', labels: LEGS.map(([t]) => t), series: [{ name: '걸리는 시간', values: LEGS.map(([, n]) => n) }], unit: '분', colors: [ORANGE], color: WHITE });
    LEGS.forEach(([, n], i) => { const w = (right - left) * (n / 90); piece(s, 'board-cuts', ALT.cuts, [0, 0, (n / 90) * 100 - 0.8, (100 * bar) / (right - left) + 2], left, top + group * i + (group - bar) / 2 - 0.4, w * (1 - 0.72 / n)); });
    LEGS.forEach(([, n], i) => cut(s, left + 0.2, top + group * (i + 0.5), (right - left) * (n / 90) - 0.4));
    return { left, right, first: top + (group - bar) / 2, gap: top + group * 1.14, group };
  };
  if (wide) {
    const y = H > 62 ? 27 : 19.4, box = chart(3.4, y, 93.2, H - y - 0.8), bw = H > 62 ? 50 : 42;
    piece(s, 'board-cover', ALT.blank, [0, 0, 100, R], 0, 0, 100);
    big(s, '9', 0, 0, C, R, ORANGE); big(s, '0', C, 0, C, R, ORANGE); big(s, '분', C * 2, 0, C, R, ORANGE); seams(s, 0, 0, C, 3);
    s.cutout('board-bus', box.right - bw - 0.6, box.first - bw / plateRatio('board-bus') * 0.928, bw, { alt: ALT.bus });
    s.text('한 칸이 10분입니다. 갈 때와 올 때\n90분씩 타고, 중간에 한 번 쉽니다.\n타기 전에 화장실에 다녀오세요.', 47, box.gap + (box.group * 2 - 14) / 2 - 0.9, 50, 3.3, { color: WHITE, bold: true, lh: 1.5 });
    return s.items;
  }
  // 세로로 긴 장: 위에서부터 큰 글자, 버스, 차트, 글. 버스와 차트가 남은 높이를 나눠 갖는다
  const y0 = tall ? Q : 0, z = one ? 3.4 : 4, th = z * 1.45 * 3, foot = tall ? 11 : 4, bw = one ? 52 : H < 130 ? 70 : 84, bh = bw / plateRatio('board-bus'), y = y0 + Q + bh * 0.928 + (one ? -1.6 : H < 130 ? 0 : 3), box = chart(3, y, 94, H - y - th - foot - (one ? 0 : 3));
  strip(s, tall ? 'SS' : 'S', 0);
  big(s, '9', 0, y0, Q, Q, ORANGE); big(s, '0', Q, y0, Q, Q, ORANGE); big(s, '분', Q * 2, y0, Q, Q, ORANGE); seams(s, 0, y0, Q, 3);
  s.cutout('board-bus', box.right - bw + 1, box.first - bh * 0.928, bw, { alt: ALT.bus });
  s.text('한 칸이 10분입니다.\n갈 때와 올 때 90분씩 타고, 중간에 한 번 쉽니다.\n타기 전에 화장실에 다녀오세요.', 4, H - th - foot, 93, z, { color: WHITE, bold: true, lh: 1.45 });
  return s.items;
}

// 6. 가방에 넣을 것과 집에 둘 것: 위는 크림색 판, 아래는 검은 판
const BAG = ['장화와 긴 양말', '갈아입을 옷', '물 한 병, 모자', '평소 먹는 약', '비닐봉지 두 장', '우산이나 비옷'], HOME = ['게임기', '새 신발', '탄산음료', '폭죽과 라이터', '비싼 물건', '많은 용돈'];
function bag(a) {
  const s = sheet(a), { H } = s;
  if (s.mode === 'wide') {
    // A4 가로는 높이가 한 칸쯤 남아 낱말 줄을 하나씩 더 둔다
    const x = C * 3, w = C * 4, rows = H > 62 ? 3 : 2, half = H / 2, wh = (half - R) / rows;
    s.photo('board-boots', 0, 0, x, H, { at: [rows === 3 ? 0.473 : 0.48, 0.5], alt: ALT.boots });
    [['가방에', BAG, 'board-cream', INK, 0], ['집에', HOME, 'board-cover', WHITE, half]].forEach(([title, list, id, color, y]) => {
      const alt = id === 'board-cream' ? ALT.cream : ALT.blank;
      if (rows === 3) piece(s, id, alt, [0, R * 3.5, w, half - R * 2], x, y + R * 2, w);
      piece(s, id, alt, [0, R * 3, w, R], x, y + R, w);
      piece(s, id, alt, [0, id === 'board-cream' ? R * 2 : 0, w, R], x, y, w);
      big(s, title, x, y, C, R, color); seams(s, x, y, C, 4);
      list.slice(0, rows * 2).forEach((t, i) => word(s, t, x + C * 2 * (i % 2) + 1.9, y + R + (R / 2) * (i >> 1), C * 2 - 3, rows === 3 && i > 3 ? wh : R / 2, 3.6, color === WHITE ? GRAY : INK));
    });
    cut(s, 0, half, x);
    return s.items;
  }
  if (H < 112) {
    // 정사각형: 사진 아래 한 줄을 크림색 네 칸과 검은 세 칸으로 나눈다
    const y = H - R * 2, w = C * 4;
    s.photo('board-boots', 0, 0, 100, y, { at: [0.5, 0.53], alt: ALT.boots });
    cut(s, 0, y / 2, 100);
    [0, 3].forEach((r, i) => { piece(s, 'board-cream', ALT.cream, [0, R * r, w, R], 0, y + R * i, w); piece(s, 'board-cover', ALT.blank, [w, R * r, C * 3, R], w, y + R * i, C * 3); });
    big(s, '가방에', 0, y, C, R, INK); big(s, '집에', w, y, C, R); seams(s, 0, y, C, 7);
    BAG.slice(0, 4).forEach((t, i) => word(s, t, C * 2 * (i % 2) + 1.9, y + R + (R / 2) * (i >> 1), C * 2 - 3, R / 2, 3.7, INK));
    ['게임기, 새 신발', '탄산음료, 폭죽과 라이터'].forEach((t, i) => word(s, t, w + 1.9, y + R + (R / 2) * i, C * 3 - 3, R / 2, 3.7, GRAY));
    return s.items;
  }
  if (s.mode === 'even') {
    const h = H - R * 4, z = 3.7;
    s.photo('board-boots', 0, 0, 100, h, { at: [0.5, 0.52], alt: ALT.boots });
    cut(s, 0, h / 2, 100);
    [['가방에', BAG, 'board-cream', INK, h], ['집에', HOME, 'board-cover', WHITE, h + R * 2]].forEach(([title, list, id, color, y]) => {
      [0, 3].forEach((r, i) => piece(s, id, id === 'board-cream' ? ALT.cream : ALT.blank, [0, R * r, 100, R], 0, y + R * i, 100));
      big(s, title, 0, y, C, R, color); seams(s, 0, y, C, 7);
      list.forEach((t, i) => word(s, t, C * 2 * (i % 3) + 1.9, y + R + (R / 2) * Math.floor(i / 3), C * 2 - 3, R / 2, z, color === WHITE ? GRAY : INK));
    });
    return s.items;
  }
  const g = QR * 2, h = H - g * 2;
  s.photo('board-boots', 0, 0, 100, h, { at: [0.5, 0.52], alt: ALT.boots });
  cut(s, 0, h / 2, 100, 0.5);
  [['가방에', BAG, 'board-cream', INK, h], ['집에', HOME, 'board-cover', WHITE, h + g]].forEach(([title, list, id, color, y]) => {
    [0, 3].forEach((r, i) => piece(s, id, id === 'board-cream' ? ALT.cream : ALT.blank, [0, R * r, C * 4, R], 0, y + QR * i, 100));
    big(s, title, 0, y, Q, QR, color); seams(s, 0, y, Q, 4);
    list.slice(0, 4).forEach((t, i) => word(s, t, 50 * (i % 2) + 3.2, y + QR + (QR / 2) * (i >> 1), 45, QR / 2, 6, color === WHITE ? GRAY : INK));
  });
  return s.items;
}

// 7. 활동: 큰 빈 칸 네 개에 모둠의 약속을 네 글자로 적는다
function promise(a) {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', tall = s.mode === 'tall', one = !wide && H < 112;
  const FIELDS = ['모둠', '적은 사람', '이 약속을 고른 까닭'];
  const fields = (y) => { piece(s, 'board-cream', ALT.cream, [0, R * 3, 100, R], 0, y, 100); FIELDS.forEach((t, i) => word(s, t, C * 2 * i + 2, y, C * 2 - 3 + (i === 2 ? C : 0), R / 2, 3.4, INK)); return y + R; };
  const TASK = '이틀 동안 모둠이 지킬 약속을 정해 칸에 적으세요.';
  if (wide) {
    // A4 가로는 한 줄이 더 들어간다: 일곱 칸에 보기를 적어 둔다
    const y = H - R - QR, more = H > 62 ? R : 0, top = (y - more) / 2;
    s.text('네 글자로', 2.6, top - 9.2, 95, 14, { font: BIG, color: INK, lh: 1.2, fit: false });
    s.text(more ? '이틀 동안 모둠이 지킬\n약속을 정해 칸에 적으세요.' : '이틀 동안 모둠이 지킬\n약속을 정해 칸에 적으세요.\n보기: 같이걷기, 먼저인사', 59.5, top - (more ? 4.6 : 6.6), 39, 3, { color: INK, bold: true, lh: 1.45 });
    if (more) { piece(s, 'board-cover', ALT.blank, [0, 0, 100, R], 0, y - R, 100); big(s, '보기 같이걷기', 0, y - R, C, R); seams(s, 0, y - R, C, 7); }
    piece(s, 'board-cream', ALT.cream, [0, 0, C * 4, R], 0, y, 100);
    fields(y + QR);
    return s.items;
  }
  // 세로로 긴 장: 보기 한 줄(검은 판) 아래에 빈 칸. A4 세로와 휴대폰은 빈 칸을 두 배로 키워 두 칸씩 두 줄로 놓는다
  const huge = H > 130, cells = huge ? QR * 4 : QR * (one ? 1 : 2), y = H - R - cells, show = !huge || tall, head = y - (show ? QR : 0), z = one ? 3.6 : tall ? 4.2 : 3.8;
  const t = tall ? 22 : one ? 21 : huge ? 15.6 : 23, first = Math.max(tall ? 5 : 0, (head - t * 1.2 - z * 1.4) / 2 - 1);
  const e = s.text('네 글자로', 3, first, 96, t, { font: BIG, color: INK, lh: 1.15, fit: false });
  s.text(TASK, 4, e + (huge && !tall ? 0 : 0.6), 92, z, { color: INK, bold: true, lh: 1.4 });
  if (show) { piece(s, 'board-cover', ALT.blank, [0, 0, C * 4, R], 0, head, 100); big(s, '같이걷기', 0, head, Q, QR); seams(s, 0, head, Q, 4); }
  if (huge) [0, 1].forEach((r) => piece(s, 'board-cream', ALT.cream, [C * 2 * r, R * r, C * 2, R], 0, y + QR * 2 * r, 100));
  else piece(s, 'board-cream', ALT.cream, [0, 0, C * 4, R * (one ? 1 : 2)], 0, y, 100);
  fields(y + cells);
  return s.items;
}

// 8. 마무리: 첫날 저녁의 등대가 판 전체에 뜬다. 사진은 우리 반 사진으로 바꾼다
function back(a) {
  const s = sheet(a), { H } = s;
  if (s.mode === 'wide') {
    const h = H - R, rows = 3;
    s.photo('board-dusk', 0, 0, 100, h, { at: [0.5, 0.42], alt: ALT.dusk });
    piece(s, 'board-seam', ALT.seam, [0, 0, 100, R * rows], 0, h - R * rows, 100);
    if (h > R * rows + 1) piece(s, 'board-seam', ALT.seam, [0, 0, 100, R], 0, h - R * (rows + 1), 100);
    piece(s, 'board-cover', ALT.blank, [0, 0, C * 5, R], 0, h, C * 5);
    piece(s, 'board-cover', ALT.blank, [0, R * 3, C * 2, R], C * 5, h, C * 2);
    big(s, '모두 도착', 0, h, C, R); seams(s, 0, h, C, 5);
    ['3호차 16시 30분', '사진은 월요일까지'].forEach((t, r) => { word(s, t, C * 5 + 1.9, h + (R / 2) * r, C * 2 - 3, R / 2, 3.2, r ? GRAY : ORANGE); });
    return s.items;
  }
  const mural = QR * 3, one = H < 112, y = one ? H - Q : mural;
  s.photo('board-dusk', 0, 0, 100, y, { at: [0.54, 0.5], alt: ALT.dusk });
  piece(s, 'board-seam', ALT.seam, [0, 0, C * 4, R * 3], 0, y - mural, 100);
  // 큰 글자 옆 두 칸에 돌아온 차와 시각, 사진 내는 날을 적는다
  const note = (y) => {
    s.text('3호차', 52.6, y + 4.4, 21, 5.4, { font: BIG, color: ORANGE, lh: 1.2 }); s.text('16:30', 52.6, y + 13.2, 21, 3.9, { font: BIG, color: ORANGE, lh: 1.2 });
    s.text('사진은', 77.4, y + 5, 21, 4.4, { font: BIG, color: WHITE, lh: 1.2 }); s.text('월요일까지', 77.4, y + 13.6, 21, 4.4, { font: BIG, color: WHITE, lh: 1.2 });
  };
  if (one) {
    strip(s, 'S', y);
    big(s, '도착', 0, y, Q, Q); seams(s, 0, y, Q, 4);
    note(y);
    return s.items;
  }
  strip(s, 'SSWS', y);
  big(s, '모두', 0, y, Q, Q); seams(s, 0, y, Q, 4); big(s, '도착', 0, y + Q, Q, Q); seams(s, 0, y + Q, Q, 4);
  if (H < 130) note(y + Q);
  else if (H < 150) s.text('사진은\n월요일까지', 52.6, y + Q + 4.4, 24, 5, { font: BIG, color: GRAY, lh: 1.7 });
  ['3호차 16시 30분', '사진은 월요일까지'].slice(0, H < 130 ? 0 : H < 150 ? 1 : 2).forEach((t, r) => { word(s, t, 4, y + Q * 2 + 12.5 * r, 93, 12.5, 6.4, r ? GRAY : ORANGE); });
  return s.items;
}

export const BOARD = deck('board', '곧 출발합니다', '행사·연수', '수학여행이나 체험학습을 떠나기 전, 때와 곳과 자리를 안내할 때', '수학여행 체험학습 현장체험학습 여행 안내 일정 버스 자리 준비물 출발 전광판', [
  ['cover', '표지', NIGHT, cover],
  ['plan', '첫날 갈 곳', NIGHT, plan],
  ['gate', '떠나는 시각', NIGHT, gate],
  ['seats', '버스 자리', PAPER, seats],
  ['legs', '버스 타는 시간', NIGHT, legs],
  ['bag', '가방에, 집에', NIGHT, bag],
  ['promise', '네 글자 약속', PAPER, promise],
  ['back', '모두 도착', NIGHT, back],
]);
