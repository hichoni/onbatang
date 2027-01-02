// 학교 문서: 학급 운영 열세 가지(자리표, 1인 1역, 생일판, 월중행사, 약속, 당번표, 소식지, 형성평가지, 기초 조사표). 자리와 크기는 mm, 글자는 pt(doc-sheet.js).
// 명단으로 채우는 표: 학생 이름이 들어갈 칸에만 '이름'이라고 적는다. 제목 칸은 '맡은 사람'처럼 다른 말로 적고, 통로처럼 비워 둘 칸은 빈칸으로 둔다.
// 날짜와 요일은 2027년 달력에 맞췄고, 통신문과 포스터 틀의 날짜와도 이어진다(기초 조사표 내는 날, 상담 주간, 과학의 날).
import { sheet, doc } from '../doc-sheet.js';

const GROUP = '학급 운영';
/** 꾸밈 도형: 왼쪽 위(x, y)부터 mm 로. more: r, rot, op, line, lc, hollow, fx, fy */
const put = (s, shape, x, y, w, h, color, more = {}) => s.items.push({ t: 'shape', shape, x: (x + w / 2) / s.W * 100, y: (y + h / 2) / s.H * 100, w: w / s.W * 100, h: h / s.W * 100, color, ...more });
/** 그림(컬러 그림 fe:, 선 아이콘 tb:): 왼쪽 위와 너비(mm). 높이는 너비와 같다. */
const pic = (s, art, x, y, w, more = {}) => s.items.push({ t: 'art', art, x: (x + w / 2) / s.W * 100, y: (y + w / 2) / s.H * 100, w: w / s.W * 100, h: w / s.H * 100, ...more });
/** 글꼴을 정해 쓰는 글 */
const say = (s, font, ...args) => { const y = s.text(...args); s.items.at(-1).font = font; return y; };
/** 칸 너비에서 저절로 줄이 바뀌는 글. rows: 보이는 줄 수(이만큼의 높이로 자리를 잡는다) */
const para = (s, rows, value, x, y, w, pt, more) => {
  const h = (s.text(value, x, y, w, pt, more) - y) / value.split('\n').length * rows;
  s.items.at(-1).y = (y + h / 2) / s.H * 100;
  return y + h;
};
const times = (n, make) => Array.from({ length: n }, (_, i) => make(i));
/** 줄과 칸마다 꾸밈: cells(3, 2, (r, c) => 꾸밈) */
const cells = (R, C, look) => Object.fromEntries(times(R * C, (i) => [`${Math.floor(i / C)}:${i % C}`, look(Math.floor(i / C), i % C)]));
/** 책상처럼 떨어진 칸에만 선을 두른다. on(줄, 칸)이 참인 칸의 네 변에 선을 그리고, 아래쪽은 front 배로 굵게 한다(맞닿은 선은 뒤 칸이 그린다). */
const desks = (R, C, on, look, front = 1) => cells(R, C, (r, c) => {
  const is = (a, b) => a >= 0 && b >= 0 && a < R && b < C && !!on(a, b);
  return { bt: is(r - 1, c) ? front : is(r, c) ? 1 : 0, bl: is(r, c) || is(r, c - 1) ? 1 : 0, br: is(r, c) ? 1 : 0, bb: is(r, c) ? front : 0, ...look(r, c) };
});

// 1. 두 명씩 앉는 자리표(가로): 칠판이 곧 제목이다. 창가와 복도, 앞문과 뒷문을 그려 교실을 그대로 옮겼다
function seatRows() {
  const s = sheet(true), wood = '#b5854c', ink = '#4b3415', floor = '#fbf6ec', aisle = '#eddfc5';
  put(s, 'rect', 42, 11, 213, 39, wood, { r: 10 }); put(s, 'rect', 45, 14, 207, 31, '#2c5a4b', { r: 6 });
  for (const [x, color] of [[200, '#ffffff'], [214, '#ffe27a'], [228, '#f6a9b6']]) put(s, 'pill', x, 46.3, 11, 2.4, color);
  say(s, 'school-boardmarker', '우리 반 자리표', 84, 16.5, 129, 50, { align: 'c', color: '#ffffff', lh: 1.45 });
  say(s, 'school-boardmarker', '3학년 2반', 51, 18, 40, 19, { color: '#ffe27a', lh: 1.3 });
  say(s, 'school-boardmarker', '3월 2일 화요일', 196, 18, 50, 19, { align: 'r', color: '#ffe27a', lh: 1.3 });
  put(s, 'rect', 127.5, 53.5, 42, 10.5, '#d9b27c', { r: 16 });
  s.text('교탁', 127.5, 55.4, 42, 12.5, { align: 'c', bold: true, color: ink });
  // 줄: 분단 이름, 책상과 그 뒤의 빈 바닥이 번갈아 온다. 칸: 책상 둘, 통로, 책상 둘, 통로, 책상 둘
  const R = 10, desk = (r, c) => r % 2 === 1 && c !== 2 && c !== 5, top = 69;
  const lines = times(R, (r) => times(8, (c) => (r === 0 ? { 0: '1분단', 3: '2분단', 6: '3분단' }[c] || '' : desk(r, c) ? '이름' : '')));
  s.table(lines, 28, top, 241, { cols: [34, 34, 18.5, 34, 34, 18.5, 34, 34], rows: [10.2, ...times(9, (i) => (i % 2 ? 6 : 18.35))], pt: 20, lc: wood, color: ink,
    looks: desks(R, 8, desk, (r, c) => ({ ...(r === 0 && [0, 3, 6].includes(c) ? { cs: 2, z: 0.62, bold: true } : {}), ...(desk(r, c) ? { bold: true } : r ? { z: 0.5 } : {}), bgc: desk(r, c) ? '#ffffff' : c === 2 || c === 5 ? aisle : floor }), 5) });
  put(s, 'rect', 15, top, 8, 126, '#cfe5f2', { r: 20 });
  s.text('창\n가', 15.5, top + 55, 7, 12, { align: 'c', bold: true, color: '#2a566f', lh: 1.35 });
  put(s, 'rect', 274, top, 8, 26, '#d9b27c', { r: 20 }); put(s, 'rect', 274, top + 100, 8, 26, '#d9b27c', { r: 20 });
  s.text('앞\n문', 274.5, top + 7, 7, 12, { align: 'c', bold: true, color: ink, lh: 1.35 });
  s.text('복\n도', 274.5, top + 55, 7, 12, { align: 'c', bold: true, color: '#6b5a41', lh: 1.35 });
  s.text('뒷\n문', 274.5, top + 107, 7, 12, { align: 'c', bold: true, color: ink, lh: 1.35 });
  return s.items;
}

