// 주제 테마의 내용 장: 나의 꿈(수의사를 꿈꾸는 학생의 발표), 책과 생각(토끼전을 읽고 나눈 생각), 미술 작품(내 그림 소개)
import { INK, WHITE, SUN, title, num, photo } from './dream-kit.js';

// ---------------------------------------------------------------- 나의 꿈
const LEAF = '#0f7a54', HILL = '#63b85f', HILL2 = '#3f9e4d', SKY = '#d7ecf7', PATH = '#fff1b8';

/** 바닥의 언덕 두 겹(표지와 같은 색). h 는 뒤 언덕의 높이 */
const hills = (s, h) => {
  s.shape('hill', s.pick(26, 14), s.H - h, s.pick(92, 110), h * 1.06, HILL);
  s.shape('hill', -26, s.H - h * 0.56, s.pick(96, 120), h * 0.62, HILL2, { fx: true });
};

const dreamAsk = (s, t) => {
  const { H } = s;
  const end = title(s, t, '시간 가는 줄 모르고\n빠져든 적이 있나요?', { w: s.pick(58, 84) });
  const body = s.pick(3.3, 4.1, 4.8);
  s.text('그 순간을 떠올려 보면\n내 꿈의 실마리가 보여요.', s.pick(6.8, 8), end + s.pick(2, 2.4, 3), 60, body, { color: INK, lh: 1.45 });
  hills(s, s.pick(17, 20, 26));
  const SHOTS = [['#60a5fa', 'fe:artist-palette', '그림 그릴 때', -7], ['#3f9e4d', 'fe:dog-face', '강아지와 놀 때', 4], ['#ff8a3d', 'fe:hammer-and-wrench', '무언가 고칠 때', 8]];
  const top = end + body * 2.9 + s.pick(2, 4, 6), room = H - top;
  const [w, spots] = s.mode === 'wide' ? [20, [[54.5, H - 14.5], [71.5, H * 0.54], [88, H * 0.41]]]
    : H < 115 ? [28, [[19, top + 20], [50, top + 25], [81, top + 17]]]
      : [Math.min(42, room * 0.42), [[27, top + room * 0.24], [73, top + room * 0.32], [s.pick(0, 40, 36), top + room * 0.68]]];
  SHOTS.forEach(([color, art, cap, rot], i) => photo(s, ...spots[i], w, color, art, cap, rot));
  const p = s.pick(15, 19, 24);
  if (s.mode === 'wide') s.shape('person', 9, H - p * 0.98, p, p, '#ff8a3d');
  else s.shape('person', 70, H - p * 0.98, p, p, '#ff8a3d');
};

const dreamClass = (s, t) => {
  const { H } = s, wide = s.mode === 'wide';
  const data = { kind: 'hbar', unit: '명', palette: 'cool', color: INK, labels: ['동물 돌보기', '만들고 그리기', '운동하기', '가르치기', '요리하기'], series: [{ name: '학생 수', values: [7, 6, 5, 4, 2] }] };
  if (wide) {
    // 하늘색 판에 차트를 크게, 오른쪽에는 말하는 나
    const end = title(s, t, '우리 반이 해 보고 싶은 일', { w: 80, y: 5 });
    s.rect(-1, end + 3, 102, H - end, SKY);
    s.chart(4, end + 4.5, 70, H - end - 6, data);
    s.tile(76, end + 7, 19, 14.5, WHITE, 2.4);
    s.shape('tri', 82, end + 20.4, 5, 3.4, WHITE, { rot: 180 });
    s.text('24명 중 7명\n나도 여기에\n손을 들었어요', 77, end + 8.2, 17, 2.8, { bold: true, color: INK, align: 'c', lh: 1.4 });
    s.shape('person', 76.5, H - 15.6, 16, 16, '#ff8a3d');
    return;
  }
  const end = title(s, t, '우리 반이\n해 보고 싶은 일');
  const foot = s.pick(0, 27, 42), size = s.pick(0, 4, 4.8), top = end + s.pick(0, 4, 7);
  s.tile(6, top, 88, H - top - foot, SKY, 4);
  s.chart(8, top + 2, 84, H - top - foot - 4, data);
  const y = s.text('24명에게 물었더니 동물 돌보기가\n7명으로 가장 많았어요.', 28, H - foot + s.pick(0, 4, 8), 66, size, { color: INK, lh: 1.4 });
  s.text('나도 그중 한 명이에요.', 28, y + 0.8, 66, size, { bold: true, color: LEAF });
};

const ABOUT = [['좋아하는 것', '강아지와 산책하기'], ['잘하는 것', '꼼꼼히 기록하기'], ['소중한 것', '작은 생명'], ['궁금한 것', '동물의 마음']];
const dreamMe = (s, t) => {
  const { H } = s, wide = s.mode === 'wide', k = s.pick(3.6, H < 115 ? 4 : 4.3, 5), tag = s.pick(3, 3.6, 4.3);
  const end = title(s, t, '나는 이런 사람이에요', { x: 8, w: 84, y: s.pick(5, 8.5, 15), align: 'c' });
  const foot = s.pick(10.2, 17, 25), mid = end + (H - foot - end) / 2, d = wide ? Math.min(29.5, (H - foot - end - 4) / 1.12) : s.pick(0, H < 115 ? 24 : 42, 54);
  // 가운데의 나, 둘레의 네 가지
  s.dot(50, mid, d, t.soft);
  s.ring(50, mid, d * 1.12, '#9fd8bd', 0.5);
  s.shape('person', 50 - d * 0.39, mid - d * 0.36, d * 0.78, d * 0.78, '#ff8a3d');
  const block = tag * 1.75 + 1 + k * 1.35, bw = s.pick(29, 38, 42), gap = wide ? (H - foot - end) / 4 : 0;
  const spots = wide ? [[4, mid - gap], [67, mid - gap], [4, mid + gap - 1], [67, mid + gap - 1]]
    : [[7, end + 4 + block / 2], [93 - bw, end + 4 + block / 2], [7, H - foot - 4 - block / 2], [93 - bw, H - foot - 4 - block / 2]];
  ABOUT.forEach(([name, what], i) => {
    const [x, cy] = spots[i], y = cy - block / 2, pw = tag * 6.4;
    s.shape('pill', x + (bw - pw) / 2, y, pw, tag * 1.75, i % 3 ? SUN : '#b9e6cf');
    s.text(name, x, y + tag * 0.22, bw, tag, { bold: true, color: INK, align: 'c' });
    s.text(what, x, y + tag * 1.75 + 1, bw, k, { color: INK, align: 'c', lh: 1.35 });
  });
  const h = s.pick(7, 9.5, 12), fy = H - foot + s.pick(0, 0, 2), fw = s.pick(51, 84), fx = s.pick(24.5, 8), fs = s.pick(3.1, 4.2, 4.6);
  s.shape('pill', fx, fy, fw, h, LEAF);
  s.text('그래서 내 꿈은 동물을 돌보는 수의사', fx + 1.5, fy + h / 2 - fs * 0.65, fw - 3, fs, { bold: true, color: WHITE, align: 'c' });
};

