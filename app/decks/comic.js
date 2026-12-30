// '펑! 만화 칸': 흑백 만화의 문법으로 짠 과학 안전 수업(2027년 5월 14일 금요일, 6학년 3반). 5월 11일 화요일 3교시에 플라스크 마개가 튀어 오른 일을 만화로 되짚는다.
// 색은 흰색, 먹색, 자홍 셋이다. 자홍은 마개와 그 마개가 낸 소리, 조심할 곳에만 쓴다. 마지막 장에서는 눕혀 둔 마개만 자홍으로 남는다.
// 바깥 여백 3.4, 칸 사이 1.5, 칸 테두리 0.8 을 여덟 쪽 내내 지킨다. 소리는 가석, 나머지는 기본 글꼴 굵게. 그림은 tools/plates/comic.mjs 가 그린다.
import { sheet, deck } from './kit.js';
import { plateRatio } from '../plates/index.js';

const INK = '#111111', WHITE = '#FFFFFF', MAG = '#E0146A', PINK = '#FBE3EC';
const LOUD = 'gasoek-one', M = 3.4, G = 1.5, EDGE = 0.8;

const ALT = {
  burst: '한가운데로 모이는 집중선과 자홍색 불꽃', erupt: '기울어진 플라스크에서 거품이 솟구친다', stopper: '날아가는 자홍색 고무마개',
  pour: '비커를 기울여 플라스크에 식초를 붓는다', press: '장갑 낀 손이 엄지로 플라스크 마개를 꾹 누른다', neck: '마개에 막혀 병목에 꽉 들어찬 거품',
  fly: '검은 칸을 가르며 날아가는 자홍색 마개', balloon: '마개 자리에 씌운 풍선이 부푼 플라스크', tap: '수도꼭지에서 쏟아지는 물에 손을 씻는다',
  smash: '깨진 비커와 튀어 오르는 유리 조각', quiet: '창빛이 든 실험대에 놓인 풍선 플라스크와 물안경, 눕혀 둔 마개',
};

/** 소리 글자. 가운데 점과 크기로 놓는다. 테두리를 둘러 그림 위에서도 읽힌다 */
const loud = (s, words, cx, cy, size, { color = WHITE, stroke = INK, rot = 0, lh = 1, w, align = 'c', ...more } = {}) => {
  const wide = w || Math.max(10, Math.min(100, Math.max(...words.split('\n').map((l) => [...l].length)) * size * 1.12 + 2));
  return s.text(words, cx - wide / 2, cy - (words.split('\n').length * size * lh) / 2, wide, size, { font: LOUD, align, lh, fit: false, color, rot, ...(stroke ? { stroke } : {}), ...more });
};
/** 왼쪽 위에서 시작하는 큰 글 */
const head = (s, words, x, y, w, size, { color = INK, lh = 1.12, ...more } = {}) => s.text(words, x, y, w, size, { font: LOUD, lh, color, ...more });
/** 칸의 테두리. 바깥 끝이 x, y, w, h 에 딱 맞는다 */
const edge = (s, x, y, w, h, line = EDGE) => s.rect(x, y, w, h, WHITE, { hollow: true, line, lc: INK });
/** 그림이 든 칸(선생님 사진으로 바꿔 넣을 수 있다) */
const panel = (s, id, x, y, w, h, more = {}) => { s.photo(`comic-${id}`, x + 0.3, y + 0.3, w - 0.6, h - 0.6, { alt: ALT[id], ...more }); return edge(s, x, y, w, h); };
/** 이야기를 적는 네모. 글의 높이에 맞춰 커진다. 돌려주는 값은 아래 끝 */
const note = (s, words, x, y, w, size, { fill = WHITE, color = INK, lh = 1.36, pad = size * 0.55, line = 0.5, ...more } = {}) => {
  const h = words.split('\n').length * size * lh + pad * 1.5;
  s.rect(x, y, w, h, fill, { line, lc: INK }); s.text(words, x + pad, y + pad * 0.75, w - pad * 2 + 1, size, { bold: true, color, lh, fit: false, ...more });
  return y + h;
};
/** 두 점을 잇는 띠 */
const bar = (s, [x1, y1], [x2, y2], thick, color) => { const len = Math.hypot(x2 - x1, y2 - y1); return s.rect((x1 + x2 - len) / 2, (y1 + y2 - thick) / 2, len, thick, color, { rot: Math.round((Math.atan2(y2 - y1, x2 - x1) * 1800) / Math.PI) / 10 }); };
/** 장 둘레를 희게 비우고 큰 칸 하나를 두른다 */
const frame = (s, m = M) => { const { H } = s; s.rect(0, 0, 100, H, WHITE, { hollow: true, line: m + 0.2, lc: WHITE }); return edge(s, m, m, 100 - m * 2, H - m * 2); };
const small = (s) => s.pick(3, 3.4, 4.3);