// 2. 모둠 자리표(가로): 왼쪽 기둥에 제목, 오른쪽에 모둠 여섯. 두 모둠은 다섯 명이 앉는다
function seatGroups() {
  const s = sheet(true), ink = '#173b34', floor = '#f2f6f3';
  put(s, 'rect', 69, 0, 228, 210, floor); put(s, 'rect', 0, 0, 70, 210, '#ffe08a');
  say(s, 'sunflower', '모둠\n자리표', 16, 17, 53, 46, { color: ink, lh: 1.16 });
  s.text('3학년 2반', 16, 58, 50, 16, { bold: true, color: ink });
  s.text('2027년 3월', 16, 66.5, 50, 12.5, { color: '#4d4420' });
  pic(s, 'fe:pencil', 15, 88, 40);
  s.text('모둠 약속', 16, 150, 50, 14, { bold: true, color: ink });
  s.text('눈을 보고 들어요.\n서로 가르쳐 줘요.\n함께 정리해요.', 16, 159, 52, 13, { color: '#3d3719', lh: 1.7 });
  put(s, 'rect', 120, 15, 122, 10, '#2c5a4b', { r: 30 });
  s.text('칠판', 120, 16.6, 122, 12.5, { align: 'c', bold: true, color: '#ffffff' });
  put(s, 'rect', 163, 28, 36, 8, '#d9b27c', { r: 20 });
  s.text('교탁', 163, 28.9, 36, 11, { align: 'c', bold: true, color: '#4b3415' });
  const team = [['여우', 'fox', '#c4501b', '#fdeee4'], ['펭귄', 'penguin', '#22629c', '#e8f2fb'], ['개구리', 'frog', '#2c7a44', '#e9f6ea'], ['토끼', 'rabbit-face', '#b23a69', '#fceaf1'], ['부엉이', 'owl', '#7a5320', '#f8efdf'], ['고래', 'whale', '#0f7482', '#e3f4f5']];
  // 한 모둠: 이름 줄, 두 자리, 두 자리, 다섯째 자리(가운데 두 모둠만)
  const R = 9, at = (r, c) => (c % 3 === 2 ? null : { g: (r > 4 ? 3 : 0) + Math.floor(c / 3), row: r > 4 ? r - 5 : r });
  const kind = (r, c) => { const t = at(r, c); return !t || r === 4 ? '' : t.row === 0 ? 'head' : t.row < 3 ? 'seat' : t.g % 3 === 1 ? 'tail' : ''; };
  const lines = times(R, (r) => times(8, (c) => { const k = kind(r, c), g = at(r, c)?.g; return k === 'head' && c % 3 === 0 ? `${g + 1}모둠 ${team[g][0]}` : k === 'seat' || (k === 'tail' && c % 3 === 0) ? '이름' : ''; }));
  s.table(lines, 80, 41.5, 201.5, { cols: [29, 29, 14, 29, 29, 14, 29, 29], rows: [13, 21, 21, 16, 11, 13, 21, 21, 16], pt: 19, lc: '#8fa39b', color: ink,
    looks: desks(R, 8, (r, c) => kind(r, c), (r, c) => { const k = kind(r, c), g = at(r, c)?.g; return { ...(k === 'head' ? { cs: 2, bgc: team[g][2], color: '#ffffff', bold: true, z: 0.8, align: 'r' } : k === 'tail' ? { cs: 2, bgc: team[g][3], bold: true } : k ? { bgc: team[g][3], bold: true } : { bgc: floor }) }; }) });
  team.forEach(([, art], g) => pic(s, `fe:${art}`, 84 + (g % 3) * 72, (g > 2 ? 123.5 : 41.5) - 2, 16));
  return s.items;
}

// 3. 표로 보는 1인 1역(세로): 벽에 붙여 멀리서도 읽는 큰 글씨
function roleList() {
  const s = sheet(), blue = '#1c36a8', sun = '#ffd33d';
  put(s, 'circle', 136, -32, 90, 90, sun);
  say(s, 'black-han-sans', '1인 1역', 17, 14, 130, 84, { color: blue, lh: 1.15 });
  s.text('한 사람이 한 가지씩 맡아 우리 반을 돌봐요.', 18, 47.5, 130, 14, { bold: true, color: '#2a3357' });
  s.text('3학년 2반', 144, 17, 48, 21, { align: 'r', bold: true, color: blue, lh: 1.3 });
  s.text('3월 한 달', 144, 27.5, 48, 14, { align: 'r', bold: true, color: '#4a3b00', lh: 1.3 });
  const list = [['칠판', '쉬는 시간마다 칠판을 깨끗이 지워요.'], ['우유', '우유를 나누고 빈 갑을 모아요.'], ['창문', '아침에 열고, 집에 갈 때 닫아요.'], ['전등', '교실을 비울 때 불과 선풍기를 꺼요.'], ['화분', '월요일과 목요일에 물을 줘요.'], ['책꽂이', '책을 번호대로 꽂고 바로 세워요.'], ['나눔', '공책과 학습지를 나누어 줘요.'], ['분리배출', '종이와 플라스틱을 나누어 담아요.'], ['줄 세우기', '교실을 나설 때 앞에서 이끌어요.'], ['체육', '공과 줄넘기를 챙기고 정리해요.'], ['놀잇감', '놀이 상자의 조각을 세어 담아요.'], ['칭찬', '친구가 잘한 일을 찾아 알려요.']];
  s.table([['역할', '하는 일', '맡은 사람', ''], ...list.map(([name, work]) => [name, work, '이름', '이름'])], 18, 60, 174, { cols: [37, 77, 30, 30], rows: [11, ...list.map(() => 17.4)], pt: 15, lc: blue, color: '#1a2140', align: 'l',
    looks: cells(13, 4, (r, c) => ({ bl: 0, br: 0, bt: r === 0 ? 0 : 1, bb: 3,
      ...(r === 0 ? { bgc: blue, color: '#ffffff', bold: true, ...(c === 2 ? { cs: 2, align: 'c' } : {}) } : c === 0 ? { bold: true, color: blue, z: 1.28 } : c === 1 ? { z: 0.86 } : { align: 'c', bold: true, z: 1.06, bgc: '#fff6d3', ...(c === 3 ? { bl: 1 } : {}) }) })) });
  return s.items;
}