const JOBS = [['일하는 곳', '하는 일'], ['동물병원', '아픈 동물을 치료해요'], ['동물원', '동물의 건강을 살펴요'], ['농장', '가축의 병을 막아요'], ['검역 기관', '수입 동물을 검사해요']];
const dreamJob = (s, t) => {
  const { H } = s, wide = s.mode === 'wide', looks = {};
  JOBS.forEach((_, r) => { if (r) { looks[`${r}:0`] = { bgc: r % 2 ? WHITE : '#eaf7f0', bold: true, color: LEAF }; looks[`${r}:1`] = { bgc: r % 2 ? WHITE : '#eaf7f0', align: 'l' }; } else { looks['0:0'] = { color: WHITE }; looks['0:1'] = { color: WHITE }; } });
  const o = { cols: [1, 1.95], color: INK, lc: '#b9e6cf', line: 0.15, hr: true, hbg: LEAF, looks };
  if (wide) {
    const end = title(s, t, '수의사가\n일하는 곳', { w: 34, size: 6.4 });
    s.text('동물이 있는 곳이라면\n어디든 일터가 돼요.', 6.8, end + 2.4, 34, 3.1, { color: INK, lh: 1.45 });
    s.dot(23, H - 9.4, 18, t.soft);
    s.art('fe:dog-face', 12, H - 16, 12.5);
    s.art('fe:cat-face', 23.6, H - 13.6, 10);
    s.table(JOBS, 43, 11, 51, H - 17, { ...o, size: 3.1 });
    return;
  }
  const end = title(s, t, '수의사가\n일하는 곳'), top = end + s.pick(0, 4, 8), foot = s.pick(0, H < 115 ? 7 : 27, 42);
  s.table(JOBS, 7, top, 86, H - top - foot, { ...o, size: s.pick(0, H < 115 ? 3.4 : 3.9, 4.6) });
  if (H > 115) { const w = s.pick(0, 18, 24); s.art('fe:dog-face', 50, H - foot + 4, w); s.art('fe:cat-face', 52 + w, H - foot + 4 + w * 0.2, w * 0.8); }
  else { s.art('fe:dog-face', 70, 13, 17); }
};

const ROAD = [['초등학교', '동물 책을 읽고\n관찰 기록 쓰기'], ['중고등학교', '생명과학 공부와\n봉사 활동'], ['수의과대학', '6년 동안 동물의\n몸과 병 배우기'], ['국가시험', '합격하면 면허를\n받고 수의사로']];
const dreamRoad = (s, t) => {
  const { H } = s, wide = s.mode === 'wide', TONE = ['#d3efc4', '#a9dc9b', '#2f7d42', '#17593a'];
  // 왼쪽에서 오른쪽으로 한 단씩 높아지는 언덕 계단
  if (wide) {
    title(s, t, '수의사가 되기까지\n네 계단을 올라요', { w: 48 });
    ROAD.forEach(([name, what], i) => {
      const x = i * 25, y = H - [25.6, 29, 33.4, 37.8][i], ink = i > 1 ? WHITE : INK;
      s.rect(x, y, 25.2, H - y + 1, TONE[i]);
      num(s, i + 1, x + 3, y + 3, 5.4, i > 1 ? WHITE : LEAF, i > 1 ? LEAF : WHITE);
      const n = s.text(name, x + 3, y + 9.4, 21, 3.8, { bold: true, color: ink });
      s.text(what, x + 3, n + 0.2, 21.4, 2.8, { color: ink, lh: 1.35 });
    });
    const top = H - 37.8;
    s.shape('person', 76.5, top - 11.8, 12, 12, '#ff8a3d');
    s.shape('flag', 86.6, top - 10.5, 10, 10.5, '#ffb300');
    return;
  }
  const end = title(s, t, '수의사가 되기까지\n네 계단을 올라요'), p = s.pick(0, 15, 26), top = end + s.pick(0, H < 115 ? 9 : 16, 30), row = (H - top) / 4;
  [3, 2, 1, 0].forEach((i, r) => {
    const x = i * s.pick(0, 11, 9), y = top + r * row, ink = i > 1 ? WHITE : INK, a = s.pick(0, H < 115 ? 4.4 : 5.2, 5.8), b = s.pick(0, H < 115 ? 3.2 : 3.7, 4.4);
    s.rect(x, y, 101 - x, row + 0.6, TONE[i]);
    const d = s.pick(0, H < 115 ? 7.4 : 9, 11), oneLine = row < a * 1.3 + b * 2.7 + 5;
    num(s, i + 1, x + 4, y + (row - d) / 2, d, i > 1 ? WHITE : LEAF, i > 1 ? LEAF : WHITE);
    const tall = a * 1.3 + b * 1.35 * (oneLine ? 1 : 2), n = s.text(ROAD[i][0], x + d + 8, y + (row - tall) / 2, 50, a, { bold: true, color: ink });
    s.text(oneLine ? what1(ROAD[i][1]) : ROAD[i][1], x + d + 8, n, 92 - x - d - 8, b, { color: ink, lh: 1.35 });
  });
  s.shape('person', s.pick(0, 65, 46), top - p * 0.98, p, p, '#ff8a3d');
  s.shape('flag', s.pick(0, 65, 46) + p * 0.9, top - p * 0.98, p, p, '#ffb300');
};
const what1 = (text) => text.replace('\n', ' ');

