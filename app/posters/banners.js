// 현수막과 세로 배너 틀. 가로 현수막은 양 끝과 위아래 가장자리(고리 자리), 세로 배너는 맨 아래(받침 자리)에 글을 두지 않는다.
import { poster } from './kit.js';
import { SERIF, SOFT, HEAVY, BRUSH, ROUND, POP } from '../studio/kit.js';

const WIDE = '500:90', STAGE = '300:90', STAND = '60:180';

/* ── 도형 도구 ─────────────────────────────── */
/** 부채꼴 한 쪽: 꼭짓점 (cx, cy), 반지름 r. left 면 왼쪽으로, down 이면 아래로 펼친다. */
const fan = (s, cx, cy, r, color, left = false, down = false, more = {}) => {
  const b = r / 0.96;   // 그림의 가장자리가 2% 비어 있다
  return s.shape('quarter', cx - b * (left ? 0.98 : 0.02), cy - b * (down ? 0.02 : 0.98), b, b, color, { ...(left ? { fx: true } : {}), ...(down ? { fy: true } : {}), ...more });
};
/** 반원: 평평한 쪽의 가운데가 (cx, cy). 이음매가 보이지 않게 살짝 겹친다. */
const half = (s, cx, cy, r, color, down = false) => { fan(s, cx + 0.08, cy, r, color, true, down); return fan(s, cx - 0.08, cy, r, color, false, down); };
/** 왼쪽을 채우고 오른쪽 끝을 비스듬히 자른 색 면. 위는 x + lean, 아래는 x 에서 끝난다. */
const slab = (s, x, lean, color) => { s.rect(0, 0, x, s.H, color); return s.shape('tri', x - lean / 0.96, -s.H * 0.0208, (lean * 2) / 0.96, s.H / 0.96, color, { fy: true }); };

/* ── 가로 현수막 500 × 90 (세로 18) ─────────── */
const entrance = poster('banner-entrance', '입학식 환영', '현수막', WIDE, '#FFD02B', (s) => {
  // 길이가 다른 색연필 다섯 자루가 왼쪽 끝에서 뻗어 나온다
  const tall = s.H / 5, ink = '#1B2A6B';
  [['#E8412F', 15], ['#1F6FE0', 23], ['#F58BB4', 18], ['#12805C', 26], ['#7A3FC4', 12]].forEach(([color, long], i) => {
    const y = tall * i;
    s.rect(0, y, long, tall, color);
    s.rect(0, y + tall * 0.34, long, tall * 0.32, '#FFFFFF', { op: 24 });
    s.shape('tri', long + 2.5 - tall / 2, y + tall / 2 - 2.6, tall / 0.96, 5.2, '#FFF1D6', { rot: 90 });
    s.shape('tri', long + 4.1 - tall * 0.17, y + tall / 2 - 0.95, tall * 0.36, 1.9, color, { rot: 90 });
  });
  s.text('입학을 환영해요', 34, 1.7, 63, 9.9, { font: ROUND, color: ink, lh: 1.05, fit: false });
  s.text('3월 2일 화요일 오전 10시, 강당', 34.4, 11.9, 44, 3.2, { bold: true, color: ink, lh: 1.2 });
  s.text('온바탕초등학교', 77, 12, 20, 3, { bold: true, color: ink, align: 'r', lh: 1.28 });
});

const graduation = poster('banner-graduation', '졸업식 축하', '현수막', WIDE, '#FBEBD3', (s) => {
  // 새벽빛처럼 밝아지는 색 띠를 비스듬히 자른다
  slab(s, 75.5, 5, '#F3B98B');
  slab(s, 72, 5, '#DD6E5C');
  slab(s, 68.5, 5, '#A52A4A');
  slab(s, 65, 5, '#4A0F2E');
  s.text('졸업을 축하합니다', 3.4, 4, 64, 8, { font: SERIF, bold: true, color: '#FBEBD3', lh: 1.2, fit: false });
  s.text('제78회 졸업식', 80, 3.1, 17, 2.8, { bold: true, color: '#8A1F3F', align: 'r', lh: 1.3 });
  s.text('1월 8일 금요일\n오전 10시, 강당', 79, 7.1, 18, 2.9, { bold: true, color: '#4A0F2E', align: 'r', lh: 1.4 });
});