// 4. 그림으로 보는 1인 1역(가로): 그림 이름표 열두 장. 표 하나로 짜서 이름을 차례로 채울 수 있다
function roleCards() {
  const s = sheet(true), ink = '#33261d';
  say(s, 'jua', '우리 반 도우미', 18, 12.5, 130, 50, { color: '#c8451f', lh: 1.2 });
  s.text('맡은 일을 하고 나면 서로 고맙다고 말해요.', 18.5, 35, 130, 13, { color: ink });
  s.text('3학년 2반', 200, 17, 79, 22, { align: 'r', bold: true, color: ink, lh: 1.3 });
  s.text('2027년 3월', 200, 28, 79, 13, { align: 'r', color: ink });
  const list = [['우유', '우유를 나누고\n빈 갑을 모아요', 'glass-of-milk'], ['화분', '흙이 마르면\n물을 줘요', 'potted-plant'], ['책꽂이', '책을 번호대로\n바르게 꽂아요', 'books'], ['전등', '교실을 비울 때\n불을 꺼요', 'light-bulb'],
    ['분리배출', '종이와 병을\n나누어 담아요', 'recycling-symbol'], ['체육', '공과 줄넘기를\n챙기고 정리해요', 'soccer-ball'], ['컴퓨터', '태블릿을 세고\n충전기에 꽂아요', 'laptop'], ['급식', '배식대를 닦고\n제자리에 놓아요', 'fork-and-knife-with-plate'],
    ['나눔', '공책과 학습지를\n나누어 줘요', 'page-with-curl'], ['날짜', '칠판의 날짜와\n시간표를 바꿔요', 'spiral-calendar'], ['알림', '잊기 쉬운 일을\n알려 줘요', 'bell'], ['칭찬', '칭찬 쪽지를 모아\n전해 줘요', 'love-letter']];
  const tint = ['#ffe0d1', '#dff1d6', '#d9ebfb', '#fff0b8', '#dcf2ee', '#fde2ea', '#e7e2fa', '#ffe6c2'], pick = (n) => tint[(n + Math.floor(n / 4) * 3) % 8];
  // 한 장: 그림 칸, 역할과 하는 일, 이름 두 칸. 장 사이는 좁은 빈 칸
  const C = 15, R = 11, card = (r, c) => (c % 4 === 3 || r % 4 === 3 ? -1 : Math.floor(r / 4) * 4 + Math.floor(c / 4));
  const lines = times(R, (r) => times(C, (c) => { const n = card(r, c), a = r % 4, b = c % 4; if (n < 0) return ''; return a === 0 && b === 1 ? list[n][0] : a === 1 && b === 1 ? list[n][1] : a === 2 && (b === 0 || b === 2) ? '이름' : ''; }));
  s.table(lines, 18, 44.5, 261, { cols: times(C, (c) => [21, 9.5, 30.5, 5.666][c % 4]), rows: [14.5, 15.5, 16, 6, 14.5, 15.5, 16, 6, 14.5, 15.5, 16], pt: 12, lc: '#a8978a', color: ink, align: 'l',
    looks: desks(R, C, (r, c) => card(r, c) >= 0, (r, c) => { const n = card(r, c), a = r % 4, b = c % 4; if (n < 0) return {};
      return { ...(a < 2 ? { bgc: pick(n), ...(b ? { bl: 0 } : {}), ...(a ? { bt: 0, valign: 'top' } : { valign: 'bottom' }) } : { align: 'c', bold: true, z: 1.4 }), ...(b === 0 && a === 0 ? { rs: 2 } : {}), ...(b === 1 && a < 2 ? { cs: 2 } : {}), ...(b === 0 && a === 2 ? { cs: 2 } : {}), ...(a === 0 && b === 1 ? { bold: true, z: 1.55 } : {}) }; }) });
  list.forEach(([, , art], n) => pic(s, `fe:${art}`, 20 + (n % 4) * 66.67, 50.5 + Math.floor(n / 4) * 52, 18));
  return s.items;
}

// 5. 생일 케이크판(세로): 열두 달이 세 층 케이크의 크림이 된다
const BIRTHDAYS = [['9일 서하린'], ['14일 이로운', '21일 한지호'], ['5일 김나래', '18일 윤재이'], ['2일 박서준'], ['7일 최예린', '23일 강하늘'], ['11일 문가온', '30일 이도현'], ['8일 정다은', '16일 송은우'], ['19일 신다온'], ['3일 박지우', '12일 김도윤', '27일 홍시우'], ['4일 오유나', '21일 임하준'], ['13일 조민재'], ['1일 이서아']];
function birthdayCake() {
  const s = sheet(), berry = '#b3274f', W = 35;
  say(s, 'school-tteokbokki', '생일 축하해요', 18, 12, 174, 76, { align: 'c', color: berry, lh: 1.2 });
  s.text('3학년 2반 친구들의 생일', 50, 43.5, 110, 15, { align: 'c', bold: true, color: '#5d2a3a' });
  // 초 세 자루
  [[80, '#4fa7d8'], [102, '#f2b233'], [124, '#5bb585']].forEach(([x, color], i) => { put(s, 'rect', x, 65, 6, 20, color, { r: 20 }); put(s, 'drop', x + 0.2, 55.5, 5.6, 9, i === 1 ? '#ef6a2e' : '#f58a2c'); });
  const tiers = [[3, 1, 82, '#ffdce3', '#f4849f'], [4, 4, 145, '#fff3cf', '#f6c044'], [5, 8, 208, '#dbf1e6', '#77c9a4']];
  for (const [n, from, y, cake, cream] of tiers) {
    const x = 105 - n * W / 2;
    put(s, 'rect', x, y, n * W, 64, cake); put(s, 'rect', x - 1.5, y, n * W + 3, 14, cream, { r: 30 });
    for (let i = 0; i < n; i++) put(s, 'circle', x + i * W - (i ? 0 : 1.5), y + 1, W + (i === 0 || i === n - 1 ? 1.5 : 0), 22, cream);
    const lines = [times(n, (i) => `${from + i}월`), ...times(4, (r) => times(n, (i) => BIRTHDAYS[from - 1 + i][r] || ''))];
    s.table(lines, x, y, n * W, { cols: times(n, () => 1), rows: [24, 9.8, 9.8, 9.8, 9.6], pt: 12.5, lc: cream, color: '#3a2026', looks: cells(5, n, (r, c) => ({ bl: c && r ? 1.5 : 0, br: 0, bt: r > 1 ? 1.5 : 0, bb: 0, ...(r ? {} : { bold: true, z: 1.9 }) })) });
  }
  put(s, 'pill', 10, 271, 190, 7, '#c7d3dc');
  // 층마다 턱에 얹은 것과 떠 있는 풍선
  pic(s, 'fe:balloon', 17, 74, 30); pic(s, 'fe:party-popper', 162, 78, 25);
  pic(s, 'fe:strawberry', 36, 130.5, 15); pic(s, 'fe:cupcake', 159, 129.5, 16); pic(s, 'fe:cherries', 18.5, 192.5, 16); pic(s, 'fe:wrapped-gift', 175.5, 192, 16.5);
  return s.items;
}

