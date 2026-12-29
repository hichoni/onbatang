// 수업 나눔 날: 공개 수업을 함께 보고 90분 동안 협의하는 여덟 쪽(2027년 5월 12일 수요일, 5학년 2반 과학 '용해와 용액').
// 모든 쪽이 책상이다. 매트, 공책, 붙임쪽지 위에 글을 놓고, 물건(share-desk, share-tools)은 글자 위에 그림자를 떨어뜨린다.
// 왼쪽 여백 5 와 세로 기준선 41, 67, 오른쪽 끝 95 를 여덟 쪽 내내 쓴다. 연두는 붙임쪽지와 '수업 뒤'에만 쓴다.
import { sheet, deck } from './kit.js';
import { plateRatio } from '../plates/index.js';

const DEEP = '#0F3B3D', INK = '#12383A', CREAM = '#F4ECDA', PAPER = '#F1E8D3', LIME = '#D2EF3A', MIST = '#C6DAD1', SOFT = '#8FB5AF', PINE = '#2F6462';
const L = 5, M = 41, N = 67, R = 95;

/**
 * 그림의 한 부분(왼쪽 끝 u, 위 끝 v, 너비 uw. 그림의 너비와 높이를 1 로 본 값)을 칸에 가득 채운다.
 * 돌려주는 x, y 는 그림 속 자리가 장의 어디에 놓였는지 알려 준다(공책 줄과 쪽지 위에 글을 맞출 때 쓴다). k 는 그림 전체의 너비.
 */
const win = (s, id, [x, y, w, h], [u, v, uw], more) => {
  const own = plateRatio(id), frame = w / h, vh = (uw * own) / frame, k = w / uw;
  s.photo(id, x, y, w, h, { at: [u + uw / 2, v + vh / 2], zoom: Math.min(1, frame / own) / uw, ...more });
  return { k, end: y + h - 1, x: (p) => x + (p - u) * k, y: (q) => y + ((q - v) * k) / own };
};
// 바로 위에서 본 물건들(share-tools)에서 하나씩 잘라 쓰는 자리: [왼쪽 끝, 위 끝, 너비, 높이], 그림 설명
const PART = {
  ruler: [0, 0.015, 1, 0.225, '작은 눈금이 새겨진 나무 자'], pencil: [0, 0.272, 1, 0.1, '청록색 연필'],
  cup: [0, 0.395, 0.475, 0.605, '받침에 올린 커피 한 잔'],
};
/** 물건 하나를 왼쪽 위(x, y)에 너비 w 로 놓는다. 돌려주는 값은 높이. */
const thing = (s, name, x, y, w, more) => {
  const [u, v, uw, vh, alt] = PART[name], h = (w * vh) / uw / plateRatio('share-tools');
  s.photo('share-tools', x, y, w, h, { at: [u + uw / 2, v + vh / 2], zoom: (w / h < plateRatio('share-tools') ? 1 / vh : 1 / uw), deco: 'cut', alt, ...more });
  return h;
};
/** 가는 세로줄(도형의 너비는 2 보다 좁아지지 않아서 눕힌 줄을 세운다). */
const stem = (s, x, y0, y1, color, thick = 0.24) => s.shape('rect', x - (y1 - y0) / 2, (y0 + y1) / 2 - thick / 2, y1 - y0, thick, color, { rot: 90 });
const MAT = '나무 책상 위에 깐 청록색 가죽 매트';

