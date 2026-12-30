// '알뜰시장 영수증': 5학년 2반이 알뜰시장을 열고 번 돈을 정산하는 여덟 쪽(2027년 10월 29일 금요일, 모두 20분 발표).
// 장마다 감열지 영수증 한 장이 이끈다. 영수증 글자의 규칙을 그대로 쓴다: 글꼴은 너비가 모두 같은 D2코딩 하나, 굵게는 쓰지 않고, 강조는 글자 크기를 두 배로 키우는 것뿐이다.
// 그래서 크기는 1배, 2배, 4배만 쓰고(가로로 넓은 장에서 3.1, 6.2, 12.4. 표는 칸에 맞춰 조금 작다), 합계 한 줄만 양쪽 여백에 꼭 차게 키운다. 빨강은 마지막 도장 한 곳에만 쓴다.
// 종이 그림의 바깥은 바탕과 같은 연두라서 어디에 놓아도 이음매가 없다. 사진은 점으로 찍힌 그림이고 바탕이 비친다(선생님 사진으로 바꿀 수 있다).
import { sheet, deck } from './kit.js';
import { plateRatio } from '../plates/index.js';

const LIME = '#C6DA58', ROLL = '#F5F4EF', INK = '#1B1B19', RED = '#C8281E', FONT = 'd2coding';
const one = (s) => s.pick(3.1, 3.5, 4.3);        // 1배
const edge = (s) => s.pick(5, 6, 11);            // 위아래 여백
const L = 5, M = 53, R = 95;                     // 왼쪽 선, 가운데 선, 오른쪽 끝

/** 글의 너비(글자 크기의 배수): 한글은 1, 나머지는 모두 0.5 */
const wide = (text) => Math.max(...String(text).split('\n').map((line) => [...line].reduce((n, ch) => n + (ch.charCodeAt(0) > 0x2e80 ? 1 : 0.5), 0)));
/** 찍힌 글. x 는 왼쪽 끝, o.align 이 'r' 이면 오른쪽 끝, 'c' 면 가운데. 돌려주는 값은 아래 끝 */
const put = (s, text, x, y, size, { align = 'l', lh = 1.5, color = INK, ...o } = {}) => {
  const w = Math.max(10.2, wide(text) * size + 0.8);        // 글상자의 너비는 10 보다 좁아지지 않는다
  return s.text(text, align === 'r' ? x - w : align === 'c' ? x - w / 2 : x, y, w, size, { font: FONT, color, lh, align, fit: false, ...o });
};
/** 왼쪽에 이름, 오른쪽 끝에 금액. rows 는 [[이름, 금액], …] */
const pair = (s, rows, x, x2, y, size, lh = 1.5) => { put(s, rows.map((r) => r[0]).join('\n'), x, y, size, { lh }); return put(s, rows.map((r) => r[1]).join('\n'), x2, y, size, { lh, align: 'r' }); };
/** 끊어진 줄: 짧은 줄표를 칸에 꼭 맞게 찍는다 */
const dash = (s, x, x2, y, size) => { put(s, '-'.repeat(Math.floor((x2 - x) / (size / 2) + 1.05)), (x + x2) / 2, y, size, { lh: 0.8, align: 'c' }); return y + size * 0.8; };