// 6. 계절 생일판(가로): 새 학년이 시작되는 3월부터 네 계절. 빈칸이라 손으로 적는다
function birthdaySeasons() {
  const s = sheet(true), ink = '#2b2f4a';
  say(s, 'gaegu', '우리가 태어난 날', 16, 11, 150, 52, { color: ink, lh: 1.25 });
  s.text('3학년 2반', 201, 15, 80, 20, { align: 'r', bold: true, color: ink, lh: 1.3 });
  s.text('생일인 친구에게 축하 인사를 건네요.', 201, 25.5, 80, 11.5, { align: 'r', color: ink });
  const season = [['봄', [3, 4, 5], '#fbd7e2', '#a3315b', ['cherry-blossom', 'tulip', 'butterfly']], ['여름', [6, 7, 8], '#cdeaf7', '#10618a', ['sun', 'watermelon', 'tropical-fish']], ['가을', [9, 10, 11], '#fbdcb4', '#934109', ['maple-leaf', 'mushroom', 'hedgehog']], ['겨울', [12, 1, 2], '#dcdff6', '#3c4494', ['snowman', 'snowflake', 'penguin']]];
  season.forEach(([name, months, tint, deep, art], i) => {
    const x = 15 + (i % 2) * 137, y = 38 + Math.floor(i / 2) * 80, w = 130;
    put(s, 'rect', x, y, w, 76, tint, { r: 12 });
    say(s, 'gaegu', name, x + 6, y + 1.5, 46, 44, { color: deep, lh: 1.25 });
    [[98, -5, 27], [77, 4, 17], [60, 7.5, 13]].forEach(([dx, dy, size], k) => pic(s, `fe:${art[k]}`, x + dx, y + dy, size));
    s.table([months.map((m) => `${m}월`), ...times(4, () => months.map(() => '      일'))], x + 5, y + 23, w - 10, { cols: [1, 1, 1], rows: [11, 9, 9, 9, 9], pt: 12, lc: deep, color: '#4a4f66', align: 'l',
      looks: cells(5, 3, (r) => (r ? { bgc: '#ffffff' } : { bgc: deep, color: '#ffffff', bold: true, align: 'c', z: 1.25 })) });
  });
  return s.items;
}

// 7. 월중행사 달력(가로): 왼쪽에 커다란 달 숫자와 챙길 일, 오른쪽에 2027년 3월
const MARCH = { 1: '삼일절', 2: '시업식, 입학식', 4: '우리 반 약속\n정하기', 5: '기초 조사표\n내는 날', 8: '방과후학교\n시작', 10: '학급 임원 선거', 12: '동아리 첫 모임', 15: '상담 주간\n안내문 나눔', 17: '학부모 총회', 19: '지진 대피 훈련', 22: '친구 사랑 주간    쪽지 쓰기, 함께 놀기, 고운 말 쓰기', 26: '상담 신청 마감', 31: '3월 생일잔치' };
function monthPlan() {
  const s = sheet(true), green = '#0d6b4b', red = '#bd2f1a', sky = '#1f5fae', lc = '#9dbcae';
  put(s, 'circle', -34, -40, 104, 104, '#ffdb4d');
  say(s, 'gmarket-sans', '3', 15.5, 12, 50, 190, { color: green, lh: 1.05 });
  say(s, 'gmarket-sans', '월중행사', 15.5, 84, 62, 32, { color: green, lh: 1.25 });
  s.text('2027년    3학년 2반', 16, 99, 60, 12.5, { bold: true, color: '#3c4b44' });
  s.table([['이달에 챙길 일'], ['□  기초 조사표 내기'], ['□  실내화 이름 쓰기'], ['□  1인 1역 정하기'], ['□  도서관 회원증 받기'], ['□  상담 시간 고르기'], ['□  ']], 15.5, 116, 56, { cols: [1], rows: [11, 11, 11, 11, 11, 11, 11], pt: 11.5, align: 'l', lc, looks: cells(7, 1, (r) => ({ bl: 0, br: 0, ...(r ? {} : { bold: true, color: green, bt: 5, z: 1.1 }) })) });
  const weeks = [[0, 1, 2, 3, 4, 5, 6], [7, 8, 9, 10, 11, 12, 13], [14, 15, 16, 17, 18, 19, 20], [21, 22, 23, 24, 25, 26, 27], [28, 29, 30, 31, 0, 0, 0]], off = (d, c) => c === 0 || d === 1;
  const lines = [['일', '월', '화', '수', '목', '금', '토'], ...weeks.flatMap((week) => [week.map((d) => (d ? String(d) : '')), week.map((d) => MARCH[d] || '')])], looks = {};
  lines[10][4] = '4월 5일(월)부터\n학부모 상담 주간';
  weeks.forEach((week, w) => week.forEach((d, c) => {
    const tint = { 1: '#fde7e2', 2: '#fff2bd', 17: '#fff2bd' }[d] || (w === 4 && c > 3 ? '#eef4f0' : '#ffffff'), color = off(d, c) ? red : c === 6 ? sky : '#1d2b25';
    looks[`${w * 2 + 1}:${c}`] = { bold: true, z: 1.5, align: 'l', valign: 'bottom', color, bgc: tint }; looks[`${w * 2 + 2}:${c}`] = { bt: 0, align: 'l', valign: 'top', bgc: tint, ...(d === 1 ? { color: red } : {}) };
  }));
  Object.assign(looks['8:1'], { cs: 4, bgc: '#d9f0e3', bold: true, color: green, valign: 'middle', align: 'c' });
  Object.assign(looks['10:4'], { cs: 3, color: green, bold: true }); looks['9:4'].cs = 3;
  s.table(lines, 82, 15, 199.5, { cols: [1, 1, 1, 1, 1, 1, 1], rows: [11, ...weeks.flatMap(() => [11, 22.6])], pt: 11, lc, color: '#1d2b25', looks: { ...looks, ...Object.fromEntries(times(7, (c) => [`0:${c}`, { bold: true, z: 1.2, color: '#ffffff', bgc: c === 0 ? red : c === 6 ? sky : green }])) } });
  return s.items;
}

// 8. 우리 반 약속(세로): 종이 너비를 다 쓰는 다섯 줄과 아이들의 서명 칸
function promise() {
  const s = sheet(), ink = '#1f2430';
  say(s, 'school-poster', '우리 반 약속', 18, 13, 130, 64, { color: ink, lh: 1.15 });
  s.text('3학년 2반이\n함께 정했어요.', 140, 18, 52, 15, { align: 'r', bold: true, color: ink, lh: 1.45 });
  const list = [['끝까지 들어요', '친구가 말할 때는 눈을 보고 기다려요.', '#ffdf70', '#a65a00', 'ear'], ['고운 말로 불러요', '별명 대신 이름을 부르고 먼저 인사해요.', '#ffc9b5', '#b0330f', 'waving-hand'], ['틀려도 괜찮아요', '모르면 묻고, 한 번 더 해 봐요.', '#bfe6c8', '#1c6b38', 'seedling'], ['내 자리는 내가 치워요', '마칠 때 책상과 바닥을 살펴봐요.', '#bfdff5', '#175a8f', 'sparkles'], ['안에서는 걸어요', '복도와 계단에서는 오른쪽으로 다녀요.', '#dccff3', '#5b36a0', 'footprints']];
  list.forEach(([big, small, tint, deep, art], i) => {
    const y = 46 + i * 34;
    put(s, 'rect', 0, y, 210, 31.5, tint);
    say(s, 'school-poster', String(i + 1), 17, y - 1.5, 24, 84, { color: deep, lh: 1.15 });
    s.text(big, 43, y + 4.5, 122, 29, { bold: true, color: ink, lh: 1.3 });
    s.text(small, 43.5, y + 19.2, 122, 14, { color: ink });
    pic(s, `fe:${art}`, 168, y + 4.5, 22.5);
  });
  s.text('약속을 지킬 사람', 18, 219, 100, 14, { bold: true, color: ink });
  s.table(times(4, () => times(6, () => '이름')), 18, 228, 174, { cols: times(6, () => 1), row: 13.4, pt: 14, lc: '#8a90a0', color: '#3c4352' });
  return s.items;
}

