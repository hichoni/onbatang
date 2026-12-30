// 토기와 기와: 흙으로 굽고 돌로 쌓은 신라. 초등 5학년의 경주 답사 발표(2027년 10월).
// 네 세로줄(5.5, 27.75, 50, 72.25)과 오른쪽 끝 94.5 를 여덟 쪽 내내 쓴다. 제목과 연도는 바탕체, 작은 글은 본고딕.
// 그림은 tools/plates/history.mjs 가 그린다. 연도와 유물 이름은 교과서에 나오는 것만 적었다. 날짜는 2027년 달력과 맞다(10월 21일 목요일, 29일 금요일).
import { sheet, deck, SERIF } from './kit.js';
import { plateRatio } from '../plates/index.js';

const INK = '#1B1E1A', BONE = '#ECE6D8', WALL = '#CCCBAC', CLAY = '#8E3F25', KILN = '#C8653C', ASH = '#C9C7B6', LOAM = '#33251B', SUN = '#FFDFA0', ROOM = '#1C2119', SKY = '#C3CCC4';
const L1 = 5.5, L2 = 27.75, L3 = 50, L4 = 72.25;
const serif = (color, more = {}) => ({ font: SERIF, color, lh: 1.1, ...more });

// 1. 표지: 처마가 위에서 내려오고, 제목은 그 아래 볕 드는 벽에 선다
function cover(a) {
  const s = sheet(a), H = s.H, alt = '이끼 낀 기와지붕의 처마 끝, 연꽃무늬를 새긴 둥근 기와가 줄지어 있다';
  if (s.mode === 'wide') {
    const high = H > 60, size = high ? 16.4 : 14.8, small = 2.9;
    // 처마 그림자가 제목에 걸리지 않게 조금 당겨서 아래쪽에 맞춘다
    s.photo('history-eaves', 0, 0, 100, high ? 62 : H, { at: [high ? 0.6 : 0.51, 1], zoom: high ? 1.06 : 1.14, alt });
    s.text('천 년\n지붕 아래', L1 - 0.9, H - (high ? 6.4 : 4.4) - size * 2.12, 72, size, serif(INK, { lh: 1.06 }));
    s.text('경주 답사 발표\n가람초 5학년 2반\n2027년 10월 29일', L4, H - 5.4 - small * 4.5, 25.5, small, { color: INK, lh: 1.5 });
    return s.items;
  }
  const one = a > 0.9, five = a > 0.75, ph = s.pick(0, one ? 64 : five ? 78 : 90, 116), size = s.pick(0, 20.6, 21), small = s.pick(0, 3.2, 4.4), low = s.pick(0, 5.5, 13), y = H - low - small * 2.9;
  s.photo('history-eaves', 0, 0, 100, ph, { at: [s.pick(0, 0.7, 0.72), 0], alt });
  s.text('천 년\n지붕 아래', L1 - 1.1, y - s.pick(0, 3, 6) - size * 2.12, 92, size, serif(INK, { lh: 1.06 }));
  s.text('경주 답사 발표\n2027년 10월 29일', L1, y, 43, small, { color: INK, lh: 1.45 });
  s.text('가람초등학교\n5학년 2반', L3, y, 43, small, { color: INK, lh: 1.45 });
  return s.items;
}

