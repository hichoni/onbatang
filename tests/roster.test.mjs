// 명단으로 여러 장(app/roster.js): 붙인 명단을 읽고, 넣을 자리를 짐작하고, 학생마다 장을 만들거나 표의 칸을 채운다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROSTER_LIMITS, alike, bare, copyPage, fillTable, guessSpots, looksName, makeSlide, makeSlides, nameColumn, readRoster, sameWords, seatsOf, spotsOf, valueFor } from '../app/roster.js';
import { cleanRecord } from '../app/designs.js';
import { DOC_LAYOUTS } from '../app/doc-layouts.js';
import { cleanDesign, cleanItem } from '../src/model.js';
import { hasNames, nameLeft, nameTexts } from '../src/document.js';
import { gridFromText, splitRows, styleTable } from '../src/table.js';

const text = (t, more = {}) => ({ t: 'text', x: 50, y: 50, w: 60, size: 6, text: t, ...more });
const page = (...items) => cleanDesign({ bg: '#ffffff', items });
const picked = (slide, links) => links.map((refs) => refs.map((r) => spotsOf(slide).find((s) => s.key === r.key).text.slice(r.start, r.end)));
const texts = (slide) => slide.items.filter((it) => it.t === 'text').map((it) => it.text);
const table = (rows, more = {}) => cleanItem({ t: 'table', x: 50, y: 50, w: 80, h: 40, size: 4, cols: rows[0].map(() => 1), rows: rows.map(() => 1), cells: rows.flat().map((v) => ({ text: v })), ...more });
const cells = (slide, i = 0) => slide.items[i].cells.map((c) => c.text || '');