// 9. 급식과 청소 당번표(세로): 식판의 칸마다 급식 당번, 아래에 청소 당번
function duty() {
  const s = sheet(), navy = '#17395c', steel = '#c9d4dc', food = '#9a3c12', wash = '#0f6a80';
  say(s, 'do-hyeon', '이번 주 당번', 18, 13, 110, 54, { color: navy, lh: 1.2 });
  s.text('3학년 2반', 128, 16, 64, 17, { align: 'r', bold: true, color: navy, lh: 1.35 });
  s.text('3월 8일(월) ~ 3월 12일(금)', 118, 25.5, 74, 13, { align: 'r', bold: true, color: '#33526e' });
  // 식판: 칸은 둥근 네모로 깔고, 글은 그 위의 표 하나에 적는다
  put(s, 'rect', 15, 41, 180, 113, steel, { r: 16 }); put(s, 'rect', 17.5, 43.5, 175, 108, '#e3eaef', { r: 14 });
  const box = '#ffffff';
  for (const x of [22, 78, 134]) put(s, 'rect', x, 57, 54, 38, box, { r: 26 });
  for (const x of [22, 107]) put(s, 'rect', x, 99, 81, 48, box, { r: 22 });
  say(s, 'do-hyeon', '급식 당번', 24, 45, 70, 23, { color: food, lh: 1.3 });
  s.text('앞치마와 모자를 쓰고 손을 씻은 뒤 시작해요.', 84, 47.3, 104, 11, { align: 'r', color: navy });
  const plate = [['반찬 하나', '', '반찬 둘', '', '', '', '반찬 셋'], ['이름', '', '이름', '', '', '', '이름'], ['', '', '', '', '', '', ''], ['밥', '', '', '', '국', '', ''], ['이름', '', '', '', '이름', '', '']];
  const span = (r, c) => (r < 2 ? { 2: { cs: 3 } } : r > 2 ? { 0: { cs: 3 }, 4: { cs: 3 } } : {})[c] || {};
  s.table(plate, 22, 58, 166, { cols: [54, 2, 25, 4, 25, 2, 54], rows: [18, 18, 6, 21, 25], pt: 14, line: 0, color: navy, looks: cells(5, 7, (r, c) => ({ ...span(r, c), bold: true, ...(r === 0 || r === 3 ? { align: 'l', color: food, valign: 'middle' } : { z: r === 1 ? 1.5 : 1.9, valign: 'middle' }) })) });
  [['cooking', 58.5, 59.5], ['broccoli', 114.5, 59.5], ['dumpling', 170.5, 59.5], ['cooked-rice', 84, 102]].forEach(([art, x, y]) => pic(s, `fe:${art}`, x, y, 15));
  put(s, 'circle', 168, 102, 16, 16, '#7d4a28'); put(s, 'circle', 170, 104, 12, 12, '#f2d08c'); put(s, 'leaf', 172, 106, 5, 5, '#3f8a4c'); put(s, 'circle', 176, 109.5, 4.2, 4.2, '#ffffff');
  say(s, 'do-hyeon', '청소 당번', 18, 161, 70, 23, { color: wash, lh: 1.3 });
  s.text('5교시를 마치고 10분 동안 함께해요.', 88, 163.3, 104, 11, { align: 'r', color: navy });
  const work = [['교실 바닥', '빗자루로 쓸고 휴지를 주워요.'], ['책상 줄', '책상을 줄에 맞추고 의자를 넣어요.'], ['칠판과 교탁', '칠판을 닦고 분필 가루를 털어요.'], ['창틀과 선반', '마른걸레로 먼지를 닦아요.'], ['복도와 신발장', '모래를 쓸고 신발을 바로 놓아요.'], ['쓰레기통', '종이, 플라스틱, 일반으로 나누어 버려요.']];
  s.table([['맡은 곳', '하는 일', '맡은 사람', ''], ...work.map(([a, b]) => [a, b, '이름', '이름'])], 18, 173, 174, { cols: [38, 76, 30, 30], rows: [11, ...work.map(() => 16)], pt: 13, lc: '#7fb0bd', color: navy, align: 'l', looks: cells(7, 4, (r, c) => (r === 0 ? { bgc: wash, color: '#ffffff', bold: true, align: 'c', ...(c === 2 ? { cs: 2 } : {}) } : { ...(c === 0 ? { bold: true, z: 1.1, bgc: '#e2f2f5' } : c === 1 ? { z: 0.92 } : { align: 'c', bold: true, z: 1.2 }) })) });
  return s.items;
}

