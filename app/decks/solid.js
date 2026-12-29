// '쌓고 펼치고': 색을 칠한 나무 입체도형이 이끄는 수학 수업. 중학교 1학년이 네 시간 동안 입체도형을 펼치고, 세고, 자르고, 채운다(2027년 10월).
// 글꼴은 굵은 본고딕 하나, 글자는 아주 큰 것과 작은 것(3 안팎) 두 가지뿐이다. 바탕은 회색 다음에 파랑, 빨강, 노랑이 한 번씩 가득 찬다.
// 그림(app/plates/solid-*.webp)의 맨 위는 아래 바탕색과 같은 색이라, 그림 위로 바탕이 그대로 이어진다.
import { sheet, deck } from './kit.js';
import { plateRatio } from '../plates/index.js';

const GRAY = '#E9EAED', INK = '#14161B', RED = '#D71E1A', BLUE = '#183AA0', YELLOW = '#F8BF19', WHITE = '#FFFFFF';
const BIG = { bold: true, lh: 1.08 };
const L1 = 5;                                   // 왼쪽 기준선
const edge = (s) => s.pick(4.6, 5.4, 11);       // 위아래 여백
const small = (s) => s.pick(3, 3.4, 4.4);

const ALT = {
  cover: '노란 공 하나 위에서 균형을 잡은 빨간 육각기둥과 그 끝에 쌓은 정육면체, 공, 원판, 원뿔',
  blue: '온통 파란 방에 쌓아 놓은 직육면체와 원기둥, 삼각기둥, 원뿔, 사각뿔, 그리고 맨 위의 노란 공',
  net: '펼쳐지다 멈춘 흰 종이 정육면체',
  tower: '아래에서부터 육각기둥, 오각기둥, 정육면체, 삼각기둥, 사각뿔을 쌓은 탑',
  cuts: '가로, 세로, 비스듬히 잘라 나뭇결이 보이는 파란 원기둥 세 개',
  cone: '노란 원뿔', ball: '빨간 공', drum: '흰 원기둥',
  fold: '상자로 접히고 있는 빨간 전개도',
  cubes: '뒤쪽 모서리로 갈수록 높아지게 쌓은 쌓기나무 열네 개',
};

/**
 * 그림을 높이 ph 로 장 아래에 붙인다. 그림에서 가로로 fx(0~1)인 자리가 장의 cx 에 온다. 그림보다 위는 바탕색이 잇는다.
 * low: 그림을 이만큼 아래로 내린다(음수면 그만큼 띄우고, 그 아래도 바탕색이 잇는다). 돌려주는 값은 그림 속의 자리(가로, 세로 0~1)를 장의 자리로 바꾸는 함수
 */
const ground = (s, id, alt, { ph, fx = 0.5, cx = 50, low = 0 }) => {
  const pw = Math.max(100, ph * plateRatio(id)), high = pw / plateRatio(id), left = Math.min(0, Math.max(100 - pw, cx - fx * pw)), y = s.H + low - high, top = Math.max(0, y), h = Math.min(s.H, y + high) - top;
  const cw = 100 / pw, ch = h / high, frame = 100 / h, own = plateRatio(id);
  s.photo(id, 0, top, 100, h, { at: [(50 - left) / pw, (top - y) / high + ch / 2], zoom: Math.max(1, frame < own ? 1 / ch : 1 / cw), alt });
  return (u, v) => [left + u * pw, y + v * high];
};

// 1. 표지: 제목이 빨간 기둥 위에 올라선다
function cover(a) {
  const s = sheet(a), { H } = s, t = small(s);
  if (s.mode === 'wide') {
    const at = ground(s, 'solid-cover', ALT.cover, { ph: 56.25 }), stand = at(0, 37 / 56.25)[1], size = 20.4;
    s.text('입체도형', 4, stand - size * 1.105, 90, size, { ...BIG, lh: 1.2, color: INK, fit: false });
    s.text('새봄중학교\n1학년 4반 수학', L1, edge(s), 30, t, { bold: true, color: INK, lh: 1.42 });
    s.text('2027년 10월 18일부터\n네 번의 수업', 41.5, edge(s), 34, t, { bold: true, color: INK, lh: 1.42 });
    return s.items;
  }
  const one = H < 112, drop = s.pick(0, one ? 57 : H < 130 ? 36 : 27, 0), stand = 126 - drop, size = s.pick(0, one ? 24 : 28, 29);
  s.photo('solid-tall', 0, 0, 100, H, { at: [0.5, (drop + H / 2) / 177.78], alt: ALT.cover });
  s.text('입체\n도형', 4, stand - size * 2.19, 62, size, { ...BIG, color: INK });
  s.text('새봄중학교 1학년 4반 수학\n2027년 10월 18일부터 네 번의 수업', L1, s.pick(0, edge(s), 13), 90, t, { bold: true, color: INK, lh: 1.42 });
  return s.items;
}

