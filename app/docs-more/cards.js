// 학교 문서: 이름표와 카드. 한 장이 카드 하나다. 자리와 크기는 카드의 실제 mm, 글자는 pt(doc-sheet.js).
// 명단으로 여러 장을 만들어 A4 한 장에 모아 찍는다. 그래서 이름, 학년 반, 번호는 저마다 따로 된 글상자로 둔다.
// 이름 글상자의 너비는 네 글자 이름이 그림에 닿지 않는 만큼만 준다(긴 이름은 그 너비에 맞게 글자가 줄어든다).
// 잘라 쓰는 종이라 끝까지 닿는 색은 넉넉히 두어 1~2mm 어긋나게 잘려도 티가 나지 않게 하고, 글은 끝에서 4mm 이상 안쪽에 둔다.
import { sheet, doc } from '../doc-sheet.js';

const GROUP = '이름표와 카드';
const card = (W, H) => sheet(false, { W, H });
/** 꾸밈 도형: 왼쪽 위(x, y)부터 mm 로. more: r · rot · op · line · lc · hollow · fx · fy */
const put = (s, shape, x, y, w, h, color, more = {}) => s.items.push({ t: 'shape', shape, x: (x + w / 2) / s.W * 100, y: (y + h / 2) / s.H * 100, w: w / s.W * 100, h: h / s.W * 100, color, ...more });
/** 동그라미: 가운데 점과 지름 */
const dot = (s, cx, cy, d, color, more) => put(s, 'circle', cx - d / 2, cy - d / 2, d, d, color, more);
/** 모서리에 꽉 차는 부채꼴. 도형의 둘레에 있는 빈 틈(2%)만큼 키워 놓는다. fx · fy: 좌우 · 상하 뒤집기 */
const pie = (s, x, y, d, color, fx = false, fy = false) => put(s, 'quarter', x - d * 0.022, y - d * 0.022, d * 1.044, d * 1.044, color, { fx, fy });
/** 컬러 그림이나 선 아이콘: 왼쪽 위(x, y)와 너비 w(mm) */
const art = (s, id, x, y, w, more = {}) => s.items.push({ t: 'art', art: id, x: (x + w / 2) / s.W * 100, y: (y + w / 2) / s.H * 100, w: w / s.W * 100, h: w / s.H * 100, ...more });
/** 글꼴을 정해 쓰는 글 */
const say = (s, font, ...args) => { const y = s.text(...args); s.items.at(-1).font = font; return y; };
/** 글 쓰는 줄: 아래 선만 있는 표 */
const lines = (s, n, x, y, w, gap, lc) => s.table(Array.from({ length: n }, () => ['']), x, y, w, { cols: [1], row: gap, lc, line: 0.28, looks: Object.fromEntries(Array.from({ length: n }, (_, r) => [`${r}:0`, { bl: 0, br: 0, ...(r ? {} : { bt: 0 }) }])) });

// ---------------------------------------------------------------- 명찰 90 × 55
// 1. 또렷한 학급 명찰: 이름이 카드 너비를 다 쓰고, 번호는 모서리의 부채꼴 안에
function nameClass() {
  const s = card(90, 55), blue = '#1f43d8', ink = '#10172f', sun = '#ffc62e';
  pie(s, 57, 0, 33, blue, true, true); pie(s, 44.5, 0, 12.5, sun, false, true);
  s.text('온바탕초등학교', 6, 6, 34, 8.5, { bold: true, color: blue, lh: 1.3 });
  say(s, 'paperlogy', '3학년 2반', 6, 10.6, 42, 17, { color: ink, lh: 1.3 });
  say(s, 'paperlogy', '12번', 62, 5.6, 23, 24, { align: 'r', color: '#ffffff', lh: 1.2 });
  say(s, 'paperlogy', '김나래', 5.4, 24.6, 68, 62, { color: ink, lh: 1.2 });
  return s.items;
}