const CARD = [['내 꿈을 적어요', '하는 일과 일하는 곳'], ['한마디를 지어요', '어떤 마음으로 일할지'], ['명함을 바꿔요', '친구 세 명과 서로 소개']];
const dreamCard = (s, t) => {
  const { H } = s, wide = s.mode === 'wide', pale = '#e8f7ee';
  const end = title(s, t, '20년 뒤 내 명함을\n만들어 봐요', { color: WHITE, second: SUN, bar: '#8fd3b4' });
  const w = s.pick(47, H < 115 ? 47 : H < 130 ? 70 : 80, 80), h = w * 0.56, x = wide ? 8 : (98 - w) / 2, y = wide ? end + (H - end - h) / 2 + 0.4 : end + s.pick(0, H < 115 ? 3.4 : 6, 12), u = w / 47;
  // 겹쳐 둔 명함 두 장: 앞의 것이 보기
  s.tile(x + 1.6 * u, y + 0.4 * u, w, h, SUN, 1.6 * u, { rot: 3 });
  s.tile(x, y, w, h, WHITE, 1.6 * u);
  s.dot(x + 10.5 * u, y + 11.4 * u, 15 * u, SKY);
  s.shape('person', x + 4.2 * u, y + 5.4 * u, 12.6 * u, 12.6 * u, '#ff8a3d');
  let q = s.text('새봄 동물병원', x + 20 * u, y + 3.4 * u, 26 * u, 2.9 * u, { bold: true, color: LEAF });
  q = s.text('수의사 ○○○', x + 20 * u, q, 26 * u, 3.9 * u, { bold: true, color: INK });
  s.rule(x + 20 * u, q + 0.9 * u, 23 * u, '#cfe0da', 0.25 * u);
  s.text('겁먹은 마음까지\n살피는 의사가 될게요', x + 20 * u, q + 2.2 * u, 26 * u, 2.7 * u, { color: INK, lh: 1.45 });
  s.art('fe:paw-prints', x + 5.5 * u, y + 19.2 * u, 5.4 * u);
  const sx = s.pick(63, 30, 28), a = s.pick(3.7, H < 115 ? 3.6 : 4.8, 5.6), b = s.pick(2.9, H < 115 ? 3 : 3.8, 4.5), d = s.pick(5.6, H < 115 ? 7 : 8.4, 10);
  // 가로 화면에서는 제목 옆 빈자리까지 올려, 세 줄 사이를 넉넉히 띄운다
  const y0 = wide ? y - 7 : y + h + s.pick(0, H < 115 ? 3.6 : 8, 16), step = wide ? (h + 8.4) / 3 : Math.min((H - y0 - 2) / 3, d + 12);
  CARD.forEach(([what, more], i) => {
    const yy = y0 + step * i;
    num(s, i + 1, sx, yy + (a * 1.3 + b * 1.35 - d) / 2, d, SUN, INK);
    const n = s.text(what, sx + d + 2.4, yy, s.pick(28, 76), a, { bold: true, color: WHITE });
    s.text(more, sx + d + 2.4, n, s.pick(28, 76), b, { color: pale, lh: 1.35 });
  });
};

const PROMISE = [['날마다 관찰 기록 한 줄', '우리 집 화분이나 동네 새도 좋아요'], ['한 달에 동물 책 한 권', '학교 도서관에서 첫째 주에 빌려요'], ['만난 동물에게 다정하게', '만지기 전에 보호자께 먼저 여쭤요']];
const dreamPromise = (s, t) => {
  const { H } = s, wide = s.mode === 'wide';
  const end = title(s, t, '오늘부터 지킬\n세 가지 약속', { w: s.pick(36, 84) });
  hills(s, s.pick(21, 24, 32));
  // 언덕 위에 선 이정표: 판자 셋이 엇갈려 붙는다
  const w = s.pick(44, 76), h = s.pick(11, H < 115 ? 12.4 : 17, 22), x = s.pick(46, 9), y = wide ? 6.5 : end + s.pick(0, H < 115 ? 5 : 7, 12), gap = s.pick(2, H < 115 ? 1.8 : 3, 4), sw = s.pick(5, 6), a = s.pick(3.4, H < 115 ? 4.3 : 4.8, 5.4), b = s.pick(2.7, H < 115 ? 3.2 : 3.6, 4.1);
  s.tile(x + w / 2 + sw / 2 - 1.4, y - 3, 2.8, H - y - s.pick(3, 6, 10), '#9a6b3f', 1.2);
  PROMISE.forEach(([main, sub], i) => {
    const bx = x + (i % 2 ? sw : 0), by = y + i * (h + gap);
    s.tile(bx, by, w, h, [SUN, '#ffffff', '#b9e6cf'][i], 1.6, { line: 0.4, lc: '#9a6b3f' });
    const n = s.text(main, bx + 2, by + (h - a * 1.3 - b * 1.35) / 2, w - 4, a, { bold: true, color: INK, align: 'c' });
    s.text(sub, bx + 2, n, w - 4, b, { color: INK, align: 'c', lh: 1.35 });
  });
  const p = s.pick(16, 18, 26);
  s.shape('person', 10, H - p * 0.98, p, p, '#ff8a3d');
  s.art('fe:dog-face', 10 + p * 1.02, H - p * 0.66, p * 0.62);
  s.shape('plant', 88, H - p * 0.7, p * 0.75, p * 0.68, '#2f9e44');
};

// ---------------------------------------------------------------- 책과 생각
const NAVY = '#2a3aa8', LILAC = '#939df2', PALE = '#e3e6fc', EDGE = '#c9cef9';

const TALE = ['병든 용왕에게 토끼 간이\n약이라는 말이 들려요.', '자라가 뭍으로 올라와\n토끼를 용궁에 데려가요.', '토끼는 간을 두고 왔다며\n무사히 뭍으로 돌아와요.'];
const bookOpen = (s, t) => {
  const { H } = s, wide = s.mode === 'wide', k = s.pick(3, H < 115 ? 3.7 : 4.2, 4.9);
  s.items.splice(0, s.items.length, ...s.items.filter((it) => it.shape !== 'spark')); // 책 모서리에 가려지는 반짝임은 뺀다
  // 화면을 가득 채운 펼친 책. 세로로 긴 장에서는 위아래로 펼친다.
  const m = s.pick(4.5, 5), y = s.pick(5, 7, 14), bh = H - y * 2;
  s.tile(m, y + 1.4, 100 - m * 2, bh, NAVY, 2);
  if (wide) {
    s.tile(m + 1.6, y - 1, 43.6, bh, WHITE, 1.6); s.tile(100 - m - 45.2, y - 1, 43.6, bh, WHITE, 1.6);
    s.rect(47.6, y - 1, 2.2, bh, PALE); s.rect(50.2, y - 1, 2.2, bh, PALE);
    const end = title(s, t, '오늘 읽은 책은\n토끼전이에요', { x: 10, y: y + 4.6, w: 35, size: 5.8 });
    s.text('판소리로도 불린 우리 옛이야기', 10, end + 2, 36, 2.8, { color: INK });
    s.art('fe:rabbit-face', 11, H - y - 17.5, 15);
    s.art('fe:turtle', 29, H - y - 14.5, 12.5);
    const step = (bh - 5) / 3, tall = 3.1 * 3;
    TALE.forEach((line, i) => {
      const yy = y + 1.6 + step * (i + 0.5) - tall / 2;
      num(s, i + 1, 55, yy + tall / 2 - 2.7, 5.4, t.accent);
      s.text(line, 62.4, yy, 31.6, 3.1, { color: INK, lh: 1.5 });
    });
    return;
  }
  const half = bh * 0.44;
  s.tile(m + 2, y - 1, 96 - m * 2, half, WHITE, 2); s.tile(m + 2, y + half, 96 - m * 2, bh - half - 1, WHITE, 2);
  s.rect(m + 2, y + half - 3.4, 96 - m * 2, 2.4, PALE); s.rect(m + 2, y + half, 96 - m * 2, 2.4, PALE);
  const end = title(s, t, '오늘 읽은 책은\n토끼전이에요', { x: 12, y: y + s.pick(0, 4, 8), w: 72, size: s.pick(0, 8.4, 9.6) });
  const aw = Math.min(s.pick(0, H < 115 ? 14 : 20, 26), y + half - 6 - end - (H > 130 ? k * 1.3 + 3 : -6));
  if (H > 130) s.text('판소리로도 불린 우리 옛이야기', 12, end + 2, 76, k, { color: INK });
  s.art('fe:rabbit-face', 86 - aw * 1.9, y + half - 5 - aw, aw); s.art('fe:turtle', 88 - aw * 0.8, y + half - 5 - aw * 0.78, aw * 0.78);
  const y0 = y + half + s.pick(0, 6, 9), step = (bh - half - s.pick(0, 7, 12)) / 3, d = s.pick(0, 7.4, 9);
  TALE.forEach((line, i) => { num(s, i + 1, 12, y0 + step * i + (k * 2.9 - d) / 2, d, t.accent); s.text(line, 14 + d + 2, y0 + step * i, 90 - 16 - d - 2, k, { color: INK, lh: 1.45 }); });
};

