// 우리 학교 노선도: 한 해 일정을 노선도로 안내하는 여덟 쪽(2027학년도, 2027년 2월 24일 수요일 새 학년 준비 연수).
// 선은 가로, 세로, 45도로만 가고 모서리는 둥글다. 선마다 하는 일이 하나다: 배움선(파랑)은 수업, 이음선(보라)은 상담, 나들이선(초록)은 체험, 무대선(주황)은 행사, 우리 반선(줄무늬)은 반에서 정한다.
// 여러 색은 표지, 한 해 노선도, 환승역, 종점에만 쓰고 나머지 쪽은 한두 색만 쓴다. 제목은 페이퍼로지, 작은 글은 본고딕. 왼쪽 기준선 5, 오른쪽 끝 95.
import { sheet, deck } from './kit.js';
import { plateRatio } from '../plates/index.js';

const WHITE = '#FFFFFF', INK = '#1B1F24', SOFT = '#59636E', BLUE = '#0B5FA5', PURPLE = '#7B4FA3', GREEN = '#12823B', ORANGE = '#F47A20', RULE = '#8A949E';
const L = 5, R = 95, T = 4.2;                      // 왼쪽 기준선, 오른쪽 끝, 선의 굵기
const word = (s, text, x, y, w, size, more) => s.text(text, x, y, w, size, { font: 'paperlogy', lh: 1.12, color: INK, fit: false, ...more });
const say = (s, text, x, y, w, size, more) => s.text(text, x, y, w, size, { color: INK, lh: 1.42, fit: false, ...more });

/** 역: 흰 동그라미에 먹색 테두리 */
const stop = (s, x, y, d, edge = d * 0.19) => s.dot(x, y, d, WHITE, { line: Math.max(0.5, edge), lc: INK });
/** 역 이름표: 첫 줄(날짜)만 굵다. y 는 글의 위 끝. 돌려주는 값은 아래 끝 */
const label = (s, [when, ...rest], x, y, w, size, { align = 'l', gap = '\n', ...more } = {}) =>
  say(s, [when, ...rest].join(gap), align === 'l' ? x : align === 'c' ? x - w / 2 : x - w, y, w, size, { align, lh: 1.25, runs: [{ s: 0, e: when.length, b: true }], ...more });
/** 꺾이는 선: 테두리만 있는 둥근 네모에서 두 변은 장 밖에 두고 모서리 하나만 보인다(도형의 크기는 140 까지) */
const corner = (s, x, y, w, h) => { const high = Math.min(140, h); s.shape('rect', x, y, w, high, WHITE, { r: Math.round(2000 / Math.min(w, high)), hollow: true, line: 4, lc: BLUE }); };
/** 그림의 한 부분을 칸에 채운다: 그림 속 자리(u, v)가 장의 (px, py)에 오고, 그림 전체의 너비가 k 가 되게 놓는다 */
const place = (s, id, [x, y, w, h], { u, v, px, py, k, ...more }) => {
  const own = plateRatio(id), cw = w / k, ch = (h * own) / k;
  s.photo(id, x, y, w, h, { at: [u - (px - x) / k + cw / 2, v - ((py - y) * own) / k + ch / 2], zoom: Math.max(1, Math.min(1, w / h / own) / cw), ...more });
};

// 1. 표지: 다섯 선이 오른쪽 위에서 모였다가 왼쪽 아래로 흩어진다. 학교 이름이 첫 역이다
function cover(a) {
  const s = sheet(a), H = s.H, tall = s.mode === 'tall', low = H - 56.25;
  s.photo(H < 60 ? 'subway-cover' : 'subway-tall-cover', 0, 0, 100, H, { at: [0.5, 1], alt: '오른쪽 위에서 나란히 내려오다가 왼쪽 아래로 갈라지는 다섯 색의 노선' });
  if (H < 112) word(s, '우리 학교\n노선도', L - 0.7, s.pick(H < 60 ? 2.2 : 7, 12), 66, s.pick(14.6, 15.2));
  else word(s, '우리\n학교\n노선도', L - 1, tall ? 14 : H < 130 ? 6 : 9, 66, tall ? 23.5 : 22);
  const small = tall ? 3.4 : 3;
  say(s, '2027학년도 한 해 일정 안내', L, low + 40.6, 46, small, { bold: true, lh: 1.38 });
  say(s, tall ? '노을목초등학교 2월 24일' : '노을목초등학교 2월 24일 수요일', L, low + 40.6 + small * 1.38, 46, small, { lh: 1.38 });
  return s.items;
}