// 2. 귀여운 저학년 명찰: 풀숲 위로 고개를 내민 동물 세 마리
function nameKids() {
  const s = card(90, 55), ink = '#4a2b12', grass = '#9ad873', deep = '#6fbd52';
  put(s, 'pill', 16, 5, 31, 8, '#ffd24a'); put(s, 'pill', 50, 5, 24, 8, '#ffb9a8');
  s.text('1학년 2반', 16, 5.8, 31, 12.5, { align: 'c', bold: true, color: ink, lh: 1.5 });
  s.text('12번', 50, 5.8, 24, 12.5, { align: 'c', bold: true, color: ink, lh: 1.5 });
  say(s, 'school-tteokbokki', '김나래', 13, 9.6, 64, 65, { align: 'c', color: ink, lh: 1.15 });
  art(s, 'fe:bear', 6, 33, 20); art(s, 'fe:rabbit-face', 35, 32.4, 20); art(s, 'fe:cat-face', 64, 33, 20);
  put(s, 'rect', 0, 51, 90, 4, deep);
  for (const [n, color, from] of [[4, deep, 11.25], [5, grass, 0]]) for (let i = 0; i < n; i++) dot(s, from + i * 22.5, 54, 14, color);
  return s.items;
}

// 3. 연수와 행사용 명찰: 부채꼴 조각을 이어 붙인 무늬 기둥
function nameEvent() {
  const s = card(90, 55), ink = '#14213d', coral = '#ff6b4a', gold = '#f7b733', teal = '#0f7f73', cream = '#fdeccd';
  const tiles = [[ink, coral, 0, 0], [cream, teal, 1, 0], [gold, ink, 1, 1], [coral, cream, 0, 1], [teal, gold, 0, 0], [ink, cream, 1, 1], [cream, coral, 0, 1], [gold, teal, 1, 0], [coral, ink, 1, 1], [teal, cream, 0, 0]];
  tiles.forEach(([back], i) => put(s, 'rect', (i % 2) * 11, Math.floor(i / 2) * 11, 11, 11, back));
  tiles.forEach(([, front, fx, fy], i) => pie(s, (i % 2) * 11, Math.floor(i / 2) * 11, 11, front, !!fx, !!fy));
  s.text('2027 수업 나눔의 날', 28, 6, 58, 11, { bold: true, color: teal, lh: 1.4 });
  say(s, 'gmarket-sans', '김나래', 27, 12.4, 59, 50, { color: ink, lh: 1.25 });
  s.text('온바탕초등학교', 28, 34.2, 58, 13, { bold: true, color: ink, lh: 1.4 });
  put(s, 'pill', 28, 42.5, 22, 7.5, ink);
  s.text('참가자', 28, 43.2, 22, 11.5, { align: 'c', bold: true, color: '#ffffff', lh: 1.5 });
  s.text('제1분과 국어', 53, 43.4, 33, 11, { bold: true, color: ink, lh: 1.5 });
  return s.items;
}

// 4. 도우미 명찰: 완장처럼 빗금 띠를 두르고 맡은 일을 가장 크게
function nameHelper() {
  const s = card(90, 55), ink = '#1b2a1e', green = '#0d7a46';
  for (const y of [-1, 48]) { put(s, 'rect', -1, y, 92, 8, '#ffffff'); for (let i = 0; i < 9; i++) put(s, 'highlight', i * 10.6 - 2.4, y, 7.6, 8, green); }
  say(s, 'do-hyeon', '급식 도우미', 4, 7.6, 82, 48, { align: 'c', color: ink, lh: 1.2 });
  put(s, 'rect', 9, 29.5, 72, 15, '#ffffff', { r: 100 });
  s.text('3학년 2반', 15, 33.7, 24, 12.5, { align: 'c', bold: true, color: green, lh: 1.5 });
  say(s, 'do-hyeon', '김나래', 41, 29.8, 34, 31, { align: 'c', color: ink, lh: 1.3 });
  return s.items;
}

// ---------------------------------------------------------------- 쿠폰과 생일 카드 90 × 55
// 5. 칭찬 쿠폰: 뜯는 선이 있는 입장권
function coupon() {
  const s = card(90, 55), red = '#e23c28', ink = '#4a1508';
  put(s, 'rect', 64, -1, 27, 57, red);
  for (let i = 0; i < 9; i++) dot(s, 64, 9.5 + i * 4.5, 2, '#ffffff');
  dot(s, 64, 0, 9, '#ffffff'); dot(s, 64, 55, 9, '#ffffff');
  say(s, 'bagel-fat-one', '칭찬 쿠폰', 5, 5, 56, 37, { color: red, lh: 1.2 });
  s.text('원하는 자리에 하루 앉아요', 6, 22.5, 54, 11.5, { bold: true, color: ink, lh: 1.5 });
  put(s, 'rect', 6, 33, 51, 15, '#ffffff', { r: 40 });
  say(s, 'bagel-fat-one', '김나래', 9, 34.2, 31, 27, { align: 'c', color: ink, lh: 1.3 });
  s.text('에게', 42, 37.5, 14, 11.5, { bold: true, color: ink, lh: 1.5 });
  s.text('딱 한 번\n쓸 수 있어요', 66.4, 7.5, 19.6, 9.5, { align: 'c', bold: true, color: '#ffffff', lh: 1.35 });
  dot(s, 76.2, 34, 18.5, '#ffffff');
  s.text('확인', 68.2, 31.6, 16, 9, { align: 'c', bold: true, color: '#8d4a3d', lh: 1.5 });
  return s.items;
}

