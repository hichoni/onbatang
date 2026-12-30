// '개봉박두': 옛 극장 포스터처럼 짠 학급 영화제. 5학년 2반이 교실 물건을 배우로 삼아 찍은 4분짜리 영화를 친구들에게 처음 보여 주는 날이다(2027년 11월 26일 금요일).
// 기울어진 것은 모두 6도만큼, 한쪽으로만 기운다. 제목은 검은고딕, 띠 속의 선전 문구는 기랑해랑, 작은 글은 본고딕.
// 색을 입힌 흑백 사진과 가위로 오린 그림은 tools/plates/cinema.mjs 가 그린다. 사람은 24명(4명씩 여섯 모둠), 사진은 1초에 6장 × 240초 = 1,440장, 표는 48장이다.
import { sheet, deck } from './kit.js';
import { plateRatio } from '../plates/index.js';

const MINT = '#9CCFB9', RED = '#C9302A', MUSTARD = '#E6B437', PAPER = '#EDE2C2', INK = '#1D1A1A', WHITE = '#FFF8E8', TEAL = '#1E4A45';
const TITLE = 'black-han-sans', SLOGAN = 'kirang-haerang', TILT = -6;
const LEAN = Math.tan((-TILT * Math.PI) / 180);   // 기운 띠의 가운데 줄이 아래로 1 내려갈 때 오른쪽으로 가는 만큼
const L = 5, R = 95;

const ALT = {
  star: '노란 벽에 비친 손 그림자가 초록 띠를 두른 지우개로 다가온다',
  lens: '지문이 비치는 돋보기를 가위로 오린 그림', clock: '두 시를 가리키는 빨간 자명종을 가위로 오린 그림', camera: '필름 통이 두 개 달린 옛 영화 촬영기를 가위로 오린 그림', stub: '노란 몽당연필을 가위로 오린 그림',
  trail: '조금 열린 문틈의 빛 속에 지우개가 서 있고 바닥에 가루가 이어진다',
  before: '공책과 몽당연필 옆에 지우개가 놓인 책상', after: '지우개가 사라지고 분필로 그린 자리와 가루만 남은 책상',
};
// 나오는 물건: 이름, 맡은 역과 목소리를 낸 학생, 그림 설명
const CAST = [['돋보기', '탐정 역 윤서준', '지문이 비치는 돋보기'], ['전화기', '제보자 역 박하은', '숫자판이 달린 빨간 전화기'], ['몽당연필', '단짝 역 이도윤', '벽 앞에 선 노란 몽당연필'], ['자명종', '목격자 역 최유나', '두 시를 가리키는 자명종']];

/** 제목 글. 가운데 점과 글자 크기로 놓고, 글상자째 기울인다 */
const big = (s, words, cx, cy, size, color, { rot = TILT, lh = 1, w = 100, ...more } = {}) => s.text(words, cx - w / 2, cy - (words.split('\n').length * size * lh) / 2, w, size, { font: TITLE, align: 'c', lh, fit: false, color, rot, ...more });
/** 세로로 한 글자씩 내려 쓴 글 */
const fall = (s, words, cx, cy, size, color, { font = SLOGAN, lh = 1.02, rot = TILT, ...more } = {}) => { const n = [...words].length, w = Math.max(10.5, size * 1.5); return s.text([...words].map((c) => c.trim()).join('\n'), cx - w / 2, cy - (n * size * lh) / 2, w, size, { font, align: 'c', lh, fit: false, color, rot, ...more }); };
/** 기울어진 띠 */
const sash = (s, cx, cy, w, h, color, rot = TILT) => s.rect(cx - w / 2, cy - h / 2, w, h, color, { rot });
/** 표지의 선전 문구: 두 낱말을 띠의 기운 가운데 줄(bx, by 를 지난다)에 맞춰 위아래로 놓는다. y 는 글 전체의 가운데 */
const slogan = (s, bx, by, y, size) => ['범인은', '누구냐'].forEach((word, i) => { const cy = y + (i ? 1 : -1) * size * 1.6; fall(s, word, bx + (cy - by) * LEAN, cy, size, MUSTARD, { lh: 0.94 }); });
/** 동그랗게 자른 사진 */
const round = (s, id, cx, cy, d, alt, { at = [0.5, 0.5], zoom = 1, edge = 0 } = {}) => { if (edge) s.dot(cx, cy, d + edge * 2, PAPER); return s.photo(id, cx - d / 2, cy - d / 2, d, d, { mask: 'circle', at, zoom, alt }); };
// 네 칸의 가운데(그림 너비의 몇 배)
const PLAYERS = [0.119, 0.3765, 0.6218, 0.872];
const player = (s, i, cx, cy, d, edge = 0) => round(s, 'cinema-cast', cx, cy, d, CAST[i][2], { at: [PLAYERS[i], 0.52], zoom: 1.06, edge });
const small = (s) => s.pick(3, 3.3, 4.2);