// 10. 신문 같은 학급 소식지(세로): 옛 활자 제호와 가는 줄, 두 단 짜임
function newsPaper() {
  const s = sheet(), ink = '#1b1f2a', rust = '#a5401f', soft = '#4a4f5c', L = 18, A = 84, B = 108;
  s.table([['온바탕초등학교 3학년 2반', '제1호', '2027년 3월 31일 수요일']], L, 15, 174, { cols: [1, 0.5, 1], row: 9, pt: 10, line: 0.16, lc: ink, color: ink, looks: { '0:0': { align: 'l', bl: 0, br: 0, bt: 5, bb: 1 }, '0:1': { bl: 0, br: 0, bt: 5, bb: 1 }, '0:2': { align: 'r', bl: 0, br: 0, bt: 5, bb: 1 } } });
  say(s, 'song-myung', '함께 걷는 교실', L, 24.5, 174, 66, { align: 'c', color: ink, lh: 1.25 });
  s.table([['']], L, 54, 174, { cols: [1], row: 3, pt: 4, line: 0.16, lc: ink, looks: { '0:0': { bl: 0, br: 0, bt: 1, bb: 5 } } });
  // 머리기사
  let y = say(s, 'song-myung', '서로의 이름을\n모두 외운 한 달', L, 61, A, 27, { color: ink, lh: 1.3 });
  y = para(s, 4, '3월 2일, 이름도 모르던 아이들이 한 교실에 모였습니다. 첫 주에는 이름 빙고를 하며 친구가 좋아하는 것을 알아 갔고, 둘째 주에는 우리 반 약속 다섯 가지를 함께 정했습니다.', L, y + 3, A, 10.5, { color: ink, lh: 1.7 });
  para(s, 3, '이제는 아침마다 서로 이름을 부르며 인사합니다. 교실에서는 “같이 하자”는 말이 가장 자주 들립니다. 4월에도 서로를 궁금해하는 교실이 되도록 돕겠습니다.', L, y + 2.5, A, 10.5, { color: ink, lh: 1.7 });
  // 사진 자리: 사진을 넣기 전에는 봄 언덕 그림
  put(s, 'rect', B, 62, A, 66, '#f3dfb8'); put(s, 'circle', B + 54, 68, 19, 19, '#e2703a');
  put(s, 'hill', B, 92, A, 36, '#8fa98a'); put(s, 'rect', B, 117, A, 11, '#4f7358');
  put(s, 'school', B + 10, 90, 34, 29, '#33425c'); put(s, 'tree', B + 62, 97, 15, 22, '#2f5440'); put(s, 'tree', B + 51, 103, 11, 16, '#3c6a4f');
  s.text('봄을 찾으러 나간 날, 학교 뒤 언덕에서', B, 129.5, A, 9.5, { color: soft });
  // 아랫단: 왼쪽은 이달의 이야기, 오른쪽은 다음 달 일정과 알림
  const rule = (x, at, w, k = 1) => s.table([['']], x, at, w, { cols: [1], row: 2, pt: 3, line: 0.16, lc: ink, looks: { '0:0': { bl: 0, br: 0, bb: 0, bt: k } } });
  rule(L, 146, A, 5); rule(B, 146, A, 5);
  s.text('이달의 이야기', L, 148.5, A, 11, { bold: true, color: rust });
  y = 157;
  for (const [rows, head, body] of [[3, '강낭콩이 싹을 틔웠어요', '교실 창가에 심은 강낭콩 스무 알에서 열여덟 알이 싹을 틔웠습니다. 날마다 자로 키를 재고 잎의 수를 세어 관찰 일지에 적습니다.'], [3, '학급 임원을 뽑았어요', '3월 10일 선거에서 회장 강하늘, 부회장 문가온이 뽑혔습니다. 두 사람은 친구의 말을 먼저 듣는 임원이 되겠다고 했습니다.'], [3, '도서관에서 길을 찾았어요', '책등의 번호를 읽고 서가에서 책을 찾는 법을 배웠습니다. 저마다 읽고 싶은 첫 책을 빌려 와 아침마다 십 분씩 읽습니다.']]) {
    y = say(s, 'song-myung', head, L, y, A, 16, { color: ink, lh: 1.4 });
    y = para(s, rows, body, L, y + 0.5, A, 10.5, { color: ink, lh: 1.65 }) + 9.5;
  }
  s.text('4월에 있는 일', B, 148.5, A, 11, { bold: true, color: rust });
  y = s.table([['5일(월) ~ 9일(금)', '학부모 상담 주간'], ['14일(수)', '물로켓 대회 신청 마감'], ['21일(수)', '과학의 날 행사'], ['23일(금)', '저녁에 여는 도서관'], ['30일(금)', '봄 현장체험학습']], B, 156, A, { cols: [36, 48], row: 9.8, pt: 10.5, line: 0.16, lc: '#9ba1ad', color: ink, align: 'l', looks: cells(5, 2, (r, c) => ({ bl: 0, br: 0, ...(r ? {} : { bt: 0 }), ...(c ? {} : { bold: true }) })) });
  put(s, 'rect', B, y + 7.5, A, 46, '#f5ead2');
  s.text('알림', B + 5, y + 11.5, 60, 11, { bold: true, color: rust });
  para(s, 4, '아침에 쌀쌀하니 겉옷을 챙겨 주세요.\n체험학습 신청서는 4월 7일(수)까지 내 주세요.\n물통은 날마다 씻어서 보내 주세요.\n연필과 지우개를 함께 살펴봐 주세요.', B + 5, y + 19.5, A - 10, 10.5, { color: ink, lh: 1.65 });
  rule(L, 268, 174);
  s.text('만든 사람: 3학년 2반 아이들과 담임 김온유', L, 270.5, 174, 9.5, { align: 'c', color: soft });
  return s.items;
}

// 11. 발랄한 학급 소식지(세로): 글자마다 색이 다른 제호, 기울어진 사진 두 장, 쪽지와 말풍선
function newsPop() {
  const s = sheet(), ink = '#2a1f4a', pink = '#c92562', sky = '#0f6fb0', green = '#0c7453', plum = '#6a35b8', sun = '#ffcf3a', pop = 'bagel-fat-one';
  put(s, 'rect', 0, 0, 210, 48, sun); put(s, 'circle', -18, 24, 74, 42, sun); put(s, 'circle', 40, 28, 66, 31, sun); put(s, 'circle', 96, 26, 62, 38, sun); put(s, 'circle', 148, 22, 84, 42, sun);
  s.text('온바탕초등학교', 18, 15, 60, 12, { bold: true, color: ink });
  s.text('5월호, 2027년 5월 31일 월요일', 102, 15, 90, 12, { align: 'r', bold: true, color: ink });
  say(s, pop, '톡톡 3학년 2반', 16, 21, 178, 66, { align: 'c', color: ink, lh: 1.2 });
  s.items.at(-1).runs = [pink, sky, '', '#c8420d', plum, green, '', pink, sky].flatMap((c, i) => (c ? [{ s: i, e: i + 1, c }] : []));
  // 사진 자리 둘: 흰 틀 안에 그림을 깔아 두었다. 틀의 가운데를 축으로 안의 것까지 함께 기울인다
  const photo = (x, y, w, h, rot, words, draw) => {
    const turn = (rot * Math.PI) / 180, from = s.items.length;
    put(s, 'rect', x, y, w, h, '#ffffff', { line: 0.4, lc: '#b9b3c9' }); draw(x + 4, y + 4, w - 8, h - 17);
    s.text(words, x + 4, y + h - 11, w - 8, 10.5, { align: 'c', bold: true, color: ink });
    for (const it of s.items.slice(from)) {
      const dx = it.x / 100 * s.W - x - w / 2, dy = it.y / 100 * s.H - y - h / 2;
      Object.assign(it, { rot, x: (x + w / 2 + dx * Math.cos(turn) - dy * Math.sin(turn)) / s.W * 100, y: (y + h / 2 + dx * Math.sin(turn) + dy * Math.cos(turn)) / s.H * 100 });
    }
  };
  photo(17, 70, 84, 69, -3, '이어달리기 마지막 바퀴', (x, y, w, h) => { put(s, 'rect', x, y, w, h, '#bfe3f7'); put(s, 'rect', x, y + h - 13, w, 13, '#e39a5c'); pic(s, 'fe:person-running', x + 8, y + 12, 32, { fx: true }); pic(s, 'fe:triangular-flag', x + 49, y + 15, 24); });
  let y = say(s, pop, '운동회에서\n한마음이 됐어요', 110, 72, 84, 27, { color: pink, lh: 1.22 });
  para(s, 5, '5월 14일 금요일, 운동장에 우리 반 응원 소리가 가득했어요. 이어달리기에서 친구가 넘어지자 모두 멈추어 기다렸고, 손을 잡고 함께 결승선에 들어왔어요. 그날 가장 큰 박수를 받았답니다.', 110, y + 3, 80, 12.5, { color: ink, lh: 1.65 });
  put(s, 'rect', 15, 147, 105, 57, '#d5f2e3', { r: 22 });
  y = say(s, pop, '상추가 이만큼 자랐어요', 21, 151, 92, 21, { color: green, lh: 1.3 });
  para(s, 5, '4월에 심은 상추가 손바닥보다 커졌어요. 한 사람이 세 장씩 뜯어 깨끗이 씻고, 급식 시간에 쌈을 싸서 먹었어요. 쌈을 처음 먹어 본 친구도 맛있다고 했어요. 물은 화분 당번이 아침마다 주고 있어요. 다음은 방울토마토 차례예요.', 21, y + 2.5, 90, 12, { color: ink, lh: 1.6 });
  photo(119, 142, 74, 64, 3, '텃밭에서 보낸 아침', (x, y, w, h) => { put(s, 'rect', x, y, w, h, '#d3ecb0'); put(s, 'rect', x, y + h - 12, w, 12, '#8a5a36'); pic(s, 'fe:herb', x + 7, y + 11, 27); pic(s, 'fe:potted-plant', x + 37, y + 12, 25); });
  put(s, 'pill', 18, 211, 42, 9, sky);
  s.text('6월에 있는 일', 18, 212, 42, 12, { align: 'c', bold: true, color: '#ffffff' });
  s.table([['6일(일)', '현충일'], ['11일(금)', '급식 의견 회신서 내는 날'], ['16일(수)', '생일 축하 밥상'], ['18일(금)', '자전거 안전 교육'], ['25일(금)', '물놀이 안전 교육']], 18, 223, 84, { cols: [26, 58], row: 10.4, pt: 11.5, lc: '#9cc3de', color: ink, align: 'l', looks: cells(5, 2, (r, c) => ({ bl: 0, br: 0, ...(r ? {} : { bt: 0 }), ...(c ? {} : { bold: true, color: sky }) })) });
  put(s, 'rect', 109, 211, 83, 25, '#ffe1ea', { r: 30 }); pic(s, 'fe:birthday-cake', 112, 213.5, 19);
  s.text('6월에 태어났어요', 134, 214, 56, 12, { bold: true, color: pink });
  s.text('11일 문가온, 30일 이도현', 134, 222.5, 56, 11.5, { color: ink });
  put(s, 'bubble', 109, 240, 83, 40, '#eee6fb');
  s.text('초성 퀴즈', 115, 243.5, 34, 12, { bold: true, color: plum });
  say(s, pop, 'ㅂㅇㅌㅁㅌ', 115, 250, 71, 27, { align: 'c', color: plum, lh: 1.2 });
  s.text('우리 반 텃밭에서 자라고 있어요.', 115, 262, 71, 10.5, { align: 'c', color: ink });
  return s.items;
}

