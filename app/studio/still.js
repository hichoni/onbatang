// 흙과 그릇: 늦은 오후의 도자기 정물. 중학교 도서관 인문학 읽기 모임의 1학기 기록과 2학기 안내(2027년).
// 왼쪽 여백 6 과 세로 기준선 29 · 52 · 75 를 여덟 쪽 내내 쓴다. 제목과 숫자는 바탕체, 작은 글은 본고딕.
import { sheet, family, SERIF } from './kit.js';
import { plateRatio } from '../plates/index.js';

const CREAM = '#F4EADA', INK = '#38231A', CLAY = '#9C4A30', OLIVE = '#45422A', DUSK = '#2B1610', SAND = '#E3CDAF', APRICOT = '#DFA878', DEEP = '#84351D', BAND = '#EBC39B';
const L1 = 6, L2 = 29, L3 = 52, L4 = 75, R = 94;

/**
 * 그림 한 장을 높이 ph 로 놓았다고 보고, 왼쪽 끝이 그림의 x0(0~1)일 때 top 아래로 보이는 만큼만 잘라 가득 깐다.
 * 같은 값으로 두 그림(장면과 오려 낸 가지)을 부르면 꼭 겹친다.
 */
const layer = (s, id, { y = 0, ph, x0 = 0, top = y, ...more }) => {
  const own = plateRatio(id), tall = s.H - top, ww = Math.min(1, 100 / (ph * own)), ch = tall / ph;
  s.photo(id, 0, top, 100, tall, { at: [x0 + ww / 2, (top - y) / ph + ch / 2], zoom: 100 / tall < own ? 1 / ch : 1 / ww, ...more });
};

// 세로로 긴 장에 쓰는 그림(위쪽 벽까지 그린 것)이 가로 그림(너비 1, 높이 1)의 어디부터 어디까지인지: 왼쪽 끝, 너비, 높이. 아래 끝은 같다(tools/plates/still.mjs 의 taller)
const TALL = { 'still-tall-cover': [0.26, 0.715, 1414 / 900], 'still-tall-dusk': [0.3125, 0.6875, 1296 / 900] };
/** 장 아래에 맞춰 높이 ph 로 놓은 가로 그림과 꼭 같은 자리에, 위쪽 벽까지 이어진 그림을 장 가득 깐다. */
const tallLayer = (s, id, { ph, x0, alt }) => {
  const [left, wide, high] = TALL[id], ww = 100 / (ph * 1.7778), ch = s.H / ph / high;
  s.photo(id, 0, 0, 100, s.H, { at: [(x0 + ww / 2 - left) / wide, 1 - ch / 2], zoom: Math.max(1, Math.min(wide / ww, 1 / ch)), alt });
};

// 1. 표지: 감 가지가 제목 앞을 지나간다
function cover(a) {
  const s = sheet(a), H = s.H, view = '아치 모양으로 파인 벽 앞에 놓인 달항아리와 감 가지, 책 위의 배, 창문 그림자', twig = '달항아리에 꽂은 감 가지';
  const who = '솔내중학교 도서관\n인문학 읽기 모임', what = '1학기 기록과\n2학기 안내';
  if (s.mode === 'wide') {
    const place = H > 60 ? { ph: H, x0: 0.13 } : { ph: H, x0: 0 }, size = 20.4, y = (H - 56.25) * 0.4 + 3;
    layer(s, 'still-cover', { ...place, alt: view });
    s.text('느린\n독서', L1 - 0.8, y, 50, size, { font: SERIF, color: INK, lh: 1.04 });
    layer(s, 'still-branch', { ...place, deco: 'cut', alt: twig });
    s.text(who, L1, H - 9.4, 22, 2.7, { color: INK, lh: 1.42 });
    s.text(what, L2, H - 9.4, 20, 2.7, { color: INK, lh: 1.42 });
    return s.items;
  }
  const small = s.pick(0, 3.2, 4.6), one = a > 0.9;
  const ph = s.pick(0, one ? 88 : a > 0.75 ? 80 : 92, 118), top = H - ph * s.pick(0, 0.91, 0.915), place = { y: H - ph, ph, x0: s.pick(0, one ? 0.29 : a > 0.75 ? 0.27 : 0.34, 0.4), top };
  const size = s.pick(0, one ? 20.6 : a > 0.75 ? 25 : 28, 30), tall = size * 1.04 * (one ? 1 : 2);
  tallLayer(s, 'still-tall-cover', { ...place, alt: view });
  s.text(one ? '느린 독서' : '느린\n독서', L1 - 1, top - tall + s.pick(0, one ? 3 : 4, 5), 92, size, { font: SERIF, color: INK, lh: 1.04 });
  layer(s, 'still-branch', { ...place, top: Math.max(0, place.y), deco: 'cut', alt: twig });
  const y = H - small * 2.84 - s.pick(0, 3, 6);
  s.text(who, L1, y, 44, small, { color: INK, lh: 1.42 });
  s.text(what, L3, y, 42, small, { color: INK, lh: 1.42 });
  return s.items;
}

