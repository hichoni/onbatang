// 붙인 글의 모양마다 명단을 바르게 읽는지: 표, 번호를 적은 줄, 옆으로 적은 이름, 모둠마다 한 줄, 한글 문서의 표, 그리고 이름이 아닌 글.
import test from 'node:test';
import assert from 'node:assert/strict';
import { addPupil, dropPupil, kindOf, nameColumn, readRoster } from '../app/roster-read.js';

const names = (text, more) => { const r = readRoster(text, more), c = nameColumn(r); return r.rows.map((row) => row[c]); };
const three = ['김나래', '강하늘', '문가온'], six = [...three, '박지우', '이솔', '최한결'];
const same = (cases) => { for (const [what, text, want] of cases) assert.deepEqual(names(text), want, what); };

test('모둠마다 한 줄로 적은 글과 표는 학생마다 한 줄로 편다', () => {
  same([
    ['쌍점과 빈칸', '1모둠: 김나래 강하늘 문가온\n2모둠: 박지우 이솔 최한결', six],
    ['쌍점과 쉼표', '1모둠: 김나래, 강하늘, 문가온\n2모둠: 박지우, 이솔, 최한결', six],
    ['쌍점 없이', '1모둠 김나래, 강하늘, 문가온\n2모둠 박지우, 이솔, 최한결', six],
    ['탭', '1모둠\t김나래\t강하늘\t문가온\n2모둠\t박지우\t이솔\t최한결', six],
    ['한 칸에 쉼표로', '모둠\t모둠원\n1모둠\t김나래, 강하늘, 문가온\n2모둠\t박지우, 이솔, 최한결', six],
    ['모둠 이름이 한 줄', '1모둠\n김나래\n강하늘\n문가온\n2모둠\n박지우\n이솔\n최한결', six],
  ]);
  assert.deepEqual(readRoster('모둠\t이끎이\t기록이\n1모둠\t김나래\t강하늘\n2모둠\t문가온\t박지우').rows, [['1모둠', '이끎이', '김나래'], ['1모둠', '기록이', '강하늘'], ['2모둠', '이끎이', '문가온'], ['2모둠', '기록이', '박지우']]);
});

test('반이 세로줄인 표는 반마다 이어 붙이고 반을 함께 적는다', () => {
  const r = readRoster('번호\t1반\t2반\n1\t김나래\t박지우\n2\t강하늘\t이솔\n3\t문가온\t최한결');
  assert.deepEqual(r.head, ['반', '번호', '이름']);
  assert.deepEqual(r.rows, [['1반', '1', '김나래'], ['1반', '2', '강하늘'], ['1반', '3', '문가온'], ['2반', '1', '박지우'], ['2반', '2', '이솔'], ['2반', '3', '최한결']]);
  assert.deepEqual(names('3-1\t3-2\n김나래\t박지우\n강하늘\t이솔\n문가온\t최한결'), six);
});

test('두 벌로 나뉜 명렬표는 잇고, 보호자가 든 칸은 학생으로 치지 않는다', () => {
  same([
    ['두 벌', '번호\t이름\t번호\t이름\n1\t김나래\t4\t박지우\n2\t강하늘\t5\t이솔\n3\t문가온\t6\t최한결', six],
    ['칸 이름 없이 번호가 이어짐', '1\t김나래\t4\t박지우\n2\t강하늘\t5\t이솔\n3\t문가온\t6\t최한결', six],
    ['반마다 1번부터', '1\t김나래\t1\t박지우\n2\t강하늘\t2\t이솔\n3\t문가온\t3\t최한결', six],
    ['번호가 옆으로 이어짐', '번호\t이름\t번호\t이름\n1\t김나래\t2\t강하늘\n3\t문가온\t4\t박지우', six.slice(0, 4)],
    ['학생 정보와 보호자 정보', '학생 정보\t\t보호자 정보\t\n성명\t생년월일\t성명\t연락처\n김나래\t3.2\t김철수\t111\n강하늘\t4.5\t강민수\t222', three.slice(0, 2)],
    ['학생과 보호자', '이름\t보호자\n김나래\t김철수\n강하늘\t강민수', three.slice(0, 2)],
    ['자리표를 복사한 것', '김나래\t강하늘\t\t문가온\n박지우\t이솔\t교탁\t최한결', six],
  ]);
});