// 2. 여는 글: 큰 말 하나와 박물관 진열장
function left(a) {
  const s = sheet(a), H = s.H, alt = '박물관 조명 아래 놓인 목이 긴 항아리, 연꽃무늬 기와, 금귀걸이';
  const next = '붉은 것은 연꽃무늬 수막새,\n처마 끝에 놓던 기와입니다.';
  if (s.mode === 'wide') {
    // A4 처럼 높은 장은 그림의 양옆이 잘리지 않게 줄이고, 설명을 그림 밑에 적는다
    const high = H > 60, small = 3, y = H - 5.4 - small * (high ? 6.4 : 10.2);
    s.photo('history-case', L3, 0, L3, high ? H - 16.8 : H, { at: [0.5, 0.45], alt });
    s.text('남은 것', L1 - 0.8, high ? 5 : 2.4, 45, 13.4, serif(INK));
    s.text('10월 21일 목요일, 우리 반이\n경주에 다녀왔습니다.\n나무로 지은 집은 거의 사라졌지만\n흙과 돌, 금은 남았습니다.', L1, y, 43, small, { color: INK, lh: 1.6 });
    s.text(next, high ? L3 : L1, H - 5.4 - small * 3.2, 43, small, { color: CLAY, bold: true, lh: 1.6 });
    return s.items;
  }
  if (s.mode === 'even') {
    // 진열장 그림이 잘리지 않게 오른쪽에 통째로 두고, 왼쪽 빈 줄기에 그림 설명을 적는다
    const one = a > 0.9, five = a > 0.75, small = one ? 2.9 : five ? 3.4 : 3.9, lines = one ? 2 : 3, y = H - 5.5 - small * 1.55 * lines, size = five ? 19 : 24, end = one ? y - 3.4 : y - 2.4 - size * 1.1 - 1.4;
    s.photo('history-case', L2, 0, 100 - L2, end, { at: [0.5, 0.45], alt });
    if (one) s.text('남은\n것', L1 - 0.6, 3.6, 22, 11, serif(INK)); else s.text('남은 것', L1 - 1, end + 1.4, 90, size, serif(INK));
    s.text('붉은 것은\n연꽃무늬\n수막새입니다.\n처마 끝에 놓던\n기와입니다.', L1, end - 3 * 7.5 - (one ? 0 : 0.6), 21, 3, { color: CLAY, bold: true, lh: 1.5 });
    s.text(one ? '10월 21일 목요일, 우리 반이 경주에 다녀왔습니다.\n나무로 지은 집은 거의 사라졌지만 흙과 돌, 금은 남았습니다.' : '10월 21일 목요일, 우리 반이 경주에 다녀왔습니다.\n나무로 지은 집은 거의 사라졌지만\n흙과 돌, 금은 남았습니다.', L1, y, 89, small, { color: INK, lh: 1.55 });
    return s.items;
  }
  const small = 4, y = H - 13 - small * 10, size = 24, top = y - 5 - size * 1.1;
  s.photo('history-case', 0, 0, 100, top - 5, { at: [0.5, 0.47], alt });
  s.text('남은 것', L1 - 1, top, 90, size, serif(INK));
  s.text('10월 21일 목요일, 우리 반이\n경주에 다녀왔습니다.\n나무로 지은 집은 거의 사라졌지만\n흙과 돌, 금은 남았습니다.', L1, y, 89, small, { color: INK, lh: 1.55 });
  s.text(next, L1, y + small * 6.9, 89, small, { color: CLAY, bold: true, lh: 1.55 });
  return s.items;
}

// 3. 큰 한마디: 그늘진 흙바닥에 글이 놓이고, 볕 드는 구덩이에서 항아리와 기와가 나온다
function dig(a) {
  const s = sheet(a), H = s.H, alt = '흰 줄을 친 발굴 구덩이에 반쯤 드러난 항아리와 연꽃무늬 기와', words = '땅을 팔 때마다\n신라가 나옵니다', by = '박물관에서 만난\n해설사 선생님 말씀';
  if (s.mode === 'wide') {
    const size = 8.8;
    s.photo('history-dig', 0, 0, 100, H, { at: [0.56, 0.5], alt });
    s.text(words, L1 - 0.6, H - 4.6 - size * 2.36, 70, size, serif(BONE, { lh: 1.18 }));
    s.text(by, L1, 5.4, 30, 2.9, { color: BONE, lh: 1.5 });
    return s.items;
  }
  const one = a > 0.9, size = s.pick(0, one ? 11.4 : 12.4, 12.8), small = s.pick(0, 3.3, 4.4), low = s.pick(0, 5.5, 14), y = H - low - small * 3;
  s.photo('history-dig', 0, 0, 100, H, { at: [s.pick(0, one ? 0.61 : 0.66, 0.74), 0.5], alt });
  s.text(by, L1, y, 80, small, { color: BONE, lh: 1.5 });
  s.text(words, L1 - 0.6, y - s.pick(0, 2.6, 6) - size * 2.36, 92, size, serif(BONE, { lh: 1.18 }));
  return s.items;
}