// 2. 여는 글: 세로로 긴 그림 칸이 위아래로 잘려 나간다
const OPEN = '매주 목요일 오후 네 시,\n도서관 책상에 모여\n서른 쪽쯤 함께 읽습니다.\n미리 읽어 오지 않아도\n괜찮습니다.';
function opening(a) {
  const s = sheet(a), H = s.H, alt = '책 두 권 위에 올린 굽 높은 그릇과 감, 배', title = '천천히 읽고\n싶은 사람에게', by = '사서 교사\n한지우';
  if (s.mode === 'wide') {
    s.photo('still-fruit', 64, 0, 30, H, { at: [0.475, 0.5], alt });
    s.text(title, L1, 6, 55, 7.6, { font: SERIF, color: INK, lh: 1.24 });
    s.text(OPEN, L2, H - 5.4 - 5 * 2.9 * 1.6, 33, 2.9, { color: INK, lh: 1.6 });
    s.text(by, L1, H - 5.4 - 2 * 2.9 * 1.6, 20, 2.9, { color: CLAY, lh: 1.6 });
    return s.items;
  }
  const size = s.pick(0, 3.2, 4.4), lh = 1.6, low = s.pick(0, 6, 12), textY = H - low - 5 * size * lh, big = s.pick(0, a > 0.9 ? 8.4 : 10, 13), gap = s.pick(0, a > 0.9 ? 4 : 6, 9);
  const titleY = textY - gap - big * 2 * 1.2;
  s.photo('still-fruit', s.pick(0, L3, L2), 0, s.pick(0, 48, 71), a > 0.9 ? H - 0 : titleY - gap, { at: [0.48, 0.42], alt });
  if (a > 0.9) {
    s.text(title, L1, 6, 44, 6.6, { font: SERIF, color: INK, lh: 1.24 });
    s.text(OPEN, L1, textY, 43, size, { color: INK, lh });
    s.text(by, L1, textY - size * lh * 3.2, 40, size, { color: CLAY, lh });
    return s.items;
  }
  s.text(title, L1, titleY, 88, big, { font: SERIF, color: INK, lh: 1.2 });
  s.text(OPEN, s.pick(0, L3, L2 + 6), textY, s.pick(0, 45, 60), size, { color: INK, lh });
  s.text(by, L1, textY, 27, size, { color: CLAY, lh });
  return s.items;
}

// 3. 큰 한마디: 유약이 흘러내리다 멈춘 그릇
function quote(a) {
  const s = sheet(a), H = s.H, alt = '붉은 흙 위로 흘러내린 크림색 유약', by = '2학년 김서우,\n4월 공책에서';
  s.photo('still-glaze', -0.4, -0.4, 100.8, H + 0.8, { at: [s.pick(0.56, 0.42, 0.4), 1], zoom: s.pick(1.2, 1.1), op: s.pick(82, 66), alt });
  if (s.mode === 'wide') {
    const size = 10.6, y = H - 5.2 - size * 2.32;
    s.text('빨리 읽은 책은\n빨리 잊었습니다', L1 - 0.4, y, 72, size, { font: SERIF, color: '#FBF1E0', lh: 1.16 });
    s.text(by, L4 + 2, H - 5.8 - 2.9 * 2.84, 20, 2.9, { color: '#FBF1E0', lh: 1.42 });
    return s.items;
  }
  const size = s.pick(0, a > 0.9 ? 12 : 13, 13.4), small = s.pick(0, 3.4, 4.6), low = s.pick(0, 6, 14), rows = '빨리 읽은 책은\n빨리 잊었습니다';
  const y = H - low - small * 2.84 - s.pick(0, 4, 7);
  s.text(rows, L1 - 0.4, y - 2 * size * 1.16, 90, size, { font: SERIF, color: '#FBF1E0', lh: 1.16 });
  s.text(by, L1, y + s.pick(0, 4, 7), 60, small, { color: '#FBF1E0', lh: 1.42 });
  return s.items;
}

