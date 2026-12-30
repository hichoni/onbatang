// 간판 골목: 5학년 3반 스물네 명이 진로 체험의 날(2027년 6월 11일 금요일)에 동네 가게 다섯 곳에서 일을 배우는 여덟 쪽.
// 쪽마다 다른 간판이 글을 싣는다: 벽을 채운 간판, 세로 간판, 전광판, 차림표, 차양, 팻말, 갓등 아래의 간판, 셔터 위의 빈 간판.
// 큰 제목은 을지로체, 가게 이름은 가게마다 제 글꼴, 설명은 기본 글꼴 하나다. 가게의 색(노랑, 초록, 파랑, 흰색, 빨강)도 여덟 쪽 내내 같다.
// 간판의 자리는 그림을 만든 tools/plates/signs.mjs 와 같은 숫자다. 거기에서 간판을 옮기면 여기의 숫자도 함께 고친다.
import { sheet, deck } from './kit.js';
import { plateRatio } from '../plates/index.js';

const PINE = '#1A6345', RED = '#C4291D', YELLOW = '#EFB31C', NAVY = '#1D3A86', CREAM = '#F2ECDC', INK = '#1B1A17', NIGHT = '#0B1430', WHITE = '#FFFFFF';
const HAND = 'euljiro', L = 5, R = 95;
// 가게: 이름, 글꼴, 간판 색, 글자 색, 걸어서 몇 분, 맡은 사람 수
const SHOPS = [['빵집', 'bagel-fat-one', YELLOW, INK, 3, 5], ['꽃집', 'yeon-sung', PINE, WHITE, 4, 5], ['세탁소', 'gugi', NAVY, WHITE, 6, 4], ['사진관', 'song-myung', CREAM, RED, 8, 5], ['자전거', 'sunflower', RED, WHITE, 10, 5]];
const GOODS = [['signs-loaf', '통식빵 한 덩이'], ['signs-daisy', '화분에 핀 흰 데이지 세 송이'], ['signs-iron', '손잡이가 빨간 다리미'], ['signs-camera', '오래된 필름 카메라'], ['signs-wheel', '자전거 바퀴 하나']];

/** 간판 [x0, y0, x1, y1] 의 한가운데에 글을 놓는다. dy 는 글꼴마다 다른 위아래 치우침(글자 크기의 배수) */
const on = (s, text, [x0, y0, x1, y1], size, color, { font, lh = 1.15, dy = 0, align = 'c', pad = 1, ...more } = {}) => {
  const rows = text.split('\n').length;
  s.text(text, x0 + pad, (y0 + y1) / 2 - (rows * size * lh) / 2 + dy * size, x1 - x0 - pad * 2, size, { font, color, align, lh, fit: false, ...more });
};
const down = (word) => [...word].join('\n');
/** 그림의 위쪽 끝을 장의 위쪽 끝에 맞추고, 아래에 남는 만큼은 자른다 */
const wall = (s, id, h, alt) => s.photo(id, 0, 0, 100, h, { at: [0.5, 0], alt });

