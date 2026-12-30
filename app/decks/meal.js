// 한 끼의 여행: 점토로 빚은 채소와 스테인리스 식판. 초등 5학년 실과 발표, 수요일 급식 한 끼가 밭에서 식판까지 온 길(2027년 11월).
// 표지의 식판(칸마다 논과 밭이 들어 있다)이 점심 식판이 되고, 마지막 쪽에서 빈 식판이 된다. 왼쪽 여백 5.5 와 세로 기준선 29 · 52 · 75 를 함께 쓴다.
import { sheet, deck, POP } from './kit.js';

const PUMPKIN = '#F6B92E', TOMATO = '#C42B18', SOIL = '#3A2014', CREAM = '#FAEFD6', SKY = '#FFE7AE', LEAF = '#143F27', INK = '#1D2B1C', GOLD = '#FFCB4A', CHILI = '#B82513', YOLK = '#FFDB78', SPROUT = '#DCE7AE';
const L1 = 5.5, L2 = 29, L3 = 52, L4 = 75;
// 통통한 제목 글꼴은 한 글자가 글자 크기의 0.81 배쯤이라, 칸에 맞춘 어림(줄이기)을 끄고 크기를 직접 정한다
const big = (color, lh = 1.02) => ({ font: POP, color, lh, fit: false });
const ALT = {
  cover: '칸마다 벼, 배추밭, 당근밭, 무밭, 감나무가 들어 있는 급식판', noon: '쌀밥, 배추된장국, 달걀말이, 깍두기, 단감이 담긴 급식판과 우유갑, 수저', empty: '숟가락과 감 꼭지만 남은 빈 급식판',
  soil: '밭을 잘라 본 단면, 흙 속에서 굵게 자란 무 두 개와 지렁이', root: '잎이 달린 당근 두 개', leaf: '배추 한 포기', fruit: '토마토 두 개와 단감 한 개',
  road: '무와 배추를 싣고 학교로 가는 빨간 트럭, 길에 떨어진 감 두 개', steam: '김이 나는 쌀밥 한 그릇과 배추된장국 한 그릇',
};
const put = (s, id, x, y, w, more) => s.cutout(`meal-${id}`, x, y, w, { alt: ALT[id], ...more });
// 장 끝까지 까는 그림: 끝에 바탕색이 가는 줄로 비치지 않게 조금 넘치게 놓는다
const fill = (s, id, x, y, w, h, more) => s.photo(`meal-${id}`, x - 0.3, y, w + 0.6, h + 0.3, { alt: ALT[id], ...more });

// 1. 표지: 논과 밭이 든 식판이 제목 앞에 놓인다
function cover(a) {
  const s = sheet(a), { H } = s, high = H > 60, title = '한 끼의\n여행', who = '햇살초등학교\n5학년 2반', when = '실과 발표, 2027년 11월 26일 금요일';
  if (s.mode === 'wide') {
    const size = high ? 26 : 24;
    s.text(title, L1 - 1, high ? 2.4 : 0.4, 90, size, big(LEAF, 0.98));
    put(s, 'cover', high ? 37 : 35.4, high ? 20 : 7.4, high ? 77 : 75);
    s.text(`${who} 실과`, L4 + (high ? 3 : 1.6), high ? 5.4 : 4.2, 20, 2.9, { color: LEAF, bold: true, lh: 1.42 });
    s.text('2027년 11월 26일 금요일', L1, H - 2.6 - 2.9 * 1.3, 40, 2.9, { color: LEAF, bold: true });
    return s.items;
  }
  // 정사각형과 세로로 긴 장: 식판은 아래 끝에 걸치고, 학교와 날짜는 '여행' 옆(긴 장은 아래)의 빈자리에 놓는다
  const one = a > 0.9, tall = s.mode === 'tall', small = s.pick(0, 3, 4.4), w = s.pick(0, one ? 92 : 124, 150), size = one ? 27 : 30, top = s.pick(0, one ? 1 : a > 0.75 ? 2 : 6, 11);
  s.text(title, L1 - 1.2, top, 96, size, big(LEAF, 0.98));
  put(s, 'cover', s.pick(0, one ? 14 : -10, -27), H - (w / 1.29) * (one ? 0.93 : 0.9), w);
  s.text(tall ? `${who.replace('\n', ' ')}\n2027년 11월 26일 금요일` : `${who.replace('\n', ' ')}\n${when.replace(', ', '\n')}`, tall ? L1 : 57, top + size * (tall ? 2.14 : one ? 1.08 : 1.16), tall ? 60 : 40, small, { color: LEAF, bold: true, lh: 1.42 });
  return s.items;
}