test('엑셀에서 복사한 명단: 칸 이름 줄을 알아보고, 빈 줄과 빈 열을 버리고, 모자란 칸은 빈 글로 채운다', () => {
  const r = readRoster('번호\t이름\t\t상\r\n1\t김나래\t\t우수상\r\n\r\n2\t강하늘\r\n');
  assert.deepEqual(r, { head: ['번호', '이름', '상'], rows: [['1', '김나래', '우수상'], ['2', '강하늘', '']], headed: true, cut: 0 });
});
test('칸 이름이 없으면 번호로 이름을 붙이고, 사람 이름이 든 칸은 이름으로 한다', () => {
  assert.deepEqual(readRoster('1\t김나래\t칠판\n2\t강하늘\t우유\n3\t문가온\t창문').head, ['1번 칸', '이름', '3번 칸']);
  assert.equal(readRoster('1\t김나래\n2\t강하늘').headed, false);
});
test('칸 이름 위의 제목 줄과 이름이 빈 줄은 빼고, 뺀 글은 알린다', () => {
  for (const top of ['3학년 2반 명단', '3학년 2반 명단\t\t', '온바탕초등학교\n3학년 2반']) {
    const r = readRoster(`${top}\n번호\t이름\t성별\n1\t김나래\t여\n2\t\t\n3\t문가온\t남`);
    assert.deepEqual([r.head, r.rows, (r.left || []).map((v) => v.text)], [['번호', '이름', '성별'], [['1', '김나래', '여'], ['3', '문가온', '남']], [top.trim().split('\n')[0]]], top);
  }
  assert.deepEqual(readRoster('3학년 2반 명단\n김나래\n강하늘').rows, [['김나래'], ['강하늘']]);
  assert.deepEqual(readRoster('3학년 2반\n3학년 3반').rows, [['3학년 2반'], ['3학년 3반']], '제목인지 알 수 없으면 그대로 둔다');
  assert.ok(!('left' in readRoster('이름\n김나래')));
});
test('세로로 합친 칸(학년 반, 모둠)은 윗줄의 값을 이어 쓰고, 상처럼 비워 둘 수 있는 칸은 그대로 둔다', () => {
  assert.deepEqual(readRoster('반\t이름\t상\n1반\t김나래\t우수상\n\t강하늘\t\n2반\t문가온\t').rows, [['1반', '김나래', '우수상'], ['1반', '강하늘', ''], ['2반', '문가온', '']]);
  assert.deepEqual(readRoster('모둠\t이름\n1모둠\t김나래\n1모둠\t강하늘\n\t문가온').rows[2], ['', '문가온'], '줄마다 적은 칸의 빈칸은 정말 빈칸이다');
});
test('이름 칸을 부르는 여러 말을 알아보고, 보호자와 영어 이름은 이름 칸이 있으면 쓰지 않는다', () => {
  for (const head of ['성명(한글)', '이름 (필수)', '어린이 이름', '아동명', '원아명', '수상자', '참가자', '참가 학생', '발표자']) assert.equal(nameColumn(readRoster(`번호\t${head}\n1\t김나래\n2\t강하늘`)), 1, head);
  assert.equal(nameColumn(readRoster('보호자 성명\t학생 성명\n김철수\t김나래\n강민수\t강하늘')), 1);
  assert.equal(nameColumn(readRoster('영어 이름\t이름\nNarae\t김나래\nHaneul\t강하늘')), 1);
});
test('옆으로 죽 적은 이름과 번호를 앞에 적은 줄', () => {
  const six = ['김나래', '강하늘', '문가온', '박지우', '이솔', '최한결'];
  assert.deepEqual(readRoster('김나래, 강하늘, 문가온,\n박지우, 이솔, 최한결').rows.flat(), six);
  assert.deepEqual(readRoster('김나래\t강하늘\t문가온\n박지우\t이솔\t최한결').rows.flat(), six);
  assert.deepEqual(readRoster('김나래, 강하늘, 응우옌티란, 문가온').rows.length, 4);
  assert.deepEqual(readRoster('김나래\t김철수\n강하늘\t강민수').rows, [['김나래', '김철수'], ['강하늘', '강민수']], '이름과 보호자 두 칸은 줄이 한 명이다');
  for (const line of ['1. 김나래\n2. 강하늘', '1) 김나래\n2) 강하늘', '1번 김나래\n2번 강하늘', '1 김나래\n2 강하늘', '1. 김나래, 2. 강하늘', '번호 이름\n1 김나래\n2 강하늘']) {
    const r = readRoster(line);
    assert.deepEqual([r.rows, nameColumn(r)], [[['1', '김나래'], ['2', '강하늘']], 1], line);
  }
  assert.deepEqual(readRoster('"김나래\nNarae"\n"강하늘\nHaneul"').rows, [['김나래\nNarae'], ['강하늘\nHaneul']], '줄바꿈이 든 한 칸');
});
test('모르는 칸 이름이 섞이거나, 제목 줄이나 칸 이름 줄이 둘이어도 이름이 든 칸 이름 줄을 찾는다', () => {
  const names = (text) => { const r = readRoster(text); return r.rows.map((row) => row[nameColumn(r)]); }, three = ['박지우', '강하늘', '문가온'];
  const r = readRoster('번호\t이름\t성별\t하교 방법\t방과후\n1\t박지우\t여\t도보\t축구\n2\t강하늘\t남\t버스\t바둑\n3\t문가온\t남\t도보\t축구');
  assert.deepEqual([r.headed, r.head, r.rows.length], [true, ['번호', '이름', '성별', '하교 방법', '방과후'], 3]);
  assert.deepEqual(names('번호\t이름\t국어\t수학\t영어\n1\t박지우\t90\t80\t70\n2\t강하늘\t80\t70\t90\n3\t문가온\t70\t90\t80'), three);
  assert.deepEqual(names('3학년 2반 명렬표\t\t담임: 김철수\n번호\t이름\t성별\n1\t박지우\t여\n2\t강하늘\t남\n3\t문가온\t남'), three);
  assert.deepEqual(names('학생\t\t보호자\t\n번호\t이름\t성명\t연락처\n1\t박지우\t박철수\t1\n2\t강하늘\t강민수\t2\n3\t문가온\t문영수\t3'), three);
  assert.deepEqual(readRoster('반\t반장\t부반장\n1반\t박지우\t이솔\n2반\t강하늘\t한지민').rows, [['1반', '반장', '박지우'], ['1반', '부반장', '이솔'], ['2반', '반장', '강하늘'], ['2반', '부반장', '한지민']], '맡은 일이 가로로 적힌 표');
  // '첫 줄은 칸 이름' 을 켰다가 끄면 처음과 같다
  assert.deepEqual(readRoster('3학년 2반 명단\n박지우\n강하늘', { headed: false }).rows, [['박지우'], ['강하늘']]);
});
test('번호와 이름을 옆으로 두 벌 적은 명렬표는 아래로 이어 읽는다', () => {
  const six = ['김나래', '강하늘', '문가온', '박지우', '이솔'];
  for (const text of ['번호\t이름\t\t번호\t이름\n1\t김나래\t\t4\t박지우\n2\t강하늘\t\t5\t이솔\n3\t문가온', '1\t김나래\t4\t박지우\n2\t강하늘\t5\t이솔\n3\t문가온\t\t', '번호\t이름\t비고\t번호\t이름\n1\t김나래\t\t4\t박지우\n2\t강하늘\t\t5\t이솔\n3\t문가온\t회장\t\t']) {
    const r = readRoster(text);
    assert.deepEqual(r.rows.map((row) => [row[0], row[nameColumn(r)]]), six.map((name, i) => [String(i + 1), name]), text);
  }
  assert.deepEqual(readRoster('1모둠\t2모둠\n김나래\t문가온\n강하늘\t').rows, [['1모둠', '김나래'], ['1모둠', '강하늘'], ['2모둠', '문가온']]);
  assert.equal(readRoster('이름\t보호자 이름\n김나래\t김철수\n강하늘\t강민수').rows.length, 2);
});
test('합계 줄과 결번은 학생이 아니고, 이름처럼 보이는 칸이 여럿이면 이름다운 칸을 고른다', () => {
  const names = (text) => { const r = readRoster(text); return r.rows.map((row) => row[nameColumn(r)]); }, two = ['김나래', '강하늘'];
  for (const end of ['남\t7\n여\t5\n계\t12', '3\t결번\n4\t전출', '\t남 1명 여 1명']) assert.deepEqual(names('번호\t이름\n1\t김나래\n2\t강하늘\n' + end), two, end);
  assert.deepEqual(names('이름\n김나래\n강하늘\n합계 2명'), two);
  for (const text of ['소망반\t김나래\n소망반\t강하늘', '1\t남자\t김나래\n2\t남자\t강하늘', '우유\t김나래\n문단속\t강하늘']) assert.deepEqual(names(text), two, text);
  assert.deepEqual(names('1\tAnna Kim\n2\tBatbayar'), ['Anna Kim', 'Batbayar']);
});
test('카톡이나 한글 문서에서 복사한 모양', () => {
  const names = (text) => { const r = readRoster(text); return r.rows.map((row) => row[nameColumn(r)]); }, three = ['김나래', '강하늘', '문가온'];
  for (const text of ['번호\n이름\n1\n김나래\n2\n강하늘\n3\n문가온', '1\n김나래\n2\n강하늘\n3\n문가온', '번호 이름 성별\n1 김나래 여\n2 강하늘 남\n3 문가온 남', '3학년 2반 1번 김나래\n3학년 2반 2번 강하늘\n3학년 2반 3번 문가온',
    '(1) 김나래\n(2) 강하늘\n(3) 문가온', '1번. 김나래\n2번. 강하늘\n3번. 문가온', '30201 김나래\n30202 강하늘\n30203 문가온', '１．김나래\n２．강하늘\n３．문가온', '1.김나래 2.강하늘 3.문가온', '- 김나래\n- 강하늘\n- 문가온', '① 김나래\n② 강하늘\n③ 문가온',
    '김나래, 강하늘, 문가온 (이상 3명)', '1모둠: 김나래, 강하늘\n2모둠: 문가온', '김나래; 강하늘; 문가온', '김나래·강하늘·문가온', '김나래 강하늘 문가온']) assert.deepEqual(names(text), three, text);
  assert.deepEqual(names('김나래 강하늘 문가온\n박지우 이솔 최한결'), [...three, '박지우', '이솔', '최한결']);
  assert.deepEqual(names('사과, 바나나, 포도, 딸기'), ['사과', '바나나', '포도', '딸기'], '낱말 카드');
  assert.deepEqual(names('김나래, 으뜸상, 3학년'), ['김나래'], '수가 섞인 한 줄은 한 명이다');
  // 이름이 아닌 말과, 성과 이름을 띄어 쓴 줄은 한 줄이 하나다
  for (const text of ['빨간 장미\n노란 국화\n하얀 백합', '칠판 닦기\n우유 나르기\n창문 열기', '오징어 볶음\n고등어 구이\n장조림 반찬', '이순신 장군\n세종 대왕\n유관순 열사', '김 민수\n이 하나\n박 정우', '남궁 하늘\n선우 가온', 'apple 사과\nbanana 바나나']) assert.deepEqual(names(text), text.split('\n'), text);
  assert.deepEqual(names('1 김 민수\n2 이 하나\n3 박 정우'), ['김 민수', '이 하나', '박 정우']);
  const t = performance.now(); readRoster(('1' + ' '.repeat(5000) + '\n').repeat(50)); assert.ok(performance.now() - t < 2000, '빈칸이 아주 긴 줄');
});
test('이름만 줄마다 적은 글, 쉼표로 나뉜 글, 한 줄에 죽 적은 이름', () => {
  const names = [['김나래'], ['강하늘'], ['문가온']];
  assert.deepEqual(readRoster('김나래\n\n강하늘\n문가온\n').rows, names);
  assert.deepEqual(readRoster('김나래, 강하늘, 문가온').rows, names);
  assert.deepEqual(readRoster('김나래 강하늘 문가온').rows, names);
  assert.deepEqual(readRoster('이름,역할\n김나래,"칠판, 창문"\n강하늘,우유'), { head: ['이름', '역할'], rows: [['김나래', '칠판, 창문'], ['강하늘', '우유']], headed: true, cut: 0 });
  assert.deepEqual(readRoster('꽃님\n별님').head, ['이름'], '한 칸뿐이면 별명도 이름으로 본다');
  assert.equal(readRoster('').rows.length, 0);
  assert.equal(readRoster(' \n\t\n').rows.length, 0);
});
test('따옴표로 묶인 칸의 줄바꿈과 따옴표를 지킨다(표와 같은 방법)', () => {
  const source = '이름\t내용\n김나래\t"첫 줄\n둘째 ""줄"""\n강하늘\t한 줄';
  assert.deepEqual(readRoster(source).rows, [['김나래', '첫 줄\n둘째 "줄"'], ['강하늘', '한 줄']]);
  assert.deepEqual(splitRows('a\t"b\nc"\nd\te'), [['a', 'b\nc'], ['d', 'e']]);
  assert.deepEqual(gridFromText(source).cells.map((c) => c.text), ['이름', '내용', '김나래', '첫 줄\n둘째 "줄"', '강하늘', '한 줄']);
});
test('첫 줄이 칸 이름인지는 사람이 바꿀 수 있다', () => {
  assert.deepEqual(readRoster('김나래\n강하늘', { headed: true }), { head: ['김나래'], rows: [['강하늘']], headed: true, cut: 0 });
  assert.deepEqual(readRoster('이름\n강하늘', { headed: false }).rows, [['이름'], ['강하늘']]);
  assert.equal(readRoster('이름', {}).rows.length, 0, '칸 이름뿐이면 학생이 없다');
});
test('표의 줄 수 한도(60줄)와 상관없이 500명까지 읽고, 넘은 수를 알린다', () => {
  const r = readRoster(Array.from({ length: 512 }, (_, i) => `${i + 1}\t김나래`).join('\n'));
  assert.equal(r.rows.length, ROSTER_LIMITS.rows);
  assert.equal(r.cut, 12);
});