// 1. 표지: 간판이 빼곡한 벽. 가장 큰 초록 간판이 제목이다
function cover(a) {
  const s = sheet(a), H = s.H, name = '참나리초등학교 5학년 3반', when = '6월 11일 금요일';
  const shop = (i, at, size, color = SHOPS[i][3]) => on(s, SHOPS[i][0], at, size, color, { font: SHOPS[i][1] });
  if (s.mode === 'wide') {
    wall(s, 'signs-cover', H, '타일 벽에 초록, 파랑, 빨강, 노랑 간판이 빼곡히 붙어 있고 파란 줄무늬 차양과 이발소 등이 보이는 골목');
    on(s, when, [3, 2.6, 37, 12.4], 4, WHITE, { font: 'gmarket-sans' });
    on(s, name, [38.6, 2.6, 77, 12.4], 3.5, RED, { font: 'song-myung' });
    on(s, '일하는 골목', [3, 14.6, 77, 39.6], 15.2, WHITE, { font: HAND, lh: 1.1, dy: 0.035 });
    on(s, down('진로체험'), [79.4, 0, 91.4, 44], 8.6, WHITE, { font: 'sunflower', lh: 1.14 });
    on(s, '가게 다섯 곳에서\n일을 배웁니다', [3, 42, 33.5, 53.8], 3.7, INK, { font: 'jua', lh: 1.26 });
    if (H > 68) SHOPS.forEach((_, i) => shop(i, [3 + 19.2 * i, 58.4, 20.4 + 19.2 * i, 69.2], 5, i === 3 ? '#7E120B' : undefined));
    return s.items;
  }
  wall(s, 'signs-tall', H, '타일 벽에 크고 작은 간판이 위에서 아래까지 빼곡히 붙어 있고 가운데에 파란 줄무늬 차양이 있는 골목');
  on(s, when, [3, 3, 47, 14.4], 5.6, WHITE, { font: 'gmarket-sans' });
  on(s, name.replace(' ', '\n'), [49, 3, 97, 14.4], 4.3, RED, { font: 'song-myung', lh: 1.16 });
  on(s, '일하는\n골목', [3, 17, 77, 65], 21, WHITE, { font: HAND, lh: 1.02 });
  on(s, down('진로체험'), [79.4, 17, 97, 84], 13, WHITE, { font: 'sunflower', lh: 1.18 });
  on(s, '가게 다섯 곳에서 일을 배웁니다', [3, 67.4, 77, 79.4], 5, INK, { font: 'jua' });
  if (H > 122) { shop(0, [3, 101, 48.6, 121.4], 11); shop(2, [51.4, 101, 97, 121.4], 11); }
  if (H > 139) shop(1, [3, 125.4, 97, 138], 9);
  if (H > 175) { shop(3, [3, 142, 48.6, 174], 12); shop(4, [51.4, 142, 97, 174], 12); }
  return s.items;
}

/** 그림의 한 부분(왼쪽 끝 x, 위 끝 y, 너비 w. 그림의 너비를 100 으로 본 값)을 칸에 채운다 */
const win = (s, id, [x, y, w, h], [u, v, uw], more) => {
  const own = plateRatio(id), vh = (uw * h) / w;
  s.photo(id, x, y, w, h, { at: [(u + uw / 2) / 100, ((v + vh / 2) * own) / 100], zoom: Math.min(1, w / h / own) / (uw / 100), ...more });
};

// 2. 다섯 가게: 간판이 길수록 학교에서 멀다(간판의 아래 끝 = 14 + 3.3 × 걸어서 가는 분)
const DOORS = ['뒷문 바로 건너편', '빵집 옆 모퉁이', '골목 첫째 갈림길', '계단으로 올라간 2층', '큰길로 나가는 끝'];
function five(a) {
  const s = sheet(a), H = s.H, end = (i) => 14 + 3.3 * SHOPS[i][4], x = (i) => 4.2 + 19 * i, top = s.pick(Math.min(H, 70.6), a > 0.9 ? 57.4 : 61);
  wall(s, 'signs-row', top, '흰 타일 벽에 길이가 다른 세로 간판 다섯이 노랑, 초록, 파랑, 흰색, 빨강 차례로 걸린 모습');
  SHOPS.forEach(([word, font, , color, min], i) => {
    const big = [9, 10.4, 8.8, 10.8, 10.4][i], lh = 1.12, low = end(i) - 2, tall = word.length * big * lh;
    s.text(down(word), x(i), low - tall, 15.6, big, { font, color, align: 'c', lh, fit: false });
    s.text(`${min}분`, x(i), end(i) + 2, 15.6, 5.2, { bold: true, color: INK, align: 'c', lh: 1.1, fit: false });
  });
  const far = H > 60 && s.mode === 'wide';
  s.text('골목의\n다섯 가게', L - 0.4, far ? 46 : 38.2, 38, far ? 9 : 8, { font: HAND, color: INK, lh: 1.08 });
  if (s.mode === 'wide') { s.text('걸어갈 시간만큼\n간판이 깁니다.', 42.4, far ? 56 : 46.4, 22, 3, { bold: true, color: INK, lh: 1.45, fit: false }); return s.items; }
  const low = s.pick(0, a > 0.9 ? 3.4 : 5, 12), from = top + s.pick(0, a > 0.9 ? 2.6 : 6, 9), step = (H - from - low) / 5, big = s.pick(0, a > 0.9 ? 6.3 : Math.min(step * 0.74, 9), 12), small = s.pick(0, a > 0.9 ? 3.6 : 4.4, 5.4);
  s.rect(-1, top, 102, H - top + 1, NAVY);
  SHOPS.forEach(([word, font], i) => {
    const y = from + step * i;
    s.text(word, L, y + (step - big * 1.15) / 2, 34, big, { font, color: YELLOW, lh: 1.15, fit: false });
    s.text(DOORS[i], 42, y + (step - small * 1.3) / 2, 54, small, { bold: true, color: CREAM, lh: 1.3 });
  });
  return s.items;
}

