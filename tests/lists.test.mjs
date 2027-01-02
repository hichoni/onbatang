import test from 'node:test';
import assert from 'node:assert/strict';
import { listLine, listLines, tidyList, neatList, setList, listKindAt, indentList, enterList, backList, cutList, pasteList, autoList, markWidth } from '../src/lists.js';
import { carryRuns, squeezeSegs } from '../src/runs.js';
import { cleanItem } from '../src/model.js';

const G = '\u2003';
const end = (t) => t.length;

test('머리표와 번호를 알아보고, 목록이 아닌 글은 건드리지 않는다', () => {
  assert.deepEqual([listLine('• 사과').kind, listLine('• 사과').level, listLine('• 사과').body], ['dot', 0, '사과']);
  assert.deepEqual([listLine(`${G}◦ 부사`).level, listLine('◦ 부사').level, listLine('▪ 씨').level], [1, 1, 2]);
  assert.deepEqual([listLine('12. 가').n, listLine('나. 글').n, listLine('3) 글').level, listLine('다) 글').level], [12, 2, 2, 3]);
  for (const line of ['사과', '•사과', '1.5배', '2027. 1. 2.'.slice(0, 4), '가나. 다', '', '- 줄']) assert.equal(listLine(line), null, line);
});
test('고른 줄을 목록으로 바꾸고 되돌린다. 커서는 같은 글자 옆에 남는다', () => {
  const on = setList('사과\n배\n감', 1, 4, 'dot');
  assert.equal(on.text, '• 사과\n• 배\n감'); assert.deepEqual([on.s, on.e], [3, 8]);
  assert.equal(listKindAt(on.text, on.s, on.e), 'dot'); assert.equal(listKindAt(on.text), null);
  const num = setList(on.text, 0, end(on.text), 'num');
  assert.equal(num.text, '1. 사과\n2. 배\n3. 감'); assert.equal(setList(num.text, 0, end(num.text), '').text, '사과\n배\n감');
  assert.equal(setList('가\n\n나', 0, 4, 'dot').text, '• 가\n\n• 나', '빈 줄에는 달지 않는다'); assert.equal(setList('', 0, 0, 'dot').text, '• ');
});
test('Enter 는 다음 머리표를 달고, 빈 줄에서 누르면 내어 쓰다가 목록을 끝낸다', () => {
  let r = enterList('1. 사과\n2. 배', 5);
  assert.equal(r.text, '1. 사과\n2. \n3. 배'); assert.equal(r.s, 9);
  r = enterList('1. 사과\n2. 배', 4); assert.equal(r.text, '1. 사\n2. 과\n3. 배'); assert.equal(r.s, 8);
  r = enterList(`• 가\n${G}◦ `, 7); assert.equal(r.text, '• 가\n• '); r = enterList(r.text, end(r.text)); assert.equal(r.text, '• 가\n'); assert.equal(r.s, 4);
  r = enterList('• 사과나무', 4, 6); assert.equal(r.text, '• 사과\n• ', '고른 글은 지우고 줄을 바꾼다');
  assert.equal(enterList('그냥 글', 2).text, '그냥\n 글');
});
test('줄 첫 자리에서 Backspace 는 내어 쓰고, 다음에는 머리표를 지운다', () => {
  let r = backList(`• 가\n${G}◦ 나`, 7); assert.equal(r.text, '• 가\n• 나'); assert.equal(r.s, 6);
  r = backList(r.text, r.s); assert.equal(r.text, '• 가\n나'); assert.equal(r.s, 4); assert.equal(backList('• 가', 3), null); assert.equal(backList('가', 0), null);
});
test('들여 쓰면 머리표와 번호의 모양이 단계에 맞게 바뀐다(1. 가. 1) 가))', () => {
  let t = '1. 하나\n2. 둘\n3. 셋';
  t = indentList(t, 9, 9, 1).text; assert.equal(t, `1. 하나\n${G}가. 둘\n2. 셋`);
  t = indentList(t, 9, 9, 1).text; assert.equal(t, `1. 하나\n${G}${G}1) 둘\n2. 셋`);
  t = indentList(t, 9, 9, 1).text; assert.equal(t, `1. 하나\n${G}${G}${G}가) 둘\n2. 셋`); assert.equal(indentList(t, 9, 9, 1), null);
  assert.equal(indentList('• 가\n글', 0, 5, 1).text, `${G}◦ 가\n글`); assert.equal(indentList('글', 0, 1, 1), null);
});
test('번호는 차례대로 다시 매기고, 적어 둔 시작 번호는 지킨다', () => {
  assert.equal(tidyList('3. 가\n9. 나\n9. 다').text, '3. 가\n4. 나\n5. 다'); assert.equal(tidyList('1. 가\n설명\n2. 나').text, '1. 가\n설명\n2. 나');
  assert.equal(tidyList('1. 가\n• 나\n2. 다').text, '1. 가\n• 나\n2. 다');
});
test('- 와 1. 을 치고 띄우면 목록이 된다. 글 가운데나 3. 은 그대로', () => {
  assert.deepEqual([autoList('- ', 2).text, autoList('- ', 2).s], ['• ', 2]); assert.equal(autoList('제목\n1. 글', 6).text, '제목\n1. 글'); assert.equal(autoList('가. ', 3).text, `${G}가. `); assert.equal(autoList('[ ] ', 4).text, '☐ ');
  for (const [t, s] of [['3. ', 3], ['글 - ', 4], ['-', 1], ['10. ', 4]]) assert.equal(autoList(t, s), null, t);
});
test('여러 줄을 붙이면 목록 안에서는 줄마다 머리표가 달린다', () => {
  let r = pasteList('• 가다', 3, 3, 'A\nB\n- C'); assert.equal(r.text, '• 가A\n• B\n• - C다'); assert.equal(r.text.slice(0, r.s).endsWith('C'), true);
  assert.equal(pasteList('', 0, 0, '1. 가\n2. 나').text, '1. 가\n2. 나'); assert.equal(pasteList('글', 1, 1, '• 가\n• 나').text, '글가\n• 나'); assert.equal(pasteList('1. 가', 4, 4, '\r\n나').text, '1. 가\n2. 나');
});
test('저장할 때 겹친 빈칸과 마지막 빈 항목만 뺀다', () => {
  assert.equal(neatList('• 가  나 \n•  다\n• ').text, '• 가 나\n• 다'); assert.equal(neatList('• ').text, ''); assert.equal(neatList('1. \n2. \n3. ').text, '1. \n2. ', '빈칸을 채우는 학습지의 번호는 남는다');
  assert.equal(neatList('\n\n제목\n\n\n\n• 가\n\n').text, '제목\n\n• 가');
});
test('부분 서식은 글자를 따라간다', () => {
  const styled = (text, runs) => runs.map((r) => text.slice(r.s, r.e));
  for (const [r, runs, want] of [
    [enterList('1. 사과\n2. 배', 4), [{ s: 4, e: 5, b: true }, { s: 9, e: 10, c: '#ff0000' }], ['과', '배']],
    [setList('사과\n배', 0, 4, 'num'), [{ s: 1, e: 2, b: true }, { s: 3, e: 4, b: true }], ['과', '배']],
    [neatList('• 가  나 \n• 다'), [{ s: 5, e: 6, b: true }, { s: 10, e: 11, b: true }], ['나', '다']],
    [enterList('• 사과나무', 4, 6), [{ s: 3, e: 7, b: true }], ['과']],
    [pasteList('• 가다', 3, 3, 'A\nB'), [{ s: 2, e: 3, b: true }, { s: 3, e: 4, c: '#ff0000' }], ['가', '다']],
  ]) assert.deepEqual(styled(r.text, carryRuns(runs, r.segs, r.text)), want, r.text);
  const it = cleanItem({ t: 'text', x: 50, y: 50, w: 50, size: 5, text: '가  나다라', color: '#111111', runs: [{ s: 3, e: 4, b: true }] });
  assert.deepEqual([it.text, styled(it.text, it.runs)], ['가 나다라', ['나']]); assert.equal(squeezeSegs('가나', '가다'), null);
});
test('머리표의 너비는 가장 긴 번호에 맞춘다', () => { assert.ok(markWidth(listLines('9. 가\n10. 나')) > markWidth(listLines('1. 가'))); assert.ok(markWidth(listLines('• 가')) < 1.2); });
test('여러 줄에 걸쳐 지워도 남는 줄의 머리표는 하나이고, 번호는 다시 이어진다', () => {
  const text = '준비물\n1. 연필\n2. 지우개\n3. 공책', cut = (a, b) => { const r = cutList(text, a, b); return [r.text, r.s]; };
  const pen = text.indexOf('연필') + 2, rub = text.indexOf('지우개');
  assert.deepEqual(cut(pen, rub + 2), ['준비물\n1. 연필개\n2. 공책', pen]);                 // 항목 가운데에서 다음 항목 가운데까지
  assert.deepEqual(cut(pen, text.indexOf('3. ')), ['준비물\n1. 연필공책', pen]);             // 다음 줄의 머리표 앞까지만 골라도 머리표가 글에 남지 않는다
  assert.deepEqual(cut(text.indexOf('연필'), pen), ['준비물\n1. \n2. 지우개\n3. 공책', text.indexOf('연필')]);
  assert.equal(cutList(text, 0, text.length).text, '');
});
test('날짜와 띄엄띄엄한 수로 시작하는 줄은 목록으로 바꿔도 그 수를 잃지 않는다', () => {
  const days = '3. 2.(월) 입학식\n3. 5.(목) 학부모 총회\n4. 8.(수) 과학 행사', rooms = '3. 운동장\n5. 강당', all = (t, kind, fresh = true) => setList(t, 0, end(t), kind, { fresh }).text;
  assert.equal(all(days, 'dot'), days.split('\n').map((l) => `• ${l}`).join('\n'));
  assert.equal(all(days, 'num'), days.split('\n').map((l, k) => `${k + 1}. ${l}`).join('\n'));
  assert.equal(all(rooms, 'dot'), '• 3. 운동장\n• 5. 강당'); assert.equal(all('1. 5.(화) 시무식', 'check'), '✓ 1. 5.(화) 시무식'); assert.equal(all('12. 25. 10시 공연', 'dot'), '• 12. 25. 10시 공연');
  // 손으로 적은 차례 번호는 번호로 알아본다
  assert.equal(all('1. 가\n2. 나', 'dot'), '• 가\n• 나'); assert.equal(all('3. 가\n4. 나', 'num'), '3. 가\n4. 나'); assert.equal(all('1. 3. 2.(월) 입학식\n2. 3. 5.(목) 총회', 'dot'), '• 3. 2.(월) 입학식\n• 3. 5.(목) 총회');
  // 풀면 적은 그대로 돌아오고, 목록인 줄이 없다고 알린다
  const off = setList(all(rooms, 'dot'), 0, 99, ''); assert.deepEqual([off.text, off.list], [rooms, false]); assert.equal(setList(all(days, 'dot'), 0, 99, '').text, days);
  assert.equal(cleanItem({ t: 'text', text: days, list: true, x: 50, y: 50, w: 50, size: 3 }).list, undefined);
});
test('한 줄만 목록이 되어도 다른 줄의 수는 그대로다. 다시 고쳐도 번호로 읽지 않는다', () => {
  const see = (t) => t.replace(/\u200b/g, '');
  const days = '3. 2.(월) 입학식\n3. 5.(목) 총회\n- ', one = autoList(days, end(days), { fresh: true }); assert.equal(one.text, '3. 2.(월) 입학식\n3. 5.(목) 총회\n• ');
  const rooms = '3. 운동장\n5. 강당\n실내화', last = setList(rooms, end(rooms), end(rooms), 'dot', { fresh: true });
  assert.equal(see(last.text), '3. 운동장\n5. 강당\n• 실내화'); assert.deepEqual(listLines(last.text).map((r) => r.item?.kind || ''), ['', '', 'dot']);
  const more = enterList(last.text, last.s); assert.equal(see(more.text), '3. 운동장\n5. 강당\n• 실내화\n• '); assert.equal(tidyList(more.text).text, more.text);
  const back = backList('• 가\n• 3. 나', 6); assert.equal(see(back.text), '• 가\n3. 나'); assert.equal(tidyList(back.text).text, back.text);
});
test('목록 밑의 보통 줄에 친 수는 바뀌지 않고, 문장 가운데에 붙인 날짜도 남는다', () => {
  const see = (t) => t.replace(/\u200b/g, ''), typed = (t) => { const r = tidyList(t, end(t), end(t), { typed: true }); return r; };
  const four = typed('1. 가\n2. 나\n4. '); assert.equal(see(four.text), '1. 가\n2. 나\n4. '); assert.equal(four.s, end(four.text)); assert.equal(typed('1. 가\n2. 나\n3. ').text, '1. 가\n2. 나\n3. ');
  assert.equal(tidyList('1. 가\n4. 나').text, '1. 가\n2. 나', '지우고 붙인 뒤에는 차례대로 다시 매긴다');
  const when = '• 일시: '; assert.equal(pasteList(when, end(when), end(when), '12. 25.(금) 10시').text, '• 일시: 12. 25.(금) 10시'); assert.equal(pasteList('• ', 2, 2, '3. 2.(월)\n3. 5.(목)').text, '• 3. 2.(월)\n• 3. 5.(목)');
  // 자리와 부분 서식은 글자를 따라간다
  const t = '3. 운동장\n5. 강당', made = setList(t, 3, 6, 'dot', { fresh: true }); assert.equal(made.text.slice(made.s, made.e), '운동장');
  assert.deepEqual(carryRuns([{ s: 3, e: 6, b: true }], made.segs, made.text, { bold: false }), [{ s: 5, e: 8, b: true }]);
});