// 1. 표지: 화면 전체가 한 칸. 소리와 플라스크와 마개가 테두리를 넘어간다
function cover(a) {
  const s = sheet(a), { H } = s, t = small(s), who = '6학년 3반 과학 안전 수업', when = '2027년 5월 14일 금요일';
  if (s.mode === 'wide') {
    const high = H > 60, cy = high ? 31 : 23.6;
    s.photo('comic-burst', 1.7, 1.7, 96.6, H - 3.4, { at: [0.5, high ? 0.54 : 0.53], alt: ALT.burst });
    frame(s);
    s.rect(M, H - M - 11.6, 100 - M * 2, 11.6, INK);
    note(s, `${who}\n${when}`, M, M, 34.8, 3);
    s.cutout('comic-erupt', -4, H - 41, 48, { alt: ALT.erupt });
    head(s, '과학실에서 생긴 일', 23.4, H - M - 10.6, 74, 8.9, { color: WHITE, fit: false });
    loud(s, '펑', 54.6, cy, 30, { rot: -8 }); loud(s, '!', 75.4, cy - 1, 30, { rot: 9 });
    s.cutout('comic-stopper', 80.4, -2.2, 20.5, { alt: ALT.stopper });
    return s.items;
  }
  const one = a > 0.9, four = !one && H < 130, low = s.pick(0, one ? 22 : 43, 50), y = H - low, cy = s.pick(0, one ? 32 : four ? 34 : 41, 51), w = s.pick(0, one ? 53 : four ? 52 : 60, 72), title = s.pick(0, one ? 8.6 : 12.4, 14);
  const hh = y - 0.7, S = Math.max(100, 2 * cy, 2 * (y - cy) + 2);   // 불꽃의 한가운데가 소리 글자 뒤에 오게 자른다. S 는 그림 전체의 크기
  s.photo('comic-burst', 1.7, 1.7, 96.6, hh, { at: [0.5, 0.5 + (1.7 + hh / 2 - cy) / S], zoom: S / Math.max(96.6, hh), alt: ALT.burst });
  frame(s);
  loud(s, '펑', s.pick(0, one ? 45 : 43, 41), cy, 30, { rot: -8 }); loud(s, '!', s.pick(0, one ? 66.4 : 64.6, 62.6), cy - 1, 30, { rot: 9 });
  s.cutout('comic-erupt', s.pick(0, -5, -8), y + 2 - w / plateRatio('comic-erupt'), w, { alt: ALT.erupt });
  s.cutout('comic-stopper', s.pick(0, one ? 71 : 66, 61), s.pick(0, one ? -2 : 0, 4), s.pick(0, one ? 28 : 34, 40), { alt: ALT.stopper });
  s.rect(0, y, 100, low, INK);
  if (one) { head(s, '과학실에서 생긴 일', M + 3, y + 3, 90, title, { color: WHITE, fit: false }); s.text(who, M + 3.2, y + 14.2, 46, t, { bold: true, color: WHITE, fit: false }); s.text(when, 50, y + 14.2, 43.4, t, { bold: true, color: WHITE, align: 'r', fit: false }); }
  else { head(s, '과학실에서\n생긴 일', M + 3, y + 4, 90, title, { color: WHITE, fit: false, lh: 1.02 }); s.text(`${who}\n${when}`, M + 3.2, y + 4 + title * 2.04 + s.pick(0, 2, 3), 80, t, { bold: true, color: WHITE, lh: s.pick(0, 1.3, 1.35), fit: false }); }
  return s.items;
}

