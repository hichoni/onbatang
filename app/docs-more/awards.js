// 학교 문서: 상장과 임명장 아홉 가지. 자리와 크기는 mm, 글자는 pt(doc-sheet.js). 테두리와 무늬는 도형으로 짜서 색을 바꿀 수 있다(언덕의 꽃, 웃는 얼굴과 왕관만 컬러 그림).
// 이름은 이름만 든 글상자로 따로 둔다(명단으로 여러 장을 만들 때 이 글상자만 바뀐다). 학교장 글의 오른쪽은 직인 자리라 비워 둔다.
import { sheet, doc } from '../doc-sheet.js';

const GROUP = '상장과 임명장', PT = 25.4 / 72;
const MYEONGJO = 'nanum-myeongjo', BATANG = 'gowun-batang';
/** 꾸밈 도형: 가운데 점(cx, cy)과 크기(mm). line 도 mm. layout 표가 있어야 가는 선의 굵기와 자리가 둥글려지지 않아 무늬의 이음새가 맞는다. */
const mid = (s, shape, cx, cy, w, h, color, { line, ...more } = {}) => s.items.push({ t: 'shape', layout: 'slide', shape, x: cx / s.W * 100, y: cy / s.H * 100, w: w / s.W * 100, h: h / s.W * 100, color, ...(line ? { line: line / s.W * 100, lc: color } : {}), ...more });
/** 왼쪽 위(x, y)부터 놓는 꾸밈 도형 */
const put = (s, shape, x, y, w, h, color, more) => mid(s, shape, x + w / 2, y + h / 2, w, h, color, more);
/** 속이 빈 테두리 */
const edge = (s, x, y, w, h, line, color, more) => put(s, 'rect', x, y, w, h, color, { hollow: true, line, ...more });
/** 컬러 그림: 가운데 점과 너비(mm) */
const art = (s, id, cx, cy, w, more) => s.items.push({ t: 'art', art: id, x: cx / s.W * 100, y: cy / s.H * 100, w: w / s.W * 100, h: w / s.H * 100, ...more });
/** 글꼴을 정해 쓰는 글 */
const say = (s, font, ...args) => { const y = s.text(...args); s.items.at(-1).font = font; return y; };
// 글꼴마다 글자의 아래 끝이 오는 자리(줄 간격 1.4 인 줄의 위에서, 글자 크기의 배수). 없는 글꼴은 기본 글꼴의 값을 쓴다.
const FOOT = { 'nanum-myeongjo': 1.12, 'school-tteokbokki': 1.1, gungsuh: 1.25, hahmlet: 1.24, 'school-chaekgalpi': 1.13, diphylleia: 1.27, 'kirang-haerang': 1.02 };
/** 학년 반과 이름을 나란히: 글꼴과 크기가 달라도 글자의 아래 끝을 맞춘다. [글, 왼쪽, 너비, pt, 꾸밈] */
function pair(s, y, [group, gx, gw, gpt, gl = {}], [name, nx, nw, npt, nl = {}]) {
  const foot = (font) => FOOT[font] || 1.21;
  say(s, gl.font, group, gx, y + (npt * foot(nl.font) - gpt * foot(gl.font)) * PT, gw, gpt, { lh: 1.4, ...gl });
  return say(s, nl.font, name, nx, y, nw, npt, { lh: 1.4, bold: true, ...nl });
}
/** 기둥을 따라 n 개의 잎이 서로 어긋나며 오르는 가지. side: 1 오른쪽, -1 왼쪽. from, to: 아래(90)에서 위(-90)로 가는 각도 */
function branch(s, cx, cy, r, n, side, colors, { from = 78, to = -58, long = 10, wide = 5, open = 30 } = {}) {
  for (let i = 0; i < n; i++) {
    const at = from + (to - from) * i / (n - 1), out = i % 2 ? -open : open, k = 1 - 0.22 * i / (n - 1), turn = (i === n - 1 ? at : at + out) * Math.PI / 180, a = at * Math.PI / 180;
    const x = r * Math.cos(a) + Math.sin(turn) * long * k / 2, y = r * Math.sin(a) - Math.cos(turn) * long * k / 2;
    mid(s, 'leaf', cx + side * x, cy + y, wide * k, long * k, colors[i % colors.length], { rot: Math.round(side * turn * 180 / Math.PI) });
  }
}