const sports = poster('banner-sports', '운동회', '현수막', WIDE, '#D5432C', (s) => {
  // 현수막 전체가 위에서 내려다본 운동장이다
  const H = s.H, lane = 1.35;
  s.tile(lane * 3, lane * 3, 100 - lane * 6, H - lane * 6, '#17694A', H / 2);
  for (let i = 1; i <= 3; i++) s.tile(lane * i, lane * i, 100 - lane * i * 2, H - lane * i * 2, '#FFFFFF', H / 2, { hollow: true, line: 0.4, lc: '#FFFFFF' });
  // 줄을 따라 달리는 색 자국(위에서 본 달리기)
  const streak = (x, y, w, color) => s.tile(x, y - 0.4, w, 0.8, color, 0.4);
  [[22, 1, 9, '#FFD43B'], [47, 1, 14, '#FFD43B'], [30, 2, 12, '#8FD3FF'], [62, 2, 7, '#8FD3FF']].forEach(([x, i, w, color]) => streak(x, lane * (i + 0.5) + 0.2, w, color));
  [[66, 1, 13, '#8FD3FF'], [28, 1, 8, '#FFFFFF'], [50, 2, 10, '#FFD43B'], [18, 2, 6, '#FFD43B']].forEach(([x, i, w, color]) => streak(x, s.H - lane * (i + 0.5) - 0.2, w, color));
  s.text('온바탕 운동회', 9, 4.75, 56, 8.8, { font: HEAVY, color: '#FFFFFF', lh: 1.1, italic: true, fit: false });
  s.text('5월 4일 화요일\n오전 9시, 운동장', 67, 4.6, 26, 3.4, { bold: true, color: '#FFE27A', lh: 1.32 });
});

const openClass = poster('banner-open-class', '학부모 공개 수업', '현수막', WIDE, '#F3F0E6', (s) => {
  // 아래에 사분원 타일을 띠처럼 잇는다
  const n = 20, w = 100 / n, top = s.H - w, colors = ['#1D6B5B', '#F0785A', '#F4BE4F', '#2F4B8F'];
  s.rect(0, top, 100, w, '#CFE3D6');
  for (let i = 0; i < n; i++) {
    const left = i % 4 === 1 || i % 4 === 2, down = i % 3 === 1;
    fan(s, w * i + (left ? w : 0), down ? top : s.H, w, colors[(i * 3 + (i >> 2)) % 4], left, down);
  }
  s.text('학부모 공개 수업', 3.4, 2, 60, 8, { font: SOFT, bold: true, color: '#173F38', lh: 1.2, fit: false });
  s.text('4월 14일 수요일 오후 1시\n우리 아이 교실에서 뵐게요', 66, 2.7, 31, 3, { bold: true, color: '#173F38', align: 'r', lh: 1.4 });
});

const care = poster('banner-care-week', '학교 폭력 예방 주간', '현수막', WIDE, '#3A22A8', (s) => {
  // 신고 전화 117 을 도형으로 크게 세운다
  const sun = '#FFE14A', x = 73;
  s.rect(x - 3, 0, 103 - x, s.H, '#1E1060');
  s.rect(x, 2, 4.4, 14, sun);
  s.rect(x + 6.6, 2, 4.4, 14, sun);
  s.rect(x + 13.2, 2, 11.2, 4, sun);
  s.rect(x + 16, 2.6, 4.4, 15, sun, { rot: 18 });
  s.rect(x - 3, 16, 103 - x, 2, '#1E1060');
  s.text('학교 폭력\n예방 주간', 3.2, 1.7, 34, 7.2, { bold: true, color: '#FFFFFF', lh: 1.02, fit: false });
  s.text('4월 5일 월요일부터\n9일 금요일까지', 38, 2.6, 29, 3.2, { bold: true, color: '#FFFFFF', lh: 1.3 });
  s.text('도움이 필요하면 전화 117', 38, 11.8, 30, 2.8, { bold: true, color: sun, lh: 1.3 });
});

