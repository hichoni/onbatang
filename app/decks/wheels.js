// '두 바퀴': 흰 종이와 검은 물건 하나, 빨강 하나로 짠 자전거 안전 수업. 5학년 3반이 자전거의 날에 40분 동안 배운다(2027년 4월 22일 목요일).
// 글꼴은 아스타산스 하나, 글자 크기는 셋(BIG, MID, SMALL)뿐이고 모두 왼쪽에서 시작한다. 가로 여섯 칸의 보이지 않는 격자(G)에 맞춘다.
// 그림(app/plates/wheels-*.webp)은 검정 잉크의 망점과 빨강 한 판으로 찍은 사진이다. 그림마다 빨강은 한 군데에만 있다.
import { sheet, deck } from './kit.js';
import { plateRatio } from '../plates/index.js';

const INK = '#111111', RED = '#D91E18', WHITE = '#FFFFFF', ROAD = '#D6D6D6';
const G = [5, 20.33, 35.67, 51, 66.33, 81.67], END = 95;      // 가로로 긴 장의 여섯 칸이 시작하는 자리
const E = [6, 28.75, 51.5, 74.25], EEND = 94;                 // 정사각형과 세로로 긴 장의 네 칸
const FONT = 'asta-sans';
const big = (s) => s.pick(12.4, s.H < 112 ? 16 : 18, 20), mid = (s) => s.pick(5.4, 7, 8.4), small = (s) => s.pick(3, 3.6, 4.5);
const top = (s) => s.pick(4, 5, 11), low = (s) => s.pick(4.6, 6, 12), left = (s) => s.pick(G[0], E[0]);

/** 굵은 아스타산스 글줄의 너비(글자 크기의 배수). 다른 고딕보다 좁다 */
const span = (words) => Math.max(...words.split('\n').map((line) => [...line].reduce((sum, ch) => sum + (ch === ' ' ? 0.26 : /[0-9]/.test(ch) ? 0.6 : /[.,?!]/.test(ch) ? 0.3 : 0.85), 0)));
/** 큰 글. 첫 획이 기준선에 닿도록 조금 당겨 놓는다. 돌려주는 값은 글의 아래 끝 */
const head = (s, words, x, y, size, o = {}) => s.text(words, x - size * 0.02, y - size * 0.16, Math.min(104 - x, size * (span(words) + 0.2)), size, { font: FONT, bold: true, lh: 1.12, color: INK, fit: false, ...o }) - size * 0.1;
/** 작은 글 */
const note = (s, words, x, y, w, o = {}) => s.text(words, x, y, w, small(s), { font: FONT, lh: 1.45, color: INK, fit: false, ...o });
const lines = (s, n, lh = 1.45) => small(s) * lh * n;
/** 가는 가로줄과 세로줄(도형의 너비는 2 보다 좁아지지 않아서 눕힌 줄을 세운다) */
const line = (s, x, y, w, color, thick = 0.3) => s.shape('rect', x, y - thick / 2, w, thick, color);
const stem = (s, x, y0, y1, color, thick = 0.3) => s.shape('rect', x - (y1 - y0) / 2, (y0 + y1) / 2 - thick / 2, y1 - y0, thick, color, { rot: 90 });

const ALT = {
  wheel: '빨간 타이어를 끼운 자전거 바퀴를 바로 앞에서 찍은 흑백 사진',
  chain: '이음 고리 하나만 빨간 자전거 체인을 가까이에서 찍은 흑백 사진',
  top: '바로 위에서 내려다본 자전거',
  spokes: '가운데 축에서 스물네 개의 살이 뻗은 바퀴',
  bell: '손잡이에 달린 자전거 종과 빨간 누름쇠',
  bike: '옆에서 본 검은 자전거. 뒤쪽 반사판만 빨갛다',
  helmet: '빨간 턱 끈을 잠근 흰 자전거 안전모',
};