// 6. 생일 축하 카드: 깃발 줄과 색종이, 케이크와 선물
function birthday() {
  const s = card(90, 55), ink = '#5b1b4a', pink = '#ff6f9f', mint = '#37c6a5', sun = '#ffc93c', sky = '#5aa9f2';
  // 줄은 아주 납작한 동그라미의 아래쪽이고, 깃발은 그 줄을 따라 기울여 매단다
  put(s, 'circle', -10, -5.5, 110, 11, ink, { hollow: true, line: 0.5, lc: '#b98aa9' });
  [mint, sun, pink, sky, mint, sun, pink].forEach((c, i) => {
    const x = 6 + i * 13, k = (x - 45) / 55, y = 5.5 * Math.sqrt(1 - k * k);
    put(s, 'tri', x - 5.2, y - 0.4, 10.4, 9.8, c, { fy: true, rot: Math.round(-Math.atan(5.5 / 55 * k / Math.sqrt(1 - k * k)) * 180 / Math.PI) });
  });
  [[6, 24, 2.2, sun], [13, 29, 2, sky], [84, 23, 2.2, mint], [77, 28, 2, pink]].forEach(([x, y, d, c]) => dot(s, x, y, d, c));
  [[10, 20, sky, 30], [5, 31, pink, -20], [81, 19, sun, -35], [85, 29, sky, 25]].forEach(([x, y, c, rot]) => put(s, 'rect', x - 1.8, y - 0.6, 3.6, 1.2, c, { rot, r: 100 }));
  say(s, 'school-manito', '김나래', 18, 13.6, 54, 54, { align: 'c', color: ink, lh: 1.2, bold: true });
  say(s, 'school-manito', '생일을 축하해!', 22, 36, 46, 19, { align: 'c', color: '#c42a63', lh: 1.3 });
  s.text('태어나 줘서 고마워', 24, 45.2, 42, 9.5, { align: 'c', bold: true, color: ink, lh: 1.5 });
  art(s, 'fe:wrapped-gift', 4, 33, 18, { rot: -8 }); art(s, 'fe:birthday-cake', 67, 31.5, 19);
  return s.items;
}

// ---------------------------------------------------------------- 사물함 이름표 95 × 65
// 7. 번호가 크게 보이는 것: 사물함 문을 닮은 바람구멍과 손잡이, 나사로 박은 이름판
function lockerNumber() {
  const s = card(95, 65), ink = '#17324d', steel = '#9fb8cc';
  for (let i = 0; i < 3; i++) put(s, 'rect', 64, 7.6 + i * 5.2, 25, 2.6, steel, { r: 100 });
  dot(s, 82.5, 29.8, 12.5, steel); dot(s, 82.5, 29.8, 8.6, '#ff7a2f'); put(s, 'rect', 81.5, 26.4, 2, 4, '#ffffff', { r: 100 });
  say(s, 'black-han-sans', '12번', 5.2, 3.4, 58, 79, { color: ink, lh: 1.25 });
  put(s, 'rect', 6, 40.5, 83, 18.5, '#ffffff', { r: 24 });
  dot(s, 10.5, 49.7, 2.6, steel); dot(s, 84.5, 49.7, 2.6, steel);
  s.text('3학년 2반', 13, 46.2, 27, 13.5, { align: 'c', bold: true, color: '#2d5f8b', lh: 1.5 });
  say(s, 'black-han-sans', '김나래', 41.5, 41.8, 39, 37, { align: 'c', color: ink, lh: 1.3 });
  return s.items;
}