// 1. 표지: 제목은 매트에 찍힌 글자처럼 아래에 눕고, 공책과 연필과 붙임쪽지가 그 위에 놓인다
function cover(a) {
  const s = sheet(a), H = s.H, alt = '비커를 그린 공책과 연필, 커피 잔, 연두색 붙임쪽지, 클립';
  const when = '2027년 5월 12일 수요일\n오후 2시 20분, 과학실', who = '은여울초등학교\n5학년 2반 과학 수업';
  if (s.mode === 'wide') {
    s.photo('share-mat', 0, 0, 100, H, { at: [0.5, 0], alt: MAT });
    const size = 17.2, y = H - size * 1.06 - 0.8;
    s.text('수업 나눔 날', L - 1, y, 99, size, { bold: true, color: CREAM, lh: 1.06 });
    s.cutout('share-desk', H > 60 ? 19 : 25.5, y - (H > 60 ? 46 : 41), H > 60 ? 90 : 80, { alt });
    s.text(when, L, 15, 34, 2.9, { bold: true, color: CREAM, lh: 1.45 });
    s.text(who, L, 24.4, 34, 2.9, { color: MIST, lh: 1.45 });
    return s.items;
  }
  const one = a > 0.9, size = s.pick(0, 26.6), lh = 1.08, small = s.pick(0, 3.4, 4.6), low = s.pick(0, 5, 12), w = s.pick(0, one ? 112 : 128, 152);
  const infoY = H - low - small * 2.9, y = infoY - s.pick(0, 3, 6) - size * lh * 2;
  s.photo('share-mat', 0, 0, 100, H, { at: [0.6, 0], alt: MAT });
  s.text('수업\n나눔 날', L - 1.6, y, 96, size, { bold: true, color: CREAM, lh });
  s.cutout('share-desk', s.pick(0, one ? -4 : -14, -32), y + size * 0.62 - (w / 1.6) * 0.86, w, { alt });
  s.text(when, L, infoY, 46, small, { bold: true, color: CREAM, lh: 1.45 });
  s.text(who, s.pick(0, 53, 55), infoY, 42, small, { color: MIST, lh: 1.45 });
  return s.items;
}

// 2. 오늘의 흐름: 자의 작은 눈금 하나가 1분이다. 이름표는 저마다 제 눈금에서 내려온다
const FLOW = [[0, '2:20', '수업한 선생님 말씀'], [20, '2:40', '장면 셋 보기'], [35, '2:55', '쪽지 읽기'], [50, '3:10', '모둠 이야기와 기록'], [80, '3:40', '6월 계획'], [90, '3:50', '마침']];
function flow(a) {
  const s = sheet(a), H = s.H, title = '90분을 이렇게 씁니다', note = s.mode === 'wide' ? '작은 눈금\n하나가 1분' : '자의 작은 눈금 하나가 1분입니다.';
  if (s.mode === 'wide') {
    // 이름표의 높이를 셋으로 나누어 내려오는 줄이 옆 이름표를 지나지 않게 한다. 글은 모두 제 줄의 오른쪽에 놓인다
    const high = H > 60, top = high ? 19 : 13.6, edge = top + 15.05, step = high ? 10.6 : 8.3, near = edge + (high ? 2.8 : 1.2), big = high ? 4.8 : 4.2, size = high ? 3 : 2.8;
    s.text(title, L - 0.3, high ? 5.4 : 3.6, 70, 7.4, { bold: true, color: INK, lh: 1.2 });
    s.text(note, 78.1, high ? 6 : 4, 18, 3, { color: PINE, lh: 1.4 });
    s.rect(50, edge - 0.8, 27, H - edge + 2, LIME);
    FLOW.forEach(([min, time, what], i) => {
      const x = L + min * 0.9, y = near + step * [2, 1, 0, 0, 1, 0][i], at = x + (i === 3 ? 1.6 : 1.1), w = i === 2 ? 12.4 : Math.min(26, 99 - at), more = { color: INK };
      if (i !== 3) stem(s, x, edge - 0.6, y + step - 0.6, INK);
      s.text(time, at, y - 0.3, w, big, { bold: true, lh: 1.2, ...more });
      s.text(what, at, y - 0.3 + big * 1.2, w, size, { lh: 1.25, ...more });
    });
    s.text('30분', 51.2, H - (high ? 15.6 : 13.6), 27, high ? 11.4 : 10.4, { bold: true, color: INK, lh: 1.1 });
    thing(s, 'ruler', 0, top - 1.35, 100);
    return s.items;
  }
  const one = a > 0.9, top = s.pick(0, one ? 20 : a > 0.75 ? 25 : 30, 48), low = s.pick(0, 11, 22), K = (H - top - low) / 0.845, zero = top + K * 0.0, at = (min) => zero + K * (0.05 + 0.009 * min) - K * 0.03;
  const thick = K * 0.225 / plateRatio('share-tools'), cx = L + thick / 2 - K * 0.012, x = L + thick + s.pick(0, 6, 5), big = s.pick(0, one ? 5 : 6, 7.4), size = s.pick(0, one ? 3.4 : 4, 4.8);
  s.text(title, L - 0.3, s.pick(0, 6, 13), 90, s.pick(0, 9, 9.6), { bold: true, color: INK, lh: 1.2 });
  if (s.mode === 'tall') s.text(note, L, 28, 90, size, { color: PINE, lh: 1.4 });
  s.rect(L + thick * 0.8, at(50), 101, at(80) - at(50), LIME);
  FLOW.forEach(([min, time, what]) => {
    const y = at(min) + 0.7;
    s.rule(L + thick * 0.8, y - 0.82, 100 - L - thick * 0.8 + 1, INK, 0.24);
    s.text(time, x, y, big * 2.7, big, { bold: true, color: INK, lh: 1.24 });
    s.text(what, x + big * 2.9, y + big * 0.66 - size * 0.62, 98 - x - big * 2.9, size, { color: INK, lh: 1.24 });
  });
  s.text('네 명씩 세 모둠으로 앉아\n기록장 한 장에 함께 적습니다.', x, at(50) + big * 1.24 + s.pick(0, 1.6, 3.4), 98 - x, size, { color: INK, lh: 1.45 });
  thing(s, 'ruler', cx - K / 2, zero - K * 0.03 + K / 2 - thick / 2, K, { rot: 90, fy: true });
  return s.items;
}