test('합계, 결번, 전출, 되풀이된 칸 이름은 빼고 뺀 글을 알린다', () => {
  const r = readRoster('번호\t이름\n1\t김나래\n2\t결번\n3\t강하늘\n번호\t이름\n4\t문가온\n5\t(전출)\n계\t3명\n\t이하 여백');
  assert.deepEqual(r.rows.map((row) => row[1]), three);
  assert.deepEqual(r.left.map((v) => [v.text, v.at, v.name]), [['결번', 1, false], ['(전출)', 3, false], ['이하 여백', 3, false]]);
  assert.deepEqual(names('이름\n이상원1\n이상원2\n강하늘'), ['이상원1', '이상원2', '강하늘'], '같은 이름을 가른 수는 지킨다');
  assert.deepEqual(names('100원\n500원\n만원'), ['100원', '500원', '만원'], '이름이 아닌 명단에서는 빼지 않는다');
});

test('번호를 앞에 적은 줄: 띄어 쓴 이름, 성별, 반, 한 줄에 여럿', () => {
  same([
    ['점', '1. 김나래\n2. 강하늘\n3. 문가온', three],
    ['붙여 쓴 번호', '1김나래\n2강하늘\n3문가온', three],
    ['한 글자씩 띄움', '1. 김 나 래\n2. 강 하 늘\n3. 이 솔', ['김 나 래', '강 하 늘', '이 솔']],
    ['첫 글자가 남', '1 김 승 준\n2 남 예 은', ['김 승 준', '남 예 은']],
    ['반과 번호와 성별', '3학년 2반 1번 김나래 여\n3학년 2반 2번 강하늘 남', three.slice(0, 2)],
    ['한 줄에 두 명', '1 김나래 4 박지우\n2 강하늘 5 이솔\n3 문가온 6 최한결', six],
    ['한 줄에 모두', '1. 김나래 2. 강하늘 3. 문가온', three],
    ['번호가 뒤에', '김나래 1\n강하늘 2\n문가온 3', three],
    ['외국 이름', '1. 응우옌 티 란\n2. Anna Kim\n3. 김나래\n4. 강하늘\n5. 문가온', ['응우옌 티 란', 'Anna Kim', ...three]],
  ]);
  assert.deepEqual(readRoster('1. 김나래 여\n2. 강하늘 남').rows, [['1', '김나래', '여'], ['2', '강하늘', '남']]);
});

test('옆으로 적은 이름과 메신저에서 복사한 글', () => {
  same([
    ['쉼표', '김나래, 강하늘, 문가온', three], ['빈칸', '김나래 강하늘 문가온', three], ['가운뎃점', '김나래·강하늘·문가온', three],
    ['제목과 합계', '3학년 2반 명단\n김나래, 강하늘, 문가온 이상 3명입니다.', three],
    ['앞말', '명단: 김나래, 강하늘, 문가온', three],
    ['대화 시각', '[김나래] [오전 9:12] 김나래, 강하늘\n[김나래] [오전 9:13] 문가온, 박지우', six.slice(0, 4)],
    ['글머리표', '• 김나래\n• 강하늘\n• 문가온', three],
    ['세로줄 표', '| 번호 | 이름 |\n| --- | --- |\n| 1 | 김나래 |\n| 2 | 강하늘 |', three.slice(0, 2)],
  ]);
  assert.deepEqual(readRoster('김나래 - 으뜸상\n강하늘 - 버금상').rows, [['김나래', '으뜸상'], ['강하늘', '버금상']]);
});

test('한글 문서의 표를 칸마다 한 줄로 붙여도 줄을 다시 모은다', () => {
  const r = readRoster('3학년 2반 명렬표\n번호\n이름\n하교 방법\n1\n김나래\n걷기\n2\n강하늘\n\n3\n문가온\n버스');
  assert.deepEqual(r.rows, [['1', '김나래', '걷기'], ['2', '강하늘', ''], ['3', '문가온', '버스']]);
  assert.deepEqual(names('이름\n생일\n김나래\n3.2\n강하늘\n4.5'), three.slice(0, 2));
});