// 2. 1분 동안 생긴 일: 크기가 다른 네 칸. 급한 칸일수록 크고, 마지막 칸은 화면 끝까지 넘친다
const FIRST = '화요일 3교시\n식초를 부었어요', LAST = '1분 뒤\n마개가 천장을 쳤어요', SAFE = '다친 사람은 없었어요';
function minute(a) {
  const s = sheet(a), { H } = s, t = small(s);
  if (s.mode === 'wide') {
    const x2 = 28.6, x3 = 54, w1 = x2 - M - G, w2 = x3 - x2 - G, high = H > 60, cut = high ? 34 : 27, tall = H - M * 2;
    panel(s, 'pour', M, M, w1, tall, { at: [0.36, 0.62], zoom: high ? 1 : 1.04 });
    panel(s, 'press', x2, M, w2, cut - M, { at: [0.3, 0.27], zoom: 1.3 });
    panel(s, 'neck', x2, cut + G, w2, H - M - cut - G, { at: [0.62, 0.9], zoom: high ? 1.6 : 2 });
    s.photo('comic-fly', x3, 0, 100 - x3, H, { at: [0.5, 0.4], alt: ALT.fly });
    note(s, FIRST, M, M, w1, t);
    loud(s, '주\n르\n르', 9.4, H - (high ? 20 : 17.4), 8.8, { color: INK, stroke: WHITE, lh: 0.96, rot: 5 });
    loud(s, '꾹', x2 + 5.4, high ? 13 : 10.4, 9.2, { color: INK, stroke: WHITE, rot: -10 });
    loud(s, '부글부글', x2 + w2 / 2, H - 9.6, 6.2, { color: INK, stroke: WHITE, rot: -5 });
    note(s, LAST, x3 + 3, M, 30.4, t);
    loud(s, '피융!', 76.6, H - (high ? 21 : 19.2), 16.5, { rot: -8 });
    note(s, SAFE, 100 - M - 30.4, H - M - 5.7, 30.4, t);
    return s.items;
  }
  const one = a > 0.9, w1 = s.pick(0, 31.4, 38.6), x2 = M + w1 + G, w2 = 100 - M - x2, low = H * s.pick(0, 0.53, 0.52), cut = M + (low - M) * 0.52, n = s.pick(0, one ? 9 : 11, 12), top = low + G;
  panel(s, 'pour', M, M, w1, low - M, { at: [0.4, 0.62], zoom: one ? 1.1 : 1 });
  panel(s, 'press', x2, M, w2, cut - M, { at: [0.3, 0.3], zoom: one ? 1.12 : 1 });
  panel(s, 'neck', x2, cut + G, w2, low - cut - G, { at: [0.62, 0.92], zoom: s.pick(0, one ? 1.5 : 1.3, 1.1) });
  s.photo('comic-fly', 0, top, 100, H - top, { at: [0.5, 0.36], alt: ALT.fly });
  note(s, FIRST, M, M, w1, t);
  loud(s, '주\n르\n르', M + n * 0.66, low - n * 1.85, n * s.pick(0, 0.92, 1.02), { color: INK, stroke: WHITE, lh: 0.96, rot: 5 });
  loud(s, '꾹', x2 + n * 0.7, M + n * s.pick(0, 0.9, 1.1), n * s.pick(0, 1.4, 1.3), { color: INK, stroke: WHITE, rot: -10 });
  loud(s, '부글부글', x2 + w2 / 2, low - n * 0.7, n * 1.1, { color: INK, stroke: WHITE, rot: -5 });
  note(s, LAST, M, top + s.pick(0, 3, 5), s.pick(0, 35, 44), t);
  loud(s, '피융!', 46, H - s.pick(0, one ? 17 : 21, 29), s.pick(0, one ? 20 : 26, 28), { rot: -8 });
  note(s, SAFE, 100 - M - s.pick(0, 35, 44), H - M - t * 1.9, s.pick(0, 35, 44), t);
  return s.items;
}