// 2. 차례: 낱말 네 개가 네 번의 수업이다
const PLAN = [['펼치기', '10월 18일 월요일', '정육면체의 전개도'], ['세기', '10월 20일 수요일', '꼭짓점, 모서리, 면'], ['자르기', '10월 22일 금요일', '원기둥의 단면'], ['채우기', '10월 25일 월요일', '원뿔, 구, 원기둥']];
function plan(a) {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', tall = s.mode === 'tall', one = !wide && H < 112, t = one ? 3.2 : small(s);
  const pw = s.pick(40, 40, 100), ph = tall ? H * 0.47 : H;
  s.photo('solid-blue', 0, 0, pw, ph, { at: [s.pick(0.5, 0.45, 0.5), s.pick(0.5, 0.5, 0.32)], alt: ALT.blue });
  const x = tall ? L1 : pw + L1, top = s.pick(3.6, 4, ph + 5), row = (H - top - s.pick(2.4, 3, 9)) / 4, size = s.pick(Math.min(9.2, row * 0.76), one ? 8.9 : 13, 13), x2 = s.pick(72.6, x, 47);
  PLAN.forEach(([what, when, about], i) => {
    const y = top + row * i, word = { ...BIG, lh: 1.2, color: i ? INK : BLUE }, line = { color: INK, lh: 1.4 };
    if (i) s.rule(x, y, 95 - x, INK, 0.2);
    if (wide || tall) { s.text(what, x, y + (row - size * 1.2) / 2, x2 - x - 1, size, word); s.text(`${when}\n${about}`, x2, y + (row - t * 2.8) / 2, 98 - x2, t, line); return; }
    const e = s.text(what, x - 0.4, y + (row - size * 1.2 - t * 2.8) / 2, 50, size, word);
    s.text(`${when}\n${about}`, x, e, 50, t, line);
  });
  return s.items;
}

// 3. 큰 한마디: 빨간 바탕에 펼쳐지다 멈춘 흰 상자
function net(a) {
  const s = sheet(a), { H } = s, t = small(s), wide = s.mode === 'wide', one = !wide && H < 112;
  const note = '한 모서리가 5cm인 정육면체라면\n한 장의 넓이는 5 × 5 = 25cm²,\n겉넓이는 25 × 6 = 150cm²입니다.';
  ground(s, 'solid-net', ALT.net, { ph: s.pick(H > 62 ? 62 : 56.25, one ? 57 : H < 130 ? 66 : 74, 86), fx: 0.71, cx: s.pick(71, one ? 70 : 62, 56), low: s.pick(0, 0, -5) });
  const e = s.text('펼치면\n여섯 장', L1 - 0.6, s.pick(edge(s) - 1.4, 3.6, 11), 92, s.pick(13.7, one ? 15.4 : H < 130 ? 21 : 24, 27), { ...BIG, color: WHITE });
  s.text(note, L1, wide ? H - edge(s) - t * 1.5 * 3 : e + s.pick(0, 1.2, 4), s.pick(50, 90), t, { color: WHITE, bold: true, lh: 1.5 });
  return s.items;
}