/** 밑동(cx, cy)에서 부챗살처럼 벌어지는 꽃잎 n 장 */
function petals(s, cx, cy, n, spread, w, h, color, more) {
  const order = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * spread).sort((a, b) => Math.abs(b) - Math.abs(a));
  for (const rot of order) { const a = rot * Math.PI / 180, k = 1 - Math.abs(rot) / 400; mid(s, 'circle', cx + Math.sin(a) * h * k / 2, cy - Math.cos(a) * h * k / 2, w * k, h * k, color, { rot: Math.round(rot), ...more }); }
}
/** 꽃 한 송이: 끝이 갈라진 꽃잎 다섯 장과 꽃술 */
function flower(s, cx, cy, r, colors, heart, turn = 0) {
  for (let i = 0; i < 5; i++) { const rot = turn + i * 72, a = rot * Math.PI / 180; mid(s, 'heart', cx + Math.sin(a) * r * 0.54, cy - Math.cos(a) * r * 0.54, r * 1.06, r * 1.04, colors[i % colors.length], { rot: rot > 180 ? rot - 360 : rot }); }
  mid(s, 'circle', cx, cy, r * 0.42, r * 0.42, heart);
}

// 1. 단정한 상장(세로): 남색 테두리 안에 금색 가는 줄, 네 모서리의 부채꼴, 위에 월계수
function laurel() {
  const s = sheet(), navy = '#1c2f57', gold = '#b8924a', deep = '#7d5d1c';
  edge(s, 10, 10, 190, 277, 1.5, navy); edge(s, 13.4, 13.4, 183.2, 270.2, 0.4, gold);
  for (const fx of [false, true]) for (const fy of [true, false]) for (const [d, color, more] of [[15.6, '#ffffff', { line: 0.4, lc: gold }], [8.3, gold, {}]]) {
    const a = 13.6 + d * 0.48;                                  // 부채꼴은 그림 칸 안쪽에 2% 의 여백이 있다
    mid(s, 'quarter', fx ? s.W - a : a, fy ? a : s.H - a, d, d, color, { fx, fy, ...more });
  }
  for (const side of [1, -1]) branch(s, 105, 56, 17.5, 8, side, [gold, '#d0ad66'], { from: 82, to: -56, long: 12.5, wide: 6, open: 24 });
  mid(s, 'star', 105, 55.5, 15, 15, navy);
  s.text('제 2027-12호', 30, 33, 46, 12, { color: navy });
  say(s, 'song-myung', '상   장', 35, 84, 140, 64, { align: 'c', color: navy, lh: 1.25 });
  mid(s, 'rect', 81, 120, 34, 0.5, gold); mid(s, 'rect', 129, 120, 34, 0.5, gold); mid(s, 'diamond', 105, 120, 4.4, 4.4, gold);
  say(s, MYEONGJO, '배려 으뜸상', 35, 126, 140, 22, { align: 'c', bold: true, color: deep, lh: 1.4 });
  pair(s, 149, ['3학년 2반', 57, 44, 18, { font: MYEONGJO, align: 'r', color: navy }], ['김나래', 107, 48, 27, { font: MYEONGJO, color: navy }]);
  say(s, BATANG, '위 학생은 친구의 어려움을 먼저 살피고\n따뜻한 말과 행동으로 도와\n서로 아끼는 학교를 만드는 데 본보기가 되었기에\n이 상장을 드립니다.', 28, 171, 154, 17.5, { align: 'c', lh: 1.95 });
  say(s, BATANG, '2027년 7월 16일', 35, 229, 140, 16, { align: 'c', lh: 1.4 });
  say(s, MYEONGJO, '온바탕초등학교장', 55, 246, 100, 28, { align: 'c', bold: true, color: navy, lh: 1.3 });
  return s.items;
}

