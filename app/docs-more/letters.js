// 학교 문서: 통신문과 안내문 일곱 가지. 자리와 크기는 mm, 글자는 pt(doc-sheet.js). 틀마다 머리 부분의 모양과 색이 다르다.
// 날짜와 요일은 2027년 달력에 맞췄고, 틀끼리도 이어진다(담임 편지의 상담 신청 마감 = 상담 주간 안내의 마감).
import { sheet, doc, M, WIDE } from '../doc-sheet.js';

const GROUP = '통신문과 안내문';
/** 꾸밈 도형: 왼쪽 위(x, y)부터 mm 로. more: r · rot · op · line · lc · hollow */
const put = (s, shape, x, y, w, h, color, more = {}) => s.items.push({ t: 'shape', shape, x: (x + w / 2) / s.W * 100, y: (y + h / 2) / s.H * 100, w: w / s.W * 100, h: h / s.W * 100, color, ...more });
/** 글꼴을 정해 쓰는 글 */
const say = (s, font, ...args) => { const y = s.text(...args); s.items.at(-1).font = font; return y; };
/** 줄마다 같은 칸 꾸밈: each([1, 2], 0, { align: 'l' }) */
const each = (rows, c, look) => Object.fromEntries(rows.map((r) => [`${r}:${c}`, look]));
/** 자르는 선 */
function cut(s, y) {
  for (const x of [M, M + 101]) put(s, 'dash', x, y + 1.6, 73, 1.3, '#a3abb5');
  return s.text('자르는 선', M + 74, y, 26, 9, { align: 'c', color: '#5b6470', lh: 1.4 });
}

// 1. 회신서가 있는 가정통신문: 급식 의견 조사. 머리에 식판 그림
function survey() {
  const s = sheet(), ink = '#1d4d3a', tint = '#e4f1e8', soft = '#f4f9f5';
  put(s, 'rect', M, 15, WIDE, 40, tint, { r: 22 });
  s.text('가정통신문 2027-24호', M + 9, 20.5, 90, 10.5, { bold: true, color: ink });
  say(s, 'jua', '급식 의견 조사', M + 9, 26.5, 104, 33, { color: ink, lh: 1.25 });
  s.text('온바탕초등학교 영양교사 이하늘, 054-000-0000', M + 9, 43.5, 104, 10, { color: '#3c5a4c' });
  put(s, 'rect', 137, 20, 47, 30, '#ffffff', { r: 24, line: 0.4, lc: '#7fae93' });
  put(s, 'rect', 140, 23, 12.5, 10, '#f6c9a8', { r: 40 }); put(s, 'rect', 154.5, 23, 12, 10, '#f5e2a0', { r: 40 }); put(s, 'rect', 168.5, 23, 12.5, 10, '#bfe0b4', { r: 40 });
  put(s, 'rect', 140, 35.5, 20, 11.5, '#dfe7e2', { r: 40 }); put(s, 'rect', 162.5, 35.5, 18.5, 11.5, '#eac7a2', { r: 40 });
  put(s, 'circle', 142, 25.6, 5, 5, '#d9693f'); put(s, 'circle', 146, 26, 4.6, 4.6, '#c4512b'); put(s, 'circle', 145.5, 36.7, 9, 9, '#ffffff'); put(s, 'leaf', 171.5, 24.5, 7, 7, '#4b9460'); put(s, 'circle', 167.5, 37, 8.5, 8.5, '#c9824a'); put(s, 'circle', 157.7, 25.2, 5.6, 5.6, '#e0a92e');
  let y = s.text('학부모님, 안녕하십니까?\n아이들이 맛있고 건강한 점심을 먹을 수 있도록 급식에 대한 의견을 듣고자 합니다.\n아이와 이야기를 나누며 아래 회신서를 적어 주시면 2학기 식단을 짤 때 반영하겠습니다.', M, 61, WIDE, 11.5, { lh: 1.65 });
  y = s.table([['내는 날', '2027년 6월 11일(금)까지'], ['내는 방법', '아래 회신서를 잘라 담임 선생님께 보내 주세요.'], ['결과 안내', '6월 25일(금)에 학교 누리집과 가정통신문으로 알려 드립니다.']],
    M, y + 5, WIDE, { cols: [30, 144], row: 10.5, pt: 11.5, hc: true, hbg: tint, align: 'l', lc: '#7fae93', looks: { ...each([0, 1, 2], 0, { align: 'c' }), '0:1': { bold: true } } });
  y = s.text('2027년 6월 1일', M, y + 6, WIDE, 11, { align: 'c' });
  y = s.text('온바탕초등학교장', M, y + 1, WIDE, 17, { align: 'c', bold: true, lh: 1.3 });
  y = cut(s, y + 6);
  y = say(s, 'jua', '급식 의견 회신서', M, y + 3, WIDE, 18, { align: 'c', color: ink, lh: 1.3 });
  y = s.table([['학년 반', '      학년      반', '학생 이름', '']], M, y + 3, WIDE, { cols: [26, 61, 26, 61], row: 10.5, pt: 11, hc: true, hbg: tint, lc: '#7fae93', looks: { '0:2': { bold: true, bgc: tint } } });
  const q = ['음식의 맛', '음식의 양', '반찬의 종류', '급식실의 깨끗함', '식단과 알레르기 안내'];
  y = s.table([['알맞은 칸에 ○표 해 주세요', '아주 좋아요', '좋아요', '보통이에요', '아쉬워요'], ...q.map((t, i) => [`${i + 1}. ${t}`, '', '', '', ''])],
    M, y + 3, WIDE, { cols: [62, 28, 28, 28, 28], row: 9, pt: 11, hr: true, hbg: tint, lc: '#7fae93', looks: { ...each([1, 2, 3, 4, 5], 0, { align: 'l' }), ...Object.fromEntries([2, 4].flatMap((r) => [0, 1, 2, 3, 4].map((c) => [`${r}:${c}`, { bgc: soft, ...(c ? {} : { align: 'l' }) }]))) } });
  y = s.table([['아이가 좋아하는 음식', ''], ['급식에 바라는 점', '']], M, y + 3, WIDE, { cols: [46, 128], rows: [10, 17], pt: 11, hc: true, hbg: tint, lc: '#7fae93' });
  s.text('2027년     월     일     보호자                         (서명)', M, y + 4, WIDE, 11, { align: 'r' });
  return s.items;
}

