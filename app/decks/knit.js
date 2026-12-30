// '겨울 뜨개': 방학 하루를 코 하나로 세는 겨울방학 안내(4학년 2반 24명, 2027년 12월 24일 방학식 날).
// 방학은 다섯 주, 서른다섯 코(12월 27일 월요일부터 1월 30일 일요일까지). 스물네 명의 조각을 이으면 24 × 35 = 840코짜리 담요가 된다.
// 그림(app/plates/knit-*.webp)은 털실의 꼬임까지 그린 뜨개다. 글자는 통통한 제목 글꼴과 기본 고딕 두 가지, 색은 실 다섯 가지뿐이다.
import { sheet, deck } from './kit.js';
import { plateRatio } from '../plates/index.js';

const NAVY = '#22304E', CREAM = '#F1E4CB', RED = '#A83A2C', PINE = '#3F6B55', GOLD = '#D8A03A', PAPER = '#FBF4E4';
// 제목 글꼴은 글자가 작게 앉아 있어 줄 사이를 좁힌다. 너비는 어림보다 좁으므로 크기를 줄이지 않는다(fit: false)
const T = { font: 'school-tteokbokki', lh: 0.88, fit: false };
const L = 5, R = 95;                                  // 왼쪽과 오른쪽 기준선
const small = (s) => s.pick(3, 3.4, 4.4), low = (s) => s.pick(4.4, 5.4, 12);
const ALT = {
  cover: '나무 바늘에 걸린 남색 뜨개. 크림색 실로 집과 학교, 나무를 떠 넣었다',
  ball: ['빨간 실뭉치', '초록 실뭉치', '겨자색 실뭉치', '크림색 실뭉치'],
};
/** 실뭉치 하나(0 빨강, 1 초록, 2 겨자, 3 크림). 왼쪽 위와 뭉치의 지름으로 놓는다. */
const ball = (s, i, x, y, d, more) => { const w = d / 0.82; s.photo('knit-balls', x - w * 0.073, y - w * 0.059, w, w, { at: [i % 2 ? 0.75 : 0.25, i > 1 ? 0.75 : 0.25], zoom: 2, deco: 'cut', alt: ALT.ball[i], ...more }); };

// 1. 표지: 바늘에서 막 자라고 있는 뜨개. 제목은 민무늬 자리에 앉고, 실은 바늘에서 실뭉치로 내려온다
function cover(a) {
  const s = sheet(a), { H } = s, t = small(s), wide = s.mode === 'wide', tall = s.mode === 'tall', paper = H > 112, four = paper && H < 130;
  const words = '솔눈초등학교 4학년 2반\n2027년 12월 27일부터\n2028년 1월 30일까지', ink = { color: CREAM, bold: true, lh: 1.45 };
  // 그림의 오른쪽 끝(천의 가장자리와 바늘 끝)은 어떤 모양에서도 보인다
  s.photo(paper ? 'knit-tall' : 'knit-cover', 0, 0, 100, H, { at: paper ? [1, 0] : [1, 0.5], alt: ALT.cover });
  if (wide) {
    const long = H > 60, size = long ? 20 : 17.5, y = long ? 14.6 : 10;
    s.text('겨울방학\n한 코씩', L - 0.6, y, 76, size, { ...T, lh: 0.83, color: CREAM });
    s.text(words, long ? 53 : 49.5, y + size * 1.62 - t * 1.45 * 3, 36, t, ink);
    ball(s, 0, 80, H - 20, 22);
    return s.items;
  }
  const one = H < 112, brief = one || four, size = s.pick(0, one ? 22.6 : four ? 24 : 25, 26), y = paper ? s.pick(0, four ? 59 : 63, 68) : H * 0.19, e = s.text('겨울방학\n한 코씩', L - 0.8, y, 78, size, { ...T, color: CREAM });
  s.text(brief ? '솔눈초등학교 4학년 2반\n12월 27일부터 1월 30일까지' : words, L, tall ? H - low(s) - t * 4.35 : e + (four ? 3 : paper ? 5 : 1), 60, one ? 3.2 : t, ink);
  const d = s.pick(0, one ? 32 : 40, 54); ball(s, 0, 105 - d, H - d + 5, d);
  return s.items;
}

