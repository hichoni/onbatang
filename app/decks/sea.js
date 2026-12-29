// 얕은 바다: 햇빛이 바닥까지 닿는 바다에 사는 생물과 바다 지키기. 4학년 1반이 5월 31일 바다의 날에 하는 과학 발표.
// 그림은 tools/plates/sea.mjs 가 그린다. 물속의 빛(물결 무늬, 빛줄기, 수면 너머의 하늘)을 그대로 계산해 그린 것이다.
// 해파리는 비치는 만큼 투명하게 오려 두어, 큰 글자 앞에 세우면 글자가 갓 너머로 비쳐 보인다.
import { sheet, deck, ROUND } from './kit.js';

const INK = '#04203F', FOAM = '#F5FEFF', MIST = '#D3EFEC', CORAL = '#FF7A5E', RED = '#E8452C';
const M = 6, X2 = 54;                                 // 바깥 여백과 둘째 기준선
const title = (s, text, x, y, w, size, color, more = {}) => s.text(text, x, y, w, size, { font: ROUND, color, lh: 1.12, fit: false, ...more });
const body = (s, text, x, y, w, size, color, more = {}) => s.text(text, x, y, w, size, { color, lh: 1.45, ...more });
/** 장을 가득 채우는 그림 */
const full = (s, id, o) => s.photo(id, 0, 0, 100, s.H, o);
const JELLY = '산호빛 해파리. 둥근 갓이 비치고 가는 촉수가 길게 늘어져 있다';

function cover(a) {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', small = s.pick(3, 3.4, 4.2);
  full(s, 'sea-cover', { at: [s.pick(0.5, 0.4, 0.56), s.pick(0.35, 0.5)], alt: '물속에서 올려다본 수면. 햇살이 부챗살처럼 내려오고 작은 물고기 떼가 지나간다' });
  const size = s.pick(25.4, 27, 30), base = wide ? H - size * 1.05 - 6.6 : H - size * 2 - small * 2.8 - s.pick(0, 6, 14);
  title(s, wide ? '얕은 바다' : '얕은\n바다', M - size * 0.05, base, 96, size, FOAM, { lh: wide ? 1.05 : 0.98 });
  const jw = s.pick(H < 60 ? 42 : 48, 62, 72);
  s.cutout('sea-jelly', s.pick(56, 40, 32), s.pick(H * 0.01, base - jw * 0.42, base - jw * 0.62), jw, { alt: JELLY });
  if (wide) {
    s.text('4학년 1반 바다 생물 발표', M, H - 7.4, 34, small, { color: FOAM, bold: true });
    s.text('2027년 5월 31일 바다의 날', 40, H - 7.4, 40, small, { color: FOAM, bold: true });
  } else s.text('4학년 1반 바다 생물 발표\n2027년 5월 31일 월요일, 바다의 날', M, base + size * 2, 86, small, { color: FOAM, bold: true, lh: 1.4 });
  return s.items;
}

function light(a) {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', one = H < 115;
  full(s, 'sea-half', { at: [s.pick(0.5, one ? 0.4 : 0.3, 0.36), 0], alt: '물 밖과 물속이 반씩 보이는 그림. 위에는 하늘과 섬, 아래에는 잘피와 산호, 물결 무늬가 진 모랫바닥' });
  const y = title(s, '바닥까지\n햇빛이 닿습니다', M - 0.3, s.pick(3.8, one ? 3.4 : 5, 11), 90, s.pick(7.8, one ? 8.8 : 11, 12), INK);
  body(s, s.pick('얕은 바다에는 잘피와\n바닷말이 숲을 이루고\n그 사이에 작은 동물이\n모여 삽니다.', '얕은 바다에는 잘피와 바닷말이 숲을 이루고\n그 사이에 작은 동물이 모여 삽니다.', '얕은 바다에는 잘피와 바닷말이\n숲을 이루고 그 사이에\n작은 동물이 모여 삽니다.'), wide ? X2 + 4 : M, wide ? 4.7 : y + s.pick(0, 0.6, 2), s.pick(36, 88), s.pick(3.1, one ? 3.5 : 4, 4.6), INK);
  return s.items;
}