// 2. 현대적인 상장(가로): 왼쪽에 부채꼴과 동그라미를 짜 맞춘 무늬, 글은 모두 왼쪽 줄에 맞춘다
function modern() {
  const s = sheet(true), navy = '#1d2b4f', coral = '#ee6c4d', amber = '#f4b942', sky = '#a8d5e5', cream = '#f5ecdc', t = 37.2, x0 = 12, y0 = 12;
  const at = (c, r) => [x0 + c * t, y0 + r * t];
  const tile = (c, r, color) => put(s, 'rect', ...at(c, r), t, t, color);
  // 부채꼴은 그림 칸 안쪽에 2% 의 여백이 있어 그만큼 키우고, 칸 사이에 바탕이 비치지 않게 조금 더 키운다
  const fan = (c, r, color, fx, fy, k = 1) => { const d = t * k, [x, y] = at(c, r), g = d / 0.96 + 0.3; mid(s, 'quarter', fx ? x + t - d / 2 : x + d / 2, fy ? y + d / 2 : y + t - d / 2, g, g, color, { fx, fy }); };
  tile(0, 0, navy); fan(0, 0, coral, false, false); tile(1, 0, amber); mid(s, 'circle', x0 + t * 1.5, y0 + t / 2, 23, 23, '#ffffff');
  tile(0, 1, cream); fan(0, 1, navy, true, true); tile(1, 1, sky); fan(1, 1, cream, false, true); fan(1, 1, coral, false, true, 0.5);
  tile(0, 2, coral); fan(0, 2, amber, true, false); tile(1, 2, navy); fan(1, 2, sky, false, false);
  tile(0, 3, sky); mid(s, 'circle', x0 + t / 2, y0 + t * 3.5, 26, 26, navy); mid(s, 'circle', x0 + t / 2, y0 + t * 3.5, 11, 11, amber); tile(1, 3, cream); fan(1, 3, coral, true, false);
  tile(0, 4, amber); fan(0, 4, cream, true, true); tile(1, 4, coral); fan(1, 4, navy, true, true);
  const x = 104, w = 176;
  s.text('제 2027-08호', x, 17, 80, 12, { color: '#4a5570' });
  say(s, 'paperlogy', '상장', x - 1, 27, 120, 80, { color: navy, lh: 1.2 });
  s.text('창의 표현상', x, 66, w, 23, { bold: true, color: '#c2452a', lh: 1.4 });
  put(s, 'rect', x, 81.5, w, 1, navy);
  pair(s, 89, ['3학년 2반', x, 42, 18, { color: '#3b4664' }], ['김나래', x + 38, 70, 30, { color: navy }]);
  s.text('위 학생은 과학 상상 그리기 대회에서\n새로운 생각을 자신만의 그림으로 또렷하게 나타내어\n보는 이에게 큰 즐거움을 주었기에\n이 상장을 드립니다.', x, 110.5, w, 16.5, { lh: 1.8 });
  s.text('2027년 4월 23일', x, 161, 80, 14.5, { color: '#3b4664', lh: 1.4 });
  say(s, 'paperlogy', '온바탕초등학교장', x, 173.5, 120, 31, { color: navy, lh: 1.3 });
  return s.items;
}