// 8. 그림이 있는 것: 구름 위의 이름과 언덕을 오르는 버스
function lockerPicture() {
  const s = card(95, 65), ink = '#17456b';
  dot(s, 85, 9, 24, '#ffd34d');
  put(s, 'cloud', 5, 2, 76, 42, '#ffffff');
  put(s, 'circle', 40, 46, 80, 38, '#7cc576'); put(s, 'circle', -22, 48, 90, 34, '#a5da7f');
  art(s, 'fe:deciduous-tree', 5, 36, 15); art(s, 'fe:deciduous-tree', 15, 41, 11); art(s, 'fe:bus', 62, 34, 20);
  s.text('3학년 2반', 20, 12.6, 46, 13, { align: 'c', bold: true, color: '#2b6d9c', lh: 1.4 });
  say(s, 'jua', '김나래', 16, 18, 54, 52, { align: 'c', color: ink, lh: 1.2 });
  put(s, 'pill', 30, 51, 26, 9, '#ffffff');
  s.text('12번', 30, 51.6, 26, 14, { align: 'c', bold: true, color: ink, lh: 1.5 });
  return s.items;
}

// 9. 단정한 것: 잎을 둥글게 두른 번호와 바탕체 이름
function lockerNeat() {
  const s = card(95, 65), ink = '#26392f', leaf = ['#5f8a6b', '#9dbb9b'], cx = 25, cy = 32.5;
  const around = (i, n, r, make) => { const t = i / n * Math.PI * 2; make(cx + Math.sin(t) * r, cy - Math.cos(t) * r, i / n * 360); };
  for (let i = 0; i < 16; i++) around(i, 16, i % 2 ? 15 : 16.8, (x, y, deg) => put(s, 'leaf', x - 2.8, y - 4.7, 5.6, 9.4, leaf[i % 2], { rot: Math.round(((deg + 62 + 180) % 360) - 180) }));
  for (let i = 0; i < 4; i++) around(i + 0.25, 4, 18.6, (x, y) => dot(s, x, y, 2.2, '#d98a5b'));
  say(s, 'gowun-batang', '12번', 12, 25, 26, 27, { align: 'c', bold: true, color: ink, lh: 1.5 });
  say(s, 'gowun-batang', '3학년 2반', 49, 16.6, 42, 17, { bold: true, color: '#47705a', lh: 1.4 });
  put(s, 'rect', 49.3, 26.8, 40.5, 0.6, '#9dbb9b');
  say(s, 'gowun-batang', '김나래', 48.2, 28, 42.8, 44, { bold: true, color: ink, lh: 1.35 });
  return s.items;
}

// ---------------------------------------------------------------- 책상 이름표 180 × 62
// 10. 눈금자: 가로 180mm 로 찍으면 눈금이 진짜 1cm 다
function deskRuler() {
  const s = card(180, 62), ink = '#131a24', teal = '#0b7568', line = '#5c3f00';
  put(s, 'rect', -1, -1, 41, 49, teal); put(s, 'rect', -1, 47, 182, 16, '#ffd966');
  s.text('3학년 2반', 4, 8, 32, 18, { align: 'c', bold: true, color: '#ffffff', lh: 1.4 });
  say(s, 'asta-sans', '12번', 4, 18, 32, 40, { align: 'c', bold: true, color: '#ffffff', lh: 1.3 });
  say(s, 'asta-sans', '김나래', 43, -0.5, 133, 118, { align: 'c', bold: true, color: ink, lh: 1.18 });
  // 눈금은 표의 세로선이다: 1cm 마다 긴 눈금, 그 사이에 짧은 눈금. 한 표에 칸을 20개까지만 둘 수 있어 짧은 눈금은 둘로 나눈다
  const marks = (x, n, step, h, short) => s.table([Array(n).fill('')], x, 47.3, n * step, { cols: Array(n).fill(1), row: h, pt: 7, lc: line, line: 0.18, looks: Object.fromEntries(Array.from({ length: n }, (_, c) => [`0:${c}`, { bt: 0, bb: 0, ...(short ? (c % 2 ? { br: 0 } : { bl: 0 }) : {}) }])) });
  marks(10, 16, 10, 5.4); marks(10, 16, 5, 3.4, true); marks(90, 16, 5, 3.4, true);
  s.table([Array.from({ length: 17 }, (_, i) => String(i))], 5, 52.9, 170, { cols: Array(17).fill(1), row: 5, pt: 9.5, line: 0, color: line, bold: true });
  return s.items;
}