// 4. 표: 탑의 층과 표의 줄이 나란하다
const COUNT = [['', '꼭짓점', '모서리', '면'], ['사각뿔', '5', '8', '5'], ['삼각기둥', '6', '9', '5'], ['정육면체', '8', '12', '6'], ['오각기둥', '10', '15', '7'], ['육각기둥', '12', '18', '8']];
function tower(a) {
  const s = sheet(a), { H } = s, t = small(s), wide = s.mode === 'wide', looks = {};
  COUNT.forEach((line, r) => line.forEach((_, c) => { looks[`${r}:${c}`] = { bl: 0, br: 0, ...(r === 0 ? { bt: 0 } : {}), ...(r === COUNT.length - 1 ? { bb: 0 } : {}), ...(c === 0 ? { align: 'l', bold: true } : r ? { bold: true, z: s.pick(1.7, 1.5, 1.4) } : {}) }; }));
  const ph = s.pick(Math.min(H, 60), H < 112 ? 76 : H < 130 ? 92 : 100, 116), at = ground(s, 'solid-tower', ALT.tower, { ph, fx: 0.408, cx: s.pick(41, H < 112 ? 18 : 21, 24), low: s.pick(0, 0, -5) });
  const y0 = at(0, 0.169)[1], y1 = at(0, 0.959)[1], row = (y1 - y0) / 5, x = s.pick(53.5, H < 112 ? 35 : 41, 45);
  s.table(COUNT, x, y0 - row * 0.62, 95 - x, row * 5.62, { cols: s.pick([1.34, 1.09, 1.09, 0.62], [1.5, 1.1, 1.1, 0.74], [1.42, 1.16, 1.16, 0.66]), rows: [0.62, 1, 1, 1, 1, 1], size: s.pick(2.7, H < 112 ? 3.4 : 3.3, 3.2), color: INK, lc: INK, line: 0.2, looks });
  // 다섯 줄 모두 꼭짓점 + 면 - 모서리 = 2 다. 표의 수를 고치면 함께 살핀다
  const one = !wide && H < 112, e = s.text(s.pick('층마다\n세어 보면', '층마다\n세어 보면'), L1 - 0.4, s.pick(edge(s) - 0.6, 3.4, 10), s.pick(27, 60), s.pick(6.8, one ? 7.6 : 9, 12), { ...BIG, color: INK });
  const n = s.pick(25, one ? 24 : 30, 30);
  s.text('꼭짓점 + 면 − 모서리\n어느 층이나', L1, e + s.pick(1.4, 1.4, 2.4), s.pick(31, 60), t, { color: INK, bold: true, lh: 1.5 });
  s.text('2', wide ? L1 - 1 : 95 - n * 0.62, wide ? H - edge(s) - n * 0.93 : s.pick(0, 0, 7.4), n * 0.8, n, { bold: true, lh: 1, color: RED });
  return s.items;
}

// 5. 자르기: 같은 원기둥 셋을 다르게 잘랐다
// 이름, 자른 방향, 그림에서 조각의 왼쪽 끝, 긴 장에서 잘라 쓸 가운데(가로, 세로)
const CUTS = [['원', '밑면과 평행하게', 0.05, 0.158, 0.61], ['직사각형', '축을 지나게 세로로', 0.364, 0.498, 0.56], ['타원', '비스듬하게', 0.677, 0.812, 0.573]];
function cuts(a) {
  const s = sheet(a), { H } = s, t = small(s);
  if (a > 0.9) {
    const ph = s.pick(56.25, 63), at = ground(s, 'solid-cuts', ALT.cuts, { ph, fx: s.pick(0.5, 0.45) });
    const e = s.text(s.pick('같은 원기둥을 다르게 자르면', '같은 원기둥을\n다르게 자르면'), L1 - 0.5, s.pick(edge(s) - 1, 5), 95, s.pick(7.5, 12.6), { ...BIG, color: INK });
    s.text('자르는 방향에 따라 단면의 모양이 달라집니다.', L1, e + s.pick(1.2, 1.4), 90, t, { bold: true, color: INK, lh: 1.42 });
    CUTS.forEach(([shape, how, u]) => {
      const [x, y] = at(u, 0.783), e = s.text(shape, x, y, 30, s.pick(5.4, 5.8), { ...BIG, color: INK });
      s.text(how, x + 0.2, e, 30, t, { color: INK, bold: true, lh: 1.4 });
    });
    return s.items;
  }
  // 세로로 긴 장: 왼쪽 기둥에 원기둥을 하나씩 세우고, 이름은 오른쪽 회색 면에 적는다
  const size = s.pick(0, 12, 13), top = s.text('같은 원기둥을\n다르게 자르면', L1 - 0.6, s.pick(0, 4.4, 11), 92, size, { ...BIG, color: INK }) + s.pick(0, 4, 6), row = (H - top) / 3, w = Math.min(54, row * 1.36);
  s.rect(w - 0.2, top, 101 - w, H - top + 1, GRAY);
  CUTS.forEach(([shape, how, , mid, low], i) => {
    const y = top + row * i;
    // 원기둥이 위아래로 잘리지 않게 그림 높이의 0.47 만큼을 담는다
    s.photo('solid-cuts', 0, y, w, row + 0.3, { at: [mid, low], zoom: 1 / 0.47, alt: ALT.cuts });
    if (i) s.rule(w - 0.2, y, 101 - w, INK, 0.2);
    const n = s.pick(0, 10, 9.4), e = s.text(shape, w + 4.6, y + (row - n * 1.08 - t * 1.6) / 2, 48, n, { ...BIG, color: INK });
    s.text(how, w + 5, e + 0.6, 48, t, { color: INK, bold: true, lh: 1.4 });
  });
  return s.items;
}