// 3. 저학년 상장(가로): 깃발이 걸린 하늘과 꽃 핀 언덕, 제목은 리본 위에
function sunny() {
  const s = sheet(true), sky = '#3f9fd0', ink = '#2b4263', red = '#e8584f', TTEOK = 'school-tteokbokki';
  put(s, 'rect', 11, 11, 275, 188, '#f3fafe', { r: 16 });
  const flags = [red, '#ffc53d', '#57b894', '#f08fb0', sky];
  for (let i = 0; i < 11; i++) mid(s, 'tri', 148.5 + (i - 5) * 23, 21.5, 17, 17, flags[i % 5], { fy: true });
  mid(s, 'sun', 46, 63, 34, 34, '#ffc53d'); mid(s, 'cloud', 251, 55, 38, 21, '#ffffff', { line: 0.7, lc: '#bfe0f0' }); mid(s, 'cloud', 231, 68, 20, 11, '#ffffff', { line: 0.7, lc: '#bfe0f0' });
  put(s, 'hill', 118, 167, 158, 30.5, '#9ad58f'); put(s, 'hill', 22, 160, 140, 37.5, '#74c07c');
  mid(s, 'tree', 247, 164, 20, 25, '#3f9a5f'); mid(s, 'tree', 229, 168, 13, 16, '#57ad6d');
  art(s, 'fe:tulip', 47, 171.5, 16); art(s, 'fe:sunflower', 69, 161, 18); art(s, 'fe:tulip', 92, 157, 15);
  edge(s, 11, 11, 275, 188, 2.6, sky, { r: 16 });
  for (const side of [-1, 1]) mid(s, 'ribbon', 148.5 + side * 58, 54, 30, 18, '#b93b36');
  put(s, 'rect', 93.5, 35, 110, 23, red, { r: 20 });
  s.text('제 2027-21호', 26, 35, 45, 12, { color: '#3b5674' });
  say(s, TTEOK, '상   장', 103.5, 34.8, 90, 53, { align: 'c', color: '#ffffff', lh: 1.25 });
  say(s, TTEOK, '씩씩한 발표상', 73, 64, 151, 31, { align: 'c', color: '#c93f37', lh: 1.3 });
  pair(s, 81, ['3학년 2반', 92, 50, 19, { align: 'r', color: ink, bold: true }], ['김나래', 146, 60, 38, { font: TTEOK, color: ink }]);
  s.text('위 어린이는 손을 번쩍 들고 자기 생각을 또박또박 말해서\n우리 교실을 아주 밝게 만들었어요.\n그 씩씩한 마음을 모두 함께 칭찬합니다.', 45, 102.5, 207, 16.5, { align: 'c', lh: 1.68, color: ink });
  s.text('2027년 5월 28일', 98, 136, 101, 14, { align: 'c', color: ink, lh: 1.4 });
  say(s, TTEOK, '온바탕초등학교장', 98, 143, 101, 34, { align: 'c', color: ink, lh: 1.3 });
  return s.items;
}

// 4. 전통 상장(세로): 창살 무늬를 엮은 모서리와 연꽃, 글 뒤에 옅은 매화
function brush() {
  const s = sheet(), wine = '#8a2f2a', jade = '#2f6b5c', ink = '#1f1a17', G = 'gungsuh';
  for (let i = 0; i < 5; i++) { const a = i * 72 * Math.PI / 180; mid(s, 'circle', 105 + Math.sin(a) * 33, 158 - Math.cos(a) * 33, 60, 60, '#efcdbd', { op: 26 }); }
  edge(s, 11, 11, 188, 275, 1.3, wine); edge(s, 17, 17, 176, 263, 0.5, wine);
  for (const x of [0, 1]) for (const y of [0, 1]) {
    edge(s, x ? 185 : 11, y ? 272 : 11, 14, 14, 0.9, wine);
    edge(s, x ? 179 : 17, y ? 266 : 17, 14, 14, 0.9, jade);
  }
  for (const side of [-1, 1]) { mid(s, 'rect', 105 + side * 31, 51.6, 40, 0.5, wine); mid(s, 'diamond', 105 + side * 52, 51.6, 4.4, 4.4, jade); }
  petals(s, 105, 52, 7, 25, 9, 22, '#fdf4ef', { line: 0.6, lc: wine });
  say(s, G, '상   장', 35, 61, 140, 76, { align: 'c', color: ink, lh: 1.2 });
  s.text('제 2027-05호', 36, 36, 46, 12, { color: '#4a3a33' });
  say(s, G, '효 행 상', 35, 101, 140, 25, { align: 'c', color: wine, lh: 1.35 });
  pair(s, 122, ['3학년 2반', 78, 46, 19, { font: G, align: 'r', color: ink }], ['김나래', 129, 46, 28, { font: G, color: ink, bold: false }]);
  say(s, G, '위 학생은 부모님을 정성껏 섬기고\n웃어른께 바르고 공손하게 행동하여\n다른 학생에게 본보기가 되었으므로\n이 상장을 드립니다.', 30, 145, 150, 20, { align: 'c', color: ink, lh: 1.95 });
  say(s, G, '2027년 5월 7일', 35, 216, 140, 18, { align: 'c', color: ink, lh: 1.4 });
  say(s, G, '온바탕초등학교장', 50, 236, 110, 32, { align: 'c', color: ink, lh: 1.3 });
  return s.items;
}