test('사람 이름처럼 보이는 글과 아닌 글', () => {
  for (const name of ['김나래', '강하늘', '문가온', '박지우', '남궁하늘', '이솔']) assert.ok(looksName(name), name);
  for (const word of ['온바탕초등학교장', '우수상', '이야기', '선생님', '어린이', '모둠', '3학년', '상장', '안내문', '하늘']) assert.ok(!looksName(word), word);
});
test('글 자리: 글상자는 낱말까지, 표는 칸마다(빈칸도), 가려진 칸은 뺀다', () => {
  const t = table([['번호', ''], ['1', '김나래']]);
  t.cells[0].cs = 2;
  const slide = page(text('3학년 2반 김나래'), { t: 'shape', shape: 'rect', x: 50, y: 50, w: 10, h: 10 }, t, text('잠긴 글', { lock: true }));
  const spots = spotsOf(slide);
  assert.deepEqual(spots.map((s) => s.key), ['0', '2:0:0', '2:1:0', '2:1:1', '3']);
  assert.deepEqual(spots[0].words, [{ start: 0, end: 3, text: '3학년' }, { start: 4, end: 6, text: '2반' }, { start: 7, end: 10, text: '김나래' }]);
});

const AWARD = () => page(text('제 2026-15호'), text('상 장'), text('책 읽기 부문 으뜸상'), text('3학년 2반 김나래'), text('위 어린이는 한 해 동안 꾸준히 책을 읽고\n모두에게 본보기가 되었으므로\n이 상장을 드립니다.'), text('2026년 12월 18일'), text('온바탕초등학교장'));
test('상장: 학년 반과 이름과 상 이름을 짐작하고, 학교장과 본문은 건드리지 않는다', () => {
  const slide = AWARD(), roster = readRoster('학년 반\t번호\t이름\t상\n3-1\t7\t박지우\t바른 말상');
  assert.deepEqual(picked(slide, guessSpots(slide, roster)), [['3학년 2반'], [], ['김나래'], ['책 읽기 부문 으뜸상']]);
  const [made] = makeSlides(slide, roster, guessSpots(slide, roster));
  assert.deepEqual(texts(made), ['제 2026-15호', '상 장', '바른 말상', '3학년 1반 박지우', texts(slide)[4], '2026년 12월 18일', '온바탕초등학교장']);
});
test('교장이나 담임의 이름은 학생 이름으로 보지 않는다', () => {
  const roster = readRoster('이름\n박지우');
  assert.deepEqual(picked(page(text('온바탕초등학교장 강하늘'), text('담임 문가온')), guessSpots(page(text('온바탕초등학교장 강하늘'), text('담임 문가온')), roster)), [[]]);
  for (const line of ['12번 어린이는 과정을 마쳤습니다.', '3학년 2반 나의 꿈', '3학년 2반 우리의 약속', '3학년 2반 이름은',
    '교장 강하늘 님', '담임 성명 강하늘', '3학년 2반 강하늘 선생님']) assert.deepEqual(picked(page(text(line)), guessSpots(page(text(line)), roster)), [[]], line);
  const slide = page(text('온바탕초등학교장 강하늘'), text('김나래'));
  assert.deepEqual(picked(slide, guessSpots(slide, roster)), [['김나래']]);
});
test('이름표: 번호와 학년, 반을 따로 적은 명단도 잇는다. 이름을 비워 둔 본은 이름, ○○○, 홍길동 자리를 찾는다', () => {
  const slide = page(text('3학년 2반'), text('12번'), text('김나래')), roster = readRoster('학년\t반\t번호\t성명\n4\t1\t7\t강하늘');
  assert.deepEqual(picked(slide, guessSpots(slide, roster)), [['3학년'], ['2반'], ['12번'], ['김나래']]);
  assert.deepEqual(texts(makeSlides(slide, roster, guessSpots(slide, roster))[0]), ['4학년 1반', '7번', '강하늘']);
  for (const [line, word] of [['이름 : 김나래', '김나래'], ['이름', '이름'], ['○○○ 어린이', '○○○'], ['3학년 2반 홍길동', '홍길동']]) {
    const one = page(text('사물함'), text(line));
    assert.deepEqual(picked(one, guessSpots(one, readRoster('이름\n박지우'))), [[word]], line);
  }
});
test('{칸 이름}이라고 적은 자리가 가장 먼저이고, 그 밖의 칸은 같은 글이 적힌 글상자나 표의 이름표 옆 빈칸에 잇는다', () => {
  const slide = page(text('{역할} 담당 김나래 어린이'), text('비고'), table([['모둠 이름', ''], ['한마디', '']], { head: false }));
  const roster = readRoster('이름\t역할\t비고\t한마디\n박지우\t칠판\t없음\t고마워요');
  const links = guessSpots(slide, roster);
  assert.deepEqual(links.map((refs) => refs.map((r) => r.key)), [['0'], ['0'], ['1'], ['2:1:1']]);
  const [made] = makeSlides(slide, roster, links);
  assert.deepEqual(texts(made), ['칠판 담당 박지우 어린이', '없음']);
  assert.equal(made.items[2].cells[3].text, '고마워요');
});
test('같은 이름이 여러 번 나오면 모두 바꾸고 토씨를 맞춘다. 수뿐인 글은 그 자리만 바꾼다', () => {
  const slide = page(text('김나래'), text('김나래가 만든 이름표예요. 김나래는 웃어요.'), text('김나래꽃'), text('7'), text('7'));
  const roster = readRoster('이름\n강하늘'), made = makeSlides(slide, roster, guessSpots(slide, roster))[0];
  assert.deepEqual(texts(made).slice(0, 3), ['강하늘', '강하늘이 만든 이름표예요. 강하늘은 웃어요.', '김나래꽃']);
  assert.equal(sameWords(slide, { key: '3', start: 0, end: 1 }).length, 1);
});
test('번, 학년, 반은 명단에 수만 있어도 지킨다', () => {
  assert.equal(valueFor('12번', '7'), '7번');
  assert.equal(valueFor('12번', '7번'), '7번');
  assert.equal(valueFor('3학년', '5'), '5학년');
  assert.equal(valueFor('제 2026-15호', '3'), '제 2026-3호');
  assert.equal(valueFor('3학년 2반', '4-10'), '4학년 10반');
  assert.equal(valueFor('김나래', '강하늘'), '강하늘');
  assert.equal(valueFor('12번', ''), '', '빈 값이면 단위까지 지운다');
});
test('한 글상자에 두 칸을 이어도 부분 서식이 제 글자를 따라간다', () => {
  const slide = page(text('3학년 2반 김나래 어린이', { runs: [{ s: 0, e: 3, c: '#c2410c' }, { s: 7, e: 10, b: true }, { s: 11, e: 14, u: true }] }));
  const roster = readRoster('학년 반\t이름\n10-12\t남궁하늘');
  const { page: made, marks } = makeSlide(slide, roster, 0, [[{ key: '0', start: 0, end: 6 }], [{ key: '0', start: 7, end: 10 }]]);
  const it = made.items[0], of = (key) => { const run = it.runs.find((r) => r[key]); return it.text.slice(run.s, run.e); };
  assert.equal(it.text, '10학년 12반 남궁하늘 어린이');
  assert.equal(of('b'), '남궁하늘');
  assert.equal(of('u'), '어린이');
  assert.deepEqual(marks.map((m) => [it.text.slice(m.start, m.end), m.from, m.to, m.col]), [['10학년 12반', 0, 6, 0], ['남궁하늘', 7, 10, 1]]);
});
test('빈 값이면 본의 글이 남지 않고 비워진다', () => {
  const slide = page(text('우수상'), text('김나래')), roster = readRoster('이름\t상\n강하늘\t'), [made] = makeSlides(slide, { ...roster, head: ['이름', '상'], rows: [['강하늘', '']] }, [[{ key: '1', start: 0, end: 3 }], [{ key: '0', start: 0, end: 3 }]]);
  assert.deepEqual(texts(made), ['', '강하늘']);
});
test('긴 글도 잘리지 않는다', () => {
  const slide = page(text('내용')), long = '맡은 일을 끝까지 해내는 모습이 참 듬직해요. '.repeat(12).trim();
  assert.equal(makeSlides(slide, { head: ['내용'], rows: [[long]], headed: true }, [[{ key: '0', start: 0, end: 2 }]])[0].items[0].text, long);
});
test('만든 장의 이름표는 서로 겹치지 않고, 연결선은 제 장의 조각을 잇는다. 본은 그대로다', () => {
  const base = page(text('김나래'), { t: 'shape', shape: 'rect', x: 20, y: 20, w: 10, h: 10 });
  const slide = { ...base, items: [...base.items.map((it, i) => ({ ...it, id: `etest000${i + 1}` })), { t: 'link', id: 'etest0003', from: 'etest0001', to: 'etest0002' }], id: 'ptest0001', notes: '노트', topic: '우리 반', activity: { id: 'atest0001', kind: 'quiz' } };
  const was = JSON.stringify(slide), roster = readRoster('이름\n박지우\n강하늘\n문가온'), made = makeSlides(slide, roster, guessSpots(slide, roster));
  const ids = made.flatMap((s) => [s.id, s.activity.id, ...s.items.map((it) => it.id)]);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(!ids.some((id) => ['ptest0001', 'atest0001', 'etest0001', 'etest0002', 'etest0003'].includes(id)));
  assert.equal(JSON.stringify(slide), was);
  for (const s of made) { assert.equal(hasNames(s), true); assert.equal(s.notes, '노트'); assert.equal(s.origin.pageId, 'ptest0001'); const line = s.items.find((it) => it.t === 'link'); assert.deepEqual([line.from, line.to], [s.items[0].id, s.items[1].id]); }
  assert.deepEqual(made.map((s) => s.topic), ['우리 반', undefined, undefined], '주제는 첫 장에만 둔다');
});
test('이름이 들었다는 표시는 저장하고 다시 읽어도 남는다. 명단은 장에 적히지 않는다', () => {
  const slide = page(text('김나래')), roster = readRoster('이름\t연락처\n박지우\t000-0000'), made = makeSlides(slide, roster, guessSpots(slide, roster));
  const saved = cleanRecord({ id: 'dtest0001', name: '이름표', ratio: '16:9', slides: [slide, ...made] });
  assert.deepEqual(saved.slides.map(hasNames), [false, true]);
  assert.ok(!JSON.stringify(saved).includes('000-0000'), '잇지 않은 칸은 장에 들어가지 않는다');
});
test('상과 모둠, 맡은 일, 꿈과 칭찬만 든 글에는 이름 표시를 하지 않는다. 생일과 별명, 학생 이름이 든 값에는 한다', () => {
  const slide = page(text('김나래'), text('보기 글'));
  const marked = (head, one, two) => { const roster = readRoster(`번호\t이름\t${head}\n1\t박지우\t${one}\n2\t남궁하늘\t${two}`); return makeSlides(slide, roster, [[], [{ key: '0', start: 0, end: 3 }], [{ key: '1', start: 0, end: 4 }]]).map(nameTexts); };
  for (const [head, one, two] of [['상', '우수상', '으뜸상'], ['모둠', '햇살', '바람'], ['반', '햇살반', '기쁨반'], ['맡은 일', '칠판 지우기', '우유 나르기'], ['1인 1역', '칠판지기', '우유 당번'], ['직책', '학급회장', '부회장'], ['꿈', '과학자', '요리사'], ['취미', '축구', '그림 그리기'], ['칭찬', '이야기를 잘 들어요', '정리를 잘해요']]) assert.deepEqual(marked(head, one, two), [['박지우'], ['남궁하늘']], head);
  for (const [head, one, two] of [['생일', '3월 5일', '4월 6일'], ['별명', '책벌레', '웃음꽃'], ['모둠 이름', '박지우 팀', '남궁하늘 팀']]) assert.deepEqual(marked(head, one, two), [['박지우', one], ['남궁하늘', two]], head);
});
test('사진처럼 긴 글은 장마다 새로 적지 않고 함께 쓴다', () => {
  const url = `data:image/png;base64,${'A'.repeat(1000)}`, slide = page(text('김나래'), { t: 'image', url, x: 50, y: 50, w: 20, ratio: 1 });
  assert.equal(copyPage(slide).items[1]?.url, slide.items[1]?.url);
});