const award = poster('banner-award', '대회 수상 축하', '현수막', WIDE, '#006B70', (s) => {
  // 목걸이 띠와 메달을 크게 걸고 양쪽에 글을 나눈다
  const cx = 32;
  s.rect(cx - 9, 0, 6, s.H, '#FF6B4A'); s.rect(cx - 3, 0, 6, s.H, '#FFF4DC'); s.rect(cx + 3, 0, 6, s.H, '#FF6B4A');
  s.shape('badge', cx - 8.6, 0.4, 17.2, 17.2, '#FFC531');
  s.ring(cx, 9, 12.4, '#A85B00', 0.4);
  s.text('금상', cx - 6, 5.2, 12, 5.8, { font: HEAVY, color: '#7A3300', align: 'c', lh: 1.4 });
  s.text('5학년\n로봇 동아리\n톱니바퀴', 3.2, 2.7, 18, 3.2, { bold: true, color: '#FFFFFF', lh: 1.3 });
  s.text('축하합니다!', 44.6, 0.9, 53, 10.2, { font: POP, color: '#FFD75E', lh: 1.1, fit: false });
  s.text('제12회 전국 어린이 과학 탐구 대회', 45, 12.5, 52, 3.2, { bold: true, color: '#FFFFFF', lh: 1.2 });
});

/* ── 무대와 교실 300 × 90 (세로 30) ─────────── */
const show = poster('banner-talent-show', '학예회 무대', '현수막', STAGE, '#2B0F45', (s) => {
  // 위에는 겹쳐 늘어뜨린 막, 아래에는 번갈아 켜진 조명
  const n = 6, w = 100 / n;
  for (let i = 0; i < n; i++) half(s, w * (i + 0.5), -1.3, w / 2, i % 2 ? '#FF9A3D' : '#FF5C6C', true);
  for (let i = 0; i < n; i++) half(s, w * (i + 0.5), -1.3, w * 0.28, i % 2 ? '#FF5C6C' : '#FF9A3D', true);
  for (let i = 0; i < 12; i++) s.dot(100 / 24 + (100 / 12) * i, 27.9, 2, i % 2 ? '#FF9A3D' : '#FFE58A');
  s.text('온바탕 학예회', 3, 7.8, 94, 12.6, { font: BRUSH, color: '#FFF3D6', align: 'c', lh: 1.1, fit: false });
  s.text('10월 22일 금요일 오후 2시, 강당', 15, 22.4, 70, 3.4, { bold: true, color: '#FFE58A', align: 'c', lh: 1.2 });
});

const training = poster('banner-training', '연수 환영', '현수막', STAGE, '#F2EEE4', (s) => {
  // 오른쪽으로 갈수록 굵어지는 줄
  const ink = '#14213D';
  let x = 50;
  [2, 2.6, 3.4, 4.4, 5.6, 7, 8.6].forEach((w, i) => { s.rect(x, 0, w, s.H, i === 4 ? '#F26A21' : '#1546C0'); x += w + 2.73; });
  s.text('온바탕초등학교에 잘 오셨어요', 4, 2, 43, 3, { bold: true, color: '#1546C0', lh: 1.2 });
  s.text('여름\n교사 연수', 3.7, 5.7, 45, 8.6, { bold: true, color: ink, lh: 1.02, fit: false });
  s.text('7월 26일 월요일, 2층 시청각실', 4, 24.4, 44, 2.9, { bold: true, color: ink, lh: 1.3 });
});

const birthday = poster('banner-birthday', '교실 생일 축하', '현수막', STAGE, '#FFD9E2', (s) => {
  // 케이크 위에 키가 다른 초를 세운다
  const top = 20, berry = '#B3154E';
  s.rect(0, top, 100, s.H - top, berry);
  [['#1F6FE0', 9], ['#FFFFFF', 12], ['#F58A1F', 7.5], ['#12805C', 10.5], ['#FFFFFF', 8]].forEach(([color, h], i) => {
    const x = 67 + i * 6.3;
    s.rect(x, top - h, 3, h, color);
    s.shape('drop', x - 0.1, top - h - 4.4, 3.2, 4, '#F2A900');
  });
  for (let i = 0; i < 8; i++) half(s, 6.25 + 12.5 * i, top - 0.1, i % 2 ? 2.6 : 4, '#FFF6EC', true);
  s.text('생일 축하해', 4, 3.4, 60, 13, { font: ROUND, color: berry, lh: 1.1, fit: false });
  s.text('5월에 태어난 서준, 하윤, 지호', 4, 24.1, 92, 3.3, { bold: true, color: '#FFFFFF', lh: 1.2 });
});