// 1. 표지: 바퀴가 오른쪽 아래에서 잘려 나간다. 가로로 긴 장에서는 축이 마지막 칸의 선과 맨 아랫줄에 걸린다
function cover(a) {
  const s = sheet(a), { H } = s, x = left(s), one = H < 112;
  const [cx, cy, d] = s.pick([G[5], H - 4.6, 76], one ? [82, 88, 92] : H < 130 ? [78, 106, 116] : [76, 118, 128], [80, 142, 140]);
  s.cutout('wheels-wheel', cx - d / 2, cy - d / 2, d, { alt: ALT.wheel });
  const e = head(s, '두 바퀴도\n차입니다', x, top(s), big(s));
  const when = '2027년 4월 22일\n목요일, 자전거의 날', who = '가람들초등학교\n5학년 3반';
  if (s.mode === 'wide' || one) note(s, `${when}\n${who}`, x, H - low(s) - lines(s, 4) + 0.8, 30); else note(s, `${when}\n${who}`, x, e + s.pick(0, 2.6, 4), 60);
  return s.items;
}

// 2. 오늘 볼 것: 네 줄이 장을 가득 채우고, 오른쪽 끝에 체인이 곧게 내려온다. 네 물음의 차례가 뒤에 오는 쪽의 차례다
const PLAN = [['5분', '언제 내릴까'], ['10분', '어디로 갈까'], ['10분', '무엇을 쓸까'], ['15분', '어디를 볼까']];
function plan(a) {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', x = left(s), size = s.pick(11.6, H < 112 ? 12.6 : 13.4, 13.4), cx = s.pick(G[5], E[3]);
  s.photo('wheels-chain', cx, 0, 100 - cx, H, { at: [s.pick(0.5, H < 112 ? 0.5 : 0.44, 0.39), s.pick(0.36, 0.5)], alt: ALT.chain });
  const y0 = top(s), tall = wide ? size * 0.86 : small(s) * 1.6 + size * 0.86, row = (H - y0 - low(s) - tall) / 3;
  PLAN.forEach(([min, what], i) => {
    const y = y0 + row * i;
    if (wide) { note(s, min, x, y + size * 0.4 - small(s) * 0.72, 12, { bold: true }); head(s, what, G[1], y, size); return; }
    note(s, min, x, y - small(s) * 0.3, 30, { bold: true }); head(s, what, x, y + small(s) * 1.6, size);
  });
  return s.items;
}

// 3. 큰 한마디: 글줄 하나하나가 횡단보도의 흰 줄로 이어진다
function crossing(a) {
  const s = sheet(a), { H } = s, x = left(s), size = s.pick(12.4, 13.6, 14.4), pitch = size * 1.12, y0 = top(s) + s.pick(0.6, 1, 1);
  const bx = s.pick(G[3], E[2] + 3, E[2] + 6), w = 101 - bx, bar = size * 0.7;
  for (let y = y0 + size * 0.055 - pitch; y < H; y += pitch) { const t = y < 1.6 ? -0.5 : y, h = (y + bar > H - 1.6 ? H + 0.5 : y + bar) - t; if (h > 1.6) s.rect(bx, t, w, h, WHITE); }
  const bw = s.pick(H * 0.4, 38, 38), bh = bw / plateRatio('wheels-top');
  s.cutout('wheels-top', bx + (100 - bx - bw) / 2, s.pick((H - bh) / 2, (H - bh) * 0.5), bw, { alt: ALT.top });
  head(s, '횡단보도\n앞에서\n내립니다', x, y0, size, { color: WHITE });
  note(s, s.pick('타면 차, 끌면 걷는 사람으로 봅니다.', '타면 차,\n끌면 걷는\n사람으로 봅니다.'), x, H - low(s) - lines(s, s.pick(1, 3)) + 0.8, s.pick(45, 40), { color: WHITE, bold: true });
  return s.items;
}

