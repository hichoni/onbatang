// 푸른 유리: 고등학교 과학탐구실험 발표 여덟 쪽(2027년). 두꺼운 유리와 물방울이 뒤에 세운 색 띠를 꺾어 보인다.
// 그림(app/plates/glass-*.webp)의 가장자리 색이 장의 바탕색과 같다. 왼쪽 여백 6 과 세로 기준선 29, 52, 75 를 여덟 쪽 내내 쓴다.
import { sheet, family, SOFT } from './kit.js';

const INK = '#0B1446', COBALT = '#1034D0', ICE = '#E6EBEF', SNOW = '#EFF1F5', NIGHT = '#090E44', LILAC = '#DCDAF3', HAZE = '#C9D3F5', WHITE = '#FFFFFF', HAIR = '#8FA4E4', SKY = '#8CC4F0';
const L1 = 6, L2 = 29, L3 = 52, L4 = 75, R = 94;
/** 가는 큰 글 */
const thin = (s, text, x, y, w, size, color = INK, more = {}) => s.text(text, x, y, w, size, { font: SOFT, color, lh: 1.14, ...more });

// 1. 표지: 제목의 끝이 물방울 뒤로 들어간다(같은 자리에 물방울만 한 번 더 겹친다)
function cover(a) {
  const s = sheet(a), { H } = s, alt = '색색의 기둥 앞에 떠 있는 큰 물방울 유리', front = '제목 앞에 떠 있는 물방울 유리';
  const ask = '물컵 속 연필은\n왜 꺾여 보일까', who = '과학탐구실험 발표\n윤슬고등학교 1학년 4반 3모둠\n2027년 11월 24일 수요일';
  const both = (y, h, at, back, title) => { back(); title(); s.photo('glass-bubble', 0, y, 100, h, { at, alt: front, deco: 'cut' }); };
  if (s.mode === 'wide') {
    const flat = H < 62;
    both(0, H, [0.5, 0.5], () => s.photo('glass-drop', 0, 0, 100, H, { alt }), () => thin(s, '꺾이는\n빛', L1 - 1.2, flat ? 0.6 : 4, 62, flat ? 19 : 18.6, INK, { lh: 1.06 }));
    s.text(ask, L2, flat ? 23.8 : 28, 20, 2.8, { bold: true, color: INK, lh: 1.4 });
    s.text('과학탐구실험 발표 2027년 11월 24일\n윤슬고등학교 1학년 4반 3모둠', L1, H - 4.4 - 2.6 * 2.85, 46, 2.6, { color: INK, lh: 1.45 });
    return s.items;
  }
  // 세로로 긴 장: 그림 왼쪽의 빈 벽이 바탕색과 이어져서, 둘째 줄 '빛'이 기둥 옆에 선다
  const one = H < 110, tall = s.mode === 'tall', size = s.pick(0, one ? 26 : 30, 30), y0 = s.pick(0, one ? 1.5 : 4, 11), small = s.pick(0, one ? 2.9 : 3.5, 4.5), foot = s.pick(0, 6, 12);
  const top = y0 + size * 1.06, askY = H - foot - small * (tall ? 6.9 : 6.7), h = one ? H - top + 0.4 : askY - s.pick(0, 3, 5) - top, part = 100 / (h * (16 / 9)), left = Math.min(1 - part, one ? 0.1 : s.pick(0, 0.15, 0.21));
  // 뒤의 기둥은 위아래 끝이 풀린 그림을 따로 깐다(배율은 물방울과 같고 세로로 더 길다). 정사각형에서는 아래가 장 밖으로 나간다
  const at = [left + part / 2, 0.5], long = h * (1100 / 900), end = one ? H + h * 0.17 : top + h + 2;
  both(top, h, at, () => s.photo('glass-pipes', 0, end - long, 100, long, { at, alt }), () => thin(s, '꺾이는\n빛', L1 - 1.4, y0, 96, size, INK, { lh: 1.06 }));
  if (one) s.text(ask, L1, H - foot - small * 8.4, 40, small * 1.12, { bold: true, color: INK, lh: 1.4 });
  else s.text(ask.replace('\n', ' '), L1, askY, 88, small * 1.3, { bold: true, color: INK, lh: 1.36 });
  s.text(who, L1, H - foot - small * 4.35, one ? 41 : 88, small, { color: INK, lh: 1.45 });
  return s.items;
}

