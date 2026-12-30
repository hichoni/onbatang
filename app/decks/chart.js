// '검은 괘도': 19세기 말부터 학교 벽에 걸던 검은 바탕의 생물 괘도. 한 가지만 크게 그려 속까지 보여 주고, 그림 안에는 글자를 넣지 않는다.
// 6학년 과학 시간의 호박꽃 관찰(2027년 6월). 꽃은 14일 월요일부터 18일 금요일까지 세었고, 발표는 22일 화요일이다. 수꽃 40송이, 암꽃 8송이.
// 제목은 송명, 나머지는 기본 고딕. 크림색 글자를 그을음 검정에 놓고, 노랑은 수꽃과 꽃잎, 초록은 암꽃과 씨방에만 쓴다. 활동지 한 쪽만 크림색 종이다.
import { sheet, deck } from './kit.js';
import { plateRatio } from '../plates/index.js';

const SOOT = '#171512', CREAM = '#F1E6CC', DUST = '#BDB199', YELLOW = '#E9A92B', LEAF = '#9DBB74', LINE = '#5B5446';
const L1 = 5, R1 = 95;                                               // 왼쪽과 오른쪽 기준선
const type = (color, more = {}) => ({ font: 'song-myung', color, lh: 1.14, ...more });
const low = (s) => s.pick(4.6, 5.4, 12);                             // 위아래 여백
const small = (s) => s.pick(3, s.a > 0.9 ? 3.1 : 3.5, 4.2);
const band = (s) => s.pick(3.2, 3.4, 4.4);                               // 나무 봉의 굵기

const ALT = {
  female: '세로로 갈라 속이 보이는 호박 암꽃. 노란 꽃잎 안에 암술머리가 있고, 꽃 아래 볼록한 씨방에 밑씨가 줄지어 있다',
  male: '세로로 갈라 속이 보이는 호박 수꽃. 가운데에 수술 기둥이 서 있고, 꽃 아래는 곧은 자루다',
  row: '세로로 가른 호박꽃 여섯 송이. 다섯은 수꽃이고 하나만 씨방이 볼록한 암꽃이다',
  ovary: '아주 크게 본 씨방 속. 초록 껍질 안에 흰 밑씨가 줄지어 있다',
  top: '위에서 내려다본 호박 수꽃. 꽃잎 다섯 갈래 가운데에 수술이 있다',
  line: '선으로만 그린 호박 암꽃의 속',
  gourd: '세로로 가른 다 자란 호박. 두꺼운 살 안에 씨가 두 줄로 매달려 있다',
};
/** 괘도 위아래의 나무 봉. 한 그림의 위쪽 반은 걸이 끈을 감은 봉, 아래쪽 반은 맨 봉이다 */
const rods = (s) => { const t = band(s); [0, s.H - t].forEach((y, i) => s.photo('chart-rod', 0, y, 100, t, { at: [0.5, i ? 0.75 : 0.25], zoom: Math.max(1, (Math.min(1, 100 / t / plateRatio('chart-rod')) * plateRatio('chart-rod') * 2 * t) / 100), deco: 'cut', alt: i ? '괘도 아래의 둥근 나무 봉' : '걸이 끈을 감은 괘도 위의 둥근 나무 봉' })); };
/** 투명한 그림을 (x, y) 에서 너비 w 로 놓되, 높이 h 를 넘거나 장의 양옆으로 나가는 곳은 자른다 */
const drop = (s, id, x, y, w, h, alt, deco = 'cut') => { const all = w / plateRatio(id), l = Math.max(0, x), r = Math.min(100, x + w), tall = Math.min(h, all); s.photo(id, l, y, r - l, tall, { at: [((l + r) / 2 - x) / w, tall / all / 2], zoom: Math.max(1, Math.min(1, (r - l) / tall / plateRatio(id)) * (w / (r - l))), deco, alt }); return y + tall; };