// 2. 오늘의 식판: 칸 바로 위와 아래에 이름과 식품군을 적는다. 셋째 값은 그 칸의 오른쪽 끝(식판 속 자리 x), 넷째 값은 앞줄인가
const FOODS = [['달걀말이', '고기·생선·달걀·콩류', -1.2, 0], ['깍두기', '채소류', 0.9, 0], ['단감', '과일류', 3, 0], ['쌀밥', '곡류', -0.2, 1], ['배추된장국', '채소류', 2.95, 1]];
function noon(a) {
  const s = sheet(a), { H } = s, ratio = 2, wide = s.mode === 'wide', high = wide && H > 60, one = a > 0.9;
  const w = s.pick(high ? 78 : 74, one ? 112 : 118, 124), x0 = s.pick(high ? 23.6 : 27, -6, -9), tall = w / ratio;
  const y0 = s.pick((H - tall) / 2 + (high ? 4 : 0.6), one ? 34 : H * 0.425 + 1, 86), px = (x) => x0 + (w * ((x + 0.12) / 5.71 + 1)) / 2, py = (z) => y0 + (tall * (z / 2.856 + 1)) / 2;
  const name = s.pick(3.1, 3.6, 4.4), small = s.pick(2.6, one ? 2.7 : 3, 3.6), lead = '11월 17일\n수요일 점심';
  put(s, 'noon', x0, y0, w);
  if (wide) { s.text('한 끼에\n다섯\n식품군', L1 - 0.4, 3.6, 25, 8.2, big(CREAM, 1.1)); } else s.text(one ? '한 끼에\n다섯 식품군' : '한 끼에\n다섯\n식품군', L1 - 0.4, s.pick(0, one ? 2.4 : 4, 12), 90, s.pick(0, one ? 11.4 : a > 0.75 ? 13 : 15, 19.4), big(CREAM, 1.06));
  // 이름은 칸의 오른쪽 끝에 맞춘다. 글상자는 앞 칸의 이름까지만 넓힌다(넘치면 옆 이름을 눌렀을 때 이것이 골라진다)
  FOODS.forEach(([dish, group, x, low], i) => {
    const y = low ? py(2.45) + 1 : py(-2.45) - (name + small) * 1.32 - 0.8, more = (color) => ({ color, align: 'r' });
    const before = FOODS[i - 1], room = before && before[3] === low ? px(x) - px(before[2]) - 0.6 : wide ? 27 : 34;
    s.text(dish, px(x) - room, y, room, name, { ...more(YOLK), bold: true }); s.text(group, px(x) - room, y + name * 1.32, room, small, more(CREAM));
  });
  // 우유는 갑 아래에(가로), 다른 모양에서는 왼쪽 여백에
  const mw = wide ? 17.4 : 24, mx = wide ? px(-4.12) - mw : L1, my = wide ? py(1.75) : py(2.45) + 1, al = wide ? 'r' : 'l';
  s.text('우유', mx, my, mw, name, { color: YOLK, bold: true, align: al }); s.text('우유·유제품류', mx, my + name * 1.32, mw, small, { color: CREAM, align: al });
  if (wide) s.text(lead, L1, H - 4.4 - 2.8 * 2.84, 16, 2.8, { color: CREAM, lh: 1.42 });
  return s.items;
}