// 2. 한 해 노선도: 역의 자리는 그림(subway-map, subway-tall-map)과 같은 값이다
const LINES = [['배움선', '수업', BLUE], ['이음선', '상담', PURPLE], ['나들이선', '체험', GREEN], ['무대선', '행사', ORANGE], ['우리 반선', '반마다 정함', INK]];
const MAP_ALT = '네 색의 노선이 10월 환승역에서 만났다가 다시 갈라지고, 우리 반선은 따로 이어지는 한 해 노선도';
/** 선의 이름과 하는 일 */
const legend = (s, x, y, size, step, at) => LINES.forEach(([who, what, color], i) => {
  const [dx, dy] = at(i), bar = size * 1.7, high = size * 0.72;
  s.rect(x + dx, y + dy * step + size * 0.32, bar, high, i === 4 ? WHITE : color, i === 4 ? { line: 0.5, lc: INK } : {});
  label(s, [who, what], x + dx + bar + size * 0.45, y + dy * step, size * 9.6, size, { gap: ' ', lh: 1.35 });
});
function yearMap(a) {
  const s = sheet(a), H = s.H;
  if (s.mode === 'tall') {
    const y0 = 27, t = 4, Y = (v) => y0 + v;
    s.cutout('subway-tall-map', 0, y0, 100, { alt: MAP_ALT });
    word(s, '한 해 노선도', L - 0.6, 9, 90, 13);
    [[6, '3월 2일', '첫날'], [22, '4월 14일', '공개 수업'], [37.6, '7월 16일', '여름방학'], [53, '8월 18일', '개학']].forEach(([y, ...what], i) => { if (i) stop(s, 12, Y(y), 6); label(s, what, 17.4, Y(y - 5), 22, t); });
    [[44, 8, '3월 17일', '학교 설명회'], [44, 19, '3월 22일', '상담 주간'], [62, 28, '4월 23일', '봄 체험학습'], [60, 47.5, '5월 4일', '운동회']].forEach(([x, y, ...what]) => { stop(s, x, Y(y), 6); label(s, what, x + 5.4, Y(y - 5), 26, t); });
    word(s, '10월 환승역', 41, Y(82.6), 50, 7);
    [[101, '12월 17일', '책 잔치'], [109, '11월 5일', '진로 체험'], [117, '11월 17일', '학교 설문']].forEach(([y, ...what]) => { stop(s, 60, Y(y), 6); label(s, what, 64.6, Y(y - 2.6), 35, t - 0.3, { gap: ' ' }); });
    stop(s, 12, Y(125), 8.4); label(s, ['1월 7일', '종업식'], 18.4, Y(122.4), 40, t, { gap: ' ' });
    legend(s, 14, Y(134), 3.3, 6, (i) => [[0, 27, 54, 0, 27][i], i < 3 ? 0 : 1]);
    return s.items;
  }
  const wide = s.mode === 'wide', t = 2.7, B = 30.1, five = H > 112, y0 = wide ? H - 56.25 : five ? (H < 130 ? 19 : 23) : 16, Y = (v) => y0 + v;
  s.cutout('subway-map', 0, y0, 100, { alt: MAP_ALT });
  word(s, '한 해 노선도', L - 0.4, wide ? (H < 60 ? 2 : 6) : 5, 80, wide ? (H < 60 ? 7 : 9) : five ? 14 : 12);
  [[6, '3월 2일', '첫날'], [19.5, '4월 14일', '공개 수업'], [31.5, '7월 16일', '여름방학'], [43.5, '8월 18일', '개학']].forEach(([x, ...what], i) => { if (i) stop(s, x, Y(B), 3.6); label(s, what, i ? x : 4, Y(21.1), 14, t, { align: i ? 'c' : 'l' }); });
  [[27.5, 18.8, 10.1, '3월 17일', '학교 설명회'], [40.6, 18.8, 10.1, '3월 22일', '상담 주간'], [24, 41.2, 32.4, '4월 23일', '봄 체험학습']].forEach(([x, y, at, ...what]) => { stop(s, x, Y(y), 3.6); label(s, what, x, Y(at), 18, t, { align: 'c' }); });
  stop(s, 42, Y(48.7), 3.6); label(s, ['5월 4일', '운동회'], 39.2, Y(45.3), 14, t, { align: 'r' });
  [[17, '11월 17일', '학교 설문'], [B, '1월 7일', '종업식'], [41.2, '11월 5일', '진로 체험'], [48.7, '12월 17일', '책 잔치']].forEach(([y, ...what], i) => { stop(s, 82, Y(y), i === 1 ? 5 : 3.6); label(s, what, 85.4, Y(y - 3.5), 14, t); });
  word(s, '10월 환승역', 49.7, Y(17.3), 24, 3.3, { align: 'c' });
  if (wide) legend(s, 52, H < 60 ? 2.4 : 6.6, 2.7, 3.95, (i) => [i % 2 ? 23 : 0, i >> 1]);
  else if (!five) legend(s, L, y0 + 60, 3.3, 6, (i) => [i % 2 ? 46 : 0, i >> 1]);
  else {
    // 선의 이름: 왼쪽에서 들어온 다섯 선이 고리 하나에 모이고 그 오른쪽에 이름이 선다
    const from = y0 + 64.4, step = Math.min(10.2, (H - from - 7) / 4.5), mid = (i) => from + step * (i + 0.24);
    LINES.forEach(([, , color], i) => { if (i < 4) s.rect(-1, mid(i) - T / 2, 33, T, color); });
    s.photo('subway-ours', -1, mid(4) - 2.3, 33, 9, { at: [0.3, 0.25], zoom: 2, deco: 'cut', alt: '검은 선에 흰 토막이 놓인 우리 반선' });
    s.rect(29, mid(0) - 3.6, 7, step * 4 + 7.2, WHITE, { r: 100, line: 1.3, lc: INK });
    LINES.forEach(([who, what], i) => label(s, [who, what], 41, mid(i) - 3, 54, 4.4, { gap: ' ' }));
  }
  return s.items;
}