// 2. 질문 셋: 3쪽, 4쪽, 8쪽에서 차례로 답한다
const WHY = ['빛은 물에 들어가면\n방향이 바뀔까', '물컵 속 연필은\n어긋나 보일까', '유리구슬 속 세상은\n거꾸로 보일까'];
function why(a) {
  const s = sheet(a), { H } = s, alt = '파란 띠 위에 맺힌 크고 작은 물방울', from = '비 오는 날 창문에\n맺힌 물방울을 보다가\n질문 세 개를 적었습니다.';
  if (s.mode === 'wide') {
    s.photo('glass-dew', 0, 0, L3 - 5, H, { at: [0.6, 0.5], alt });
    thin(s, '왜?', L3 - 2, H < 62 ? -1.2 : 1, 40, H < 62 ? 22.6 : 25, COBALT, { lh: 1.1 });
    const top = H < 62 ? 23.6 : 32, row = (H - 3.4 - top) / 3;
    WHY.forEach((q, i) => { const y = top + row * i; s.rule(L3, y, R - L3, HAIR, 0.14); s.text(q, L3, y + (row - 3 * 2.7) / 2, R - L3, 3, { color: INK, bold: true, lh: 1.35 }); });
    return s.items;
  }
  const one = H < 110, tall = s.mode === 'tall', small = s.pick(0, one ? 3 : 3.4, 4.5), q = s.pick(0, one ? 3.8 : 4.4, 5.6), ph = tall ? 84 : one ? 47 : H * 0.48;
  s.photo('glass-dew', 0, 0, 100, ph, { at: [0.55, 0.52], alt });
  const big = s.pick(0, one ? 25 : 32, 34), y0 = ph + s.pick(0, one ? 1 : 3, 5);
  thin(s, '왜?', L1 - 1.6, y0, 50, big, COBALT, { lh: 1.1 });
  if (!tall) s.text(from, L1, H - 6 - small * 4.5, 38, small, { color: INK, lh: 1.5 });
  else s.text(from, L3, y0 + 9, 46, small * 0.9, { color: INK, lh: 1.5 });
  const x = tall ? L1 : L3 - 3, top = tall ? y0 + big * 1.1 + 2 : ph + s.pick(0, one ? 2 : 4), row = (H - s.pick(0, one ? 3 : 5, 9) - top) / 3;
  WHY.forEach((text, i) => { const y = top + row * i, say = tall ? text.replace('\n', ' ') : text, n = tall ? 1 : 2; if (i || tall) s.rule(x, y, R - x, HAIR, 0.16); s.text(say, x, y + (row - q * 1.35 * n) / 2, R - x, q, { color: INK, bold: true, lh: 1.35 }); });
  return s.items;
}

// 3. 큰 한마디
function slow(a) {
  const s = sheet(a), { H } = s, alt = '남색 벽 앞에서 서로 이어진 물방울 유리', wide = s.mode === 'wide', one = H < 110;
  s.photo('glass-night', 0, 0, 100, H, { at: [s.pick(H < 62 ? 0.5 : 0.44, 0.52, 0.5), 0.5], alt });
  const size = s.pick(H < 62 ? 9.8 : 10.4, one ? 14 : 16, 17), small = s.pick(2.8, one ? 3.2 : 3.6, 4.5);
  thin(s, '빛은\n느려지면서\n꺾입니다', L1 - 0.6, s.pick(3.4, 5, 12), 88, size, WHITE, { lh: wide ? 1.1 : 1.16 });
  s.text('공기에서 물속으로\n비스듬히 들어갈 때\n방향이 바뀝니다.', L1, wide ? H - 5 - small * 4.5 : s.pick(0, 5, 12) + size * 3.48 + s.pick(0, 2, 5), s.pick(30, 40, 50), small, { color: WHITE, lh: 1.5 });
  return s.items;
}