// 3. 큰 한마디: 땅 위에는 날짜, 땅속에는 깍두기가 된 무
function under(a) {
  const s = sheet(a), { H } = s, title = '깍두기는\n지난여름\n씨앗이었다', when = '8월 27일에 뿌린 씨앗이\n80일 만에 이만큼 자랐다.';
  if (s.mode === 'wide') {
    fill(s, 'soil', 0, 0, 100, H, { at: [0.6, 0.5] });
    const k = H / 56.25, size = 10.8;
    s.text(when, L1, 4.4, 44, 2.9, { color: INK, bold: true, lh: 1.42 });
    s.text(title, L1 - 0.4, 17.8 * k, 60, size, big(CREAM, 1.06));
    return s.items;
  }
  const one = a > 0.9, ph = s.pick(0, one ? 68 : a > 0.75 ? 84 : 98, 122), size = s.pick(0, one ? 11 : a > 0.75 ? 14 : 15.4, 17), small = s.pick(0, 3.4, 4), ww = 100 / (ph * 1.7778);
  s.photo('meal-soil', -0.3, -0.3, 100.6, ph + 0.3, { at: [Math.min(1 - ww / 2, s.pick(0, 0.69, 0.652)), 0.5], alt: ALT.soil });
  s.text(s.mode === 'tall' ? '8월 27일에 뿌린\n씨앗이 80일 만에\n이만큼 자랐다.' : when, L1, s.pick(0, 4.4, 8.6), 60, small, { color: INK, bold: true, lh: 1.42 });
  s.text(title, L1 - 0.4, H - s.pick(0, 4, 12) - size * 3.18, 90, size, big(CREAM, 1.06));
  return s.items;
}

// 4. 뿌리, 잎, 열매: 채소가 제 이름 위에 올라앉는다
const PARTS = [['뿌리', '당근과 무', '양분을 저장한다', 'root'], ['잎', '배추와 상추', '양분을 만든다', 'leaf'], ['열매', '토마토와 감', '속에 씨가 들어 있다', 'fruit']];
function parts(a) {
  const s = sheet(a), { H } = s;
  if (s.mode === 'wide') {
    const high = H > 60, size = 19.4, y = high ? 34 : 24.6, xs = [L1, 42.6, 63.2], low = high ? 57 : 44.8;
    PARTS.forEach(([word], i) => s.text(word, xs[i] - 0.8, y, i === 1 ? 20 : 38, size, big(TOMATO, 1)));
    const g = high ? 1.3 : 1;
    put(s, 'root', 6.4 - (g - 1) * 12, high ? -7 : -9, 30.4 * g); put(s, 'leaf', 38.8 - (g - 1) * 10, high ? -1.4 : -3, 24 * g); put(s, 'fruit', 63 - (g - 1) * 14, high ? 1.6 : 1.4, 32.4 * g);
    PARTS.forEach(([, who, what], i) => { s.text(who, xs[i], low, 30, 3.1, { color: INK, bold: true }); s.text(what, xs[i], low + 4.1, 30, 2.7, { color: INK }); });
    return s.items;
  }
  const one = a > 0.9, top = s.pick(0, one ? 1.6 : 3, 10), row = (H - top - s.pick(0, 2, 8)) / 3, size = s.pick(0, one ? 21 : 27, 30), small = s.pick(0, one ? 3 : 3.4, 4.2), name = small * 1.16;
  PARTS.forEach(([word, who, what, id], i) => {
    const y = top + row * i, right = i === 1, x = right ? 50 : L1, tw = size * 0.82 * [...word].length, al = right ? 'r' : 'l';
    s.text(word, right ? 94.5 - tw - 0.4 : L1 - 0.8, y + row * 0.04, tw + 8, size, big(TOMATO, 1));
    const h = row * (i === 2 ? s.pick(0, 0.94, 0.8) : i ? 1.02 : 1.14), w = h * { root: 1000 / 1300, leaf: 0.75, fruit: 1.2 }[id];
    put(s, id, right ? 27 - w / 2 : Math.min(98 - w, 74 - w / 2), y + row * 0.5 - h / 2, w);
    const ty = y + row * 0.04 + size * 1.02; s.text(who, x, ty, 44.5, name, { color: INK, bold: true, align: al }); s.text(what, x, ty + name * 1.34, 44.5, small, { color: INK, align: al });
  });
  return s.items;
}