test('낱말과 문장은 나누거나 빼지 않는다', () => {
  for (const text of ['3 + 4 =\n5 + 2 =', '1 cm\n10 mm', '1392 조선 건국\n1443 훈민정음', '친구를 만나면, 먼저 인사해요\n복도에서는, 천천히 걸어요', '고마워, 친구야', '강아지 고양이 송아지', '학교\n교실\n운동장', '전화\n편지\n문자', '입학\n전학\n졸업', '조선 1392년\n고려 918년', '제목: 가을 소풍\n장소: 안동'])
    assert.deepEqual(names(text), text.split('\n'), text);
  assert.deepEqual(names('사과, 바나나, 포도'), ['사과', '바나나', '포도']);
  assert.deepEqual(names('1. 친구를 도와요\n2. 먼저 인사해요'), ['친구를 도와요', '먼저 인사해요']);
  assert.deepEqual(readRoster('school\t학교\nbook\t책').rows, [['school', '학교'], ['book', '책']]);
});

test('읽는 방법을 정해 주면 그대로 따르고, 다른 칸에 모여 있는 이름을 알린다', () => {
  const text = '이름\t친한 친구\n김나래\t강하늘\n문가온\t박지우';
  assert.deepEqual(names(text, { way: 'names' }), ['김나래', '강하늘', '문가온', '박지우']);
  assert.deepEqual(names('김나래, 강하늘\n문가온', { way: 'lines' }), ['김나래, 강하늘', '문가온']);
  assert.equal(readRoster('사과\n포도', { way: 'names' }).rows.length, 0);
  assert.deepEqual(readRoster('김나래\t김철수\n강하늘\t강민수').aside, [{ head: '2번 칸', names: ['김철수', '강민수'] }], '칸 이름이 없는 다른 이름 칸');
  assert.ok(!('aside' in readRoster('번호\t이름\t짝\n1\t김나래\t강하늘\n2\t강하늘\t김나래')) && !('left' in readRoster('번호\t이름\n1\t김나래\n2\t강하늘')));
});

test('아주 길거나 빈칸이 많은 글도 오래 걸리지 않는다', () => {
  const start = performance.now();
  for (const text of [Array.from({ length: 30 }, (_, i) => `${i + 1}\t김나래${'\t'.repeat(16383)}`).join('\n'), `${' '.repeat(200000)}김나래`, '김나래 이상 1'.repeat(8000), '\n'.repeat(50000), '가,'.repeat(50000), '1. '.repeat(30000), '"'.repeat(50000)]) readRoster(text);
  assert.ok(performance.now() - start < 4000);
});

test('드문 성과 외국 이름이 섞여도, 조로 끝나는 이름이어도 빠뜨리지 않는다', () => {
  same([
    ['빈칸', '김나래 강하늘 라온유\n피하준 이솔 최한결', ['김나래', '강하늘', '라온유', '피하준', '이솔', '최한결']],
    ['외국 이름', '1모둠: 김나래 강하늘 소피아\n2모둠: 박지우 이솔 최한결', ['김나래', '강하늘', '소피아', '박지우', '이솔', '최한결']],
    ['쉼표를 빠뜨림', '김나래, 강하늘 문가온, 박지우', six.slice(0, 4)],
    ['조로 끝나는 이름', '번호\t이름\n1\t김나래\n2\t이은조\n3\t박민조', ['김나래', '이은조', '박민조']],
    ['첫 줄이 회장', '바트바야르\t회장\n강하늘\t부회장\n문가온\t부회장', ['바트바야르', '강하늘', '문가온']],
    ['성을 따로', '번호\t성\t이름\n1\t김\t나래\n2\tNguyen\tVan An', ['김나래', 'Nguyen Van An']],
    ['번호를 빠뜨린 줄', '1. 김나래\n2. 강하늘\n라온유\n4. 문가온', ['김나래', '강하늘', '라온유', '문가온']],
  ]);
});