// 2. 왜 바꾸나: 계획표는 사흘 갔다. 엉킨 실이 글자 위로 넘어온다
function tangle(a) {
  const s = sheet(a), { H } = s, t = small(s), wide = s.mode === 'wide', one = !wide && H < 112;
  s.text('사흘', L - 1.8, s.pick(1.9, 2, 9), 60, 30, { ...T, color: NAVY });
  const alt = '끊기지 않은 한 가닥이 마구 엉킨 빨간 털실', data = { kind: 'hbar', labels: ['사흘', '한 주', '두 주', '끝까지'], series: [{ name: '학생 수', values: [11, 7, 4, 2] }], unit: '명', colors: [NAVY], color: NAVY }, ink = { color: NAVY, bold: true, lh: 1.45 };
  if (wide) {
    // 글의 왼쪽 끝을 막대가 시작하는 자리에 맞춘다
    s.cutout('knit-tangle', H > 60 ? -8 : -7, H > 60 ? 32 : 24.6, H > 60 ? 50 : 47, { alt });
    const e = s.text('여름방학 계획표, 며칠 지켰을까요?\n24명 가운데 11명이\n사흘 안에 멈췄습니다.', 51.3, low(s) + 0.2, 47, t, { ...ink, fit: false });
    s.chart(40.3, e + 1.4, R + 2.5 - 40.3, H - low(s) - e + 0.4, data); return s.items;
  }
  const note = '지난 여름방학 계획표를 며칠 지켰는지 물었습니다.\n24명 가운데 11명이 사흘 안에 멈췄습니다.', w = s.pick(0, one ? 66 : H < 130 ? 72 : 88, 88), h = s.pick(0, one ? 37 : H < 130 ? 42 : 45, 48);
  s.cutout('knit-tangle', s.pick(0, 104 - w, -6), s.pick(0, one ? 0.6 : H < 130 ? 14 : 17, 31), w, { alt, ...(s.mode === 'even' ? { fx: true } : {}) });
  const top = H - low(s) - h, e = s.text(s.pick(0, note, '여름방학 계획표를\n며칠 지켰을까요?\n24명 가운데 11명이\n사흘 안에 멈췄습니다.'), L, top - t * s.pick(0, 2.9, 5.8) - 1, 92, t, ink); s.chart(L - 1, e + 1, 94, h, data);
  return s.items;
}