// 5. 학급 임원 임명장(세로): 왼쪽에 위에서 아래로 내린 초록 띠와 금빛 휘장
function classRole() {
  const s = sheet(), green = '#1f4f3f', gold = '#c39a45', deep = '#7d5d1c', H = 'hahmlet', x = 69, w = 122;
  edge(s, 10, 10, 190, 277, 0.5, green); edge(s, 12, 12, 186, 273, 0.35, gold);
  put(s, 'rect', 25, 10, 28, 277, green); put(s, 'rect', 28, 10, 0.8, 277, gold); put(s, 'rect', 49.2, 10, 0.8, 277, gold);
  mid(s, 'badge', 39, 224, 46, 46, gold); mid(s, 'circle', 39, 224, 33, 33, '#ffffff'); mid(s, 'circle', 39, 224, 30, 30, green); mid(s, 'star', 39, 223.4, 17, 17, '#e6c67c');
  s.text('제 2027-01호', x, 33, w, 12, { color: '#3d5a4f' });
  say(s, H, '임명장', x - 1, 45, w, 78, { bold: true, color: green, lh: 1.25 });
  put(s, 'rect', x, 88, 22, 1.3, gold);
  say(s, H, '학급 회장', x, 96, w, 25, { bold: true, color: deep, lh: 1.35 });
  pair(s, 121, ['3학년 2반', x, 42, 19, { color: '#26463b' }], ['김나래', x + 35, 60, 32, { font: H, color: green }]);
  s.text('위 학생을 2027학년도 1학기\n학급 회장으로 임명합니다.\n친구들의 말에 귀를 기울이고\n맡은 일을 끝까지 해내는\n든든한 회장이 되어 주기를 바랍니다.', x, 149, w, 17.5, { lh: 1.9 });
  s.text('2027년 3월 12일', x, 226, w, 15, { lh: 1.4, color: '#26463b' });
  say(s, H, '온바탕초등학교장', x, 240, 96, 28, { bold: true, color: green, lh: 1.3 });
  return s.items;
}

