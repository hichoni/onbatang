// 학교 문서 틀: 인쇄해서 나누는 A4 문서 8종(가정통신문 · 신청서 · 계획서 · 주간 안내 · 시간표 · 회의록 · 점검표 · 상장).
// 자리와 크기는 mm, 글자는 pt 로 적는다(아래의 sheet 가 장의 % 로 바꾼다). 여백은 프린터가 찍지 못하는 둘레(5mm)보다 넉넉한 16mm 이상.
// 표는 진짜 표 조각이라 줄과 칸을 더하며 고친다. DOM 을 쓰지 않는 자료만 둔다.
import { TITLE_FONT } from './templates.js';

const PT = 25.4 / 72;
const LH = 1.5;
/** wide: A4 가로. { items, text, table, bar } */
function sheet(wide = false) {
  const W = wide ? 297 : 210, H = wide ? 210 : 297, items = [];
  const place = (x, y, w, h) => ({ x: (x + w / 2) / W * 100, y: (y + h / 2) / H * 100, w: w / W * 100 });
  const cqw = (pt) => pt * PT / W * 100;
  return {
    W, H, items,
    /** 글: 왼쪽 위(x, y)부터. 줄 수에 맞춰 높이를 셈한다. */
    text(value, x, y, w, pt, { align = 'l', color = '#1d2433', bold = false, lh = LH, title = false } = {}) {
      const h = value.split('\n').length * pt * PT * lh;
      items.push({ t: 'text', text: value, ...place(x, y, w, h), size: cqw(pt), align, color, bold, lh, ...(cqw(pt) < 2.5 ? { layout: 'slide', long: true, hangingPunct: false } : {}), ...(title && TITLE_FONT ? { font: TITLE_FONT } : {}) });
      return y + h;
    },
    /** 표: 줄마다의 글. rows 는 줄 높이(mm), cols 는 너비의 비율. looks: { 'r:c': 꾸밈 } */
    table(lines, x, y, w, { cols, row = 9, rows = lines.map(() => row), pt = 10.5, looks = {}, ...more }) {
      const h = rows.reduce((a, b) => a + b, 0);
      items.push({ t: 'table', ...place(x, y, w, h), h: h / H * 100, size: cqw(pt), cols, rows, cells: lines.flatMap((line, r) => line.map((text, c) => ({ ...(text ? { text } : {}), ...(looks[`${r}:${c}`] || {}) }))), line: 0.12, ...more });
      return y + h;
    },
    /** 채운 네모(선으로도 쓴다). 높이는 장 너비에 대한 값으로 적는다(layoutItems 가 바꾼다). */
    bar(x, y, w, h, color) { items.push({ t: 'shape', shape: 'rect', ...place(x, y, w, h), h: h / W * 100, color }); },
    /** 속이 빈 테두리. line 은 굵기(mm). */
    frame(x, y, w, h, line, color) { items.push({ t: 'shape', shape: 'rect', ...place(x, y, w, h), h: h / W * 100, color, hollow: true, line: line / W * 100, lc: color }); },
  };
}
const M = 18, WIDE = 210 - M * 2;