const VOICES = [['용왕', 'fe:dragon', '병이 나으려면\n토끼의 간이 있어야 한다.', '바라는 것: 건강'], ['자라', 'fe:turtle', '용왕님을 살린다면\n뭍이라도 다녀오겠습니다.', '바라는 것: 충성을 다하기'], ['토끼', 'fe:rabbit-face', '용궁 구경은 좋지만\n내 목숨이 먼저예요.', '바라는 것: 무사히 돌아가기']];
const bookPeople = (s, t) => {
  const { H } = s, wide = s.mode === 'wide';
  const end = title(s, t, wide ? '세 인물은 바라는 것이 달라요' : '세 인물은\n바라는 것이 달라요', { w: 84, size: s.pick(5.8, 8.8, 10) });
  // 주고받는 말처럼 왼쪽과 오른쪽에 번갈아 놓는다
  const top = end + s.pick(2.6, 5, 9), foot = s.pick(3.6, 5, 14), row = (H - top - foot) / 3, d = Math.min(row * 0.86, s.pick(11, 20, 26));
  const bw = s.pick(66, 66, 62), k = s.pick(3.3, H < 115 ? 3.6 : 4.1, 4.7), tag = s.pick(2.7, 3.1, 4);
  VOICES.forEach(([name, art, say, want], i) => {
    const right = i % 2, y = top + row * i, h = row * s.pick(0.88, 0.86, 0.8), x = right ? s.pick(14, 7) : s.pick(20, 27, 31), cx = right ? x + bw + d / 2 + s.pick(2.4, 2) : x - d / 2 - s.pick(2.4, 2);
    s.dot(cx, y + h / 2, d, [SUN, EDGE, '#ffd9d2'][i]);
    s.art(art, cx - d * 0.36, y + h / 2 - d * 0.36, d * 0.72);
    s.tile(x, y, bw, h, right ? t.accent : PALE, s.pick(2, 3, 4));
    const ink = right ? WHITE : INK, lines = wide ? say.replace('\n', ' ') : say, tall = tag * 1.3 + 0.4 + k * (wide ? 1.35 : 2.7);
    const n = s.text(`${name}, ${want}`, x + 3, y + (h - tall) / 2, bw - 6, tag, { bold: true, color: right ? '#ffe08a' : t.accent });
    s.text(lines, x + 3, n + 0.4, bw - 6, k, { bold: true, color: ink, lh: 1.35 });
  });
};

const bookPlot = (s, t) => {
  const { H } = s, wide = s.mode === 'wide', k = s.pick(3, 3.9, 4.7);
  const end = title(s, t, wide ? '토끼는 언제 가장 조마조마했을까요?' : '토끼는 언제 가장\n조마조마했을까요?', { w: 84, y: s.pick(4.6, 8.5, 15), size: s.pick(5.6, 8.8, 10) });
  const note = '우리 반 24명이 장면마다\n0점에서 10점까지 매긴\n점수의 평균이에요.';
  if (wide) s.text(note.replace(/\n/g, ' '), 6.8, end + 1, 84, k, { color: INK });
  else s.text(note.replace('마다\n', '마다 '), 8, end + 2.4, 84, k, { color: INK, lh: 1.4 });
  const top = wide ? end + 6 : end + 2.4 + k * 2.8 + 4, foot = s.pick(-4, H < 115 ? 6 : 34, 64);
  s.tile(s.pick(5, 5), top, 90, H - top - foot, WHITE, 3, { line: 0.3, lc: EDGE });
  s.chart(7, top + 1.2, 86, H - top - Math.max(foot, 0.6) - 1.8, { kind: 'line', unit: '점', palette: 'basic', color: INK, labels: ['초대받음', '용궁 도착', '간 이야기', '꾀를 냄', '뭍에 도착'], series: [{ name: '조마조마한 정도', values: [2.8, 4.6, 9.3, 5.8, 2.6] }] });
  if (!wide && H > 115) {
    const a = s.pick(0, 17, 24);
    s.art('fe:rabbit-face', 28, H - foot + s.pick(0, 7, 13), a);
    s.text('간 이야기를 들은 순간이\n9.3점으로 가장 높아요.', 31 + a, H - foot + s.pick(0, 7, 13) + a / 2 - k * 1.4, 65 - a, k, { bold: true, color: t.accent, lh: 1.4 });
  }
};

const bookAsk = (s, t) => {
  const { H } = s, q = s.pick(11, 15, 26);
  // 남색 바탕에 질문 하나만 크게
  s.shape('quote', s.pick(8, 9), s.pick(8, H < 115 ? 9 : 14, 24), q, q * 0.78, SUN);
  const size = s.pick(9.2, 11, 11.4), text = s.pick('살기 위해 한 거짓말,\n해도 괜찮을까요?', '살기 위해 한\n거짓말, 해도\n괜찮을까요?');
  const y = s.pick(8, H < 115 ? 9 : 14, 24) + q * 0.78 + s.pick(3, 6, 9);
  const end = title(s, t, text, { x: s.pick(8, 9), y, w: 86, size, color: WHITE, second: WHITE, bar: false });
  s.text('토끼의 마음이 되어\n짝과 1분씩 이야기해 봐요.', s.pick(26, 9), Math.max(end + s.pick(3, 4.5, 8), s.mode === 'wide' ? H - 15 : 0), 62, s.pick(3.4, 4.4, 5.2), { color: '#dfe3ff', lh: 1.45 });
  const r = s.pick(17, 27, 40);
  s.dot(100 - r * 0.6, H - r * 0.62, r * 1.35, '#3d4be0');
  s.art('fe:rabbit-face', 100 - r * 1.08, H - r * 1.1, r * 0.96);
  s.shape('thought', s.pick(100 - r * 1.36, 66, 70), H - r * s.pick(1.95, 1.94, 1.98), r * s.pick(0.72, 0.7, 0.62), r * s.pick(0.6, 0.58, 0.52), WHITE, { fx: s.mode === 'even' });
};