// 3. 1학기: 파란 선이 그림 속 벽에 칠한 선에서 이어져 나온다. band 는 그림 높이에서 칠한 선이 차지하는 몫, v 는 그 가운데 높이
const TERM = [['3월 2일', '첫날', '1교시에\n시업식'], ['4월 14일', '공개 수업', '4교시\n모든 학년'], ['6월 21일', '평가 주간', '25일까지\n닷새 동안'], ['7월 16일', '방학식', '4교시 뒤\n하교']];
const WALL = { v: 0.5355, band: 0.0705, alt: '파란 선을 칠한 복도 벽에 걸린 주황색 실내화 주머니와 그 옆의 긴 의자' };
function term(a) {
  const s = sheet(a), H = s.H, own = plateRatio('subway-wall');
  if (s.mode === 'wide') {
    const px = 62, y = H * WALL.v, thick = H * WALL.band;
    place(s, 'subway-wall', [px, 0, 100 - px, H], { u: 0.5, v: 0.5, px: 81, py: H / 2, k: H * own, alt: WALL.alt });
    s.rect(-1, y - thick / 2, px + 1.1, thick, BLUE);
    word(s, '1학기', L - 2.1, H < 60 ? 1.8 : 6, 60, 18);
    say(s, '3월 2일부터 7월 16일까지 95일', L, y - 8, 55, 3, { bold: true });
    TERM.forEach(([when, what, more], i) => { const x = L + 14.4 * i; stop(s, x + 2.8, y, 5.4); say(s, more, x, label(s, [when, what], x, y + 4, 16, 3) + 0.7, 16, 3, { color: SOFT, lh: 1.3 }); });
    return s.items;
  }
  // 세로로 긴 장: 그림에서 나온 선이 왼쪽에서 꺾여 내려가고, 역이 위에서 아래로 놓인다. 휴대폰 모양에서는 아래에서 한 번 더 꺾인다
  const tall = s.mode === 'tall', one = H < 112, ph = 4 / WALL.band, k = ph * own, y = ph * WALL.v, x = L + 5, t = s.pick(0, one ? 3.2 : 3.9, 4.6);
  corner(s, x - 2, y - 2, 124, tall ? H - y - 8 : H - y + 16);
  place(s, 'subway-wall', [100 - k, 0, k, ph], { u: 0.5, v: 0.5, px: 100 - k / 2, py: ph / 2, k, alt: WALL.alt });
  word(s, '1학기', L - 1.6, s.pick(0, 6, 11), 46, 14.6);
  say(s, '3월 2일부터\n7월 16일까지\n95일', x + 6.4, y + 5.4, 34, t, { bold: true });
  const from = ph + s.pick(0, one ? 1.6 : 4, 12), step = (H - from - s.pick(0, 1.4, 27)) / 4;
  TERM.forEach(([when, what, more], i) => {
    const cy = from + step * (i + 0.5); stop(s, x, cy, tall ? 6.8 : 6);
    label(s, [when, what], x + 6.4, cy - t * 1.25, 34, t);
    say(s, more, 53, cy - t * 1.25, 42, t * 0.92, { color: SOFT, lh: 1.36 });
  });
  return s.items;
}

