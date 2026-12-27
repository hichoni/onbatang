// 빛 번짐: 어두운 바탕에 번지는 주황빛과 큰 글자. 저녁 도서관을 운영한 학교의 한 해 결과 보고.
// 그림은 tools/plates/glow.mjs 가 그린다. 여덟 쪽의 숫자는 서로 맞는다: 4~11월 화 · 목 59번 저녁, 2,428명(달마다 연 날 × 하루 평균의 합),
// 전교생 412명 가운데 268명, 1,480만 원(620 + 410 + 280 + 170). 숫자를 고칠 때에는 함께 고친다.
import { sheet, family } from './kit.js';

const NIGHT = '#0E0809', PAPER = '#FAF0E2', INK = '#200E0B', CREAM = '#FFEDE0', DIM = '#DDBFAE', FIRE = '#C93C00', EMBER = '#FF8A4C', LINE = '#D3C3B0', RUST = '#5A2A1C', BARS = '#5E1F12';
const M = 5;                                          // 여덟 쪽의 왼쪽 끝
const bold = (color, more = {}) => ({ bold: true, color, lh: 1.1, ...more });
const BOOK = '펼친 책 사이에서 빛이 새어 나오는 그림', LIGHT = '어두운 바탕에 번지는 주황빛';
/** 가로줄만 있는 표 */
const list = (s, lines, x, y, w, h, { looks = {}, ...o }) => {
  const all = {};
  lines.forEach((line, r) => line.forEach((_, c) => { const k = `${r}:${c}`; all[k] = { bl: 0, br: 0, ...(r ? {} : { bt: 0 }), ...(r === lines.length - 1 ? { bb: 0 } : {}), ...(looks[k] || {}) }; }));
  return s.table(lines, x, y, w, h, { color: INK, lc: LINE, align: 'l', line: 0.18, ...o, looks: all });
};

// ---------- 1 표지 ----------
function cover(a) {
  const s = sheet(a), H = s.H;
  s.photo(s.mode === 'wide' ? 'glow-cover' : 'glow-halo', 0, 0, 100, H, { at: s.mode === 'wide' ? [0.74, 0.3] : [0.5, 0.47], alt: LIGHT });
  if (s.mode === 'wide') {
    const size = 21.6, top = (H - size * 2.02) * 0.32, two = top + size * 1.03;
    s.text('불 켜진', M - 1.2, top, 76, size, bold(CREAM, { lh: 1, fit: false }));
    s.text('도서관', 27, two, 70, size, bold(CREAM, { lh: 1, align: 'r', fit: false }));
    s.cutout('glow-book', 65.4, top - 11.4, 43, { alt: BOOK });
    s.text('학교 자율과제\n결과 보고', M, two + 3.4, 26, 3.4, bold(CREAM, { lh: 1.35 }));
    s.text('2027년 12월 21일 화요일\n물푸레중학교 교직원 회의', M, H - 5 - 7.3, 36, 2.6, { color: DIM, lh: 1.4 });
    return s.items;
  }
  const one = 27.4, big = 30, foot = s.pick(0, a > 0.9 ? 10 : 13, 18), top = s.pick(0, a > 0.9 ? 2.4 : 4, 12), two = H - foot - big, wide = s.pick(0, a > 0.9 ? 50 : a > 0.75 ? 70 : 84, 104);
  s.text('불 켜진', M - 1.2, top, 96, one, bold(CREAM, { lh: 1, fit: false }));
  s.text('도서관', M - 1.2, two, 96, big, bold(CREAM, { lh: 1, fit: false }));
  s.cutout('glow-book', s.pick(0, 95.4 - wide * 0.835, 6), a > 0.9 ? top + one - wide * 0.15 : (top + one + two) / 2 - wide / 2 + s.pick(0, 4, 2), wide, { alt: BOOK });
  if (a > 0.9) s.text('학교 자율과제\n결과 보고', M, top + one + 6, 32, 4, bold(CREAM, { lh: 1.35 }));
  else s.text('학교 자율과제 결과 보고', M, top + one + 3, 60, s.pick(0, 4.2, 5), bold(CREAM));
  s.text(a > 0.9 ? '2027년 12월 21일 화요일, 물푸레중학교 교직원 회의' : '2027년 12월 21일 화요일\n물푸레중학교 교직원 회의', M, two + big + s.pick(0, 1.6, 3), 88, s.pick(0, 3, 4), { color: CREAM, lh: 1.4 });
  return s.items;
}