/** 그림의 한 부분(왼쪽 u0, 위 v0, 오른쪽 u1, 아래 v1. 0~1)을 칸(x, y, w)에 놓는다. 장 밖으로 나가는 곳은 자른다 */
const part = (s, id, alt, x, y, w, [u0, v0, u1, v1] = [0, 0, 1, 1], more = {}) => {
  const k = w / (u1 - u0), kh = k / plateRatio(id), x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.min(100, x + w), y1 = Math.min(s.H, y + (v1 - v0) * kh);
  if (x1 - x0 < 0.05 || y1 - y0 < 0.05) return;
  const a = u0 + (x0 - x) / k, b = u0 + (x1 - x) / k, c = v0 + (y0 - y) / kh, d = v0 + (y1 - y) / kh, own = plateRatio(id), frame = (x1 - x0) / (y1 - y0);
  s.photo(id, x0, y0, x1 - x0, y1 - y0, { at: [(a + b) / 2, (c + d) / 2], zoom: Math.min(1, frame / own) / (b - a), deco: 'cut', alt, ...more }); under(s);
};
/** 방금 놓은 종이를 글 아래로 보낸다. 먼저 놓은 종이보다는 위에 있다 */
const under = (s) => { const it = s.items.pop(); s.papers = s.papers || 0; s.items.splice(s.papers++, 0, it); };
// 긴 영수증(receipt-strip): 종이는 그림 너비의 0.09~0.89, 틈은 0.039, 뜯긴 끝은 0.9556. 0.24~0.72 는 어디나 똑같다
const STRIP = { left: 0.09, wide: 0.8, slot: 0.039, end: 0.9556, same: [0.24, 0.72] };
/** 원하는 길이의 영수증. 종이의 왼쪽 끝 x 와 너비 w, 뜯긴 끝의 높이 end. slot 을 주면 그 높이의 틈에서 나오고, 없으면 장의 위에서 내려온다. to: 그림이 넘지 않을 오른쪽 끝(옆에 다른 종이가 있을 때) */
function roll(s, x, w, end, { slot, to = 200 } = {}) {
  const id = 'receipt-strip', iw = w / STRIP.wide, ih = iw / plateRatio(id), left = x - STRIP.left * iw, [a, b] = STRIP.same, low = end - STRIP.end * ih;      // low: 아래 토막이 든 그림의 맨 위
  const u = Math.min(1, (to - left) / iw), lay = (alt, y, v0, v1) => part(s, id, alt, left, y, iw * u, [0, v0, u, v1]);
  const from = slot === undefined ? 0 : slot - STRIP.slot * ih; let y = 0;                                                                                  // y: 여기까지 깔았다
  if (slot !== undefined) { y = Math.min(from, low) + b * ih; if (y < from + a * ih) y = from + b * ih; lay('바닥의 틈에서 나오는 영수증 종이', from, 0, (y - from) / ih); }
  while (y < low + a * ih) { lay('영수증 종이의 가운데', y - 0.3, a, b); y += (b - a) * ih - 0.3; }
  const v = Math.max(0, (y - (y ? 0.3 : 0) - low) / ih); lay('아래 끝이 톱니로 뜯긴 긴 영수증 종이', low + v * ih, v, 1);
}
const GOODS = '책 위에 앉은 곰 인형과 연필꽂이, 나무 자동차, 구슬 팔찌를 점으로 찍은 사진', BOOKS = '나란히 꽂은 새 책 여덟 권을 점으로 찍은 사진';

const SOLD = [['책', '14', '500', '7,000'], ['학용품', '23', '300', '6,900'], ['장난감', '18', '700', '12,600'], ['만든 것', '9', '1,000', '9,000']];
const money = (rows) => rows.map(([what, , , won]) => [what, won]);

// 1. 표지: 연두 바닥의 틈에서 영수증이 나온다. 합계가 가장 크다
function cover(a) {
  const s = sheet(a), { H } = s, t = one(s);
  if (s.mode === 'wide') {
    const more = H > 62;                      // A4 를 눕힌 장에서는 영수증이 더 길게 나온다
    if (more) roll(s, 40, 56, H - 4.4, { slot: 5 }); else part(s, 'receipt-cover', '연두 바닥의 틈에서 나와 끝이 톱니로 뜯긴 영수증', 0, 0, 100);
    put(s, '알뜰\n시장', L - 0.6, 3.6, t * 4, { lh: 1.12 });
    put(s, '온바탕초등학교\n5학년 2반\n2027년 10월 29일', L, H - 5 - t * 4.4, t);
    let y = put(s, '영 수 증', 68, more ? 9.4 : 8.2, t, { align: 'c', lh: more ? 1.8 : 1.4 });
    y = dash(s, 43.2, 92.8, y, t);
    y = pair(s, money(SOLD), 43.2, 92.8, y + (more ? 0.8 : 0), t, more ? 2 : 1.38);
    y = dash(s, 43.2, 92.8, y + (more ? 1 : 0.2), t);
    put(s, '35,500원', 93.4, y + (more ? 0.8 : -0.6), t * 4, { align: 'r', lh: 1.1 });
    return s.items;
  }
  // 세로로 긴 장: 제목 아래 틈에서 나온 영수증에 물건 사진과 합계가 차례로 찍힌다
  const tall = s.mode === 'tall', square = H < 112, top = s.pick(0, square ? 4 : 5.4, 11), x = s.pick(0, 13.5, 13), x2 = 100 - x, end = H - s.pick(0, square ? -20 : 5, 11);
  const e = put(s, '알뜰시장', L - 0.6, top - t * 0.3, t * 4, { lh: 1.1 });
  if (tall) put(s, '온바탕초등학교 5학년 2반\n2027년 10월 29일', L, e + 1, t);
  else put(s, '온바탕초등학교\n5학년 2반\n2027년 10월 29일', 65.6, top, t, { lh: 1.42 });
  const slot = tall ? e + t * 3 + 6 : e + (square ? 3.8 : 5);
  roll(s, 10, 80, end, { slot });
  const sumY = Math.min(end, H + 0.4) - t * 4 * 1.1 - s.pick(0, 3, 4), lh = square ? 1.36 : 1.5, rowsY = sumY - t * 0.8 - 0.4 - t * lh * 4, y0 = rowsY - t * 0.8 - 0.6, room = y0 - slot - 6.4;
  const own = plateRatio('receipt-goods'), pw = Math.min(x2 - x, room * own), ph = pw / own;
  s.photo('receipt-goods', 50 - pw / 2, slot + 5 + (room - ph) * 0.6, pw, ph, { alt: GOODS });
  dash(s, x, x2, y0, t);
  dash(s, x, x2, pair(s, money(SOLD), x, x2, rowsY, t, lh) + 0.4, t);
  put(s, '35,500원', x2 + 0.6, sumY, t * 4, { align: 'r', lh: 1.1 });
  return s.items;
}