// 4. 물컵: 가는 줄이 물 높이에 맞닿는다. 줄 위는 공기, 아래는 물의 이야기
const WATER = 0.592;                                // 그림에서 물 높이(0~1)
function cup(a) {
  const s = sheet(a), { H } = s, alt = '물이 담긴 컵 속에서 꺾여 보이는 파란 연필', wide = s.mode === 'wide', own = 1100 / 1300;
  const say = '물에서 나오는 빛의 방향이 바뀌어\n연필이 어긋난 자리에 있는 듯 보입니다.';
  if (wide) {
    const flat = H < 62, scale = Math.max(H, (100 - L3 + 1) / own), full = scale * own, w = (full + 100 - L3 + 1) / 2, line = (WATER - 0.5) * scale + H / 2;
    s.photo('glass-cup', 100 - w, 0, w, H, { at: [0, 0.5], alt });      // 왼쪽 끝이 바탕으로 풀린 그림이라 왼쪽은 자르지 않는다
    thin(s, '연필은 곧은데\n꺾여 보입니다', L1 - 0.4, 5, 46, 7, INK, { lh: 1.18 });
    s.rule(L1, line, 100 - w + 0.338 * full - L1, COBALT, 0.2);
    const row = (y, name, speed) => { s.text(name, L1, y + 1.05, 12, 3, { bold: true, color: COBALT }); thin(s, speed, L1 + 9, y + 0.3, 36, 4.4, INK, { lh: 1.2 }); };
    row(line - 7, '공기', '초속 30만 km'); row(line + 1, '물', '초속 22만 5천 km');
    s.text(say, L1, H - 5 - 2.7 * 2.9, 45, 2.7, { color: INK, lh: 1.45 });
    return s.items;
  }
  const one = H < 110, tall = s.mode === 'tall', w0 = one ? 62 : 100 - L2 - 1, ph = tall ? 106 : one ? 62 : H * (H < 130 ? 0.56 : 0.6), scale = Math.max(ph, w0 / own), full = scale * own, at = one ? 0.506 : 0.5, y0 = Math.min(1 - ph / scale, Math.max(0, at - ph / scale / 2)), w = w0 + Math.min(full - w0, Math.max(0, 0.53 * full - w0 / 2));
  const line = (WATER - y0) * scale, b = s.pick(0, one ? 3.2 : 3.6, 4.4), v = s.pick(0, 4.4, 5);
  s.photo('glass-cup', 100 - w, 0, w, ph, { at: [0, at], alt });
  s.rule(L1, line, 100 - w + 0.338 * full - L1, COBALT, 0.2);
  s.text('공기', L1, line - 2 - v * 2.4 - b * 1.4, 20, b, { bold: true, color: COBALT }); thin(s, '초속\n30만 km', L1, line - 1.6 - v * 2.4, 22, v, INK, { lh: 1.2 });
  s.text('물', L1, line + 1.6, 20, b, { bold: true, color: COBALT }); thin(s, '초속\n22만 5천 km', L1, line + 1.8 + b * 1.4, 30, v, INK, { lh: 1.2 });
  thin(s, '연필은 곧은데\n꺾여 보입니다', L1 - 0.4, ph + s.pick(0, one ? 0 : 5, 7), 89, s.pick(0, one ? 9.2 : 12.4, 13), INK, { lh: 1.16 });
  s.text(say, L1, H - s.pick(0, one ? 5 : 6, 13) - b * 2.9, 88, b, { color: INK, lh: 1.45 });
  return s.items;
}