// 3. 왜 터졌을까: 큰 칸 하나와 말풍선 하나
function why(a) {
  const s = sheet(a), { H } = s, t = small(s), words = '식초와 탄산수소 나트륨이 만나면\n이산화 탄소가 계속 생겨요.\n마개를 막자 기체가 꽉 눌렸어요.';
  const balloon = (x, y, w, h, n) => { s.shape('bubble2', x, y, w, h, WHITE, { line: 1.1, lc: INK, fx: true }); loud(s, '나갈 데가\n없어!', x + w * 0.5, y + h * 0.4, n, { color: INK, stroke: null, lh: 1.14 }); };
  if (s.mode === 'wide') {
    s.photo('comic-neck', 1.7, 1.7, 96.6, H - 3.4, { at: [H > 60 ? 0.62 : 0.5, 0], alt: ALT.neck }); frame(s);
    balloon(7, 6.2, 39, H > 60 ? 38 : 30.6, 7);
    note(s, words, M, H - M - 3 * 4.905, 44.6, 3);
    return s.items;
  }
  const one = a > 0.9, ph = s.pick(0, one ? 77 : a > 0.75 ? 92 : 106, 122);
  s.rect(1.7, 1.7, 96.6, H - 3.4, PINK);
  s.photo('comic-neck', 1.7, H - ph, 96.6, ph - 1.7, { at: [s.pick(0, one ? 0.52 : 0.6, 0.61), 0], alt: ALT.neck }); frame(s);
  const y = s.pick(0, one ? 7 : 8, 14); balloon(7, y, s.pick(0, one ? 48 : 62, 74), H - ph - y + s.pick(0, one ? 26 : 16, 12), s.pick(0, one ? 9 : 10.8, 13));
  note(s, words, M, H - M - t * 4.905, s.pick(0, 55, 69), t);
  return s.items;
}

// 4. 견주기: 비스듬히 자른 두 칸
function two(a) {
  const s = sheet(a), { H } = s, t = small(s), wide = s.mode === 'wide', bad = '기체가 갈 곳이 없어\n마개가 튀어 나가요.', good = '기체가 풍선에\n모여 부풀어요.';
  // 비스듬한 틈: 가로 화면은 위아래로, 긴 화면은 옆으로 지난다. p, q 는 칸 테두리와 만나는 두 점
  const lean = wide ? H * 0.095 : 5, [p, q] = wide ? [[50 + lean, M], [50 - lean, H - M]] : [[M, H * 0.5 + lean], [100 - M, H * 0.5 - lean]];
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / len, (q[1] - p[1]) / len], n = wide ? [-u[1], u[0]] : [-u[1], u[0]], side = wide ? -1 : 1, mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], far = wide ? 62 : H * 0.62;
  const move = ([x, y], d, e = 0) => [x + n[0] * d + u[0] * e, y + n[1] * d + u[1] * e];
  s.rect(1.7, 1.7, wide ? 60 : 96.6, wide ? H - 3.4 : H * 0.6, MAG);
  if (wide) s.cutout('comic-press', 24, H > 60 ? 14 : 8, H > 60 ? 42 : 38.4, { alt: ALT.press });
  else s.cutout('comic-press', 97 - s.pick(0, a > 0.9 ? 41 : 54, 64), s.pick(0, a > 0.9 ? 5 : 9, 20), s.pick(0, a > 0.9 ? 41 : 54, 64), { alt: ALT.press });
  bar(s, move(mid, side * (far / 2 + 0.3), -60), move(mid, side * (far / 2 + 0.3), 60), far, WHITE);
  frame(s);
  bar(s, move(p, 0, -5), move(q, 0, 5), G, WHITE); bar(s, move(p, 0, 1), move(q, 0, -1), G + 0.4, WHITE);   // 뒤의 것은 칸 안쪽에서만 조금 넓혀 자홍 바탕이 실낱처럼 비치지 않게
  for (const d of [-1, 1]) bar(s, move(p, (d * (G + EDGE)) / 2, 0.5), move(q, (d * (G + EDGE)) / 2, -0.5), EDGE, INK);
  if (wide) {
    const high = H > 60;
    s.cutout('comic-balloon', high ? 69.6 : 71.4, high ? 10 : 1.2, high ? 28 : 26, { alt: ALT.balloon });
    head(s, '꽉 막으면', 6.8, 7, 34, 7, { color: WHITE });
    s.text(bad, 6.8, 16, 32, 3.2, { bold: true, color: WHITE, fit: false });
    loud(s, '둥실', 64.4, high ? 16 : 14, 8, { color: INK, stroke: null, rot: -10 });
    head(s, '풍선을\n씌우면', 51.6, H - (high ? 34 : 31), 30, 7);
    s.text(good, 51.8, H - 14.8, 32, 3.2, { bold: true, color: INK, fit: false });
    return s.items;
  }
  const one = a > 0.9, big = s.pick(0, one ? 9 : 12, 14.4), bw = s.pick(0, one ? 24.6 : 31, 41), body = s.pick(0, 3.6, 4.6), top = s.pick(0, 8, 14), down = H * 0.5 + s.pick(0, one ? 13 : 18, 26);
  s.cutout('comic-balloon', 95 - bw, H - M - 1 - bw / plateRatio('comic-balloon'), bw, { alt: ALT.balloon });
  head(s, '꽉\n막으면', 7.6, top, 60, big, { color: WHITE, fit: false }); s.text(bad, 7.6, top + big * 2.24 + 2, 50, body, { bold: true, color: WHITE, fit: false });
  head(s, '풍선을\n씌우면', 7.6, down, 60, big, { fit: false }); s.text(good, 7.6, down + big * 2.24 + 2, 50, body, { bold: true, color: INK, fit: false });
  return s.items;
}

