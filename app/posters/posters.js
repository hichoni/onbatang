// 포스터 틀 열 가지. 세로는 A4 세로(너비 100, 높이 141.4), 가로는 A4 가로(너비 100, 높이 70.7) 모양이다.
// 멀리서 보는 인쇄물이라 제목은 되도록 글자 크기 한도(30) 가까이 쓰고, 언제와 어디서는 한곳에 모은다. 날짜와 요일은 2027년 달력으로 맞췄다.
import { poster } from './kit.js';
import { SERIF, HEAVY, BRUSH, ROUND, POP } from '../studio/kit.js';

const TALL = '210:297', WIDE = '297:210';
const SCHOOL = '온바탕초등학교';

/** (cx, cy)를 가운데로 deg 만큼 돌린 자리에 도형을 놓는다. x, y 는 돌리기 전의 도형 가운데. */
const turned = (s, cx, cy, deg) => {
  const t = (deg * Math.PI) / 180, cos = Math.cos(t), sin = Math.sin(t);
  return (id, x, y, w, h, color, more = {}) => s.shape(id, cx + x * cos - y * sin - w / 2, cy + x * sin + y * cos - h / 2, w, h, color, { ...more, rot: Math.round(deg + (more.rot || 0)) });
};

// ---------------------------------------------------------------- 축제: 크게 늘어뜨린 깃발
const festival = (s) => {
  const { H } = s, TOMATO = '#FF4B33', SUN = '#FFD62E', PINK = '#FF8CC6', MINT = '#2ED3B0', NIGHT = '#3B1690';
  // 뒷줄은 어긋나게 길게, 앞줄은 짧게. 뒤집은 세모를 겹쳐 색이 엇갈린다.
  [PINK, MINT, TOMATO, PINK, MINT].forEach((c, i) => s.shape('tri', i * 25 - 13, -2, 26, 56, c, { fy: true }));
  [SUN, PINK, MINT, SUN].forEach((c, i) => s.shape('tri', i * 25 - 0.5, -2, 26, 38, c, { fy: true }));
  s.text('온바탕\n큰잔치', 3, 52, 94, 30, { font: POP, color: SUN, align: 'c', lh: 1.02 });
  s.rect(0, H - 25.5, 100, 25.5, SUN);
  s.text('10월 15일 금요일', 6, H - 23.4, 88, 9.6, { font: POP, color: NIGHT, align: 'c', lh: 1.15 });
  s.text('낮 1시부터 4시까지, 운동장과 강당', 6, H - 11.6, 88, 5.6, { bold: true, color: NIGHT, align: 'c' });
};

// ---------------------------------------------------------------- 도서관: 쌓아 올린 책등이 제목이 된다
const library = (s) => {
  const { H } = s, CREAM = '#FFF1D2', BRICK = '#B23A26', TEAL = '#146A66', PLUM = '#6A2A58', GOLD = '#F2B84B', NIGHT = '#14213D';
  s.dot(69, 33, 58, GOLD);
  s.text(`${SCHOOL} 도서관`, 7, 7, 60, 4.2, { font: SERIF, bold: true, color: CREAM });
  const row = 25, top = H - 22 - row * 3;
  s.rect(8, top, 78, row, BRICK); s.rect(76, top, 2, row, GOLD); s.rect(80, top, 2, row, GOLD);
  s.rect(3, top + row, 97, row, TEAL);
  s.rect(6, top + row * 2, 86, row, PLUM); s.rect(80, top + row * 2, 6, row, CREAM);
  s.rect(0, H - 22, 100, 22, CREAM);
  s.text('달 뜨면\n도서관에서\n책 읽자', 12, top, 87, 17, { font: SERIF, bold: true, color: CREAM, lh: row / 17 });
  s.text('4월 23일 금요일 저녁 7시', 7, H - 19.4, 86, 7.6, { font: SERIF, bold: true, color: NIGHT, lh: 1.2 });
  s.text('읽고 싶은 책 한 권과 무릎 담요를 가져와요', 7, H - 9.4, 86, 4.2, { font: SERIF, bold: true, color: NIGHT });
};