// 3. 수업에서 본 장면 셋: 큰 장면 하나와 작은 장면 둘. 장면마다 학생의 말 한마디와 한 줄 설명. 그림은 모두 수업 사진으로 바꿔 끼울 수 있다
const SEEN = [['8분', '“어, 없어진다!”', '네 모둠에서 나온 말'], ['21분', '“그럼 가벼워졌어요?”', '저울을 꺼낸 3모둠'], ['34분', '“물 전체에 퍼졌어요.”', '지우고 다시 그린 그림']];
const SEEN_ALT = ['각설탕 세 개가 가라앉은 물 비커와 그 옆에 쌓인 각설탕', '설탕을 녹인 물과 녹이지 않은 물을 양쪽에 올린 나란한 저울', '물 전체에 알갱이를 점으로 찍어 그린 비커 그림과 연필'];
function scenes(a) {
  const s = sheet(a), H = s.H, title = '수업에서 본\n장면 셋';
  const drawn = (x, y, w, h) => { s.rect(x, y, w, h, '#1A5052'); win(s, 'share-desk', [x, y, w, h], [0.245, 0.2, 0.33], { alt: SEEN_ALT[2] }); };
  // 말 한마디(굵게)와 설명: end 는 글의 아래 끝. 돌려주는 값은 글의 위 끝
  const say = (i, x, end, w, size, color) => { const y = end - size * 2.9; s.text(SEEN[i][1], x - size * 0.1, y, w, size, { bold: true, color, lh: 1.45, fit: false }); s.text(SEEN[i][2], x, y + size * 1.45, w, size, { color, lh: 1.45, fit: false }); return y; };
  if (s.mode === 'wide') {
    const high = H > 60, big = 36, pw = 23, ph = 21.9, y0 = high ? 8 : L, y1 = H - y0 - ph, x = N, num = high ? 8.6 : 7.6, size = high ? 3.1 : 3, tall = num * 1.1 + size * 2.9 + 0.8;
    s.photo('share-sugar', 0, 0, big, H, { at: [0.5, 0.5], alt: SEEN_ALT[0] });
    s.text(title.replace('\n', ' '), L, high ? 7 : 4.2, 30, 3.3, { bold: true, color: CREAM, lh: 1.3 });
    s.text(SEEN[0][0], L - 0.3, say(0, L, y1 + ph + 0.8, big - L, size, CREAM) - num * 1.1 - 0.8, 30, num, { bold: true, color: CREAM, lh: 1.1 });
    s.photo('share-balance', M, y0, pw, ph, { at: [0.5, 0.5], alt: SEEN_ALT[1] });
    drawn(M, y1, pw, ph);
    [y0, y1].forEach((y, i) => { const from = y + (ph - tall) / 2; s.text(SEEN[i + 1][0], x - 0.3, from, 28, num, { bold: true, color: INK, lh: 1.1 }); say(i + 1, x, from + tall, 31, size, INK); });
    return s.items;
  }
  const one = a > 0.9, tall = s.mode === 'tall', small = s.pick(0, one ? 3.3 : 3.7, 4.4), num = s.pick(0, one ? 8 : 9.4, 11), gap = s.pick(0, 3, 5), low = s.pick(0, 5, 12), top = s.pick(0, one ? 48 : a > 0.75 ? 58 : 66, 78), ph = (H - top - low - gap * 2) / 2, pw = s.pick(0, one ? 28 : a > 0.75 ? 36 : 44, 42), split = s.pick(0, 47, 38);
  s.rect(-1, -1, 102, top + 1, '#174644'); // 사진 왼쪽 끝의 매트 색: 이음매가 보이지 않는다
  s.photo('share-sugar', split, 0, 100 - split, top, { at: tall ? [0.5, 0.5] : [0.52, 0.44], zoom: s.pick(1, one ? 1.1 : 1.2, 1), alt: SEEN_ALT[0] });
  s.text(title, L, s.pick(0, 6, 12), 50, s.pick(0, one ? 6 : 7.4, 8.6), { bold: true, color: CREAM, lh: 1.22 });
  s.text(SEEN[0][0], L - 0.3, say(0, L, top - s.pick(0, 3.6, 4.6), 60, small, CREAM) - num * 1.2, 30, num, { bold: true, color: CREAM, lh: 1.15 });
  const x = pw + 5;
  [top + gap, top + gap * 2 + ph].forEach((y, i) => {
    if (i) drawn(0, y, pw, ph); else s.photo('share-balance', 0, y, pw, ph, { at: [0.5, 0.5], alt: SEEN_ALT[1] });
    const from = y + (ph - num * 1.2 - small * 2.9) / 2; s.text(SEEN[i + 1][0], x - 0.3, from, 40, num, { bold: true, color: INK, lh: 1.15 }); say(i + 1, x, from + num * 1.2 + small * 2.9, 97 - x, small, INK);
  });
  return s.items;
}

