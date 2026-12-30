// 마지막 종례: 초등학교 6학년 2반의 졸업 발표와 졸업식(2028년 1월 7일 금요일). 빈 교실의 저녁 볕과 종이비행기가 여덟 쪽을 잇는다.
// 그림은 tools/plates/farewell.mjs 가 그린다. 세로 기준선 6 · 21 · 36 · 51 · 66 · 81(열다섯씩)을 여덟 쪽 내내 쓴다.
// 숫자는 서로 맞는다: 스물네 명, 수업일 190일(급식 188번), 190일씩 여섯 해면 1,140번의 아침. 고칠 때에는 함께 고친다.
import { sheet, deck, SOFT } from './kit.js';

const PLUM = '#3A1440', INK = '#280A2D', WINE = '#331236', LILAC = '#D8C9EA', VIOLET = '#694A97', PEACH = '#F7D1B4', CREAM = '#FFF4E8', GLOW = '#FFC39A', SHEET = '#C6B0E0', DUSKY = '#C8A5C5', APRICOT = '#F8BB95';
// PEACH 와 DUSKY 는 의자 그림의 아래와 위, APRICOT 은 졸업장 그림의 위 끝 색이다: 그림과 바탕의 이음매가 보이지 않는다.
const L1 = 6, L2 = 21, L3 = 36, L4 = 51, L5 = 66, L6 = 81, R = 94;
const big = (color, more = {}) => ({ font: SOFT, color, lh: 1.16, ...more });
const small = (color, more = {}) => ({ color, lh: 1.5, ...more });
const PLANE = '줄 공책 종이로 접은 비행기';

// 1. 표지: 책상에서 떠오른 비행기가 제목 앞을 지나간다
function cover(a) {
  const s = sheet(a), H = s.H, alt = '저녁 볕이 드는 빈 교실, 책상 하나와 의자 하나', planes = '책상에서 떠오르는 종이비행기 넷';
  const who = '너른들초등학교\n6학년 2반', what = '졸업 발표\n2028년 1월 7일 금요일';
  if (s.mode === 'wide') {
    const at = { at: [0.5, 0.5] };
    s.photo('farewell-cover', 0, 0, 100, H, { ...at, alt });
    s.text('마지막\n종례', L1 - 1, H > 60 ? 7 : 2.4, 62, H > 60 ? 20.4 : 18.8, big(PLUM, { lh: 1.08 }));
    s.photo('farewell-planes', 0, 0, 100, H, { ...at, deco: 'cut', alt: planes });
    s.text(who, L1, H - 11.2, 22, 2.9, small(INK, { lh: 1.42 }));
    s.text(what, L2 + 6, H - 11.2, 34, 2.9, small(INK, { lh: 1.42 }));
    return s.items;
  }
  // 세로로 긴 것: 큰 비행기부터 글자 앞에 오려 놓는다(두 그림이 꼭 겹치게 같은 값으로 자른다)
  const cx = s.pick(0, a > 0.9 ? 0.55 : 0.56, 0.57), from = H * 0.3, low = s.pick(0, 5, 12), tiny = s.pick(0, 3.3, 4.4);
  s.photo('farewell-cover', 0, 0, 100, H, { at: [cx, 0.5], alt });
  s.text('마지막\n종례', L1 - 1, s.pick(0, 3.6, 12), 92, s.pick(0, a > 0.9 ? 17.2 : a > 0.75 ? 21.4 : 23.8, 27), big(PLUM, { lh: 1.08 }));
  s.photo('farewell-planes', 0, from, 100, H - from, { at: [cx, 0.65], zoom: 1 / 0.7, deco: 'cut', alt: planes });
  s.text(what, L1, H - low - tiny * 2.84, 48, tiny, small(INK, { lh: 1.42 }));
  s.text(who, L1, H - low - tiny * 6.1, 48, tiny, small(INK, { lh: 1.42 }));
  return s.items;
}