function letter() {
  const s = sheet(), ink = '#1f3b57', tint = '#e6eef6';
  s.text('온바탕초등학교', M, 17, 70, 12, { bold: true, color: ink });
  s.text('담당 3학년부 · 054-000-0000', 120, 17.6, 72, 9.5, { align: 'r', color: '#51606f' });
  s.bar(M, 25.5, WIDE, 0.7, ink);
  s.text('가을 현장체험학습 안내', M, 31, WIDE, 24, { bold: true, align: 'c', title: true, color: ink, lh: 1.3 });
  let y = s.text('학부모님, 안녕하십니까?\n아이들이 교실에서 배운 것을 직접 보고 겪을 수 있도록 현장체험학습을 다녀오려고 합니다.\n아래 내용을 살펴보시고 신청서를 10월 16일(금)까지 담임 선생님께 보내 주시기 바랍니다.', M, 48, WIDE, 11.5, { lh: 1.65 });
  y = s.table([['언제', '2026년 10월 23일(금) 09:00 ~ 14:30'], ['어디로', '국립경주박물관, 첨성대 일원'], ['준비물', '도시락, 물, 돗자리, 필기도구, 편한 신발'], ['참가비', '12,000원 (스쿨뱅킹으로 10월 20일에 출금)'], ['교통편', '학교 버스 3대 (학급별로 탑승)']],
    M, y + 7, WIDE, { cols: [24, 150], row: 12, pt: 11.5, hc: true, hbg: tint, align: 'l', looks: Object.fromEntries([0, 1, 2, 3, 4].map((r) => [`${r}:0`, { align: 'c' }])) });
  y = s.text('· 멀미를 하는 어린이는 출발 30분 전에 약을 먹도록 도와주세요.\n· 음식 알레르기나 건강 문제로 살펴야 할 점은 신청서에 꼭 적어 주세요.', M, y + 6, WIDE, 11, { color: '#3c4a58' });
  y = s.text('2026년 10월 12일', M, y + 8, WIDE, 11, { align: 'c' });
  y = s.text('온바탕초등학교장', M, y + 2, WIDE, 18, { align: 'c', bold: true, lh: 1.3 });
  y = s.text('- - - - - - - - - - - - - - - - - -  자르는 선  - - - - - - - - - - - - - - - - - -', M, y + 9, WIDE, 9, { align: 'c', color: '#7b8794' });
  y = s.text('현장체험학습 신청서', M, y + 4, WIDE, 15, { align: 'c', bold: true, color: ink, lh: 1.3 });
  y = s.table([['학년 반', '3학년    반    번', '이름', ''], ['참가', '□ 참가합니다    □ 참가하지 않습니다', '', ''], ['살필 점', '', '', '']],
    M, y + 3, WIDE, { cols: [24, 63, 24, 63], rows: [12, 12, 17], pt: 11, hc: true, hbg: tint, looks: { '0:2': { bold: true, bgc: tint }, '1:1': { cs: 3 }, '2:1': { cs: 3 } } });
  s.text('2026년     월     일     보호자                    (서명)', M, y + 5, WIDE, 11, { align: 'r' });
  return s.items;
}

function apply() {
  const s = sheet(), ink = '#24483f', tint = '#e3f0ea';
  s.bar(0, 0, 210, 9, ink);
  let y = s.text('방과후 학교 참가 신청서', M, 20, WIDE, 25, { bold: true, align: 'c', title: true, color: ink, lh: 1.3 });
  y = s.text('아래 칸을 모두 적어 9월 4일(금)까지 교무실로 내 주세요.', M, y + 2, WIDE, 10.5, { align: 'c', color: '#51606f' });
  y = s.table([['신청 학생', '이름', '', '학년 반', '학년    반    번'], ['', '생년월일', '', '연락처', ''], ['보호자', '이름', '', '관계', ''], ['', '연락처', '', '이메일', '']],
    M, y + 6, WIDE, { cols: [26, 24, 52, 24, 48], row: 13, pt: 11, hc: true, hbg: tint, looks: { '0:0': { rs: 2 }, '2:0': { rs: 2 }, ...Object.fromEntries([0, 1, 2, 3].flatMap((r) => [[`${r}:1`, { bgc: '#f3f8f5' }], [`${r}:3`, { bgc: '#f3f8f5' }]])) } });
  y = s.table([['강좌', '요일과 시간', '1지망', '2지망'], ['코딩과 로봇', '월, 수 15:00 ~ 16:20', '□', '□'], ['그림책 만들기', '화, 목 15:00 ~ 16:20', '□', '□'], ['우리 동네 탐험대', '금 14:00 ~ 16:00', '□', '□'], ['방송 댄스', '월, 금 15:00 ~ 16:00', '□', '□']],
    M, y + 7, WIDE, { cols: [58, 66, 25, 25], row: 10.5, pt: 11, hr: true, hbg: tint });
  y = s.table([['신청하는 까닭'], ['']], M, y + 7, WIDE, { cols: [1], rows: [10, 38], pt: 11, hr: true, hbg: tint, align: 'l', valign: 'top' });
  y = s.table([['개인정보 수집 동의'], ['모으는 정보: 이름, 생년월일, 연락처    쓰는 곳: 강좌 운영과 안내    보관: 강좌가 끝난 뒤 3개월\n동의하지 않을 수 있으며, 그때는 신청이 어려울 수 있습니다.    □ 동의합니다    □ 동의하지 않습니다']],
    M, y + 7, WIDE, { cols: [1], rows: [9, 19], pt: 10, hr: true, hbg: tint, align: 'l' });
  y = s.text('2026년     월     일', M, y + 7, WIDE, 11.5, { align: 'c' });
  s.text('학생                  (서명)          보호자                  (서명)', M, y + 3, WIDE, 11.5, { align: 'c' });
  return s.items;
}