// 3. 방학 달력: 코 하나가 하루. 숫자는 표의 칸이라 바로 고칠 수 있고, 고리를 옮겨 다른 날에 걸 수 있다
const DAYS = [27, 34, 41, 48, 55].map((d) => Array.from({ length: 7 }, (_, i) => String(d + i > 31 ? d + i - 31 : d + i)));
const none = { bt: 0, br: 0, bb: 0, bl: 0 }, plain = (rows, more) => Object.fromEntries(rows.flatMap((line, r) => line.map((_, c) => [`${r}:${c}`, { ...none, ...more }])));
function days(a) {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', one = !wide && H < 112, flat = H < 130;
  const w = s.pick(66, one ? 86 : 95, 96), h = w / plateRatio('knit-days'), x = s.pick(R + 1.6 - w, one ? 7 : 2.5, 2), hy = s.pick(3.6, 4.4, 6), y = s.pick(H > 60 ? (H - h + hy) / 2 : H - h - 1.5, H - h - s.pick(0, one ? 1.6 : 5.4, 14));
  const k = w / 1122, gx = x + 36 * k, gy = y + 56 * k, cw = 150 * k, ch = 136 * k, at = (c, r) => [gx + (c + 0.5) * cw, gy + (r + 0.5) * ch];
  s.cutout('knit-days', x, y, w, { alt: '남색 털실로 뜬 조각. 가로 일곱 코, 세로 다섯 단이라 모두 서른다섯 코다' });
  const names = [[...'월화수목금토일']]; s.table(names, gx, y - hy - 0.4, cw * 7, hy, { size: s.pick(2.7, 3.2, 4), color: NAVY, line: 0, looks: plain(names, { bold: true }) });
  // 고리를 건 날: 동그란 고리 둘, 사흘에 걸친 고리 하나
  const g = ch * 0.8, ring = { hollow: true, line: s.pick(0.62, 0.7, 0.8), lc: '#F0BE5A' };
  for (const [c, r] of [[5, 0], [2, 2]]) { const [X, Y] = at(c, r); s.shape('circle', X - g / 2, Y - g / 2, g, g, GOLD, ring); }
  const [x1, y1] = at(2, 4); s.tile(x1 - g / 2, y1 - g / 2, cw * 2 + g, g, GOLD, g / 2, ring);
  s.table(DAYS, gx, gy, cw * 7, ch * 5, { size: s.pick(3.7, 4.6, 5.2), color: PAPER, line: 0, looks: plain(DAYS, { bold: true }) });
  const span = '12월 27일부터\n1월 30일까지\n서른다섯 코', list = '고리를 건 날은\n새해, 도서관,\n설 연휴';
  const e = s.text(!wide && flat ? '하루에 한 코' : '하루에\n한 코', L - 0.5, s.pick(low(s) - 1, one ? 1.6 : 3.6, 10), 90, s.pick(11.4, one ? 16 : flat ? 22 : 24, 30), { ...T, color: NAVY });
  if (wide) { s.text(span, L, e + 1.5, 27, 3, { color: NAVY, lh: 1.4 }); s.text(list, L, H - low(s) - 3 * 4.2 + 0.6, 27, 3, { color: RED, bold: true, lh: 1.4 }); return s.items; }
  const yy = e + s.pick(0, one ? 0.4 : 1.4, 5), u = s.pick(0, one ? 3.1 : 3.4, 4.2);
  s.text(span, L, yy, 40, u, { color: NAVY, lh: 1.4 }); s.text(list, 50, yy, 48, u, { color: RED, bold: true, lh: 1.4 });
  return s.items;
}

// 4. 실 고르기: 뭉치 네 개가 표의 네 칸이다
const YARN = [['몸을 움직인 날', '줄넘기, 눈싸움,\n강아지와 산책'], ['책을 읽은 날', '동화책, 만화책,\n도감도 좋아요'], ['남을 도운 날', '설거지, 심부름,\n동생과 놀기'], ['푹 쉰 날', '늦잠, 귤 먹기,\n창밖 보기']];
function yarn(a) {
  const s = sheet(a), { H } = s, t = small(s), wide = s.mode === 'wide', one = !wide && H < 112, line = { color: PAPER, lc: '#8A93A6', line: 0.16 };
  if (wide) {
    const c = 90 / 4, d = 21.6, y0 = H > 60 ? 4 : -3.4, y = y0 + d + 1.6; YARN.forEach((_, i) => ball(s, i, L + c * i - 0.4, y0, d));
    const cells = [0, 1].map((r) => YARN.map((v) => v[r])), looks = {}; cells.forEach((l, r) => l.forEach((_, i) => { looks[`${r}:${i}`] = { ...none, align: 'l', valign: 'top', ...(r ? {} : { bold: true, valign: 'middle', z: 1.03 }) }; }));
    s.table(cells, L - 0.8, y, 91.4, 14, { rows: [0.62, 1], size: 3, ...line, looks });
    s.text('오늘은 어떤 실?', L - 0.5, H - low(s) - 9.2, 60, 10.5, { ...T, color: PAPER });
    s.text('자기 전에 하루를 떠올리고\n가장 기억나는 일의 색으로\n활동지의 오늘 칸을 칠하세요.', L + c * 2 + 9.4, H - low(s) - 3 * 4.35 + 0.6, 42, 3, { color: PAPER, lh: 1.45 });
    return s.items;
  }
  const e = s.text(one ? '오늘은 어떤 실?' : '오늘은\n어떤 실?', L - 0.6, s.pick(0, one ? 2.4 : 3.8, 10), 91, s.pick(0, one ? 18 : 25, 28), { ...T, color: PAPER }), foot = H - low(s) - t * 2.9, y = e + s.pick(0, one ? 1 : 2, 6), row = (foot - s.pick(0, 2, 6) - y) / 4, d = Math.min(row * 0.93, s.pick(0, 24, 26)), x = L + d + s.pick(0, 4, 2);
  YARN.forEach((_, i) => ball(s, i, L, y + row * i + (row - d) / 2, d));
  const looks = {}; YARN.forEach((_, r) => [0, 1].forEach((c) => { looks[`${r}:${c}`] = { ...none, align: 'l', ...(c ? {} : { bold: true, z: s.pick(1, 1.12, 1.08) }) }; }));
  s.table(YARN, x, y, R + 1.5 - x, row * 4, { cols: s.pick(0, [1, 1.12], [1, 1.2]), size: s.pick(0, one ? 3.2 : 3.3, 3.6), ...line, looks });
  s.text('자기 전에 하루를 떠올리고, 가장 기억나는 일의\n색으로 활동지의 오늘 칸을 칠하세요.', L, foot, 92, t, { color: PAPER, lh: 1.45 });
  return s.items;
}

