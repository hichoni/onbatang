// 운동장 한 바퀴: 학교 운동회를 알리고 진행하는 여덟 쪽. 운동장과 체육관의 큰 화면에서 멀리 보아도 읽히게 글을 크게 놓는다.
// 그림(app/plates/field-*.webp)은 tools/plates/field.mjs 의 장면이다. 트랙의 줄, 밧줄, 만국기 그림자가 화면을 비스듬히 가로지르고 큰 글자도 같은 각도로 기운다.
import { sheet, deck, HEAVY } from './kit.js';

const SKY = '#1877CC', INK = '#0B1F3A', WHITE = '#FFFFFF', TRACK = '#CF4218', GRASS = '#0B5F33', PAPER = '#F3F1EA', AIR = '#2ABEF7';
/** 화면을 가로지르는 기울기(도). 표지, 점수판, 구호 쪽이 함께 쓴다. */
const LEAN = -5;
/** 굵은 제목. 이 글꼴은 글자의 너비가 크기의 0.76 배쯤이라 칸을 미리 넉넉히 잡고 크기를 줄이지 않는다. */
const big = (color, lh = 0.98, more = {}) => ({ font: HEAVY, color, lh, fit: false, ...more });
const ALT = {
  track: '바닥 가까이에서 본 주황 트랙과 떠오른 초록 바통', curve: '위에서 내려다본 트랙의 굽은 곳과 만국기 그림자', rope: '화면을 비스듬히 가로지르는 굵은 줄다리기 밧줄과 주황 매듭',
  board: '청군과 백군의 점수를 넘겨 다는 주황 점수판', sticks: '흰색, 파란색, 초록색 응원 막대풍선', whistle: '하늘색 바닥에 놓인 주황 호루라기와 꼰 목줄', gourd: '활짝 열린 박에서 내려온 흰 천과 색종이, 콩주머니', lawn: '굵은 흰 줄을 그은 잔디 위로 지나는 만국기 그림자',
};
/** 바깥 여백: 여덟 쪽이 같은 왼쪽 선을 쓴다. */
const edge = (s) => s.pick(5, 6, 7);
/** draw 가 놓은 것을 모두 (ox, oy) 를 가운데로 deg 만큼 함께 기울인다. */
function lean(s, ox, oy, deg, draw) {
  const from = s.items.length, r = (deg * Math.PI) / 180, c = Math.cos(r), n = Math.sin(r);
  draw();
  s.items.slice(from).forEach((it) => { const dx = it.x - ox, dy = (it.y / 100) * s.H - oy; it.x = Math.round((ox + dx * c - dy * n) * 100) / 100; it.y = Math.round(((oy + dx * n + dy * c) / s.H) * 1000) / 10; it.rot = deg; });
}

function cover(a) {
  const s = sheet(a), { H } = s, m = edge(s), wide = s.mode === 'wide';
  const w = wide ? Math.max(100, H * 1.5) : 140, h = w * 0.5625, top = H - h;
  // 글자는 지평선 뒤에 선다: 그림(투명한 하늘)을 글자 위에 덮어 아래 끝을 살짝 가린다
  const foot = top + h * 0.605;
  s.text('운동회', m - 2.4, foot - 27.6 - s.pick(0, 1, 1), 94, 30, big(WHITE, 0.98, { rot: LEAN }));
  s.cutout('field-track', wide ? (100 - w) * 0.35 : -21, top, w, { alt: ALT.track });
  if (!wide) s.text(H < 115 ? '5월 7일 금요일\n오전 9시' : '5월 7일\n금요일\n오전 9시', m, s.pick(0, H < 115 ? 4 : 5, 12), 90, s.pick(0, H < 115 ? 13 : H < 130 ? 16 : 18, 20), big(WHITE, 1.06));
  const text = wide ? '2027년 5월 7일 금요일 오전 9시\n푸른들초등학교 운동장' : '2027년 푸른들초등학교 운동장', size = s.pick(3.3, 3.9, 4.6), rows = text.split('\n').length;
  s.text(text, 10, H - s.pick(3.6, 5, 10) - size * 1.4 * rows, 90 - m, size, { color: WHITE, bold: true, lh: 1.4, align: 'r' });
  return s.items;
}