/* ── 세로 배너 60 × 180 (세로 300) ─────────── */
const wayTo = poster('stand-way', '행사장 안내', '세로 배너', STAND, '#FFE34D', (s) => {
  // 길 하나가 내려오다가 아래에서 오른쪽으로 꺾인다. 멈추는 자리마다 때와 할 일을 적는다.
  const ink = '#14181F', red = '#D12B17', x = 9, w = 16, turn = 252;
  s.text('온바탕\n책 축제', 7, 10, 91, 30, { font: HEAVY, color: ink, lh: 1.04, fit: false });
  s.text('10월 15일 금요일', 8, 75, 84, 10, { bold: true, color: ink, lh: 1.2 });
  s.tile(x, 98, w, 60, red, w / 2); s.rect(x, 130, w, turn - 122, red);
  s.tile(x, turn, 40, 22, red, 9); s.rect(x + 14, turn, 48, 22, red); s.rect(x, turn - 4, w, 14, red);
  s.shape('tri', 60, turn - 6, 40, 34, red, { rot: 90 });
  s.text('이쪽으로 오세요', 17, turn + 6, 64, 8, { bold: true, color: '#FFFFFF', lh: 1.25 });
  [['9시', '1층 현관', '이름표를 받아요'], ['10시', '2층 도서관', '책을 바꿔 읽어요'], ['11시', '3층 강당', '작가를 만나요']].forEach(([when, where, what], i) => {
    const y = 100 + i * 50;
    s.dot(x + w / 2, y + 14, 9.6, '#FFFFFF');
    s.text(when, 33, y, 62, 8, { bold: true, color: '#A81E0E', lh: 1.2 });
    const next = s.text(where, 33, y + 9.4, 64, 13, { font: HEAVY, color: ink, lh: 1.12 });
    s.text(what, 33, next, 62, 7.4, { bold: true, color: ink, lh: 1.25 });
  });
});

const library = poster('stand-library', '도서관 이용 안내', '세로 배너', STAND, '#EFE3CC', (s) => {
  // 안내를 한 줄씩 적은 책을 쌓아 올린다
  const ink = '#2A1C12';
  s.text('도서관\n이용\n안내', 9, 14, 82, 26, { font: SERIF, bold: true, color: ink, lh: 1.1, fit: false });
  [['여는 때', '8시 30분부터\n4시 30분까지', '#1F4D3A', 8, 80, 38], ['빌리는 책', '한 사람 세 권', '#B4462B', 16, 78, 28], ['빌리는 기간', '일주일 동안', '#E0A32E', 5, 82, 28], ['돌려줄 때', '문 앞 반납함에', '#27406B', 12, 84, 28], ['읽는 자리', '창가 책상 열 곳', '#6B2A4A', 4, 88, 30]].reduce((y, [name, what, color, x, w, h]) => {
    const dark = color === '#E0A32E' ? ink : '#FFF6E3';
    s.tile(x, y, w, h, color, 2.4);
    s.rect(x + 2.6, y, 2, h, dark, { op: 45 }); s.rect(x + w - 4.6, y, 2, h, dark, { op: 45 });
    const tall = 6 * 1.3 + 9.6 * 1.25 * what.split('\n').length, next = s.text(name, x + 10, y + (h - tall) / 2, w - 20, 6, { bold: true, color: dark });
    s.text(what, x + 10, next, w - 19, 9.6, { font: SERIF, bold: true, color: dark, lh: 1.25 });
    return y + h;
  }, 118);
  s.rect(0, 270, 100, 30, ink);
});