// 5. 오는 길: 월요일의 밭에서 수요일의 식판까지
const WAY = [['월 9:00', '무와 배추를 뽑아\n트럭에 싣는다'], ['화 14:00', '급식실에서\n깍두기를 담근다'], ['수 8:00', '들어온 재료가\n신선한지 살핀다'], ['수 12:10', '다섯 칸에 담아\n따뜻할 때 나눈다']];
function way(a) {
  const s = sheet(a), { H } = s, title = '밭에서 식판까지 사흘';
  if (s.mode === 'wide') {
    const high = H > 60, y = high ? 17.4 : 11.1;
    // 발표 화면에서는 장을 가득 덮는다. 위 끝이 비면 바탕색을 바꿨을 때 가는 줄이 비친다
    if (high) fill(s, 'road', 0, H - 55.45, 100, 56.25); else s.photo('meal-road', -0.9, -0.3, 101.8, 57.26, { alt: ALT.road });
    s.text(title, L1 - 0.3, high ? 4 : 1.2, 92, high ? 9.4 : 8.6, big(LEAF, 1.1));
    WAY.forEach(([time, what], i) => { const x = [L1, L2, L3, L4][i]; s.text(time, x - 0.2, y, 24, high ? 5 : 4.4, big(TOMATO, 1.1)); s.text(what, x, y + (high ? 6.2 : 5), 23.4, high ? 3 : 2.9, { color: INK, lh: 1.36 }); });
    return s.items;
  }
  const one = a > 0.9, ph = s.pick(0, one ? 66 : 74, 76), big1 = s.pick(0, one ? 10.4 : 14, 15.4), time = s.pick(0, one ? 6.4 : 8, 9.4), small = s.pick(0, one ? 3 : 3.5, 4.5);
  // 그림 맨 아래의 가는 풀 줄은 장 밖으로 내린다. 감 하나와 학교가 잘리지 않는 자리를 남긴다
  fill(s, 'road', 0, H - ph * 0.984, 100, ph, { at: [0.565, 0.5] });
  const top = s.pick(0, 4.4, 13), end = s.text(one ? title : '밭에서\n식판까지 사흘', L1 - 0.3, top, 94, big1, big(LEAF, 1.08)) + s.pick(0, one ? 2 : 4, 5);
  const two = s.mode === 'even', rh = two ? time * 1.1 + small * 2.72 + s.pick(0, one ? 2.6 : 5, 0) : time * 1.1 + small * 1.36 + 3.6;
  WAY.forEach(([t, what], i) => { const x = two && i % 2 ? L3 : L1, y = end + rh * (two ? i >> 1 : i); s.text(t, x, y, 42, time, big(TOMATO, 1.1)); s.text(two ? what : what.replace('\n', ' '), x, y + time * 1.14, two ? 44 : 88, small, { color: INK, lh: 1.36 }); });
  return s.items;
}