// 2. 차례: 할 이야기를 물건처럼, 걸리는 시간을 값처럼 적는다
const TALK = [['판 물건', '3분'], ['팔린 시간', '3분'], ['늘어난 돈', '2분'], ['내 용돈', '7분'], ['쓸 곳', '5분']];
function talk(a) {
  const s = sheet(a), { H } = s, t = one(s), all = (x, x2, y) => { put(s, '합계', x, y, t); put(s, '20분', x2, y, t * 2, { align: 'r', lh: 1.1 }); };
  if (s.mode === 'wide') {
    const top = 4.4, y0 = top + t * 2.2 + 0.4;
    roll(s, L, 43, H - 5.4);
    s.photo('receipt-goods', 7.5, 7.4, 38, 24.32, { alt: GOODS });
    all(7.5, 45.6, dash(s, 7.5, 45.5, 34.8, t) + (H > 62 ? 1.4 : 0.2));
    dash(s, M, R, put(s, '오늘 할 이야기', M, top, t, { lh: 1.4 }), t);
    pair(s, TALK, M, R, y0, t * 2, (H - 3 - y0) / (t * 10));
    return s.items;
  }
  const square = H < 112, lh = s.pick(0, square ? 1.22 : 1.46, 1.78), low = H - s.pick(0, square ? 3 : 5, 11);
  const y0 = low - t * 2 * lh * 5, d0 = y0 - t * 0.8 - 0.6, end = d0 - s.pick(0, square ? 5 : 7, 8), w = 54, ph = Math.min(48 / plateRatio('receipt-goods'), end - s.pick(0, square ? 14 : 16, 24));
  roll(s, L, w, end);
  s.photo('receipt-goods', L + 3, end - s.pick(0, square ? 11.4 : 13, 16) - ph, w - 6, ph, { at: [0.5, 0.6], alt: GOODS });
  all(L + 3, L + w - 2.8, end - s.pick(0, square ? 10.4 : 11, 14));
  put(s, '오늘\n할 이야기', 63.6, s.pick(0, square ? 3 : 5, 11), 7, { lh: 1.16 });
  dash(s, L, R, d0, t);
  pair(s, TALK, L, R, y0, t * 2, lh);
  return s.items;
}

