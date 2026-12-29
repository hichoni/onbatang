// 첫 모임: 색칠한 나무 블록 마을. 초등학교 3월 학부모 설명회와 담임과의 만남(2027년 3월 18일 목요일).
// 세로 기준선 6 · 28.5 · 51 · 73.5 와 오른쪽 끝 94 를 여덟 쪽 내내 쓴다(신발장 칸의 이음매도 이 선에 맞춰 그렸다). 제목은 고운돋움, 작은 글은 본고딕.
import { sheet, deck, SOFT } from './kit.js';
import { plateRatio } from '../plates/index.js';

const MILK = '#F3EDE0', INK = '#1B2A52', MUSTARD = '#E2A829', SKY = '#A8CFE8', WHITE = '#FBF6EA', NIGHT = '#131C42', LAMP = '#F6C75A';
const L1 = 6, L2 = 28.5, L3 = 51, L4 = 73.5;
const T = { font: SOFT, bold: true, lh: 1.2 };

/**
 * 그림 한 장을 높이 ph 로 놓았다고 보고, 왼쪽 끝이 그림의 x0(0~1)일 때 top 과 end 사이에 보이는 만큼만 잘라 가득 깐다.
 * 같은 값으로 두 그림(장면과 오려 낸 앞쪽)을 부르면 꼭 겹친다.
 */
const layer = (s, id, { y = 0, ph, x0 = 0, top = Math.max(0, y), end = Math.min(s.H, y + ph), ...more }) => {
  const own = plateRatio(id), tall = end - top, ww = Math.min(1, 100 / (ph * own)), ch = tall / ph;
  s.photo(id, 0, top, 100, tall, { at: [x0 + ww / 2, (top - y) / ph + ch / 2], zoom: 100 / tall < own ? 1 / ch : 1 / ww, ...more });
};

// 1. 표지: 블록 마을의 나무와 시계탑이 제목 앞에 선다
function cover(a) {
  const s = sheet(a), H = s.H, view = '아침 햇살을 받는 나무 블록 학교와 집, 통학 버스', front = '나무 블록 학교와 집, 나무들';
  const what = '2027학년도 학부모 설명회\n담임 선생님과의 만남', when = '3월 18일 목요일 오후 2시\n아침들초등학교 강당';
  if (s.mode === 'wide') {
    const place = { y: H - 56.25, ph: 56.25 };
    layer(s, 'parents-cover', { ...place, alt: view });
    s.text('첫 모임', L1 - 1.4, H > 60 ? 7 : 0.4, 92, 21.4, { ...T, color: INK, lh: 1.1, fit: false });
    layer(s, 'parents-town', { ...place, deco: 'cut', alt: front });
    s.text(what, L1, H - 10.8, 42, 2.9, { color: INK, lh: 1.36 });
    s.text(when, L3, H - 10.8, 38, 2.9, { color: INK, lh: 1.36 });
    return s.items;
  }
  const one = a > 0.9, five = a > 0.75, small = s.pick(0, one ? 3.1 : 3.4, 4.5), ph = s.pick(0, one ? 66 : five ? 82 : 98, 116), tall = s.mode === 'tall', foot = small * (tall ? 6.4 : 2.84) + s.pick(0, 5, 12);
  const place = { y: H - foot - ph * 0.9, ph, x0: s.pick(0, one ? 0.148 : five ? 0.31 : 0.4, 0.49) }, size = one ? 26 : 29;
  layer(s, 'parents-cover', { ...place, alt: view });
  s.text('첫 모임', L1 - 1.4, s.pick(0, one ? 5 : five ? 9 : 14, 15), 96, size, { ...T, color: INK, lh: 1.12, fit: false });
  layer(s, 'parents-town', { ...place, deco: 'cut', alt: front });
  s.text(what, L1, H - foot, tall ? 80 : one ? 45 : 49, small, { color: INK, lh: 1.42 });
  s.text(when, tall ? L1 : one ? L3 : 57, H - foot + (tall ? small * 3.5 : 0), tall ? 80 : 40, small, { color: INK, lh: 1.42 });
  return s.items;
}