// ---------------------------------------------------------------- 과학의 날: 종이를 가로지르는 물로켓
const science = (s) => {
  const { H } = s, BLUE = '#1738E0', INK = '#0C1238', WHITE = '#FFFFFF';
  s.dot(97, 63, 42, WHITE);
  s.text(`${SCHOOL} 과학의 날 대회`, 6, 5.5, 88, 6, { font: HEAVY, color: BLUE, lh: 1.1 });
  s.text('물로켓\n날리기', 4, 13, 92, 30, { font: HEAVY, color: INK, lh: 1.0 });
  // 물줄기는 뒤로 갈수록 커지는 방울
  const r = turned(s, 36.8, 101, 50);
  [[0, 38, 13], [-9, 43, 16], [8, 47, 15], [0, 50.5, 24]].forEach(([x, y, d]) => r('circle', x, y, d, d, WHITE));
  r('tri', -13, 22, 18, 24, INK); r('tri', 13, 22, 18, 24, INK);
  r('rect', 0, 3, 22, 58, BLUE, { r: 30 });
  r('tri', 0, -35, 22.6, 24, INK);
  r('rect', 0, -14, 22.4, 5, WHITE); r('circle', 0, 3, 13, 13, WHITE); r('circle', 0, 3, 7, 7, INK);
  s.text('4월 21일\n수요일 3교시\n운동장', 60.5, 99, 37.5, 7, { font: HEAVY, color: INK, lh: 1.16 });
  s.text('3학년부터 6학년까지\n두 명이 한 모둠\n4월 14일(수)까지 신청', 60.5, H - 18.4, 37.5, 3.6, { bold: true, color: INK, lh: 1.35 });
};

// ---------------------------------------------------------------- 학생회 선거: 후보 사진과 이름
const election = (s) => {
  const { H } = s, RED = '#DD1F1A', BLUE = '#0B2A6F', SKY = '#A9C8F5', SHADE = '#7FA8E3', WHITE = '#FFFFFF';
  const low = 74;
  s.rect(30, 0, 70, low, SKY);
  // 사진을 넣기 전에 보이는 그림자
  s.dot(68, 31, 28, SHADE); s.shape('circle', 41, 49, 54, 50, SHADE); s.rect(30, low, 70, 26, WHITE);
  s.text('사진을 넣어요', 60, 4, 36, 3.6, { color: BLUE, align: 'r' });
  s.text('학생회장\n후보', 5, 6, 24, 5.8, { bold: true, color: BLUE, lh: 1.2 });
  s.dot(28, 52, 46, RED);
  s.text('기호', 15, 32.5, 26, 7, { bold: true, color: WHITE, align: 'c', lh: 1.1 });
  s.text('2', 15, 41.5, 26, 27, { bold: true, color: WHITE, align: 'c', lh: 1 });
  s.text('한바다', 3, low + 1, 94, 30, { bold: true, color: BLUE, align: 'c', lh: 1.04 });
  s.text('쉬는 시간에 쓸 공을 반마다 하나씩\n한 달에 한 번은 학생이 고른 급식\n건의함에 넣은 글에는 꼭 답장', 8, low + 35, 86, 4.8, { bold: true, color: BLUE, lh: 1.27 });
  s.rect(0, H - 11, 100, 11, RED);
  s.text('투표는 3월 17일 수요일, 3층 다목적실', 6, H - 9, 88, 5.2, { bold: true, color: WHITE, align: 'c', lh: 1.25 });
};

// ---------------------------------------------------------------- 복도 안전: 끝없이 이어지는 복도
const corridor = (s) => {
  const { H } = s, INK = '#141414', YELLOW = '#FFD400';
  s.text('복도에서는', 5, 5, 90, 11, { bold: true, color: INK, lh: 1.1 });
  s.text('천천히\n걸어요', 3, 16.5, 94, 30, { bold: true, color: INK, lh: 1.02 });
  // 네모를 한 점으로 모아 가며 번갈아 칠한다
  const top = 81, w0 = 100, h0 = H - top, vx = 63, vy = top + h0 * 0.5;
  [1.02, 0.87, 0.75, 0.64, 0.54, 0.45].forEach((k, i) => s.rect(vx * (1 - k), vy - (vy - top) * k, w0 * k, h0 * k, i % 2 ? YELLOW : INK));
  s.art('tb:walk', 48.8, vy - 12.4, 24.8, INK);
};