// 3. 표: 물건, 개수, 하나 값, 금액. 표의 글자까지 두 배로 찍어 교실 뒤에서도 읽힌다
function sold(a) {
  const s = sheet(a), { H } = s, looks = {}, lines = [['물건', '개수', '하나에', '금액'], ...SOLD, ['합계', '64', '', '35,500']], last = lines.length - 1;
  lines.forEach((line, r) => line.forEach((_, c) => { looks[`${r}:${c}`] = { bl: 0, br: 0, bt: r === 1 || r === last ? 1 : 0, bb: 0, align: c ? 'r' : 'l', z: r ? 2 : 1.2 }; }));
  const style = { cols: [1.5, 0.74, 1.12, 1.32], rows: [0.62, 1, 1, 1, 1, 1.08], font: FONT, color: INK, lc: INK, line: 0.2, looks };
  if (s.mode === 'wide') {
    const pad = Math.max(0, H - 56.25);
    part(s, 'receipt-sheet', '위아래가 톱니로 뜯긴 넓은 영수증 종이', 0, pad ? 12 : 0, 100);
    if (pad) put(s, '무엇을 얼마나 팔았나', L, 3.8, 6.2, { lh: 1.1 });
    else put(s, '무엇을 얼마나 팔았나', 9.6, 3.9, 3.2, { lh: 1.1 });
    s.table(lines, 8.4, pad ? 16 : 8.6, 83.2, pad ? 45 : 37.6, { size: pad ? 2.52 : 2.3, ...style });
    return s.items;
  }
  const t = one(s), tall = s.mode === 'tall', square = H < 112, top = s.pick(0, square ? 3.4 : 5, 11);
  const e = put(s, square ? '무엇을 얼마나 팔았나' : '무엇을\n얼마나 팔았나', L, top, t * 2, { lh: 1.16 }), slot = e + s.pick(0, 5, 7), end = H - s.pick(0, square ? -30 : 5, 11), foot = square ? H + 4 : end;
  roll(s, 6, 88, end, { slot });
  s.table(lines, 9.4, slot + s.pick(0, 6, 9), 81.2, foot - slot - s.pick(0, square ? 10 : 15, 18), { size: tall ? 3 : 2.8, ...style });
  return s.items;
}

// 4. 차트: 옆으로 나온 영수증에 시간마다 팔린 개수를 찍었다
const HOURS = ['1:00', '1:20', '1:40', '2:00'], COUNT = [24, 19, 8, 13];
/** 왼쪽에서 옆으로 나온 영수증: 종이의 위 끝 y0, 아래 끝 y1, 뜯긴 오른쪽 끝 x1. 세워 그린 종이를 눕힌다 */
function side(s, y0, y1, x1) {
  const id = 'receipt-strip', iw = (y1 - y0) / STRIP.wide, ih = iw / plateRatio(id), long = x1 + (1 - STRIP.end) * ih, cy = y1 - (0.5 - (1 - STRIP.left - STRIP.wide)) * iw;
  s.photo(id, long / 2 - iw / 2, cy - long / 2, iw, long, { at: [0.5, 1 - long / ih / 2], deco: 'cut', rot: -90, fx: true, alt: '왼쪽에서 옆으로 나온 영수증 종이' }); under(s);
}
function hours(a) {
  const s = sheet(a), { H } = s, t = one(s), chart = { kind: 'hbar', labels: HOURS, series: [{ name: '팔린 개수', values: COUNT }], colors: [INK], color: INK, unit: '개' };
  if (s.mode === 'wide') {
    const x = 67, y0 = 12.6, y1 = H - 4.6;
    side(s, y0, y1, 62.4);
    put(s, '1시 40분, 손님이 줄었습니다', L, 3, t * 2, { lh: 1.1 });
    s.chart(2, y0 + 1.6, 56, y1 - y0 - 3.2, chart);
    put(s, '8개', x - 0.6, y0 - 0.4, t * 4, { lh: 1.1 });
    put(s, '20분 동안 판 개수', x, y0 + t * 4.3, t);
    put(s, '가격표를 크게 고쳐\n쓰자 마지막에는\n13개가 팔렸습니다.', x, y1 - t * 4.5, t);
    return s.items;
  }
  const square = H < 112, top = s.pick(0, square ? 3.4 : 5, 11), low = H - s.pick(0, 5, 12), big = t * 4;
  const y0 = put(s, '1시 40분,\n손님이 줄었습니다', L, top, t * 2, { lh: 1.16 }) + s.pick(0, square ? 3 : 5, 6), y1 = low - big * 1.1 - s.pick(0, square ? 2 : 6, t * 6 + 8);
  side(s, y0, y1, 90);
  s.chart(3, y0 + 2, 80, y1 - y0 - 4, chart);
  if (s.mode === 'tall') { const e = put(s, '8개', L - 0.6, y1 + 4, big, { lh: 1.1 }); put(s, '가격표를 크게 고쳐 쓰자\n마지막에는 13개가\n팔렸습니다.', L, put(s, '20분 동안 판 개수', L, e + 0.4, t) + 3, t); return s.items; }
  put(s, '8개', L - 0.6, low - big * 1.08, big, { lh: 1.1 });
  put(s, '20분 동안 판 개수\n가격표를 크게 고쳐 쓰자\n마지막에는 13개가 팔렸습니다.', 41, low - t * 1.45 * 3, t, { lh: 1.45 });
  return s.items;
}