// ---------- 2 결론부터 ----------
const FIRST = [
  ['59번', '화요일과 목요일 저녁에\n문을 열었습니다'],
  ['2,428명', '저녁마다 온 학생을\n모두 더한 수입니다'],
  ['65%', '전교생 412명 가운데\n268명이 다녀갔습니다'],
  ['1,480만 원', '한 해 동안 쓴\n자율과제 예산입니다'],
];
function brief(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', cut = s.pick(0, a > 0.9 ? 40 : H * 0.36, H * 0.38);
  if (wide) s.photo('glow-stack', 62, 0, 38, H, { at: [0.5, 0.4], alt: '쌓아 올린 책 위에 놓인 둥근 등' });
  else s.photo('glow-stack', 0, 0, 100, cut, { at: [0.5, a > 0.9 ? 0.3 : 0.33], alt: '쌓아 올린 책 위에 놓인 둥근 등' });
  const y0 = wide ? 4.6 : cut + s.pick(0, 3.4, 7), size = s.pick(8, 9.4, 11);
  s.text('먼저 결론부터', M, y0, 90, size, bold(CREAM));
  const top = y0 + size * 1.1 + s.pick(3.8, a > 0.9 ? 2.4 : 5, 7), row = (H - top - s.pick(2.6, 2, 8)) / 4, big = s.pick(5.2, 6.6, 7), small = s.pick(2.7, 3.3, 3.8), col = s.pick(33, 46, 47);
  FIRST.forEach(([n, t], i) => {
    const y = top + row * i;
    s.rule(M, y, wide ? 53 : 90, RUST, 0.16);
    s.text(n, M, y + (row - big * 1.1) / 2 + 0.1, col - M - 0.5, big, bold(EMBER));
    s.text(t, col, y + (row - small * 2.7) / 2 + 0.1, s.pick(27.6, 49, 49), small, { color: CREAM, lh: 1.35 });
  });
  return s.items;
}

// ---------- 3 큰 한마디 ----------
function sixty(a) {
  const s = sheet(a), H = s.H, w = s.pick(102, a > 0.9 ? 150 : 176, 214), h = w / 2.5, y = H - h * s.pick(0.81, 0.9), big = 30;
  s.photo('glow-dawn', 0, 0, 100, H, { at: [0.5, 0.75], alt: LIGHT });
  const top = y - s.pick(20.4, 18.5, 17);
  s.text('61명', M - 2, top, 80, big, bold(CREAM, { lh: 1.05, fit: false }));
  if (s.mode === 'wide') s.text('11월 하루 저녁,\n도서관에 온\n학생 수의 평균입니다', 70, top + 4.6, 27, 3, bold(CREAM, { lh: 1.45 }));
  else s.text('11월 하루 저녁,\n도서관에 온 학생 수의 평균입니다', M, s.pick(0, a > 0.9 ? 6 : 8, 16), 90, s.pick(0, 4.4, 5.4), bold(CREAM, { lh: 1.4 }));
  s.cutout('glow-shelf', (100 - w) / 2 + s.pick(0, a > 0.9 ? 8 : 14, 20), y, w, { alt: '빛을 등지고 책장에 꽂힌 책들' });
  return s.items;
}