// 4. 학생 응답: 같은 물음을 수업 앞뒤로 두 번 했다(24명)
const ANSWERS = { kind: 'hbar', labels: ['고루 퍼졌다', '가라앉았다', '사라졌다'], series: [{ name: '수업 앞', values: [6, 7, 11] }, { name: '수업 뒤', values: [18, 3, 3] }], colors: [SOFT, LIME], color: CREAM, unit: '명' };
function answers(a) {
  const s = sheet(a), H = s.H, ask = '“물에 넣은 설탕은\n어떻게 되었을까?”', say = '고루 퍼졌다는 답이\n수업 앞에는 6명,\n수업 뒤에는 18명.\n스물네 명이\n두 번 답했습니다.';
  if (s.mode === 'wide') {
    const high = H > 60;
    s.text('18명', L - 1.4, high ? 2 : 0, 66, 25.6, { bold: true, color: LIME, lh: 1.06, fit: false });
    s.text(ask, N, high ? 9 : 6, 30, 3.3, { bold: true, color: CREAM, lh: 1.45 });
    s.text(say, N, high ? 21 : 17, 30, 3, { color: CREAM, lh: 1.45 });
    s.chart(L - 1.5, high ? 33 : 28.4, 61.5, H - (high ? 36 : 30.4), ANSWERS);
    thing(s, 'pencil', N - 1, high ? 49 : 38.4, 74, { rot: -14 });
    return s.items;
  }
  const one = a > 0.9, small = s.pick(0, 3.2, 4.4), top = s.pick(0, 2, 10), big = 30;
  s.text('18명', L - 2, top, 98, big, { bold: true, color: LIME, lh: 1.06, fit: false });
  const y = top + big * 1.06 + s.pick(0, 1, 5);
  if (s.mode === 'even') { s.text(ask, L, y, 40, small + 0.4, { bold: true, color: CREAM, lh: 1.45 }); s.text(say, 53, y, 44, small, { color: CREAM, lh: 1.45 }); } else { s.text(ask, L, y, 80, 5.4, { bold: true, color: CREAM, lh: 1.4 }); s.text(say, L, y + 19, 80, small, { color: CREAM, lh: 1.5 }); }
  const from = y + s.pick(0, one ? 24 : 26, 54);
  s.chart(L - 2, from, 93, s.pick(0, H - from - (one ? 3 : 16), 48), ANSWERS);
  if (!one) thing(s, 'pencil', s.pick(0, 38, 24), s.pick(0, H - 15, H - 23), 92, { rot: -8 });
  return s.items;
}