// 2. 인사와 학교가 바라는 아이: 아침 창가의 새싹
const HELLO = '학부모님, 반갑습니다.\n올해 576명 모두를\n이런 아이로 키우겠습니다.', HELLO2 = '학부모님, 반갑습니다. 올해 576명 모두를\n이런 아이로 키우겠습니다.';
const WISH = '끝까지 해 보는 아이\n친구를 살피는 아이\n궁금하면 묻는 아이';
function hello(a) {
  const s = sheet(a), H = s.H, alt = '아침 햇빛이 드는 창가에 놓인 새싹 화분 셋', title = '아침마다\n오고 싶은 학교';
  if (s.mode === 'wide') {
    const high = H > 60, ph = high ? H : 56.25;
    layer(s, 'parents-window', { ph, x0: high ? 0.2 : 0, alt });
    s.text(title, L1 - 0.3, high ? 4.6 : 3.4, 56, high ? 8 : 8.2, { ...T, color: INK });
    const wish = high ? 4 : 3.8, y = H - (high ? 5 : 3.8) - wish * 1.4 * 3;
    s.text(HELLO2, L1, y - (high ? 4 : 2) - 3 * 1.45 * 2, 58, 3, { color: INK, lh: 1.45 });
    s.text(WISH, L1, y, 46, wish, { bold: true, color: INK, lh: 1.4 });
    return s.items;
  }
  const one = a > 0.9, small = s.pick(0, one ? 3.3 : 3.7, 4.7), big = s.pick(0, one ? 10 : 11.6, 13), low = s.pick(0, 6, 14), ph = s.pick(0, one ? 62 : a > 0.75 ? 76 : 86, 91);
  layer(s, 'parents-window', { ph, x0: 1 - 100 / (ph * 1.7778), alt });
  if (s.mode === 'tall') {
    // 휴대폰 모양: 인사 아래에 바라는 아이를 크게 놓는다
    const wish = 6, y = H - low - wish * 1.4 * 3;
    s.text(title, L1 - 0.3, y - 4 - 4.6 * 1.45 * 2 - big * 2.4 - 3, 88, big, { ...T, color: INK });
    s.text(HELLO2, L1, y - 4 - 4.6 * 1.45 * 2, 89, 4.6, { color: INK, lh: 1.45 });
    s.text(WISH, L1, y, 88, wish, { bold: true, color: INK, lh: 1.4 });
    return s.items;
  }
  const y = H - low - small * 1.5 * 3;
  s.text(title, L1 - 0.3, y - big * 2.4 - s.pick(0, 3, 6), 88, big, { ...T, color: INK });
  s.text(HELLO, L1, y, 46, small, { color: INK, lh: 1.5 });
  s.text(WISH, L3 + 2, y, 41, small, { bold: true, color: INK, lh: 1.5 });
  return s.items;
}