// ---------- 4 달마다 ----------
const MONTHS = ['4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월'], NIGHTLY = [24, 31, 38, 35, 33, 46, 55, 61];
const GRADES = [['1학년', '138명 중 102명', '74%'], ['2학년', '136명 중 94명', '69%'], ['3학년', '138명 중 72명', '52%']];
const gradeLooks = Object.fromEntries(GRADES.flatMap((_, r) => [[`${r}:0`, { bold: true }], [`${r}:2`, { bold: true, align: 'r', ...(r === 2 ? { color: FIRE } : {}) }]]));
function monthly(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide';
  const x = M - 1.4, w = s.pick(58, 92.8), y = s.pick(12, a > 0.9 ? 31 : 41, 58), h = s.pick(H - 12 - 3, H - y - (a > 0.9 ? 31 : 33), H - y - 52), pad = Math.min(w, h) * 0.034, step = (w - pad * 2) / 8;
  // 11월 막대 뒤의 빛 띠: 차트의 여덟째 칸과 자리가 맞는다
  s.photo('glow-dawn', x + pad + step * 7, 0, step, wide ? H : y + h, { at: [0.3, 1], zoom: wide && H > 62 ? 3.6 : 3, alt: '11월을 비추는 주황빛 띠' });
  s.chart(x, y, w, h, { kind: 'bar', labels: MONTHS, series: [{ name: '하루 평균 이용 학생', values: NIGHTLY }], colors: [BARS], unit: '명', color: INK });
  if (wide) {
    s.text('하루 평균 이용 학생', M, 5, 40, 3.4, bold(INK));
    s.text('2.5배', 66, 2.6, 31, 11.6, bold(FIRE, { lh: 1.05 }));
    s.text('4월에는 하루 24명이 왔고\n11월에는 61명이 왔습니다.\n2학기에 늘어난 폭이 큽니다.', 66.4, 16.4, 31, 2.7, { color: INK, lh: 1.5 });
    s.text('한 번이라도 온 학생', 66.4, H - 24.2, 29, 2.8, bold(INK));
    list(s, GRADES.map(([g, n, p]) => [g, n.split(' ').pop(), p]), 65, H - 19.8, 31, 16.4, { cols: [1.1, 1.1, 0.9], size: 2.8, looks: gradeLooks });
    return s.items;
  }
  const num = s.pick(0, a > 0.9 ? 17 : 21, 26), t = s.pick(0, 3.2, 4);
  const e = s.text('2.5배', M - 0.6, s.pick(0, 2.8, 8), 76, num, bold(FIRE, { lh: 1.05 }));
  s.text('4월에는 하루 24명이 왔고 11월에는\n61명이 왔습니다. 하루 평균입니다.', M, e + 0.6, 76, t, { color: INK, lh: 1.45 });
  const g = y + h + s.pick(0, 3, 6), gs = s.pick(0, 3.2, 4);
  s.text('한 번이라도 온 학생', M, g, 60, gs + 0.4, bold(INK));
  list(s, GRADES, M - 0.8, g + gs * 1.7, 91.6, H - g - gs * 1.7 - s.pick(0, 2, 8), { cols: [1.1, 2, 0.9], size: gs, looks: gradeLooks });
  return s.items;
}

// ---------- 5 걸어온 길 ----------
const ROAD = [
  ['3월 9일', '전교생에게 물어\n여는 요일을 정함'],
  ['4월 1일', '첫 저녁을 열고\n학생 24명을 맞음'],
  ['9월 2일', '계단 자리 20석과\n등 12개를 새로 놓음'],
  ['11월 30일', '59번째 저녁으로\n올해 운영을 마침'],
];
function road(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide';
  const stairs = '저녁 빛이 드는 계단 자리와 책', desk = '등 아래 펼쳐 둔 책';
  if (wide) {
    const cut = H - 32;
    s.photo('glow-steps', 38, 0, 62, cut, { at: [0.5, 0.52], alt: stairs });
    s.photo('glow-lamp', 0, 24, 33, H - 24, { at: [0.6, 0.5], alt: desk });
    s.text('한 해\n걸어온 길', M, 4.4, 32, 7.6, bold(CREAM, { lh: 1.14 }));
    ROAD.forEach(([d, t], i) => { const x = 38 + (i % 2) * 31, y = cut + 2.6 + Math.floor(i / 2) * 14.4, e = s.text(d, x, y, 28, 4.8, bold(EMBER)); s.text(t, x, e + 0.3, 30, 2.7, { color: CREAM, lh: 1.35 }); });
    return s.items;
  }
  if (s.mode === 'tall') {
    s.text('한 해\n걸어온 길', M, 12, 80, 11, bold(CREAM, { lh: 1.14 }));
    s.photo('glow-steps', 14, 41, 86, 37, { at: [0.5, 0.52], alt: stairs });
    ROAD.forEach(([d, t], i) => { const x = M + (i % 2) * 47, y = 82.5 + Math.floor(i / 2) * 21, e = s.text(d, x, y, 44, 7, bold(EMBER)); s.text(t, x, e + 0.6, 44, 4, { color: CREAM, lh: 1.35 }); });
    s.photo('glow-lamp', 0, 126, 62, H - 125.4, { at: [0.5, 0.5], alt: desk });
    return s.items;
  }
  // 정사각형보다 긴 장은 계단 그림을 너비 가득 올리고, 제목과 등은 그 아래 왼쪽에 이어 세운다
  const deep = a <= 0.9, cut = H * 0.35, left = 41, row = (H - cut - 2) / 4, date = a > 0.9 ? 4.9 : 5.6, small = a > 0.9 ? 3 : 3.4;
  s.photo('glow-steps', deep ? 0 : left + 5, 0, deep ? 100 : 95 - left, cut - (deep ? 4 : 3), { at: [0.5, 0.52], alt: stairs });
  const tall = deep ? H - cut - 8.2 * 1.14 * 2 - 3 : Math.min(left * 1.6, H * 0.7);
  s.photo('glow-lamp', 0, H - tall, left, tall + 0.6, { at: [0.6, 0.5], alt: desk });
  s.text('한 해\n걸어온 길', M, deep ? cut - 1 : 5, 36, 8.2, bold(CREAM, { lh: 1.14 }));
  ROAD.forEach(([d, t], i) => { const y = cut + row * i, e = s.text(d, left + 5, y, 50, date, bold(EMBER)); s.text(t, left + 5, e + 0.4, 50, small, { color: CREAM, lh: 1.35 }); });
  return s.items;
}