// 5. 협의 질문: 큰 연두 쪽지의 '5초'가 장을 이끈다. 글은 쪽지마다 제 쪽지 위에 놓인다
const ASK = ['함께 이야기할 세 가지', '5초', '21분에 선생님이 답을 미룬 사이,\n아이들은 무엇을 하고 있었나요?', '저울에 올려 보자는\n말은 누가, 어떻게\n꺼냈나요?', '“사라졌다”에 머문\n세 명에게 무엇을\n더 보여 줄까요?'];
function questions(a) {
  const s = sheet(a), H = s.H, alt = '청록 매트에 붙인 큰 연두색 쪽지 하나와 작은 쪽지 둘';
  const lime = (p, size, small) => {
    const x = p.x(0.075), low = p.y(0.9);
    if (H < 60) s.text(ASK[0], x, p.y(0.1), 60, 3.8, { bold: true, color: INK, lh: 1.4 });
    s.text(ASK[1], x - size * 0.06, low - small * 1.15 * 1.45 * 2 - size * 1.16, size * 1.9, size, { bold: true, color: INK, lh: 1.1, fit: false });
    s.text(ASK[2], x, low - small * 1.15 * 1.45 * 2, p.k * 0.45, small * 1.15, { bold: true, color: INK, lh: 1.45 });
  };
  if (s.mode === 'wide') {
    const high = H > 60, y = high ? H - 56.25 : 0;
    if (high) s.rect(-1, -1, 102, y + 1.5, DEEP);
    const p = win(s, 'share-notes', [0, y, 100, 56.25], [0, 0, 1], { alt });
    if (high) s.text(ASK[0], L, 4.4, 90, 5, { bold: true, color: CREAM, lh: 1.2 });
    lime(p, high ? 27 : 24, 2.8);
    s.text('저울에 올려\n보자는 말은\n누가, 어떻게\n꺼냈나요?', 65, y + 5.4, 20, 3.2, { bold: true, color: INK, lh: 1.45, rot: 3 });
    s.text('“사라졌다”에\n머문 세 명에게\n무엇을 더\n보여 줄까요?', 71.6, y + 33.4, 22, 3.2, { bold: true, color: INK, lh: 1.45, rot: -4 });
    return s.items;
  }
  const one = a > 0.9, top = s.pick(0, one ? 68 : a > 0.75 ? 86 : 95, 95), small = s.pick(0, 3.4, 4.6), p = win(s, 'share-notes', [0, 0, 100, top], [0, Math.max(0, 1 - (top * 1.7778 * 0.59) / 100), 0.59], { alt });
  s.rect(-1, top, 102, H - top + 1, PAPER);
  s.text(ASK[0], p.x(0.075), Math.max(p.y(0.1), s.pick(0, 5, 11)), 86, small + 1.8, { bold: true, color: INK, lh: 1.4 });
  const x = p.x(0.075), low = p.y(0.89), size = 30;
  s.text(ASK[1], x - size * 0.06, low - small * 2.9 - size * 1.16, 86, size, { bold: true, color: INK, lh: 1.1, fit: false });
  s.text(ASK[2], x, low - small * 2.9, 76, small, { bold: true, color: INK, lh: 1.45 });
  if (s.mode === 'even') { const y = top + (H - top - small * 4.5) / 2; s.text(ASK[3], L, y, 42, small, { bold: true, color: INK, lh: 1.5 }); s.text(ASK[4], 53, y, 42, small, { bold: true, color: INK, lh: 1.5 }); } else { s.text(ASK[3], L, top + 8, 80, 5.4, { bold: true, color: INK, lh: 1.5 }); s.rule(L, top + 37, 90, INK, 0.2); s.text(ASK[4], L, top + 42, 80, 5.4, { bold: true, color: INK, lh: 1.5 }); }
  return s.items;
}