// 3. 하루 일과: 신발장 칸마다 한 때씩. 글은 아래 칸의 문에 놓인다
const DAY = [['8:40', '등교', '실내화 신고\n아침 책 읽기'], ['9:00', '오전 수업', '1교시~4교시\n놀이 시간 20분'], ['12:20', '점심', '쉬는 시간까지\n모두 50분'], ['2:40', '하교', '5교시 하는 날은\n1시 50분']];
function day(a) {
  const s = sheet(a), H = s.H, alt = '실내화, 책, 우유와 귤, 책가방이 한 칸씩 든 나무 신발장', title = '아이들의 하루';
  if (s.mode === 'wide') {
    const y = H - 56.25;
    layer(s, 'parents-cabinet', { y, ph: 56.25, alt });
    s.text(title, L1 - 0.2, H > 60 ? 6 : 2.4, 60, H > 60 ? 9 : 5.8, { ...T, color: INK });
    DAY.forEach(([time, what, more], i) => { const x = [L1, L2, L3, L4][i]; s.text(time, x, y + 34.4, 17, 5.8, { ...T, color: INK, lh: 1.15 }); s.text(what, x, y + 41.8, 18, 3.1, { bold: true, color: INK }); s.text(more, x, y + 46.1, 21.8, 2.8, { color: INK, lh: 1.42 }); });
    return s.items;
  }
  // 세로로 긴 장: 칸 넷을 위아래로 쌓은 신발장. 왼쪽 끝에 붙고 아래로 이어진다
  const tall = s.mode === 'tall', one = a > 0.9, top = s.pick(0, one ? 17 : 24, 37), w = s.pick(0, one ? 27 : L2 + 3, 41), row = (H - top) / 4, time = s.pick(0, one ? 7.6 : 9, 9.8), small = s.pick(0, one ? 3.2 : 3.7, 4.4), x = w + 5, ch = 0.4 / ((w + 1) / row), names = ['실내화', '책', '우유와 귤', '책가방'];
  s.text(title, L1 - 0.3, s.pick(0, one ? 3.6 : 6, 16), 88, s.pick(0, one ? 8.8 : 11, 13), { ...T, color: INK });
  // 칸 하나는 그림 너비의 0.225. 칸의 바닥판이 줄마다 아래 끝에 오게 자른다
  DAY.forEach(([t, what, more], i) => {
    const y = top + row * i, high = small * 1.35 + small * 2.84 + (tall ? time * 1.15 : 0), at = y + (row - high) * (tall ? 0.36 : 0.5), tx = tall ? x : x + time * 3.05;
    s.photo('parents-cabinet', -1, y, w + 1, row + 0.1, { at: [0.15 + 0.225 * i, 0.589 - ch / 2], zoom: 1 / ch, alt: `신발장 칸에 든 ${names[i]}` });
    s.text(t, x, tall ? at : at + (high - time * 1.15) / 2, 40, time, { ...T, color: INK, lh: 1.15 });
    s.text(what, tx, at + (tall ? time * 1.15 : 0), 98 - tx, small, { bold: true, color: INK });
    s.text(more, tx, at + (tall ? time * 1.15 : 0) + small * 1.35, 98 - tx, small, { color: INK, lh: 1.42 });
  });
  return s.items;
}

// 4. 한 해 일정: 표의 윗줄에 마을이 한 줄로 선다
const YEAR = [['4월 5일~9일', '1학기 상담 주간', '3월 26일 금요일까지 신청'], ['5월 7일 금요일', '봄 운동회', '오전 9시, 운동장'], ['7월 21일 수요일', '여름방학 시작', '첫 번째 통지표'], ['10월 18일~22일', '2학기 상담 주간', '10월 8일 금요일까지 신청'], ['11월 5일 금요일', '배움 발표회', '오후 2시, 강당'], ['1월 5일 수요일', '종업식과 졸업식', '두 번째 통지표']];
function year(a) {
  const s = sheet(a), H = s.H, alt = '한 줄로 선 나무 블록 집과 나무, 버스', title = '달력에\n적어 둘 날', looks = {};
  YEAR.forEach((line, r) => line.forEach((_, c) => { looks[`${r}:${c}`] = { color: INK, bl: 0, br: 0, ...(c === 1 ? { bold: true } : {}), ...(r ? {} : { bt: 0 }), ...(r === YEAR.length - 1 ? { bb: 0 } : {}) }; }));
  const list = { align: 'l', looks, lc: INK, line: 0.1 };
  if (s.mode === 'wide') {
    const y = H > 60 ? 27 : 19.4, w = 60, size = H > 60 ? 3.1 : 2.8;
    s.text(title, L1 - 0.2, y - 16.6, 36, 7, { ...T, color: INK, lh: 1.16 });
    s.cutout('parents-row', 101 - w, y - w / plateRatio('parents-row'), w, { alt });
    s.rect(L1 - 1.4, y - 0.1, 97, 0.42, INK);
    s.table(YEAR, L1 - 1.4, y + 0.7, 95.4, Math.min(H - y - 4, size * 1.98 * YEAR.length), { cols: [2.25, 2.25, 2.9], size, ...list });
    return s.items;
  }
  const one = a > 0.9, w = s.pick(0, 90, 128), y = s.pick(0, one ? 43 : a > 0.75 ? 55 : 64, 86), big = s.pick(0, one ? 9 : 11, 13);
  s.text(title.replace('\n', one ? ' ' : '\n'), L1 - 0.3, s.pick(0, 6, 16), 88, big, { ...T, color: INK });
  s.cutout('parents-row', s.pick(0, 11, 5), y - w / plateRatio('parents-row'), w, { alt });
  s.rect(L1, y - 0.1, 95, 0.5, INK);
  const lines = YEAR.map(([when, what, more]) => (s.mode === 'tall' ? [when, what] : [when, what, more.replace(' 금요일까지', '까지')]));
  s.table(lines, L1 - 1, y + 1, 90, H - y - s.pick(0, 5, 14), { cols: s.mode === 'tall' ? [1, 1.05] : [2.85, 2.75, 3.4], size: s.pick(0, 3.5, 4.6), ...list });
  return s.items;
}