// ---------- 6 같은 질문 ----------
const ASK = [['저녁에 갈 곳이 있다', '41%', '78%'], ['학교에서 숙제를 끝낸다', '38%', '71%'], ['친구와 책 이야기를 한다', '33%', '62%'], ['읽을 책을 스스로 고른다', '47%', '69%']];
const askLooks = (z) => Object.fromEntries([['0:1', { align: 'r' }], ['0:2', { align: 'r' }], ...ASK.flatMap((_, i) => [[`${i + 1}:0`, { bold: true }], [`${i + 1}:1`, { align: 'r', z: 1.25 }], [`${i + 1}:2`, { align: 'r', z, bold: true, color: FIRE }]])]);
function asked(a) {
  const s = sheet(a), H = s.H, lines = [['그렇다고 답한 학생', '3월', '11월'], ...ASK], who = '3월 398명, 11월 401명 응답';
  if (s.mode === 'wide') {
    s.text('같은 질문, 다른 대답', M, 2.6, 91, 9.6, bold(INK));
    s.cutout('glow-book', -15, H - 39.6, 50, { alt: BOOK });
    list(s, lines, 36, 14.4, 60.4, H - 14.4 - 6.4, { cols: [35, 10.8, 14.6], size: 2.8, looks: askLooks(1.55), rows: [0.6, 1, 1, 1, 1] });
    s.text(who, 37.4, H - 5.6, 54, 2.6, { color: '#5C544A' });
    return s.items;
  }
  const y = s.pick(0, a > 0.9 ? 17 : 21, 34), size = s.pick(0, 3.4, 4), w = s.pick(0, a > 0.9 ? 52 : 74, 92), h = s.pick(0, a > 0.9 ? 49 : 62, 78);
  s.text('같은 질문, 다른 대답', M, s.pick(0, 4, 14), 90, 9.6, bold(INK));
  list(s, lines, M - 0.8, y, 91.6, h, { cols: [2.6, 0.9, 1.3], size, looks: askLooks(1.8), rows: [0.6, 1, 1, 1, 1] });
  s.cutout('glow-book', 100 - w * 0.86, H - w * 0.72, w, { alt: BOOK });
  s.text('3월 398명,\n11월 401명 응답', M, H - s.pick(0, 13, 22), 40, s.pick(0, 3, 3.8), { color: '#5C544A', lh: 1.4 });
  return s.items;
}