test('자리표: 이름이라고 적힌 칸을 왼쪽 위부터 채우고, 남은 칸은 비운다', () => {
  const slide = page(table([['이름', '', '이름'], ['이름', '', '이름']], { head: false })), out = fillTable(slide, 0, ['김나래', ' ', '강하늘', '문가온']);
  assert.deepEqual([out.filled, out.left, out.empty], [3, 0, 1]);
  assert.deepEqual(cells(out.slide), ['김나래', '', '강하늘', '문가온', '', '']);
  assert.equal(hasNames(out.slide), true);
  assert.deepEqual(cells(slide), ['이름', '', '이름', '이름', '', '이름'], '본은 그대로다');
  assert.equal(fillTable(slide, 0, ['가', '나', '다', '라', '마', '바']).left, 2);
});
test('자리표의 칸은 학생마다 한 장을 만들 때의 이름 자리로 짐작하지 않는다', () => {
  const slide = page(table([['이름', '', '이름'], ['이름', '', '이름']], { head: false }));
  assert.equal(seatsOf(slide, 0).named, true);
  assert.deepEqual(guessSpots(slide, readRoster('이름\n박지우')), [[]]);
});
test('이름을 채워 둔 자리표는 그 칸을 다시 쓴다(통로 칸은 비워 둔다)', () => {
  const slide = page(table([['이름', '', '이름'], ['이름', '', '이름'], ['이름', '', '이름']], { head: false }));
  const first = fillTable(slide, 0, ['김나래', '강하늘', '문가온', '박지우', '이솔']).slide;
  assert.deepEqual(cells(fillTable(first, 0, ['최은우', '한지민', '오세린', '윤서', '조하린', '황시우']).slide), ['최은우', '', '한지민', '오세린', '', '윤서', '조하린', '', '황시우']);
});
test('자리표와 1인 1역 틀: 덜 채운 뒤 다시 섞어도 통로나 다른 칸에 이름이 들어가지 않는다. 저장하고 다시 읽어도 같다', () => {
  const people = Array.from({ length: 40 }, (_, i) => '가나다라마바사아자차'[i % 10] + '가나다라'[Math.floor(i / 10)] + '온');
  let seen = 0;
  for (const layout of DOC_LAYOUTS) {
    const [w, h] = (layout.ratio || '210:297').split(':').map(Number), slide = cleanDesign({ bg: '#ffffff', items: layout.items(w / h) });
    slide.items.forEach((it, i) => {
      const first = it.t === 'table' ? seatsOf(slide, i) : { named: false };
      if (!first.named) return;
      seen++;
      for (const n of [2, 5, 17, 24]) {
        const filled = cleanDesign(structuredClone(fillTable(slide, i, people.slice(0, n)).slide));
        assert.deepEqual(seatsOf(filled, i), first, `${layout.id} ${n}명`);
        assert.deepEqual(cells(fillTable(filled, i, people).slide, i), cells(fillTable(slide, i, people).slide, i), `${layout.id} ${n}명 뒤에 다시`);
      }
    });
  }
  assert.ok(seen >= 3, '이름 칸이 있는 틀 ' + seen);
  // 긴 이름 때문에 줄어든 칸은 다음에 처음 크기에서 다시 맞춘다
  const first = fillTable(page(table([['이름', '', '이름']], { head: false })), 0, ['이알렉산드리아나']).slide;
  first.items[0].cells[0].z = 0.6;
  const next = fillTable(first, 0, ['이솔']).slide.items[0].cells[0];
  assert.deepEqual([next.text, next.z], ['이솔', undefined]);
});
test('직접 만든 표도 두 번째부터는 처음에 쓴 칸을 그대로 쓴다. 드문 이름이 들어 있어도 남거나 겹치지 않는다', () => {
  const people = ['김나래', '강하늘', 'Anna Kim', '응우옌티란', '박지우', '이솔'];
  for (const rows of [[['', '', ''], ['', '', '']], [['번호', '이름', '비고'], ...people.map((_, i) => [String(i + 1), '', ''])]]) {
    const slide = page(table(rows, { head: rows.length > 2 })), once = (list) => fillTable(slide, 0, list).slide;
    for (const first of [people, people.slice(0, 3)]) {
      const again = fillTable(cleanDesign(structuredClone(once(first))), 0, people.toReversed());
      assert.deepEqual([again.filled, again.left], [6, 0]);
      assert.deepEqual(cells(again.slide), cells(once(people.toReversed())));
    }
  }
});
test('칸이 모자라 자리표 아래에 줄을 더하면 그 줄도 자리가 된다', () => {
  const slide = page(table([['이름', '', '이름'], ['이름', '', '이름'], ['', '', '']], { head: false }));
  assert.deepEqual(cells(fillTable(slide, 0, ['김나래', '강하늘', '문가온', '박지우', '이솔', '최한결']).slide), ['김나래', '', '강하늘', '문가온', '', '박지우', '이솔', '', '최한결']);
});
test('손으로 바꾼 글자 크기는 이름을 다시 넣어도 그대로이고, 이름을 채운 표를 다른 장에 붙이면 그 장에도 이름 표시가 생긴다', () => {
  const first = fillTable(page(table([['이름', '', '이름']], { head: false })), 0, ['김나래', '강하늘']).slide, t = first.items[0];
  const small = { ...first, items: [styleTable(t, { r1: 0, c1: 0, r2: 0, c2: 2 }, { size: t.size * 0.7 })] };
  assert.equal(fillTable(small, 0, ['문가온', '박지우']).slide.items[0].cells[0].z, 0.7);
  const pasted = cleanDesign({ bg: '#ffffff', items: [structuredClone(t)] });
  assert.equal(hasNames(pasted), true);
  assert.equal(hasNames(cleanDesign({ bg: '#ffffff', items: [table([['이름', '이름']])] })), false);
});
test('번호가 적힌 두 벌 명렬표는 번호 차례로 채운다', () => {
  for (const more of [{ hr: true }, {}]) {
  const slide = page(table([['번호', '이름', '번호', '이름'], ['1', '', '3', ''], ['2', '', '4', '']], more));
  const out = fillTable(slide, 0, ['김나래', '강하늘', '문가온', '박지우']).slide;
  assert.deepEqual(cells(out), ['번호', '이름', '번호', '이름', '1', '김나래', '3', '문가온', '2', '강하늘', '4', '박지우']);
  assert.deepEqual(cells(fillTable(out, 0, ['이솔', '최한결']).slide).slice(4), ['1', '이솔', '3', '', '2', '최한결', '4', '']);
  }
});
test('자리표: 첫 줄을 색칠한 표와 한 칸씩 띄운 표도 자리로 보고, 교탁과 빈자리에는 이름을 넣지 않는다', () => {
  const four = ['김나래', '강하늘', '문가온', '박지우'];
  assert.deepEqual(cells(fillTable(page(table([['이름', '', '이름'], ['이름', '', '이름']], { hr: true })), 0, four).slide), ['김나래', '', '강하늘', '문가온', '', '박지우']);
  assert.deepEqual(cells(fillTable(page(table([['이름', '', '이름', ''], ['이름', '', '이름', '']])), 0, four).slide), ['김나래', '', '강하늘', '', '문가온', '', '박지우', '']);
  const made = fillTable(page(table([['이름', '교탁', '이름'], ['이름', '통로', '이름']])), 0, four).slide, t = structuredClone(made.items[0]);
  t.cells[5].text = '빈자리';
  assert.deepEqual(cells(fillTable({ ...made, items: [t] }, 0, ['이솔', '최한결', '윤서아', '정도윤']).slide), ['이솔', '교탁', '최한결', '윤서아', '통로', '빈자리']);
});
test('이름이라고 적힌 칸이 없으면 머리 줄과 적힌 칸을 빼고 빈칸을 채운다', () => {
  const slide = page(table([['월', '화'], ['', '청소'], ['', '']], { head: true }));
  assert.deepEqual(cells(fillTable(slide, 0, ['김나래', '강하늘', '문가온']).slide), ['월', '화', '김나래', '청소', '강하늘', '문가온']);
});
test('명렬표: 이름 줄 아래의 빈칸에만 넣고 다른 칸은 비워 둔다', () => {
  const slide = page(table([['번호', '이름', '비고'], ['1', '', ''], ['2', '', '']], { head: true }));
  assert.deepEqual(cells(fillTable(slide, 0, ['김나래', '강하늘']).slide), ['번호', '이름', '비고', '1', '김나래', '', '2', '강하늘', '']);
});
test('순서를 섞어도 모두 한 번씩 들어가고, 가려진 칸은 쓰지 않는다', () => {
  const t = table([['', '', ''], ['', '', '']], { head: false }); t.cells[0].cs = 2;
  const slide = page(t), names = ['김나래', '강하늘', '문가온', '박지우', '이솔'];
  assert.equal(seatsOf(slide, 0).cells.length, 5);
  const out = fillTable(slide, 0, names, { shuffle: true, random: () => 0 }), got = cells(out.slide).filter(Boolean);
  assert.notDeepEqual(got, names);
  assert.deepEqual(got.slice().sort(), names.slice().sort());
  assert.deepEqual(names, ['김나래', '강하늘', '문가온', '박지우', '이솔'], '받은 목록은 그대로다');
  assert.deepEqual(seatsOf(slide, 9), { cells: [], named: false });
});