// 3. 고른 결과: 전광판의 글은 점 간격에 맞춰 크기 10.4 로 쓴다(tools/plates/signs-ink.mjs)
const VOTES = { kind: 'hbar', labels: ['빵집', '사진관', '자전거', '꽃집', '세탁소'], series: [{ name: '고른 학생', values: [8, 6, 5, 3, 2] }], colors: [YELLOW], color: WHITE, unit: '명' };
function votes(a) {
  const s = sheet(a), H = s.H, far = H > 60, y = s.pick(far ? 3 : -0.9, a > 0.9 ? -0.9 : 6, 14), low = s.pick(far ? 5 : 2, 6, 14);
  s.cutout('signs-led', 0, y, 100, { alt: '불 꺼진 점이 촘촘한 검은 전광판' });
  s.text('빵집이 8명으로 1위', 3.25, y + 7.875 - 5.2, 95, 10.4, { font: 'neodgm', color: '#FFB43A', lh: 1, fit: false, runs: [{ s: 4, e: 6, c: '#FF7A5C' }] });
  const ask = '3반 스물네 명이\n하나씩 골랐습니다.', then = '한 가게에 다섯 자리라\n넘친 곳은 제비를 뽑고,\n네 명이 꽃집과\n세탁소로 옮겼습니다.';
  if (s.mode === 'wide') {
    s.chart(2.4, y + 18.4, 65.6, H - y - 18.4 - low, VOTES);   // 차트의 글자는 상자의 너비를 따른다. 좁히면 이름이 본문보다 작아진다
    s.text(ask, 69, y + 21.4, 30, 3, { bold: true, color: WHITE, lh: 1.5, fit: false });
    s.text(then, 69, H - low - 1.6 - 3 * 6, 30, 3, { color: WHITE, lh: 1.5, fit: false });
    return s.items;
  }
  const small = s.pick(0, a > 0.9 ? 3.4 : 3.9, 4.4), tall = s.mode === 'tall', words = tall ? small * 9.8 : small * 6;
  s.chart(2.4, y + 21, 95, H - y - 21 - low - words - 5, VOTES);
  if (tall) { s.text(ask, L, H - low - words, 90, small, { bold: true, color: WHITE, lh: 1.5 }); s.text(then, L, H - low - small * 6, 90, small, { color: WHITE, lh: 1.5 }); } else { s.text(ask, L, H - low - words, 42, small, { bold: true, color: WHITE, lh: 1.5 }); s.text(then, 52, H - low - words, 44, small, { color: WHITE, lh: 1.5 }); }
  return s.items;
}