// 6. 모둠 기록: 펼친 공책에 바로 적는다. 줄 간격은 공책 그림의 줄과 같다
const NOTE = [
  ['우리 모둠이 본 것', [[0, '네 명이 한 장에 함께 적습니다.', 1], [1, '학생이 한 말'], [2, '예: “그럼 가벼워졌어요?”', 1], [4, '학생이 한 행동'], [7, '더 알고 싶은 것']]],
  ['내 수업에 가져갈 것', [[0, '한 사람이 하나씩 적습니다.', 1], [1, '1.'], [3, '2.'], [5, '3.'], [7, '4.']]],
];
// 한쪽씩 크게 보여 주는 모양에서는 줄이 넓어서 물음을 촘촘히 놓는다. 정사각형은 줄이 넷뿐이라 제목을 첫 줄에 올리고 안내는 그 위에 적는다
const NEAR = [
  ['우리 모둠이 본 것', [[0, '네 명이 한 장에 함께 적습니다.', 1], [1, '학생이 한 말'], [2, '학생이 한 행동'], [4, '더 알고 싶은 것']]],
  ['내 수업에 가져갈 것', [[0, '한 사람이 하나씩 적습니다.', 1], [1, '1.'], [2, '2.'], [3, '3.'], [4, '4.']]],
];
function recordSheet(a) {
  const s = sheet(a), H = s.H, alt = '줄이 그어진 빈 공책을 펼친 모습. 오른쪽에 연두색 띠지 셋';
  // 그림에서 줄이 있는 자리(위에서 k 번째). 글의 아래 끝을 줄에 맞춘다
  const page = (p, side, size, head) => {
    const x = p.x(side ? 0.545 : 0.092), w = p.k * 0.365, [title, rows] = (s.mode === 'wide' ? NOTE : NEAR)[side], line = (k) => p.y((13.7 + 4.4 * k) / 56.25);
    const few = a > 0.9 && s.mode === 'even';
    s.text(title, x, few ? line(0) - head * 1.14 : line(0) - p.k * 0.044 - head * 1.12, w, head, { bold: true, color: INK, lh: 1.2 });
    if (few) { s.text(rows[0][1], x, line(0) - head * 1.14 - size * 1.4, w, size, { color: PINE, lh: 1.3 }); (side ? ['1.', '2.', '3.'] : ['학생이 한 말', '학생이 한 행동', '더 알고 싶은 것']).forEach((text, i) => s.text(text, x, line(i + 1) - size * 1.18, w, size, { bold: true, color: INK, lh: 1.3 })); return; }
    for (const [k, text, light] of rows) if (line(k) < p.end - 2) s.text(text, x, line(k) - size * 1.18, w, size, { bold: !light, color: light ? PINE : INK, lh: 1.3, fit: false });
  };
  if (s.mode === 'wide') {
    const high = H > 60, y = high ? H - 56.25 : 0;
    if (high) { s.rect(-1, -1, 102, y + 1.5, DEEP); s.text('모둠 기록장', L, 4.4, 60, 5, { bold: true, color: CREAM, lh: 1.2 }); }
    const p = win(s, 'share-record', [0, y, 100, 56.25], [0, 0, 1], { alt });
    page(p, 0, 2.9, 4.2); page(p, 1, 2.9, 4.2);
    thing(s, 'pencil', 74.4, H + 1.6, 60, { rot: 40 });
    return s.items;
  }
  const half = H / 2, size = s.pick(0, 3.8, 4.4), head = s.pick(0, 6, 7.4), vh = (half * 1.7778 * 0.455) / 100, v = Math.min(1 - vh, s.pick(0, a > 0.9 ? 0.105 : a > 0.75 ? 0.08 : 0.06, 0.03));
  page(win(s, 'share-record', [0, 0, 100, half], [0.05, v, 0.455], { alt }), 0, size, head);
  page(win(s, 'share-record', [0, half, 100, H - half], [0.505, v, 0.455], { alt }), 1, size, head);
  return s.items;
}