// 5. 큰 한마디: 영수증 끝을 크게 들여다본다
function total(a) {
  const s = sheet(a), { H } = s, t = one(s), alt = '크게 들여다본 영수증의 뜯긴 끝';
  if (s.mode === 'wide') {
    part(s, 'receipt-macro', alt, 0, H - 40, 100);
    put(s, '합계', L, 4, t * 2, { lh: 1.1 });
    put(s, '64개를 팔았으니\n하나에 555원쯤입니다.', R, 3.4, t, { align: 'r' });
    put(s, '35,500원', 50.7, H > 62 ? 18.6 : 12, 23.6, { align: 'c', lh: 1.1 });
    return s.items;
  }
  const tall = s.mode === 'tall', square = H < 112, top = s.pick(0, square ? 5 : 8, 12);
  if (tall) {
    part(s, 'receipt-macro', alt, -30, H - 62, 160);
    const e = put(s, '35,500원', 50.7, put(s, '합계', L, 40, t * 2, { lh: 1.1 }) + 2, 23.6, { align: 'c', lh: 1.1 });
    put(s, '64개를 팔았으니\n하나에 555원쯤입니다.', L, e + 5, t);
    return s.items;
  }
  part(s, 'receipt-macro', alt, square ? 0 : -15, H - (square ? 40 : 52), square ? 100 : 130);
  const e = put(s, '합계', L, top, t * 2, { lh: 1.1 }), y = square ? 30 : (H - 40) / 2 - 6;
  put(s, '64개를 팔았으니\n하나에 555원쯤입니다.', R, top - 0.4, t, { align: 'r' });
  put(s, '35,500원', 50.7, Math.max(e + 4, y), 23.6, { align: 'c', lh: 1.1 });
  return s.items;
}

// 6. 작년과 올해: 영수증의 길이가 곧 금액이다(21,800 : 35,500)
const LAST = [['책', '9', '500', '4,500'], ['학용품', '21', '300', '6,300'], ['장난감', '10', '700', '7,000'], ['만든 것', '4', '1,000', '4,000']];
const count = (rows) => rows.map(([what, n]) => [what, n]);
const TOY = '나무 자동차와 쌓은 토막을 점으로 찍은 사진';
/** 4배로 찍은 금액 옆에 '원' 을 2배로, 밑줄을 맞춰 찍는다. 다음 줄도 2배 */
const won = (s, text, next, x, y, t) => { const size = t * 4; put(s, text, x - 0.6, y, size, { lh: 1.1 }); s.text('원', x + wide(text) * size - 0.4, y + size * 0.455, 10.4, t * 2, { font: FONT, color: INK, lh: 1.1, fit: false }); return put(s, next, x, y + size * 1.08, t * 2, { lh: 1.1 }); };
function years(a) {
  const s = sheet(a), { H } = s, t = one(s), big = s.mode === 'wide';
  // 두 영수증을 세우고, 짧은 쪽 아래 빈자리에 가장 많이 늘어난 장난감 사진을 찍는다
  const strips = (full, w, x1, x2, lh, top) => {
    const short = full * 21.8 / 35.5, pad = big ? 1.5 : 3;
    [[x2, full, '올해', SOLD, '35,500'], [x1, short, '작년', LAST, '21,800', x2 - 0.1]].forEach(([x, end, name, rows, sum, to]) => {
      roll(s, x, w, end, { to });
      pair(s, count(rows), x + pad, x + w - pad, put(s, name, x + pad, top, t, { lh }), t, lh);
      put(s, sum, x + w - pad + 0.5, end - t * 2 * 1.1 - s.pick(1.9, 3, 4), t * 2, { align: 'r', lh: 1.1 });
    });
    // 올해 종이에 작년 영수증이 끝난 자리를 찍는다. 그 아래가 늘어난 만큼이다
    put(s, '작년은 여기', x2 + pad, dash(s, x2 + pad, x2 + w - pad, short - t * 0.4, t) + 0.2, t, { lh: 1.3 });
    return short;
  };
  const more = '장난감 8개, 책과 만든 것은\n저마다 5개씩 더 팔렸습니다.\n종이 길이가 곧 금액입니다.';
  if (big) {
    const full = H - 4.8, short = strips(full, 21.5, L, 29, H > 62 ? 1.6 : 1.3, 1.6), h = Math.min(H - 9.4 - short, 21.5 / plateRatio('receipt-toy'));
    s.photo('receipt-toy', L, H - 5 - h, 21.5, h, { alt: TOY });
    won(s, '13,700', '더 벌었습니다', M, 3, t);
    put(s, more, M, H - 5 - t * 4.4, t);
    return s.items;
  }
  const tall = s.mode === 'tall', square = H < 112, low = H - s.pick(0, 5, 12), big4 = t * 4;
  const y4 = tall ? low - t * 4.5 - 3 - t * 2.2 - big4 * 1.1 : square ? low - big4 * 1.1 - t * 2.2 : low - t * 4.5 - 4 - big4 * 1.1 - t * 2.2;
  const full = y4 - s.pick(0, square ? 5 : 7, 9), w = 42.5, short = strips(full, w, L, 52.5, square ? 1.3 : 1.6, s.pick(0, 2.6, 9)), py = short + s.pick(0, 5, 7), ph = Math.min(full - py, w * 0.7), pw = ph * plateRatio('receipt-toy');
  s.photo('receipt-toy', L, py, pw, ph, { alt: TOY });
  won(s, '13,700', '더 벌었습니다', L, y4, t);
  if (square) put(s, '장난감 8개, 책과\n만든 것은 5개씩\n더 팔렸습니다.\n종이 길이가\n곧 금액입니다.', 64, low - t * 7, t, { lh: 1.4 });
  else put(s, more, L, low - t * 4.5, t);
  return s.items;
}