/** 그림 속 레인의 자리(그림의 너비를 100 으로 본 값): 첫 레인의 위쪽 줄, 레인의 너비, 곧은 줄이 끝나는 곳 */
const LANE = { top: 12, w: 6.3, bend: 58 };
const DAY = [['9:00', '여는 마당', '전교생'], ['9:30', '달리기', '모든 학년'], ['10:40', '박 터뜨리기', '1, 2학년'], ['11:10', '줄다리기', '3~6학년'], ['12:00', '점심시간', '교실에서'], ['1:00', '응원전, 이어달리기', '모두 함께'], ['2:10', '폐회와 뒷정리', '전교생']];
function day(a) {
  const s = sheet(a), { H } = s, m = edge(s), wide = s.mode === 'wide', k = H / 56.25, see = 100 / k;
  const from = s.pick(H > 62 ? 8 : 0, LANE.bend - see * 0.7);
  s.photo('field-curve', 0, 0, 100, H, { at: [(from + see / 2) / 100, 0.5], alt: ALT.curve });
  const top = LANE.top * k, row = LANE.w * k, hs = s.pick(8.6 * k ** 0.5, 13, 17);
  s.text('하루 순서', m, (top - hs * 1.1) / 2 + s.pick(0.2, 0.4, 4), 80, hs, big(WHITE, 1.1));
  DAY.forEach(([time, what, who], i) => {
    const y = top + row * i, t = s.pick(4.7 * k ** 0.6, Math.min(7, row * 0.5), 10), n = s.pick(4.5 * k ** 0.5, Math.min(5.8, row * 0.42), 7), c = s.pick(3.1, Math.min(3.4, row * 0.27), 4.2);
    s.text(time, m, y + (row - t * 1.1) / 2 + t * 0.06, s.pick(14.6, 21.6, 29.6), t, big(WHITE, 1.1));
    if (wide) { s.text(what, 20, y + (row - n * 1.1) / 2 + n * 0.06, 33 * k ** 0.5 - 0.6, n, big(WHITE, 1.1)); s.text(who, 20 + 33 * k ** 0.5, y + (row - c * 1.3) / 2 + 0.1, 20, c, { color: WHITE, bold: true }); }
    else { const x = s.pick(0, 28, 37), y0 = y + (row - n * 1.12 - c * 1.3) / 2, e = s.text(what, x, y0, 62, n, big(WHITE, 1.12)); s.text(who, x, e, 40, c, { color: WHITE, bold: true }); }
  });
  return s.items;
}

const GAMES = [['달리기', '여섯 명씩 출발'], ['박 터뜨리기', '콩주머니 던지기'], ['이어달리기', '한 명이 한 바퀴']];
function games(a) {
  const s = sheet(a), { H } = s, m = edge(s);
  // 좁은 장에는 매듭이 온전히 들어오는 세로 그림을 쓴다
  if (s.mode === 'wide') s.photo('field-rope', 0, 0, 100, H, { alt: ALT.rope });
  else s.photo('field-tall-rope', 0, 0, 100, H, { at: [0.5, H < 115 ? 0.44 : 0.5], alt: ALT.rope });
  const e = s.text('줄다리기', m, s.pick(3, 6, 12), 92, s.pick(13.6, 20, 25), big(WHITE, 1.05));
  s.text('세 판 가운데 두 판을\n먼저 이기면 승리', m + 0.3, e + 0.4, 60, s.pick(3.6, 4.2, 5), { color: WHITE, bold: true, lh: 1.4 });
  const n = s.pick(4.8, 5.8, 7), c = s.pick(3.4, 3.8, 4.6), row = s.pick(6, 7.2, 9.6), low = H - s.pick(3, H < 115 ? 3.8 : 5, 12) - row * 3, x = s.pick(50.6, 38, 22), x2 = s.pick(72.8, 65, 55);
  GAMES.forEach(([name, how], i) => { const y = low + row * i; s.text(name, x, y + (row - n * 1.15) / 2 + n * 0.06, x2 - x - 0.4, n, big(WHITE, 1.15)); s.text(how, x2, y + (row - c * 1.3) / 2, 99 - x2, c, { color: WHITE, bold: true }); });
  return s.items;
}