// 1. 표지: 큰 동그라미의 주인공, 가로지르는 제목, 비스듬히 내려오는 검정 띠
function cover(a) {
  const s = sheet(a), { H } = s, t = small(s), wide = s.mode === 'wide', one = !wide && H < 112;
  if (wide) {
    const bar = H > 60 ? 8.6 : 7.4, floor = H - bar, d = H > 60 ? 56 : 48.8, cx = 35.5, cy = floor - 0.88 * d + d / 2;
    round(s, 'cinema-star', cx, cy, d, ALT.star);
    sash(s, 70.5, H * 0.52, 9.4, H * 1.3, INK);
    slogan(s, 70.5, H * 0.52, H > 60 ? floor * 0.655 : 32.9, H > 60 ? 5.4 : 5.1);
    player(s, 1, 86.6, floor - 10.6, 16.6, 0.7);
    s.rect(0, floor, 100, bar + 0.5, RED);
    s.cutout('cinema-lens', -2.6, floor - 23.4, 22, { fx: true, alt: ALT.lens });
    big(s, '사라진 지우개', 49.5, H > 60 ? 15 : 13.2, 16.6, RED, { stroke: PAPER });
    s.text('5학년 2반이\n교실 물건으로\n찍은 영화', 78, H > 60 ? 20.6 : 16.2, 20, t, { bold: true, color: INK, lh: 1.34 });
    s.text('11월 26일 금요일 오후 2시', L, floor + (bar - 4.4 * 1.2) / 2, 60, 4.4, { font: TITLE, color: WHITE, lh: 1.2, fit: false });
    s.text('시청각실에서 첫 상영', 55, floor + (bar - 4.4 * 1.2) / 2, 40, 4.4, { font: TITLE, color: WHITE, lh: 1.2, align: 'r', fit: false });
    return s.items;
  }
  const bar = s.pick(0, one ? 11 : 13, 24), floor = H - bar, d = s.pick(0, one ? 74 : 88, 100), cx = s.pick(0, one ? 41 : 44, 46), cy = floor - 0.88 * d + d / 2, n = s.pick(0, 5.2, 6.4), bx = one ? 88 : 91, by = floor - d * 0.5, four = !one && H < 130;
  round(s, 'cinema-star', cx, cy, d, ALT.star);
  sash(s, bx - LEAN * (by - H * 0.45), H * 0.45, s.pick(0, one ? 12 : 14, 15), H * 1.3, INK);
  slogan(s, bx, by, floor - d * s.pick(0, four ? 0.31 : 0.36, 0.38), s.pick(0, one ? 8 : four ? 8.4 : 9.6, 10.4));
  s.rect(0, floor, 100, bar + 0.5, RED);
  s.cutout('cinema-lens', s.pick(0, -5, -7), floor - s.pick(0, one ? 29 : 33, 36), s.pick(0, one ? 28 : 32, 35), { fx: true, alt: ALT.lens });
  if (one) big(s, '사라진 지우개', 49, 19.6, 17, RED, { stroke: PAPER });
  else { const y = s.pick(0, four ? 25 : 29, 38), n = four ? 28 : 30; big(s, '사라진', 41, y, n, RED, { stroke: PAPER }); big(s, '지우개', 54, y + n * 0.9, n, RED, { stroke: PAPER }); }
  s.text('5학년 2반이 교실 물건으로 찍은 영화', L, s.pick(0, one ? 5 : four ? 3.4 : 4.6, 13), 70, t, { bold: true, color: INK, rot: TILT });
  s.text('11월 26일 금요일 오후 2시', L, floor + s.pick(0, (bar - n * 1.2) / 2, 3), s.pick(0, 62, 90), n, { font: TITLE, color: WHITE, lh: 1.2, fit: false });
  if (s.mode === 'tall') s.text('시청각실에서 첫 상영', L, floor + 11, 90, n, { font: TITLE, color: WHITE, lh: 1.2, fit: false }); else s.text('시청각실', 65, floor + (bar - n * 1.2) / 2, 30, n, { font: TITLE, color: WHITE, lh: 1.2, align: 'r', fit: false });
  return s.items;
}