// 2. 여섯 해: 의자가 커지면서 글도 한 칸씩 올라간다
const YEARS = [
  ['1학년', '마스크 쓴\n입학식'],
  ['2학년', '처음으로\n다 본 얼굴'],
  ['3학년', '복도까지\n리코더 소리'],
  ['4학년', '줄다리기\n이긴 날'],
  ['5학년', '야영장에서\n별 보던 밤'],
  ['6학년', '맨 뒷자리\n창가 책상'],
];
function years(a) {
  const s = sheet(a), H = s.H, alt = '왼쪽에서 오른쪽으로 갈수록 커지는 교실 의자 여섯', title = '의자가 커지는 동안';
  if (s.mode === 'wide') {
    const high = H > 60;
    if (high) s.rect(-1, -1, 102, H - 55, DUSKY);
    s.photo('farewell-chairs', 0, high ? H - 56.25 : 0, 100, high ? 56.25 : H, { at: [0.507, 0.52], zoom: 1.056, alt });
    s.text(title, L1 - 0.4, high ? 6 : 4.4, 62, 7.4, big(PLUM));
    YEARS.forEach(([year, what], i) => {
      const x = [L1, L2, L3, L4, L5, L6][i], y = H - 56.25 + 21 - i * 1.8, end = s.text(year, x, y, 14, 3.6, big(PLUM));
      s.text(what, x, end + 0.2, 14.6, 2.9, small(PLUM, { lh: 1.36, fit: false }));
    });
    return s.items;
  }
  // 정사각형과 긴 것: 그림의 위아래 끝 색을 바탕으로 이어 놓고, 글은 의자 아래에 셋씩 두 줄
  const one = a > 0.9, page = !one && a < 0.75, top = s.pick(0, one ? 12 : page ? 20 : 17, 30), pic = s.pick(0, one ? 48 : page ? 62 : 56.25, 62), y0 = top + pic + s.pick(0, page ? 3 : 0.6, 4), row = (H - y0 - s.pick(0, page ? 5 : 3, 10)) / 2, name = s.pick(0, one ? 4.4 : page ? 6 : 5.4, 6.4), tiny = s.pick(0, one ? 3.2 : page ? 4 : 3.6, 4.4);
  s.rect(-1, -1, 102, top + 2, DUSKY);
  s.photo('farewell-chairs', 0, top, 100, pic, { at: [0.52, 1], alt });
  s.text(title, L1 - 0.4, s.pick(0, one ? 5 : 8, 15), 90, s.pick(0, 10, 10.4), big(PLUM));
  YEARS.forEach(([year, what], i) => { const x = [L1, L3 + 1, L5 + 2][i % 3], end = s.text(year, x, y0 + (i > 2 ? row : 0), 28, name, big(PLUM)); s.text(what, x, end + 0.4, 28, tiny, small(PLUM, { lh: 1.4 })); });
  return s.items;
}

// 3. 숫자로 본 우리 반
const COUNT = { kind: 'hbar', labels: ['급식 먹기', '운동장 체육', '책 읽어 주기', '생일 노래', '자리 바꾸기'], series: [{ name: '횟수', values: [188, 71, 46, 24, 10] }], colors: [GLOW], color: CREAM, unit: '번' };
function numbers(a) {
  const s = sheet(a), H = s.H, lead = '스물네 명이\n한 교실에서\n보낸 날', note = '그 사이에 센 것들';
  if (s.mode === 'wide') {
    const high = H > 60, size = high ? 30 : 28;
    s.text(lead, L1, 5.4, 30, 5, big(CREAM, { lh: 1.32 }));
    s.text('190일', L1 - 2.2, H - size * 1.036, 92, size, big(GLOW, { lh: 1, fit: false }));
    s.chart(L4 - 9, 2.2, R - L4 + 11, high ? 36 : 27.6, COUNT);
    s.cutout('farewell-one', 57, high ? 36 : 23.4, 50, { alt: PLANE });
    return s.items;
  }
  const tall = s.mode === 'tall', one = a > 0.9, tiny = s.pick(0, 3.4, 4.6), size = 30;
  s.text(lead, L1, s.pick(0, 6, 14), 44, s.pick(0, one ? 6 : 7, 8.4), big(CREAM, { lh: 1.3 }));
  s.cutout('farewell-one', s.pick(0, 42, 34), s.pick(0, one ? 2 : 8, 26), s.pick(0, 56, 64), { alt: PLANE });
  s.text('190일', L1 - 2.2, s.pick(0, one ? 29 : a > 0.75 ? 36 : 42, 64), 92, size, big(GLOW, { lh: 1, fit: false }));
  const y = s.pick(0, one ? 63 : a > 0.75 ? 75 : 84, 106);
  s.text(note, L1, y - tiny * 0.4, 60, tiny, small(CREAM));
  s.chart(L1 - 2, y + tiny * 1.4, 92, H - y - tiny * 1.4 - s.pick(0, 4, 14), COUNT);
  return s.items;
}