// 2. 학부모 상담 주간: 말풍선 두 개와 붓 밑줄, 시간표 안에 바로 적는 신청 칸
function counsel() {
  const s = sheet(), ink = '#22305e', tint = '#e7ebf8', off = '#dcdfe6', lc = '#8d99c4';
  s.text('온바탕초등학교 가정통신문, 2027년 3월 15일', M, 16, 100, 10.5, { bold: true, color: '#4d5a88' });
  put(s, 'underline', M, 37.5, 92, 5, '#ffd873');
  say(s, 'gowun-batang', '학부모 상담 주간', M, 23, 118, 35, { bold: true, color: ink, lh: 1.2 });
  s.text('2027년 4월 5일(월) ~ 4월 9일(금)', M, 45, 112, 14, { bold: true, color: ink });
  put(s, 'bubble2', 130, 15, 38, 33, '#f9dcc6'); put(s, 'person2', 140, 19.5, 18, 18, '#c56a3d');
  put(s, 'bubble', 157, 33, 35, 28, tint, { line: 0.4, lc }); put(s, 'person', 166, 35, 16.5, 16.5, '#4d5fa8');
  let y = s.text('새 학년이 시작된 지 두 주가 되어 갑니다. 아이가 학교에서 어떻게 지내는지 함께 이야기하는 자리를 엽니다.\n상담은 한 가정에 20분씩이며, 학교에 오시거나 전화로 하실 수 있습니다.', M, 62, WIDE, 11, { lh: 1.65 });
  y = s.table([['내는 날', '3월 26일(금)까지 담임 선생님께 보내 주세요.'], ['시간 확정', '3월 31일(수)에 문자로 알려 드립니다. 시간이 겹치면 먼저 연락드리겠습니다.'], ['문의', '교무실 054-000-0000 (평일 09:00 ~ 16:30)']],
    M, y + 4, WIDE, { cols: [28, 146], row: 9, pt: 10.5, hc: true, hbg: '#fdeee2', align: 'l', lc: '#dbb79c', looks: { ...each([0, 1, 2], 0, { align: 'c' }), '0:1': { bold: true } } });
  y = s.text('1. 원하는 시간 고르기', M, y + 5, 80, 14, { bold: true, color: ink, lh: 1.4 });
  y = s.text('빈칸 두 곳에 1과 2를 차례로 적어 주세요. 회색 칸은 상담을 하지 않는 시간입니다.', M, y + 0.5, WIDE, 10.5, { color: '#3f4760' });
  const shut = (...at) => Object.fromEntries(at.map((k) => [k, { bgc: off }]));
  y = s.table([['시간', '월\n4월 5일', '화\n4월 6일', '수\n4월 7일', '목\n4월 8일', '금\n4월 9일'], ...['14:50 ~ 15:10', '15:20 ~ 15:40', '15:50 ~ 16:10', '18:00 ~ 18:20', '18:30 ~ 18:50'].map((t) => [t, '', '', '', '', ''])],
    M, y + 2, WIDE, { cols: [34, 28, 28, 28, 28, 28], rows: [13, 10, 10, 10, 10, 10], pt: 10.5, hr: true, hc: true, hbg: tint, lc, looks: shut('1:3', '2:3', '3:3', '4:1', '4:2', '4:3', '4:5', '5:1', '5:2', '5:3', '5:5') });
  y = s.text('2. 신청서 적기', M, y + 6, 80, 14, { bold: true, color: ink, lh: 1.4 });
  y = s.table([['학년 반 번호', '      학년      반      번', '학생 이름', ''], ['보호자', '', '학생과의 관계', ''], ['연락처', '', '상담 방법', '□ 학교 방문    □ 전화'], ['나누고 싶은\n이야기', '□ 공부    □ 친구 관계    □ 생활 습관    □ 마음 건강    □ 그 밖에', '', ''], ['', '', '', '']],
    M, y + 2, WIDE, { cols: [28, 57, 32, 57], rows: [10.5, 10.5, 10.5, 10.5, 19], pt: 11, hc: true, hbg: tint, lc, looks: { ...each([0, 1, 2], 2, { bold: true, bgc: tint }), '3:0': { rs: 2 }, '3:1': { cs: 3 }, '4:1': { cs: 3 } } });
  s.text('2027년     월     일     보호자                         (서명)', M, y + 5, WIDE, 11, { align: 'r' });
  return s.items;
}