// ---------------------------------------------------------------- 급식: 싹 비운 접시
const lunch = (s) => {
  const { H } = s, ORANGE = '#FF7A1F', PLATE = '#FFFFFF', RIM = '#FFE3C7', BROWN = '#3B1605', GREEN = '#0A7A4B';
  s.text('수요일은 다 먹는 날', 6, 6, 88, 9.6, { font: ROUND, color: BROWN, align: 'c', lh: 1.1 });
  s.dot(42, 68, 100, RIM); s.dot(42, 68, 81, PLATE);
  // 접시에 걸친 숟가락
  const r = turned(s, 83.8, 74, 12);
  r('rect', 0, 24, 5.4, 74, GREEN, { r: 100 }); r('circle', 0, -24, 19, 30, GREEN);
  s.text('싹싹\n비웠다', 3, 37, 78, 28, { font: ROUND, color: BROWN, align: 'c', lh: 1.1 });
  s.text('먹을 만큼 받고\n받은 만큼 먹어요', 6, H - 19.5, 64, 7.4, { font: ROUND, color: BROWN, lh: 1.15 });
};

// ---------------------------------------------------------------- 친구 사랑 주간: 마주 보는 두 얼굴
const friends = (s) => {
  const { H } = s, CORAL = '#FF7466', BLUE = '#2F57C9', INK = '#2A1633', WHITE = '#FFFFFF';
  s.dot(25, 27, 80, CORAL); s.dot(86, 41, 66, BLUE, { op: 88 });
  // 눈은 서로를 본다
  [[25, 22], [43, 22]].forEach(([x, y]) => { s.dot(x, y, 11, WHITE); s.dot(x + 2.4, y, 5.6, INK); });
  [[73, 40], [90, 40]].forEach(([x, y]) => { s.dot(x, y, 10, WHITE); s.dot(x - 2.2, y, 5, INK); });
  s.dot(37, 38, 8, INK); s.dot(80, 53, 6, WHITE);
  s.text('먼저\n안녕', 5, 68.4, 56, 28, { font: BRUSH, color: INK, lh: 1.02 });
  s.text('친구 사랑 주간', 57, 80, 39, 6, { bold: true, color: BLUE, lh: 1.2 });
  s.text('월\n화\n수\n목\n금', 57, 89.5, 10, 4, { bold: true, color: '#B8322A', lh: 1.65 });
  s.text('이름 불러 인사하기\n같이 앉아 밥 먹기\n칭찬 쪽지 쓰기\n새 친구와 놀기\n고마운 일 말하기', 62.5, 89.5, 36, 4, { bold: true, color: INK, lh: 1.65 });
  s.text('5월 24일 월요일부터 28일 금요일까지', 6, H - 13.5, 88, 6, { bold: true, color: INK, lh: 1.25 });
};

// ---------------------------------------------------------------- 운동회(가로): 청군과 홍군이 맞붙은 공
const sports = (s) => {
  const { H } = s, BLUE = '#1247D6', RED = '#E3202B', WHITE = '#FFFFFF', cy = H / 2;
  const r = turned(s, 50, cy, 14);
  r('rect', 38, 0, 76, 120, RED);
  // 가운데 공은 양쪽 색을 뒤집어 칠한다. 사분원 둘이 만나는 틈은 같은 색 띠로 덮는다
  const q = 33, off = q / 2 - q * 0.02;
  r('quarter', off, -off, q, q, BLUE); r('quarter', off, off, q, q, BLUE, { fy: true }); r('rect', 15.6, 0, 31.2, 2, BLUE);
  r('quarter', -off, -off, q, q, RED, { fx: true }); r('quarter', -off, off, q, q, RED, { fx: true, fy: true }); r('rect', -15.6, 0, 31.2, 2, RED);
  s.ring(50, cy, 66.5, WHITE, 1);
  s.text('온바탕\n운동회', 15, cy - 20.6, 70, 21.5, { font: HEAVY, color: WHITE, align: 'c', lh: 1.0 });
  s.text('청군', 4, 3.6, 20, 9, { font: HEAVY, color: WHITE, lh: 1.1 });
  s.text('홍군', 76, 3.6, 20, 9, { font: HEAVY, color: WHITE, align: 'r', lh: 1.1 });
  s.text('5월 4일\n화요일', 4, H - 17.6, 22, 6.4, { font: HEAVY, color: WHITE, lh: 1.15 });
  s.text('아침 9시\n운동장', 74, H - 17.6, 22, 6.4, { font: HEAVY, color: WHITE, align: 'r', lh: 1.15 });
};