// 4. 그림과 설명: 굽다리 접시가 두 글자 사이에 선다
const NOTES = [['굽다리 접시', '굽이 높은 그릇입니다.\n뚜껑을 덮어 썼습니다.'], ['네모 구멍 두 줄', '신라 그릇은 두 줄이\n서로 어긋나 있습니다.']];
function pottery(a) {
  const s = sheet(a), H = s.H, alt = '뚜껑을 덮은 잿빛 굽다리 접시, 굽에 네모 구멍이 두 줄로 뚫려 있다';
  const note = ([name, what], x, y, w, big, small) => s.text(what, x, s.text(name, x, y, w, big, serif(BONE, { lh: 1.2 })) + 0.8, w, small, { color: ASH, lh: 1.5 });
  if (s.mode === 'wide') {
    const high = H > 60, w = high ? 52 : 48, h = w / plateRatio('history-goblet'), y = H - 5.4 - 14.6, top = high ? 2 : -1.6;
    s.text('토', L1 - 0.9, top, 34, 30, serif(KILN, { fit: false }));
    s.text('기', 65.7, top, 34, 30, serif(KILN, { fit: false }));
    s.cutout('history-goblet', 50 - w / 2, H - h + (high ? 0 : 4.4), w, { alt });
    note(NOTES[0], L1, y, 30, 4.1, 2.9);
    note(NOTES[1], L4 - 4.4, y, 30, 4.1, 2.9);
    return s.items;
  }
  const one = a > 0.9, big = s.pick(0, 5, 6.6), small = s.pick(0, 3.1, 4.2), w = s.pick(0, one ? 62 : a > 0.75 ? 75 : 84, 98), h = w / plateRatio('history-goblet'), low = s.pick(0, 5.5, 13), row = big * 1.2 + 0.8 + small * 3, y = H - low - row;
  s.text('토', L1 - 0.9, s.pick(0, one ? -2 : 0, 6), 38, 30, serif(KILN, { fit: false }));
  s.text('기', 62, s.pick(0, one ? -2 : 0, 6), 38, 30, serif(KILN, { fit: false }));
  s.cutout('history-goblet', 50 - w / 2, y - h - s.pick(0, one ? -1 : 3, 6), w, { alt });
  note(NOTES[0], L1, y, 43, big, small);
  note(NOTES[1], L3 + 1, y, 43, big, small);
  return s.items;
}

// 5. 비교: 해 질 녘의 돌탑은 위에서, 밤의 첨성대는 아래에서 한 단 어긋나게 맞붙는다. 어긋난 자리에 이름을 적는다
const STONES = [['석가탑', '네모난 돌을 쌓아\n위로 갈수록 좁아집니다.'], ['첨성대', '돌을 둥글게 쌓고\n네모난 창을 냈습니다.']];
const halfOf = (s, side, x, y, w, h, alt) => { const part = Math.min(1, w / h / plateRatio('history-stones')); s.photo('history-stones', x, y, w, h, { at: [side ? 0.752 : 0.248, 0.545], zoom: Math.max(1, part / 0.494), alt }); };
function stones(a) {
  const s = sheet(a), H = s.H, alts = ['해 질 녘 들판에 선 삼층 돌탑', '별이 뜬 밤, 조명을 받은 첨성대'];
  if (s.mode === 'wide') {
    const high = H > 60, x = high ? 40 : 43, w = (100 - x) / 2, small = 3, name = high ? 5.4 : 4.8, step = name * 1.2 + (high ? 6.2 : 4.2);
    halfOf(s, 0, x, 0, w, H - step, alts[0]);
    halfOf(s, 1, x + w, step, w, H - step, alts[1]);
    s.text('돌을\n쌓는 법', L1 - 0.7, high ? 4.4 : 1.6, x - 6, high ? 10.4 : 9.8, serif(INK, { lh: 1.06 }));
    s.text('석가탑', x + 0.4, H - step + 1.2, w, name, serif(CLAY, { lh: 1.2 }));
    s.text('첨성대', x + w + 1.7, step - name * 1.2 - 1, w - 2, name, serif(CLAY, { lh: 1.2 }));
    s.text('석가탑은 네모난 돌을 쌓아\n위로 갈수록 좁아집니다.', L1, H - 5.4 - small * 6.9, x - 7, small, { color: INK, lh: 1.5 });
    s.text('첨성대는 돌을 둥글게 쌓고\n네모난 창을 냈습니다.', L1, H - 5.4 - small * 3, x - 7, small, { color: INK, lh: 1.5 });
    return s.items;
  }
  const one = a > 0.9, five = a > 0.75, small = s.pick(0, one ? 2.8 : 3.2, 4), name = s.pick(0, one ? 5 : 6, 7.4), size = s.pick(0, one ? 10.8 : 15.4, 15.6), up = s.pick(0, 3.4, 10);
  const x = one ? L2 : 0, w = (100 - x) / 2, cap = name * 1.2 + 0.6 + small * 2.9, head = one ? 0 : up + size * 1.1 + s.pick(0, 3, 5), step = cap + s.pick(0, one ? 8 : 7.6, 16), tall = H - head - step;
  halfOf(s, 0, x, head, w, tall, alts[0]);
  halfOf(s, 1, x + w, head + step, w, tall, alts[1]);
  s.text(one ? '돌을\n쌓는\n법' : '돌을 쌓는 법', L1 - 0.8, up, one ? 25 : 92, size, serif(INK, one ? { lh: 1.06 } : {}));
  STONES.forEach(([n, what], i) => { const left = i ? x + w + (one ? 1.2 : 2) : one ? x + 0.6 : L1, y = i ? head + step - cap - 2.4 : head + tall + 2; s.text(what, left, s.text(n, left, y, w - 3, name, serif(CLAY, { lh: 1.2 })) + 0.6, one ? w - 1.4 : 44, small, { color: INK, lh: 1.45 }); });
  return s.items;
}