// 4. 사진 세 장: 선생님의 사진으로 바꿔 넣는 자리. 가로로 넓은 것은 왼쪽부터 날짜 차례로, 의자처럼 한 칸씩 커진다
const SHOTS = [['3월 2일 화요일', '처음 들어선 교실'], ['10월 19일 화요일', '볕이 들던 복도'], ['12월 30일 목요일', '비행기를 날린 오후']];
function photos(a) {
  const s = sheet(a), H = s.H, title = '남겨 둔 사진 세 장', alts = ['창가 책상 위에 놓인 종이비행기와 빈 책상들', '볕이 든 마룻바닥에 놓인 실내화 한 켤레', '볕이 든 마룻바닥에 내려앉은 종이비행기들'];
  const shot = (i, x, y, w, h, at = [[0.5, 0.55], [0.5, 0.52], [0.5, 0.5]][i]) => s.photo(['farewell-desks', 'farewell-shoes', 'farewell-floor'][i], x, y, w, h, { at, alt: alts[i] });
  const note = (i, x, y, w, size) => { const end = s.text(SHOTS[i][0], x, y, w, size, small(PLUM, { bold: true, lh: 1.4 })); s.text(SHOTS[i][1], x, end, w, size, small(PLUM, { lh: 1.4 })); };
  if (s.mode === 'wide') {
    const high = H > 60, t = 2.8 * 2.8, under = H - (high ? 6 : 4.4) - t, low = under - 1.6;
    [[L1, L3 - L1 - 3, high ? 37 : 27], [L3, L5 - L3 - 3, high ? 22 : 16.6], [L5, 100 - L5, 0]].forEach(([x, w, top], i) => { shot(i, x, top, w, low - top, [[0.68, 0.6], [0.5, 0.52], [0.52, 0.5]][i]); note(i, x, under, i === 2 ? 30 : w, 2.8); });
    s.text(title, L1 - 0.4, high ? 7 : 4.2, 58, 7.4, big(PLUM));
    return s.items;
  }
  const one = a > 0.9, tiny = s.pick(0, 3.2, 4), top = s.pick(0, one ? 17 : 22, 32), high = s.pick(0, one ? 27 : 0.31 * H, 0.27 * H), under = top + high + tiny * 2.8 + s.pick(0, one ? 4 : 5, 9), low = tiny * 2.8 + s.pick(0, 5, 14);
  s.text(title, L1 - 0.4, s.pick(0, one ? 4.6 : 6.4, 13), 88, s.pick(0, 9, 10), big(PLUM));
  shot(0, L2, top, 100 - L2, high); note(0, L2, top + high + 1.4, 60, tiny);
  shot(1, L1, under, 42, H - under - low); note(1, L1, H - low + 1.4, 42, tiny);
  shot(2, L4, under, 43, H - under - low); note(2, L4, H - low + 1.4, 43, tiny);
  return s.items;
}

// 5. 선생님의 편지
const LETTER = '3월에는 이름표를 보고 불렀는데\n이제는 발소리만 들어도 압니다.\n친구가 넘어지면 먼저 뛰어가던\n여러분 덕분에 많이 배웠습니다.\n중학교 교문 앞에서 떨리거든\n이 교실 창가를 떠올리세요.';
function letter(a) {
  const s = sheet(a), H = s.H, alt = '연보라 종이에 싸고 살구색 리본으로 묶은 말린 꽃다발', title = '스물네 명에게', by = '담임 윤서진';
  if (s.mode === 'wide') {
    s.photo('farewell-bouquet', 0, 0, 100, H, { at: [0.5, 0.5], alt });
    s.text(title, L1 - 0.4, 4.4, 56, 9.6, big(CREAM));
    s.text(LETTER, L1, H - 5 - 2.9 * 1.56 * 7.5, 43, 2.9, small(CREAM, { lh: 1.56 }));
    s.text(by, L1, H - 5 - 2.9 * 1.56, 30, 2.9, small(GLOW, { lh: 1.56 }));
    return s.items;
  }
  const one = a > 0.9, tiny = s.pick(0, one ? 3.2 : 3.8, 4.4), lh = 1.7, low = s.pick(0, 5, 13), textY = H - low - tiny * lh * 7.4, name = s.pick(0, one ? 9 : 10.6, 12), high = textY - name * 1.16 - s.pick(0, one ? 4.4 : 7.4, 11);
  s.photo('farewell-bouquet', 0, 0, 100, high, { at: [0.72, one ? 0.355 : 0.5], alt });
  s.text(title, L1 - 0.4, textY - name * 1.16 - s.pick(0, 1.4, 3), 88, name, big(CREAM));
  s.text(LETTER, L1, textY, 88, tiny, small(CREAM, { lh }));
  s.text(by, L1, H - low - tiny * lh, 50, tiny, small(GLOW, { lh }));
  return s.items;
}