const bookTwo = (s, t) => {
  const { H } = s, wide = s.mode === 'wide', k = s.pick(3.1, H < 115 ? 3.5 : 3.9, 4.6), sub = s.pick(4.2, 6.2, 7.4);
  const end = title(s, t, wide ? '우리 반의 생각은 둘로 나뉘었어요' : '우리 반의 생각은\n둘로 나뉘었어요', { w: 82, size: s.pick(5.8, 8.8, 10) });
  const top = end + s.pick(3, 5, 9), A = PALE, B = '#ffe8a8';
  const crowd = (n, x, y, w, per, color) => { const c = w / per; for (let i = 0; i < n; i++) s.shape(i % 2 ? 'person2' : 'person', x + (i % per) * c, y + Math.floor(i / per) * c * 0.98, c * 0.94, c * 0.94, color); };
  const yes = ['가만히 있으면 목숨을 잃어요.', '먼저 속인 쪽은 자라예요.'], no = ['기다리는 용왕도\n목숨이 걸려 있어요.'];
  // 칸의 크기는 사람 수를 따른다: 15 대 9
  if (wide) {
    const cut = 62.5;
    s.rect(-1, top, cut + 1, H - top + 1, A); s.rect(cut, top, 101 - cut, H - top + 1, B);
    s.text('괜찮아요, 15명', 6.8, top + 2.4, 50, sub, { bold: true, color: t.accent });
    s.text('잘못이에요, 9명', cut + 3.5, top + 2.4, 31, sub, { bold: true, color: '#7a4a00' });
    crowd(15, 6.8, top + 9.6, 50, H > 65 ? 6 : 8, t.accent); crowd(9, cut + 3.5, top + 9.6, 31, H > 65 ? 4 : 5, '#e08a00');
    s.text(yes.join('\n'), 6.8, H - 3.8 - k * 2.9, 52, k, { color: INK, lh: 1.45 });
    s.text(no[0], cut + 3.5, H - 3.8 - k * 2.9, 32, k, { color: INK, lh: 1.45 });
    return;
  }
  const cut = top + (H - top) * (H < 115 ? 0.53 : 0.56);
  s.rect(-1, top, 102, cut - top, A); s.rect(-1, cut, 102, H - cut + 1, B);
  const part = (y, h, name, n, color, ink, lines) => {
    const per = H < 115 ? 15 : 9, c = Math.min(84 / per, (h - sub * 1.3 - k * 1.45 * 2 - 5) / Math.ceil(n / per)), tall = sub * 1.3 + 1.5 + c * Math.ceil(n / per) + 1 + k * 2.9, y0 = y + (h - tall) / 2;
    const e = s.text(name, 8, y0, 84, sub, { bold: true, color: ink });
    crowd(n, 8, e + 1, c * per, per, color);
    s.text(lines, 8, e + 2 + c * Math.ceil(n / per), 84, k, { color: INK, lh: 1.45 });
  };
  part(top, cut - top, '괜찮아요, 15명', 15, t.accent, t.accent, yes.join('\n'));
  part(cut, H - cut, '잘못이에요, 9명', 9, '#e08a00', '#7a4a00', no[0]);
};

const WRITE = [['주장', '토끼의 거짓말은\n어쩔 수 없었다고 생각한다.'], ['까닭', '가만히 있었다면\n목숨을 잃었을 것이다.'], ['장면', '용왕은 토끼를 보자마자\n간을 꺼내라고 했다.'], ['정리', '그래도 거짓말은\n마지막 방법이어야 한다.']];
const bookWrite = (s, t) => {
  const { H } = s, wide = s.mode === 'wide', looks = {};
  WRITE.forEach((_, r) => { looks[`${r}:0`] = { bold: true, color: t.accent, bl: 0 }; looks[`${r}:1`] = { align: 'l', br: 0 }; });
  const end = title(s, t, wide ? '내 생각을\n네 줄로\n써 봐요' : '내 생각을\n네 줄로 써 봐요', { w: s.pick(28, 84), size: s.pick(6.4, 8.8, 10) });
  if (wide) s.text('한 칸에 한 문장씩,\n차례대로 이어 쓰면\n글 한 편이 돼요.', 6.8, end + 2.4, 28, 3, { color: INK, lh: 1.45 });
  const x = s.pick(38, 7), y = wide ? 5.4 : end + s.pick(0, H < 115 ? 5 : 7, 12), w = s.pick(52.4, 86), h = H - y - s.pick(2.8, H < 115 ? 3 : 20, 34);
  // 메모장: 표지의 메모장을 크게 키운 것
  s.tile(x, y, w, h, WHITE, 2.4, { line: 0.3, lc: EDGE });
  s.tile(x, y, w, s.pick(5, 6, 7), '#6d7cf2', 2.2);
  for (let i = 0; i < 6; i++) s.tile(x + w * (0.1 + i * 0.155), y - 2, s.pick(1.3, 1.8), s.pick(4.6, 5.4, 6), NAVY, 0.6);
  const head = s.pick(5.2, 7, 9);
  s.table(WRITE, x + 2, y + head, w - 4, h - head - 1, { cols: [1, s.pick(3.9, 4.2)], size: s.pick(3, H < 115 ? 3.5 : 4.1, 4.7), color: INK, lc: EDGE, line: 0.2, looks: Object.fromEntries(Object.entries(looks).map(([key, v]) => [key, { ...v, ...(key.startsWith('0:') ? { bt: 0 } : {}), ...(key.startsWith('3:') ? { bb: 0 } : {}), ...(key.endsWith(':0') ? { br: 0 } : { bl: 0 }) }])) });
  const p = s.pick(13, 15, 22);
  s.shape('pencil', s.pick(87, 82, 72), H - p - s.pick(1, 1, 5), p, p, '#ffb300');
};

const SHELF = [['흥부전', '#f2b33a', INK], ['심청전', '#3d4be0', WHITE], ['홍길동전', '#c23a5e', WHITE], ['옹고집전', '#1f7a5c', WHITE], ['장화홍련전', '#6d4bc3', WHITE]];
const bookNext = (s, t) => {
  const { H } = s, wide = s.mode === 'wide';
  const end = title(s, t, '다음에는 누구의\n마음을 만나 볼까요?', { w: s.pick(56, 84) });
  const lines = '책 한 권을 골라 읽고\n인물에게 묻고 싶은 것을\n한 가지 적어 와요.', k = s.pick(3.1, H < 115 ? 3.8 : 4.3, 5);
  const floor = s.pick(H - 5.4, H - 12, H - 26), bw = s.pick(9.4, 12.4, 13.4), k2 = s.pick(4.2, H < 115 ? 5.2 : 6.6, 8.8), x0 = s.pick(33, 8);
  if (wide) { s.text(lines, 66, 7.4, 28, k, { color: INK, lh: 1.42 }); }
  else s.text(lines, 8, end + 2.6, 84, k, { color: INK, lh: 1.42 });
  // 책장: 책등에 제목을 세로로
  s.rect(-1, floor, 102, H - floor + 1, '#c98a5a');
  s.rect(-1, floor, 102, s.pick(1, 1.6, 2), '#a86d40');
  SHELF.forEach(([name, color, ink], i) => {
    const n = [...name].length, h = n * k2 * 1.16 + s.pick(5, 8, 12) + (i % 2) * s.pick(1.4, 2, 5), x = x0 + i * bw, y = floor - h;
    s.tile(x, y, bw - 0.5, h, color, 0.7);
    s.rect(x, y + s.pick(1.5, 2.4, 3.4), bw - 0.5, s.pick(0.6, 0.8, 1), i ? '#ffd76a' : WHITE);
    s.text([...name].join('\n'), x + (bw - 0.5) / 2 - 6, y + s.pick(2.9, 4.8, 7), 12, k2, { bold: true, color: ink, align: 'c', lh: 1.16 });
  });
  const ex = x0 + 5 * bw + 1.6, a = s.pick(12, 17, 20);
  s.art('fe:rabbit-face', ex, floor - a * 0.94, a);
  if (wide) { s.shape('books', 9, floor - 13, 22, 13.2, t.accent); }
};