function plan() {
  const s = sheet(), ink = '#3b2f63', tint = '#ece8f6';
  s.bar(M, 18, 4.2, 17, ink);
  s.text('2026학년도 2학기', M + 8, 17, 110, 11, { color: '#6a5f88', bold: true });
  s.text('책 읽는 학교 한마당 운영 계획', M + 8, 24, WIDE - 8, 23, { bold: true, title: true, color: ink, lh: 1.3 });
  const head = (value, y) => s.text(value, M, y, WIDE, 13, { bold: true, color: ink });
  let y = head('1. 개요', 47);
  y = s.table([['목적', '책을 함께 읽고 나누며 읽는 즐거움을 느낀다.'], ['일시', '2026년 11월 6일(금) 09:00 ~ 12:20'], ['장소', '도서관, 각 교실, 강당'], ['대상', '전교생 312명, 희망하는 학부모']],
    M, y + 2, WIDE, { cols: [26, 148], row: 9.5, hc: true, hbg: tint, align: 'l', looks: Object.fromEntries([0, 1, 2, 3].map((r) => [`${r}:0`, { align: 'c' }])) });
  y = head('2. 시간 계획', y + 7);
  y = s.table([['시간', '활동', '장소', '맡은 사람'], ['09:00 ~ 09:20', '여는 마당', '강당', '교무부'], ['09:30 ~ 10:50', '학급별 책 놀이', '각 교실', '담임 교사'], ['11:00 ~ 11:50', '작가와의 만남', '강당', '독서교육부'], ['11:50 ~ 12:20', '소감 나누기와 정리', '각 교실', '담임 교사']],
    M, y + 2, WIDE, { cols: [38, 66, 32, 38], row: 9.5, hr: true, hbg: tint });
  y = head('3. 준비할 일', y + 7);
  y = s.table([['할 일', '맡은 사람', '언제까지', '확인'], ['작가 섭외와 일정 확정', '독서교육부', '10월 2일', '□'], ['학급별 책 놀이 자료 나누기', '연구부', '10월 23일', '□'], ['강당 음향과 의자 준비', '행정실', '11월 5일', '□'], ['안전 지도와 비상 연락망', '생활부', '11월 5일', '□']],
    M, y + 2, WIDE, { cols: [76, 38, 38, 22], row: 9.5, hr: true, hbg: tint, looks: Object.fromEntries([1, 2, 3, 4].map((r) => [`${r}:0`, { align: 'l' }])) });
  y = head('4. 예산', y + 7);
  s.table([['항목', '산출 내역', '금액'], ['작가 강연비', '300,000원 × 1회', '300,000원'], ['책 놀이 재료', '5,000원 × 14학급', '70,000원'], ['합계', '', '370,000원']],
    M, y + 2, WIDE, { cols: [58, 70, 46], row: 9, hr: true, hbg: tint, looks: { '3:0': { cs: 2, bold: true }, '3:2': { bold: true } } });
  return s.items;
}