// 6. 한마디 쓰기: 접었다 편 종이에 쓰고 다시 접어 날린다
const ASK = ['받는 친구', '고마웠던 일 하나', '미안했던 일 하나', '중학교에서 응원할 일'];
function write(a) {
  const s = sheet(a), H = s.H, alt = '비행기로 접었다가 다시 펼친 종이와 종이비행기 두 대', title = '접기 전에 한마디', how = '5분 동안\n쓰고 접어서\n날립니다.', then = s.mode === 'wide' ? '비행기를\n주우면 받는\n친구에게\n전합니다.' : '비행기를 주우면\n받는 친구에게\n전합니다.';
  if (s.mode === 'wide') {
    const high = H > 60, w = high ? 29 : 31, x2 = high ? 39 : L4 - 10, y1 = high ? 25 : 22, step = high ? 18 : 13.6;
    s.photo('farewell-sheet', 0, 0, 100, H, { at: [high ? 1 : 0.5, 0.5], alt });
    s.text(title, L1 - 0.4, high ? 11 : 8.2, high ? 62 : 68, 8.4, big(PLUM));
    ASK.forEach((ask, i) => { const x = i % 2 ? x2 : L1, y = y1 + (i > 1 ? step : 0); s.text(ask, x, y, w, 2.9, small(PLUM, { bold: true, lh: 1.4 })); s.rule(x, y + step - 3.6, w, '#B79CC9', 0.2); });
    s.text(how, high ? 77 : L6, high ? 26 : 15.4, 16, 2.8, small(PLUM)); s.text(then, high ? 77 : L6, high ? 41 : 30, 16, 2.8, small(PLUM));
    return s.items;
  }
  const one = a > 0.9, tiny = s.pick(0, 3.4, 4.4), top = H * 0.115, end = H * 0.885, from = top + s.pick(0, one ? 17 : 19, 24), row = (end - from - tiny * 4.5 - s.pick(0, 3, 6)) / (one ? 2 : 4);
  s.photo('farewell-sheet', 0, 0, 100, H, { at: [0.4, 0.5], alt });
  s.text(title, L1, top + s.pick(0, 3, 6), 88, s.pick(0, 9.4, 10.6), big(PLUM));
  ASK.forEach((ask, i) => { const x = one && i % 2 ? L4 : L1, y = from + row * (one ? i >> 1 : i), w = one ? 43 : 88; s.text(ask, x, y, w, tiny, small(PLUM, { bold: true, lh: 1.4 })); s.rule(x, y + row - 2.4, w, '#B79CC9', 0.24); });
  s.text(how, L1, end - tiny * 4.5 - 1.4, 42, tiny, small(PLUM)); s.text(then, L4, end - tiny * 4.5 - 1.4, 42, tiny, small(PLUM));
  return s.items;
}