// 4. 환승역: 네 선이 큰 동그라미 하나를 지난다
const OCT = [[BLUE, '10월 6일 수요일', '공개 수업', '공개 수업'], [GREEN, '10월 14일 목요일', '가을 체험학습', '체험학습'], [ORANGE, '10월 22일 금요일', '학예 발표회', '발표회'], [PURPLE, '10월 25일 월요일부터', '가을 상담 주간', '상담 주간']];
function change(a) {
  const s = sheet(a), H = s.H, note = '네 선이 모두 만나는 달입니다.\n행사를 더 넣지 않습니다.';
  if (s.mode === 'wide') {
    const d = 47, cx = L + d / 2, x = 58, gap = H < 60 ? 12.8 : 14.6, y = (i) => H / 2 + 3 + gap * (i - 1.5);
    OCT.forEach(([color], i) => s.rect(-1, y(i) - T / 2, 102, T, color));
    s.dot(cx, H / 2, d, WHITE, { line: 2, lc: INK });
    word(s, '10월', L, H / 2 - 13.6, d, 16, { align: 'c' });
    say(s, note, L, H / 2 + 5.4, d, 3, { align: 'c' });
    OCT.forEach(([, when, what], i) => { stop(s, x + 2.7, y(i), 5.4); say(s, when, x + 7, y(i) - 10.3, 32, 3, { lh: 1.25 }); word(s, what, x + 6.8, y(i) - 6.7, 36, 3.9); });
    return s.items;
  }
  const tall = s.mode === 'tall', one = H < 112, d = s.pick(0, one ? 66 : 82, 88), gap = one ? 19.6 : 22.6, top = s.pick(0, one ? 3 : H < 130 ? 5 : 13, 22), cy = top + d / 2, t = s.pick(0, one ? 3.2 : 3.6, 4.2), y = top + d + s.pick(0, H < 130 ? 7 : 13, 20), x = (i) => 50 + gap * (i - 1.5);
  OCT.forEach(([color], i) => s.rect(x(i) - T / 2, -1, T, y + 1, color));
  s.dot(50, cy, d, WHITE, { line: one ? 2.4 : 2.8, lc: INK });
  word(s, '10월', 50 - d / 2, cy - d * 0.27, d, d * 0.34, { align: 'c' });
  say(s, note, 50 - d / 2, cy + d * 0.14, d, tall ? 4.4 : one ? 3.4 : 4, { align: 'c' });
  OCT.forEach(([, when, , what], i) => { stop(s, x(i), y, 6); label(s, [when.split(' ').slice(0, 2).join(' '), what], x(i), y + 4.6, gap, t, { align: 'c' }); });
  return s.items;
}