function week() {
  const s = sheet(), ink = '#9a4a12', tint = '#fdeedd';
  s.bar(0, 0, 210, 36, tint);
  s.text('3학년 2반 주간 학습 안내', M, 9, 118, 22, { bold: true, title: true, color: ink, lh: 1.3 });
  s.text('10월 3주 · 10월 19일(월) ~ 10월 23일(금)', M, 22, 118, 11, { color: '#6b4a2c' });
  s.text('이번 주 약속\n먼저 인사하기', 142, 11, 50, 11.5, { align: 'c', bold: true, color: ink });
  let y = s.table([['교시', '월 19일', '화 20일', '수 21일', '목 22일', '금 23일'], ['1', '국어\n이야기의 흐름', '수학\n나눗셈', '국어\n중심 문장', '영어\nHow many?', '현장체험학습'], ['2', '수학\n나눗셈', '국어\n이야기의 흐름', '체육\n공 던지기', '수학\n분수', ''], ['3', '사회\n우리 고장', '과학\n동물의 생활', '음악\n가을 노래', '국어\n중심 문장', ''], ['4', '과학\n동물의 생활', '체육\n공 던지기', '수학\n나눗셈', '사회\n우리 고장', ''], ['점심', '', '', '', '', ''], ['5', '미술\n가을 풍경', '도덕\n함께하는 우리', '', '창체\n학급 회의', ''], ['6', '미술\n가을 풍경', '', '', '', '']],
    M, 43, WIDE, { cols: [14, 32, 32, 32, 32, 32], rows: [10, 17, 17, 17, 17, 8, 17, 17], pt: 10, hr: true, hbg: tint, hc: true, lc: '#c9a27c', looks: { '1:5': { rs: 4, bold: true, bgc: '#fff6d9' }, '5:1': { cs: 5 } } });
  y = s.table([['준비물', '알림장'], ['월  색연필, 스케치북\n화  줄넘기, 물통\n목  영어 교과서\n금  도시락, 물, 돗자리', '· 현장체험학습 신청서를 화요일까지 내 주세요.\n· 독감 예방 접종을 마쳤으면 알려 주세요.\n· 매일 20분 책을 읽고 독서 기록장에 적어요.\n· 수요일은 4교시 뒤에 집에 갑니다.']],
    M, y + 7, WIDE, { cols: [64, 110], rows: [10, 38], pt: 11, hr: true, hbg: tint, align: 'l', valign: 'top', lc: '#c9a27c' });
  y = s.table([['부모님께 드리는 말씀'], ['날씨가 부쩍 쌀쌀해졌습니다. 체험학습 날에는 얇은 겉옷을 챙겨 주시고, 아이가 이번 주에 가장 재미있었던 일을 물어봐 주세요.']],
    M, y + 6, WIDE, { cols: [1], rows: [10, 24], pt: 11, hr: true, hbg: tint, align: 'l', valign: 'top', lc: '#c9a27c' });
  s.text('담임 김온유 · 상담 전화 054-000-0000 (15:00 ~ 16:30)', M, y + 5, WIDE, 10, { align: 'c', color: '#6b4a2c' });
  return s.items;
}

function timetable() {
  const s = sheet(true), ink = '#17375e';
  s.text('우리 반 시간표', 20, 13, 150, 32, { bold: true, title: true, color: ink, lh: 1.25 });
  s.text('3학년 2반 · 2026학년도 2학기', 177, 20, 100, 13, { align: 'r', color: '#51606f' });
  const day = ['#d9e8fb', '#dff3e4', '#fff1cc', '#fde0dc', '#eae2f8'];
  const lines = [['', '월', '화', '수', '목', '금'], ['1교시\n09:00', '국어', '수학', '국어', '영어', '수학'], ['2교시\n09:50', '수학', '국어', '체육', '수학', '국어'], ['3교시\n10:50', '사회', '과학', '음악', '국어', '사회'], ['4교시\n11:40', '과학', '체육', '수학', '사회', '음악'], ['5교시\n13:20', '미술', '도덕', '', '창체', '과학'], ['6교시\n14:10', '미술', '', '', '창체', '']];
  const looks = {};
  for (let c = 0; c < 5; c++) looks[`0:${c + 1}`] = { bgc: day[c], z: 1.15 };
  for (let r = 1; r < 7; r++) looks[`${r}:0`] = { z: 0.72 };
  s.table(lines, 20, 36, 257, { cols: [32, 45, 45, 45, 45, 45], rows: [15, 23, 23, 23, 23, 23, 23], pt: 17, hr: true, hc: true, hbg: '#eef3f9', lc: '#8aa0b8', looks });
  return s.items;
}