// 4. 그릇 넷, 책 네 권: 글은 저마다 제 그릇 아래에 선다
const BOOKS = [
  ['4월', '어린 왕자', '길들인다는 건\n무슨 뜻일까'],
  ['5월', '크리톤', '잘못된 판결도\n따라야 할까'],
  ['6월', '열하일기', '낯선 곳에서는\n무엇부터 볼까'],
  ['7월', '갈매기의 꿈', '남과 다르게\n살아도 될까'],
];
function books(a) {
  const s = sheet(a), H = s.H, alt = '흰 사발, 뚜껑 있는 붉은 단지, 올리브색 주전자, 목이 긴 검은 병', title = '1학기에 읽은 네 권';
  const note = (i, x, y, w, name, small) => { s.text(BOOKS[i][1], x, y, w, name, { font: SERIF, color: INK, lh: 1.25 }); s.text(BOOKS[i][2], x, y + name * 1.25 + 0.5, w, small, { color: INK, lh: 1.4 }); };
  if (s.mode === 'wide') {
    const high = H > 60, tall = high ? 43 : H - 17.6;
    s.photo('still-row', 0, 0, 100, tall, { at: [0.5, 0.6], alt });
    s.text(title, L1, 4.6, 60, 5.4, { font: SERIF, color: INK, lh: 1.2 });
    BOOKS.forEach(([month], i) => { const x = [L1, L2, L3, L4][i]; s.text(month, x, tall - 5.2, 14, 2.9, { color: INK, bold: true, lh: 1.3 }); note(i, x, tall + (high ? 4 : 2), 21.4, high ? 4.2 : 4, high ? 3 : 2.8); });
    return s.items;
  }
  const one = a > 0.9, big = s.pick(0, one ? 8 : 9.4, 10.4), top = s.pick(0, one ? 20 : a > 0.75 ? 21.5 : 29, 36), y = top + (one ? 37 : 40) + s.pick(0, one ? 4 : a > 0.75 ? 5 : 6, 10), row = (H - y - s.pick(0, 4, 10)) / 2, name = s.pick(0, one ? 5 : 6, 7.4), small = s.pick(0, one ? 3 : 3.6, 4.6);
  s.text(title, L1, s.pick(0, one || a > 0.75 ? 6 : 8, 14), 88, big, { font: SERIF, color: INK, lh: 1.2 });
  s.photo('still-row', 0, top, 100, one ? 37 : 40, { at: [0.5, 0.6], alt });
  BOOKS.forEach(([month], i) => { const x = i % 2 ? L3 : L1, at = y + row * (i >> 1); if (one) s.text(month, x, at + 0.7, 11, small, { color: CLAY, bold: true, lh: 1.5 }); else s.text(month, x, at, 20, small, { color: CLAY, bold: true, lh: 1.5 }); note(i, one ? x + 8.6 : x, one ? at : at + small * 1.6, one ? 33 : 42, name, small); });
  return s.items;
}

// 5. 계단 넷: 모이는 시간이 한 칸씩 올라간다. 글은 계단 앞면에 놓인다
const STEPS = [['4:00', '차 한 잔\n마시고 앉기'], ['4:10', '번갈아 가며\n소리 내어 읽기'], ['4:50', '밑줄 그은 문장\n묻고 답하기'], ['5:20', '남은 질문을\n공책에 적기']];
function steps(a) {
  const s = sheet(a), H = s.H, alt = '올리브색 계단 위에 차례로 놓인 찻잔, 책 세 권, 감 두 개, 붓을 꽂은 통', title = '한 번 모이면\n90분';
  // 세로로 긴 장: 위쪽 벽까지 이어진 그림. y 는 가로 그림의 위 끝이 올 자리, end 는 여기까지만 보인다(그림의 아래 4 는 바탕색으로 풀린다)
  const wall = (y, end) => { const up = 44.125, all = 104.375, top = Math.max(0, y - up); if (top) s.rect(-1, -1, 102, top + 2, '#524F31'); s.photo('still-tall-stairs', -0.4, top - 0.4, 100.8, end - top + (end < H ? 0.4 : 0.8), { at: [0.5, ((top + end) / 2 - y + up) / all], alt }); };
  if (a > 0.9) {
    // 발표 화면은 그림이 꼭 차고, A4 가로는 그림을 위에 붙여 아래로 계단이 이어지게, 정사각형은 아래에 붙인다
    const high = s.mode === 'wide' && H > 60, y = high ? 0 : H - 56.25, tops = [36.1, 29.9, 23.8, 17.7];
    if (high) s.photo('still-stairs', 0, 56, 100, H - 55.4, { at: [0.5, 1], fy: true, alt: '아래로 이어지는 계단 앞면' });
    if (s.mode === 'wide') s.photo('still-stairs', 0, y, 100, 56.25, { alt }); else wall(y, H);
    s.text(title, L1, s.pick(5, 6.5), 60, s.pick(7.4, 11), { font: SERIF, color: CREAM, lh: 1.2 });
    STEPS.forEach(([time, what], i) => {
      const x = [L1, L2, L3, L4 + 1.9][i], end = s.text(time, x, y + tops[i] + 2.2, 18, high ? 6.6 : 5.6, { font: SERIF, color: '#F3C98A', lh: 1.15 });
      s.text(what, x, end + 0.6, i === 3 ? 18.4 : 19.5, high ? 3.1 : 2.8, { color: CREAM, lh: 1.42 });
    });
    return s.items;
  }
  const short = a > 0.75, top = s.pick(0, short ? 21 : 32, 44), tall = top + 56.25, size = s.pick(0, 3.8, 4.8), big = s.pick(0, 7.4, 9.6), low = s.pick(0, 4, 10), row = (H - tall - low - s.pick(0, 4, 7)) / 4;
  wall(top, tall + 4);
  s.text(short ? title.replace('\n', ' ') : title, L1, s.pick(0, 6, 12), 88, s.pick(0, short ? 9.6 : 10.6, 13), { font: SERIF, color: CREAM, lh: 1.2 });
  STEPS.forEach(([time, what], i) => {
    const y = tall + s.pick(0, 4, 7) + row * i;
    s.text(time, L1, y, 30, big, { font: SERIF, color: '#F3C98A', lh: 1.15 });
    s.text(what.replace('\n', ' '), s.pick(0, L2 + 6, L2 + 6), y + big * 0.575 - size * 0.7, 58, size, { color: CREAM, lh: 1.4 });
  });
  return s.items;
}