test('여러 벌, 반마다 세로줄, 가로로 적은 표와 설문 결과', () => {
  const pair = (a, b) => `${a}\n1\t김나래\t51\t박지우\n2\t강하늘\t52\t이솔\n3\t문가온\t53\t최한결${b || ''}`;
  same([
    ['남학생과 여학생', pair('번호\t남학생\t번호\t여학생'), six],
    ['끝의 비고', pair('번호\t이름\t번호\t이름\t비고'), six],
    ['이름 칸이 셋', '모둠\t이름\t이름\t이름\n1모둠\t김나래\t강하늘\t문가온\n2모둠\t박지우\t이솔\t최한결', six],
    ['팀원1, 2, 3', '팀명\t팀원1\t팀원2\t팀원3\t지도교사\n번개\t김나래\t강하늘\t문가온\t박교사\n바람\t박지우\t이솔\t최한결\t박교사', six],
    ['반마다, 담임과 합계', '번호\t1반(3명)\t2반(3명)\t비고\n담임\t박교사\t이교사\t\n1\t김나래\t박지우\t\n2\t강하늘\t이솔\t\n3\t문가온\t최한결\t\n합계\t3명\t3명\t', six],
    ['학년마다', '1학년: 김나래, 강하늘, 문가온\n2학년: 박지우, 이솔, 최한결', six],
    ['가로', '번호\t1\t2\t3\t4\t5\t6\n이름\t김나래\t강하늘\t문가온\t박지우\t이솔\t최한결', six],
    ['칸마다 번호와 이름', '1 김나래\t2 강하늘\t3 문가온\n4 박지우\t5 이솔\t6 최한결', six],
    ['설문', '타임스탬프\t학생 이름을 적어 주세요\t희망\n2027. 3. 2\t김나래\t바둑\n2027. 3. 2\t강하늘\t축구', three.slice(0, 2)],
    ['점검표', '번호\t이름\t1\t2\t3\n1\t김나래\tO\t\tO\n2\t강하늘\t\tO\t', three.slice(0, 2)],
    ['한글 표, 전학 간 번호가 빔', '번호\n이름\n1\n김나래\n2\n강하늘\n4\n문가온\n5\n박지우', six.slice(0, 4)],
    ['한글 표, 반마다 1번부터', '번호\n이름\n1\n김나래\n2\n강하늘\n1\n문가온\n2\n박지우', six.slice(0, 4)],
    ['한 칸에 빈칸으로', '모둠\t모둠원\n1모둠\t김나래 강하늘 문가온\n2모둠\t박지우·이솔·최한결', six],
  ]);
  assert.deepEqual(readRoster(pair('번호\t남학생\t번호\t여학생')).rows[3], ['여학생', '51', '박지우']);
});

test('앞말, 제목, 맺음말, 대화방의 인사말은 학생이 아니다', () => {
  same([
    ['한 줄의 앞말', '3학년 2반: 김나래, 강하늘, 문가온', three], ['당번', '우유 당번: 김나래, 강하늘\n칠판 당번: 문가온, 박지우', six.slice(0, 4)],
    ['제목과 기준일', '독서 골든벨 참가 학생\n(2027. 3. 2. 기준)\n김나래\n강하늘\n문가온\n끝.', three],
    ['문장 속', '대회에 나가는 학생은 김나래, 강하늘, 문가온입니다.', three],
    ['인사말', '[박교사] [오전 9:12] 안녕하세요\n[박교사] [오전 9:13] 김나래, 강하늘, 문가온', three],
    ['모둠 줄', '■ [1모둠]\n- 김나래\n- 강하늘\n■ [2모둠]\n- 문가온', three], ['동아리', '바둑부\n김나래\n강하늘\n축구부\n문가온', three],
    ['이름과 한 일', '김나래: 칠판\n강하늘: 우유', three.slice(0, 2)], ['파일 이름', '30201 김나래.hwp\n30202 강하늘.hwp', three.slice(0, 2)],
  ]);
  for (const text of ['연필 3자루\n장미 2송이\n강아지 1마리', '1문단\n2문단\n3문단', '1592 임진왜란\n1597 정유재란', '세종\n인조\n영조\n정조', '방송반\n공예반\n연극반\n도예부', '처음\n가운데\n끝'])
    assert.deepEqual(names(text), text.split('\n'), text);
});