// 2. 상영 순서: 시계가 가리키는 두 시가 제목이다
const PLAN = [['1시 50분', '들어와서 자리에 앉기'], ['2시', "'사라진 지우개' 4분"], ['2시 5분', '만든 사람들에게 묻기'], ['2시 20분', '좋았던 장면 뽑기'], ['2시 30분', '1위 장면 발표하기']];
function plan(a) {
  const s = sheet(a), { H } = s, t = small(s), wide = s.mode === 'wide', one = !wide && H < 112;
  const list = (x, y, w, row, n) => PLAN.forEach(([when, what], i) => {
    const top = y + row * i, on = i === 1;
    if (i) s.rule(x, top, w, INK, 0.2);
    s.text(when, x, top + (row - n * 1.2) / 2 + n * 0.09, n * 4.2, n, { font: TITLE, lh: 1.2, color: on ? RED : INK, fit: false });
    s.text(what, x + n * 4.25, top + (row - t * 1.3) / 2, w - n * 4.25, t, { color: INK, bold: on, fit: false });
  });
  if (wide) {
    s.dot(19, H * 0.56, 63, RED);
    s.cutout('cinema-clock', 1.4, H * 0.56 - 24, 38, { rot: TILT, alt: ALT.clock });
    big(s, '2시 상영', 68.6, H > 60 ? 15 : 12.4, 16.4, INK);
    list(53, H > 60 ? 28 : 23.6, 42, H > 60 ? 7.3 : 5.7, 3.6);
    return s.items;
  }
  const n = s.pick(0, one ? 5 : 6.4, 8), row = s.pick(0, one ? 7.6 : H < 130 ? 9.6 : 11.4, 14.6), y = H - s.pick(0, one ? 4 : 5, 12) - row * 5, cy = s.pick(0, one ? 25 : y * 0.42, y * 0.44), d = s.pick(0, one ? 62 : 82, 92);
  s.dot(s.pick(0, 26, 34), cy, d, RED);
  s.cutout('cinema-clock', s.pick(0, one ? 2 : 1, 4), cy - s.pick(0, one ? 25.5 : 33, 36), s.pick(0, one ? 44 : 54, 60), { rot: TILT, alt: ALT.clock });
  big(s, '2시\n상영', s.pick(0, one ? 73 : 76, 74), cy + s.pick(0, one ? 0 : 4, 8), s.pick(0, one ? 23 : 25, 28), INK, { lh: 0.94, w: 60, ...(one ? {} : { stroke: PAPER }) });
  list(L, y, 90, row, n);
  return s.items;
}