// 6. 숫자: 주전자가 큰 숫자 앞에 선다
const ASKED = { kind: 'bar', labels: ['4월', '5월', '6월', '7월'], series: [{ name: '질문', values: [41, 47, 62, 64] }], colors: [DEEP], color: INK, unit: '개' };
function numbers(a) {
  const s = sheet(a), H = s.H, alt = '둥근 열매가 달린 마른 줄기를 꽂은 올리브색 주전자', lead = s.pick('열네 번\n모이는 동안\n공책에 적은\n질문의 수', '열네 번 모이는 동안\n공책에 적은 질문의 수');
  if (s.mode === 'wide') {
    const high = H > 60, w = high ? 50 : 48;
    s.text('214', L1 - 1.4, high ? 1.6 : -0.6, 60, 29, { font: SERIF, color: DEEP, lh: 1, fit: false });
    s.text(lead, L3 + 0.4, high ? 8 : 5.6, 15, 2.8, { color: INK, lh: 1.45 });
    s.cutout('still-jug', high ? 53 : 55, H - w * 1.3333 + (high ? 2.6 : 7.4), w, { alt });
    s.chart(L1 - 2, high ? 33 : 26.4, 57, H - (high ? 36.4 : 28.6), ASKED);
    return s.items;
  }
  const one = a > 0.9, five = a > 0.75, small = s.pick(0, 3.4, 4.6), w = s.pick(0, one ? 60 : five ? 68 : 72, 88), top = s.pick(0, one ? 1 : 2, 9), tall = w * 1.3333, big = 30;
  // 숫자, 말, 차트는 왼쪽에 차례로 서고 주전자는 오른쪽 아래에 선다
  s.text('214', L1 - 2, top, 94, big, { font: SERIF, color: DEEP, lh: 1, fit: false });
  s.cutout('still-jug', s.pick(0, one ? 46 : five ? 42.5 : 41, 20), s.pick(0, H - tall + 3, 49), w, { alt });
  s.text(lead, L1, top + big + s.pick(0, 1.4, 3), s.pick(0, 44, 52), small, { color: INK, lh: 1.45 });
  if (s.mode === 'tall') { s.rect(-1, H - 46, 102, 47, BAND); s.chart(L1 - 2, H - 43, 92, 34, ASKED); } else { const y = top + big + small * 2.9 + (one ? 3.4 : 7); s.chart(L1 - 2, y, one ? 56 : 53, H - y - 5, ASKED); }
  return s.items;
}