// 5. 표: 줄마다 제 선 위에 역이 하나씩 선다(0 은 나들이선, 1 은 무대선). 가로로 긴 장에서는 역이 그림 속 계단에 칠한 선 위에 선다. TREAD 는 그림에서 두 선의 가운데 [맨 위, 맨 아래](그림 너비의 몫)
const READY = [['날짜', '행사', '미리 정할 것'], ['4월 23일', '봄 체험학습', '3월 말까지 버스'], ['5월 4일', '운동회', '4월 초까지 종목'], ['10월 14일', '가을 체험학습', '9월 초까지 답사'], ['10월 22일', '학예 발표회', '10월 초까지 순서'], ['12월 17일', '책 잔치', '12월 초까지 책']], ON = [0, 1, 0, 1, 1], TREAD = [[0.4316, 0.4097], [0.5674, 0.5887]];
function ready(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', tall = s.mode === 'tall', one = !wide && H < 112, looks = {}, alt = '초록 선과 주황 선을 칠한 학교 계단';
  const pw = 30, k = Math.max(44, H * plateRatio('subway-steps') + 0.1), g = L + 2.1, o = g + 5.2, x = wide ? pw + 4.6 : o + 5.2, size = s.pick(3, one ? 3 : 3.3, 3.5), ph = s.pick(H, one ? 31 : H < 130 ? 40 : 50, 58);
  const title = s.pick(H < 60 ? 14.6 : 20, one ? 47 : ph + 29, 92), head = size * 2.1, low = s.pick(2.6, 2.6, 12), row = (H - title - head - low) / 5;
  const rail = (i, y) => (wide ? pw / 2 + (TREAD[i][0] + (TREAD[i][1] - TREAD[i][0]) * (y / H) - 0.5) * k : i ? o : g);
  if (wide) place(s, 'subway-steps', [0, 0, pw, H], { u: 0.5, v: 0.5, px: pw / 2, py: H / 2, k, alt });
  else place(s, 'subway-steps', [x, 0, 100 - x, ph], { u: 0.5, v: 0.5, px: 58, py: ph / 2, k: 84, alt });
  // 선 하나의 높이는 140 까지라 긴 장에서는 둘을 이어 놓는다
  if (!wide) [[g, GREEN], [o, ORANGE]].forEach(([at, color]) => { s.rect(at - T / 2, -1, T, Math.min(H + 2, 120), color); if (H > 118) s.rect(at - T / 2, 100, T, H - 99, color); });
  word(s, wide || one ? '미리 준비할 다섯 날' : '미리 준비할\n다섯 날', x - 0.4, s.pick(H < 60 ? 3.6 : 6.4, ph + 4, 63), 82, s.pick(6.9, one ? 8.4 : 10.4, 11.4));
  READY.forEach((line, r) => { for (let c = 0; c < 3; c++) looks[`${r}:${c}`] = { bl: 0, br: 0, ...(r ? {} : { bt: 0, color: SOFT, z: 0.94 }), ...(r === 5 ? { bb: 0 } : {}), ...(r && c === 1 ? { bold: true } : {}) }; if (r) { const y = title + head + row * (r - 0.5); stop(s, rail(ON[r - 1], y), y, 5); } });
  s.table(READY, x - size * 0.3, title, R + 1 - x + size * 0.3, head + row * 5, { cols: wide ? [1.66, 2.06, 2.5] : [1.66, 2.08, 2.36], rows: [head / row, 1, 1, 1, 1, 1], size, color: INK, lc: '#AEB7C0', line: 0.16, align: 'l', looks });
  return s.items;
}