// 1. 표지: 가른 암꽃 하나가 괘도를 채운다. 제목은 꽃잎 밑의 빈 곳에 든다
function cover(a) {
  const s = sheet(a), { H } = s, rod = band(s), t = small(s), who = '6학년 2반 과학 시간\n2027년 6월 22일 화요일', title = '호박꽃 속\n들여다보기';
  if (s.mode === 'wide' || a > 0.9) {
    const wide = s.mode === 'wide', w = wide ? Math.min(58, (H - 2 * rod) * 0.976) : 66, y = wide ? rod + 0.8 : H - rod - 78, size = wide ? 11 : 12;
    drop(s, 'chart-female', wide ? 97 - w : 36, y, w, H - rod - y + 0.6, ALT.female);
    rods(s);
    s.text(who, L1, rod + s.pick(4, 5), 45, t, { color: CREAM, lh: 1.5 });
    s.text(title, L1 - 0.6, H - rod - 4.4 - size * 2.28, 62, size, type(CREAM));
    return s.items;
  }
  const size = s.pick(0, 17.4, 17.8), top = rod + s.pick(0, 4, 9), y = top + size * 2.28 + s.pick(0, a > 0.75 ? -4 : 1, 5), w = Math.min(101, (H - rod - y) * 0.88);
  drop(s, 'chart-female', 53 - w / 2, y, w, H - rod - y + 0.6, ALT.female);
  rods(s);
  s.text(title, L1 - 1, top, 92, size, type(CREAM));
  s.text('6학년 2반\n과학 시간\n6월 22일 화요일', L1, H - rod - s.pick(0, 4.4, 8) - t * 4.5, 34, t, { color: CREAM, lh: 1.5 });
  return s.items;
}

// 2. 떼어 놓은 네 곳: 큰 꽃잎에서 시작한다
const PARTS = [['꽃잎', '곤충을\n부르는 곳'], ['암술머리', '꽃가루를\n받는 곳'], ['수술', '꽃가루를\n만드는 곳'], ['씨방', '자라서 열매가\n되는 곳']];
const CUTS = [[80, 30, 322, 630], [548, 256, 236, 404], [862, 252, 164, 408], [1212, 190, 464, 462]];     // 그림 속의 자리(왼쪽, 위, 너비, 높이)
const piece = (s, i, x, y, h) => { const [px, py, pw, ph] = CUTS[i], w = (h * pw) / ph, own = plateRatio('chart-parts'); s.photo('chart-parts', x, y, w, h, { at: [(px + pw / 2) / 1690, (py + ph / 2) / 660], zoom: Math.max(1, Math.min(1, pw / ph / own) * (1690 / pw)), deco: 'cut', alt: `따로 떼어 놓은 호박꽃의 ${PARTS[i][0]}` }); return w; };
function parts(a) {
  const s = sheet(a), { H } = s, t = small(s), note = (i, x, y, w, big) => s.text(PARTS[i][1], x, s.text(PARTS[i][0], x, y, w, big, type(YELLOW)) + 0.2, w, t, { color: CREAM, lh: 1.36 });
  if (s.mode === 'wide') {
    const w = 95.7, y = H > 60 ? 13 : 1.4, h = w / plateRatio('chart-parts'), k = w / 1690;
    s.cutout('chart-parts', 0, y, w, { alt: '따로 떼어 놓은 꽃잎 한 갈래, 세 조각 암술머리, 붙어 있는 수술, 가로로 자른 씨방' });
    s.text('오늘 볼 네 곳', 555 * k - 0.5, H > 60 ? 7 : 2.8, 62, 8.4, type(CREAM));
    [89, 555, 872, 1236].forEach((px, i) => note(i, px * k, y + h + 1.2, 24, 4));
    return s.items;
  }
  const size = s.pick(0, a > 0.9 ? 12 : 15, 15.6), top = low(s) + size * 1.14 + s.pick(0, 4, 7), foot = H - low(s), row = (foot - top) / 3, big = s.pick(0, a > 0.9 ? 4.4 : 5.4, 6.6), cap = big * 1.14 + 0.2 + t * 2.72;
  s.text('오늘 볼 네 곳', L1 - 0.8, low(s) - 1, 90, size, type(CREAM));
  const ph = Math.min(foot - top - cap - 2, s.pick(0, 70, 77));
  piece(s, 0, L1, foot - cap - 2 - ph, ph); note(0, L1, foot - cap, 34, big);
  [1, 2, 3].forEach((i) => { const y = top + (i - 1) * row, h = Math.min(row - 4, i === 3 ? 24 : 32), w = (h * CUTS[i][2]) / CUTS[i][3]; piece(s, i, 54 - w / 2, y + (row - h) / 2, h); note(i, 68.4, y + (row - cap) / 2, 27, big); });
  return s.items;
}