// 5. 표: 소리마다 바로 할 일
const HELP = [['쨍그랑', '유리가\n깨지면', '손대지 말고 물러나서\n선생님을 불러요'], ['앗 뜨거', '손을 데면', '흐르는 시원한 물로\n20분 넘게 식혀요'], ['따끔', '눈에 약품이\n튀면', '비비지 말고 물로\n15분 넘게 씻어요'], ['화르르', '옷에 불이\n붙으면', '뛰지 말고 멈춰서\n바닥에 엎드려 굴러요']];
function help(a) {
  const s = sheet(a), { H } = s, t = small(s);
  const grid = (x, y, w, h, cols, n) => {
    const k = w / cols.reduce((m, c) => m + c, 0);
    s.table(HELP.map(([, b, c]) => ['', b, c]), x, y, w, h, { cols, size: t, align: 'l', line: 0.45, lc: INK, color: INK, looks: Object.fromEntries(HELP.map((_, i) => [`${i}:1`, { bold: true }])) });
    HELP.forEach(([word], i) => loud(s, word, x + (cols[0] * k) / 2, y + (h / 4) * (i + 0.5), n, { color: MAG, stroke: null, w: cols[0] * k }));
  };
  if (s.mode === 'wide') {
    const high = H > 60, x = 29;
    panel(s, 'tap', M, M, x - M - G, H - M * 2, { at: [0.56, 0.6] });
    loud(s, '쏴\n아', 7.4, high ? 24 : 18, 10.5, { color: INK, stroke: WHITE, rot: -6, lh: 0.96 });
    head(s, '이 소리가 나면', x - 0.3, M - (high ? 0.8 : 1.2), 66, high ? 9 : 7.2);
    const y = high ? 17 : 11; grid(x, y, 100 - M - x, H - M - y - 0.35, [16.6, 18.8, 32.2], 5);
    return s.items;
  }
  const one = a > 0.9, tall = s.mode === 'tall', x = tall ? M : 43, y = tall ? 34 : M, h = s.pick(0, one ? 33 : a > 0.75 ? 44 : 50, 50), top = y + h + G + 1;
  panel(s, 'tap', x, y, 100 - M - x, h, { at: [0.55, 0.72] });
  loud(s, '쏴아', x + (tall ? 18 : 10), y + h - (tall ? 12 : one ? 8 : 9), s.pick(0, one ? 11 : 13, 18), { color: INK, stroke: WHITE, rot: -8 });
  head(s, tall ? '이 소리가\n나면' : '이\n소리가\n나면', M, tall ? 6 : y - 1, 60, s.pick(0, one ? 10 : 13, 13), { fit: false, lh: 1.04 });
  grid(M, top, 100 - M * 2, H - M - top, tall ? [22, 27, 44.2] : [24, 28, 41], s.pick(0, 6.4, 6.6));
  return s.items;
}