// 5. 큰 한마디: 빠진 코는 코바늘로 다시 줍는다
function drop(a) {
  const s = sheet(a), { H } = s, t = small(s), wide = s.mode === 'wide', one = !wide && H < 112;
  s.photo('knit-drop', 0, 0, 100, H, { at: [s.pick(0.5, 0.56, 0.55), s.pick(0.47, 0.5)], alt: '코 하나가 풀려 사다리처럼 벌어진 빨간 뜨개를 나무 코바늘로 줍는 모습' });
  s.text(wide ? '한 코 빠지면\n다시 주워요' : '한 코\n빠지면\n다시\n주워요', L - 0.6, s.pick(low(s) - 0.8, 4, 11), 52, s.pick(13, one ? 18 : 20, 20), { ...T, lh: s.pick(0.94, 0.88), color: '#FFF6E6' });
  s.text(s.pick('하루 건너뛰었으면 그 칸은 비워 두고\n다음 날 칸부터 이어서 칠하세요.\n빈칸은 개학 날 남색으로 채웁니다.', '하루 건너뛰었으면 그 칸은 비워 두고\n다음 날 칸부터 이어서 칠하세요.\n빈칸은 개학 날 남색으로 채웁니다.'), L, H - low(s) - t * 4.35, s.pick(54, 70, 86), t, { color: '#FFF6E6', bold: true, lh: 1.45 });
  return s.items;
}