// 7. 활동: 빈 영수증에 내가 쓴 돈을 적는다
function mine(a) {
  const s = sheet(a), { H } = s, t = one(s), wide = s.mode === 'wide', tall = s.mode === 'tall', rows = s.pick(5, H < 112 ? 6 : 8, 8), looks = {};
  const lines = [['날짜', '산 것', '금액', '또 살까'], ...Array.from({ length: rows }, () => ['', '', '', '']), ['합계', '', '', '']], last = lines.length - 1;
  lines.forEach((line, r) => line.forEach((_, c) => { looks[`${r}:${c}`] = { bl: 0, br: 0, bt: r ? (r === 1 || r === last ? 2.4 : 1) : 0, bb: 0, align: 'l' }; }));
  const style = { cols: s.pick([0.8, 2, 1.1, 0.9], [0.85, 1.85, 1.1, 1.2]), size: t, font: FONT, color: INK, lc: INK, line: 0.1, looks }, pen = '끝에 지우개가 달린 검은 연필';
  if (wide) {
    if (H > 62) roll(s, 6, 88, H + 60, { slot: 14.6 }); else part(s, 'receipt-sheet', '위 끝이 톱니로 뜯긴 넓은 영수증 종이', 0, 11.6, 100);
    put(s, '나의 용돈 영수증', L, 3.4, t * 2, { lh: 1.1 });
    put(s, '일주일 동안 쓴 돈을 적고\n또 살 것에 O표 하세요.', R, 2.2, t, { align: 'r', lh: 1.42 });
    s.table(lines, H > 62 ? 9.4 : 8.4, H > 62 ? 19 : 17, H > 62 ? 81.2 : 83.2, H - (H > 62 ? 21 : 18.4), style);
    s.cutout('receipt-pencil', 60.5, H - 21, 37, { alt: pen });
    return s.items;
  }
  const top = s.pick(0, H < 112 ? 3.4 : 5, 11), e = put(s, tall ? '나의\n용돈 영수증' : '나의 용돈 영수증', L, top, t * 2, { lh: 1.16 });
  const e2 = put(s, '일주일 동안 쓴 돈을 적고\n또 살 것에 O표 하세요.', L, e + 0.6, t, { lh: 1.42 }), slot = e2 + s.pick(0, 5, 7), end = H - s.pick(0, H < 112 ? -30 : 5, 11), foot = Math.min(end, H + 4);
  roll(s, 6, 88, end, { slot });
  s.table(lines, 9.4, slot + s.pick(0, 5, 8), 81.2, foot - slot - s.pick(0, 11, 17), style);
  s.cutout('receipt-pencil', 52, foot - s.pick(0, H < 112 ? 29.5 : 24, 30), 46, { alt: pen });
  return s.items;
}