// 3. 암꽃과 수꽃: 자루가 안쪽으로 휜 두 송이. 다른 곳은 꽃 아래다
const KINDS = [['female', '암꽃', '씨방이\n볼록합니다.', LEAF], ['male', '수꽃', '씨방이 없고\n자루가 곧습니다.', YELLOW]];
function pair(a) {
  const s = sheet(a), { H } = s, t = small(s), wide = s.mode === 'wide', ask = '꽃 아래를\n보세요';
  if (wide || a > 0.9) {
    const w = wide ? 43.6 : 44.6, y = H - w / plateRatio('chart-female') + (wide ? 0.2 : 0), x = wide ? [8, 49.6] : [7.6, 48.6], base = H - low(s) - t * 2.8;
    KINDS.forEach(([id], i) => drop(s, `chart-${id}`, x[i], y, w, H - y, ALT[id]));
    KINDS.forEach(([, name, what, color], i) => { const o = { align: i ? 'r' : 'l' }; s.text(name, i ? 70 : L1 - 0.4, base - (wide ? 10.2 : 9.4), 25.4, wide ? 8.8 : 7.6, type(color, o)); s.text(what, i ? 70 : L1, base, 25, t, { color: CREAM, lh: 1.4, ...o }); });
    if (H > 60 && wide) s.text('꽃 아래를 보세요', L1 - 0.5, 5.4, 80, 8.6, type(CREAM)); else if (wide) s.text(ask, 38, H - 25.2, 24, 5.4, type(CREAM, { align: 'c', lh: 1.2 })); else s.text(ask, L1 - 0.8, low(s) - 1, 90, 16, type(CREAM));
    return s.items;
  }
  const size = s.pick(0, 11.4, 13.6), top = low(s) + size * 1.14 + s.pick(0, 2.6, 6), row = (H - top) / 2, w = Math.min(66, row * 0.9), big = s.pick(0, 12, 14);
  s.text('꽃 아래를 보세요', L1 - 0.8, low(s) - 1, 91, size, type(CREAM));
  KINDS.forEach(([id, name, what, color], i) => { const y = top + i * row, tx = i ? L1 : w + 1.5, o = { align: i ? 'l' : 'r' }, tw = i ? 34 : R1 - w - 1.5; drop(s, `chart-${id}`, i ? 99 - w : 1, y, w, row - (i ? 0 : 3), ALT[id]); s.text(what, tx, s.text(name, tx, y + row * 0.5, tw, big, type(color, o)) + 0.6, tw, t, { color: CREAM, lh: 1.4, ...o }); });
  return s.items;
}

// 4. 큰 한마디: 씨방 속을 장 높이보다 크게. 그림 칸은 사진으로 바꿔도 된다
function grow(a) {
  const s = sheet(a), { H } = s, t = small(s), four = '꽃 아래\n볼록한 곳이\n호박으로\n자랍니다', note = '암술머리에 꽃가루가 묻으면\n씨방이 자라기 시작합니다.';
  if (s.mode === 'wide') {
    const size = H > 60 ? 9 : 8.2;
    s.photo('chart-ovary', 30, 0, 70, H, { at: [1, 0.4], zoom: H > 60 ? 1.06 : 1.22, alt: ALT.ovary });
    s.text(four, L1 - 0.5, 3.4, 47, size, type(CREAM, { lh: 1.16 }));
    s.text(note, L1, H - 4.6 - t * 2.9, 44, t, { color: CREAM, lh: 1.45 });
    return s.items;
  }
  // 높은 장에서는 씨방이 위에서 내려오고, 말이 그 밑에 놓인다
  const one = a > 0.9, long = s.mode === 'tall', words = one ? '꽃 아래 볼록한 곳이\n호박으로 자랍니다' : long ? four : '꽃 아래\n볼록한 곳이\n호박으로 자랍니다', size = one ? 10.2 : long ? 15.6 : 12.4, y = H - low(s) - size * 1.16 * words.split('\n').length + 1, h = y - s.pick(0, 2, 4), w = h * plateRatio('chart-ovary');
  drop(s, 'chart-ovary', 100 - w, 0, w, h, ALT.ovary, true);
  s.text('꽃가루가 묻으면\n씨방이 자라기\n시작합니다.', L1, low(s), 32, t, { color: CREAM, lh: 1.45 });
  s.text(words, L1 - 0.8, y, 94, size, type(CREAM, { lh: 1.16, fit: false }));
  return s.items;
}