// 6. 가운데쯤에서 한 번 만나는 날
function meet(a) {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', one = !wide && H < 112, ink = { color: PAPER, lh: 1.45 }, day = '#F2C262';
  const alt = '나무 무늬를 넣어 뜬 크림색 손모아장갑 한 켤레', about = '수요일 오전 10시부터 11시 30분까지', bring = '활동지와 빌린 책, 장갑을 가져오세요.\n눈이 쌓였으면 눈사람을 만들고,\n눈이 없으면 줄넘기를 합니다.';
  if (wide) {
    s.text('1월 12일', L - 1, H > 60 ? 5 : 1.6, 100, 27.4, { ...T, color: day });
    const w = H > 60 ? 49 : 47, h = w / plateRatio('knit-mitts'), t = 3, y = H - low(s) - t * 5.8 + 0.8; s.cutout('knit-mitts', 99 - w, H - h + 0.6, w, { alt });
    s.text('도서관에서 만나요', L - 0.3, y - 6.9, 50, 7, { ...T, color: PAPER });
    s.text(about, L, y, 52, t, { ...ink, bold: true }); s.text(bring, L, y + t * 1.45, 52, t, ink);
    return s.items;
  }
  const t = small(s), size = s.pick(0, 30), w = s.pick(0, one ? 60 : 61, 78), y = H - low(s) - t * 5.8, n = s.pick(0, 10.4, 12.6);
  s.text('1월\n12일', L - 1.4, s.pick(0, one ? 2 : 3, 10), 98, size, { ...T, color: day });
  s.cutout('knit-mitts', s.pick(0, one ? 39 : 38, 20.5), s.pick(0, one ? 11 : H < 130 ? 30 : 44, 54), w, { alt });
  s.text('도서관에서 만나요', L - 0.3, y - n * 1.12, 90, n, { ...T, color: PAPER });
  s.text(about, L, y, 92, t, { ...ink, bold: true }); s.text(bring, L, y + t * 1.45, 92, t, ink);
  return s.items;
}

// 7. 활동: 뜬 조각이 도안으로, 도안이 빈칸으로 이어진다
const EDGE = ['#.#.#.#.', '...#....', '..###...', '.#####..', '..###...', '.#####..', '#######.', '...#....', '#.#.#.#.'];
function border(a) {
  const s = sheet(a), { H } = s, t = small(s), wide = s.mode === 'wide', one = !wide && H < 112;
  const grid = (cols, start, end) => { const looks = {}; EDGE.forEach((line, r) => { for (let c = 0; c < cols; c++) looks[`${r}:${c}`] = { bgc: c >= start && c < end ? (line[c - start] === '#' ? PINE : CREAM) : PAPER }; }); return [EDGE.map(() => Array(cols).fill('')), { line: 0.14, lc: '#A9997A', color: NAVY, looks }]; };
  const alt = '초록 나무 무늬가 되풀이되는 크림색 뜨개를 가까이 본 모습';
  if (wide) {
    const c = 100 / 28, h = c * 0.9 * 9, y = H > 60 ? 21 : 15;
    s.text('담요 테두리를 그려요', L - 0.4, low(s) - 0.9, 80, 11.4, { ...T, color: NAVY });
    s.photo('knit-swatch', 0, y, c * 9, h, { at: [0.5, 0.5], alt });
    const [cells, look] = grid(19, 0, 8); s.table(cells, c * 9, y, c * 19, h, { size: 2.6, ...look });
    s.text('네모 한 칸이 코 하나입니다. 한 줄에는 두 가지 색만 쓰세요.\n모둠마다 여덟 칸짜리 무늬를 하나 정해 옆으로 되풀이합니다.', L, y + h + (H > 60 ? 4 : 1.3), 94, 3, { color: NAVY, lh: 1.34 });
    return s.items;
  }
  // 세로로 긴 장: 뜬 조각의 아홉 코가 바로 아래 도안의 아홉 칸과 줄이 맞는다. 설명은 조각의 오른쪽 빈자리에 놓는다
  const tall = s.mode === 'tall', cols = s.pick(0, H < 130 ? 20 : 18, 16), c = 100 / cols, h = c * 0.9 * 9, e = s.text(one ? '담요 테두리를 그려요' : '담요 테두리를\n그려요', L - 0.5, s.pick(0, one ? 1.6 : 4, 11), 91, s.pick(0, one ? 13.2 : 18, 20), { ...T, color: NAVY });
  const u = s.pick(0, one ? 3.4 : 3.6, 4), y1 = e + (H - e - h * 2) * s.pick(0, one ? 0.24 : 0.3, 0.24), y2 = y1 + h, nx = c * 9 + s.pick(0, 4, 3);
  s.photo('knit-swatch', 0, y1, c * 9, h, { at: [0.5, 0.5], alt });
  const [cells, look] = grid(cols, 1, 9); s.table(cells, 0, y2, 100, h, { size: 2.6, ...look });
  const rows = tall ? '네모 한 칸이\n코 하나입니다.\n한 줄에는 두 가지\n색만 쓰세요.\n모둠마다 여덟 칸\n무늬를 하나 정해\n옆으로 되풀이하세요.' : '네모 한 칸이 코 하나입니다.\n한 줄에는 두 가지 색만\n쓰세요. 모둠마다 여덟 칸\n무늬를 하나 정해 옆으로\n되풀이하세요.', high = rows.split('\n').length * u * 1.45;
  s.text(rows, nx, y2 - high - s.pick(0, 1.6, 2), R - nx, u, { color: NAVY, lh: 1.45 });
  return s.items;
}