// 5. 평가와 소통: 실 전화기의 실이 글과 차트 사이를 가로지른다
const TALKS = { kind: 'bar', labels: ['화상으로', '전화로', '학교에서'], series: [{ name: '상담', values: [61, 287, 412] }], colors: [MUSTARD], color: WHITE, unit: '번' };
const GRADE = '평가는 수업 시간에 합니다.\n통지표는 7월과 1월에 드립니다.\n급한 일은 바로 전화드립니다.';
function talk(a) {
  const s = sheet(a), H = s.H, alt = '흰 실로 이어진 겨자색 종이컵과 하늘색 종이컵', title = '학교와 집이\n자주 이야기합니다', asked = '지난해 상담\n760번';
  if (s.mode === 'wide') {
    const ph = 100 / plateRatio('parents-cups');
    layer(s, 'parents-cups', { y: (H - ph) / 2 + 0.8, ph, deco: 'cut', alt });
    s.text(title, L1 - 0.2, 3.6, 66, 7.8, { ...T, color: WHITE });
    s.text(GRADE, L1, 23.4, 44, 2.9, { color: WHITE, lh: 1.48 });
    // 차트의 빈 왼쪽 위에 놓는 글이다. 차트보다 나중에 놓아야 눌렀을 때 글이 골라진다
    s.chart(L3 - 4, H - 28, 49, 26, TALKS);
    s.text(asked, L3 - 0.3, H - 20.9, 17, 2.9, { bold: true, color: LAMP, lh: 1.32 });
    return s.items;
  }
  const one = a > 0.9, small = s.pick(0, one ? 3.2 : 3.7, 4.6), big = s.pick(0, one ? 9 : 10.4, 11.4), top = s.pick(0, 6, 16), w = s.pick(0, one ? 112 : 122, 134), cy = s.pick(0, one ? 26 : a > 0.75 ? 34 : 42, 56);
  s.cutout('parents-cups', (100 - w) / 2, cy - w / 16, w, { alt });
  s.text(title, L1 - 0.3, top, 90, big, { ...T, color: WHITE });
  s.text(GRADE, L1, top + big * 2.4 + s.pick(0, 2, 5), 72, small, { color: WHITE, lh: 1.5 });
  const ch = s.pick(0, one ? 32 : 38, 48), cx = s.pick(0, one ? 41 : 34, 22);
  s.chart(cx, H - ch - s.pick(0, 3, 12), 97 - cx, ch, TALKS);
  s.text(asked, cx + 2.6, H - ch * 0.72 - s.pick(0, 4, 13), s.pick(0, 22, 30), small, { bold: true, color: LAMP, lh: 1.35 });
  return s.items;
}