test('학교 문서 틀 모두에서 짐작이 오류 없이 돌고, 상장과 이름표는 이름 자리를 찾는다', () => {
  const roster = readRoster('학년 반\t번호\t이름\t상\t역할\n3-2\t1\t박지우\t우수상\t칠판');
  for (const layout of DOC_LAYOUTS) {
    const [w, h] = (layout.ratio || '16:9').split(':').map(Number), slide = cleanDesign({ bg: layout.bg, items: layout.items(w / h) }), links = guessSpots(slide, roster);
    assert.equal(links.length, 5);
    const at = makeSlides(slide, roster, links)[0];
    assert.equal(at.items.length, slide.items.length, layout.id);
    if (/^doc-(?:award|card-(?:name|desk|locker))/.test(layout.id)) assert.ok(links[nameColumn(roster)].length, `${layout.id} 이름 자리`);
  }
});
test('한 글자씩 띄어 쓴 이름 자리도 한 자리로 찾고, 넣는 이름도 그만큼 띄운다', () => {
  const roster = readRoster('번호\t이름\n7\t박지우\n8\t남궁하늘');
  for (const [line, word, made] of [['홍 길 동', '홍 길 동', '박 지 우'], ['○ ○ ○', '○ ○ ○', '박 지 우'], ['3학년 2반 홍 길 동', '홍 길 동', '3학년 2반 박 지 우'], ['홍 길 동에게', '홍 길 동', '박 지 우에게']]) {
    const slide = page(text(line), text('12번')), links = guessSpots(slide, roster);
    assert.deepEqual(picked(slide, links), [['12번'], [word]], line);
    assert.deepEqual(texts(makeSlides(slide, roster, links)[0]), [made, '7번'], line);
  }
  assert.equal(valueFor('홍 길 동', '박지우'), '박 지 우'); assert.equal(valueFor('홍길동', '박지우'), '박지우'); assert.equal(valueFor('홍 길 동', 'Anna Lee'), 'Anna Lee');
  // '이 름' 이라고 띄어 적은 표의 칸은 그 옆의 빈칸이 자리다
  const form = page(table([['이 름', ''], ['번 호', '']]));
  assert.deepEqual(guessSpots(form, roster).map((refs) => refs[0]?.key), ['0:1:1', '0:0:1']);
  // '2 반 7 번' 의 반과 번은 이름의 글자가 아니다
  assert.deepEqual(spotsOf(page(text('2 반 7 번')))[0].words.map((w) => w.text), ['2', '반', '7', '번']);
});
test('글에 그 이름이 남았는지: 고쳐 쓰는 중에는 남은 것으로, 지우고 다른 말을 쓰면 없는 것으로 본다', () => {
  for (const [now, from, want] of [['김나래', '김나래', true], ['김나', '김나래', true], ['김 나 래', '김나래', true], ['수업 안내', '김나래', false], ['', '김나래', false], ['3학년 2반', '3학년 2반 김나래', false], ['3학년 2반 강하늘', '3학년 2반 강하늘', true],
    ['나래야 생일 축하해', '김나래', true], ['학생: 박나래', '김나래', true], ['학급 임원: 이 준', '회장 이 준', true], ['이번 주 도우미: 이 준', '이 준\n박 솔', true], ['회장 선거', '이 준', false]]) assert.equal(nameLeft(now, from), want, `${now} | ${from}`);
});
test('이름표까지 띄어 쓴 줄은 이름만 바꾸고, 한 장만 꾸며 둔 학생의 장도 같은 본으로 만든 장으로 본다', () => {
  for (const line of ['성 명   홍 길 동', '이 름  ○ ○ ○']) {
    const slide = page(text(line), text('12번')), list = readRoster('번호\t이름\n1\t강하늘\n2\t문가온');
    assert.equal(spotsOf(slide)[0].words.length, 2, line);
    assert.match(makeSlide(slide, list, 0, guessSpots(slide, list)).page.items[0].text, /^(?:성 명|이 름) +강 하 늘$/);
  }
  const at = (x, more = {}) => ({ t: 'text', x, y: 50, w: 50, size: 8, text: '글', ...more }), card = { items: [at(50), at(20), at(80)] };
  assert.equal(alike(card, { items: [...card.items, at(50)] }), true, '글상자를 하나 더한 장');
  assert.equal(alike(card, { items: [at(50, { text: '다른 이름' }), at(20), at(80)] }), true);
  assert.equal(alike(card, { items: [at(50), at(10), at(30), at(70), at(90)] }), false, '다른 본');
  assert.equal(alike(card, { items: [] }), false);
});
test('보기 이름이 그대로 있으면 거기가 이름 자리다: 본문의 3학년 구구단이나 우리 반 지킴이는 아니다', () => {
  const words = (...texts) => ({ items: texts.map((text, i) => ({ t: 'text', x: 50, y: 20 + i * 15, w: 60, size: 6, text })) }), two = readRoster('번호\t이름\n7\t박서준\n15\t강하늘');
  const made = (...texts) => { const page = words(...texts), links = guessSpots(page, two); return makeSlide(page, two, 0, links).page.items.map((it) => it.text); };
  assert.deepEqual(made('김나래', '위 학생은 3학년 구구단 외우기 대회에서', '12번'), ['박서준', '위 학생은 3학년 구구단 외우기 대회에서', '7번']);
  assert.deepEqual(made('우리 반 지킴이', '3학년 2반', '김나래'), ['우리 반 지킴이', '3학년 2반', '박서준']);
  assert.deepEqual(made('김나래의 자리'), ['박서준의 자리']);
  assert.deepEqual(made('사랑하는 김나래에게'), ['사랑하는 박서준에게']);
  assert.deepEqual(made('이름:김나래'), ['이름:박서준']);
  assert.deepEqual(made('김나래야, 생일 축하해!'), ['박서준아, 생일 축하해!'], '토씨를 받침에 맞춘다');
  for (const [word, want] of [['김나래와', '김나래'], ['김나래(3학년)', '김나래'], ['김나래♡', '김나래'], ['김나래입니다', '김나래'], ['○○○의', '○○○'], ['이솔의', '이솔'], ['이은이', '이은이'], ['이가을', '이가을'], ['김사랑', '김사랑'], ['이름:김나래', '김나래'], ['응우옌티란', '응우옌티란']]) assert.equal(bare({ text: word, start: 0, end: word.length }, true).text, want, word);
  assert.deepEqual(made('소망반 이도담'), ['소망반 박서준']);
  assert.deepEqual(made('3학년 2반 이도담'), ['3학년 2반 박서준']);
});
test('금상, 은상처럼 짧은 상 이름도 학생마다 바뀐다', () => {
  const list = readRoster('번호\t이름\t상\n1\t박서준\t금상\n2\t강하늘\t은상\n3\t문가온\t대상'), page = (text) => ({ items: [{ t: 'text', x: 50, y: 20, w: 60, size: 8, text }, { t: 'text', x: 50, y: 50, w: 60, size: 10, text: '김나래' }] });
  for (const text of ['금상', '대상', '동상', '금 상', '글짓기 대상']) assert.deepEqual([0, 1, 2].map((r) => makeSlide(page(text), list, r, guessSpots(page(text), list)).page.items[0].text.replace(/ /g, '')), ['금상', '은상', '대상'], text);
});