// 7. 2학기 차례: 표지의 가지가 오른쪽 끝에서 다시 들어온다
const TERM = [
  ['달', '읽을 책', '지은이', '모이는 목요일'],
  ['9월', '동물농장', '조지 오웰', '2, 9, 23, 30일'],
  ['10월', '백범일지', '김구', '7, 14, 21, 28일'],
  ['11월', '노인과 바다', '헤밍웨이', '4, 11, 25일'],
  ['12월', '안네의 일기', '안네 프랑크', '2, 9, 16일'],
];
function term(a) {
  const s = sheet(a), H = s.H, alt = '오른쪽에서 뻗어 나온 감 가지', title = '2학기에 읽을\n책 네 권', looks = {};
  TERM.forEach((line, r) => line.forEach((_, c) => { looks[`${r}:${c}`] = r ? { color: INK, ...(c === 1 ? { bold: true } : {}) } : { color: CLAY, bt: 0 }; Object.assign(looks[`${r}:${c}`], { bl: 0, br: 0 }); }));
  const list = { cols: [1.25, 2.15, 1.95, 2.75], align: 'l', looks, lc: '#C9AE8E', line: 0.14 };
  // 그림에서 가지만 남는 자리(항아리 위쪽)를 오른쪽 끝에 붙여, 가지가 장 밖에서 들어오게 한다
  const bough = (w, y) => { const h = (w * 0.355) / 0.39 / plateRatio('still-branch'); s.photo('still-branch', 100 - w, y, w, h, { at: [0.465, 0.2375], zoom: 1 / 0.39, deco: 'cut', alt }); return y + h; };
  if (s.mode === 'wide') {
    bough(48, 0);
    s.text(title, L1, 5, 44, 7.6, { font: SERIF, color: INK, lh: 1.2 });
    s.table(TERM, L1 - 1, H > 60 ? H - 40 : H - 31.8, 90, H > 60 ? 36 : 27.6, { ...list, size: H > 60 ? 3 : 2.8 });
    return s.items;
  }
  const y = s.pick(0, a > 0.9 ? 55 : a > 0.75 ? 68 : 80, 96);
  bough(s.pick(0, a > 0.9 ? 70 : 88, 96), s.pick(0, a > 0.9 ? 16 : a > 0.75 ? 20 : 28, 40));
  s.text(title, L1, s.pick(0, 6, 12), 60, s.pick(0, 9, 11), { font: SERIF, color: INK, lh: 1.2 });
  s.table(TERM, L1 - 1, y, 90, H - y - s.pick(0, 5, 14), { ...list, size: s.pick(0, 3.4, 3.6) });
  return s.items;
}

// 8. 마무리: 빛이 든 자리에 펼친 책과 빈 그릇
function closing(a) {
  const s = sheet(a), H = s.H, alt = '아치 창으로 든 저녁 빛 속에 펼친 책과 빈 그릇', title = '빈자리가\n네 개 있습니다', how = '8월 27일 금요일까지\n도서관에서 신청하세요.', when = '첫 모임은 9월 2일\n목요일 오후 네 시입니다.';
  if (s.mode === 'wide') {
    s.photo('still-dusk', 0, 0, 100, H, { at: [0.56, 0.5], alt });
    s.text(title, L1 - 0.4, 5, 66, 9.6, { font: SERIF, color: CREAM, lh: 1.2 });
    s.text(how, L1, H - 5.4 - 2.9 * 6.7, 32, 2.9, { color: '#F3C98A', lh: 1.5 });
    s.text(when, L1, H - 5.4 - 2.9 * 3, 34, 2.9, { color: CREAM, lh: 1.5 });
    return s.items;
  }
  const ph = s.pick(0, a > 0.9 ? 82 : a > 0.75 ? 96 : 108, 124), small = s.pick(0, 3.4, 4.6);
  tallLayer(s, 'still-tall-dusk', { ph, x0: Math.min(1 - 100 / (ph * 1.7778), s.pick(0, 0.42, 0.47)), alt });
  s.text(title, L1 - 0.4, s.pick(0, 6, 13), 90, s.pick(0, a > 0.9 ? 12 : 13, 14), { font: SERIF, color: CREAM, lh: 1.2 });
  const y = s.pick(0, a > 0.9 ? 38 : 42, 54);
  s.text(how, L1, y, 44, small, { color: '#F3C98A', lh: 1.5 });
  s.text(when, L1, y + small * 3.8, 44, small, { color: CREAM, lh: 1.5 });
  return s.items;
}

export const STILL = family('still', '흙과 그릇', '잔잔한 이야기나 독서 모임을 소개할 때', [
  ['cover', '표지', SAND, cover],
  ['open', '여는 글', CREAM, opening],
  ['quote', '큰 한마디', '#3E180E', quote],
  ['books', '그릇 넷과 설명', CREAM, books],
  ['steps', '계단 순서', OLIVE, steps],
  ['number', '큰 숫자와 차트', APRICOT, numbers],
  ['term', '일정표', CREAM, term],
  ['end', '마무리', DUSK, closing],
]);