/** 점수판의 큰 숫자는 아래 표의 합이다. 표를 고치면 함께 고친다. */
const SCORE = [['', '달리기', '박', '줄다리기', '응원전', '이어달리기'], ['청군', '120', '100', '90', '40', ''], ['백군', '130', '60', '100', '50', '']];
function score(a) {
  const s = sheet(a), { H } = s, m = edge(s), wide = s.mode === 'wide', room = H - 56.25;
  const flat = wide || H < 115;   // 낮은 장: 표를 가로로 눕힌다
  const w = s.pick(66 + room * 0.3, H < 115 ? 98 : H < 130 ? 88 : 100, 112), x = s.pick(-3, H < 115 ? 1 : H < 130 ? 6 : 0, -6), y = s.pick(-5 + room * 0.3, H < 115 ? 18.6 : H < 130 ? 19 : 22, 38), h = w * 860 / 1600;
  lean(s, x + w / 2, y + h / 2, LEAN, () => {
    s.cutout('field-board', x, y, w, { alt: ALT.board });
    [['350', WHITE, -1], ['340', INK, 1]].forEach(([num, color, side]) => { const size = w * 0.225; s.text(num, x + w / 2 + side * w * 0.2275 - w * 0.23, y + h * 0.545 - size * 0.5, w * 0.46, size, big(color, 1, { align: 'c' })); });
  });
  const cell = (r, end, blank) => ({ bl: 0, br: 0, bold: true, ...(r === 0 ? { bt: 0 } : {}), ...(r === end ? { bb: 0 } : {}), ...(blank ? { bgc: WHITE } : {}) });
  if (wide) {
    const rx = x + w + 3.4;
    const e = s.text('남은 건\n이어달리기', rx, 6, 32, 6.4, big(INK, 1.08));
    s.text('이기는 쪽이\n100점을 얻어요', rx + 0.2, e + 1.6, 30, 3.3, { color: INK, bold: true, lh: 1.4 });
  } else s.text('남은 건 이어달리기', m, s.pick(0, 6, 13), 92, s.pick(0, 10, 11), big(INK, 1.08));
  if (flat) {
    const looks = {}; SCORE.forEach((l, r) => l.forEach((_, c) => { looks[`${r}:${c}`] = cell(r, 2, r > 0 && c === 5); }));
    const ty = y + h + s.pick(2.2, 2.6); s.table(SCORE, m - 1, ty, 102 - m * 2, H - ty - s.pick(2.6, 3), { cols: [12, 15.5, 14, 20, 15.5, 23.5], size: s.pick(3.5, 3.4), color: INK, lc: INK, line: 0.25, align: 'c', looks });
  } else {
    const rows = SCORE[0].map((_, c) => SCORE.map((r) => r[c])), looks = {}; rows.forEach((l, r) => l.forEach((_, c) => { looks[`${r}:${c}`] = { ...cell(r, 5, r === 5 && c > 0), ...(c === 0 ? { align: 'l' } : {}), ...(r === 5 && c === 1 ? { br: 0.25 } : {}), ...(r === 5 && c === 2 ? { bl: 0.25 } : {}) }; }));
    const ty = y + h + s.pick(0, 3, 5); s.table(rows, m, ty, 100 - m * 2, H - ty - s.pick(0, 4, 12), { cols: [40, 25, 25], size: s.pick(0, 4, 5), color: INK, lc: INK, line: 0.25, align: 'c', looks });
  }
  return s.items;
}