// 11. 연필: 몸통에 이름, 깎은 나무 자리에 번호
function deskPencil() {
  const s = card(180, 62), ink = '#2b1a05', top = 7, tall = 48, mid = top + tall / 2, end = 138;
  const paint = [[0, 12, '#ffd95a'], [12, 24, '#ffc629'], [36, 12, '#f3ad12']];
  put(s, 'rect', -1, top, 15, tall, '#f58ea0');
  put(s, 'rect', 13, top - 1, 13, tall + 2, '#c4ced7'); for (const x of [15, 20]) put(s, 'rect', x, top - 1, 3.6, tall + 2, '#a3b0bb');
  put(s, 'tri', end + 17 - 25, mid - 21, 50, 42, '#f7dcb4', { rot: 90 });
  put(s, 'tri', end + 30.6 - 9.5, mid - 7.6, 19, 15.2, '#3a3d46', { rot: 90 });
  // 칠이 물결 모양으로 깎인 자리
  for (const [y, h, color] of paint) { put(s, 'rect', 26, top + y, end - 26, h, color); put(s, 'circle', end - 4, top + y, 8, h, color); }
  s.text('3학년 2반', 31, top + 1.4, 60, 19, { bold: true, color: ink, lh: 1.3 });
  say(s, 'school-poster', '김나래', 28, top + 9.4, 110, 98, { align: 'c', color: ink, lh: 1.1 });
  say(s, 'school-poster', '12번', end + 3.2, mid - 5.2, 20, 22, { align: 'c', color: ink, lh: 1.3 });
  return s.items;
}

// ---------------------------------------------------------------- 낱말 카드 90 × 130
// 12. 한글 낱말과 그림: 둥근 그림 마당 아래에 낱말과 따라 쓰는 칸
function wordKorean() {
  const s = card(90, 130), ink = '#3a1f5c', sand = '#fff0b3', deep = '#ffdc70';
  put(s, 'rect', -1, -1, 92, 48, sand); put(s, 'circle', -18, 24, 126, 44, sand);
  for (const [x, y, d] of [[80, 11, 9], [71, 6.6, 3.4], [9, 46, 7], [16.5, 53, 3.4], [81, 48, 4.4]]) dot(s, x, y, d, deep);
  art(s, 'fe:butterfly', 20, 8.5, 52);
  dot(s, 13.5, 13.5, 17, '#ffffff'); s.text('ㄴ', 5.5, 7.6, 16, 22, { align: 'c', bold: true, color: ink, lh: 1.5 });
  say(s, 'sunflower', '나비', 5, 71.5, 80, 75, { align: 'c', color: ink, lh: 1.05 });
  s.text('나비가 꽃에 앉았어요.', 6, 101, 78, 14, { align: 'c', color: ink, lh: 1.4 });
  s.table([['', '', '', '', '', '']], 9, 111.5, 72, { cols: [1, 1, 1, 1, 1, 1], row: 12, pt: 20, lc: '#a892cc', line: 0.28 });
  return s.items;
}

// 13. 영어 낱말과 그림: 네 줄 공책 위의 낱말, 아래로 넘치게 큰 그림
function wordEnglish() {
  const s = card(90, 130), ink = '#12323a', teal = '#0e7c86', gap = 10.5, top = 20;
  dot(s, 45, 113, 98, '#c9ecea');
  art(s, 'fe:tiger-face', 5, 66, 80);
  say(s, 'kakao-big-sans', 'T t', 7, 5.5, 30, 25, { color: teal, lh: 1.3 });
  s.text('호랑이', 47, 6.6, 36, 19, { align: 'r', bold: true, color: ink, lh: 1.4 });
  // 낱말의 몸통(x 높이)이 가운데 칸에 꼭 맞는 크기다
  s.table([[''], [''], ['']], 7, top, 76, { cols: [1], row: gap, pt: 12, lc: '#7fb7d9', line: 0.28, looks: Object.fromEntries([0, 1, 2].map((r) => [`${r}:0`, { bl: 0, br: 0 }])) });
  say(s, 'kakao-big-sans', 'tiger', 5, top + 1.1, 80, 53, { align: 'c', color: ink, lh: 1.3 });
  s.text('I see a tiger.', 7, 54, 76, 15, { align: 'c', color: ink, lh: 1.3 });
  return s.items;
}