function minutes() {
  const s = sheet(), ink = '#22313a', tint = '#e9eef0';
  s.text('3학년 협의회 회의록', M, 19, 110, 25, { bold: true, title: true, color: ink, lh: 1.25 });
  s.table([['작성', '부장', '교감'], ['', '', '']], 132, 17, 60, { cols: [1, 1, 1], rows: [6, 14], pt: 9, hr: true, hbg: tint });
  let y = s.table([['회의 이름', '3학년 학년 협의회', '', ''], ['일시', '2026년 10월 14일(수) 15:30', '장소', '3학년 연구실'], ['참석', '김온유, 이하늘, 박가람, 최다솔', '', '']],
    M, 43, WIDE, { cols: [26, 70, 22, 56], row: 10, hc: true, hbg: tint, align: 'l', looks: { '0:0': { align: 'c' }, '1:0': { align: 'c' }, '2:0': { align: 'c' }, '1:2': { align: 'c', bold: true, bgc: tint }, '0:1': { cs: 3 }, '2:1': { cs: 3 } } });
  y = s.table([['안건', '나눈 이야기', '정한 것'], ['1. 현장체험학습 준비', '버스는 학급별로 한 대씩 타고, 박물관에서는 두 모둠으로 나누어 본다.', '안전 지도 자료를 함께 만들어 쓴다.'], ['2. 학예회 순서', '학급마다 5분 안팎으로 한 가지씩 준비한다. 합창은 음악 시간에 함께 연습한다.', '순서는 10월 28일에 다시 정한다.'], ['3. 기초 학력 지원', '수학 나눗셈을 어려워하는 학생이 많다. 방과 후에 소모임을 연다.', '화요일과 목요일에 30분씩 운영한다.']],
    M, y + 7, WIDE, { cols: [42, 80, 52], rows: [10, 36, 36, 36], pt: 11, hr: true, hbg: tint, align: 'l', looks: { '0:0': { align: 'c' }, '0:1': { align: 'c' }, '0:2': { align: 'c' }, '1:0': { bold: true }, '2:0': { bold: true }, '3:0': { bold: true } } });
  y = s.text('다음까지 할 일', M, y + 7, WIDE, 13, { bold: true, color: ink });
  y = s.table([['할 일', '맡은 사람', '언제까지', '마침'], ['안전 지도 자료 초안', '이하늘', '10월 19일', '□'], ['버스 좌석표', '박가람', '10월 20일', '□'], ['소모임 교재 고르기', '최다솔', '10월 21일', '□']],
    M, y + 2, WIDE, { cols: [78, 38, 38, 20], row: 10.5, hr: true, hbg: tint });
  s.text('다음 회의: 2026년 10월 28일(수) 15:30, 3학년 연구실', M, y + 6, WIDE, 11, { color: '#51606f' });
  return s.items;
}