// ---------------------------------------------------------------- 동아리 모집: 만화 칸과 뜯어 가는 쪽지
const club = (s) => {
  const { H } = s, INK = '#111111', PINK = '#FF6FA8', WHITE = '#FFFFFF', tab = 27, y0 = H - tab;
  s.rect(0, 0, 100, y0, INK);
  s.rect(3, 3, 61, 84, WHITE);
  s.rect(66, 3, 31, 34, PINK); s.rect(66, 39, 31, 48, WHITE);
  s.shape('pencil', 68, 6.5, 27, 27, INK);
  s.shape('dots', 66.8, 39.6, 29.4, 29.4, PINK);
  s.shape('bubble2', 67.5, 53, 28, 27, INK);
  s.text('나도\n할래', 70, 57, 23, 7.4, { bold: true, color: WHITE, align: 'c', lh: 1.1 });
  s.text('같이\n그릴\n사람', 4, 4.9, 59, 25.6, { bold: true, color: INK, align: 'c', lh: 1.0 });
  s.text('만화 동아리 모집', 4, 88.2, 92, 10.4, { bold: true, color: WHITE, lh: 1.15 });
  s.text('3월 12일 금요일까지 신청\n매주 목요일 방과 후, 4층 미술실', 4, 100.9, 92, 4.6, { bold: true, color: WHITE, lh: 1.3 });
  // 신청할 사람이 한 장씩 뜯어 간다
  s.rect(0, y0, 100, tab, INK);
  for (let i = 0; i < 8; i++) {
    const x = i * 12.5;
    s.rect(x + (i ? 0.25 : 0), y0 + 0.5, i % 7 ? 12 : 12.25, tab, WHITE);
    s.text('만화\n동아리\n4층\n미술실', x + 0.6, y0 + 3.2, 11.3, 3.6, { bold: true, color: INK, align: 'c', lh: 1.4 });
  }
};

// ---------------------------------------------------------------- 작은 음악회(가로): 종이 끝까지 이어진 건반
const concert = (s) => {
  const { H } = s, IVORY = '#FBF3E0', GOLD = '#E9B44C', INK = '#0A1F1B', top = 41.5;
  s.text('작은 음악회', 4.6, 3, 94, 18.6, { font: SERIF, bold: true, color: IVORY, lh: 1.14, fit: false });
  s.text('12월 17일 금요일 저녁 6시, 강당', 5, 24.6, 90, 6.4, { font: SERIF, bold: true, color: GOLD, lh: 1.2 });
  s.text(`${SCHOOL} 학생들의 리코더, 합창, 가야금, 피아노`, 5, 33.2, 90, 3.8, { font: SERIF, bold: true, color: IVORY });
  // 흰건반 하나가 눌려 있다
  for (let i = 0; i < 10; i++) s.rect(i * 10 + (i ? 0.2 : 0), top, i ? 9.6 : 9.8, H - top + 1, i === 5 ? GOLD : IVORY);
  [1, 2, 4, 5, 6, 8, 9].forEach((i) => s.rect(i * 10 - 3, top, 6, 18.5, INK));
};

export const POSTERS = [
  poster('poster-festival', '학교 축제', '포스터', TALL, '#3B1690', festival),
  poster('poster-library', '도서관 책 읽는 밤', '포스터', TALL, '#14213D', library),
  poster('poster-science', '과학의 날 대회', '포스터', TALL, '#D3F83C', science),
  poster('poster-election', '학생회 선거 후보', '포스터', TALL, '#FFFFFF', election),
  poster('poster-corridor', '복도 안전', '포스터', TALL, '#FFD400', corridor),
  poster('poster-lunch', '급식 다 먹는 날', '포스터', TALL, '#FF7A1F', lunch),
  poster('poster-friends', '친구 사랑 주간', '포스터', TALL, '#FFE6EA', friends),
  poster('poster-club', '동아리 모집', '포스터', TALL, '#FFFFFF', club),
  poster('poster-sports', '운동회', '포스터', WIDE, '#1247D6', sports),
  poster('poster-concert', '작은 음악회', '포스터', WIDE, '#0D3A33', concert),
];