// 14. 질문과 답을 적는 카드: 물음표와 느낌표가 마주 본다
function askCard() {
  const s = card(90, 130), violet = '#5b3cc4', green = '#0b6f4e', ink = '#221a3d', pale = '#ebe5ff', mint = '#d6f3e4';
  put(s, 'tri', 12, 51, 13, 13.5, pale, { rot: 180 }); put(s, 'rect', 5, 5, 80, 51, pale, { r: 18 });
  put(s, 'tri', 65, 112.5, 13, 13.5, mint, { rot: 180 }); put(s, 'rect', 5, 67, 80, 51, mint, { r: 18 });
  dot(s, 20, 17, 18, violet); say(s, 'hahmlet', '?', 11, 8.4, 18, 38, { align: 'c', bold: true, color: '#ffffff', lh: 1.25 });
  say(s, 'hahmlet', '질문', 32, 10.4, 40, 28, { bold: true, color: violet, lh: 1.3 });
  s.text('물은 왜 높은 곳에서\n낮은 곳으로 흐를까요?', 11, 28.5, 68, 14, { bold: true, color: ink, lh: 1.45 });
  lines(s, 1, 11, 42.5, 68, 8, '#8f78d8');
  dot(s, 70, 79, 18, green); say(s, 'hahmlet', '!', 61, 70.4, 18, 38, { align: 'c', bold: true, color: '#ffffff', lh: 1.25 });
  say(s, 'hahmlet', '답', 18, 72.4, 40, 28, { align: 'r', bold: true, color: green, lh: 1.3 });
  s.text('만든 사람', 11, 73, 24, 9, { bold: true, color: green, lh: 1.4 });
  s.text('김나래', 11, 77.4, 28, 13, { bold: true, color: ink, lh: 1.4 });
  lines(s, 3, 11, 85, 68, 8.8, '#62ad8b');
  return s.items;
}

const make = (id, name, draw, ratio, tags, more) => doc(`card-${id}`, name, draw, { ratio, group: GROUP, tags, ...more });
export const CARD_DOCS = [
  make('name-class', '또렷한 학급 명찰', nameClass, '90:55', '명찰, 이름표, 새 학기, 학급, 번호, 학년 초, 목걸이'),
  make('name-kids', '동물 친구 명찰', nameKids, '90:55', '명찰, 이름표, 저학년, 1학년, 입학, 유치원, 귀여운, 동물', { bg: '#fffaf0' }),
  make('name-event', '연수와 행사 명찰', nameEvent, '90:55', '명찰, 이름표, 연수, 행사, 학부모, 손님, 참가자, 네임텍'),
  make('name-helper', '도우미 명찰', nameHelper, '90:55', '명찰, 도우미, 역할, 1인 1역, 급식, 봉사, 당번, 회장', { bg: '#ffdd3c' }),
  make('coupon', '칭찬 쿠폰', coupon, '90:55', '쿠폰, 칭찬, 보상, 상품권, 선물, 이용권', { bg: '#ffdf57' }),
  make('birthday', '생일 축하 카드', birthday, '90:55', '생일, 축하, 카드, 선물, 케이크, 생일판', { bg: '#fff3f6' }),
  make('locker-number', '번호가 큰 사물함 이름표', lockerNumber, '95:65', '사물함, 이름표, 번호, 신발장, 새 학기', { bg: '#e4edf4' }),
  make('locker-picture', '그림 사물함 이름표', lockerPicture, '95:65', '사물함, 이름표, 그림, 귀여운, 신발장, 저학년', { bg: '#d3edfb' }),
  make('locker-neat', '단정한 사물함 이름표', lockerNeat, '95:65', '사물함, 이름표, 단정한, 고학년, 잎, 깔끔한'),
  make('desk-ruler', '눈금자 책상 이름표', deskRuler, '180:62', '책상, 이름표, 자리, 명패, 눈금자, 큰 글씨'),
  make('desk-pencil', '연필 책상 이름표', deskPencil, '180:62', '책상, 이름표, 자리, 명패, 연필, 저학년, 큰 글씨'),
  make('word-korean', '한글 낱말 카드', wordKorean, '90:130', '낱말, 단어, 한글, 국어, 그림 카드, 받아쓰기, 따라 쓰기'),
  make('word-english', '영어 낱말 카드', wordEnglish, '90:130', '낱말, 단어, 영어, 그림 카드, 알파벳, 플래시 카드'),
  make('ask', '질문과 답 카드', askCard, '90:130', '질문, 답, 퀴즈, 토의, 발표, 학습 카드, 놀이'),
];