// 3. 나오는 물건: 주인공 하나를 크게, 나머지 넷은 작게
function cast(a) {
  const s = sheet(a), { H } = s, t = small(s), wide = s.mode === 'wide', one = !wide && H < 112;
  const tag = (i, cx, cy, d, n) => {
    const [name, role] = CAST[i], w = [...name].length * n * 0.84 + n * 0.9, y = cy + d / 2 + n * 0.05;
    player(s, i, cx, cy, d);
    sash(s, cx, y, w, n * 1.42, PAPER);
    big(s, name, cx, y + n * 0.07, n, INK, { w: Math.max(10, w + 4) });
    s.text(role, cx - 15, y + n * 0.95, 30, t, { color: WHITE, align: 'c' });
  };
  if (wide) {
    const high = H > 60, d = high ? 50 : 46;
    round(s, 'cinema-star', 23, H - d * 0.44, d, ALT.star);
    big(s, '나오는 물건', high ? 25.6 : 27.5, high ? 10.4 : 9.6, high ? 9.6 : 10.4, MUSTARD);
    sash(s, 36, H - 11, 25, 13.4, PAPER);
    big(s, '지우개', 35.8, H - 12.5, 7.6, INK, { w: 26 });
    big(s, '주인공 역 한지우', 36.4, H - 7.3, t, INK, { w: 26, font: undefined, bold: true, lh: 1.3 });
    const dd = high ? 20.4 : 17.4, y1 = high ? 0.205 : 0.195;
    [[61, y1], [84.4, y1 - 0.02], [63.6, 0.672], [86.4, 0.652]].forEach(([x, y], i) => tag(i, x, H * y, dd, 4));
    return s.items;
  }
  const four = H < 130, d = s.pick(0, one ? 50 : four ? 62 : 71, 66), dd = s.pick(0, 22, 25), n = s.pick(0, 4.2, 6), sy = s.pick(0, one ? 27 : four ? 56 : 63, 63);
  round(s, 'cinema-star', s.pick(0, one ? 73 : four ? 62 : 59, 61), sy, d, ALT.star);
  big(s, one ? '나오는\n물건' : '나오는 물건', one ? 25 : 45, s.pick(0, one ? 19 : 14, 23), one ? 16 : 17.4, MUSTARD, { w: one ? 60 : 100 });
  const bx = s.pick(0, one ? 40 : 20, 21.4), by = s.pick(0, one ? 46 : four ? 74 : 86, 76), bn = s.pick(0, one ? 6.4 : 8, 9);
  sash(s, bx, by, bn * 3.6, bn * 1.3, PAPER);
  big(s, '지우개', bx, by + bn * 0.07, bn, INK, { w: 40 });
  s.text('주인공 역 한지우', one ? L : bx - 18, one ? by - 2 : by + bn * 0.95, one ? 24 : 36, t, { color: WHITE, align: one ? 'l' : 'c' });
  if (s.mode === 'even') [0, 1, 2, 3].forEach((i) => tag(i, 14.5 + i * 23.7, (one ? 74 : four ? 101 : 116) - (i % 2 ? 3 : 0), dd, n));
  else [[27, 107], [73, 105], [27, 145], [73, 143]].forEach(([x, y], i) => tag(i, x, y, dd, n));
  return s.items;
}

// 4. 큰 한마디: 문틈의 빛과, 화면을 자르는 띠 두 개
function line(a) {
  const s = sheet(a), { H } = s, t = small(s), wide = s.mode === 'wide', one = !wide && H < 112;
  if (wide) {
    s.photo('cinema-trail', 0, 0, 100, H, { at: [0.2, 0.5], alt: ALT.trail });
    const w = H > 60 ? 18 : 16.4, n = H > 60 ? 17.8 : 16.6;
    sash(s, 68.6, H / 2, w, H * 1.32, RED);
    sash(s, 68.6 + w + 0.6, H / 2, w, H * 1.32, MUSTARD);
    fall(s, '가루를', 67.9, H * 0.468, n, WHITE, { font: TITLE, lh: 0.96 });
    fall(s, '따라가', 68.6 + w + 1.4, H * (H > 60 ? 0.595 : 0.57), n, INK, { font: TITLE, lh: 0.96 });
    if (H > 60) s.text('2분 20초,\n돋보기의 대사', 68.6 + w * 0.5 + 0.6 - LEAN * (H / 2 - 7) + 1.2, 3, 19, 2.8, { color: INK, bold: true, lh: 1.35, rot: TILT }); else s.text('2분 20초,\n돋보기의\n대사', 42.6, 4.6, 14, t, { color: WHITE, lh: 1.45 });
    return s.items;
  }
  const w = one ? 24 : 26, n = one ? 24 : 26, bx = one ? 59 : 54.8, y1 = H * s.pick(0, 0.42, 0.37), y2 = H * s.pick(0, 0.58, 0.61);
  s.photo('cinema-trail', 0, 0, 100, H, { at: [s.pick(0, one ? 0.44 : 0.455, 0.425), 0.5], alt: ALT.trail });
  sash(s, bx, H / 2, w, H * 1.2, RED);
  sash(s, bx + w + 1, H / 2, w, H * 1.2, MUSTARD);
  fall(s, '가루를', bx - LEAN * (H / 2 - y1), y1, n, WHITE, { font: TITLE, lh: 0.97 });
  fall(s, '따라가', bx + w + 1 + LEAN * (y2 - H / 2), y2, n, INK, { font: TITLE, lh: 0.97 });
  { const y = s.pick(0, one ? 5 : 8, 18); s.text('2분 20초,\n돋보기의 대사', bx + w * 0.5 + 1 - LEAN * (H / 2 - y) + 2, y, 34, t, { color: INK, bold: true, lh: 1.35, rot: TILT }); }
  return s.items;
}