/** 큰 숫자는 차트의 합(84 + 71 + 55 + 42 + 33 + 27)이다. 차트를 고치면 함께 고친다. */
function crowd(a) {
  const s = sheet(a), { H } = s, m = edge(s), wide = s.mode === 'wide';
  const data = { kind: 'bar', big: true, labels: ['1학년', '2학년', '3학년', '4학년', '5학년', '6학년'], series: [{ name: '응원 온 가족', values: [84, 71, 55, 42, 33, 27] }], colors: [WHITE], unit: '명', color: WHITE };
  // 발표 화면에서는 오른쪽 아래에서 솟고, 긴 장에서는 뒤집혀 오른쪽 위에서 내려온다
  const w = s.pick(50, H < 115 ? 44 : 50, 54), h = w * 12 / 11, base = s.pick(H, H < 115 ? 50 : H * 0.5, H * 0.46);
  s.cutout('field-sticks', 100 - w, wide ? H - h + 0.4 : -0.4, w, { alt: ALT.sticks, ...(wide ? {} : { fy: true }) });
  const e = s.text('312명', m, s.pick(2, 4, 13), s.pick(39.6, 70), s.pick(18, H < 115 ? 23 : 25, 27), big(WHITE, 1));
  // 발표 화면에서는 글을 숫자 옆에 두어 차트가 멀리서도 읽힐 만큼 커진다
  const tx = s.pick(45, m + 0.4), tw = s.pick(28, 62), size = s.pick(3.3, H < 115 ? 3.8 : 4.5, 5), look = { color: WHITE, bold: true, lh: s.pick(1.32, 1.4) };
  const t = s.text('지난해 운동장에\n응원하러 온 가족', tx, s.pick(2.7, e + 0.2), tw, size, look);
  s.text('올해는 6학년\n가족도 기다려요', tx, t + size * 0.5, tw, size, look);
  const top = wide ? e + 1.8 : base + 3;
  s.chart(m - 1, top, s.pick(56, 90), H - top - s.pick(1.6, 4, 12), data);
  return s.items;
}

function safety(a) {
  const s = sheet(a), { H } = s, m = edge(s), wide = s.mode === 'wide';
  // 그림의 바닥색이 바탕색과 같다. 긴 장에서는 그림을 가운데 띠로 놓고 글은 위아래 바탕에 놓는다
  const py = s.pick(0, H < 115 ? 18 : H < 130 ? 26 : 32, 44), ph = s.pick(H, H < 115 ? 56 : H < 130 ? 62 : 68, 78);
  s.photo('field-whistle', 0, py, 100, ph, { at: [s.pick(H > 62 ? 0.45 : 0.5, 0.56), 0.5], alt: ALT.whistle });
  const e = s.text('삐익!', m - 0.6, s.pick(1.8, 4, 11), s.pick(48, 66), s.pick(21, H < 115 ? 24 : 30, 30), big(INK, 0.98));
  const size = s.pick(3.4, H < 115 ? 3.9 : 4.5, 4.8), rules = '신발 끈을 한 번 더 묶어요\n밧줄을 손에 감지 않아요\n목이 마르기 전에 물을 마셔요', low = H - s.pick(3.4, 5, 12) - size * 1.5 * 3, n = s.pick(5.8, 7, 9.4);
  s.text(wide ? '길게 울리면\n모두 멈춰요' : s.pick('', '길게 울리면 모두 멈춰요', '길게 울리면\n모두 멈춰요'), m, s.pick(e + 0.4, low - n * 1.1 - 1.2, low - n * 2.2 - 2), s.pick(34, 72, 54), n, big(INK, 1.1));
  s.text(rules, m + 0.2, low, s.pick(60, 60, 84), size, { color: INK, bold: true, lh: 1.5 });
  return s.items;
}