// ---------------------------------------------------------------- 미술 작품
const C = { blue: '#3e63dd', red: '#e5484d', green: '#30a46c', sun: '#f5a524', pool: '#a9c1ff' };
const RUST = '#c93a16';

/** 우산: 부채꼴 둘을 맞댄 지붕과 가는 대. 대는 가로로 놓은 줄을 세운 것(아주 좁은 네모는 편집기가 넓힌다). */
const brolly = (s, cx, cy, r, stem) => {
  s.rect(cx - stem / 2, cy + stem / 2 - 0.3 - r * 0.02, stem, Math.max(0.4, r * 0.07), INK, { rot: 90 });
  s.shape('quarter', cx - 0.05 * r, cy - r, r, r, C.red);
  s.shape('quarter', cx - 0.95 * r, cy - r, r, r, C.red, { fx: true });
};
/** 작품 「비 온 뒤 운동장」. level 1 밑그림 · 2 하늘과 땅 · 3 나무와 물웅덩이 · 4 완성 */
const picture = (s, x, y, w, h, level = 4) => {
  const at = (fx, fy, fw, fh, id, color, more) => s.shape(id, x + w * fx, y + h * fy, w * fw, h * fh, color, more);
  if (level === 1) {
    s.rect(x, y, w, h, WHITE);
    s.rect(x, y + h * 0.66, w, 0.4, '#9aa3bd');
    s.ring(x + w * 0.5, y + h * 0.42, Math.min(w * 0.34, h * 0.56), '#9aa3bd', 0.3);
    s.ring(x + w * 0.66, y + h * 0.84, w * 0.2, '#9aa3bd', 0.3, { h: h * 0.14 });
    return;
  }
  s.rect(x, y, w, h * 0.67, C.blue);
  s.rect(x, y + h * 0.66, w, h * 0.34, C.sun);
  if (level > 2) {
    at(0, 0.44, 1, 0.24, 'hill', C.green);
    at(0.04, 0.24, 0.17, 0.44, 'tree', C.green);
    if (w > 30) at(0.8, 0.16, 0.18, 0.52, 'tree', C.green);
    at(0.42, 0.78, 0.46, 0.15, 'circle', C.pool);
  }
  if (level > 3) {
    const r = Math.min(w * 0.17, h * 0.34), cx = x + w * 0.5, cy = y + h * 0.48;
    brolly(s, cx, cy, r, h * 0.36);
  }
};
const framed = (s, x, y, w, h, level, wood = '#b9895a', b = 1.4) => { s.rect(x - b, y - b, w + b * 2, h + b * 2, wood); picture(s, x, y, w, h, level); };

const artWork = (s, t) => {
  const { H } = s, wide = s.mode === 'wide', k = s.pick(3.1, H < 115 ? 3.7 : 4.2, 4.8);
  if (wide) {
    const w = 50, h = Math.min(w * 0.72, H - 18);
    const end = title(s, t, '비 온 뒤\n운동장', { y: 6.4, w: 34, size: 8 });
    s.text('소나기가 그친 뒤\n운동장에 남은 하늘을\n그렸어요.', 6.8, end + 2.6, 34, k, { color: INK, lh: 1.45 });
    framed(s, 44, (H - h) / 2 - 1.5, w, h, 4);
    s.text('도화지에 수채 물감과 색연필', 48.5, (H + h) / 2 + 1.1, 36, 2.9, { bold: true, color: INK });
    return;
  }
  const end = title(s, t, '비 온 뒤\n운동장', { size: s.pick(0, 10.4, 12), w: 56 });
  const top = end + s.pick(0, 6, 12), h = Math.min(84 * 0.8, H - top - s.pick(0, H < 115 ? 21 : 34, 50));
  framed(s, 8, top, 84, h, 4);
  const tx = H < 150 ? 28 : 8, n = s.text('도화지에 수채 물감과 색연필', tx, top + h + 3, 92 - tx, k, { bold: true, color: RUST });
  s.text(H < 150 ? '소나기가 그친 뒤 운동장에\n남은 하늘을 그렸어요.' : '소나기가 그친 뒤 운동장에 남은\n하늘을 그렸어요.', tx, n + 0.6, 92 - tx, k, { color: INK, lh: 1.4 });
};

const MOODS = [['파랑', '비가 갠 하늘처럼\n맑고 차분해요', '#2f55d4', WHITE], ['빨강', '멀리서도\n눈길을 끌어요', '#cf3338', WHITE], ['초록', '쉬는 시간처럼\n마음이 편해요', '#1f7a50', WHITE], ['노랑', '햇볕이 닿은 듯\n반갑고 따뜻해요', '#ffc93c', INK]];
const artMood = (s, t) => {
  const { H } = s, wide = s.mode === 'wide', name = s.pick(5, 7, 8.4), k = s.pick(2.9, H < 115 ? 3.6 : 4, 4.8);
  const end = title(s, t, '색마다 다른 마음이\n담겨 있어요');
  if (wide) {
    // 위에서 흘러내린 물감처럼 높이가 다른 색 띠
    MOODS.forEach(([c, what, color, ink], i) => {
      const y = [26.5, 31, 24.5, 21][i] * (H / 56.25), x = i * 25;
      s.tile(x - 0.1, y, 25.2, H - y + 8, color, 5);
      const n = s.text(c, x + 3.4, H - 17.5, 20, name, { bold: true, color: ink });
      s.text(what, x + 3.4, n + 0.6, 21.8, k, { color: ink, lh: 1.4 });
    });
    return;
  }
  const top = end + s.pick(0, 6, 11), row = (H - top) / 4;
  MOODS.forEach(([c, what, color, ink], i) => {
    const x = [22, 8, 30, 15][i], y = top + row * i;
    s.tile(x, y, 110 - x, row + 0.3, color, 5);
    const tall = k * 2.8;
    s.text(c, x + 6, y + row / 2 - name * 0.65, 22, name, { bold: true, color: ink });
    s.text(what, x + 28, y + (row - tall) / 2, 98 - x - 28, k, { color: ink, lh: 1.4 });
  });
};