// 7. 졸업식 순서
const ORDER = [['10:30', '여는 말'], ['10:40', '졸업장 받기'], ['11:05', '5학년의 편지'], ['11:15', '여섯 해 영상'], ['11:30', '교가와 단체 사진'], ['11:50', '교실에서 종례']];
function order(a) {
  const s = sheet(a), H = s.H, alt = '돌돌 말아 쌓은 졸업장과 자두색 리본', title = '졸업식 순서', when = '1월 7일 금요일, 강당';
  if (s.mode === 'wide') {
    s.photo('farewell-rolls', 0, 0, 100, H, { at: [0.5, 0.5], alt });
    s.text(title, L1 - 0.4, 3, 46, 8.2, big(PLUM));
    s.text(when, L1, 13.2, 40, 2.8, small(PLUM, { lh: 1.4 }));
    s.table(ORDER, L1 - 1, 18.6, 34, H - 22.6, { cols: [1.3, 2.9], size: 2.8, align: 'l', color: PLUM, lc: '#C08A83', line: 0.16, looks: rows(ORDER) });
    return s.items;
  }
  const one = a > 0.9, tiny = s.pick(0, 3.4, 4.2), high = s.pick(0, one ? 48 : a > 0.75 ? 60 : 68, 84), top = s.pick(0, one ? 21.4 : 26, 36);
  s.rect(-1, -1, 102, H - high + 2, APRICOT);
  s.photo('farewell-rolls', 0, H - high, 100, high, { at: [0.74, one ? 0.46 : 0.5], alt });
  s.text(title, L1 - 0.4, s.pick(0, one ? 4 : 5, 13), 88, s.pick(0, one ? 9.2 : 10, 11), big(PLUM));
  s.text(when, L1, s.pick(0, one ? 15.2 : 17.6, 27), 88, tiny, small(PLUM));
  s.table(ORDER, L1 - 1, top, 90, H - high * 0.89 - top, { cols: [1.2, 3.6], size: tiny, align: 'l', color: PLUM, lc: '#C08A83', line: 0.18, looks: rows(ORDER) });
  return s.items;
}
/** 가로줄만 있는 표 */
const rows = (lines, more = {}) => { const looks = {}; lines.forEach((line, r) => line.forEach((_, c) => { looks[`${r}:${c}`] = { bl: 0, br: 0, ...(r ? {} : { bt: 0 }), ...(r === lines.length - 1 ? { bb: 0 } : {}), ...(c ? {} : { bold: true }), ...more[`${r}:${c}`] }; })); return looks; };

// 8. 키워 주신 분들께, 마무리
function closing(a) {
  const s = sheet(a), H = s.H, alt = '연보라에서 살구색으로 물든 저녁 하늘', thanks = '한 해 190일씩 여섯 해,\n1,140번의 아침마다\n문 앞에서 배웅해 주셔서 고맙습니다.', by = '너른들초등학교\n6학년 2반\n스물네 명 올림';
  if (s.mode === 'wide') {
    s.photo('farewell-sky', 0, 0, 100, H, { at: [0.5, 0.5], alt });
    s.text('키워 주신 분들께', L1, 5.4, 30, 3, small(PLUM, { bold: true }));
    s.text(thanks, L1, 10.4, 50, 3, small(PLUM));
    s.text(by, L5, 5.4, 30, 3, small(PLUM));
    s.cutout('farewell-one', 47, 13, 36, { fx: true, rot: -6, alt: PLANE });
    s.cutout('farewell-one', 86, 15.4, 11, { fx: true, rot: -12, alt: PLANE });
    s.text('다녀오겠습니다', L1 - 1.2, H - 20.4, 95, 14.6, big(PLUM, { lh: 1.1, fit: false }));
    return s.items;
  }
  const one = a > 0.9, tiny = s.pick(0, 3.4, 4.4), size = s.pick(0, 18, 18.2), low = s.pick(0, 5, 12), y = s.pick(0, 6, 14);
  s.photo('farewell-sky', 0, 0, 100, H, { at: [0.55, 0.5], alt });
  s.text('키워 주신 분들께', L1, y, 60, tiny, small(PLUM, { bold: true }));
  s.text(thanks, L1, y + tiny * 1.8, 88, tiny, small(PLUM));
  s.cutout('farewell-one', s.pick(0, 36, 26), y + tiny * 6.4 + s.pick(0, one ? 0 : 8, 16), s.pick(0, one ? 48 : 58, 68), { fx: true, rot: -6, alt: PLANE });
  s.text('다녀\n오겠습니다', L1 - 1.2, H - low - tiny * 3 - s.pick(0, 3, 5) - size * 2.2, 92, size, big(PLUM, { lh: 1.1 }));
  s.text(by.replace('\n', ' '), L1, H - low - tiny * 3, 88, tiny, small(PLUM));
  return s.items;
}

export const FAREWELL = deck('farewell', '마지막 종례', '행사·연수', '초등 졸업식과 학급 졸업 발표를 준비할 때', '졸업식 6학년 학급 추억 편지 축하', [
  ['cover', '표지', LILAC, cover],
  ['years', '여섯 해 돌아보기', PEACH, years],
  ['numbers', '숫자로 본 우리 반', VIOLET, numbers],
  ['photos', '남겨 둔 사진 세 장', CREAM, photos],
  ['letter', '선생님의 편지', WINE, letter],
  ['write', '한마디 쓰고 날리기', SHEET, write],
  ['order', '졸업식 순서', PEACH, order],
  ['end', '가족께 드리는 인사', PEACH, closing],
]);
