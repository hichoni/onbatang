// 학교 문서: 학습지. 자리와 크기는 mm, 글자는 pt(doc-sheet.js). 답 쓰는 줄과 칸 공책, 모눈은 모두 표 조각이라 줄과 칸을 더하며 고친다.
import { sheet, doc, M, WIDE } from '../doc-sheet.js';

const BATANG = 'gowun-batang', ROUND = 'jua', SOFT = '#4a5565';

/** 도형 하나를 mm 로 놓는다. line 도 mm */
const put = (s, shape, x, y, w, h, color, { line, ...more } = {}) => s.items.push({ t: 'shape', shape, x: (x + w / 2) / s.W * 100, y: (y + h / 2) / s.H * 100, w: w / s.W * 100, h: h / s.W * 100, color, ...(line ? { line: line / s.W * 100, lc: color } : {}), ...more });
/** 속이 빈 테두리 도형 */
const ring = (s, shape, x, y, w, h, color, line = 0.5, more = {}) => put(s, shape, x, y, w, h, color, { hollow: true, line, ...more });
/** 두 점을 잇는 굵은 선 */
const link = (s, x1, y1, x2, y2, color, thick) => {
  const long = Math.hypot(x2 - x1, y2 - y1);
  put(s, 'rect', (x1 + x2 - long) / 2, (y1 + y2 - thick) / 2, long, thick, color, { rot: Math.round(Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI) });
};
/** 제목: 문서에서 가장 큰 글. font 를 주면 그 글꼴로 */
const title = (s, value, x, y, w, pt, color, { align = 'l', font } = {}) => {
  const end = s.text(value, x, y, w, pt, { bold: true, title: true, align, color, lh: 1.25 });
  if (font) s.items.at(-1).font = font;
  return end;
};
/** 글 쓰는 줄: 아래 선만 있는 표 */
const lines = (s, n, x, y, w, gap, lc) => s.table(Array.from({ length: n }, () => ['']), x, y, w, { cols: [1], row: gap, lc, looks: Object.fromEntries(Array.from({ length: n }, (_, r) => [`${r}:0`, { bl: 0, br: 0, ...(r ? {} : { bt: 0 }) }])) });
/** 학년 반 번호 이름 칸. more 는 뒤에 붙는 [제목, 내용, 제목 너비, 내용 너비] */
const who = (s, x, y, w, tint, lc, { h = 10, more = [] } = {}) => {
  const cells = ['학년 반 번호', '학년      반      번', '이름', ''], cols = more.length ? [27, 50, 16, 44] : w < WIDE ? [30, 44, 16, 40] : [31, 69, 20, 54];
  for (const [head, value, a, b] of more) { cells.push(head, value); cols.push(a, b); }
  return s.table([cells], x, y, w, { cols, row: h, pt: 10.5, lc, looks: Object.fromEntries(cells.map((_, c) => [`0:${c}`, c % 2 ? {} : { bold: true, bgc: tint }])) });
};
/** 줄마다 같은 꾸밈 */
const each = (from, to, make) => Object.fromEntries(Array.from({ length: to - from + 1 }, (_, i) => make(from + i)).flat());