// 5. 앞과 뒤: 같은 책상을 두 번 본다. 가운데 금이 비스듬하다
function desk(a) {
  const s = sheet(a), { H } = s, t = small(s), wide = s.mode === 'wide', one = !wide && H < 112;
  const half = (side, x, y, w, h) => { const part = w / h / plateRatio('cinema-desk'); s.photo('cinema-desk', x, y, w, h, { at: [side ? 0.75 : 0.25, 0.5], zoom: Math.max(1.01, Math.min(1, part) / 0.495), alt: side ? ALT.after : ALT.before }); };
  if (wide) {
    const n = 12, w = 40, up = H > 60 ? 7 : 5, h = H - up * 2 - n * 1.16;
    sash(s, 81, H / 2, 58, H * 1.4, RED);
    s.text('있었는데', L - 0.4, up - n * 0.16, 46, n, { font: TITLE, color: INK, lh: 1.1, fit: false });
    half(0, L, H - up - h, w, h);
    half(1, R - w, up, w, h);
    s.text('없어졌다', R - 46 + 0.4, H - up - n * 0.98, 46, n, { font: TITLE, color: WHITE, lh: 1.1, align: 'r', fit: false });
    return s.items;
  }
  const up = s.pick(0, 4.6, 12), n = s.pick(0, one ? 13.4 : 20, 24), gap = s.pick(0, one ? 1 : 2, 3), h = (H - up * 2) / 2 - n * 1.05 - gap * 1.5;
  sash(s, 50, H, 130, H * 0.98, RED);
  if (one) {
    const w = 54, h = 41.5, m = 17.6;
    half(0, L, L, w, h); half(1, R - w, H - L - h, w, h);
    s.text('있었\n는데', L + w + 3, L - m * 0.14, 36, m, { font: TITLE, color: INK, lh: 1.08, fit: false });
    s.text('없어\n졌다', 0, H - L - m * 2.06, R - w - 3, m, { font: TITLE, color: WHITE, lh: 1.08, align: 'r', fit: false });
    return s.items;
  }
  s.text('있었는데', L - 0.6, up - n * 0.14, 95, n, { font: TITLE, color: INK, lh: 1.1, fit: false });
  half(0, L, up + n * 0.98 + gap, 90, h);
  half(1, L, H / 2 + gap, 90, h);
  s.text('없어졌다', 0.6, H - up - n * 0.98, 95, n, { font: TITLE, color: WHITE, lh: 1.1, align: 'r', fit: false });
  return s.items;
}