// 6. 함께하기: 부모님이 고르는 쪽
const JOIN = [['등굣길 안전 지킴이', '한 달에 한 번 30분'], ['책 읽어 주는 아침', '목요일 아침 20분'], ['학교 텃밭 돌보기', '둘째 토요일 오전'], ['배움 발표회 준비', '11월 첫째 주 오후']], BY = '3월 26일 금요일까지 담임 선생님께 알려 주세요.';
function join(a) {
  const s = sheet(a), H = s.H, alt = '나무 우산꽂이에 꽂힌 겨자색, 남색, 흰색 우산', title = '함께하실 일을\n골라 주세요';
  const pick4 = (x, y, step, name, small) => JOIN.forEach(([what, when], i) => { const at = y + i * step, b = name * 1.12; s.rect(x, at + name * 0.12, b, b, WHITE, { r: 14, line: 0.32, lc: INK }); s.text(what, x + b + name * 0.6, at, 88 - x - b, name, { bold: true, color: INK, lh: 1.35 }); s.text(when, x + b + name * 0.6, at + name * 1.4, 88 - x - b, small, { color: INK }); });
  if (s.mode === 'wide') {
    s.cutout('parents-umbrella', 53, H > 60 ? 3 : 0, 50, { alt });
    s.text(title, L1 - 0.2, 4.4, 56, 7.8, { ...T, color: INK });
    JOIN.forEach(([what, when], i) => { const y = (H > 60 ? 31 : 24.9) + i * (H > 60 ? 7.2 : 5.3); s.rect(L1, y + 0.3, 3.3, 3.3, WHITE, { r: 14, line: 0.32, lc: INK }); s.text(what, L1 + 5, y, 29, 3, { bold: true, color: INK }); s.text(when, 39.8, y + 0.1, 26, 2.8, { color: INK }); });
    s.text(BY, L1, H - 5 - 2.8 * 1.3, 66, 2.8, { color: INK });
    return s.items;
  }
  const one = a > 0.9, name = s.pick(0, one ? 3.6 : 4.2, 5.4), small = s.pick(0, one ? 3 : 3.4, 4.3), top = s.pick(0, 6, 16), big = s.pick(0, one ? 9.4 : 11, 12.6), y = top + big * 2.4 + s.pick(0, 4, 8), w = s.pick(0, one ? 58 : a > 0.75 ? 56 : 61, 54), by = BY.replace('까지 ', '까지\n');
  s.cutout('parents-umbrella', s.pick(0, one ? 50 : 102 - w, 50), one ? 22 : H - w / 0.75 - s.pick(0, 2, 4), w, { alt });
  s.text(title, L1 - 0.3, top, 90, big, { ...T, color: INK });
  pick4(L1, y, name * s.pick(0, one ? 3.7 : a > 0.75 ? 3.7 : 4.2, 3.4), name, small);
  s.text(by, L1, H - s.pick(0, 5, 14) - small * 2.84, s.pick(0, 48, 56), small, { color: INK, lh: 1.42 });
  return s.items;
}

// 7. 자주 묻는 질문: 걸이에 걸린 실내화 주머니. 사진 칸과 겨자색 바탕이 맞닿는다
const ASK = [['실내화는 어떤 것이 좋나요?', '뒤가 막히고 미끄럽지 않으면\n됩니다. 색은 상관없습니다.'], ['아파서 못 가는 날은요?', '아침 9시 전에 담임 선생님이나\n교무실로 전화해 주세요.'], ['학교에서 약을 먹어야 해요.', '약 이름과 먹는 시간을 적어\n담임 선생님께 보내 주세요.']];
function ask(a) {
  const s = sheet(a), H = s.H, alt = '나무 걸이에 걸린 겨자색 주머니와 하늘색 실내화 주머니', title = '자주 묻는 질문';
  if (s.mode === 'wide') {
    const high = H > 60, step = high ? 17 : 13.9, q1 = high ? 3.4 : 3.1, r1 = high ? 3.1 : 2.9;
    s.photo('parents-bag', 0, 0, 45, H, { at: [high ? 0.62 : 0.5, 0.45], alt });
    s.text(title, L3 - 0.2, high ? 5 : 2.4, 45, 7, { ...T, color: INK });
    ASK.forEach(([q, r], i) => { const y = H - (high ? 5 : 3.4) - q1 * 1.3 - r1 * 2.76 - (2 - i) * step; s.text(q, L3, y, 45, q1, { bold: true, color: INK }); s.text(r, L3, y + q1 * 1.3, 46, r1, { color: INK, lh: 1.38 }); });
    return s.items;
  }
  const tall = s.mode === 'tall', one = a > 0.9, big = s.pick(0, one ? 11.4 : 13, 15), ph = s.pick(0, one ? 54 : a > 0.75 ? 72 : 84, 80), x = s.pick(0, L3 - 6, L3 - 10), q1 = s.pick(0, one ? 3.8 : 4.3, 5.2), r1 = s.pick(0, 3.4, 4.6), y0 = ph + s.pick(0, one ? 5 : 6, 9), row = (H - y0 - s.pick(0, 2, 10)) / 3;
  s.photo('parents-bag', x, 0, 100 - x, ph, { at: [0.55, one ? 0.47 : 0.42], alt });
  s.text('자주\n묻는\n질문', L1 - 0.4, s.pick(0, 4, 15), x - 8, big, { ...T, color: INK, lh: 1.16 });
  // 답은 한 줄로 길게, 휴대폰 모양에서만 두 줄로
  ASK.forEach(([q, r], i) => { const y = y0 + row * i; s.text(q, L1, y, 88, q1, { bold: true, color: INK }); s.text(tall ? r : r.replace('\n', ' '), L1, y + q1 * 1.42, 89, r1, { color: INK, lh: 1.42 }); });
  return s.items;
}