// 5. 실험 순서: 곧은 빛줄기 위의 물방울 넷이 단계마다 하나씩이다
const STEPS = [['10분', '준비하기', '각도기 위에 반원 통 놓기'], ['15분', '물에서 재기', '20도부터 60도까지 비추기'], ['15분', '아크릴에서 재기', '같은 각도로 다시 비추기'], ['10분', '정리하기', '굴절률 계산하기']];
const BEAD = [[20, 8, 6.4], [34, 19.5, 8.3], [48, 31, 8.3], [62, 42.5, 6.4]];
function steps(a) {
  const s = sheet(a), { H } = s, alt = '파란 바닥을 가로지르는 흰 빛줄기 위의 물방울 네 개', sum = '물에서 다섯 번,\n아크릴에서 다섯 번\n각도를 쟀습니다.';
  if (s.mode === 'wide') {
    const d = (H - 56.25) / 2 + 3.4;                 // 그림을 조금 내려 첫 줄이 위에 붙지 않게
    s.photo('glass-beads', 0, 0, 100, H, { at: [0.5, 0.5 - 3.4 / 75], alt });
    STEPS.forEach(([min, name, how], i) => {
      const [bx, by, r] = BEAD[i], x = bx + r + 2.8, y = by + d - 8.6;
      thin(s, min, x, y, 12, 4.8, WHITE, { lh: 1.2 }); s.text(name, x + 11.4, y + 1.35, R + 1 - x - 11.4, 2.9, { bold: true, color: WHITE });
      s.text(how, x, y + 6, R + 2 - x, 2.6, { color: WHITE });
    });
    thin(s, '50분', L1 - 1.2, H - 22.6, 42, 17, WHITE, { lh: 1.1 });
    s.text(sum, L4 - 1, 5.4, 24, 2.6, { color: WHITE, lh: 1.5 });
    return s.items;
  }
  if (s.mode === 'even') {
    // 그림을 키우고 글은 빛줄기의 양쪽에 번갈아 선다
    const one = H < 110, k = H / 75, u0 = one ? 9 : 12, w = 100 / k, spot = ([x, y, r]) => [(x - u0) * k, (y + 9.4) * k, r * k], n = one ? 6 : 7, b = one ? 3.3 : 3.7;
    s.photo('glass-beads', 0, 0, 100, H, { at: [(u0 + w / 2) / 100, 0.5], alt });
    STEPS.forEach(([min, name], i) => {
      const [bx, by, r] = spot(BEAD[i]), left = i > 1, x = left ? L1 : bx + r + 2.4, y = by - (n * 1.2 + b * 4) / 2 + [one ? -5 : -6, one ? -4 : -3.5, -1, one ? 7 : 5][i];
      const e = thin(s, min, x, y, 24, n, WHITE, { lh: 1.2 }), wrap = ['반원 통 놓기', '다섯 각도로 비추기', '같은 각도로\n다시 비추기', '굴절률 계산하기'][i];
      s.text(name, x, e, left ? bx - r - L1 - 1 : R + 2 - x, b, { bold: true, color: WHITE, lh: 1.35 });
      s.text(wrap, x, e + b * 1.35, left ? bx - r - L1 - 1 : R + 2 - x, b * 0.88, { color: WHITE, lh: 1.35 });
    });
    if (H > 135) thin(s, '50분', L1 - 1.4, H - 28, 60, 23, WHITE, { lh: 1.1 });
    else thin(s, '50분', L3 - 6, one ? 1 : 2, 50, one ? 18 : 21, WHITE, { lh: 1.1 });
    return s.items;
  }
  const ph = 100, foot = 9, top = ph + 5, row = (H - foot - top) / 4;
  s.photo('glass-beads', 0, 0, 100, ph, { at: [0.45, 0.5], zoom: 1, alt });
  s.rect(-1, ph, 102, H - ph + 1, SNOW);
  thin(s, '50분', L3 - 7, 9, 52, 22, WHITE, { lh: 1.1 });
  STEPS.forEach(([min, name, how], i) => {
    const y = top + row * i;
    if (i) s.rule(L1, y, R - L1, HAIR, 0.18);
    thin(s, min, L1, y + (row - 9 * 1.2) / 2, 24, 9, COBALT, { lh: 1.2 });
    s.text(name, L2 + 3, y + (row - 11.8) / 2, 62, 4.8, { bold: true, color: INK, lh: 1.35 });
    s.text(how, L2 + 3, y + (row - 11.8) / 2 + 6.5, 63, 4, { color: INK, lh: 1.35 });
  });
  return s.items;
}