// 3. 학예회 안내: 위쪽 절반이 막이 오른 무대 그림이고 제목이 무대 위에 있다
function festival() {
  const s = sheet(), wine = '#8f2f3f', dark = '#5c1a28', tint = '#fbe9e4', lc = '#d3a49a';
  put(s, 'rect', 10, 10, 190, 112, '#fff3dc', { r: 8 });
  put(s, 'circle', 52, 30, 106, 88, '#ffe3a8', { op: 60 });
  put(s, 'rect', 10, 107, 190, 15, '#e8bd8c', { r: 30 }); put(s, 'rect', 10, 105, 190, 8, '#e8bd8c');
  for (const x of [10, 23, 174, 187]) put(s, 'rect', x, 11, 13, x === 10 || x === 187 ? 100 : 91, x === 10 || x === 187 ? wine : '#a94a58', { r: 40 });
  for (let i = 0; i < 9; i++) put(s, 'circle', 10 + i * 190 / 9, 13, 190 / 9, 17, i % 2 ? '#a94a58' : wine);
  put(s, 'rect', 10, 10, 190, 12, wine, { r: 30 });
  s.text('온바탕초등학교 가족을 초대합니다', 45, 35, 120, 13, { align: 'c', bold: true, color: dark });
  say(s, 'jua', '가을 학예회', 40, 42.5, 130, 56, { align: 'c', color: dark, lh: 1.2 });
  put(s, 'star', 42, 70, 9, 9, '#eeb02f', { rot: -12 }); put(s, 'star', 160, 68, 7, 7, '#eeb02f', { rot: 14 });
  put(s, 'person2', 50, 80, 28, 28, '#c0563f'); put(s, 'person', 89, 76, 32, 32, '#33658a'); put(s, 'person2', 132, 80, 28, 28, '#4f7f4a');
  let y = s.table([['날짜와 시간', '곳', '들어오는 시각'], ['10월 29일(금)\n09:30 ~ 11:50', '온바탕초등학교 강당\n(본관 옆 2층)', '09:10부터\n먼저 온 차례로 앉습니다']],
    M, 128, WIDE, { cols: [58, 58, 58], rows: [9, 20], pt: 12, hr: true, hbg: tint, lc, looks: { '1:0': { bold: true, z: 1.2 } } });
  const list = [['1', '1학년', '합창', '우리는 온바탕 친구'], ['2', '4학년', '연극', '토끼와 거북, 다시 달리다'], ['3', '3학년', '리코더 합주', '가을 들판'], ['4', '2학년', '몸짓 놀이', '동물 친구들의 잔치'], ['5', '5학년', '사물놀이', '하늘과 땅의 장단'], ['6', '6학년', '연주와 춤', '함께 걸어온 여섯 해']];
  y = s.table([['차례', '학년', '하는 것', '제목'], ...list], M, y + 6, WIDE, { cols: [18, 30, 46, 80], row: 10, pt: 11.5, hr: true, hbg: tint, lc, looks: each([1, 2, 3, 4, 5, 6], 3, { align: 'l' }) });
  put(s, 'note', M, y + 7, 15, 15, '#f2c45a'); put(s, 'check', M + 3.5, y + 10, 8, 8, dark);
  y = s.text('· 주차장이 좁으니 걸어오시거나 대중교통을 이용해 주세요.\n· 공연 중에는 휴대전화를 소리 나지 않게 바꾸고, 사진은 자리에 앉아서 찍어 주세요.\n· 다른 아이의 얼굴이 나온 사진과 영상은 인터넷에 올리지 말아 주세요.', M + 20, y + 5, WIDE - 20, 11, { lh: 1.65 });
  y = s.text('2027년 10월 15일    온바탕초등학교장', M, y + 5, WIDE, 14, { align: 'c', bold: true });
  s.text('문의: 문화예술부 박가람, 054-000-0000', M, y + 1, WIDE, 10.5, { align: 'c', color: '#5b4a45' });
  return s.items;
}