// 4. 두 길: 위에서 내려다본 길. 빨강이 자전거가 갈 자리다
function road(a) {
  const s = sheet(a), { H } = s, x = left(s), wide = s.mode === 'wide', t = small(s), m = mid(s);
  const e = head(s, wide ? '어디로\n갈까' : '어디로 갈까', x, top(s), s.pick(12.4, 13.4, 13.4));
  const w = s.pick(28.5, 41.5), xs = s.pick([41, 71.5], [6, 52.5]), hy = s.pick(top(s), e + 3), y0 = hy + t * 1.45 + m * 1.25, foot = s.pick(0, lines(s, 2) + low(s) + 2.6, lines(s, 3) + low(s) + 3), h = H - y0 - foot + (wide ? 1 : 0);
  const roomy = !wide && H > 112, walk = w * (roomy ? 0.2 : 0.24), lane = w * (roomy ? 0.42 : 0.33), car = w - walk - lane;
  const stack = (word, cx, y, color) => s.text([...word].join('\n'), cx - 3, y, 6, t, { font: FONT, bold: true, lh: 1.1, align: 'c', color, fit: false });
  ['있을 때', '없을 때'].forEach((name, i) => {
    const X = xs[i], bw = lane * (H < 112 && !wide ? 0.62 : 0.88), foot = y0 + h - s.pick(3.4, 2), edge = X + car + lane;
    note(s, '자전거도로가', X, hy - t * 0.35, w); head(s, name, X, hy + t * 1.4, m);
    s.rect(X, y0, w, h, '#EDEDED'); s.rect(X, y0, car + lane, h, ROAD);
    s.shape('dash', X + 1.4 - h / 2, y0 + h / 2 - 0.35, h, 0.7, WHITE, { rot: 90 });
    const strip = s.pick(3.6, 3.6, 5); if (i) s.rect(edge - strip, y0, strip, h, RED); else s.rect(edge - lane, y0, lane, h, RED);
    s.cutout('wheels-top', (i ? edge - strip / 2 : edge - lane / 2) - bw / 2, y0 + s.pick(1.6, 2, (h - bw / plateRatio('wheels-top')) * 0.3), bw, { alt: ALT.top });
    stack('차도', X + car * 0.56, foot - t * 2.2, INK); stack('보도', edge + walk / 2, foot - t * 2.2, INK);
    if (!i) stack('자전거도로', edge - lane / 2, foot - t * 5.5, WHITE);
  });
  const law = s.pick('13세가 안 된 어린이는\n보도로 가도 됩니다. 차도에\n가까운 쪽으로 천천히 가고\n걷는 사람 앞에서 멈춥니다.', '13세가 안 된 어린이는 보도로 가도 됩니다.\n차도에 가까운 쪽으로 천천히 가고, 걷는 사람 앞에서 멈춥니다.', '13세가 안 된 어린이는 보도로 가도\n됩니다. 차도에 가까운 쪽으로 천천히\n가고, 걷는 사람 앞에서 멈춥니다.');
  note(s, law, x, H - low(s) - lines(s, s.pick(4, 2, 3)) + 0.8, s.pick(34, 88));
  return s.items;
}

// 5. 표: 길마다 할 일과 까닭
const WAYS = [['어디서', '이렇게', '까닭'], ['보도', '차도 쪽으로 천천히', '걷는 사람이 먼저'], ['모퉁이', '멈춰서 양쪽 보기', '세워 둔 차가 가림'], ['내리막', '앞뒤 브레이크 함께', '앞만 쓰면 넘어짐'], ['밤길', '앞등과 뒷등 켜기', '운전자가 못 봄'], ['여럿이', '한 줄로 가기', '나란히 가면 막힘']];
function ways(a) {
  const s = sheet(a), { H } = s, x = left(s), looks = {};
  WAYS.forEach((line, r) => line.forEach((_, c) => { looks[`${r}:${c}`] = { bl: 0, br: 0, ...(r ? {} : { bt: 0 }), ...(c === 0 || !r ? { bold: true } : {}) }; }));
  const e = head(s, '길마다\n할 일', x, top(s), s.pick(10.6, big(s), 17.4));
  const px = s.pick(0, E[2] + 4), py = s.pick(2.2 + ((H - 5.8) / 6) * 3, 0), pw = s.pick(G[2] - 3.4, 100 - px);
  s.photo('wheels-bell', px, py, pw, s.pick(H - py, e + 2), { at: [0.5, 0.48], alt: ALT.bell });
  const y = s.pick(2.2, e + s.pick(0, 4, 8));
  s.table(WAYS, s.pick(G[2] - 1.5, x), y, s.pick(END - G[2] + 1.5, EEND - x), H - y - low(s) + s.pick(1, 0), { cols: s.pick([1.1, 2.54, 2.44], [1, 2.1, 2.1]), size: s.pick(3, H < 112 ? 3.7 : 3.9, 4.2), font: FONT, align: 'l', color: INK, lc: INK, line: 0.18, looks });
  return s.items;
}