// 6. 잔반 조사
const LEFT = { kind: 'bar', labels: ['월', '화', '수', '목', '금'], series: [{ name: '남긴 양', values: [7.6, 6.8, 3.9, 7.4, 5.8] }], colors: [GOLD], color: CREAM, unit: 'kg', big: true };
function left(a) {
  const s = sheet(a), { H } = s, row = '11월 셋째 주에 5학년 72명이 남겼다.\n다 먹는 날인 수요일이 가장 적다.';
  if (s.mode === 'wide') {
    const high = H > 60;
    fill(s, 'steam', 0, 0, 100, H, { at: [high ? 0.45 : 0.5, 0.5] });
    s.text('31.5kg', L1 - 0.4, high ? 3 : 2, 50, 14.6, big(GOLD, 1.05));
    s.text(row, L1, high ? 21 : 19.6, 52, high ? 3 : 2.9, { color: CREAM, lh: 1.42 });
    s.chart(L1 - 2, high ? 31 : 28.6, 48, H - (high ? 35 : 31.4), LEFT);
    return s.items;
  }
  // 그림의 오른쪽(밥과 국)만 크게 당겨 쓴다. pic 은 그림 전체의 높이, ph 는 장에 보이는 높이. 그림의 맨 위는 바탕색과 같아서 이음매가 없다
  const one = a > 0.9, short = a > 0.75, pic = s.pick(0, one ? 70 : short ? 84 : 92, 102), ph = s.pick(0, one ? 57 : short ? 72 : 80, 88), wide = pic * 1.7778;
  s.photo('meal-steam', -0.3, H - ph, 100.6, ph + 0.3, { at: [1 - 50 / wide, ph / 2 / pic], zoom: Math.min(wide / 100.6, pic / (ph + 0.3)), alt: ALT.steam });
  const small = s.pick(0, one ? 3.2 : 3.5, 4.4), size = s.pick(0, one ? 17 : 23, 25), end = s.text('31.5kg', L1 - 0.4, s.pick(0, 3, 12), 90, size, big(GOLD, 1.05));
  const next = s.text(row, L1, end + s.pick(0, 1.6, 2.4), 92, small, { color: CREAM, lh: 1.42 });
  s.chart(L1 - 2, next + 1.6, 91, H - pic * s.pick(0, one ? 0.72 : 0.74, 0.78) + (pic - ph) - next - 1.6, LEFT);
  return s.items;
}

// 7. 활동: 일주일 식단 짜기(빈칸에 직접 적는다)
const PLAN = [['요일', '밥', '국', '반찬', '반찬', '과일, 우유'], ['월', '현미밥', '미역국', '두부조림', '시금치나물', '사과, 우유'], ['화', '', '', '', '', ''], ['수', '', '', '', '', ''], ['목', '', '', '', '', ''], ['금', '', '', '', '', '']];
function plan(a) {
  const s = sheet(a), { H } = s, looks = {}, tall = s.mode === 'tall';
  PLAN.forEach((line, r) => line.forEach((_, c) => { looks[`${r}:${c}`] = !r ? { bgc: LEAF, color: CREAM, bold: true } : !c ? { bgc: '#F6D77C', color: INK, bold: true } : { bgc: '#FFFCF1', color: INK }; }));
  // 표가 채소 상자다: 채소를 먼저 놓고 표를 그 앞에 세워, 밑동이 표 뒤로 들어간다
  const box = (top, bottom, size, cols, lines = PLAN) => s.table(lines, L1, top, 89, bottom - top, { cols, align: 'c', looks, lc: '#A9B878', line: 0.16, size });
  const COLS = [0.62, 1, 1, 1.08, 1.2, 1.2];
  if (s.mode === 'wide') {
    const high = H > 60, top = high ? 31.4 : 21.8, g = high ? 1.24 : 0.96;
    put(s, 'root', high ? 50.4 : 48.9, top - 32.4 * g, 29.6 * g); put(s, 'fruit', 73.4 - (g - 1) * 20, top - 21.4 * g, 29 * g); put(s, 'leaf', high ? 63.4 : 62.9, top - 28 * g, 23.6 * g);
    s.text('식단 짜기', L1 - 0.5, high ? 3 : 0.4, 60, high ? 12.8 : 12, big(LEAF, 1.1));
    s.text('월요일처럼 하루에 식품군 다섯 가지가\n모두 들어가게 금요일까지 채워 보세요.', L1, high ? 18.6 : 13.3, 52, high ? 2.9 : 2.7, { color: INK, lh: 1.42 });
    box(top, H - (high ? 5 : 2.4), high ? 3 : 2.7, COLS);
    return s.items;
  }
  const one = a > 0.9, short = a > 0.75, size = s.pick(0, one ? 16.4 : short ? 21 : 23, 25), small = s.pick(0, one ? 3.2 : 3.6, 4.4), end = s.text('식단\n짜기', L1 - 0.6, s.pick(0, 3, 12), 60, size, big(LEAF, 1.04));
  const how = '월요일처럼 하루에\n식품군 다섯 가지가\n모두 들어가게\n금요일까지 채워 보세요.', next = end + s.pick(0, 1.4, 3), top = next + small * 1.42 * 4 + s.pick(0, 3.4, 5), g = s.pick(0, one ? 1 : short ? 1.16 : 1.24, 1.16);
  // 배추는 안내 글의 오른쪽 끝에서 시작하고, 당근과 토마토는 그 뒤에서 장의 오른쪽 끝까지 찬다
  put(s, 'root', 103 - 48 * g, top - 56 * g, 48 * g); put(s, 'fruit', 104 - 40 * g, top - 28.4 * g, 40 * g); put(s, 'leaf', s.pick(0, one ? 41 : 41.6, 49), top - 41 * g, 34 * g);
  s.text(how, L1, next, 52, small, { color: INK, lh: 1.42 });
  if (tall) box(top, H - 14, 3.3, [0.72, 0.98, 0.98, 1.12, 0.98, 1.34], PLAN.map((line) => line.map((v) => (v === '시금치나물' ? '시금치\n나물' : v)))); else box(top, H - 5, 3, COLS);
  return s.items;
}