// 4. 여름방학 생활 안내: 하늘과 언덕 그림이 종이 위쪽을 채운다
function vacation() {
  const s = sheet(), ink = '#134a6b', tint = '#e1f1fa', lc = '#86b6d0';
  put(s, 'rect', 0, 0, 210, 64, '#d9eefa');
  put(s, 'sun', 160, 8, 27, 27, '#f5b52e'); put(s, 'cloud', 124, 15, 27, 15, '#ffffff'); put(s, 'cloud', 178, 27, 20, 11, '#ffffff');
  put(s, 'hill', 108, 38, 102, 26, '#7fbf83'); put(s, 'tree', 176, 36, 17, 21, '#3d8a55'); put(s, 'tree', 163, 42, 12, 15, '#4f9c62'); put(s, 'flag', 137, 31, 12, 15, '#d9603b');
  s.text('온바탕초등학교 생활안내부', M, 13, 90, 11, { bold: true, color: '#2f6484' });
  say(s, 'jua', '여름방학\n생활 안내', M, 20, 100, 40, { color: ink, lh: 1.15 });
  let y = s.table([['방학 기간', '개학하는 날', '학교에 연락할 때'], ['7월 24일(토) ~ 8월 22일(일)\n30일 동안', '8월 23일(월)\n08:50까지 교실로', '교무실 054-000-0000\n평일 09:00 ~ 16:30']],
    M, 70, WIDE, { cols: [64, 52, 58], rows: [9, 18], pt: 11.5, hr: true, hbg: tint, lc, looks: { '1:0': { bold: true }, '1:1': { bold: true } } });
  y = s.text('꼭 지킬 안전 약속', M, y + 7, 100, 15, { bold: true, color: ink, lh: 1.4 });
  const promise = [['drop', '#2f86b5', '물놀이', '어른과 함께 가고 구명조끼를 입어요.\n물에 들어가기 전에 준비 운동을 해요.'], ['sun', '#e29a1c', '더위', '한낮에는 바깥 놀이를 줄여요.\n목마르지 않아도 물을 자주 마셔요.'],
    ['person', '#55784f', '길에서', '자전거를 탈 때 안전모를 써요.\n길을 건널 때 휴대전화를 보지 않아요.'], ['shield', '#7a5ba6', '집에서', '가스와 불은 어른과 함께 써요.\n나갈 때는 누구와 어디에 가는지 알려요.']];
  promise.forEach(([icon, color, name, words], i) => {
    const x = M + (i % 2) * 89, top = y + 3 + Math.floor(i / 2) * 29;
    put(s, 'rect', x, top, 85, 26, '#f3f8fb', { r: 26, line: 0.25, lc }); put(s, icon, x + 4, top + 6.5, 13, 13, color);
    s.text(name, x + 20, top + 2.6, 62, 12.5, { bold: true, color: ink, lh: 1.4 });
    s.text(words, x + 20, top + 9.6, 64, 10, { lh: 1.6 });
  });
  y += 3 + 29 * 2 + 4;
  const top = y;
  y = s.text('개학 날 준비물', M, top, 80, 15, { bold: true, color: ink, lh: 1.4 });
  s.table([['□', '방학 동안 쓴 일기나 그림 기록장'], ['□', '읽은 책 가운데 소개하고 싶은 책 한 권'], ['□', '필통, 알림장, 색연필'], ['□', '실내화와 물통'], ['□', '2학기 교과서 (이름 쓰기)']],
    M, y + 2, 85, { cols: [11, 74], row: 10, pt: 10.5, align: 'l', lc, looks: each([0, 1, 2, 3, 4], 0, { align: 'c', bgc: tint }) });
  s.text('급할 때 전화', M + 89, top, 80, 15, { bold: true, color: ink, lh: 1.4 });
  y = s.table([['119', '불이 났거나 다쳤을 때'], ['112', '범죄나 위험한 일을 겪었을 때'], ['117', '학교폭력 신고와 상담'], ['1388', '청소년 고민 상담 (24시간)'], ['1339', '감염병이 걱정될 때']],
    M + 89, y + 2, 85, { cols: [20, 65], row: 10, pt: 10.5, align: 'l', hc: true, hbg: '#fdf0d0', lc, looks: each([0, 1, 2, 3, 4], 0, { align: 'c', z: 1.15 }) });
  y = s.text('방학 동안 꼭 해 보고 싶은 일', M, y + 6, 100, 15, { bold: true, color: ink, lh: 1.4 });
  y = s.table([['아이가 적어요', ''], ['가족이 도와요', '']], M, y + 2, WIDE, { cols: [32, 142], row: 11, pt: 10.5, hc: true, hbg: tint, lc });
  s.text('2027년 7월 23일    온바탕초등학교장', M, y + 5, WIDE, 14, { bold: true, align: 'c', lh: 1.3 });
  return s.items;
}