// 6. 차트: 도넛이 타이어가 되고, 살 하나가 한 사람이다
const HAT = { kind: 'donut', labels: ['늘 씀', '가끔 씀', '안 씀', '안 탐'], series: [{ name: '사람 수', values: [9, 8, 5, 2] }], unit: '명', colors: [RED, INK, '#767676', ROAD], color: INK };
/** 도넛을 놓고, 그 구멍에 바퀴살을 맞춘다. 자리는 차트가 그려지는 규칙(src/chart.js 와 editor.css 의 .fc-round)에서 셈한다 */
function ring(s, x, y, w, h) {
  const c = Math.min(w, h) / 100, pie = Math.min(h - 5.4 * c, 0.62 * (w - 6.8 * c)), legend = Math.min(w * 0.054, h * 0.096) * 0.86 * KEY, d = (pie * 200) / 210 * 0.56 / 0.984;
  const cx = x + (w - pie - 3 * c - legend) / 2 + pie / 2, cy = y + 3 * c + (h - 5.4 * c) / 2;
  s.chart(x, y, w, h, HAT); s.cutout('wheels-spokes', cx - d / 2, cy - d / 2, d, { alt: ALT.spokes });
}
const KEY = 5.98;                               // 범례의 너비(범례 글자 크기의 배수)
function hats(a) {
  const s = sheet(a), { H } = s, x = left(s), wide = s.mode === 'wide', one = !wide && H < 112, n = s.pick(20, one ? 26 : 30, 30), m = s.pick(mid(s), one ? mid(s) : H < 130 ? 9.2 : 10.4, 13), many = wide || one;
  const ask = many ? '우리 반 24명에게\n물었습니다. 살 하나가\n한 사람입니다.' : '우리 반 24명에게 물었습니다.\n살 하나가 한 사람입니다.', foot = H - low(s) - lines(s, many ? 3 : 2) + 0.8, end = top(s) + n * 1.02 + m * 2.24 + s.pick(1.2, 1.6, 2);
  if (wide) ring(s, 31, (H - 53) / 2, 68, 53); else { const h = s.pick(0, one ? 56 : H < 130 ? 50 : 62, 66); ring(s, 4, one ? 42.4 : (end + foot - h) / 2, 94, h); }
  const e = head(s, '9명', x, top(s), n, { color: RED });
  head(s, '안전모를\n늘 씁니다', x, e + s.pick(1.2, 1.6, 2), m);
  note(s, ask, one ? E[2] + 4 : x, one ? top(s) + 0.6 : foot, s.pick(32, one ? 44 : 70));
  return s.items;
}