// 7. 6월 실천 계획표: 수요일마다 한 가지(마지막 줄의 날짜는 마무리 쪽의 큰 글자와 같다). 커피 잔이 장 밖에서 들어온다
const PLAN = [
  ['수요일', '해 볼 것', '누가', '가져올 것'],
  ['6월 2일', '수업 끝에 쪽지 한 장 받기', '1모둠', '학생 쪽지 다섯 장'],
  ['6월 9일', '답하기 전에 5초 기다리기', '2모둠', '수업 녹음 3분'],
  ['6월 16일', '예상을 먼저 그려 보기', '3모둠', '공책 사진 두 장'],
  ['6월 23일', '두 번째 수업 나눔', '모두', '그동안 적은 기록'],
];
function plan(a) {
  const s = sheet(a), H = s.H, title = '6월에는\n한 주에 하나씩', looks = {};
  PLAN.forEach((line, r) => line.forEach((_, c) => { looks[`${r}:${c}`] = { bl: 0, br: 0, ...(r ? { color: INK, ...(c < 2 ? { bold: true } : {}) } : { color: PINE, bt: 0 }), ...(r === PLAN.length - 1 ? { bgc: LIME } : {}) }; }));
  const list = { cols: [1.4, 3.5, 1.2, 2.6], align: 'l', looks, lc: '#7FA59D', line: 0.16 };
  if (s.mode === 'wide') {
    const high = H > 60;
    s.text(title, L - 0.3, high ? 6 : 3.6, 62, 7.8, { bold: true, color: INK, lh: 1.2 });
    thing(s, 'cup', 65, high ? -13 : -18.6, 48);
    s.table(PLAN, L - 1, high ? H - 40.5 : 23.6, 92, high ? 36 : 28.8, { ...list, size: 2.9 });
    return s.items;
  }
  const one = a > 0.9, y = s.pick(0, one ? 46 : a > 0.75 ? 57 : 65, 84);
  thing(s, 'cup', s.pick(0, one ? 58 : 53, 40), s.pick(0, one ? -17 : -14, -6), s.pick(0, one ? 62 : 72, 86));
  s.text(title, L - 0.4, s.pick(0, one ? 14 : 26, 57), 62, s.pick(0, 8.4, 9.6), { bold: true, color: INK, lh: 1.2 });
  s.table(PLAN.map((line, i) => [...line.slice(0, 3), ['가져올 것', '학생 쪽지', '수업 녹음', '공책 사진', '모둠 기록'][i]]), L - 1, y, 92, H - y - s.pick(0, 5, 14), { ...list, cols: s.pick(0, [1.7, 3.5, 1.2, 1.9], [1.65, 3.9, 1.2, 1.9]), size: s.pick(0, 3.1, 3.4) });
  return s.items;
}

// 8. 마무리: 해가 기운 책상
function closing(a) {
  const s = sheet(a), H = s.H, alt = '저녁 해가 비스듬히 든 나무 책상 위의 덮은 공책과 연필, 다 마신 커피 잔', title = '다음 나눔은\n6월 23일';
  const how = '3학년 1반 국어, 5교시입니다.\n함께 볼 선생님은 6월 16일까지\n연구부에 알려 주세요.';
  if (s.mode === 'wide') {
    s.photo('share-end', 0, 0, 100, H, { at: [0.5, 0.5], alt });
    s.text(title, L - 0.6, 3.4, 70, 12, { bold: true, color: CREAM, lh: 1.14 });
    s.text(how, L, H - 5 - 2.9 * 4.35, 45, 2.9, { bold: true, color: CREAM, lh: 1.45 });
    return s.items;
  }
  const small = s.pick(0, 3.4, 4.6), low = s.pick(0, 6, 14);
  const one = a > 0.9, top = s.pick(0, one ? 40 : a > 0.75 ? 48 : 52, 66);
  s.photo('share-end', 0, top, 100, H - top, { at: [s.pick(0, 0.6, 0.66), 0.5], alt });
  s.text(title, L - 0.8, s.pick(0, one ? 3 : 6, 13), 92, s.pick(0, one ? 15 : 17, 20), { bold: true, color: CREAM, lh: 1.14 });
  s.text(how, L, H - low - small * 4.35, 90, small, { bold: true, color: CREAM, lh: 1.45 });
  return s.items;
}

export const SHARE = deck('share', '수업 나눔 날', '행사·연수', '공개 수업을 함께 보고 협의회를 이끌 때', '공개수업 수업공개 수업나눔 수업협의회 연구수업 동료장학 참관 교사 연수', [
  ['cover', '표지', DEEP, cover],
  ['flow', '자로 잰 시간표', PAPER, flow],
  ['scenes', '수업 장면 셋', PAPER, scenes],
  ['answers', '학생 응답 차트', DEEP, answers],
  ['questions', '쪽지에 적은 질문', DEEP, questions],
  ['record', '모둠 기록장', DEEP, recordSheet],
  ['plan', '실천 계획표', MIST, plan],
  ['end', '마무리', '#3A2415', closing],
]);