// 5. 한 달 식단표(A4 가로). 괄호 안의 수는 식약처 표시 기준의 알레르기 유발 식품 번호
const MENU = {
  1: '기장밥\n쇠고기미역국(5,6,16)\n닭갈비(5,6,15)\n오이무침\n배추김치(9)', 2: '보리밥\n콩나물국(5)\n두부조림(5,6)\n상추와 쌈장(5,6)\n열무김치(9)', 3: '카레라이스(2,5,6,10)\n달걀국(1,5,6)\n떡갈비(5,6,10,16)\n깍두기(9)\n방울토마토(12)', 4: '흑미밥\n감자된장국(5,6)\n고등어구이(7)\n시금치나물(5,6)\n배추김치(9)',
  7: '차조밥\n어묵국(1,5,6)\n돼지불고기(5,6,10)\n콩나물무침(5)\n배추김치(9)', 8: '현미밥\n순두부국(5,6)\n닭봉구이(5,6,15)\n무생채\n참외', 9: '비빔밥(1,5,6)\n팽이된장국(5,6)\n약고추장(5,6,16)\n열무김치(9)\n수박', 10: '기장밥\n쇠고기뭇국(5,6,16)\n오징어볶음(5,6,17)\n감자채볶음(5)\n깍두기(9)', 11: '쌀밥\n닭곰탕(15)\n달걀찜(1)\n부추무침(5,6)\n배추김치(9)',
  14: '수수밥\n아욱된장국(5,6)\n돈가스(1,2,5,6,10)\n양배추샐러드(1,5)\n배추김치(9)', 15: '잡곡밥(5)\n북엇국(1,5,6)\n찜닭(5,6,15)\n숙주나물\n깍두기(9)', 16: '찰밥\n쇠고기미역국(5,6,16)\n잡채(5,6,10)\n배추김치(9)\n생일 떡(5)', 17: '볶음밥(1,5,10)\n유부국(5,6)\n닭강정(5,6,15)\n단무지\n자두', 18: '보리밥\n근대된장국(5,6)\n삼치구이\n애호박볶음(5)\n배추김치(9)',
  21: '흑미밥\n김치찌개(5,9,10)\n달걀말이(1,5)\n김구이\n멜론', 22: '기장밥\n감잣국(5,6)\n제육볶음(5,6,10)\n쌈 채소\n깍두기(9)', 23: '콩나물밥(5)\n맑은두붓국(5)\n양념장(5,6)\n채소전(1,5,6)\n배추김치(9)', 24: '차조밥\n육개장(1,5,6,16)\n두부구이(5)\n오이무침\n배추김치(9)', 25: '짜장밥(5,6,10)\n달걀국(1,5,6)\n만두(1,5,6,10)\n단무지\n요구르트(2)',
  28: '현미밥\n배추된장국(5,6)\n닭볶음(5,6,15)\n시금치나물(5,6)\n깍두기(9)', 29: '쌀밥\n쇠고기뭇국(5,6,16)\n가자미구이(5,6)\n콩자반(5,6)\n배추김치(9)', 30: '열무비빔밥(5,6,9)\n유부국(5,6)\n삶은 달걀(1)\n감자채전(5,6)\n수박',
};
function menu() {
  const s = sheet(true), ink = '#8a3512', lc = '#d9a37f', left = 16, wide = 265;
  put(s, 'circle', 16, 8, 23, 23, '#fde3cf', { line: 0.3, lc }); put(s, 'circle', 20, 12, 15, 15, '#ffffff'); put(s, 'circle', 23, 16.5, 8, 8, '#e8a33a'); put(s, 'leaf', 26, 13, 7, 7, '#5b9a4f');
  say(s, 'jua', '6월 급식 식단표', 43, 11, 112, 36, { color: ink, lh: 1.2 });
  put(s, 'rect', 196, 9, 85, 21, '#fff2e6', { r: 30 });
  s.text('온바탕초등학교 급식실, 2027년 6월\n먹는 시간 12:10 ~ 13:00 (학년별로 차례차례)\n문의 영양교사 이하늘, 054-000-0000', 203, 10.8, 74, 10, { color: '#4b2c1c', lh: 1.6 });
  const days = [[0, 1, 2, 3, 4], [7, 8, 9, 10, 11], [14, 15, 16, 17, 18], [21, 22, 23, 24, 25], [28, 29, 30, 0, 0]], looks = {};
  const green = '#edf6e6', gold = '#fff3c9';
  const lines = [['월', '화', '수', '목', '금'], ...days.map((week, r) => week.map((d, c) => {
    if (!d) return '';
    const special = { 2: '채소 쌈 먹는 날', 9: '비벼 먹는 날', 16: '생일 축하 밥상', 23: '한 그릇 먹는 날', 30: '여름 맛보는 날' }[d], head = special ? `${d}일  ${special}` : `${d}일`;
    looks[`${r + 1}:${c}`] = { runs: [{ s: 0, e: head.length, b: true, c: ink }], ...(d === 16 ? { bgc: gold } : c === 2 ? { bgc: green } : {}) };
    return `${head}\n${MENU[d]}`;
  }))];
  lines[1][0] = '수요일은 다 먹는 날\n먹을 만큼 받고\n받은 음식은 남기지 않아요.'; looks['1:0'] = { bgc: '#fff2e6', valign: 'middle', align: 'c', bold: true, color: ink };
  lines[5][3] = '7월 식단은 6월 28일(월)에 학교 누리집에 올립니다.\n재료 사정에 따라 음식이 바뀔 수 있습니다.\n먹으면 안 되는 음식이 있으면 담임 선생님께 알려 주세요.'; looks['5:3'] = { cs: 2, bgc: '#fff2e6', valign: 'middle' };
  const y = s.table(lines, left, 33.5, wide, { cols: [1, 1, 1, 1, 1], rows: [8, 28.4, 28.4, 28.4, 28.4, 28.4], pt: 9.2, hr: true, hbg: '#fbd9c0', align: 'l', valign: 'top', lc, looks: { ...looks, ...Object.fromEntries([0, 1, 2, 3, 4].map((c) => [`0:${c}`, { align: 'c', valign: 'middle', z: 1.3 }])) } });
  s.text('알레르기 번호: 1 난류  2 우유  3 메밀  4 땅콩  5 대두  6 밀  7 고등어  8 게  9 새우  10 돼지고기  11 복숭아  12 토마토  13 아황산류  14 호두  15 닭고기  16 쇠고기  17 오징어  18 조개류  19 잣\n18번 조개류에는 굴, 전복, 홍합이 들어갑니다.    원산지: 쌀, 배추김치(배추, 고춧가루), 돼지고기, 닭고기, 쇠고기(한우), 콩(두부), 고등어, 오징어 국내산, 북어(명태) 러시아산', left, y + 3.5, wide, 9, { color: '#3f3028', lh: 1.45 });
  return s.items;
}