// 6. 동아리 임명장(가로): 아래에 책꽂이, 왼쪽에 제목, 오른쪽에 본문
function bookClub() {
  const s = sheet(true), ink = '#3a2a24', brick = '#b9503a', CG = 'school-chaekgalpi';
  const C = { brick, navy: '#2f4a6b', sage: '#7fa083', sand: '#e9cf9f', plum: '#7a4a63', teal: '#3f8288' };
  // [너비, 높이, 색, 띠의 색] 띠가 없으면 민무늬 책등
  const books = [[13, 36, C.navy, '#e9cf9f'], [9, 31, C.brick], [16, 39, C.sage, '#ffffff'], [8, 33, C.sand], [12, 37, C.plum, '#f0c9b0'], [10, 29, C.teal], [14, 35, C.sand, C.brick], [9, 38, C.navy], [13, 32, C.brick, '#ffe3c0']];
  let bx = 22;
  for (const [w, h, color, band] of books) { put(s, 'rect', bx, 193 - h, w - 0.7, h, color, { r: 12 }); if (band) put(s, 'rect', bx, 193 - h + 6, w - 0.7, 2.6, band); bx += w; }
  put(s, 'rect', bx + 6.5, 158.4, 10, 35, C.teal, { r: 12, rot: -13 });
  for (const [x, w, h, color] of [[190, 10, 33, C.plum], [200, 8, 28, C.sage], [208, 12, 37, C.navy]]) put(s, 'rect', x, 193 - h, w - 0.7, h, color, { r: 12 });
  put(s, 'rect', 222, 185, 46, 8, C.teal, { r: 20 }); put(s, 'rect', 226, 178, 38, 7, C.sand, { r: 20 }); put(s, 'rect', 224, 170.5, 42, 7.5, C.brick, { r: 20 });
  mid(s, 'sprout', 245, 160.5, 17, 17, '#5f8f63'); put(s, 'rect', 240, 164, 10, 7, '#d9a27c', { r: 20 });
  put(s, 'rect', 14, 193, 269, 4, '#8a5a3c', { r: 40 });
  s.text('제 2027-15호', 24, 22, 80, 12, { color: '#6b5147' });
  say(s, CG, '임명장', 22.5, 33, 96, 90, { color: brick, lh: 1.2 });
  put(s, 'rect', 24, 85, 60, 16, '#fbeadf', { r: 100 });
  s.text('도서부원', 24, 87.9, 60, 19, { align: 'c', bold: true, color: '#9a3c28', lh: 1.45 });
  s.text('2027년 3월 ~ 2028년 2월', 24, 105, 80, 13, { color: '#6b5147' });
  put(s, 'rect', 126, 24, 0.5, 112, '#d8b9a4');
  const x = 140, w = 138;
  pair(s, 22, ['3학년 2반', x, 42, 18, { color: '#5b453c' }], ['김나래', x + 34, 70, 34, { font: CG, color: ink }]);
  s.text('위 학생을 2027학년도 도서부원으로 임명합니다.\n책을 아끼고, 친구에게 좋은 책을 건네며\n누구나 머물고 싶은 도서관을 만드는 데\n즐겁게 힘을 보태 주기를 바랍니다.', x, 48, w, 16.5, { lh: 1.9, color: ink });
  s.text('2027년 3월 19일', x, 105, w, 14, { lh: 1.4, color: '#5b453c' });
  say(s, CG, '온바탕초등학교장', x - 1, 117, 100, 32, { color: ink, lh: 1.3 });
  return s.items;
}

// 7. 수료증(가로): 지폐처럼 가는 줄을 엮은 띠와 둥근 무늬, 배운 과정은 표로
function complete() {
  const s = sheet(true), teal = '#1f6f78', soft = '#6fa9ad', ink = '#173f45', n = 9, step = 269 / (n + 2);
  for (const [y, top] of [[21, true], [189, false]]) { put(s, 'rect', 14, y - 8.5, 269, 17, '#edf6f6'); for (let i = 0; i < n; i++) mid(s, 'circle', 14 + step * (i + 1.5), y, step * 3, 13, i % 2 ? soft : teal, { hollow: true, line: 0.45 }); put(s, 'rect', 14, top ? 29.5 : 180, 269, 0.6, teal); }
  for (let i = 0; i < 6; i++) mid(s, 'circle', 53, 152, 45, 18, i % 2 ? soft : teal, { hollow: true, line: 0.45, rot: i * 30 });
  mid(s, 'circle', 53, 152, 17, 17, teal); mid(s, 'star', 53, 151.7, 9, 9, '#ffffff');
  s.text('제 2027-34호', 24, 35, 60, 12, { color: '#35656b' });
  say(s, MYEONGJO, '수   료   증', 58.5, 35, 180, 58, { align: 'c', bold: true, color: ink, lh: 1.25 });
  pair(s, 65, ['3학년 2반', 95, 48, 18, { align: 'r', color: ink }], ['김나래', 149, 60, 29, { font: MYEONGJO, color: ink }]);
  s.table([['배운 과정', '배운 기간', '배운 시간'], ['방과후학교 로봇 코딩', '2027년 3월 8일 ~ 7월 9일', '모두 34시간']], 43.5, 84, 210, { cols: [72, 88, 50], rows: [9, 13], pt: 13, hr: true, hbg: '#e2f0f0', lc: soft });
  s.text('위 학생은 정해진 과정을 빠짐없이 성실하게 마쳤기에\n이 증서를 드립니다.', 60, 112, 177, 16, { align: 'c', lh: 1.75 });
  s.text('2027년 7월 9일', 98.5, 139, 100, 14, { align: 'c', color: ink, lh: 1.4 });
  say(s, MYEONGJO, '온바탕초등학교장', 98.5, 152, 100, 28, { align: 'c', bold: true, color: ink, lh: 1.3 });
  return s.items;
}