// 6. 만든 사람들
const CREW = [['각본', '1모둠', '대본 여덟 쪽 쓰기'], ['밑그림', '2모둠', '장면 36개 그리기'], ['미술', '3모둠', '문과 책상, 소품 만들기'], ['촬영', '4모둠', '사진 1,440장 찍기'], ['소리', '5모둠', '목소리와 효과음 녹음'], ['편집', '6모둠', '1초에 6장씩 잇기']];
function crew(a) {
  const s = sheet(a), { H } = s, t = small(s), wide = s.mode === 'wide', one = !wide && H < 112, looks = {};
  CREW.forEach((r, i) => r.forEach((_, c) => { looks[`${i}:${c}`] = { bl: 0, br: 0, ...(i ? {} : { bt: 0 }), ...(i === CREW.length - 1 ? { bb: 0 } : {}), align: 'l', ...(c === 0 ? { bold: true } : {}) }; }));
  const table = (x, y, w, h, size) => s.table(CREW, x, y, w, h, { cols: [1.2, 1.05, 3], size, color: INK, lc: INK, line: 0.2, looks });
  if (wide) {
    const w = H > 60 ? 38 : 34, h = w / plateRatio('cinema-camera');
    sash(s, 16, H / 2, 25, H * 1.4, MUSTARD);
    s.cutout('cinema-camera', 0.5, H - h * 0.94, w, { alt: ALT.camera });
    big(s, '24명이 1,440장', 58.6, H > 60 ? 14 : 11.4, 11.6, RED, { stroke: PAPER });
    table(41.4, H > 60 ? 25 : 20.4, 53.6, H > 60 ? 41 : 32.6, 2.9);
    return s.items;
  }
  const y = s.pick(0, one ? 45 : H < 130 ? 58 : 66, 82), w = s.pick(0, one ? 36 : 45, 55), h = w / plateRatio('cinema-camera'), n = s.pick(0, one ? 16 : 19.4, 21), y1 = s.pick(0, one ? 14.5 : H < 130 ? 17 : 23, 40);
  sash(s, one ? 80 : 77, H * 0.3, s.pick(0, 30, 34), H, MUSTARD);
  s.rect(0, y - 1, 100, H - y + 2, MINT);
  s.cutout('cinema-camera', s.pick(0, one ? 61 : 54, 46), y - h * 0.985 + s.pick(0, 0, 2), w, { alt: ALT.camera });
  big(s, '24명이', s.pick(0, one ? 28 : 32, 34), y1, n, RED, { stroke: PAPER });
  big(s, '1,440장', s.pick(0, one ? 35 : 39, 42), y1 + n * 1.1, n, RED, { stroke: PAPER });
  table(L - 1, y, 92, H - y - s.pick(0, 4, 12), s.pick(0, one ? 3.3 : 3.6, 4));
  return s.items;
}

// 7. 관객이 뽑은 장면: 검정 띠가 그대로 막대가 된다
function vote(a) {
  const s = sheet(a), { H } = s, t = small(s), wide = s.mode === 'wide', one = !wide && H < 112;
  const data = { kind: 'bar', labels: ['다시 만난 단짝', '전화가 울린 아침', '분필로 그린 자리', '문틈의 가루'], series: [{ name: '받은 표', values: [7, 9, 13, 19] }], unit: '표', colors: [INK], color: INK };
  if (wide) {
    s.chart(2.5, H > 60 ? 8 : 4, 95, H - (H > 60 ? 13 : 7), data);
    big(s, '문틈 장면 1위', 35.6, H > 60 ? 15 : 12.6, 11.6, RED, { w: 72, stroke: PAPER });
    s.text('관객 48명 투표', L, 3.6, 24, t, { color: INK, bold: true });
    round(s, 'cinema-trail', 84.35, H > 60 ? 24 : 20.6, 11.6, ALT.trail, { at: [0.36, 0.66], zoom: 2.3, edge: 0.6 });
    return s.items;
  }
  const y = s.pick(0, one ? 33 : 56, 74), n = s.pick(0, one ? 16.4 : 22, 23), y1 = s.pick(0, one ? 15 : 16, 27);
  s.chart(3, y, 94, H - y - s.pick(0, 4, 12), data);
  if (one) big(s, '문틈 장면 1위', 49, y1, n, RED, { stroke: PAPER });
  else { big(s, '문틈 장면', 46, y1, n, RED, { stroke: PAPER }); big(s, '1위', 25, y1 + n * 1.24, n * 1.2, RED, { stroke: PAPER, w: 60 }); }
  if (one) round(s, 'cinema-trail', 83.6, y + 19, 12, ALT.trail, { at: [0.36, 0.66], zoom: 2.3, edge: 0.7 });
  else round(s, 'cinema-trail', 66, y1 + n * 1.22, n * 1.3, ALT.trail, { at: [0.36, 0.62], zoom: 1.7, edge: 1 });
  s.text('관객 48명 투표', L, one ? 27 : y + 3, 60, t, { color: INK, bold: true });
  return s.items;
}