// 4. 가게마다 배우는 일: 물건 사진과 간판이 한 줄에 하나씩 이어진다. 줄의 높이는 표와 같고, 사진은 가게 사진으로 바꿔 끼울 수 있다
const WORK = [['반죽을 떼어 무게 재기', '앞치마'], ['줄기 다듬어 꽃다발 묶기', '장화'], ['단추 달고 옷걸이에 걸기', '단추 떨어진 옷'], ['증명사진 조명 맞추기', '깃 있는 옷'], ['구멍 난 튜브 때우기', '목장갑']];
function work(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', tall = s.mode === 'tall', far = wide && H > 60, title = '가게마다 배우는 일', when = '오전 10시부터 11시 30분까지';
  const band = s.pick(far ? 13 : 9.4, a > 0.9 ? 18 : 22, 36), head = s.pick(far ? 7 : 6.4, a > 0.9 ? 7.3 : 7.9, 9.4), step = (H - band - head) / 5, cw = s.pick(Math.min(step * 1.3, 12), a > 0.9 ? 17 : a > 0.75 ? 20 : 22.5, 25), sw = s.pick(18, a > 0.9 ? 23 : 23.5, 25), x = cw + sw, big = [1, 1.18, 0.96, 1.08, 1.08].map((k) => k * s.pick(5.4, 6.6, 7.4));
  s.rect(-1, -1, 102, band + 1, INK);
  if (wide) {
    s.text(title, L - 0.3, (band - 6.6 * 1.15) / 2 + 0.1, 56, 6.6, { font: HAND, color: WHITE, lh: 1.15 });
    s.text(when, 54, (band - 3 * 1.3) / 2 + 0.2, R - 54, 3, { bold: true, color: WHITE, align: 'r', fit: false });
  } else {
    const t = s.pick(0, 3.6, 4.6), z = s.pick(0, 8.8, 10.2), y = s.pick(0, (band - z * 1.18 - t * 1.3) / 2, 12);
    s.text(title, L - 0.3, y, 91, z, { font: HAND, color: WHITE, lh: 1.15 });
    s.text(when, L, y + z * 1.18, 90, t, { bold: true, color: WHITE });
  }
  GOODS.forEach(([id, alt], i) => {
    const y = band + head + step * i, [word, font, bg, ink, , n] = SHOPS[i];
    s.photo(id, 0, y, cw, step, { alt }); s.rect(cw - 0.1, y, sw + 0.1, step, bg);
    // 세로로 긴 장에서는 인원을 간판 안에 함께 적는다
    if (wide) on(s, word, [cw, y, x, y + step], big[i], ink, { font, pad: 0 });
    else { const small = s.pick(0, 3.6, 4.4), top = y + (step - big[i] * 1.15 - small * 1.4) / 2; s.text(word, cw, top, sw, big[i], { font, color: ink, align: 'c', lh: 1.15, fit: false }); s.text(`${n}명`, cw, top + big[i] * 1.2, sw, small, { bold: true, color: ink, align: 'c', lh: 1.3, fit: false }); }
  });
  const size = s.pick(3.2, a > 0.9 ? 3.6 : 3.9, 4.3), dark = { bold: true, color: INK };
  const top = wide ? ['인원', '배우는 일', '챙길 것'] : ['배우는 일과 챙길 것'], lines = SHOPS.map(([, , , , , n], i) => (wide ? [`${n}명`, ...WORK[i]] : [`${WORK[i][0]}\n챙길 것: ${WORK[i][1]}`]));
  const looks = Object.fromEntries([...top.map((_, c) => [`0:${c}`, { bold: true, color: RED }]), ...SHOPS.map((_, i) => [`${i + 1}:${wide ? 1 : 0}`, dark])]);
  s.table([top, ...lines], x, band, 100 - x, H - band, { size, cols: wide ? [10, 36.6, 23.6] : [1], rows: [head, step, step, step, step, step], looks, color: INK, lc: '#CFC6B0', align: 'l', valign: 'middle' });
  return s.items;
}