function coral(a) {
  const s = sheet(a), one = s.H < 115, what = '폴립이라는 작은 동물이 모여\n산호 하나를 이룹니다.\n밤에는 촉수로 먹이를 잡습니다.';
  full(s, 'sea-coral', { at: [s.pick(0.5, one ? 0.52 : 0.58, 0.64), 0.5], alt: '산호빛 가지산호와 말미잘 사이를 헤엄치는 흰동가리 두 마리' });
  const y = title(s, '산호는\n동물입니다', M - 0.5, s.pick(3.6, one ? 5 : s.H * 0.11, 26), 90, s.pick(9.8, one ? 14 : 15.6, 17), FOAM);
  body(s, s.pick('폴립이라는 작은 동물이 모여\n산호를 이룹니다. 밤에는\n촉수로 먹이를 잡습니다.', what, '폴립이라는\n작은 동물이 모여\n산호를 이룹니다.\n밤에는 촉수로\n먹이를 잡습니다.'), M, y + s.pick(0.8, 1.2), s.pick(48, 88), s.pick(3, one ? 3.4 : 3.7, 4.2), FOAM, { bold: true });
  return s.items;
}

function jelly(a) {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', one = !wide && H < 115;
  const y = s.text('해파리 몸은 거의 물입니다', M, s.pick(4.6, 5, 12), 86, s.pick(3.8, one ? 4.6 : 5.4, 5.8), { bold: true, color: INK });
  const end = title(s, '95%', M - 1.6, y + s.pick(0.8, 0, 1), 98, 30, INK, { lh: 1 }), jw = s.pick(H < 60 ? 52 : 56, one ? 72 : 92, 96);
  s.cutout('sea-jelly', s.pick(47, one ? 33 : 21, 6), s.pick(-1.5, end - jw * (one ? 0.27 : 0.17), end + 14), jw, { alt: JELLY });
  body(s, s.pick('뇌도 심장도 뼈도 없습니다.\n갓을 오므렸다 펴며 물을 밀어 헤엄칩니다.', '뇌도 심장도\n뼈도 없습니다.\n갓을 오므렸다 펴며\n물을 밀어 헤엄칩니다.', '뇌도 심장도 뼈도 없습니다.\n갓을 오므렸다 펴며 물을 밀어 헤엄칩니다.'), M, s.pick(H - 12.4, H - (one ? 26.4 : 33), end + 1), s.pick(60, 46, 88), s.pick(3.2, one ? 3.6 : 4.4, 4.2), INK);
  return s.items;
}

function mix(a) {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', one = !wide && H < 115, w = s.pick(31, 50), x0 = wide ? 38 : 0;
  const big = s.pick(7.4, one ? 10.6 : 11.8, 13), small = s.pick(3, one ? 3.4 : 4, 5), h = wide ? H : H - big * 2.24 - small * 2.9 - s.pick(0, one ? 8.6 : 11.4, 34);
  // 한 칸에 하나씩만 보이도록 그림 너비의 0.4 까지만 쓴다. 두 칸은 살짝 겹쳐 사이에 바탕색 줄이 비치지 않게 한다
  const zoom = Math.max(1, Math.min(1, (w / h) / (16 / 11)) / 0.4), at = (x) => [x, 0.5];
  s.photo('sea-pair', x0, 0, w + 0.15, h, { at: at(0.25), zoom, alt: '물에 떠 있는 투명한 해파리' });
  s.photo('sea-pair', x0 + w, 0, w, h, { at: at(0.75), zoom, alt: '물에 떠 있는 하얀 비닐봉지' });
  const n = s.pick(3.4, one ? 4.2 : 4.6, 5.2);
  s.text('해파리', x0 + s.pick(2.4, M), h - n * 1.3 - 2, w - 7, n, { bold: true, color: FOAM });
  s.text('비닐봉지', x0 + w + s.pick(2.4, X2 - 50), h - n * 1.3 - 2, w - 7, n, { bold: true, color: FOAM });
  const y = title(s, s.pick('바다거북\n눈에는\n둘 다\n해파리', '바다거북 눈에는\n둘 다 해파리'), M - 0.3, wide ? 4 : h + s.pick(0, one ? 2.2 : 3.4, 8), s.pick(34, 93), big, FOAM);
  body(s, s.pick('먹이로 알고 삼키면\n배 속이 막혀\n굶을 수도 있습니다.', '먹이로 알고 삼키면 배 속이 막혀\n굶을 수도 있습니다.'), M, wide ? H - 17 : y + s.pick(0, 0.6, 2), s.pick(30, 88), small, FOAM);
  return s.items;
}