// 5. 표: 부분, 생김새, 하는 일. 그림 칸은 사진으로 바꿔도 된다
const WORK = [['부분', '생김새', '하는 일'], ['꽃잎', '다섯 갈래 통', '곤충을 부름'], ['꽃받침', '가늘고 긴 조각', '봉오리를 감쌈'], ['암술', '머리가 세 갈래', '꽃가루를 받음'], ['수술', '붙은 기둥 하나', '꽃가루를 만듦'], ['씨방', '초록빛 공', '열매로 자람']];
const LOOKS = Object.fromEntries(WORK.flatMap((line, r) => line.map((_, c) => [`${r}:${c}`, { bl: 0, br: 0, ...(r ? {} : { bt: 0 }), ...(r === WORK.length - 1 ? { bb: 0 } : {}), color: r === 0 ? DUST : c ? CREAM : YELLOW, ...(r && !c ? { bold: true } : {}) }])));
function work(a) {
  const s = sheet(a), { H } = s, table = (x, y, w, h, size) => s.table(WORK, x, y, w, h, { cols: [12.6, 23.4, 22.8], align: 'l', size, lc: LINE, line: 0.16, looks: LOOKS });
  if (s.mode === 'wide') {
    s.photo('chart-top', 0, 0, 34, H, { at: [0.74, 0.47], zoom: 1.12, alt: ALT.top });
    s.text('부분마다 하는 일', 38, H > 60 ? 6 : 4, 57, 7.4, type(CREAM));
    table(37, H > 60 ? 18 : 14.4, 59.4, H - (H > 60 ? 24 : 18), 3.1);
    return s.items;
  }
  if (s.mode === 'even') {
    const one = a > 0.9, y = one ? 0 : 16.6, ph = one ? 40 : a > 0.75 ? 51 : 64, w = one ? 60 : ph / 0.84;
    s.photo('chart-top', 100 - w, y, w, ph, { at: [0.507, one ? 0.572 : 0.48], zoom: one ? 1.04 : 1, alt: ALT.top });
    s.text(one ? '부분마다\n하는 일' : '부분마다 하는 일', L1 - 0.6, low(s) - 1, 91, one ? 9.6 : 10.8, type(CREAM, { lh: 1.1 }));
    table(L1 - 1, y + ph + 1, 92, H - y - ph - 1 - low(s) + 1, one ? 3.7 : 4);
    return s.items;
  }
  s.photo('chart-top', 0, 4, 100, 86, { at: [0.5, 0.48], alt: ALT.top });
  s.text('부분마다 하는 일', L1 - 0.8, 90, 91, 11.4, type(CREAM));
  table(L1 - 1, 105, 92, H - 105 - 11, 4.3);
  return s.items;
}