const artRatio = (s, t) => {
  const { H } = s, wide = s.mode === 'wide', k = s.pick(3.1, H < 115 ? 3.8 : 4.3, 5);
  const data = { kind: 'donut', unit: '칸', palette: 'basic', color: INK, labels: ['파랑', '빨강', '초록', '노랑'], series: [{ name: '모눈 100칸 가운데', values: [52, 8, 24, 16] }] };
  if (wide) {
    s.tile(-4, 3.4, 65, H - 6.8, WHITE, 4, { line: 0.4, lc: '#ecdcc0' });
    s.chart(1, 5, 58, H - 10, data);
    const end = title(s, t, '그림의 절반은\n파랑이에요', { x: 64.5, y: H * 0.23, w: 33 });
    const n = s.text('작품을 100칸으로 나누어\n색마다 세어 봤어요.', 64.5, end + 2.2, 33, k, { color: INK, lh: 1.45 });
    s.text('8칸뿐인 빨강이\n먼저 눈에 띄어요.', 64.5, n + 1.2, 27, k, { bold: true, color: RUST, lh: 1.45 });
    return;
  }
  const end = title(s, t, '그림의 절반은\n파랑이에요', { w: 60 }), top = end + s.pick(0, 5, 10), foot = s.pick(0, H < 115 ? 24 : 46, 60);
  s.tile(8, top, 84, H - top - foot, WHITE, 4, { line: 0.4, lc: '#ecdcc0' });
  s.chart(11, top + 2, 78, H - top - foot - 4, data);
  const n = s.text('작품을 모눈 100칸으로 나누어\n색마다 칸 수를 세었어요.', H < 115 ? 28 : 8, H - foot + 3, H < 115 ? 54 : 74, k, { color: INK, lh: 1.4 });
  if (H > 115) s.text('8칸뿐인 빨강이\n가장 먼저 눈에 띄어요.', 8, n + 1, 74, k, { bold: true, color: RUST, lh: 1.4 });
};

const artSame = (s, t) => {
  const { H } = s, wide = s.mode === 'wide', k = s.pick(3.4, H < 115 ? 4 : 4.6, 5.2), b = s.pick(3, H < 115 ? 3.5 : 3.9, 4.6);
  const end = title(s, t, wide ? '바탕색을 바꾸면 우산이 달라 보여요' : '바탕색을 바꾸면\n우산이 달라 보여요', { w: s.pick(78, 84), size: s.pick(5.6, 8.4, 9.6) });
  const top = end + s.pick(3.4, 5, 10);
  const side = (x, y, w, h, bg, ink, head, body) => {
    s.rect(x, y, w, h, bg);
    const text = k * 1.3 + b * 1.4 * 2;
    if (wide) {
      const r = Math.min(13, (h - text - 9) / 2);
      brolly(s, x + w / 2, y + 3 + r, r, r * 0.95);
      const n = s.text(head, x + 4, y + h - text - 2.4, w - 8, k, { bold: true, color: ink, align: 'c' });
      s.text(body, x + 4, n, w - 8, b, { color: ink, align: 'c', lh: 1.4 });
    } else {
      const r = Math.min(17, h * 0.36);
      brolly(s, x + 25, y + h / 2, r, r * 0.95);
      const n = s.text(head, x + 47, y + (h - text) / 2, 48, k, { bold: true, color: ink });
      s.text(body, x + 47, n, 48, b, { color: ink, lh: 1.4 });
    }
  };
  if (wide) {
    side(-1, top, 51, H - top + 1, '#a8dfc2', INK, '초록 바탕', '빨강과 많이 다른 색이라\n빨강이 또렷하게 튀어나와요');
    side(50, top, 51, H - top + 1, '#ff9c7a', INK, '주황 바탕', '서로 이웃한 색이라\n빨강이 부드럽게 어울려요');
    return;
  }
  const h = (H - top) / 2;
  side(-1, top, 102, h + 0.4, '#a8dfc2', INK, '초록 바탕', '빨강과 많이 다른 색이라\n빨강이 또렷해요');
  side(-1, top + h, 102, h + 1, '#ff9c7a', INK, '주황 바탕', '서로 이웃한 색이라\n부드럽게 어울려요');
};

const DRAW = [['밑그림', '연필로 옅게\n자리를 잡아요'], ['넓은 색', '하늘과 땅을\n먼저 칠해요'], ['나무와 물', '마른 다음에\n하나씩 그려요'], ['눈에 띌 색', '빨간 우산을\n마지막에 그려요']];
const artSteps = (s, t) => {
  const { H } = s, wide = s.mode === 'wide', b = s.pick(2.8, H < 115 ? 3.4 : 3.8, 4.4);
  const end = title(s, t, '넓은 색부터\n차례로 칠했어요', { w: s.pick(48, 60) });
  if (wide) {
    // 뒤로 갈수록 커지는 그림 네 장, 아래 끝을 맞춘다
    const W = [16, 19, 22, 25.5], base = H - 16.5;
    let x = 6.8;
    s.rect(-1, base + 0.4, 102, 18, WHITE);
    DRAW.forEach(([name, what], i) => {
      const w = W[i], h = Math.min(w * 0.86, base - (i > 2 ? 8 : end + 1));
      s.rect(x - 0.5, base - h - 0.5, w + 1, h + 1, '#e2cfae');
      picture(s, x, base - h, w, h, i + 1);
      s.text(`${i + 1}  ${name}\n${what}`, x, base + 1.4, Math.max(w, 18), 2.9, { color: INK, lh: 1.35, runs: [{ s: 0, e: name.length + 3, b: true }, { s: 0, e: 1, c: RUST }] });
      x += w + 1.6;
    });
    return;
  }
  const low = H < 115, foot = s.pick(0, 2, 14), top = end + s.pick(0, low ? 4 : 6, 12), row = (H - top - foot) / 2, w = 40.5, size = low ? 3.1 : b;
  const h = Math.min(w * 0.95, row - size * 1.35 * (low ? 2 : 3) - (low ? 3.6 : 5));
  if (s.mode === 'even') s.rect(-1, top + row + h + 0.6, 102, H - top - row - h + 0.4, WHITE);
  DRAW.forEach(([name, what], i) => {
    const x = i % 2 ? 51.5 : 8, y = top + row * (i >> 1);
    s.rect(x - 0.6, y - 0.6, w + 1.2, h + 1.2, '#e2cfae');
    picture(s, x, y, w, h, i + 1);
    s.text(`${i + 1}  ${name}\n${low ? what1(what) : what}`, x, y + h + 1.3, w + 1, size, { color: INK, lh: 1.35, runs: [{ s: 0, e: name.length + 3, b: true }, { s: 0, e: 1, c: RUST }] });
  });
};