// 6. 막대 차트: 가장 많이 난 소리
function count(a) {
  const s = sheet(a), { H } = s, t = small(s), words = '지난해 과학실에서\n아차 했던 일 32번을\n소리로 적었어요.';
  const data = { kind: 'bar', labels: ['쨍그랑', '앗 뜨거', '따끔', '쿵', '펑'], series: [{ name: '횟수', values: [12, 9, 6, 4, 1] }], unit: '번', colors: [INK], color: INK };
  if (s.mode === 'wide') {
    const x = 31.4, y = H > 60 ? 17 : 12.6;
    edge(s, x, y, 100 - M - x, H - M - y);
    s.chart(x + 2.4, y + 6.4, 100 - M - x - 3.2, H - M - y - 7.2, data);
    s.text(words, 62, y + 3, 32, 3, { bold: true, align: 'r', fit: false });
    s.cutout('comic-smash', 1, H - M - 34.4, 37, { alt: ALT.smash });
    loud(s, '쨍그랑!', 31, H > 60 ? 13 : 10.2, 16, { color: MAG, rot: -5 });
    return s.items;
  }
  const one = a > 0.9, big = s.pick(0, one ? 21 : 25, 27), bw = s.pick(0, one ? 38 : a > 0.75 ? 48 : 56, 74), y = s.pick(0, big * 0.98, big) + bw / plateRatio('comic-smash') + s.pick(0, 0, 8), cy = s.pick(0, big * 0.66, big * 0.9);
  edge(s, M, y, 100 - M * 2, H - M - y);
  s.chart(M + 2, y + t * 2, 96 - M * 2, H - M - y - t * 2 - 1, data);
  s.text(words, 44, y + t * 1.1, 49, t, { bold: true, align: 'r', fit: false });
  s.cutout('comic-smash', s.pick(0, 53, 45) - bw / 2, y - bw / plateRatio('comic-smash') + 1.6, bw, { alt: ALT.smash });
  loud(s, '쨍그랑!', 50, cy, big, { color: MAG, rot: -5 });
  return s.items;
}