// 8. 감사장(가로): 두 모서리에 핀 꽃, 가는 글씨의 제목
function thanks() {
  const s = sheet(true), green = '#2f5a49', sage = '#9dbb9a', dark = '#6c9a7c', D = 'diphylleia', pink = ['#f3b0a6', '#f6c3b6'];
  edge(s, 13, 13, 271, 184, 0.5, dark);
  const leaf = (x, y, w, rot, color) => mid(s, 'leaf', x, y, w, w * 1.9, color, { rot });
  for (const [x, y, w, rot, c] of [[238, 23, 10, -76, sage], [242, 38, 9, -118, dark], [277, 62, 9, 168, sage], [261, 58, 9, -168, dark], [59, 188, 10, 104, sage], [55, 171, 9, 62, dark], [21, 155, 9, -20, sage], [36, 151, 9, 14, dark]]) leaf(x, y, w, rot, c);
  flower(s, 262, 32, 19, pink, '#f2b84b', 12); flower(s, 35, 178, 19, pink, '#f2b84b', -12);
  flower(s, 279, 48, 9, ['#f0d9a0'], '#d98a4e', 30);
  for (const [x, y] of [[49, 155], [54, 160], [68, 178]]) mid(s, 'circle', x, y, 3.4, 3.4, '#e6b95c');
  s.text('제 2027-40호', 26, 24, 60, 12, { color: '#48695a' });
  say(s, D, '감 사 장', 68.5, 31, 160, 60, { align: 'c', color: green, lh: 1.25 });
  pair(s, 69, ['3학년 2반 학부모', 76, 72, 18, { align: 'r', color: green }], ['김나래', 153, 60, 30, { font: D, color: green }]);
  s.text('귀하께서는 한 해 동안 아침마다 교문 앞에 서서\n아이들의 안전한 등굣길을 지켜 주셨습니다.\n베풀어 주신 따뜻한 마음에 온바탕 가족 모두의 고마움을 담아\n이 감사장을 드립니다.', 50, 91.5, 197, 16, { align: 'c', lh: 1.85 });
  s.text('2027년 12월 17일', 98.5, 142, 100, 14, { align: 'c', color: green, lh: 1.4 });
  say(s, D, '온바탕초등학교장', 93.5, 154, 110, 31, { align: 'c', bold: true, color: green, lh: 1.3 });
  return s.items;
}