// 8. 마무리와 연락 방법: 저녁, 창에 불이 켜진 학교
const CALL = [['교무실', '000-000-0000'], ['보건실', '000-000-0000'], ['방과후학교', '000-000-0000']];
function closing(a) {
  const s = sheet(a), H = s.H, alt = '저녁 어스름에 창마다 불이 켜진 나무 블록 학교', title = '궁금한 점은\n전화 주세요', bye = '오늘 와 주셔서 고맙습니다.\n이제 각 반 교실로 가 주세요.';
  const calls = (x, y, size, step, gap) => CALL.forEach(([who, tel], i) => { s.text(who, x, y + i * step, gap, size, { color: WHITE }); s.text(tel, x + gap, y + i * step, 60, size, { bold: true, color: LAMP }); });
  if (s.mode === 'wide') {
    layer(s, 'parents-night', { y: H - 56.25, ph: 56.25, alt });
    s.text(title, L1 - 0.3, 4.6, 60, 8.6, { ...T, color: WHITE });
    calls(L1, 27, 2.9, 4.5, 15.2);
    s.text(bye, L1, H - 5 - 2.9 * 2.9, 42, 2.9, { color: WHITE, lh: 1.45 });
    return s.items;
  }
  const one = a > 0.9, small = s.pick(0, one ? 3.2 : 3.6, 4.4), size = s.pick(0, one ? 3.8 : 4.4, 5.4), big = s.pick(0, one ? 10 : 12, 13.4), top = s.pick(0, 6, 16), ph = s.pick(0, one ? 60 : a > 0.75 ? 78 : 86, 90), y = top + big * 2.4 + s.pick(0, 3, 6);
  layer(s, 'parents-night', { y: H - ph, ph, x0: Math.min(1 - 100 / (ph * 1.7778), s.pick(0, 0.3, 0.42)), alt });
  s.text(title, L1 - 0.3, top, 90, big, { ...T, color: WHITE });
  calls(L1, y, size, size * 1.55, size * 5.6);
  s.text(bye, L1, y + size * 1.55 * 3 + small, 70, small, { color: WHITE, lh: 1.45 });
  return s.items;
}

export const PARENTS = deck('parents', '첫 모임', '행사·연수', '3월 학부모 설명회에서 학교를 소개할 때', '학부모 설명회 학부모총회 교육과정 담임 상담 새학기 신입생 3월', [
  ['cover', '표지', MILK, cover],
  ['hello', '인사와 바라는 아이', SKY, hello],
  ['day', '신발장 하루 일과', MILK, day],
  ['year', '한 해 일정표', MUSTARD, year],
  ['talk', '평가와 소통', NIGHT, talk],
  ['join', '함께할 일 고르기', SKY, join],
  ['ask', '자주 묻는 질문', MUSTARD, ask],
  ['end', '마무리와 연락 방법', NIGHT, closing],
]);