// 12. 형성평가지(세로): 큰 번호와 답 칸, 점수 동그라미
function unitQuiz() {
  const s = sheet(), ink = '#17181c', hot = '#cf3a17', lc = '#9a9da6', soft = '#f5f3ef';
  put(s, 'rect', 18, 15.5, 31, 9.5, ink); s.text('형성평가', 18, 16.6, 31, 13, { align: 'c', bold: true, color: '#ffffff' });
  s.text('3학년 1학기 수학, 1단원', 53, 17.2, 80, 12, { bold: true, color: ink });
  say(s, 'paperlogy', '덧셈과 뺄셈', 17.5, 27, 120, 50, { color: ink, lh: 1.25 });
  put(s, 'circle', 151, 14, 41, 41, '#ffffff', { hollow: true, line: 0.7, lc: hot });
  s.text('점수', 156, 18.5, 31, 11, { align: 'c', bold: true, color: hot }); s.text('100점', 156, 44, 31, 10, { align: 'c', color: ink });
  s.table([['학년 반 번호', '      학년      반      번', '학생 이름', '', '날짜', '    월     일']], 18, 59, 174, { cols: [28, 51, 22, 34, 13, 26], row: 10.5, pt: 10.5, lc, color: ink, looks: cells(1, 6, (_, c) => ({ bt: 5, ...(c % 2 ? {} : { bold: true, bgc: soft }) })) });
  const ask = ['계산해 보세요.\n\n(1)  347 + 215                         (2)  623 - 158', '빈칸에 알맞은 수를 써 보세요.\n\n4□7 + 258 = 695', '계산한 값이 더 큰 식의 기호를 써 보세요.\n\n㉠  712 - 345                         ㉡  850 - 496', '도서관에 동화책이 386권, 과학책이 257권 있습니다.\n모두 몇 권인지 식을 쓰고 답을 구해 보세요.\n\n식', '민재는 503 - 267을 346이라고 계산했습니다.\n잘못 계산한 까닭을 쓰고, 바르게 계산해 보세요.\n\n까닭'];
  const unit = ['(1)\n\n(2)', '', '', '권', ''];
  s.table([['', '문제마다 20점입니다. 풀이를 빈 곳에 써 보세요.', '답'], ...ask.map((q, i) => [String(i + 1), q, unit[i]])], 18, 74, 174, { cols: [17, 117, 40], rows: [8.5, 31, 27, 27, 35, 39.5], pt: 12, lc, color: ink, align: 'l', valign: 'top',
    looks: cells(6, 3, (r, c) => ({ br: 0, bl: c === 2 ? 1 : 0, bb: 5, bt: r ? 1 : 0, ...(c === 2 ? { bgc: soft } : {}), ...(r === 0 ? { valign: 'middle', z: 0.84, ...(c === 2 ? { align: 'c', bold: true, z: 1 } : {}) } : c === 0 ? { bold: true, z: 2.1, color: hot } : c === 2 && r === 4 ? { align: 'r', valign: 'bottom' } : {}) })) });
  s.table([['스스로 살펴보기', '', '', ''], ['세 자리 수의 덧셈을 할 수 있어요.', '', '', ''], ['받아내림이 있는 뺄셈을 할 수 있어요.', '', '', ''], ['계산한 까닭을 말로 설명할 수 있어요.', '', '', '']], 18, 247, 174, { cols: [93, 27, 27, 27], rows: [11, 8, 8, 8], pt: 11, lc, color: ink, align: 'l', looks: cells(4, 4, (r, c) => ({ bl: c ? 1 : 0, br: 0, ...(r ? {} : { bt: 0, bold: true, ...(c ? {} : { color: hot, z: 1.1 }) }) })) });
  [['beaming-face-with-smiling-eyes', 120], ['slightly-smiling-face', 147], ['thinking-face', 174]].forEach(([id, x]) => pic(s, `fe:${id}`, x, 247.7, 9));
  return s.items;
}