// 9. 학급에서 주는 재미있는 상(세로): 왕관을 쓴 웃는 얼굴 메달
function smile() {
  const s = sheet(), ink = '#3b2a4a', violet = '#6a4bb5', K = 'kirang-haerang';
  edge(s, 11, 11, 188, 275, 2.4, '#ffc53d', { r: 14 });
  const bits = [['circle', 32, 40, 6, '#f08fb0'], ['spark', 46, 64, 11, '#ffc53d'], ['tri', 29, 84, 7, '#57b894'], ['circle', 41, 105, 5, '#7fb8ec'], ['star', 54, 34, 8, '#8f74d8'], ['tri', 158, 33, 7, '#7fb8ec'], ['circle', 176, 48, 6, '#57b894'], ['spark', 167, 74, 11, '#ff7a6b'], ['star', 181, 95, 8, '#ffc53d'], ['circle', 166, 108, 5, '#8f74d8']];
  bits.forEach(([shape, x, y, w, color], i) => mid(s, shape, x, y, w, w, color, { rot: (i % 3 - 1) * 18 }));
  for (const side of [-1, 1]) mid(s, 'ribbon', 105 + side * 19, 117, 42, 19, side < 0 ? '#8f74d8' : violet, { rot: side * 68 });
  mid(s, 'badge', 105, 79, 84, 84, '#ff8172'); mid(s, 'circle', 105, 79, 67, 67, '#fff3cf'); art(s, 'fe:beaming-face-with-smiling-eyes', 105, 79, 56); art(s, 'fe:crown', 112, 40, 36, { rot: 12 });
  s.text('우리 반 상장 7호', 26, 22, 60, 12, { bold: true, color: '#5b4a6a' });
  say(s, K, '웃음상', 35, 138, 140, 92, { align: 'c', color: violet, lh: 1.15 });
  pair(s, 178, ['3학년 2반', 55, 48, 19, { align: 'r', bold: true, color: ink }], ['김나래', 107, 60, 36, { font: K, color: ink }]);
  s.text('위 어린이는 한 번 웃으면\n교실 전체가 따라 웃게 되는 놀라운 힘을 가졌습니다.\n앞으로도 마음껏 웃어 달라는 뜻으로 이 상을 줍니다.', 26, 198.5, 158, 15.5, { align: 'c', color: ink, lh: 1.75 });
  put(s, 'rect', 47, 233, 116, 12, '#fff3cf', { r: 100 });
  s.text('함께 주는 선물: 선생님과 사진 한 장 찍기', 47, 235.3, 116, 13, { align: 'c', color: '#5a3d12', bold: true, lh: 1.5 });
  s.text('2027년 6월 18일', 50, 252.5, 110, 14, { align: 'c', color: ink, lh: 1.4 });
  s.text('온바탕초등학교 3학년 2반 담임 김온유', 30, 261.5, 150, 17, { align: 'c', bold: true, color: ink, lh: 1.4 });
  return s.items;
}

const wide = { ratio: '297:210' };
const award = (id, name, draw, tags, more) => doc(`award-${id}`, name, draw, { group: GROUP, tags, ...more });
export const AWARD_DOCS = [
  award('laurel', '월계수 상장', laurel, '상장 시상 표창장 우등상 모범상 으뜸상 월계수 금색 남색 단정한 격식 졸업식 학교장 세로'),
  award('modern', '도형 무늬 상장', modern, '상장 시상 표창장 대회 입상 미술 과학 현대적인 도형 무늬 깔끔한 색깔 가로', wide),
  award('sunny', '깃발과 언덕 상장', sunny, '상장 칭찬 저학년 1학년 2학년 어린이 발표상 칭찬상 밝은 귀여운 해 꽃 언덕 깃발 리본 가로', wide),
  award('brush', '붓글씨 상장', brush, '상장 전통 궁서 붓글씨 효행상 효도 표창장 한국 옛날 창살 연꽃 매화 세로'),
  award('class', '학급 임원 임명장', classRole, '임명장 회장 부회장 반장 부반장 학급 임원 전교 회장 선거 새 학기 초록 금색 세로'),
  award('club', '도서부 임명장', bookClub, '임명장 도서부 동아리 방송부 자율 동아리 도서관 사서 책 독서 부원 새 학기 가로', wide),
  award('complete', '방과후 수료증', complete, '수료증 이수증 방과후 방과후학교 캠프 연수 교육 과정 마침 증서 표 가로', wide),
  award('thanks', '꽃 감사장', thanks, '감사장 감사패 학부모 봉사 녹색어머니 강사 재능 기부 자원봉사 고마움 꽃 가로', wide),
  award('smile', '웃음상', smile, '상장 학급 재미있는 상 웃음상 인사왕상 칭찬 귀여운 메달 왕관 담임 선생님 학급 경영 종업식 세로'),
];