// 8. 활동: 표지와 똑같이 생긴 빈 포스터
function yours(a) {
  const s = sheet(a), { H } = s, t = small(s), wide = s.mode === 'wide', one = !wide && H < 112;
  // 빈 포스터. 누런 종이 테두리 안에 표지의 동그라미, 비스듬한 띠, 제목 자리를 옮겨 놓는다
  const poster = (x0, y0, w0, h0, n) => {
    const m = 1.1, x = x0 + m, y = y0 + m, w = w0 - m * 2, h = h0 - m * 2, f = h * 0.86, sw = Math.min(w * 0.15, n * 2.7), bx = x + w * 0.985 - sw / 2 - (f / 2) * LEAN, by = y + f / 2, tn = n * 1.5, ty = y + h * 0.55;
    s.rect(x0, y0, w0, h0, PAPER); s.rect(x, y, w, h, MINT);
    s.dot(x + w * 0.41, y + h * 0.56, Math.min(w * 0.7, h * 0.56), WHITE);
    sash(s, bx, by, sw, f / Math.cos((TILT * Math.PI) / 180) + 0.7, INK);
    fall(s, '선전문구', bx + (ty - by) * LEAN, ty, tn, MUSTARD, { lh: 1 });
    s.rect(x0, y0, w0, m, PAPER); s.rect(x, y + f, w, h - f, MUSTARD);
    { const cx = x + w * 0.5, cy = y + h * 0.16; sash(s, cx, cy, w * 0.92, h * 0.13, PAPER); s.text('제목', cx - w * 0.42, cy + (w * 0.42 - 7) * LEAN - n * 0.65, 14, n, { color: INK, rot: TILT }); }
    s.text('주인공 물건', x + w * 0.41 - 14, y + h * 0.56 - n * 0.65, 28, n, { color: INK, align: 'c' });
    s.text('언제, 어디서', x + w * 0.05, y + f + (h - f - n * 1.3) / 2, w * 0.8, n, { color: INK });
  };
  const how = one ? '교실 물건 하나를\n골라 빈 포스터에\n그려 주세요.' : '교실 물건 하나를 골라\n빈 포스터에 그려 주세요.\n제목과 선전 문구도 지어 주세요.';
  if (wide) {
    const h = H - 6.4, high = H > 60, w = Math.min(44, h * 0.8);
    poster(R - w, 3.2, w, h, 3);
    s.text('다음\n주인공은\n누구?', L - 0.4, 2.8, 48, high ? 12 : 10.8, { font: TITLE, color: WHITE, lh: 1.02, fit: false });
    s.text('교실 물건 하나를 골라\n빈 포스터에 그려 주세요.\n제목과 문구도 지어 주세요.', L, H - 4.6 - t * 1.5 * 3, 38, t, { color: WHITE, lh: 1.5, fit: false });
    s.cutout('cinema-stub', high ? 39.6 : 40.1, high ? H - 34 : H - 33, high ? 12 : 16, { rot: 14, alt: ALT.stub });
    return s.items;
  }
  const top = s.pick(0, 4, 12), n = s.pick(0, one ? 13 : H < 130 ? 16.4 : 18, 21), y = s.pick(0, one ? 34 : H < 130 ? 62 : 64, 82);
  s.text(one ? '다음 주인공은\n누구?' : '다음\n주인공은\n누구?', L - 0.5, top, 90, one ? n : n * 0.72, { font: TITLE, color: WHITE, lh: 1.04, fit: false });
  if (one) { s.text(how, L, y + 1, 34, t, { color: WHITE, lh: 1.5 }); s.cutout('cinema-stub', 8, 52, 24, { rot: -10, alt: ALT.stub }); } else { s.cutout('cinema-stub', s.pick(0, 64, 62), top - 5, s.pick(0, 24, 30), { rot: 14, alt: ALT.stub }); s.text(how, L, y - t * 4.5 - 3, 88, t, { color: WHITE, lh: 1.5 }); }
  poster(one ? 42 : L, y, one ? 53 : 90, H - y - s.pick(0, 4, 10), 3.3);
  return s.items;
}

export const CINEMA = deck('cinema', '개봉박두', '행사·연수', '학급 영화제나 연극 발표회를 옛 극장 포스터처럼 알릴 때', '영화제 영화 연극 발표회 상영회 극장 포스터 스톱모션 학예회', [
  ['cover', '표지', MINT, cover],
  ['plan', '상영 순서', PAPER, plan],
  ['cast', '나오는 물건', INK, cast],
  ['line', '큰 한마디', TEAL, line],
  ['desk', '있었는데 없어졌다', MUSTARD, desk],
  ['crew', '만든 사람들', MINT, crew],
  ['vote', '관객이 뽑은 장면', MUSTARD, vote],
  ['yours', '내가 만드는 포스터', RED, yours],
]);