// 1. 기본 학습지: 왼쪽 색 기둥이 있는 넓은 머리, 번호 칸이 있는 문제 줄
function basic() {
  const s = sheet(), ink = '#0f5257', tint = '#e2f1ef', lc = '#5f8f92';
  s.bar(0, 0, 210, 41, tint); s.bar(0, 0, 11, 41, ink);
  s.text('4학년 사회  1단원 지도로 만나는 우리 지역', M, 9.5, 120, 10.5, { bold: true, color: ink });
  title(s, '지도에 담긴 약속', M, 17, 125, 32, ink);
  put(s, 'map', 153, 12, 34, 25, '#3b8f8a'); put(s, 'pin', 177, 4, 12, 15.6, '#d9622b');
  who(s, M, 47, WIDE, tint, lc, { more: [['날짜', '월     일', 16, 27]] });
  s.table([['학습 목표', '지도에 쓰는 약속을 알고, 방위와 기호를 써서 길을 나타낼 수 있다.']], M, 61, WIDE, { cols: [27, 147], row: 11, pt: 11, lc, align: 'l', looks: { '0:0': { bold: true, align: 'c', color: '#ffffff', bgc: ink } } });
  const ask = (n, value, y) => s.table([[String(n), value]], M, y, WIDE, { cols: [8, 166], row: 8, pt: 11.5, line: 0, looks: { '0:0': { bold: true, color: '#ffffff', bgc: ink }, '0:1': { bold: true, align: 'l' } } }) + 2.5;
  let y = ask(1, '설명에 알맞은 낱말을 골라 쓰세요.  [ 기호, 방위, 축척, 등고선 ]', 79);
  s.table([['동서남북의 방향을 알려 주는 것', '', '높이가 같은 곳을 이은 선', ''], ['산이나 건물을 간단히 나타낸 표시', '', '실제 거리를 줄인 정도', '']], M, y, WIDE, { cols: [60, 27, 60, 27], row: 11, pt: 10.5, lc, align: 'l', looks: each(0, 1, (r) => [[`${r}:0`, { bgc: '#f3f9f8' }], [`${r}:2`, { bgc: '#f3f9f8' }]]) });
  y = ask(2, '방위표가 없는 지도에서 위쪽은 어느 방위인가요?   (            )쪽', 117);
  y = ask(3, '학교에서 우리 집까지 가는 길을 기호를 써서 그려 보세요.', 131);
  s.table(Array.from({ length: 10 }, () => Array(16).fill('')), M, y, 120, { cols: Array(16).fill(1), row: 7.5, lc: '#b9d3d2' });
  s.table([['기호', '뜻'], ['', '학교'], ['', '우리 집'], ['', '신호등'], ['', ''], ['', '']], 144, y, 48, { cols: [1, 1.2], rows: [8, 9, 9, 9, 9, 9], pt: 10.5, hr: true, hbg: tint, lc });
  // 방위표: 선이 없는 표와 양쪽 화살표 두 개
  s.table([['', '북', ''], ['서', '', '동'], ['', '남', '']], 156.5, y + 54.5, 23, { cols: [1, 1.3, 1], rows: [7, 8, 7], pt: 9.5, line: 0, looks: { '0:1': { bold: true, color: ink } } });
  for (const rot of [0, 90]) put(s, 'both', 163, y + 63.5, 10, 4, ink, { rot });
  y = ask(4, '지도에 방위와 기호가 없다면 어떤 점이 불편할지 두 문장으로 쓰세요.', y + 82);
  lines(s, 4, M, y - 3, WIDE, 11, lc);
  return s.items;
}

// 2. 독서 기록장: 바탕체 제목과 펼친 책, 그림 칸과 줄 칸
function reading() {
  const s = sheet(), ink = '#6b2f45', tint = '#f7e9ec', lc = '#a97b88';
  s.frame(9, 9, 192, 279, 0.5, '#d9b7c0');
  put(s, 'openbook', 90, 14, 30, 20, ink);
  title(s, '나의 독서 기록장', 35, 36, 140, 32, ink, { align: 'c', font: BATANG });
  put(s, 'spark', 38, 38, 11, 11, '#e0a63a'); put(s, 'spark', 161, 38, 11, 11, '#e0a63a');
  who(s, M, 56, WIDE, tint, lc);
  let y = s.table([['책 이름', '', '지은이', ''], ['읽은 날', '2027년      월      일', '읽은 쪽', '        쪽  ~        쪽']], M, 69, WIDE, { cols: [31, 69, 20, 54], row: 11, pt: 10.5, lc, looks: { ...each(0, 1, (r) => [[`${r}:0`, { bold: true, bgc: tint }], [`${r}:2`, { bold: true, bgc: tint }]]) } });
  s.text('기억에 남는 장면', M, y + 6, 84, 12.5, { bold: true, color: ink });
  s.text('간추린 줄거리', 110, y + 6, 82, 12.5, { bold: true, color: ink });
  y += 14.5;
  ring(s, 'rect', M, y, 84, 75, lc, 0.5, { r: 8 });
  lines(s, 7, 110, y - 2, 82, 11, lc);
  y = s.text('나의 생각과 느낌', M, y + 81, 84, 12.5, { bold: true, color: ink });
  lines(s, 4, M, y, WIDE, 11, lc);
  y += 48;
  ring(s, 'bubble', M - 2, y, 116, 37, ink, 0.6);
  s.text('주인공에게 한마디', M + 6, y + 3, 60, 10.5, { bold: true, color: ink });
  s.text('내가 주는 별점', 138, y + 4, 54, 11.5, { bold: true, align: 'c', color: ink });
  for (let i = 0; i < 5; i++) ring(s, 'star', 138 + i * 11, y + 13, 10, 10, '#b98217', 0.5);
  s.text('별을 색칠해요', 138, y + 25, 54, 9.5, { align: 'c', color: SOFT });
  return s.items;
}