// 6. 채우기: 부피의 비가 그대로 받침의 높이가 된다
const VOLUME = [['원뿔', '18π cm³'], ['구', '36π cm³'], ['원기둥', '54π cm³']];
function fill(a) {
  const s = sheet(a), { H } = s, t = small(s), wide = s.mode === 'wide', one = !wide && H < 112, looks = {};
  const x = s.pick(41, 0), w = s.pick(18, 100 / 3), short = !wide && H < 130, h = s.pick(H * 0.205, one ? 12.6 : short ? 15.4 : 21, 26);
  const n = s.pick(10, one ? 10.6 : 12.8, 18);
  ['cone', 'ball', 'drum'].forEach((id, i) => {
    const y = H - h * (i + 1), left = x + w * i, d = w * s.pick(1, one ? 0.68 : short ? 0.76 : 0.92, 0.94);
    s.rect(left - (i ? 0.1 : 0), y, w + 0.1, H - y + 1, BLUE);
    // 도형 하나의 자리: 그림 너비의 0.329 만큼, 가운데는 0.171, 0.5, 0.829
    // 그림 속에서 도형이 바닥에 닿는 높이: 공은 조금 더 위에 있어서 따로 적는다
    const pw = d, high = pw / 0.329 / plateRatio('solid-trio');
    s.photo('solid-trio', left + (w - pw) / 2, y - high * (i === 1 ? 0.964 : 0.991), pw, high, { at: [0.171 + 0.329 * i, 0.5], zoom: 1, deco: 'cut', alt: ALT[id] });
    s.text(String(i + 1), left, H - h * 0.5 - n * 0.57, w, n, { bold: true, lh: 1.1, color: WHITE, align: 'c' });
  });
  VOLUME.forEach((_, r) => [0, 1].forEach((c) => { looks[`${r}:${c}`] = { bl: 0, br: 0, ...(r ? {} : { bt: 0 }), ...(r === 2 ? { bb: 0 } : {}), align: c ? 'r' : 'l', bold: true }; }));
  const e = s.text(one ? '부피는 몇 배일까' : '부피는\n몇 배일까', L1 - 0.6, s.pick(edge(s) - 0.8, 4.4, 10), s.pick(38, one ? 90 : 60, 80), s.pick(8.6, one ? 10.4 : 13, 17), { ...BIG, color: INK });
  const e2 = s.text(s.pick('지름과 높이를 6cm로 맞추면\n부피의 비는 1 : 2 : 3입니다.', '지름과 높이를 똑같이 6cm로 맞추면\n부피의 비는 1 : 2 : 3입니다.'), L1, e + 1, s.pick(36, 52, 60), t, { color: INK, lh: 1.5 });
  s.table(VOLUME, L1 - 0.6, wide ? H - edge(s) - 17 : e2 + 2.4, s.pick(32, one ? 44 : 46, 54), s.pick(17, one ? 16 : 20, 27), { cols: [1, 1.3], size: s.pick(3.2, 3.6, 4.6), color: INK, lc: INK, line: 0.2, looks });
  return s.items;
}