function checklist() {
  const s = sheet(), ink = '#0f4c5c', tint = '#ddeff2', names = ['강하늘', '김나래', '김도윤', '문가온', '박서준', '박지우', '서하린', '송은우', '신다온', '오유나', '윤재이', '이도현', '이로운', '이서아', '임하준', '정다은', '조민재', '최예린', '한지호', '홍시우'];
  s.text('우리 반 점검표', M, 17, 110, 24, { bold: true, title: true, color: ink, lh: 1.3 });
  s.text('3학년 2반 · 10월', 130, 21, 62, 12, { align: 'r', color: '#51606f' });
  const y = s.table([['번호', '이름', '신청서', '참가비', '안전 교육', '예방 접종', '비고'], ...names.map((n, i) => [String(i + 1), n, '', '', '', '', ''])],
    M, 33, WIDE, { cols: [14, 30, 24, 24, 26, 26, 30], rows: [11, ...names.map(() => 10.6)], pt: 10.5, hr: true, hbg: tint, lc: '#7ea9b2', looks: Object.fromEntries(names.flatMap((_, i) => (i % 2 ? Array.from({ length: 7 }, (_, c) => [`${i + 1}:${c}`, { bgc: '#f4fafb' }]) : []))) });
  s.text('낸 것은 ○, 아직이면 빈칸으로 둡니다.', M, y + 4, WIDE, 10, { color: '#51606f' });
  return s.items;
}

function award() {
  const s = sheet(), gold = '#b08d3c', ink = '#2a2417';
  s.frame(12, 12, 186, 273, 1.4, gold); s.frame(15.5, 15.5, 179, 266, 0.42, gold);
  s.text('제 2026-15호', 28, 30, 80, 13, { color: ink });
  s.text('상  장', 28, 54, 154, 54, { align: 'c', bold: true, title: true, color: ink, lh: 1.25 });
  s.text('책 읽기 부문 으뜸상', 28, 94, 154, 18, { align: 'c', bold: true, color: gold, lh: 1.3 });
  s.text('3학년 2반  김나래', 28, 118, 154, 22, { align: 'r', bold: true, color: ink, lh: 1.3 });
  s.text('위 어린이는 한 해 동안 꾸준히 책을 읽고\n읽은 이야기를 친구들과 따뜻하게 나누어\n모두에게 본보기가 되었으므로\n이 상장을 드립니다.', 32, 146, 146, 19, { align: 'c', color: ink, lh: 2 });
  s.text('2026년 12월 18일', 28, 216, 154, 17, { align: 'c', color: ink, lh: 1.3 });
  s.text('온바탕초등학교장', 28, 240, 154, 27, { align: 'c', bold: true, color: ink, lh: 1.3 });
  return s.items;
}

export const DOC_KIND = '학교 문서';
/** 다른 모양의 장에 놓을 때: 종이 한 장을 찌그러뜨리지 않고 통째로 줄여 가운데에 놓는다. */
const fitted = (items, own, aspect) => {
  if (!(aspect > 0) || Math.abs(aspect - own) < 1e-6) return items;
  const k = Math.min(1, own / aspect), m = Math.min(1, aspect / own);
  return items.map((it) => ({ ...it, x: 50 + (it.x - 50) * k, y: 50 + (it.y - 50) * m, w: it.w * k,
    ...(it.size ? { size: it.size * k } : {}), ...(it.t === 'table' ? { h: it.h * m } : it.h ? { h: it.h * k } : {}) }));
};
const doc = (id, name, draw, ratio = '210:297') => {
  const [w, h] = ratio.split(':').map(Number);
  return { id: `doc-${id}`, name, group: DOC_KIND, paper: true, ratio, bg: '#ffffff', items: (aspect) => fitted(draw(), w / h, aspect) };
};
export const DOC_LAYOUTS = [
  doc('letter', '가정통신문', letter), doc('apply', '참가 신청서', apply), doc('plan', '행사 운영 계획', plan), doc('week', '주간 학습 안내', week),
  doc('timetable', '학급 시간표', timetable, '297:210'), doc('minutes', '회의록', minutes), doc('checklist', '학급 점검표', checklist), doc('award', '상장', award),
];
/** 첫 화면의 빈 문서 두 가지(틀이 아니라 비율만 정한 새 그림). */
export const BLANK_PAPERS = [{ ratio: '210:297', name: '빈 A4 세로' }, { ratio: '297:210', name: '빈 A4 가로' }];