// 6. 감염병 예방 안내: 왼쪽 띠에 손 씻기 여섯 단계, 오른쪽에 본문
function health() {
  const s = sheet(), ink = '#0d4f56', tint = '#def0ef', lc = '#84b5b5', x = 77, w = 115;
  put(s, 'rect', 0, 0, 69, 297, tint);
  put(s, 'drop', 16, 17, 11, 14, '#3b9aa6'); put(s, 'drop', 29, 23, 7, 9, '#7cc0c6');
  s.text('손 씻기\n여섯 단계', 16, 36, 48, 20, { bold: true, color: ink, lh: 1.3 });
  s.text('비누로 30초 이상 씻고\n흐르는 물로 헹궈요.', 16, 56, 48, 10.5, { color: '#234b4e', lh: 1.5 });
  const wash = ['손바닥을 마주 대고\n문질러요', '손등과 손바닥을\n대고 문질러요', '손깍지를 끼고\n손가락 사이를 닦아요', '두 손을 모아 잡고\n손가락 등을 닦아요', '엄지손가락을\n돌려 가며 닦아요', '손톱 밑을 손바닥에\n대고 문질러요'];
  wash.forEach((_, i) => put(s, 'circle', 16, 75.5 + i * 25, 12, 12, '#ffffff', { line: 0.45, lc: '#3b9aa6' }));
  s.table(wash.map((t, i) => [String(i + 1), t]), 16, 69, 50, { cols: [12, 38], row: 25, pt: 10.5, align: 'l', line: 0, looks: each([0, 1, 2, 3, 4, 5], 0, { align: 'c', bold: true, z: 1.3, color: ink }) });
  put(s, 'heart', 16, 225, 30, 29, '#3b9aa6'); put(s, 'check', 23.5, 230.5, 15, 14, '#ffffff');
  s.text('이럴 때 꼭 씻어요', 16, 260, 48, 12, { bold: true, color: ink });
  s.text('밥 먹기 전, 화장실에 다녀온 뒤\n밖에서 돌아온 뒤, 기침한 뒤', 16, 267, 52, 9.5, { color: '#234b4e', lh: 1.5 });
  s.text('온바탕초등학교 보건실, 2027년 3월 8일', x, 17, w, 10.5, { bold: true, color: '#33686c' });
  let y = say(s, 'do-hyeon', '감염병 예방 안내', x, 24, w, 39, { color: ink, lh: 1.25 });
  y = s.text('여러 사람이 함께 지내는 학교에서는 감염병이 쉽게 퍼집니다.\n집에서도 아래 내용을 함께 살펴 주시기 바랍니다.', x, y + 3, w, 11, { lh: 1.65 });
  const head = (t, at) => { put(s, 'rect', x, at + 7.6, w, 1.3, '#8cc5ca'); return s.text(t, x, at, w, 14, { bold: true, color: ink, lh: 1.5 }) + 2; };
  y = head('집에서 도와주세요', y + 7);
  y = s.text('· 아침마다 열이 나는지, 기침이나 발진이 있는지 살펴 주세요.\n· 기침할 때는 옷소매 위쪽으로 입과 코를 가리게 해 주세요.\n· 두 시간마다 10분 이상 창문을 열어 주세요.\n· 물통과 수저, 수건은 저마다 따로 쓰게 해 주세요.\n· 빠진 예방 접종이 없는지 확인해 주세요.', x, y + 1, w, 11, { lh: 1.8 });
  y = head('아플 때는 이 차례로', y + 7);
  const step = [['1', '학교에 알리기', '등교하기 전에\n담임 선생님께 전화'], ['2', '진료받기', '가까운 병원에서\n확인하고 치료'], ['3', '쉬고 돌아오기', '의사가 괜찮다고 하면\n서류를 챙겨 등교']];
  y = s.table([step.map((v) => `${v[0]}. ${v[1]}`), step.map((v) => v[2])], x, y + 2, w, { cols: [1, 1, 1], rows: [10, 18], pt: 10.5, hr: true, hbg: tint, lc });
  y = head('학교에서 자주 도는 감염병', y + 7);
  y = s.table([['이름', '주된 증상', '학교를 쉬는 기간'], ['독감', '갑자기 나는 높은 열,\n기침, 목 아픔, 근육통', '해열제 없이 열이 내리고\n24시간이 지날 때까지'], ['수두', '가려운 발진과 물집', '모든 물집에 딱지가\n앉을 때까지(적어도 5일)'], ['유행성\n이하선염', '귀밑이나 턱 밑이\n붓고 아픔', '증상이 나타난 뒤\n5일까지']],
    x, y + 2, w, { cols: [22, 43, 50], rows: [10, 16, 16, 16], pt: 10.5, hr: true, hc: true, hbg: tint, lc });
  y = s.text('쉬어야 하는 기간은 진료한 의사의 의견을 따릅니다.\n감염병으로 쉰 날은 진료 확인서 같은 서류를 내면 출석으로 인정됩니다.', x, y + 3, w, 10, { color: '#234b4e', lh: 1.6 });
  y = s.table([['물어볼 곳', '보건실 054-000-0000\n질병관리청 콜센터 1339 (24시간)']], x, y + 5, w, { cols: [26, 89], row: 14, pt: 11, hc: true, hbg: '#fff0c4', align: 'l', lc: '#d2b765', looks: { '0:0': { align: 'c' } } });
  s.text('온바탕초등학교장', x, y + 6, w, 15, { align: 'r', bold: true, lh: 1.3 });
  return s.items;
}