// 7. 활동: 모눈에 전개도를 그린다
const CROSS = ['1:2', '2:1', '2:2', '2:3', '2:4', '3:2'];
function draw(a) {
  const s = sheet(a), { H } = s, t = small(s), wide = s.mode === 'wide', one = !wide && H < 112;
  // 모눈은 정사각형 칸으로 떨어지게: 칸의 수를 정하고 남는 자리에 맞춰 칸의 크기를 정한다
  const cols = s.pick(11, one ? 14 : 12, 11), rows = s.pick(H > 62 ? 12 : 10, one ? 8 : H < 130 ? 10 : 12, 12), cell = wide ? Math.min((H - edge(s) * 2) / rows, 53 / cols) : 90 / cols, w = cell * cols, h = cell * rows;
  const x = 95 - w, y = wide ? (H - h) / 2 : H - h - s.pick(0, 5, 11), looks = {};
  CROSS.forEach((k) => { looks[k] = { bgc: RED }; });
  s.rect(x, y, w, h, WHITE);
  s.table(Array.from({ length: rows }, () => Array(cols).fill('')), x, y, w, h, { size: Math.min(2.6, Math.floor(cell / 0.197) / 10), color: INK, lc: '#7F93C9', line: 0.16, looks });
  // 큰 숫자 앞에 접히다 만 상자가 선다
  const n = s.pick(28, 30), top = s.pick(edge(s), 4.8, 12), cw = s.pick(H > 62 ? 35 : 20.6, 34, 48), lines = s.pick(4, 6, 3);
  const text = s.pick('정육면체의 전개도는 모두\n11가지입니다. 돌리거나\n뒤집어 같으면 하나로 세고,\n세 가지를 더 그려 보세요.', '정육면체의 전개도는\n모두 11가지입니다.\n돌리거나 뒤집어\n같으면 하나로 세고,\n세 가지를 더\n그려 보세요.', '정육면체의 전개도는 모두 11가지입니다.\n돌리거나 뒤집어 같으면 하나로 세고,\n세 가지를 더 그려 보세요.');
  s.text('11', L1 - n * 0.06, top - n * 0.19, 40, n, { bold: true, lh: 1.1, color: INK, fit: false });
  s.cutout('solid-fold', s.pick(H > 62 ? 5 : 20, 27, 43), s.pick(H - edge(s) - t * 1.45 * lines - cw * 0.87, one ? 14.4 : 17, 7), cw, { alt: ALT.fold });
  s.text(text, s.pick(L1, 66, L1), s.pick(H - edge(s) - t * 1.45 * lines, top - 0.8, 47), s.pick(38, 34, 88), t, { color: INK, bold: true, lh: 1.45 });
  return s.items;
}

// 8. 마무리: 나가기 전에 푸는 한 문제. 쌓기나무는 층마다 8, 3, 2, 1개다
function cubes(a) {
  const s = sheet(a), { H } = s, t = small(s), wide = s.mode === 'wide', one = !wide && H < 112, x = s.pick(54, L1), x2 = wide ? x : one ? 51 : L1;
  ground(s, 'solid-cubes', ALT.cubes, { ph: s.pick(H > 62 ? 64 : 56.25, one ? 62 : H < 130 ? 61 : 72, 80), fx: 0.29, cx: s.pick(29, H < 130 ? 29 : 32, 36), low: s.pick(0, one ? 0 : -5, -11) });
  const e = s.text('모두\n몇 개?', x - 0.6, s.pick(edge(s) - 1.2, 3.6, 11), 90, s.pick(12.6, one ? 15.4 : H < 130 ? 20 : 22, 27), { ...BIG, color: WHITE });
  s.text('빈칸 없이 쌓았고,\n뒤에 가려진 줄은 없습니다.\n공책에 답을 적고 나가세요.', x2, e + s.pick(1, one ? 6 : 1.2, 4), s.pick(41, one ? 46 : 90, 90), t, { color: WHITE, bold: true, lh: 1.5 });
  // 답은 교과서처럼 거꾸로 적어 둔다. 층마다 센 것을 더한 값이다
  const size = s.pick(2.7, 3, 4), w = size * 12.4;
  s.text('답 8 + 3 + 2 + 1 = 14개', 95 - w, H - s.pick(edge(s) + size * 1.3, one ? 9 : 9, 15), w, size, { color: WHITE, rot: 180 });
  return s.items;
}

export const SOLID = deck('solid', '쌓고 펼치고', '주제 테마', '도형과 숫자를 크게 보여 주는 수학 수업을 할 때', '수학 입체도형 전개도 겉넓이 부피 단면 쌓기나무', [
  ['cover', '표지', GRAY, cover],
  ['plan', '네 번의 수업', GRAY, plan],
  ['net', '큰 한마디', RED, net],
  ['tower', '탑과 표', GRAY, tower],
  ['cuts', '세 가지 단면', YELLOW, cuts],
  ['fill', '부피의 비', GRAY, fill],
  ['draw', '전개도 그리기', GRAY, draw],
  ['cubes', '나가기 전 한 문제', BLUE, cubes],
]);