// 5. 빵집의 하루: 차양의 늘어진 단이 제목 자리다(위에서 8 부터 18 까지). 차양의 그늘이 사진 위로 떨어진다
const HOURS = [['4시', '반죽을 떼어 둥글립니다'], ['7시', '첫 빵을 내고 문을 엽니다'], ['10시', '3반 다섯 명이 갑니다']];
function bakery(a) {
  const s = sheet(a), H = s.H, alt = '소보로빵과 단팥빵이 줄지어 놓인 빵판', wide = s.mode === 'wide', far = wide && H > 60;
  const rows = (x, y, w, step, big, small, at) => HOURS.forEach(([time, what], i) => {
    if (i) s.rule(x, y + step * i, w, INK, 0.2);
    s.text(time, x - 0.3, y + step * i + (step - big * 1.1) / 2 + big * 0.05, at, big, { font: HAND, color: INK, lh: 1.1, fit: false });
    s.text(what, x + at, y + step * i + (step - small * 1.35) / 2, w - at + 1, small, { bold: true, color: INK, lh: 1.35, fit: false });
  });
  if (wide) { s.photo('signs-buns', 54, 14, 47, H - 13, { at: [0.45, 0.6], alt }); rows(L, 30, 45, (H - 30 - (far ? 5 : 2.4)) / 3, far ? 6.6 : 6, 3, 14); } else {
    const step = s.pick(0, a > 0.9 ? 12 : 14.6, 21), from = H - s.pick(0, 4, 12) - step * 3;
    s.photo('signs-buns', -1, 14, 102, from - 14 - s.pick(0, 2, 5), { at: [0.5, 0.55], alt }); rows(L, from, 90, step, s.pick(0, 9, 12), s.pick(0, 4.2, 5), s.pick(0, 21, 28));
  }
  s.cutout('signs-shade', 0, 0, 100, { alt: '빨간 줄무늬 천막 차양' });
  s.text('빵집은 새벽 네 시에 시작합니다', 2, 8.6, 96, 7.5, { font: HAND, color: RED, align: 'c', lh: 1.15, fit: false });
  return s.items;
}

// 6. 문 앞 팻말: 들어갈 때와 나올 때. 팻말 하나의 자리는 그림에서 [왼쪽, 위, 오른쪽, 아래]
const TAGS = [[4.5, 13, 47.5, 49.4], [52.5, 16.4, 95.5, 52.8]], MANNERS = [['들어갈 때', RED, ['인사하고 이름을 말합니다.', '손님이 있으면 기다립니다.', '가져온 준비물을 꺼냅니다.']], ['나올 때', NAVY, ['쓴 도구를 제자리에 둡니다.', '배운 일 하나를 말합니다.', '고맙다고 인사합니다.']]];
function tags(a) {
  const s = sheet(a), H = s.H, alt = ['빨간 테를 두른 흰 팻말이 끈으로 못에 걸린 모습', '파란 테를 두른 노란 팻말이 끈으로 못에 걸린 모습'];
  // k 배로 키운 팻말 i 를, 팻말의 왼쪽 위가 (x, y)에 오게 놓는다. 끈과 그늘까지 함께 잘라 온다
  const tag = (i, x, y, k) => {
    const [x0, y0, x1, y1] = TAGS[i], [title, color, lines] = MANNERS[i], cut = [x0 - 3, y0 - 11.4, x1 - x0 + 6.8, y1 - y0 + 15.3], w = (x1 - x0) * k, px = x + 4.4 * k;
    win(s, 'signs-tags', [x - 3 * k, y - 11.4 * k, cut[2] * k, cut[3] * k], cut, { deco: 'cut', alt: alt[i] });
    s.text(title, px, y + 5.4 * k, w - 8 * k, 7.6 * k, { font: HAND, color, lh: 1.1, fit: false });
    lines.forEach((line, n) => s.text(line, px, y + (17.4 + 5.6 * n) * k, w - 7 * k, 3 * k, { bold: true, color: INK, lh: 1.3, fit: false }));
  };
  if (s.mode === 'wide') { const y = (H - 56.25) / 2; TAGS.forEach(([x0, y0], i) => tag(i, x0, y + y0, 1)); return s.items; }
  // 못부터 팻말 아래까지가 46.8 이라 두 개를 위아래로 어긋나게 건다. 정사각형에서는 둘째 못이 첫 팻말의 오른쪽 옆에 온다
  const k = a > 0.9 ? 1.1 : (H - 9) / 93.6;
  tag(0, L, 10.6 * k + 2.4, k); tag(1, R - 43 * k, H - 36.4 * k - 3.5, k);
  return s.items;
}