// 6. 수업 일수: 두 달씩 묶은 막대가 노선처럼 굵다. 달마다 22, 22, 17, 22, 12, 10, 19, 19, 22, 22, 5일(모두 192일)
const DAYS = { kind: 'hbar', labels: ['3, 4월', '5, 6월', '7, 8월', '9, 10월', '11, 12월', '1월'], series: [{ name: '수업 일수', values: [44, 39, 22, 38, 44, 5] }], unit: '일', colors: [BLUE], color: INK };
function days(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', high = H > 60;
  const turn = (y, x) => { const w = Math.min(2 * x, x + 30); corner(s, x - w, y, w, H - y + 16); };
  if (wide) {
    turn(high ? 30 : 22.7, 34);
    word(s, '192일', L - 2.1, high ? 6 : 1.8, 60, 17);
    say(s, '1학기는 95일,\n2학기는 97일입니다.', 57, high ? 11 : 7.6, 38, 3.2, { bold: true });
    s.chart(36.6, high ? 27 : 20, 61, high ? 42 : 35.4, DAYS);
    say(s, '두 달씩 묶어\n세었습니다.\n법으로 정한\n190일보다\n이틀 많습니다.', L, high ? 39 : 32, 24, 3);
    return s.items;
  }
  const tall = s.mode === 'tall', one = H < 112, t = s.pick(0, one ? 3.4 : 3.8, 4.6), size = 30, top = s.pick(0, 3, 13), y = top + size * 1.14, chart = y + s.pick(0, one ? 5 : 21, 28);
  turn(y, one ? 34 : R);
  word(s, '192일', L - 3.6, top, 96, size);
  say(s, one ? '1학기 95일,\n2학기 97일.\n법으로 정한\n190일보다\n이틀 많습니다.' : '1학기는 95일, 2학기는 97일입니다.\n법으로 정한 190일보다 이틀 많습니다.', L, y + s.pick(0, one ? 9 : 7.4, 9), one ? 25 : 84, one ? 3.2 : t);
  s.chart(one ? 36 : L - 1, chart, one ? 62 : 86, H - chart - s.pick(0, 3, 12), DAYS);
  return s.items;
}

// 7. 활동: 빈 노선에 우리 반 역 이름을 적는다
const HAIR = { T: 4.2, r: 6.8, P: 10.68, runs: 10, w: 116, h: 18 };   // 그림(subway-ours) 속 길: 굵기, 굽이의 반지름, 무늬 한 마디, 마디 수, 그림의 너비와 높이
const MONTHS = ['3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월', '1월'];
/** 길 한 줄과 되돌아가는 굽이: from(시작하는 자리)에서 to(굽이가 시작하는 자리)까지. y 는 선의 가운데, k 는 크기 */
const hair = (s, from, to, y, k) => {
  const back = to < from, cut = HAIR.P * HAIR.runs - Math.abs(to - from) / k, w = (HAIR.w - cut) * k;
  s.photo('subway-ours', back ? from - w : from, y - (HAIR.T / 2 + 0.2) * k, w, HAIR.h * k, { at: [(cut + HAIR.w) / 2 / HAIR.w, 0.5], deco: 'cut', ...(back ? { fx: true } : {}), alt: '검은 선에 흰 토막이 놓인 빈 노선' });
};
function ours(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', tall = s.mode === 'tall';
  // rows: 한 줄에 놓는 역의 수. span: 굽이와 굽이 사이의 마디 수
  const [k, span, rows, xs] = s.pick([1, 7, [4, 4, 3], [13, 34, 55, 76]], [1.32, 5, [3, 3, 3, 2], [18, 45, 72]], [1.5, 4, [2, 2, 2, 2, 3], [22, 62]]);
  const gap = 2 * HAIR.r * k, b0 = 50 - (span * HAIR.P * k) / 2, b1 = 100 - b0, low = s.pick(H < 60 ? 11.4 : 15, H < 112 ? 14 : H < 130 ? 19 : 25, 30), y = (r) => H - low - gap * (rows.length - 1 - r), d = s.pick(8.8, 9.4, 12), t = s.pick(2.8, 3, 3.9), first = HAIR.P * k * Math.ceil((b1 + 2) / (HAIR.P * k));
  rows.forEach((n, r) => { const last = r === rows.length - 1; if (r % 2) hair(s, b1, last ? b1 - HAIR.P * k * HAIR.runs : b0, y(r), k); else hair(s, r ? b0 : b1 - first, last ? b0 + HAIR.P * k * HAIR.runs : b1, y(r), k); });
  let m = 0;
  rows.forEach((n, r) => { const list = n > xs.length ? [16, 46, 76] : r % 2 ? [...xs].reverse() : xs; for (let i = 0; i < n; i++) { const x = list[i], cy = y(r); stop(s, x, cy, d, d * 0.115); say(s, MONTHS[m++], x - 6, cy - t * 0.65, 12, t, { bold: true, align: 'c', lh: 1.3 }); s.rule(x - d / 2, cy + gap * 0.62, s.pick(15, 20, n > 2 ? 24 : 28), RULE, 0.2); } });
  const four = H > 112 && H < 130;
  word(s, s.pick('우리 반선 만들기', four ? '우리 반선 만들기' : '우리 반선\n만들기'), L - 0.4, s.pick(H < 60 ? 2.4 : 6, 4.4, 12), 92, s.pick(6.4, H < 112 ? 9 : four ? 11.4 : 13, 14));
  say(s, '달마다 하고 싶은 일을 하나씩 적어\n3월 12일까지 교실 문에 붙입니다.', s.pick(52.6, H < 112 ? 50 : L, L), s.pick(H < 60 ? 2.8 : 6.6, H < 112 ? 7 : four ? 20 : 36, 45), 90, s.pick(3, H < 112 ? 3 : 4, 4.4));
  return s.items;
}