// 8. 마무리: 빈 식판
function thanks(a) {
  const s = sheet(a), { H } = s, ask = '다음 급식에서 반찬 하나를 골라\n어디에서 왔는지 찾아보세요.', by = '햇살초등학교\n5학년 2반';
  if (s.mode === 'wide') {
    const high = H > 60, size = 16.6;
    s.text('잘 먹었습니다', L1 - 0.8, H - size * 1.05 - 0.6, 95, size, big(LEAF, 1.05));
    put(s, 'empty', high ? 21 : 29.5, high ? -3.4 : -7, high ? 92 : 80);
    s.text(ask, L1, 4.6, 40, 2.9, { color: LEAF, bold: true, lh: 1.42 }); s.text(by, L1, 14.4, 26, 2.8, { color: LEAF, lh: 1.42 });
    return s.items;
  }
  const one = a > 0.9, size = s.pick(0, one ? 17.6 : 17.8, 18), small = s.pick(0, 3.4, 4.6), low = s.pick(0, 3, 12), ty = H - low - size * 2.06, w = s.pick(0, one ? 92 : 116, 146);
  s.text('잘\n먹었습니다', L1 - 0.6, ty, 93, size, big(LEAF, 1));
  put(s, 'empty', s.pick(0, one ? 14 : 2, -8), ty + size * 0.72 - w * 0.70, w);
  s.text(ask, L1, s.pick(0, 4.4, 13), 84, small, { color: LEAF, bold: true, lh: 1.42 }); s.text(by, L1, s.pick(0, 4.4, 13) + small * 3.6, 40, small, { color: LEAF, lh: 1.42 });
  return s.items;
}

export const MEAL = deck('meal', '한 끼의 여행', '주제 테마', '급식과 영양 수업, 식생활 캠페인을 할 때', '급식 영양 식생활 식단 식품군 음식 채소 잔반 건강 실과', [
  ['cover', '표지', PUMPKIN, cover],
  ['noon', '식판과 식품군', CHILI, noon],
  ['soil', '큰 한마디', SOIL, under],
  ['parts', '뿌리, 잎, 열매', CREAM, parts],
  ['way', '오는 길 순서', SKY, way],
  ['left', '잔반 조사 차트', LEAF, left],
  ['plan', '식단 짜기 활동표', SPROUT, plan],
  ['end', '마무리', PUMPKIN, thanks],
]);