// 7. 큰 한마디: 갓등 아래의 간판. 그림의 아래쪽은 바탕색으로 이어진다
function night(a) {
  const s = sheet(a), H = s.H, far = H > 60 && s.mode === 'wide';
  wall(s, 'signs-night', Math.min(H, 70.6), '빨간 갓등 셋이 밤에 흰 간판을 비추는 타일 벽');
  on(s, '서른두 해 동안\n단추를 달았어요', [6, 14.6, 94, 43.4], 10.6, NIGHT, { font: 'gugi', lh: 1.14 });
  const who = '세탁소 주인 한정수 씨', what = '1995년 봄에 가게를 열었습니다. 6월 4일에\n3반 두 명이 먼저 찾아가 들은 말입니다.';
  if (s.mode === 'wide') { const y = far ? 52 : 45.8; s.text(who, 6, y, 34, 3.4, { bold: true, color: YELLOW, lh: 1.35 }); s.text(what, 40, y, 57, 3, { color: WHITE, lh: 1.42, fit: false }); return s.items; }
  const t = s.pick(0, 4.2, 5), y = 61, lines = '1995년 봄에 가게를 열었습니다.\n6월 4일에 3반 두 명이\n먼저 찾아가 들은 말입니다.';
  if (a > 0.9) { s.text(who, 6, y, 88, 6.2, { bold: true, color: YELLOW, lh: 1.4 }); s.text(lines, 6, y + 11, 88, 4.4, { color: WHITE, lh: 1.5 }); return s.items; }
  if (s.mode === 'even') {
    const one = a > 0.75, p = one ? 42 : 46, h = one ? 51 : 54, top = H - 7 - h, x = 6 + p + 5, story = '1995년 봄에\n가게를 열었습니다.\n6월 4일에 3반\n두 명이 먼저 찾아가\n들은 말입니다.';
    s.photo('signs-iron', 6, top, p, h, { alt: GOODS[2][1] });
    if (one) s.text(who.replace(' 한', '\n한'), x, top - 0.8, 95 - x, 5.6, { bold: true, color: YELLOW, lh: 1.35 }); else s.text(who, 6, 65, 88, 6.4, { bold: true, color: YELLOW, lh: 1.35 });
    s.text(story, x, H - 6.6 - t * 7.5, 95 - x, t, { color: WHITE, lh: 1.5 });
    return s.items;
  }
  s.text(who, 6, 58, 88, 6.4, { bold: true, color: YELLOW, lh: 1.35 });
  s.text(lines, 6, 70, 88, t, { color: WHITE, lh: 1.5 });
  s.photo('signs-iron', 6, 104, 88, H - 117, { alt: GOODS[2][1] });
  return s.items;
}