/** 모둠이 낱말을 골라 흰 칸에 쓰는 쪽: 칸 안의 보기 낱말을 지우고 쓴다. */
function cheer(a) {
  const s = sheet(a), { H } = s, m = edge(s), wide = s.mode === 'wide';
  s.photo('field-lawn', 0, 0, 100, H, { at: [s.pick(0.5, 0.35), 0.5], alt: ALT.lawn });
  s.text(wide ? '빈칸을 채워 우리 반 구호를 지어요' : '빈칸을 채워\n우리 반 구호를 지어요', m, s.pick(4, 6, 13), 90, s.pick(5, 7, 8), big(WHITE, 1.15));
  const sq = H < 115, high = H > 62, size = s.pick(high ? 11.8 : 11, sq ? 10.6 : H < 130 ? 13 : 14, 16), tw = s.pick(35, sq ? 36 : 50, 56), th = s.pick(high ? 11.8 : 10.8, sq ? 12.6 : H < 130 ? 12.4 : 14, 18), step = s.pick(high ? 18 : 13.2, sq ? 16 : H < 130 ? 31 : 35, 40), y = s.pick(high ? 20 : 16.3, sq ? 31 : H < 130 ? 29.6 : 34, 50);
  lean(s, 0, y, LEAN, () => ['번개', '바위'].forEach((word, i) => {
    const top = y + step * i;
    s.rect(m, top, tw, th, WHITE);
    s.text(word, m, top + (th - size * 0.8 * 1.1) / 2 + 0.4, tw, size * 0.8, big('#738297', 1.1, { align: 'c' }));
    const line = ['처럼 달리고', '처럼 버텨요'][i];
    if (wide || sq) s.text(line, m + tw + 1.6, top + (th - size * 1.1) / 2 + 0.5, 60, size, big(WHITE, 1.1));
    else s.text(line, m, top + th + 1, 90, size, big(WHITE, 1.1));
  }));
  const b = s.pick(3.4, H < 130 ? 3.9 : 4.4, 4.8);
  s.text(wide ? '골라 써도 좋아요  치타, 바람, 로켓, 황소, 소나무, 산\n모둠마다 3분 동안 짓고, 뽑힌 구호를 다 함께 외쳐요' : '골라 써도 좋아요\n치타, 바람, 로켓, 황소, 소나무, 산\n\n모둠마다 3분 동안 짓고\n뽑힌 구호를 다 함께 외쳐요', m, H - s.pick(4, 6, 12) - b * 1.45 * (wide ? 2 : 5), 88, b, { color: WHITE, bold: true, lh: 1.45 });
  return s.items;
}

const TIDY = [['1, 2학년', '콩주머니 줍기'], ['3, 4학년', '의자 나르기'], ['5, 6학년', '밧줄과 만국기 걷기']];
function close(a) {
  const s = sheet(a), { H } = s, m = edge(s), wide = s.mode === 'wide';
  const sq = H < 115, w = s.pick(Math.min(54, H * 0.846), sq ? 64 : 74, 76), h = w * 13 / 11, x = s.pick(100 - w * 0.96, sq ? 42 : 36, 28), y = H - h + s.pick(0.4, 0.4, 0.4);
  s.cutout('field-gourd', x, y, w, { alt: ALT.gourd });
  const size = w * 0.158, word = '수고했어요'; s.text([...word].join('\n'), x + w / 2 - w * 0.12, y + h * 0.97 - size * 1.06 * 5, w * 0.24, size, big(INK, 1.06, { align: 'c' }));
  const e = s.text('함께\n치우고 가요', m, s.pick(3.6, 5, 12), s.pick(48, sq ? 50 : 68, 82), s.pick(10.6, sq ? 11 : 15, 18), big(WHITE, 1.06));
  const n = s.pick(3.5, 3.9, 4.8), row = n * 1.6, top = s.pick(e + 2.4, e + 4, e + 3.4);
  if (wide) TIDY.forEach(([who, what], i) => { s.text(who, m, top + row * i, 16, n, { color: WHITE, bold: true }); s.text(what, m + 15.5, top + row * i, 34, n, { color: WHITE, bold: true }); });
  else s.text(TIDY.map((t) => t.join(s.pick('', '\n', '  '))).join(s.pick('', '\n\n', '\n')), m, top, s.pick(0, 38, 80), n, { color: WHITE, bold: true, lh: 1.4 });
  const meet = s.pick('2시 40분에 교실에서 만나요', '2시 40분에\n교실에서 만나요', '2시 40분에 교실에서 만나요');
  s.text(meet, m, s.pick(H - 4 - n * 1.3, H - 6 - n * 2.8, top + n * 1.4 * 3 + 2.4), s.pick(48, 40, 80), n, { color: WHITE, bold: true, lh: s.pick(1.3, 1.4) });
  return s.items;
}

export const FIELD = deck('field', '운동장 한 바퀴', '행사·연수', '운동회나 체육대회를 크게 알리고 진행할 때', '운동회 체육대회 체육 청군 백군 이어달리기 줄다리기 응원 안전', [
  ['cover', '표지', SKY, cover],
  ['day', '하루 순서', TRACK, day],
  ['games', '종목 소개', GRASS, games],
  ['score', '점수판', PAPER, score],
  ['crowd', '지난해 참가', TRACK, crowd],
  ['safety', '안전 약속', AIR, safety],
  ['cheer', '응원 구호 만들기', GRASS, cheer],
  ['close', '폐회와 뒷정리', SKY, close],
]);