// 8. 종점: 다섯 선이 끝나는 문 앞. 두고 간 주머니가 하나 걸려 있다. 바탕은 그림 속 벽의 위 끝과 같은 색이라 긴 장에서 이음매가 없다
function end(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', alt = '다섯 선이 끝나는 복도 벽과 열린 문, 못에 걸린 주황색 실내화 주머니';
  const bye = '2028년 1월 7일 금요일에 종업식을 합니다.\n두고 내린 물건이 없는지 봐 주세요.', ask = '일정 문의 교무부 내선 102';
  if (wide) {
    s.photo('subway-end', 0, 0, 100, H, { at: [H < 60 ? 0.5 : 0.8, 0.5], alt });
    word(s, '종점입니다', L - 0.8, H < 60 ? 1.6 : 4.6, 70, 12.6);
    say(s, bye, L, H < 60 ? 16.2 : 19.6, 66, 3);
    say(s, ask, L, H < 60 ? 50.6 : 62.8, 50, 3, { bold: true });
    return s.items;
  }
  const tall = s.mode === 'tall', one = H < 112, t = s.pick(0, one ? 3.3 : 3.8, 4.4), ph = s.pick(0, one ? 60 : H < 130 ? 76 : 88, 104), k = ph * plateRatio('subway-end');
  place(s, 'subway-end', [0, H - ph, 100, ph], { u: 1, v: 0.5, px: 100 + k * 0.03, py: H - ph / 2, k: k * 1.03, alt });
  const e = word(s, '종점입니다', L - 1, s.pick(0, one ? 4 : 6, 13), 94, 18);
  say(s, ask, L, say(s, bye, L, e + s.pick(0, 1, 3), 92, t) + s.pick(0, 1, 2), 92, t, { bold: true });
  return s.items;
}

export const SUBWAY = deck('subway', '우리 학교 노선도', '행사·연수', '한 해 일정과 교육과정을 한눈에 안내할 때', '교육과정 연간계획 한해일정 학사일정 새학년 준비 설명회 연수 지하철 노선도', [
  ['cover', '표지', WHITE, cover],
  ['map', '한 해 노선도', WHITE, yearMap],
  ['term', '한 학기와 역 넷', WHITE, term],
  ['change', '환승역', WHITE, change],
  ['ready', '준비할 날 표', WHITE, ready],
  ['days', '수업 일수 차트', WHITE, days],
  ['ours', '빈 노선 활동지', WHITE, ours],
  ['end', '종점', '#F6F6F6', end],
]);