// 3. 과학 실험 보고서: 왼쪽 단계 기둥으로 이어지는 한 장
function science() {
  const s = sheet(), ink = '#23591f', tint = '#e7f3e1', lc = '#7da075';
  put(s, 'rect', 12, 11, 186, 35, '#d9ecd0', { r: 22 });
  put(s, 'circle', 155, 6, 37, 37, '#ffffff', { line: 0.9, lc: ink }); put(s, 'sprout', 163, 12, 21, 21, '#4c9a3f'); put(s, 'magnifier', 176, 27, 18, 18, '#d98a12');
  s.text('실험 관찰 보고서', M + 3, 14.5, 90, 11.5, { bold: true, color: '#3d6b36' });
  title(s, '강낭콩 싹이 트려면', M + 3, 20.5, 130, 31, ink);
  s.text('물이 있을 때와 없을 때를 비교해 관찰해요.', M + 3, 35.5, 130, 11, { color: '#2d4a29' });
  who(s, M, 53, WIDE, tint, lc, { more: [['모둠', '', 16, 21]] });
  const step = { bold: true, color: ink, bgc: '#cfe6c4', z: 1.08 };
  let y = s.table([['예상', '나는 물을 (준, 주지 않은) 컵의 강낭콩에서 싹이 틀 것이라고 생각한다.\n왜냐하면'], ['준비물', '강낭콩 10개, 투명 컵 2개, 탈지면, 물, 스포이트, 이름표']], M, 68, WIDE, { cols: [27, 147], rows: [27, 11], pt: 11, lc, align: 'l', looks: { '0:0': { ...step, align: 'c' }, '1:0': { ...step, align: 'c' }, '0:1': { valign: 'top' } } });
  y = s.table([['방법', '① 컵 두 개에 탈지면을 깔고 강낭콩을 5개씩 올린다.\n② 한 컵에만 탈지면이 촉촉하게 젖을 만큼 물을 준다.\n③ 두 컵을 같은 자리에 두고 일주일 동안 관찰한다.', '', ''], ['', '다르게 할 것', '물', ''], ['', '같게 할 것', '온도, 빛, 강낭콩의 수, 컵의 크기', '']], M, y + 4, WIDE, { cols: [27, 33, 80, 34], rows: [25, 9, 9], pt: 11, lc, align: 'l', looks: { '0:0': { ...step, align: 'c', rs: 3 }, '0:1': { cs: 3 }, '1:1': { bold: true, bgc: tint, align: 'c' }, '2:1': { bold: true, bgc: tint, align: 'c' }, '1:2': { cs: 2 }, '2:2': { cs: 2 } } });
  const days = ['4월 7일(수)', '4월 9일(금)', '4월 12일(월)', '4월 14일(수)'];
  y = s.table([['결과', '날짜', ...days], ['', '물을 준 컵', '', '', '', ''], ['', '싹이 튼 수', ...days.map(() => '개')], ['', '물을 주지\n않은 컵', '', '', '', ''], ['', '싹이 튼 수', ...days.map(() => '개')]], M, y + 4, WIDE, { cols: [27, 27, 30, 30, 30, 30], rows: [9, 26, 9, 26, 9], pt: 10.5, lc, looks: { '0:0': { ...step, rs: 5 }, ...each(1, 5, (c) => [[`0:${c}`, { bold: true, bgc: tint }]]), ...each(1, 4, (r) => [[`${r}:1`, { bold: r % 2 === 1, bgc: r % 2 ? '#ffffff' : '#f4f9f1' }]]), ...each(2, 5, (c) => [[`2:${c}`, { align: 'r', bgc: '#f4f9f1' }], [`4:${c}`, { align: 'r', bgc: '#f4f9f1' }]]) } });
  s.table([['알게 된 점', '강낭콩에서 싹이 트려면'], ['더 궁금한 점', '']], M, y + 4, WIDE, { cols: [27, 147], rows: [25, 16], pt: 11, lc, align: 'l', valign: 'top', looks: { '0:0': { ...step, align: 'c', valign: 'middle' }, '1:0': { ...step, align: 'c', valign: 'middle' } } });
  return s.items;
}