// ---------- 7 쓴 돈 ----------
const PAID = { kind: 'hbar', labels: ['도우미 수당', '책', '자리와 조명', '간식과 행사'], series: [{ name: '쓴 돈', values: [620, 410, 280, 170] }], colors: [FIRE], unit: '만 원', color: INK };
function money(a) {
  const s = sheet(a), H = s.H, cut = s.pick(24.6 + (H - 56.25) * 0.4, H * 0.32, H * 0.34), size = 17.8;
  s.photo('glow-cover', -0.5, -0.5, 101, cut + 0.5, { at: [0.35, 0.28], zoom: 1.42, alt: LIGHT });
  s.text('1,480만 원', M - 1.2, cut - 21, 94, size, bold(CREAM, { lh: 1.05 }));
  if (s.mode === 'wide') {
    s.chart(M - 1.4, cut + 2.4, 57, H - cut - 4.4, PAID);
    const e = s.text('학생이 한 번 올 때\n6,100원쯤 들었습니다', 66, cut + 4, 31, 3.2, bold(FIRE, { lh: 1.4 }));
    s.text('도우미 두 분이 59번 저녁을\n세 시간 반씩 맡았습니다.\n책은 328권을 새로 샀습니다.', 66, e + 2.6, 31, 2.7, { color: INK, lh: 1.5 });
    return s.items;
  }
  const small = s.pick(0, a > 0.9 ? 3.1 : 3.6, 4.2), foot = s.pick(0, a > 0.9 ? 24 : 30, 40);
  s.chart(M - 1.4, cut + 3, 92.8, H - cut - foot - 5, PAID);
  const e = s.text('학생이 한 번 올 때 6,100원쯤 들었습니다', M, H - foot, 90, small + 1, bold(FIRE));
  s.text('도우미 두 분이 59번 저녁을 세 시간 반씩 맡았습니다.\n책은 328권을 새로 샀고 계단 자리 20석을 놓았습니다.', M, e + 1.6, 91, small, { color: INK, lh: 1.5 });
  return s.items;
}

// ---------- 8 내년 ----------
const NEXT = [['여는 날', '화, 수, 목\n사흘로 늘립니다'], ['3학년 자리', '시험 2주 전부터\n20석을 따로 둡니다'], ['예산', '1,480만 원에서\n1,700만 원으로']];
function next(a) {
  const s = sheet(a), H = s.H;
  s.photo('glow-noon', 0, s.mode === 'wide' ? -0.3 : -H * 0.16, 100, s.mode === 'wide' ? H + 0.6 : H, { alt: '위에서 내려오는 살구빛과 주황빛' });
  if (s.mode === 'wide') {
    s.text('내년에는 일주일에', M, 3.6, 60, 4.6, bold(NIGHT));
    s.text('하루 더', M - 1.8, 7.7 + (H - 56.25) * 0.45, 97, 27.8, bold(NIGHT, { lh: 1.05, fit: false }));
    NEXT.forEach(([h, t], i) => { const x = M + i * 31.4, e = s.text(h, x, H - 15, 28, 3.6, bold(CREAM)); s.text(t, x, e + 0.6, 29, 2.8, { color: CREAM, lh: 1.35 }); });
    return s.items;
  }
  const y = s.pick(0, 5, 14), size = s.pick(0, 5.4, 6.4), row = s.pick(0, a > 0.9 ? 12 : 15, 20), small = s.pick(0, a > 0.9 ? 3.3 : 3.8, 4.4);
  const e = s.text('내년에는 일주일에', M, y, 80, size, bold(NIGHT));
  s.text('하루 더', M - 1.6, e + 1.2, 97, 27.8, bold(NIGHT, { lh: 1.05, fit: false }));
  NEXT.forEach(([h, t], i) => { const at = H - s.pick(0, 3, 10) - row * (3 - i); s.text(h, M, at, 34, small + 1.6, bold(CREAM)); s.text(t, 42, at, 54, small, { color: CREAM, lh: 1.35 }); });
  return s.items;
}

export const GLOW = family('glow', '빛 번짐', '한 해 결과를 숫자로 힘 있게 보고할 때', [
  ['cover', '표지', NIGHT, cover], ['brief', '먼저 결론부터', NIGHT, brief], ['sixty', '큰 숫자 하나', NIGHT, sixty], ['monthly', '달마다 이용', PAPER, monthly],
  ['road', '걸어온 길', NIGHT, road], ['asked', '3월과 11월', PAPER, asked], ['money', '쓴 돈', PAPER, money], ['next', '내년 제안', NIGHT, next],
]);