// 6. 숫자: 1.33 은 차트에 적힌 물의 각도 다섯 쌍에서 구한 굴절률의 평균이다(아크릴은 1.48)
const MEASURED = { kind: 'bar', labels: ['20°', '30°', '40°', '50°', '60°'], series: [{ name: '물', values: [15, 22, 29, 35, 41] }, { name: '아크릴', values: [13, 20, 26, 31, 36] }], palette: 'cool', colors: [SKY, '#5F7DF5'], unit: '°', color: WHITE };
function index(a) {
  const s = sheet(a), { H } = s, alt = '서로 맞물린 두꺼운 유리 고리 둘', say = '물의 굴절률입니다.\n다섯 번 잰 평균이\n교과서에 나온 값과\n같았습니다.', key = '가로는 비춘 각도, 막대는 꺾인 뒤의 각도';
  if (s.mode === 'wide') {
    const flat = H < 62, top = flat ? 26.6 : 34;
    thin(s, '1.33', L1 - 2.4, flat ? -3.4 : 0, 80, 30, HAZE, { lh: 1.1, fit: false });
    s.cutout('glass-rings', -7, H - 34, 44, { alt });
    s.text(say, L4 - 1, 5.4, 25, 2.6, { color: WHITE, lh: 1.5 });
    s.text(key, 38, top, 56, 2.8, { color: WHITE, bold: true });
    s.chart(36, top + 3.6, 61, H - top - 6.2, MEASURED);
    return s.items;
  }
  const one = H < 110, tall = s.mode === 'tall', small = s.pick(0, one ? 3.2 : 3.6, 4.5), top = s.pick(0, one ? -3 : 0, 8), big = 30;
  thin(s, '1.33', L1 - 2.4, top, 92, big, HAZE, { lh: 1.1, fit: false });
  const w = s.pick(0, one ? 48 : 60, 72), y = top + big * 0.78, e = s.cutout('glass-rings', 100 - w + 6, y, w, { alt });
  const f = s.text(say, L1, tall ? e - 7 : y + s.pick(0, one ? 12 : 16), tall ? 88 : 46, small, { color: WHITE, lh: 1.5 });
  const c = (tall ? f : Math.max(e, f)) + s.pick(0, one ? -2 : 1, 5);
  s.text(key, L1, c, 88, small, { color: WHITE, bold: true });
  s.chart(L1 - 2, c + small * 1.7, 92, H - s.pick(0, 3, 9) - c - small * 1.7, MEASURED);
  return s.items;
}