// 8. 마무리: 투표로 정한 쓸 곳과 '정산 끝' 도장
const VOTE = [['학급문고 새 책', '13표'], ['이웃 돕기 성금', '7표'], ['교실 보드게임', '4표']];
/** 도장: 글자 위에 테두리 그림을 올린다. 글을 고쳐도 테두리는 그대로 있다 */
function stamp(s, cx, cy, w, rot = -6) {
  const size = w * 0.232, h = w / plateRatio('receipt-stamp');
  s.text('정산 끝', cx - w / 2, cy - size * 0.6, w, size, { font: FONT, color: RED, lh: 1.2, align: 'c', bold: true, fit: false, rot });
  s.cutout('receipt-stamp', cx - w / 2, cy - h / 2, w, { rot, alt: '빨간 고무도장 테두리' });
}
function done(a) {
  const s = sheet(a), { H } = s, t = one(s);
  if (s.mode === 'wide') {
    roll(s, 40, 56, H + 14);
    s.photo('receipt-books', 43, 4.4, 50, 26.6, { alt: BOOKS });
    stamp(s, 69.6, H - 14.6, 46);
    put(s, '35,500원으로', L, 4, t);
    put(s, '새 책', L - 0.6, 9, t * 4, { lh: 1.1 });
    put(s, '사서 학급문고에\n꽂기로 했습니다.', L, 23.4, t);
    dash(s, L, 36, H - 5 - t * 5.4, t);
    pair(s, VOTE, L, 36, H - 5 - t * 4.4, t);
    return s.items;
  }
  const tall = s.mode === 'tall', square = H < 112, low = H - s.pick(0, 5, 12), big = t * 4;
  const y = tall ? low - t * 4.5 - t * 0.8 - 5 - t * 3 - big * 1.1 - t * 1.5 : square ? low - t * 1.5 * 3 - big * 1.1 : low - t * 1.5 * 3 - big * 1.1 - 2;
  const end = y - s.pick(0, square ? 5 : 8, 9), w = 84, top = s.pick(0, 3.4, 9), sh = w * 0.62 / plateRatio('receipt-stamp'), own = plateRatio('receipt-books'), pw = Math.min(78, (end - top - sh - s.pick(0, square ? 5 : 1, 6)) * own), ph = pw / own;
  roll(s, 8, w, end);
  s.photo('receipt-books', 11, top, pw, ph, { alt: BOOKS });
  const sw = Math.min(w * 0.8, Math.max(w * 0.6, (end - top - ph - 12) * plateRatio('receipt-stamp')));
  stamp(s, 86 - sw / 2, end - sw * 0.2 - s.pick(0, 4, 6), sw);
  if (tall) {
    const e = put(s, '새 책', L - 0.6, put(s, '35,500원으로', L, y, t), big, { lh: 1.1 });
    put(s, '사서 학급문고에\n꽂기로 했습니다.', L, e, t);
    dash(s, L, R, low - t * 5.4, t); pair(s, VOTE, L, R, low - t * 4.5, t);
    return s.items;
  }
  put(s, '새 책', L - 0.6, y, big, { lh: 1.1 });
  put(s, '35,500원으로 사서\n학급문고에\n꽂기로 했습니다.', L, low - t * 4.5, t);
  dash(s, M, R, low - t * 5.6, t); pair(s, VOTE, M, R, low - t * 4.5, t);
  return s.items;
}

export const RECEIPT = deck('receipt', '알뜰시장 영수증', '주제 테마', '알뜰시장이나 바자회를 열고 번 돈을 정리해 알릴 때', '경제 사회 실과 알뜰시장 바자회 결산 용돈 영수증', [
  ['cover', '표지', LIME, cover],
  ['talk', '오늘 할 이야기', LIME, talk],
  ['sold', '판 물건', LIME, sold],
  ['hours', '팔린 시간', LIME, hours],
  ['total', '합계 한 줄', ROLL, total],
  ['years', '작년과 올해', LIME, years],
  ['mine', '나의 용돈 영수증', LIME, mine],
  ['done', '쓸 곳과 도장', LIME, done],
]);