test('읽은 줄에 들어가지 않은 글은 모두 알리고, 학생으로 더하거나 다시 뺄 수 있다', () => {
  let r = readRoster('반\t번호\t이름\n1반\t1\t김나래\n1반\t2\t결번\n1반\t3\t강하늘\n지도교사\t\t박교사');
  assert.deepEqual(r.rows.map((row) => row[2]).slice(0, 2), ['김나래', '강하늘']);
  assert.deepEqual(names('김나래 1 강하늘 2\n문가온 3 박지우 4'), six.slice(0, 4));
  r = dropPupil(dropPupil(readRoster('1. 김나래\n2. 강하늘\n3. 문가온\n4. 박지우'), 2), 0);
  r = { ...r, left: r.left.map(({ row, ...v }) => ({ ...v, name: true })) };      // 읽지 못하고 남은 이름처럼
  for (const text of ['김나래', '문가온']) r = addPupil(r, r.left.find((v) => v.text === text));
  assert.deepEqual(r.rows.map((row) => row[nameColumn(r)]), six.slice(0, 4), '원래 있던 자리로 들어간다');
  assert.ok(!('left' in r));
  // 모둠 이름은 앞뒤가 같을 때만 이어 적는다
  r = readRoster('1모둠\n김나래\n강아지\n강하늘\n2모둠\n문가온\n박지우');
  r = dropPupil(r, 1); assert.deepEqual(r.rows.map((row) => row[1]).includes('강아지'), false);
  const back = r.left.find((v) => v.row); r = addPupil(r, back); assert.deepEqual(r.rows[1], back.row, '뺀 줄은 다른 칸까지 그대로 돌아온다');
  r = dropPupil(dropPupil(readRoster('김나래\n강하늘\n문가온\n박지우'), 1), 2);
  assert.deepEqual([r.rows.flat(), r.left.map((v) => [v.text, v.at])], [['김나래', '문가온'], [['강하늘', 1], ['박지우', 2]]]);
  r = addPupil(addPupil(r, r.left[1]), r.left[0]); assert.deepEqual(r.rows.flat(), six.slice(0, 4));
});
test('모둠 줄 위아래에 제목이나 맺음말이 있어도, 여러 벌이 한 줄이어도 모두 읽는다', () => {
  const groups = '1모둠: 김나래, 강하늘, 문가온\n2모둠: 박지우, 이솔, 최한결';
  same([
    ...['3학년 2반', '모둠 편성', '[3학년 2반]', '2027. 3. 2.', '3학년 2반 명렬표'].map((head) => [head, `${head}\n${groups}`, six]),
    ...['감사합니다.', '담임: 김교사', '※ 3월 2일 기준'].map((foot) => [foot, `${groups}\n${foot}`, six]),
    ['1인 1역', '3학년 2반 1인 1역\n칠판: 김나래, 강하늘\n우유: 문가온, 박지우\n급식: 이솔, 최한결', six],
    ...['도서', '방송', '문단속'].map((job) => [job, `칠판: 김나래, 강하늘\n${job}: 문가온, 박지우\n우유: 이솔, 최한결`, six]),
    ['조로 끝나는 이름', '[1모둠]\n김나래\n이은조\n강하늘\n[2모둠]\n문가온\n박지우\n이솔', ['김나래', '이은조', '강하늘', '문가온', '박지우', '이솔']],
    ['가로로 적은 두 벌', '번호\t1\t2\t3\n이름\t김나래\t강하늘\t문가온\n번호\t4\t5\t6\n이름\t박지우\t이솔\t최한결', six],
    ['번호와 이름이 번갈아', '1\t김나래\t4\t박지우\n2\t강하늘\t5\t이솔\n3\t문가온\t6\t최한결', six],
    ['첫 사람도 학생', '이가을\t강하늘\t문가온\t박지우\t이솔\t최한결', ['이가을', '강하늘', '문가온', '박지우', '이솔', '최한결']],
    ['한 칸에 여러 명', '역할\t이름\n칠판\t김나래, 강하늘\n우유\t문가온\n화분\t박지우', six.slice(0, 4)],
    ['제목 아래 한 줄', '3학년 2반 명렬표\n김나래, 강하늘, 문가온', three],
  ]);
  const long = [...six, '정하은', '윤지호', '임수아', '조서윤', '송민서', '유건우', '홍채원', '전은우', '고은서', '문준서', '양다은', '손우진', '배소율', '백승현'];
  assert.deepEqual(names(`3학년 2반 명렬표\n${long.join(' ')}`), long);
  // 읽은 줄에 들어가지 않은 이름 목록은 자르지 않고 한 사람씩 내놓는다
  const left = readRoster(`1. 김나래\n2. 강하늘\n3. 문가온\n예비 ${long.join(' ')}`).left.map((v) => v.text);
  assert.ok(long.every((name) => left.includes(name)), left.join());
});
test('이름 칸 밖에 남은 이름을 알리고, 줄을 빼고 더해도 차례와 이름 칸이 그대로다', () => {
  const aside = (text) => readRoster(text).aside?.flatMap((a) => a.names) || [];
  assert.deepEqual(aside('박지우\t정하은\n강하늘\t이가을\n문가온\t최한결\n이솔\t윤지호'), ['정하은', '이가을', '최한결', '윤지호']);
  assert.deepEqual(aside('김나래 모둠: 강하늘, 문가온\n박지우 모둠: 이솔, 최한결'), ['김나래', '박지우']);
  assert.deepEqual(aside('번호\t이름\n1\t김나래\n2\t강하늘'), []);
  let r = readRoster('1\t김나래\n2\t강하늘\n3\t문가온\n4\t박지우');
  r = dropPupil(dropPupil(r, 1), 0);
  for (const name of ['김나래', '강하늘']) r = addPupil(r, r.left.find((v) => v.text === name));
  assert.deepEqual(r.rows.map((row) => row[nameColumn(r)]), six.slice(0, 4));
  let t = readRoster('학년\t주제\t발표자\n3학년\t고래\t김나래\n3학년\t나무\t알렉산더\n4학년\t별\t강하늘\n4학년\t바다\t문가온', { headed: true });
  t = dropPupil(t, 0);
  const at = nameColumn(t);
  t = dropPupil(t, 1);
  assert.deepEqual([at, nameColumn(t), t.left.map((v) => v.text)], [2, 2, ['김나래', '강하늘']]);
});
test('학교에서 흔히 쓰는 모양: 담임이 적힌 두 벌, 상 이름, 외국 이름, 인사말, 담당과 회장, 강좌, 생일', () => {
  const two = '번호\t이름\t번호\t이름\n1\t김나래\t4\t박지우\n2\t강하늘\t5\t이솔\n3\t문가온\t6\t최한결', line = six.join(', ');
  same([
    ['제목 줄 오른쪽 칸에 담임', `3학년 2반 명렬표\t\t\t담임: 김교사\n${two}`, six],
    ['제목에 담임', `3학년 2반 (담임 김교사)\n${two}`, six],
    ['두 벌 아래의 합계', `${two}\n계\t6명`, six],
    ['칸 이름 없는 두 벌 아래의 합계', `${two.split('\n').slice(1).join('\n')}\n계\t6명`, six],
    ['반과 상', '3-1\t김나래\t최우수상\n3-2\t강하늘\t우수상\n3-3\t문가온\t장려상', three],
    ['상이 앞에', '최우수상 김나래\n우수상 강하늘\n장려상 문가온', three],
    ['학년 반 번호 이름 상', '3\t1\t5\t김나래\t최우수상\n3\t2\t7\t강하늘\t우수상\n3\t3\t9\t문가온\t장려상', three],
    ['낱말이 셋인 외국 이름', '김나래\n강하늘\n문가온\nNguyen Thi Lan\n이솔\n최한결', [...three, 'Nguyen Thi Lan', '이솔', '최한결']],
    ...[['제목', `독서 골든벨 참가자\n${line}`], ['담임', `3학년 2반 담임 김교사\n${line}`], ['부탁', `${line}\n확인 부탁드립니다.`], ['인사', `안녕하세요 선생님, 명단 보내드립니다.\n${line}`]].map(([what, text]) => [what, text, six]),
    ['담당', '번호\t역할\t담당\n1\t칠판 닦기\t김나래, 강하늘\n2\t우유 나르기\t문가온\n3\t창문 열기\t박지우', six.slice(0, 4)],
    ['회장', '회장: 김나래\n부회장: 강하늘, 문가온', three],
    ['강좌명', '학년\t반\t강좌명\t학생명\n3\t1\t바둑\t김나래\n3\t2\t로봇\t강하늘\n4\t1\t댄스\t문가온', three],
    ['별명이 있는 모둠', '1모둠(무지개): 김나래, 강하늘\n2모둠(하늘): 문가온, 박지우', six.slice(0, 4)],
  ]);
  for (const [text, birthday] of [['3월 5일 김나래\n4월 2일 강하늘\n5월 5일 문가온', true], ['우리 반 생일\n김나래 3월 5일\n강하늘 4월 2일\n문가온 5월 5일', true], ['김나래 7/10\n강하늘 8/10\n문가온 9/10', false]]) { const r = readRoster(text); assert.deepEqual([names(text), r.head.includes('생일'), r.rows[0].length], [three, birthday, 2], text); }
  // 이름이 아닌 글을 같은 모양으로 죽 적은 줄은 제목으로 떼지 않는다
  assert.equal(readRoster('바르게, 슬기롭게, 아름답게\n정직하게, 성실하게, 꾸준하게').left, undefined);
});
test('드문 모양을 위한 넓은 규칙은 먼저 읽은 것보다 나을 때만 쓴다: 잘 읽던 명단은 그대로다', () => {
  const ten = [...six, '정하은', '윤지호', '이바다', '표지훈'];
  same([
    ['끝줄이 드문 이름 둘', `${ten.slice(0, 4).join(', ')}\n${ten.slice(4, 8).join(', ')}\n${ten.slice(8).join(', ')}`, ten],
    ['번호를 붙여 옆으로 적고 제목이 있는 것', '독서 골든벨 참가자\n1. 김나래, 2. 강하늘, 3. 문가온\n4. 박지우, 5. 이솔, 6. 최한결', six],
    ['이름과 종목', '김나래, 축구\n강하늘, 배구\n문가온, 농구', three],
    ['앞말이 방과후', '방과후: 김나래, 강하늘\n돌봄: 문가온, 박지우\n귀가: 이솔, 최한결', six],
    ['학생 칸과 담당 교사 칸', '번호\t학년\t수상 학생\t담당\n1\t3\t김나래\t고영희\n2\t4\t강하늘\t문태식', ['김나래', '강하늘']],
    ['학생 칸과 맡은 일이 적힌 담당 칸', '번호\t반\t어린이\t담당\n1\t1반\t김나래\t칠판 닦기\n2\t1반\t강하늘\t우유 나르기', ['김나래', '강하늘']],
    ['옆에 적은 지도교사 벌', '학생\t\t지도교사\t\n성명\t연락처\t성명\t연락처\n김나래\t000-0001\t고영희\t000-0003\n강하늘\t000-0002\t문태식\t000-0004', ['김나래', '강하늘']],
    ['첫 칸이 발표자', '발표자\t김나래, 강하늘\n기록\t문가온\n자료\t박지우\n정리\t이솔', six.slice(0, 5)],
    ['발표자 아래에 옆으로', '발표자\n김나래, 강하늘, 문가온\n박지우, 이솔, 최한결', six],
    ['학년/반/번호', '3/2/1 김나래\n3/2/2 강하늘\n3/2/3 문가온', three],
    ['쉼표 뒤를 띄운 표', '번호, 이름, 성별\n1, 김나래, 여\n2, 강하늘, 남\n3, 문가온, 여', three],
    ['상으로 끝나는 이름', '1모둠\t김한상\t강하늘\t문가온\n2모둠\t박지상\t이솔\t최한결', ['김한상', '강하늘', '문가온', '박지상', '이솔', '최한결']],
    ['번호를 뒤에 붙여 옆으로', '김나래 1, 강하늘 2, 문가온 3\n박지우 4, 이솔 5, 최한결 6', six],
    ['낱말 카드', '우리 반 약속\n존중 주스 오징어 용기\n안경 고래 영어', ['우리 반 약속', '존중 주스 오징어 용기', '안경 고래 영어']],
    ['쉼표로 적은 낱말', '오늘 배운 말\n포항, 연필, 겨울, 미술, 사과\n도덕, 대구, 이슬\n낱말 카드', ['오늘 배운 말', '포항, 연필, 겨울, 미술, 사과', '도덕, 대구, 이슬', '낱말 카드']],
    ['제목과 맺음말이 붙은 쉼표 표', '<방과후 바둑반>\n번호, 이름, 성별\n1, 김나래, 여\n2, 강하늘, 남\n3, 문가온, 여\n이상 3명', three],
    ['맺음말이 붙은 한글 표', '번호\n이름\n하교\n1\n김나래\n도보\n2\n강하늘\n버스\n3\n문가온\n방과후\n확인 부탁드립니다.', three],
  ]);
});
const allIn = (r) => JSON.stringify([r.rows, r.left || [], r.aside || []]);
test('모둠마다 한 줄인 명단 사이에 다른 줄이 끼어도 모둠의 첫 학생이 말없이 빠지지 않는다', () => {
  const team = ['1모둠: 김나래, 강하늘, 문가온, 박지우', '2모둠: 이솔, 최한결, 정하은, 윤지호', '4모둠: 한서윤, 오민준, 서예린, 권도윤', '5모둠: 안시우, 송유나, 임채원, 조은우'];
  const pupils = team.flatMap((line) => line.split(': ')[1].split(', '));
  for (const odd of ['3모둠: 없음', '---', '<오후반>', '3모둠:', '※ 5모둠은 다음 주에']) assert.deepEqual(names([...team.slice(0, 2), odd, ...team.slice(2)].join('\n')), pupils, odd);
  for (const odd of ['(결석: 이서준)', '이서준, 유지안']) { const all = allIn(readRoster([...team.slice(0, 2), odd, ...team.slice(2)].join('\n'))); for (const v of pupils) assert.ok(all.includes(v), `${odd}: ${v}`); }
  assert.deepEqual(names([team[0], team[1], '3모둠: 없음', team[2]].join('\n')), pupils.slice(0, 12), '뒤에 한 모둠만 남아도');
  const plain = team.map((line) => line.replace(':', '')); assert.deepEqual(names([...plain.slice(0, 2), '---', ...plain.slice(2)].join('\n')), pupils);
});
test('신청자나 지원자 칸은 학생이고 보호자 칸은 아니다', () => {
  for (const head of ['신청자', '지원자', '선수', '봉사자', '전입생', '이용학생', '추천학생']) {
    assert.deepEqual(names(`연번\t${head}\t학년\t보호자\t연락처\n1\t김나래\t3\t김철수\t010-1111-2222\n2\t강하늘\t3\t강민수\t010-1111-3333\n3\t이솔\t3\t이영희\t010-1111-4444`), ['김나래', '강하늘', '이솔'], head);
    assert.deepEqual(names(`번호\t${head}\t학년\n1\t김나래\t3\n2\t강하늘\t3`), ['김나래', '강하늘'], head);
  }
  assert.deepEqual(names('1\t김나래\t김철수\n2\t강하늘\t강민수\n3\t이솔\t이영희'), ['김나래', '강하늘', '이솔'], '칸 이름이 없으면 앞 칸이 학생이다');
});
test('성 없이 적은 자리표의 첫 칸도 학생이다', () => {
  const grid = '시은\t하준\t서연\t현우\t지호\n하윤\t지안\t서준\t민서\t민재\n예은\t유진\t도현\t지우\t우진\n가은\t지유\t도윤\t이안\t유찬', all = allIn(readRoster(grid));
  for (const v of grid.split(/\s/)) assert.ok(all.includes(`"${v}"`), v);
  assert.equal(readRoster(grid).rows.length, 20);
  assert.equal(readRoster('현장체험학습 참가 학생 명단입니다.\n1모둠\t남궁하늘\t장하은\t홍채원\n담임 김철수').rows.length, 3, '맺음말의 담임은 모둠 줄이 아니다');
  assert.equal(readRoster('무지개\t김나래\t강하늘\t문가온\n해님\t박지우\t이솔\t최한결').rows.length, 6, '모둠 이름은 그대로 모둠이다');
});
test('별표나 전입 표시가 붙은 학생도 읽거나 이름 같은 글로 알리고, 잘린 외국 이름을 알린다', () => {
  const rest = ['강하늘', '문가온', '박지우', '이솔'];
  for (const first of ['김나래★', '*김나래', '★김나래', '김나래*']) assert.deepEqual(names([first, ...rest].join('\n')), ['김나래', ...rest], first);
  assert.deepEqual(names([...rest, '김나래★'].join('\n')), [...rest, '김나래']);
  const moved = readRoster(`${rest.join('\n')}\n한지우 3/2 전입`);
  assert.ok(moved.rows.some((row) => row.join().includes('한지우')) || moved.left.some((v) => v.name && v.text.includes('한지우')), JSON.stringify(moved));
  const torn = readRoster('1. 김나래\n2. 마리아 산토스\n3. 강하늘\n4. 마이클 존슨\n5. 문가온\n6. 박지우\n7. 이솔\n8. 최한결');
  assert.ok(allIn(torn).includes('마리아 산토스'), allIn(torn));
  assert.equal(readRoster('1. 김나래\n2. 강하늘 전입\n3. 문가온\n4. 박지우\n5. 이솔').aside, undefined, '전입은 이름이 아니다');
});
test('칸 이름이 없어도 이름 바로 앞의 수는 번호다', () => {
  for (const [text, want] of [['26\t문가온', 'number'], ['15\t김나래\n7\t강하늘\n16\t문가온', 'number'], ['1\t김나래\n2\t강하늘\n1\t문가온\n2\t이솔', 'number'], ['3\t김나래\n3\t강하늘\n3\t문가온', '']]) assert.equal(kindOf(readRoster(text), 0), want, text);
});