// 7. 활동지: 출발하기 전에 다섯 곳을 살피고 네모에 표시한다
// 이름, 물음, 그림 속의 자리(가로, 세로 0~1)와 가로로 긴 장에서 글이 놓이는 쪽
const PARTS = [['안장', '앉으면 발끝이\n땅에 닿나요?', 0.27, 0.1, 'l'], ['핸들', '똑바른가요?', 0.72, 0.09, 'r'], ['브레이크', '잡으면\n바퀴가\n바로 서나요?', 0.72, 0.42, 'r'], ['타이어', '엄지로 눌러도\n단단한가요?', 0.045, 0.667, 'l'], ['체인', '걸림 없이 도나요?', 0.455, 0.83, 'd']];
function check(a) {
  const s = sheet(a), { H } = s, x = left(s), t = small(s), wide = s.mode === 'wide', one = H < 112, sq = t * 0.95;
  const e = head(s, '출발 전에 다섯 곳', x, top(s), mid(s) * s.pick(1, 1.3, 1.2)), how = '네모에 표시합니다.\n하나라도 아니면 타지 않습니다.';
  const box = (X, y) => s.rect(X, y, sq, sq, WHITE, { line: 0.35, lc: INK });
  const name = (word, X, y) => s.text(word, X, y - t * 0.2, 14, t, { font: FONT, bold: true, color: INK, fit: false });
  if (wide) {
    const bw = H > 62 ? 62 : 57, bx = H > 62 ? 19 : 21.4, by = H > 62 ? 18 : 12.6, bh = bw / plateRatio('wheels-bike');
    s.cutout('wheels-bike', bx, by, bw, { alt: ALT.bike });
    note(s, how, G[3], top(s) - 0.8, 44);
    for (const [word, ask, u, v, way] of PARTS) {
      const px = bx + bw * u, py = by + bh * v, X = way === 'l' ? x : way === 'r' ? G[5] : G[2], y = way === 'd' ? H - low(s) - sq : py - sq / 2;
      box(X, y); name(word, X + sq + 1, y); note(s, ask, way === 'd' ? X + sq + 1 + word.length * t : X, way === 'd' ? y - t * 0.3 : y + t * 1.35, 26);
      if (way === 'd') { stem(s, px, py, y - 1.2, RED); continue; }
      const from = way === 'l' ? X + sq + 1.8 + word.length * t * 0.86 : px, to = way === 'l' ? px : X - 1;
      line(s, from, py, to - from, RED);
    }
    return s.items;
  }
  const bw = s.pick(0, one ? 70 : H < 130 ? 78 : 88, 100), bh = bw / plateRatio('wheels-bike'), y0 = e + s.pick(0, one ? 0 : 12.6, 22), list = y0 + bh + s.pick(0, one ? 1.6 : 4, 9), row = (H - low(s) - list) / 5;
  if (one) note(s, '네모에\n표시합니다.\n하나라도 아니면\n타지 않습니다.', E[3], top(s) + 0.4, 24); else note(s, how, x, e + s.pick(0, 1.4, 3), 88);
  s.cutout('wheels-bike', s.pick(0, (100 - bw) / 2, 0), y0, bw, { alt: ALT.bike });
  s.table(PARTS.map(([word, ask]) => ['', word, ask.replaceAll('\n', ' ')]), x, list, EEND - x, row * 5, { cols: s.pick(1, [0.34, 1.1, 3.2], [0.44, 1.35, 3]), size: t, font: FONT, align: 'l', color: INK, lc: INK, line: 0.18, looks: Object.fromEntries(PARTS.flatMap((_, r) => [0, 1, 2].map((c) => [`${r}:${c}`, { bl: 0, br: 0, ...(c === 1 ? { bold: true } : {}), ...(r === 4 ? { bb: 0 } : {}) }]))) });
  PARTS.forEach((_, i) => box(x, list + row * i + (row - sq) / 2));
  return s.items;
}

// 8. 마무리: 검은 방에 떠 있는 흰 안전모
function buckle(a) {
  const s = sheet(a), { H } = s, x = left(s);
  if (H > 62 && s.mode === 'wide') s.photo('wheels-helmet', 34, H - 54, 66, 54, { at: [0.46, 0.5], alt: ALT.helmet });
  else if (s.mode === 'wide') s.photo('wheels-helmet', 41.4, 0, 58.6, H, { at: [0.49, 0.5], alt: ALT.helmet });
  else { const w = H < 112 ? 88 : H < 130 ? 108 : 126, y = H < 112 ? 34 : H < 130 ? 43 : s.pick(0, H * 0.33, H * 0.36); s.photo('wheels-helmet', Math.max(0, 100 - w), y, Math.min(100, w), w * 0.75, { at: [0.5, 0.5], alt: ALT.helmet }); }
  head(s, '턱 끈까지\n잠급니다', x, top(s), big(s), { color: WHITE });
  note(s, '5월 21일 금요일에\n몇 명이 쓰는지 다시 셉니다.', x, H - low(s) - lines(s, 2) + 0.8, 50, { color: WHITE });
  return s.items;
}

export const WHEELS = deck('wheels', '두 바퀴', '주제 테마', '한 가지 물건을 크게 보여 주며 짧고 또렷하게 말할 때', '자전거 안전 교통안전 안전모 헬멧 횡단보도 안전교육 자전거의날', [
  ['cover', '표지', WHITE, cover],
  ['plan', '오늘 볼 것', WHITE, plan],
  ['crossing', '횡단보도에서는', RED, crossing],
  ['road', '두 가지 길', WHITE, road],
  ['ways', '길마다 할 일', WHITE, ways],
  ['hats', '안전모 차트', WHITE, hats],
  ['check', '출발 전 살펴보기', WHITE, check],
  ['buckle', '마지막 약속', INK, buckle],
]);