// 7. 새 학기 담임 편지: 편지 봉투의 빗금 띠와 우표
function welcome() {
  const s = sheet(), ink = '#6b2850', tint = '#f8e8f0', lc = '#cfa3bb', serif = 'gowun-batang';
  for (let i = 0; i < 9; i++) put(s, 'highlight', 12 + i * 20.8, 10, 19.5, 5, i % 2 ? '#8fa9d6' : '#d98aae');
  s.text('2027학년도 새 학기 담임 편지', M, 23, 110, 11, { bold: true, color: '#855070' });
  say(s, serif, '3학년 2반이 된\n아이들과 가족분들께', M, 31, 136, 29, { bold: true, color: ink, lh: 1.35 });
  put(s, 'rect', 160, 23, 32, 38, '#ffffff', { line: 0.45, lc }); put(s, 'rect', 163, 26, 26, 24, tint); put(s, 'sprout', 167.5, 28.5, 17, 18, '#4f8f5b');
  s.text('3학년 2반', 160.5, 51.5, 31, 11, { align: 'c', bold: true, color: ink });
  let y = say(s, serif, '안녕하세요? 올해 3학년 2반을 맡은 김온유입니다.\n새 교실과 새 친구를 만나는 첫날, 아이들도 저도 많이 설렙니다.\n저는 아이들이 모르는 것을 편하게 묻고, 틀려도 다시 해 보는 교실을 만들고 싶습니다.\n아침마다 이름을 부르며 인사하고, 한 사람 한 사람의 이야기에 귀를 기울이겠습니다.\n아이에 대해 제가 알아 두면 좋은 일이 있으면 언제든지 알려 주세요.\n한 해 동안 잘 부탁드립니다.', M, 69, WIDE, 12, { lh: 1.9 });
  y = say(s, serif, '2027년 3월 2일    담임 김온유 드림', M, y + 2, WIDE, 13, { align: 'r', bold: true, color: ink });
  const top = y + 7;
  y = s.text('준비물', M, top, 80, 15, { bold: true, color: ink, lh: 1.4 });
  y = s.table([['챙길 것', '가져오는 날'], ['실내화와 실내화 주머니', '3월 3일(수)'], ['필통 (연필 세 자루, 지우개, 자)', '3월 3일(수)'], ['알림장, 줄 공책 두 권', '3월 4일(목)'], ['색연필, 사인펜, 풀, 가위', '3월 5일(금)'], ['물통과 양치 도구', '날마다']],
    M, y + 2, 100, { cols: [68, 32], rows: [9.5, 10, 10, 10, 10, 10], pt: 10.5, hr: true, hbg: tint, lc, looks: each([1, 2, 3, 4, 5], 0, { align: 'l' }) });
  s.text('3월에 있는 일', M + 106, top, 68, 15, { bold: true, color: ink, lh: 1.4 });
  s.table([['2일(화)', '시업식'], ['8일(월)', '방과후 학교 시작'], ['17일(수)', '학부모 총회'], ['26일(금)', '상담 신청 마감']],
    M + 106, top + 9.4, 68, { cols: [25, 43], rows: [15, 15, 14.75, 14.75], pt: 10.5, hc: true, hbg: '#e8eef9', align: 'l', lc: '#a9b9da', looks: each([0, 1, 2, 3], 0, { align: 'c' }) });
  y = s.text('모든 준비물에 이름을 써 주세요. 집에 있는 것을 그대로 가져와도 좋습니다.', M, y + 3, WIDE, 10.5, { color: '#4d3a46' });
  y = s.table([['등교 시간', '08:40 ~ 08:55'], ['마치는 시간', '월, 수, 금 13:40    화, 목 14:30'], ['연락할 때', '교실 전화 054-000-0000 (평일 15:00 ~ 16:30)'], ['결석이나 지각', '아침 8시 40분까지 교무실 054-000-0000으로 알려 주세요.']],
    M, y + 5, WIDE, { cols: [34, 140], row: 10, pt: 11, hc: true, hbg: tint, align: 'l', lc, looks: each([0, 1, 2, 3], 0, { align: 'c' }) });
  s.text('온바탕초등학교', M, y + 6, WIDE, 13, { align: 'c', bold: true, color: ink });
  return s.items;
}

export const LETTER_DOCS = [
  doc('survey', '회신서가 있는 통신문', survey, { group: GROUP, tags: ['가정통신문', '설문', '회신', '급식'] }),
  doc('counsel', '학부모 상담 주간', counsel, { group: GROUP, tags: ['가정통신문', '상담', '신청서'] }),
  doc('festival', '학예회 안내문', festival, { group: GROUP, tags: ['행사', '학예회', '공개 수업', '초대'] }),
  doc('vacation', '방학 생활 안내', vacation, { group: GROUP, tags: ['여름방학', '겨울방학', '안전', '개학'] }),
  doc('menu', '한 달 식단표', menu, { ratio: '297:210', group: GROUP, tags: ['급식', '식단', '달력'] }),
  doc('health', '감염병 예방 안내', health, { group: GROUP, tags: ['보건', '건강', '안전', '손 씻기'] }),
  doc('welcome', '새 학기 담임 편지', welcome, { group: GROUP, tags: ['학기 초', '준비물', '편지'] }),
];