// 4. 수학 문제 풀이: 두 단으로 나눈 문제 칸과 셈 기호 타일
function math() {
  const s = sheet(), ink = '#1f3f8f', tint = '#e8eefb', lc = '#7f93c4';
  title(s, '곱셈과 나눗셈', M, 16, 110, 36, ink);
  s.text('3학년 2학기 수학  풀이를 쓰고 답을 적어요.', M, 33, 110, 11, { color: SOFT });
  const tiles = [['×', '#1f3f8f'], ['÷', '#c4472b'], ['+', '#19764f'], ['=', '#7a4a00']];
  tiles.forEach(([mark, color], i) => { put(s, 'rect', 127.9 + i * 16.3, i % 2 ? 22 : 17, 15.2, 15.2, color, { r: 24 }); s.text(mark, 127.9 + i * 16.3, (i % 2 ? 22 : 17) + 2.5, 15.2, 22, { align: 'c', bold: true, color: '#ffffff', lh: 1.3 }); });
  who(s, M, 44, WIDE, tint, lc, { more: [['맞은 수', '/ 8', 18, 19]] });
  const asks = ['1.  24 × 13 =', '2.  36 × 25 =', '3.  84 ÷ 4 =', '4.  75 ÷ 6 =          …', '5.  빈칸에 알맞은 수를 쓰세요.\n     (          ) × 7 = 91', '6.  사과 96개를 한 상자에 8개씩\n     담으면 모두 몇 상자일까요?', '7.  연필 한 묶음은 12자루입니다.\n     15묶음은 모두 몇 자루일까요?', '8.  색종이 130장을 9명이 똑같이 나누면\n     한 명이 몇 장씩 갖고 몇 장이 남을까요?'];
  const units = ['', '', '', '', '', '상자', '자루', ''], rows = [], looks = {};
  for (let r = 0; r < 4; r++) {
    const a = r * 2, b = a + 1, at = r * 3;
    rows.push([asks[a], '', asks[b], ''], ['', '', '', ''], ['답', units[a], '답', b === 7 ? '장씩,          장' : units[b]]);
    for (const c of [0, 2]) Object.assign(looks, { [`${at}:${c}`]: { cs: 2, align: 'l', bold: true, bgc: tint }, [`${at + 1}:${c}`]: { cs: 2, bt: 0 }, [`${at + 2}:${c}`]: { bold: true, bt: 0.6 }, [`${at + 2}:${c + 1}`]: { align: 'r', bt: 0.6, bl: 0 } });
  }
  const y = s.table(rows, M, 58, WIDE, { cols: [14, 73, 14, 73], rows: [11, 30, 11, 11, 30, 11, 15, 27, 11, 15, 27, 11], pt: 11.5, lc, looks });
  // 답은 종이를 거꾸로 돌려야 읽힌다
  s.text('정답  1. 312   2. 900   3. 21   4. 12 … 3   5. 13   6. 12상자   7. 180자루   8. 14장씩, 4장', M, y + 5, WIDE, 9.5, { align: 'c', color: SOFT });
  s.items.at(-1).rot = 180;
  return s.items;
}