const morning = poster('stand-morning', '등교 맞이 인사', '세로 배너', STAND, '#E2432B', (s) => {
  // 땅 위로 해가 반쯤 떠오른다(해의 아래쪽은 땅이 가린다)
  const ink = '#4A1030', ground = 224;
  s.text('오늘도\n만나서\n반가워', 3, 14, 94, 30, { font: POP, color: '#FFFFFF', align: 'c', lh: 1.1, fit: false });
  [-44, -22, 0, 22, 44].forEach((deg) => { const a = (deg * Math.PI) / 180; s.tile(50 + 57 * Math.sin(a) - 2.4, ground - 57 * Math.cos(a) - 7, 4.8, 14, '#FFC24D', 2.4, { rot: deg }); });
  s.dot(50, ground, 92, '#FF8A3D'); s.dot(50, ground, 74, '#FFC24D'); s.dot(50, ground, 56, '#FFE989');
  s.dot(39, 206, 5.4, ink); s.dot(61, 206, 5.4, ink); s.dot(50, 209, 13, ink); s.rect(42, 202, 7.6, 7.2, '#FFE989'); s.rect(49.4, 202, 7.4, 7.2, '#FFE989');
  s.rect(0, ground, 100, 76, ink);
  s.text('8시 20분부터 8시 50분까지\n정문에서 인사해요', 5, 240, 90, 8, { bold: true, color: '#FFE989', align: 'c', lh: 1.5 });
});

const science = poster('stand-science', '과학 전시회', '세로 배너', STAND, '#101A3F', (s) => {
  // 무거운 물이 아래로 가라앉은 시험관. 층마다 때와 곳, 볼거리를 담는다.
  const x = 12, w = 76, ink = '#101A3F';
  s.text('과학\n전시회', 6, 10, 92, 30, { bold: true, color: '#FFFFFF', lh: 1.06, fit: false });
  s.tile(x - 4, 90, w + 8, 7, '#DDE7FF', 3.4); s.rect(x, 96, w, 36, '#DDE7FF', { op: 18 });
  s.tile(x, 200, w, 86, '#FF7BB0', w / 2); s.rect(x, 206, w, 42, '#FF7BB0');
  s.rect(x, 126, w, 46, '#B9F227'); s.rect(x, 172, w, 36, '#35D6E8');
  [[28, 119, 9, '#B9F227'], [43, 109, 6, '#B9F227'], [62, 116, 12, '#35D6E8'], [77, 105, 5, '#FF7BB0']].forEach(([cx, cy, d, color]) => s.dot(cx, cy, d, color));
  s.tile(x + 2.6, 102, 2, 140, '#FFFFFF', 1.3, { op: 55 });
  s.text('4월 19일 월요일부터\n23일 금요일까지', x + 3, 138, w - 6, 6.9, { bold: true, color: ink, align: 'c', lh: 1.45 });
  s.text('3층 과학실', x + 3, 182, w - 6, 12, { bold: true, color: ink, align: 'c' });
  s.text('볼거리', x + 7, 215, w - 14, 9, { bold: true, color: ink, align: 'c' });
  s.text('종이로 지은 다리\n달 모양 관찰 그림\n콩나물 키 재기', x + 8, 228.5, w - 16, 7, { bold: true, color: ink, align: 'c', lh: 1.4 });
});

const floors = poster('stand-floors', '층별 안내', '세로 배너', STAND, '#F4F6F8', (s) => {
  // 층이 내려올수록 넓어지는 계단
  const ink = '#152238', top = 72, tall = 50;
  s.text('층별\n안내', 7, 9, 88, 28, { font: ROUND, color: ink, lh: 1.05, fit: false });
  [['4', '#F3B61F', ink, '음악실\n미술실\n6학년 교실'], ['3', '#EE6C4D', ink, '과학실\n컴퓨터실\n4, 5학년 교실'], ['2', '#2A9D8F', ink, '도서관\n시청각실\n2, 3학년 교실'], ['1', '#1D4E89', '#FFFFFF', '교무실\n보건실\n1학년 교실']].forEach(([no, color, on, rooms], i) => {
    const y = top + tall * i, w = 30 + i * 7;
    s.rect(0, y, w, tall, color);
    s.text(`${no}층`, 2, y + (i === 3 ? 5 : 15), w - 4, 16, { font: HEAVY, color: on, align: 'c', lh: 1.3 });
    s.text(rooms, w + 5, y + 7, 92 - w, 7.4, { bold: true, color: ink, lh: 1.6 });
  });
  s.tile(7.5, top + tall * 3 + 29, 36, 12, '#F3B61F', 6);
  s.text('지금 여기', 8.5, top + tall * 3 + 31, 34, 6.4, { bold: true, color: ink, align: 'c', lh: 1.25 });
  s.rect(0, top + tall * 4, 100, 29, ink);
});

export const BANNERS = [entrance, graduation, sports, openClass, care, award, show, training, birthday, wayTo, library, morning, science, floors];