// 13. 학생 기초 조사표(세로): 꼭 필요한 것만 묻고, 건강 정보의 동의는 따로 받는다
function studentInfo() {
  const s = sheet(), ink = '#2f3d1f', moss = '#55702c', tint = '#eaf0dc', soft = '#f7f9f0', lc = '#a3b184';
  say(s, 'hahmlet', '학생 기초 조사표', 18, 14.5, 122, 38, { bold: true, color: moss, lh: 1.35 });
  s.text('아이를 잘 알고 돕기 위해 꼭 필요한 것만 여쭙니다.\n3월 5일(금)까지 담임 선생님께 보내 주세요.', 18, 36, 118, 11, { color: ink, lh: 1.6 });
  // 이름표: 명단으로 학생마다 한 장씩 만들 때 이름이 들어갈 자리
  put(s, 'rect', 142, 15, 50, 34, tint, { r: 18, line: 0.4, lc: moss }); pic(s, 'fe:seedling', 176, 11, 15);
  s.text('3학년 2반', 147, 18.5, 30, 12, { bold: true, color: moss });
  s.text('12번', 147, 40, 40, 12, { color: ink });
  s.text('김나래', 147, 26, 40, 24, { bold: true, color: ink, lh: 1.4 });
  const head = { bold: true, bgc: tint, align: 'c' }, side = { bold: true, bgc: moss, color: '#ffffff', align: 'c', z: 1.05 };
  let y = s.table([
    ['급할 때\n연락할 분', '보호자 이름', '', '아이와의 관계', '전화번호'], ['', '', '', '', ''], ['', '', '', '', ''],
    ['건강', '알레르기', '□ 없음    □ 있음 (음식이나 약 이름:                                      )', '', ''], ['', '살펴야 할 병', '', '', ''], ['', '조심할 활동', '', '', ''],
    ['학교를\n마친 뒤', '□ 혼자 집으로    □ 보호자와 함께    □ 돌봄 교실    □ 방과후학교    □ 학원 차', '', '', ''], ['', '요일마다 다르면 적어 주세요:', '', '', ''],
    ['아이가\n적어요', '내가 좋아하는 것', '', '', ''], ['', '내가 잘하는 것', '', '', ''], ['', '걱정되는 것', '', '', ''],
    ['보호자가\n적어요', '아이에 대해 알아 두면 좋은 점, 담임 선생님께 바라는 점', '', '', '']],
  18, 56, 174, { cols: [26, 33, 31, 34, 50], rows: [9, 11, 11, 11, 11, 11, 11.5, 11, 11.5, 11.5, 11.5, 27], pt: 11, lc, color: ink, align: 'l',
    looks: { ...Object.fromEntries([[0, 3], [3, 3], [6, 2], [8, 3], [11, 1]].map(([r, n]) => [`${r}:0`, { ...side, ...(n > 1 ? { rs: n } : {}) }])), '0:1': { ...head, cs: 2 }, '0:3': head, '0:4': head, '1:1': { cs: 2 }, '2:1': { cs: 2 },
      ...Object.fromEntries([3, 4, 5, 8, 9, 10].flatMap((r) => [[`${r}:1`, head], [`${r}:2`, { cs: 3 }]])), '6:1': { cs: 4 }, '7:1': { cs: 4 }, '11:1': { cs: 4, valign: 'top' } } });
  y = s.text('개인정보를 이렇게 다룹니다', 18, y + 5, 100, 13, { bold: true, color: moss });
  y = s.table([['모으는 것', '쓰는 곳', '없애는 때', '동의'], ['보호자 이름, 관계, 전화번호,\n학교를 마친 뒤 가는 곳,\n아이와 보호자가 적은 내용', '비상 연락, 학급 운영', '2028년 2월 29일', '□ 동의합니다\n□ 동의하지 않습니다'], ['알레르기, 병, 조심할 활동\n(건강에 관한 민감한 정보)', '급식, 수업, 응급 상황', '2028년 2월 29일', '□ 동의합니다\n□ 동의하지 않습니다']],
    18, y + 1.5, 174, { cols: [56, 43, 33, 42], rows: [8, 17, 13], pt: 10, lc, color: ink, align: 'l', looks: cells(3, 4, (r) => (r ? { bgc: soft } : { ...head })) });
  y = s.text('동의하지 않으셔도 됩니다. 그때는 급한 일을 바로 알리거나 급식을 살피기 어려울 수 있습니다.\n보호자의 직업과 학력, 집안 형편은 여쭙지 않습니다. 적어 주신 내용은 위의 쓰는 곳에만 씁니다.', 18, y + 2.5, 174, 10, { color: ink, lh: 1.55 });
  s.text('2027년 3월       일        보호자                                (서명)', 18, y + 4, 174, 12, { align: 'r', bold: true, color: ink });
  return s.items;
}

const A4L = { ratio: '297:210', group: GROUP }, A4P = { group: GROUP };
export const CLASSROOM_DOCS = [
  doc('seat-rows', '두 명씩 앉는 자리표', seatRows, { ...A4L, tags: ['자리표', '자리 배치', '좌석', '분단', '짝', '학기 초', '새 학기', '교실'] }),
  doc('seat-groups', '모둠 자리표', seatGroups, { ...A4L, tags: ['자리표', '자리 배치', '좌석', '모둠', '조', '학기 초', '새 학기', '교실'] }),
  doc('role-list', '표로 보는 1인 1역', roleList, { ...A4P, tags: ['1인1역', '일인일역', '역할', '도우미', '봉사', '학기 초', '게시판'] }),
  doc('role-cards', '그림으로 보는 1인 1역', roleCards, { ...A4L, tags: ['1인1역', '일인일역', '역할', '도우미', '그림', '저학년', '게시판'] }),
  doc('birthday-cake', '생일 케이크판', birthdayCake, { ...A4P, tags: ['생일', '생일판', '생일 달력', '축하', '환경 구성', '게시판'] }),
  doc('birthday-seasons', '계절 생일판', birthdaySeasons, { ...A4L, tags: ['생일', '생일판', '생일 달력', '계절', '열두 달', '환경 구성', '게시판'] }),
  doc('month-plan', '월중행사 달력', monthPlan, { ...A4L, tags: ['월중행사', '달력', '3월', '일정', '계획', '학사 일정', '캘린더'] }),
  doc('promise', '우리 반 약속', promise, { ...A4P, tags: ['학급 규칙', '약속', '학급 회의', '서명', '게시판', '학기 초'] }),
  doc('duty', '급식과 청소 당번표', duty, { ...A4P, tags: ['당번', '급식 당번', '청소 당번', '주번', '배식', '게시판'] }),
  doc('news-paper', '신문 같은 학급 소식지', newsPaper, { ...A4P, tags: ['학급 신문', '소식지', '뉴스레터', '학급 통신', '알림'] }),
  doc('news-pop', '발랄한 학급 소식지', newsPop, { ...A4P, tags: ['학급 신문', '소식지', '뉴스레터', '학급 통신', '알림', '사진'] }),
  doc('unit-quiz', '형성평가지', unitQuiz, { ...A4P, tags: ['형성평가', '단원 평가', '시험지', '쪽지 시험', '문제', '채점', '수학'] }),
  doc('student-info', '학생 기초 조사표', studentInfo, { ...A4P, tags: ['기초 조사', '가정환경 조사', '학기 초', '첫날', '비상 연락망', '개인정보', '동의서'] }),
];