// 5. 생각 그물(A4 가로): 가운데에서 여섯 갈래로 뻗는 동그라미
function mindmap() {
  const s = sheet(true), ink = '#3c2a6e';
  title(s, '생각 그물로 떠올리기', 18, 12, 120, 30, ink, { font: ROUND });
  s.text('가운데 낱말에서 떠오르는 것을 갈래마다 쓰거나 그려요.', 18, 26, 120, 11, { color: SOFT });
  who(s, 149, 15, 130, '#ece7f7', '#9b8cc4', { h: 11 });
  const cx = 148.5, cy = 101, W = 74, H = 42;
  const parts = [['보이는 것', 18, 45, '#2f7d3b'], ['들리는 것', 111.5, 34, '#b3541e'], ['냄새와 맛', 205, 45, '#b02a5b'], ['하고 싶은 놀이', 18, 116, '#1c6a9c'], ['입는 옷', 111.5, 127, '#7a4fb5'], ['내 마음', 205, 116, '#8a6a00']];
  for (const [, x, y, color] of parts) link(s, cx, cy, x + W / 2, y + H / 2, color, 1.3);
  for (const [name, x, y, color] of parts) {
    put(s, 'circle', x, y, W, H, '#ffffff', { line: 0.8, lc: color });
    put(s, 'pill', x + W / 2 - 19, y - 3.5, 38, 9, color);
    s.text(name, x + W / 2 - 19, y - 2.4, 38, 12, { align: 'c', bold: true, color: '#ffffff', lh: 1.6 });
  }
  put(s, 'sun', 46.5, 93.5, 17, 17, '#f0b429'); put(s, 'sprout', 234, 93.5, 16, 16, '#4c9a3f');
  put(s, 'circle', cx - 27, cy - 16, 54, 32, '#ffe08a', { line: 1.1, lc: ink });
  s.text('학교의 봄', cx - 26, cy - 6, 52, 23, { align: 'c', bold: true, color: ink, lh: 1.45 });
  s.table([['그물에서 고른 낱말 세 개', '', '', ''], ['낱말을 넣어 쓴 한 문장', '', '', '']], 18, 173.5, 261, { cols: [56, 68, 69, 68], rows: [10, 11], pt: 10.5, lc: '#9b8cc4', looks: { '0:0': { bold: true, bgc: '#ece7f7' }, '1:0': { bold: true, bgc: '#ece7f7' }, '1:1': { cs: 3 } } });
  return s.items;
}

// 6. 모둠 토의: 말풍선 머리와 차례 이름표
function discuss() {
  const s = sheet(), ink = '#8a3b0c', tint = '#fdebdc', lc = '#c4936f';
  put(s, 'bubble', M - 3, 12, 142, 37, tint, { fx: true }); put(s, 'person2', 158, 25, 19, 19, '#e07b2e'); put(s, 'person', 175, 21, 19, 23, '#2f7f86');
  s.text('모둠 토의 활동지', M + 5, 16, 80, 10.5, { bold: true, color: ink });
  title(s, '운동장을 어떻게 나누어 쓸까?', M + 5, 22, 128, 30, ink);
  who(s, M, 52, WIDE, tint, lc, { more: [['모둠', '', 16, 21]] });
  const head = (value, tip, y) => { put(s, 'ribbon', M, y, 46, 8.5, ink); s.text(value, M, y + 1, 46, 11.5, { align: 'c', bold: true, color: '#ffffff', lh: 1.6 }); s.text(tip, M + 50, y + 1.4, WIDE - 50, 10.5, { color: SOFT }); return y + 11.5; };
  let y = head('역할 나누기', '한 사람이 한 가지씩 맡아요.', 67);
  y = s.table([['이끔이', '기록이', '지킴이', '알림이'], ['차례를 정하고\n이야기를 이끌어요', '나온 의견을\n빠짐없이 적어요', '시간과 약속을\n살펴요', '정한 것을 반에\n발표해요'], Array(4).fill('이름')], M, y, WIDE, { cols: [1, 1, 1, 1], rows: [8.5, 14, 11], pt: 10.5, hr: true, hbg: tint, lc, looks: each(0, 3, (c) => [[`2:${c}`, { align: 'l', color: SOFT }]]) });
  y = head('의견과 까닭', '친구의 말을 끝까지 듣고 적어요.', y + 6);
  y = s.table([['이름', '의견', '그렇게 생각한 까닭'], ...Array.from({ length: 4 }, () => ['', '', ''])], M, y, WIDE, { cols: [27, 68, 79], rows: [8.5, 13, 13, 13, 13], pt: 10.5, hr: true, hbg: tint, lc });
  y = head('함께 따져 보기', '좋으면 ○, 보통이면 △, 어려우면 ×를 적어요.', y + 6);
  y = s.table([['살펴볼 의견', '모두에게 공평한가', '안전한가', '우리가 지킬 수 있는가'], ['', '', '', ''], ['', '', '', '']], M, y, WIDE, { cols: [60, 38, 32, 44], rows: [8.5, 10.5, 10.5], pt: 10.5, hr: true, hbg: tint, lc });
  y = head('모둠의 결정', '모두가 받아들일 수 있는지 다시 물어봐요.', y + 6);
  s.table([['우리 모둠은', ''], ['그 까닭은', '']], M, y, WIDE, { cols: [30, 144], row: 12.5, pt: 11.5, lc: ink, line: 0.24, looks: { '0:0': { bold: true, bgc: tint }, '1:0': { bold: true, bgc: tint } } });
  return s.items;
}