// 6. 연표: 땅을 자른 옆모습. 제목은 풀 뒤에 서고, 흙의 층마다 그때의 일을 적는다. BANDS 는 그림에서 층의 위아래 끝(그림 높이의 몇 배)이다
const YEARS = [['2027년', '우리가 밟고 선 땅', BONE], ['935년', '신라가 고려에 항복', BONE], ['771년', '성덕대왕신종 완성', INK], ['676년', '신라가 삼국을 통일', BONE], ['기원전 57년', '신라를 세웠다고 전함', BONE]];
const BANDS = [0.1, 0.26, 0.43, 0.625, 0.805, 1];
function years(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', one = !wide && a > 0.9, alt = '풀이 자란 땅의 옆모습. 다섯 층의 흙 사이로 목이 긴 항아리와 붉은 수막새, 기와 조각이 드러나 있다';
  const slim = !wide && a < 0.75, ph = H * s.pick(0.8, one ? 0.83 : slim ? 0.745 : 0.83, 0.735), top = H - ph, seen = Math.min(1, plateRatio('history-strata') / (100 / ph)), at = (part) => top + (part / seen) * ph, ground = at(BANDS[0]);
  const size = s.pick(H > 60 ? 13 : 10.6, one ? 13.4 : slim ? 17 : 14.2, 21), rows = slim ? 2 : 1;
  // 긴 풀잎 끝만 글자의 발끝에 닿는다
  s.text(slim ? '깊을수록\n옛날' : '깊을수록 옛날', L1 - 0.8, ground - size * (1.06 * rows - 0.06) - ph * s.pick(0.076, 0.07), 92, size, serif(INK, { lh: 1.06 }));
  // 오려 낸 그림이라 내 사진으로 바꾸는 자리에 들지 않는다
  s.photo('history-strata', 0, top, 100, ph, { at: [s.pick(0.6, one ? 0.72 : 0.755, 0.75), 0], deco: 'cut', alt });
  YEARS.forEach(([year, what, color], i) => {
    const mid = (at(BANDS[i]) + Math.min(H, at(BANDS[i + 1]))) / 2;
    if (wide) { s.text(year, L1, mid - 5.6 * 0.55, 32, 5.6, serif(color)); s.text(what, L2 + 11.1, mid - 3 * 0.65, 36, 3, { color, bold: true }); return; }
    const big = s.pick(0, one ? 5.6 : 6.4, 7.4), small = s.pick(0, one ? 3 : 3.4, 4);
    s.text(what, L1, s.text(year, L1, mid - (big * 1.1 + small * 1.35) / 2, 46, big, serif(color)), 46, small, { color, bold: true, lh: 1.35 });
  });
  return s.items;
}