// 7. 활동지: 말풍선이 빈 세 칸
const TODO = '안전하게 끝나는 장면을 그리고\n말풍선에 할 말을 적어요.';
function draw(a) {
  const s = sheet(a), { H } = s, t = small(s);
  const empty = (x, y, w, h, more) => s.shape('bubble2', x, y, w, h, WHITE, { line: 0.8, lc: INK, ...more });
  if (s.mode === 'wide') {
    const y = H > 60 ? 18 : 14.4, h = H - M - y, x2 = 27, x3 = 54;
    head(s, '마지막 칸을 그려요', M - 0.3, M - 0.6, 60, 8);
    s.text('이름', 70, 6.4, 8, 3, { bold: true }); s.rule(76, 10, 100 - M - 76, INK, 0.45);
    panel(s, 'pour', M, y, x2 - M - G, h, { at: [0.4, 0.85], zoom: 1.1 });
    panel(s, 'press', x2, y, x3 - x2 - G, h, { at: [0.34, 0.16], zoom: 1.12 });
    edge(s, x3, y, 100 - M - x3, h);
    empty(4.6, y - 2.4, 20.6, 16.4); empty(29, H - M - 14.4, 21.4, 13, { fy: true });
    s.text(TODO, x3 + 2.6, H - M - 10.2, 43, 3, { bold: true, fit: false });
    return s.items;
  }
  const one = a > 0.9, big = s.pick(0, 12, 12.4), y0 = s.pick(0, M - 1, 8), y = y0 + big * 1.12 + s.pick(0, 2.4, 5), cut = y + (H - M - y) * s.pick(0, one ? 0.47 : 0.48, 0.45), half = (100 - M * 2 - G) / 2, x2 = M + half + G, bw = half * 0.68, bh = bw * 0.7;
  head(s, '마지막 칸을 그려요', M - 0.4, y0, 98, big, { fit: false });
  panel(s, 'pour', M, y, half, cut - y, { at: [0.5, one ? 0.56 : 0.62] }); panel(s, 'press', x2, y, half, cut - y, { at: [0.3, 0.36], zoom: one ? 1.2 : 1.16 });
  empty(M + half - bw - 1.6, cut - bh - 2, bw, bh, { fx: true, fy: true }); empty(x2 + 1.6, one ? cut - bh - 2 : y + 2, bw * (one ? 0.8 : 0.9), bh * (one ? 1 : 0.9), one ? { fy: true, fx: true } : { fx: true });
  edge(s, M, cut + G, 100 - M * 2, H - M - cut - G);
  s.text(TODO, M + 3, H - M - t * 3.3, 60, t, { bold: true, fit: false });
  s.text('이름', 62, H - M - t * 2, 12, t, { bold: true }); s.rule(62 + t * 2.3, H - M - t * 0.8, 31.6 - t * 2.3, INK, 0.5);
  return s.items;
}

// 8. 마무리: 소리 없는 넓은 칸
function calm(a) {
  const s = sheet(a), { H } = s, t = small(s);
  if (s.mode === 'wide') {
    panel(s, 'quiet', M, M, 100 - M * 2, H - M * 2, { at: [H > 60 ? 0.57 : 0.52, 0.5] });
    loud(s, '조용', 84.6, H > 60 ? 38 : 31, 5, { color: MAG, stroke: WHITE });
    s.text('오늘은 아무 소리도 나지 않았어요.', M + 3.4, H - 9.4, 50, 3.2, { bold: true });
    s.text('5월 28일에 다시 실험해요.', 55, H - 9.35, 38, 3.1, { align: 'r', fit: false });
    return s.items;
  }
  const one = a > 0.9, y = s.pick(0, one ? 8 : H * 0.13, H * 0.235), h = s.pick(0, one ? 58 : 66, 68), big = s.pick(0, one ? 5.8 : 7, 8);
  panel(s, 'quiet', M, y, 100 - M * 2, h, { at: [0.57, 0], zoom: 1.06 });
  loud(s, '조용', 87, y + h * 0.48, s.pick(0, 6.4, 7), { color: MAG, stroke: WHITE });
  const under = y + h + s.pick(0, one ? 3 : 5, 7);
  s.text('오늘은 아무 소리도\n나지 않았어요.', M, under, 93, big * 1.15, { bold: true, fit: false });
  s.text('5월 28일에 다시 실험해요.', M, under + big * 3 + s.pick(0, one ? 1 : 2.4, 3), 92, s.pick(0, one ? 3.4 : 4, 5), { fit: false });
  return s.items;
}

export const COMIC = deck('comic', '펑! 만화 칸', '주제 테마', '실험 안전 수업이나 갈등 장면 이야기, 흉내 내는 말 수업에 써요', '만화 과학 실험 안전 의성어 흉내말 말풍선 국어 장면 이야기 흑백', [
  ['cover', '펑! 표지', WHITE, cover],
  ['minute', '1분 동안 네 칸', WHITE, minute],
  ['why', '왜 터졌을까', WHITE, why],
  ['two', '막으면, 씌우면', WHITE, two],
  ['help', '이 소리가 나면', WHITE, help],
  ['count', '가장 많이 난 소리', WHITE, count],
  ['draw', '마지막 칸 그리기', WHITE, draw],
  ['calm', '소리 없는 칸', WHITE, calm],
]);