// 7. 국어 낱말 쓰기: 칸 공책 모양의 표. 칸 하나는 14.5mm 네모
function korean() {
  const s = sheet(), ink = '#7a1f2b', lc = '#c98a92', tint = '#fbecee', box = 14.5;
  s.table([['ㄵ', 'ㄶ'], ['ㄺ', 'ㄼ']], M, 14, 27, { cols: [1, 1], row: 13.5, pt: 20, lc: ink, color: ink, looks: { '0:0': { bgc: tint }, '1:1': { bgc: tint } } });
  title(s, '겹받침 낱말 쓰기', 51, 13.5, 115, 35, ink);
  s.text('2학년 국어  소리 내어 읽고 칸에 맞추어 바르게 써요.', 51, 32.5, 115, 11, { color: SOFT });
  put(s, 'pencil', 170, 15, 22, 22, '#d9822b');
  who(s, M, 46, WIDE, tint, lc);
  const words = ['앉다', '많다', '읽다', '밝다', '넓다', '짧다', '여덟', '없다', '닭장', '흙길'], looks = each(0, 5, (r) => [[`${r}:6`, { bl: 4 }]]);
  for (const c of [0, 2, 4, 6, 8, 10]) looks[`0:${c}`] = { ...looks[`0:${c}`], cs: 2, bold: true, bgc: tint, z: 0.5 };
  const rows = [['보기', '', '따라 쓰기', '', '혼자 쓰기', '', '보기', '', '따라 쓰기', '', '혼자 쓰기', '']];
  for (let r = 0; r < 5; r++) {
    rows.push([words[r * 2], words[r * 2 + 1]].flatMap((w) => [w[0], w[1], w[0], w[1], '', '']));
    for (const c of [2, 3, 8, 9]) looks[`${r + 1}:${c}`] = { color: '#8f959e' };
    for (const c of [0, 1, 6, 7]) looks[`${r + 1}:${c}`] = { ...looks[`${r + 1}:${c}`], bold: true };
  }
  let y = s.table(rows, M, 61, WIDE, { cols: Array(12).fill(1), rows: [8, ...Array(5).fill(box)], pt: 21, lc, looks });
  put(s, 'highlight', M, y + 7.5, 36, 8, '#f6cfd4');
  s.text('받아쓰기', M + 3, y + 8, 40, 13, { bold: true, color: ink });
  s.text('선생님이 불러 주는 문장을 띄어쓰기에 맞게 써요.', M + 42, y + 8.8, 130, 11, { color: SOFT });
  y = s.table(['1', '2', '3', '4', '5'].map((n) => [n, ...Array(11).fill('')]), M, y + 18, WIDE, { cols: Array(12).fill(1), row: box, pt: 13, hc: true, hbg: tint, lc });
  s.table([['다시 써 볼 낱말', '', '맞은 문장', '/ 5']], M, y + 5, WIDE, { cols: [34, 84, 28, 28], row: 11, pt: 11, lc, looks: { '0:0': { bold: true, bgc: tint }, '0:2': { bold: true, bgc: tint } } });
  put(s, 'highlight', M, y + 22.5, 36, 8, '#f6cfd4');
  s.text('문장 짓기', M + 3, y + 23, 40, 13, { bold: true, color: ink });
  s.text('위에서 낱말 하나를 골라 짧은 문장을 지어요.', M + 42, y + 23.8, 130, 11, { color: SOFT });
  lines(s, 1, M, y + 32, WIDE, 11, lc);
  return s.items;
}