// 7. 표: 세 나라 정리하기
const NATIONS = (tall, one) => [['', '고구려', '백제', '신라'], ['도읍', one ? '졸본, 국내성,\n평양' : tall ? '졸본\n국내성\n평양' : '졸본, 국내성, 평양', one ? '한성, 웅진,\n사비' : tall ? '한성\n웅진\n사비' : '한성, 웅진, 사비', tall ? '금성\n(경주)' : '금성(경주)'], ['전성기', tall ? '5세기\n장수왕' : '5세기 장수왕', tall ? '4세기\n근초고왕' : '4세기 근초고왕', tall ? '6세기\n진흥왕' : '6세기 진흥왕'], ['문화유산', '고분 벽화', tall ? '금동\n대향로' : '금동 대향로', '금관'], ['멸망', '668년', '660년', '935년']];
function nations(a) {
  const s = sheet(a), H = s.H, wide = s.mode === 'wide', tall = !wide, looks = {}, lines = NATIONS(tall, tall && a > 0.9), alt = '둥근 수막새가 나란히 놓인 처마 끝';
  lines.forEach((line, r) => line.forEach((_, c) => { looks[`${r}:${c}`] = { bl: 0, br: 0, ...(r ? {} : { bt: 0 }), ...(r === 4 ? { bb: 0 } : {}), color: c === 3 ? SUN : c ? BONE : '#EBC6B1', ...(r === 0 || c === 3 ? { bold: true } : {}) }; }));
  const rw = s.pick(100, a > 0.9 ? 116 : 140, 190), rh = rw / plateRatio('history-roof'), roof = rh - s.pick(H > 60 ? 8 : 15.6, a > 0.9 ? 13 : 2, 0), size = s.pick(H > 60 ? 9 : 7.8, 10.4, 13), y = roof + s.pick(H > 60 ? 3 : 1.2, a > 0.9 ? 3 : 5, 7), top = y + size * 1.2 + s.pick(H > 60 ? 2 : 0.4, 2, 4);
  s.cutout('history-roof', (100 - rw) / 2, roof - rh, rw, { alt });
  s.text('세 나라 정리하기', L1 - 0.4, y, 90, size, serif(BONE, { lh: 1.2 }));
  s.table(lines, L1 - 1.2, top, 91, H - top - s.pick(H > 60 ? 5 : 3.4, 4, 12), { cols: wide ? [0.86, 1.52, 1.36, 1.22] : [0.98, 1.1, 1.1, 1.05], align: 'l', size: s.pick(H > 60 ? 3.1 : 2.9, a > 0.9 ? 3 : 3.3, 3.8), lc: '#BE7458', line: 0.16, looks });
  return s.items;
}

// 8. 활동으로 마무리: 조명만 켜진 빈 진열대와, 직접 쓰는 유물 카드
const CARD = [['이름', ''], ['본 곳', ''], ['재료', ''], ['고른 까닭', '']];
function empty(a) {
  const s = sheet(a), H = s.H, alt = '조명만 켜진 빈 진열대', title = '마지막 칸은\n비워 두었습니다', ask = '기억에 남는 것을 고르세요.';
  const looks = Object.fromEntries(CARD.flatMap((_, r) => [0, 1].map((c) => [`${r}:${c}`, { bl: 0, br: 0, ...(r ? {} : { bt: 0 }), ...(r === 3 ? { bb: 0 } : {}), color: c ? INK : CLAY, ...(c ? {} : { bold: true }) }])));
  const card = (x, y, w, h, big, size) => { const top = y + 3.6 + big * 1.25 + size * 1.4; s.rect(x, y, w, h, BONE); s.text(ask, x + 3, s.text('유물 카드', x + 3, y + 2.2, w - 6, big, serif(INK, { lh: 1.25 })) + 0.2, w - 6, size, { color: INK, lh: 1.4 }); s.table(CARD, x + 1.5, top, w - 3, h - (top - y) - 1.6, { cols: [1.4, 2.3], size, align: 'l', looks, lc: '#A9A38F', line: 0.14 }); };
  if (s.mode === 'wide') {
    s.photo('history-empty', 0, 0, 100, H, { at: [0.5, 0.5], alt });
    s.text(title, L1 - 0.4, 4.4, 43, 6.4, serif(BONE, { lh: 1.2 }));
    card(L3, 5.4, 44.5, H - 10.8, 5.6, 3);
    return s.items;
  }
  const one = a > 0.9, h = s.pick(0, one ? 50 : 62, 88), y = H - h - s.pick(0, 5.5, 13);
  // 유리 진열장은 카드 바로 위에 선다(0.735 는 그림에서 유리 상자의 바닥)
  s.photo('history-empty', 0, 0, 100, y / 0.735, { at: [s.pick(0, one ? 0.36 : 0.29, 0.275), 0.5], alt });
  s.text(a > 0.75 ? title.replace('\n', ' ') : title, L1 - 0.4, s.pick(0, 5, 11), 89, s.pick(0, a > 0.75 ? 7.2 : 9.8, 11), serif(BONE, { lh: 1.2 }));
  card(L1, y, 89, h, s.pick(0, 6.4, 8), s.pick(0, 3.4, 4));
  return s.items;
}

export const HISTORY = deck('history', '토기와 기와', '주제 테마', '역사 수업이나 유적지 답사를 발표할 때', '역사 사회 삼국 신라 경주 유물 유적지 문화유산 박물관 답사 현장체험학습', [
  ['cover', '표지', WALL, cover],
  ['left', '여는 글', BONE, left],
  ['dig', '큰 한마디', LOAM, dig],
  ['pottery', '그릇과 설명', INK, pottery],
  ['stones', '두 가지 비교', BONE, stones],
  ['years', '흙의 층 연표', SKY, years],
  ['nations', '세 나라 표', CLAY, nations],
  ['card', '유물 카드 쓰기', ROOM, empty],
]);