function count(a) {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', one = !wide && H < 115, cut = s.pick(0, H * 0.38, H * 0.36), alt = '모래밭에 밀려온 페트병과 병뚜껑, 빨대, 밧줄, 스티로폼. 오른쪽에 파도 거품이 있다';
  if (wide) full(s, 'sea-shore', { alt }); else s.photo('sea-shore', 0, H - cut, 100, cut, { at: [1, 0.535], zoom: Math.max(1, Math.min(1, (16 / 9) / (100 / cut)) / 0.8), alt });
  const y = title(s, '한 시간에\n148개를 주웠습니다', M - 0.3, s.pick(3.8, 4.6, 12), 90, s.pick(6.8, 9, 10.4), INK);
  const end = s.text('5월 20일 목요일, 4학년 1반 24명', M, y + 0.6, 86, s.pick(3, one ? 3.4 : 3.8, 4.4), { color: INK, bold: true });
  s.chart(M - 1, end + 1.8, s.pick(52, 89), H - cut - end - s.pick(4.6, 3, 5), { kind: 'hbar', labels: ['플라스틱 조각', '스티로폼', '병뚜껑', '밧줄과 그물', '비닐', '유리와 캔'], series: [{ name: '주운 쓰레기', values: [46, 37, 24, 19, 14, 8] }], palette: 'mono', colors: [RED], unit: '개', color: INK });
  // 세로 모양은 그림 왼쪽의 빈 모래밭에 가장 많았던 것을 적는다
  if (!wide) { const slim = a < 0.75, big = s.pick(0, slim ? 5.2 : 5.6, 5.8), text = s.pick('', '가장 많은 것은\n플라스틱 조각', '가장\n많은 것은\n플라스틱\n조각'), rows = text.split('\n').length; title(s, text, M - 0.2, H - s.pick(0, 6, 14) - big * 1.2 * rows, 48, big, RED, { lh: 1.2 }); }
  return s.items;
}