// 7. 네 가지 비교: 맨 왼쪽은 유리판이 없는 공기
const SPEED = [['공기', '300,000'], ['물', '225,000'], ['유리', '200,000'], ['다이아몬드', '124,000']];
function speed(a) {
  const s = sheet(a), { H } = s, alt = '오른쪽으로 갈수록 짙어지는 유리판 세 장', title = '1초에 빛이\n가는 거리', wide = s.mode === 'wide', cols = [L1, L2, L3, L4];
  if (wide) {
    const y = H - (H < 62 ? 15.4 : 19);
    s.photo('glass-panes', 0, 0, 100, H, { at: [0.472, 0.5], alt });
    thin(s, title, L1 - 0.3, 4.6, 24, 5.1, INK, { lh: 1.2 });
    SPEED.forEach(([what, far], i) => { s.text(what, cols[i], y, 21, 3, { bold: true, color: COBALT }); thin(s, far, cols[i] - 0.2, y + 4, 21, 5.4, INK, { lh: 1.2 }); });
    s.text('단위는 km', L1, 4.6 + 5.1 * 2.4 + 1, 20, 2.6, { color: INK });
    return s.items;
  }
  const one = H < 110, tall = s.mode === 'tall', py = s.pick(0, one ? 16 : 33, 45), ph = s.pick(0, one ? 50 : H < 130 ? 53 : 58, 74), foot = s.pick(0, one ? 3.4 : 6, 11), top = py + ph + s.pick(0, 0, 2), row = (H - foot - top) / 4, n = Math.min(row * 0.76, s.pick(0, 10.5, 11.4)), b = s.pick(0, one ? 3.4 : 4.2, 5);
  // 줄무늬가 그림의 위 끝까지 다 풀리도록, 유리판의 자리와 크기는 두고 그림의 맨 위부터 보인다
  const view = tall ? ph : 62.5, skip = one ? 0.04 * view : tall ? 0 : (view - ph) / 2;
  s.photo('glass-wall', 0, py - skip, 100, ph + skip, { at: [s.pick(0, 0.5, 0.63), 0], alt });
  thin(s, one ? title.replace('\n', ' ') : title, L1 - 0.3, s.pick(0, one ? 4.6 : 6, 12), 88, s.pick(0, one ? 8.4 : 11, 13), INK, { lh: 1.16 });
  SPEED.forEach(([what, far], i) => {
    const y = top + row * i;
    if (i) s.rule(L1, y, R - L1, HAIR, 0.16);
    s.text(what, L1, y + (row - b * 1.3) / 2, 34, b, { bold: true, color: COBALT });
    thin(s, far, tall ? L2 + 8 : L3 - 8, y + (row - n * 1.2) / 2, 48, n, INK, { lh: 1.2 }); s.text('km', R - 12, y + (row - b * 1.3) / 2, 12, b, { color: INK, align: 'r' });
  });
  return s.items;
}

// 8. 마무리: 2쪽의 마지막 질문에 답한다
function marble(a) {
  const s = sheet(a), { H } = s, alt = '뒤의 풍경을 거꾸로 비추는 큰 유리구슬', title = '구슬 속 세상은\n거꾸로 보입니다', say = '빛이 구슬에 들어갈 때 한 번,\n나올 때 또 한 번 꺾여서\n위아래가 바뀝니다.', by = '김도윤, 박서연,\n이하준, 정유나';
  if (s.mode === 'wide') {
    s.photo('glass-last', 0, 0, 100, H, { at: [0.52, 0.5], alt });
    const e = thin(s, title, L1 - 0.4, 4.6, 58, H < 62 ? 8.4 : 7.8, INK, { lh: 1.18 });
    s.text(say, L1, e + 1.6, 48, 2.8, { color: INK, lh: 1.5 });
    s.text(by, L1, H - 5 - 2.8 * 2.9, 40, 2.8, { color: WHITE, lh: 1.45 });
    return s.items;
  }
  const one = H < 110, h = s.pick(0, one ? 62 : H * 0.58, 92), small = s.pick(0, one ? 3.2 : 3.6, 4.5), part = 100 / (h * (16 / 9));
  s.photo('glass-last', 0, H - h, 100, h, { at: [1 - part / 2, 0.5], alt });
  const e = thin(s, title, L1 - 0.4, s.pick(0, 5, 12), 89, s.pick(0, one ? 10.4 : 13, 14), INK, { lh: 1.16 });
  s.text(say, L1, e + s.pick(0, 2, 5), 53, small, { color: INK, lh: 1.5 });
  if (one) s.text(by, L1, H - 5 - small * 2.9, 44, small, { color: WHITE, lh: 1.45 });
  else s.text(by, 61, e + s.pick(0, 2, 5), 34, small, { color: INK, lh: 1.5 });
  return s.items;
}

export const GLASS = family('glass', '푸른 유리', '실험이나 탐구한 것을 맑고 또렷하게 발표할 때', [
  ['cover', '표지', ICE, cover],
  ['why', '질문 세 가지', WHITE, why],
  ['slow', '큰 한마디', NIGHT, slow],
  ['cup', '그림과 설명', SNOW, cup],
  ['steps', '실험 순서', COBALT, steps],
  ['index', '숫자와 차트', NIGHT, index],
  ['speed', '네 가지 비교', SNOW, speed],
  ['marble', '마무리', LILAC, marble],
]);