// 6. 차트: 닷새 동안 핀 수를 적고, 여섯 송이를 세 송이씩 두 줄로 세운다(가로로 넓은 장에서는 차트가 왼쪽, 꽃과 모두 센 수가 오른쪽)
const DAYS = { kind: 'line', labels: ['월', '화', '수', '목', '금'], series: [{ name: '수꽃', values: [6, 8, 7, 9, 10] }, { name: '암꽃', values: [1, 1, 2, 1, 3] }], colors: [YELLOW, LEAF], vals: true, color: CREAM };
const SUMS = [['40', '수꽃 모두', YELLOW], ['8', '암꽃 모두', LEAF]];
function count(a) {
  const s = sheet(a), { H } = s, t = small(s), title = '암꽃은 여섯 송이에 하나';
  /** 여섯 송이를 세 송이씩 두 줄로 세운다. 돌려주는 값은 아래 끝 */
  const bunch = (x, y, w, gap = 1.3) => { const each = (w / plateRatio('chart-row')) * 2; [0, 0.5].forEach((from, i) => s.photo('chart-row', x, y + i * (each + gap), w, each, { at: [from + 0.25, 0.5], zoom: Math.max(1, 2 * Math.min(1, w / each / plateRatio('chart-row'))), deco: 'cut', alt: i ? '세로로 가른 호박꽃 세 송이. 가운데 하나만 암꽃이다' : '세로로 가른 호박 수꽃 세 송이' })); return y + each * 2 + gap; };
  if (s.mode === 'wide') {
    const high = H > 60, y = high ? 6 : 4, x = 63, low = H - 4.6 - t * 1.3;
    s.text(title, L1 - 0.5, y - 0.4, 57, 6.3, type(CREAM));
    s.text('6월 14일 월요일부터 18일 금요일까지', L1, y + 7.6, 56, t, { color: DUST });
    s.chart(L1 - 2, y + 12.4, 58, H - y - 14.6, DAYS);
    bunch(x, y, 32);
    SUMS.forEach(([n, name, color], i) => { const at = x + i * 18.6; s.text(n, at - 0.6, low - 14.4, 17, 14, type(color, { lh: 1 })); s.text(name, at, low, 14, t, { color: CREAM }); });
    return s.items;
  }
  const one = a > 0.75, size = one ? 8.4 : 13, top = low(s) - 1, words = one ? title : '암꽃은\n여섯 송이에 하나', y1 = s.text(words, L1 - 0.8, top, 91, size, type(CREAM)) + s.pick(0, 2.5, 4);
  let y = y1;
  if (one) y = s.cutout('chart-row', L1, y1, 90, { alt: ALT.row });
  else { const w = a < 0.65 ? 84 : 66; y = bunch((100 - w) / 2, y1, w); }
  const foot = H - low(s), sum = one ? 0 : 12;
  s.text('6월 14일부터\n18일까지', one ? 77 : L1, one ? y + 5 : foot - t * 2.7, one ? 19 : 30, one ? 2.9 : t, { color: DUST, lh: 1.35 });
  if (one) SUMS.forEach(([n, name, color], i) => { const at = y + 15 + i * 21; s.text(name, 77, s.text(n, 76.6, at, 18, 13, type(color, { lh: 1 })) + 0.4, 18, t, { color: CREAM }); });
  else SUMS.forEach(([n, name, color], i) => { const at = [34, 70.5][i], w = [13, 7][i]; s.text(n, at, foot - sum, w, sum, type(color, { lh: 1 })); s.text(name, at + w, foot - t * 1.7, 18, t, { color: CREAM }); });
  s.chart(L1 - 1, y + 2, one ? 68 : 92, foot - sum - y - 3, DAYS);
  return s.items;
}