// 8. 배움 돌아보기: 해가 뜬 머리와 마음 날씨, 3단계 자기 평가
function reflect() {
  const s = sheet(), ink = '#23395d', tint = '#fff3cf', lc = '#8c98ab';
  put(s, 'sun', 142, 6.4, 26, 26, '#f2b21b'); put(s, 'hill', 96, 21, 115, 24, '#cfe3d2'); put(s, 'cloud', 177, 9, 22, 12, '#c9d9ea');
  s.text('스스로 평가하기', M, 12, 80, 11, { bold: true, color: '#8a5a00' });
  title(s, '오늘의 배움 돌아보기', M, 18.5, 110, 32, ink);
  s.bar(0, 44.6, 210, 1, ink);
  who(s, M, 52, WIDE, tint, lc);
  let y = s.table([['날짜', '2027년      월      일      요일', '과목', '']], M, 62, WIDE, { cols: [31, 69, 20, 54], row: 10, pt: 10.5, lc, looks: { '0:0': { bold: true, bgc: tint }, '0:2': { bold: true, bgc: tint } } });
  y = s.table([['오늘 배운 것을 한 문장으로 쓰면', ''], ['', '']], M, y + 6, WIDE, { cols: [1, 1], rows: [9, 18], pt: 11.5, lc: ink, line: 0.24, looks: { '0:0': { cs: 2, bold: true, align: 'l', bgc: ink, color: '#ffffff' }, '1:0': { cs: 2 } } });
  s.text('나는 어디까지 왔을까요?', M, y + 7, 90, 13, { bold: true, color: ink });
  s.text('알맞은 칸의 ○를 색칠해요.', 112, y + 8, 80, 10.5, { align: 'r', color: SOFT });
  y = s.table([['살펴볼 점', '아주 잘했어요', '잘했어요', '더 연습할래요'], ...['배운 내용을 친구에게 설명해 보았다.', '모르는 것을 스스로 묻고 찾아보았다.', '친구의 의견을 귀 기울여 들었다.', '맡은 일을 끝까지 해냈다.'].map((v) => [v, '○', '○', '○'])], M, y + 15, WIDE, { cols: [81, 31, 31, 31], rows: [10, 12, 12, 12, 12], pt: 11, hr: true, hbg: tint, lc, looks: each(1, 4, (r) => [[`${r}:0`, { align: 'l' }], ...[1, 2, 3].map((c) => [`${r}:${c}`, { z: 1.7 }])]) });
  const top = y + 7;
  s.table([['새로 알게 된 것'], [''], ['아직 궁금한 것'], ['']], M, top, 108, { cols: [1], rows: [9, 25, 9, 25], pt: 11, lc, align: 'l', looks: { '0:0': { bold: true, bgc: tint }, '2:0': { bold: true, bgc: tint } } });
  s.table([['오늘 내 마음의 날씨', '', ''], ['', '', ''], ['○ 맑음', '○ 흐림', '○ 비'], ['그 까닭은', '', '']], 132, top, 60, { cols: [1, 1, 1], rows: [9, 19, 9, 31], pt: 10.5, lc, looks: { '0:0': { cs: 3, bold: true, bgc: tint }, '3:0': { cs: 3, align: 'l', valign: 'top' }, '1:1': { bl: 0 }, '1:2': { bl: 0 }, '2:0': { bt: 0 }, '2:1': { bl: 0, bt: 0 }, '2:2': { bl: 0, bt: 0 } } });
  put(s, 'sun', 135, top + 11.5, 14, 14, '#f2b21b'); put(s, 'cloud', 153.5, top + 13, 17, 10.5, '#8fa3b8'); put(s, 'drop', 176.7, top + 11.5, 10.6, 13.5, '#3f7fc0');
  s.table([['선생님의 한마디', '']], M, top + 74, WIDE, { cols: [38, 136], row: 19, pt: 11, lc, looks: { '0:0': { bold: true, bgc: tint } } });
  return s.items;
}

const g = { group: '학습지' };
export const WORKSHEET_DOCS = [
  doc('ws-basic', '기본 학습지', basic, g), doc('ws-reading', '독서 기록장', reading, g), doc('ws-science', '실험 관찰 보고서', science, g), doc('ws-math', '수학 문제 풀이', math, g),
  doc('ws-mindmap', '생각 그물', mindmap, { ...g, ratio: '297:210' }), doc('ws-discuss', '모둠 토의 활동지', discuss, g), doc('ws-korean', '국어 낱말 쓰기', korean, g), doc('ws-reflect', '배움 돌아보기', reflect, g),
];