const FEEL = [['오늘 장면', '내 마음', '고른 색'], ['등굣길', '졸려요', '하늘색'], ['점심시간', '신나요', '주황색'], ['', '', ''], ['', '', '']];
const artTry = (s, t) => {
  const { H } = s, wide = s.mode === 'wide';
  const o = { cols: [1.15, 1.15, 1], color: INK, lc: '#f0c9a0', line: 0.2, hr: true, hbg: RUST, looks: Object.fromEntries(FEEL.flatMap((line, r) => line.map((_, c) => [`${r}:${c}`, r ? { bgc: c === 2 && r < 3 ? ['', '#cfe6fb', '#ffb86b'][r] : WHITE } : { color: WHITE }]))) };
  const paints = (x, y, w) => {
    s.shape('palette', x, y, w, w * 0.8, '#f3dfc1');
    [[0.233, 0.35, '#2f6fed'], [0.417, 0.208, SUN], [0.642, 0.2, '#f2542d'], [0.817, 0.317, '#33b07a'], [0.242, 0.55, '#8b5cf6']].forEach(([fx, fy, c]) => s.dot(x + w * fx, y + w * (fy - 0) , w * 0.155, c));
  };
  if (wide) {
    const end = title(s, t, '오늘 내 마음은\n무슨 색일까요?', { w: 38, size: 5.6 });
    s.text('빈칸에 두 장면을 더 쓰고\n고른 색을 칸에 칠해요.', 6.8, end + 2.4, 34, 3, { color: INK, lh: 1.45 });
    paints(9.5, H - 24.6, 29);
    s.table(FEEL, 46, 9.5, 49, H - 19, { ...o, size: 3 });
    return;
  }
  const end = title(s, t, '오늘 내 마음은\n무슨 색일까요?', { w: 62 }), k = s.pick(0, H < 115 ? 3.8 : 4.2, 4.9);
  const n = s.text('빈칸에 두 장면을 더 쓰고\n고른 색을 칸에 칠해요.', 8, end + 2.6, 74, k, { color: INK, lh: 1.42 }), foot = s.pick(0, H < 115 ? 8 : 34, 50);
  s.table(FEEL, 7, n + s.pick(0, 4, 8), 86, H - n - foot - s.pick(0, 4, 8), { ...o, size: s.pick(0, 3.6, 4.2) });
  if (H > 115) paints(24, H - foot + s.pick(0, 3, 6), s.pick(0, 36, 48));
};

const TALK = [['무엇부터 보였나요?', '빨간 우산부터 보였어요.'], ['어떤 느낌이 드나요?', '비 냄새가 나는 듯해요.'], ['무엇이 궁금한가요?', '산 너머가 궁금해요.']];
const artTalk = (s, t) => {
  const { H } = s, wide = s.mode === 'wide', a = s.pick(3.1, H < 115 ? 4.2 : 4.8, 5.6), b = s.pick(2.8, H < 115 ? 3.6 : 4, 4.7);
  const end = title(s, t, '친구 작품 앞에서는\n이렇게 말해요', { color: WHITE, second: SUN, bar: '#ff9c7a', w: s.pick(60, 62) });
  // 어두운 전시장 벽에 걸린 작은 작품 셋
  const small = (i, x, y, w, h) => {
    s.rect(x - 1, y - 1, w + 2, h + 2, '#f3dfc1');
    if (i === 0) { picture(s, x, y, w, h, 2); const r = w * 0.2; s.shape('quarter', x + w / 2 - 0.05 * r, y + h * 0.55 - r, r, r, C.red); s.shape('quarter', x + w / 2 - r * 0.95, y + h * 0.55 - r, r, r, C.red, { fx: true }); }
    if (i === 1) { s.rect(x, y, w, h, '#a8c8ff'); s.shape('cloud', x + w * 0.12, y + h * 0.16, w * 0.62, w * 0.37, WHITE); [0.25, 0.5, 0.72].forEach((f, n) => s.shape('drop', x + w * f, y + h * (n % 2 ? 0.74 : 0.62), w * 0.1, w * 0.125, C.blue)); }
    if (i === 2) { s.rect(x, y, w, h, SUN); s.shape('tri', x + w * 0.14, y + h * 0.3, w * 0.5, h * 0.62, C.green); s.dot(x + w * 0.7, y + h * 0.36, w * 0.26, '#f2542d'); }
  };
  if (wide) {
    s.rect(-1, H - 16.2, 102, 18, '#121c4c');
    TALK.forEach(([ask, say], i) => {
      const w = 26, h = [12, 15.5, 20][i], x = [8, 38, 68][i], base = H - 17.2;
      small(i, x, base - h, w, h);
      const n = s.text(ask, x - 1, base + 3.4, 29, a, { bold: true, color: WHITE });
      s.text(say, x - 1, n + 0.2, 29, b, { color: '#dfe3ff' });
    });
    return;
  }
  const top = end + s.pick(0, 6, 12), foot = s.pick(0, 4, 24), row = (H - top - foot) / 3, h = row * 0.74, w = Math.min(36, h * 1.25);
  TALK.forEach(([ask, say], i) => {
    const y = top + row * i, tx = 8 + w + 5, tall = a * 1.3 + b * 1.4;
    small(i, 9, y, w, h);
    const n = s.text(ask, tx, y + (h - tall) / 2, 95 - tx, a, { bold: true, color: WHITE });
    s.text(say, tx, n + 0.6, 95 - tx, b, { color: '#dfe3ff' });
  });
};

export const DREAM_PAGES = {
  tdream: [
    ['ask', '생각 열기', dreamAsk],
    ['class', '우리 반 조사', dreamClass],
    ['me', '나를 소개하기', dreamMe],
    ['job', '꿈이 하는 일', dreamJob],
    ['road', '꿈으로 가는 길', dreamRoad, '#eef8fc'],
    ['card', '명함 만들기 활동', dreamCard, LEAF],
    ['promise', '나의 약속', dreamPromise, '#e6f4fb'],
  ],
  tbook: [
    ['story', '책 소개', bookOpen, PALE],
    ['voices', '인물의 마음', bookPeople],
    ['plot', '장면과 마음 곡선', bookPlot],
    ['question', '생각을 여는 질문', bookAsk, NAVY],
    ['sides', '두 가지 생각', bookTwo],
    ['write', '생각 글쓰기', bookWrite],
    ['shelf', '다음에 읽을 책', bookNext],
  ],
  tart: [
    ['work', '작품 소개', artWork],
    ['mood', '색과 마음', artMood],
    ['ratio', '작품에 쓴 색', artRatio],
    ['ground', '바탕색 비교', artSame],
    ['steps', '그린 차례', artSteps],
    ['try', '마음 색 고르기 활동', artTry],
    ['talk', '감상 나누기', artTalk, '#1d2a6b'],
  ],
};