// 7. 활동지: 크림색 종이에 선으로 그린 같은 꽃. 짚은 곳마다 이름 칸이 비어 있다
const POINTS = [[64, 1], [350, 1], [528, 1], [746, 1], [928, 1], [480, 0]];       // 짚는 줄의 높이(그림 너비 1000 에서)와 방향: 꽃잎, 암술머리, 암술대, 밑씨, 씨방, 꽃받침
function names(a) {
  const s = sheet(a), { H } = s, t = small(s), wide = s.mode === 'wide', one = !wide && a > 0.9;
  const w = wide ? (H > 60 ? 48 : 42.4) : s.pick(0, one ? 66 : a > 0.75 ? 72 : 78, 78), x0 = wide ? 83 - w : Math.max(1, 81 - w), y0 = wide ? (H > 60 ? 6 : 2) : s.pick(0, one ? 16.5 : a > 0.75 ? 20 : 23, 44), k = w / 1000, bw = s.pick(13, 15, 17), bh = s.pick(5, 5.6, 7.4), far = s.pick(H > 60 ? 27 : 32, L1);
  s.cutout('chart-line', x0, y0, w, { alt: ALT.line });
  POINTS.forEach(([py, right]) => s.rect(right ? R1 - bw : far, y0 + py * k - bh / 2, bw, bh, '#FFFCF2', { line: 0.12, lc: SOOT }));
  const words = '꽃잎, 꽃받침, 암술머리,\n암술대, 씨방, 밑씨 가운데\n알맞은 이름을 고르세요.', me = '6학년       반\n이름';
  if (wide) {
    s.text('이름을\n써 넣으세요', L1 - 0.5, H > 60 ? 5.4 : 3.6, 32, 7, type(SOOT, { lh: 1.18 }));
    s.text(words, L1, H - 4.6 - t * 8.7, 32, t, { color: SOOT, lh: 1.5 });
    s.text(me, L1, H - 4.6 - t * 3, 26, t, { color: SOOT, lh: 1.5 });
    s.rule(12, H - 4.6, 21, SOOT, 0.2);
    return s.items;
  }
  s.text(one ? '이름을 써 넣으세요' : s.mode === 'even' ? '이름을 써 넣으세요' : '이름을\n써 넣으세요', L1 - 0.8, low(s) - 1, 91, s.pick(0, one ? 9.6 : 10.6, 13), type(SOOT));
  const thin = s.mode === 'even';                                              // 줄기 왼쪽의 좁은 자리에 넉 줄로
  s.text(thin ? '꽃잎, 꽃받침,\n암술머리, 암술대,\n씨방, 밑씨에서\n고르세요.' : words, L1, H - low(s) - t * (one ? 9.4 : thin ? 6 : 4.5), thin ? 32 : 46, t, { color: SOOT, lh: 1.5 });
  s.text(me, one ? L1 : 64, H - low(s) - t * 3, 30, t, { color: SOOT, lh: 1.5 });
  s.rule(one ? 13 : 72.4, H - low(s), one ? 19 : R1 - 72.4, SOOT, 0.2);
  return s.items;
}

// 8. 마무리: 다 자란 호박. 표지처럼 나무 봉이 다시 보인다
function next(a) {
  const s = sheet(a), { H } = s, rod = band(s), t = small(s), wide = s.mode === 'wide', w = wide ? (H > 60 ? 82 : 68) : s.pick(0, a > 0.9 ? 96 : a > 0.75 ? 112 : 124, 136), y = H - rod - (w / plateRatio('chart-gourd')) * 0.885 + (wide && H < 60 ? 0.6 : 0.4), title = '씨방이 자라\n이만큼 됩니다', say = '6월 25일 금요일에는\n봉지를 씌워 둔 암꽃을\n열어 봅니다.';
  drop(s, 'chart-gourd', 50 - w / 2, y, w, H - rod - y + 0.4, ALT.gourd);
  rods(s);
  if (wide) {
    s.text(title, L1 - 0.5, rod + (H > 60 ? 4 : 2.8), 44, 6.5, type(CREAM));
    s.text(say, 65, rod + (H > 60 ? 4.8 : 3.8), 30, t, { color: CREAM, lh: 1.45 });
    return s.items;
  }
  const size = s.pick(0, a > 0.9 ? 11 : 14, 15), end = s.text(title, L1 - 0.8, rod + s.pick(0, 3.6, 9), 91, size, type(CREAM));
  s.text(say, L1, end + s.pick(0, a > 0.9 ? 1.6 : 3, 5), 60, t, { color: CREAM, lh: 1.45 });
  return s.items;
}

export const CHART = deck('chart', '검은 괘도', '주제 테마', '과학 시간에 관찰한 것을 크게 보여 줄 때', '과학 생물 식물 꽃 호박 관찰 실험 단면 씨앗 텃밭 괘도 자연', [
  ['cover', '표지', SOOT, cover],
  ['parts', '떼어 놓은 네 곳', SOOT, parts],
  ['pair', '암꽃과 수꽃', SOOT, pair],
  ['grow', '큰 한마디', SOOT, grow],
  ['work', '하는 일 표', SOOT, work],
  ['count', '닷새 동안 센 꽃', SOOT, count],
  ['name', '이름 쓰기 활동지', CREAM, names],
  ['next', '마무리와 다음 시간', SOOT, next],
]);