// 8. 마무리: 스물네 명의 조각을 이은 담요
function blanket(a) {
  const s = sheet(a), { H } = s, t = small(s), wide = s.mode === 'wide', one = !wide && H < 112, alt = '일곱 코 다섯 단짜리 조각 스물네 장을 남색 실로 이은 담요';
  const lead = '24명이\n서른다섯 코씩\n모두 이으면', note = '1월 31일 월요일 개학 날\n활동지를 꼭 가져오세요.\n이어 붙여 교실 뒤에 겁니다.';
  const w = H > 60 ? 76 : 69, h = w / plateRatio('knit-blanket');
  if (wide) {
    s.photo('knit-blanket', 100 - w, 0, w, h, { alt });
    s.text(lead, L, low(s) + 0.2, 26, t, { color: NAVY, bold: true, lh: 1.45 });
    s.text('840코', L - 1, H - low(s) - 21.4, 62, 27, { ...T, color: RED });
    s.text(note, 61, H - low(s) - t * 4.35 + 0.5, 37, t, { color: NAVY, bold: true, lh: 1.45, fit: false });
    return s.items;
  }
  const foot = H - low(s) - t * 2.9, bw = one ? 91 : 100, bh = bw / plateRatio('knit-blanket'), y0 = s.pick(0, one ? 3.6 : 5.4, 12), e = y0 + t * 1.45 * (one ? 1 : 2), y1 = e - s.pick(0, 0.4, -1), e2 = y1 + 30 * 0.88;
  // 세로로 긴 장에서는 담요를 크게 당겨 오른쪽으로 넘어가게 한다
  const ph = Math.min(86, foot - e2 - s.pick(0, 5, 9)); if (one) s.photo('knit-blanket', (100 - bw) / 2, foot - bh - 0.4, bw, bh, { alt }); else s.photo('knit-blanket', 0, (e2 + foot - ph) / 2, 100, ph, { at: [0, 0.5], alt });
  s.text(one ? lead.replaceAll('\n', ' ') : lead.replace('\n', ' '), L, y0, 90, t, { color: NAVY, bold: true, lh: 1.45 }); s.text('840코', L - 1.4, y1, 96, one ? 28 : 30, { ...T, color: RED });
  s.text('1월 31일 월요일 개학 날 활동지를 꼭 가져오세요.\n한 장씩 이어 붙여 교실 뒤에 겁니다.', L, foot, 92, t, { color: NAVY, bold: true, lh: 1.45 });
  return s.items;
}

export const KNIT = deck('knit', '겨울 뜨개', '행사·연수', '겨울방학을 앞두고 하루 한 칸씩 채우는 방학 과제를 안내할 때', '겨울방학 방학식 방학 개학 뜨개질 털실 달력 학급 과제', [
  ['cover', '표지', NAVY, cover],
  ['tangle', '지난 계획표', GOLD, tangle],
  ['days', '서른다섯 코 달력', CREAM, days],
  ['yarn', '실 네 가지', NAVY, yarn],
  ['drop', '큰 한마디', RED, drop],
  ['meet', '만나는 날', PINE, meet],
  ['border', '무늬 그리기', CREAM, border],
  ['blanket', '이은 담요', CREAM, blanket],
]);