// 8. 활동지: 셔터 위의 빈 간판에 가게 이름을 쓰고, 셔터에 붙인 종이의 칸을 채운다. 셔터의 살은 31 부터 2.2 마다 되풀이된다
const LETTERS = [['문구점', 'jua', NAVY, WHITE], ['책방', 'song-myung', CREAM, RED], ['떡집', 'bagel-fat-one', YELLOW, INK], ['분식집', 'gugi', PINE, WHITE]];
function mine(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', tall = s.mode === 'tall', far = wide && H > 60, first = Math.min(H, 70.6);
  wall(s, 'signs-shutter', first, '글자가 없는 흰 간판과 그 아래로 내린 옥색 셔터');
  for (let y = 70.6; y < H - 0.2; y += 30.8) { const h = Math.min(30.8, H - y); win(s, 'signs-shutter', [0, y, 100, h], [0, 37.6, 100], { alt: '아래로 이어지는 옥색 셔터' }); }
  // 가로 장에서는 할 일을 간판 귀퉁이에, 세로로 긴 장에서는 종이에 적고 간판은 통째로 비운다
  if (wide) s.text('아래 글씨처럼 가게 이름을 크게 쓰고 6월 18일까지 냅니다.', 7.6, 5.4, 86, 3, { bold: true, color: '#5C584F', fit: false });
  // 셔터에 붙인 종이
  const [x, y, w, h] = s.pick([L, far ? 33.4 : 28.8, 54, far ? 33 : 25.4], [L, 33.4, 90, a > 0.9 ? 40 : a > 0.75 ? 50 : 58], [L, 36, 90, 78]), big = s.pick(4.7, 6.8, 8.4), t = s.pick(3, a > 0.9 ? 3.4 : 4, 4.8), ask = wide ? 0 : t * s.pick(0, 1.8, 3.1), head = big * s.pick(1.5, 1.62) + ask, step = (h - head - s.pick(1.7, 2.6, 4)) / 3;
  s.rect(x + 0.7, y + 0.9, w, h, '#4F6E6B'); s.rect(x, y, w, h, '#FFFDF6');
  s.rect(x + w / 2 - 4.6, y - 1.3, 9.2, 2.6, '#E9D9A6');
  s.text('내 가게 간판을 만들어요', x + 3, y + big * 0.4, w - 6, big, { font: HAND, color: RED, lh: 1.15 });
  if (!wide) s.text(`위 간판에 가게 이름을 크게 쓰고${tall ? '\n' : ' '}6월 18일까지 냅니다.`, x + 3, y + big * 1.7, w - 6, t, { color: INK, lh: 1.4 });
  ['파는 것', '문 여는 시각', '잘하고 싶은 일'].forEach((word, i) => { const line = y + head + step * (i + 1); s.text(word, x + 3, line - t * 1.34, 30, t, { bold: true, color: INK, fit: false }); s.rule(x + 3 + t * 7, line, w - 6 - t * 7, INK, 0.2); });
  // 글씨 견본 넷
  const [gx, gy, gw, gh, cols] = s.pick([62.6, y, 32.4, h, 2], [L, y + h + 3.4, 90, a > 0.9 ? 18.8 : a > 0.75 ? 33 : 41, a > 0.9 ? 4 : 2], [L, y + h + 5, 90, 50, 2]), n = LETTERS.length / cols, gap = 1.6, cw = (gw - gap * (cols - 1)) / cols, ch = (gh - gap * (n - 1)) / n;
  LETTERS.forEach(([word, font, bg, ink], i) => { const px = gx + (cw + gap) * (i % cols), py = gy + (ch + gap) * Math.floor(i / cols); s.rect(px + 0.5, py + 0.7, cw, ch, '#4F6E6B'); s.rect(px, py, cw, ch, bg); on(s, word, [px, py, px + cw, py + ch], Math.min(cw / 3.7, ch * 0.62), ink, { font, pad: 0 }); });
  return s.items;
}

export const SIGNS = deck('signs', '간판 골목', '행사·연수', '간판이 빼곡한 골목에서 동네 가게의 일을 배우는 진로 체험', '진로 직업 체험 동네 골목 가게 마을 간판 사회 시장 축제 부스', [
  ['cover', '간판으로 가득한 벽', '#DCCFB6', cover],
  ['five', '골목의 다섯 가게', '#E8E4D8', five],
  ['votes', '전광판에 뜬 결과', RED, votes],
  ['work', '가게마다 배우는 일', '#FBF8EF', work],
  ['bakery', '빵집의 하루', YELLOW, bakery],
  ['tags', '문 앞 팻말 두 개', PINE, tags],
  ['night', '갓등 아래 한마디', NIGHT, night],
  ['mine', '내 가게 빈 간판', '#8FB0AC', mine],
]);