const FOUR = [['불가사리', '팔이 잘려도\n다시 자랍니다', '팔이 잘려도\n새 팔이\n자랍니다'], ['성게', '이빨 다섯 개로\n갉아 먹습니다', '이빨\n다섯 개로\n갉아 먹습니다'], ['말미잘', '독이 있는 촉수로\n먹이를 잡습니다', '독이 있는\n촉수로 먹이를\n잡습니다'], ['가리비', '껍데기를 여닫아\n헤엄칩니다', '껍데기를\n여닫아\n헤엄칩니다']];
function pick(a) {
  const s = sheet(a), { H } = s, wide = s.mode === 'wide', row = s.mode === 'even', long = row && H > 115, w = s.pick(24, 22, 50), h = s.pick(H / 2, long ? 22 : 20, H * 0.29);
  const n = s.pick(3.4, long ? 4.4 : 3.8, 5), t = s.pick(2.8, long ? 3.3 : 2.8, 3.7), left = row ? M : 0, up = row ? M : 0;
  let below = 0;
  FOUR.forEach(([name, what, slim], k) => {
    const x = left + (row ? k : k % 2) * w, y = up + (row ? 0 : Math.floor(k / 2) * h), rows = long ? 3 : 2, pad = s.pick(2.2, 0, k % 2 ? X2 - 50 : M);
    // 칸 사이에 바탕색 줄이 비치지 않게 살짝 겹친다
    s.photo('sea-four', x, y, w + (row ? k < 3 : k % 2 < 1) * 0.15, h + (!row && k < 2) * 0.15, { at: [0.125 + k * 0.25, s.pick(1, 0.34, 0.47)], zoom: Math.max(1, Math.min(1, (w / h) / 3.2) / 0.25), alt: `모랫바닥에 있는 ${name}` });
    // 가로와 긴 모양은 그림 아래쪽 모래 위에, 나머지는 그림 밑에 적는다
    const top = row ? up + h + 1.4 : y + h - n * 1.25 - t * 1.25 * rows - s.pick(1.6, 0, 2.4);
    s.text(name, x + pad, top, w - pad, n, { bold: true, color: INK, lh: 1.25 });
    below = s.text(long ? slim : what, x + pad, top + n * 1.25, w - pad, t, { bold: true, color: INK, lh: 1.25 });
  });
  const x = wide ? X2 : M, y = title(s, long || wide ? '하나를 골라\n소개해 보세요' : '하나를 골라 소개해 보세요', x - 0.3, s.pick(4, below + (long ? 4 : 2.6), h * 2 + 5), s.pick(44, 88), s.pick(7, long ? 11 : 7.4, 7.4), INK);
  const size = s.pick(3.2, long ? 4 : 3.6, 4.4), rows = [['고른 생물', ''], ['사는 곳', ''], ['먹이', ''], ['놀라운 점', '']], looks = {};
  rows.forEach((r, i) => r.forEach((_, c) => { looks[`${i}:${c}`] = { bl: 0, br: 0, ...(i === 0 ? { bt: 0 } : {}), ...(c === 0 ? { bold: true } : {}) }; }));
  s.table(rows, x - size * 0.5, y + 1.4, s.pick(41, 88) + size * 0.5, H - y - s.pick(5.4, 6, 12), { cols: [1.25, 2], size, color: INK, lc: INK, line: 0.2, align: 'l', looks });
  return s.items;
}

function last(a) {
  const s = sheet(a);
  full(s, 'sea-floor', { at: [s.pick(0.5, 0.74, 0.76), s.pick(0.35, 0.5)], alt: '물결 무늬 빛이 어른거리는 모랫바닥 위의 불가사리와 가리비 껍데기' });
  const y = title(s, '9월에\n다시 줍겠습니다', M - 0.4, s.pick(3.4, s.H < 115 ? 5 : s.H * 0.11, 26), 90, s.pick(8.8, s.H < 115 ? 11 : 12.2, 12.4), FOAM);
  body(s, '9월 18일 토요일, 국제 연안정화의 날\n오전 10시, 학교 앞 바닷가', M, y + s.pick(0.4, 0.4, 1), s.pick(60, 88), s.pick(3, s.H < 115 ? 3.4 : 3.9, 4.4), FOAM, { bold: true });
  return s.items;
}

export const SEA = deck('sea', '얕은 바다', '주제 테마', '바다 생물이나 환경 수업을 발표할 때', '과학 환경 생태 해양 생물 해파리 산호 바다거북 플라스틱 쓰레기', [
  ['cover', '표지', '#0A5C86', cover],
  ['light', '햇빛이 닿는 바다', '#BFE6EC', light],
  ['coral', '큰 한마디', '#07446E', coral],
  ['jelly', '해파리', MIST, jelly],
  ['mix', '해파리와 비닐봉지', '#052A50', mix],
  ['count', '주운 쓰레기', '#F1EDDE', count],
  ['pick', '골라서 소개하기', CORAL, pick],
  ['last', '마무리', '#0A4F78', last],
]);
