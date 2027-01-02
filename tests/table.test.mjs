import test from 'node:test';
import assert from 'node:assert/strict';
import { TABLE_LIMITS, cleanTable, tableProblem, tableOwners, cellAt, tableRange, wholeTable, nextCell, insertRows, insertCols, deleteRows, deleteCols, mergeCells, splitCells,
  patchCells, setCellText, setBorders, dragCol, dragRow, rowHeights, evenRows, gridOf, pastedTable, gridFromText, rangeText, fillCells, sampleTable, styleTable, rangeLook, tableSummary, cellLook } from '../src/table.js';
import { cleanItem, configure, newTable, resizeTo, scaleItem, sizeOf, reshapeItems, paperWidth, pointsOf, sizeOfPoints, restyle, lookValue, cleanDesign, sizeRange, newText } from '../src/model.js';
import { cleanRecord, migrateRecord, RATIOS, aspectOf, isPaper } from '../app/designs.js';
import { sheetOf } from '../app/setup.js';
import { diffState, applyOps, cleanOps } from '../app/co-edit.js';
import { findText, replaceText } from '../app/find-replace.js';

const T = (R, C, over = {}) => ({ h: 40, size: 2, color: '#1d2433', align: 'c', valign: 'middle', cols: new Array(C).fill(1), rows: new Array(R).fill(1), cells: Array.from({ length: R * C }, (_, i) => ({ text: String(i) })), ...over });
const texts = (t) => t.cells.map((c) => c.text || '');
const valid = (t) => { const c = cleanTable(t); assert.equal(t.cells.length, t.rows.length * t.cols.length); assert.deepEqual(cleanTable(c), c, '두 번 정리해도 같다'); return c; };

test('표를 정리한다: 모르는 칸은 빼고, 모자란 칸은 채우고, 표 전체와 같은 값은 적지 않는다', () => {
  const c = cleanTable({ cols: [1, '2', -3], rows: [1, 1], color: '#112233', align: 'l', hr: true,
    cells: [{ text: 'a\r\nb', evil: 1, bold: true, align: 'l', color: '#112233' }, { bgc: '#ABCDEF', z: 9, bt: 0, bl: 1 }, { bold: false }, { bold: true, italic: 'x', align: 'r' }] });
  assert.deepEqual(c, { cols: [1, 2, 1], rows: [1, 1], hr: true, cells: [{ text: 'a\nb', bold: true }, { bgc: '#abcdef', z: 3, bt: 0 }, { bold: false }, { bold: true, align: 'r' }, {}, {}] });
  assert.equal(cleanTable({ cols: [], rows: [1], cells: [] }), null);
  assert.equal(cleanTable({ cols: [1], rows: [1], cells: 'x' }), null);
});
test('잘못된 합치기는 들어가는 만큼만 받는다', () => {
  const c = valid(T(3, 3, { cells: [{ text: 'a', cs: 2, rs: 9 }, { text: '가려짐' }, { text: 'b', cs: 5, rs: 1.7 }, {}, {}, { cs: 2 }, {}, {}, {}] }));
  assert.deepEqual([c.cells[0], c.cells[1], c.cells[2]], [{ text: 'a', cs: 2, rs: 3 }, {}, { text: 'b' }]);
  assert.deepEqual(tableOwners(c), [0, 0, 2, 0, 0, 5, 0, 0, 8]);
});
test('한도를 넘는 표는 잘라서 받지 않는다', () => {
  assert.equal(tableProblem(T(61, 1)), 'cells');
  assert.equal(tableProblem(T(1, 21)), 'cells');
  assert.equal(tableProblem(T(31, 20)), 'cells');
  assert.equal(tableProblem(T(1, 1, { cells: [{ text: 'x'.repeat(1001) }] })), 'text');
  assert.equal(tableProblem(T(30, 20)), '');
  assert.throws(() => cleanDesign({ id: 'pslide123456', items: [{ id: 'etable123456', t: 'table', ...T(61, 1) }] }), { code: 'TABLE_LIMIT' });
  assert.throws(() => cleanDesign({ id: 'pslide123456', items: [{ id: 'etable123456', t: 'table' }] }), { code: 'TABLE_LIMIT' });
});
test('줄과 칸을 넣는다: 합친 칸을 가로지르면 그 칸이 길어지고, 나머지는 옆의 꾸밈을 따른다', () => {
  const t = mergeCells(T(3, 3, { cells: Array.from({ length: 9 }, (_, i) => ({ text: String(i), bgc: i === 5 ? '#ff0000' : undefined })) }), { r1: 0, c1: 0, r2: 1, c2: 1 });
  const more = insertRows(t, 1);
  assert.equal(more.cells[0].rs, 3); assert.equal(more.rows.length, 4); assert.ok(Math.abs(more.h - 40 * 4 / 3) < 1e-9);
  assert.equal(more.cells[5].bgc, '#ff0000', '아래 줄의 꾸밈');
  assert.equal(more.cells[5].text, undefined);
  valid(more);
  const wide = insertCols(t, 1);
  assert.equal(wide.cells[0].cs, 3); assert.equal(wide.cols.length, 4); assert.equal(wide.h, 40); valid(wide);
  assert.equal(insertRows(t, 0).cells[3].rs, 2, '맨 위에 넣으면 합친 칸은 그대로 내려간다');
  assert.equal(insertRows(T(60, 1), 0), null);
  assert.equal(insertCols(T(1, 20), 0), null);
  // 합친 칸 아래 · 오른쪽 끝에 넣어도 늘지 않는다
  assert.equal(insertRows(t, 2).cells[0].rs, 2);
  assert.equal(insertCols(t, 2).cells[0].cs, 2);
});
test('줄과 칸을 지운다: 합친 칸은 줄고, 시작한 줄을 지우면 내용이 남은 처음 자리로 간다', () => {
  const t = mergeCells(T(3, 3), { r1: 0, c1: 0, r2: 1, c2: 1 });
  const less = deleteRows(t, 0);
  assert.equal(less.cells[0].text, '0\n1\n3\n4'); assert.equal(less.cells[0].rs, undefined); assert.equal(less.cells[0].cs, 2); valid(less);
  assert.ok(Math.abs(less.h - 80 / 3) < 1e-9);
  const thin = deleteCols(t, 1, 2);
  assert.equal(thin.cols.length, 1); assert.equal(thin.cells[0].rs, 2); assert.deepEqual(texts(thin), ['0\n1\n3\n4', '', '6']); valid(thin);
  assert.equal(deleteRows(t, 0, 2), null);
  assert.equal(deleteCols(t, 0, 2), null);
});
test('합치고 나눈다: 걸친 합친 칸까지 넓히고, 글을 잃지 않는다', () => {
  const t = mergeCells(T(3, 3), { r1: 0, c1: 0, r2: 0, c2: 1 });
  assert.deepEqual(tableRange(t, { r: 0, c: 1 }, { r: 1, c: 1 }), { r1: 0, c1: 0, r2: 1, c2: 1 });
  const big = mergeCells(t, { r1: 0, c1: 1, r2: 1, c2: 1 });
  assert.equal(big.cells[0].text, '0\n1\n3\n4'); valid(big);
  const back = splitCells(big, wholeTable(big));
  assert.deepEqual(texts(back), ['0\n1\n3\n4', '', '2', '', '', '5', '6', '7', '8']); valid(back);
  assert.equal(splitCells(back, wholeTable(back)), null);
  assert.equal(mergeCells(t, { r1: 0, c1: 0, r2: 0, c2: 1 }), null, '이미 한 칸');
  assert.equal(mergeCells(T(1, 2, { cells: [{ text: 'x'.repeat(600) }, { text: 'y'.repeat(600) }] }), { r1: 0, c1: 0, r2: 0, c2: 1 }), null);
  const styled = mergeCells(T(1, 2, { cells: [{ text: 'ab', runs: [{ s: 0, e: 1, b: true }] }, { text: 'cd', runs: [{ s: 1, e: 2, c: '#ff0000' }] }] }), { r1: 0, c1: 0, r2: 0, c2: 1 });
  assert.deepEqual(styled.cells[0].runs, [{ s: 0, e: 1, b: true }, { s: 4, e: 5, c: '#ff0000' }]);
});
test('칸 사이를 옮긴다: 가려진 칸은 건너뛴다', () => {
  const t = mergeCells(T(2, 3), { r1: 0, c1: 0, r2: 1, c2: 1 });
  assert.deepEqual(nextCell(t, 1, 1), { r: 0, c: 2 });
  assert.deepEqual(nextCell(t, 0, 2), { r: 1, c: 2 });
  assert.equal(nextCell(t, 1, 2), null);
  assert.equal(nextCell(t, 0, 0, -1), null);
  assert.deepEqual([cellAt(t, 1, 1).r, cellAt(t, 1, 1).rs, cellAt(t, 9, 0)], [0, 2, null]);
});
test('선: 맞닿은 선은 오른쪽과 아래 칸에만 적는다', () => {
  const t = T(2, 2), none = setBorders(t, wholeTable(t), 'none');
  for (const c of none.cells) assert.deepEqual([c.bl, c.bt], [0, 0]);
  assert.deepEqual([none.cells[1].br, none.cells[0].br, none.cells[2].bb, none.cells[0].bb], [0, undefined, 0, undefined]);
  const outer = setBorders(t, wholeTable(t), 'outer');
  assert.deepEqual([outer.cells[0].bl, outer.cells[1].bl, outer.cells[2].bt, outer.cells[3].br], [undefined, 0, 0, undefined]);
  const one = setBorders(none, { r1: 0, c1: 0, r2: 0, c2: 0 }, 'all', 3);
  assert.deepEqual([one.cells[0].bl, one.cells[0].bt, one.cells[1].bl, one.cells[2].bt], [3, 3, 3, 3]);
  assert.deepEqual(setBorders(none, wholeTable(t), 'all').cells.map(({ text, ...c }) => c), [{}, {}, {}, {}]);
});
test('경계를 끈다: 칸은 양옆이 나눠 갖고, 줄은 표 높이가 바뀐다', () => {
  const t = T(2, 2);
  assert.deepEqual(dragCol(t, 1, .25).cols, [1.5, .5]);
  assert.ok(dragCol(t, 1, 5).cols[1] > 0);
  const tall = dragRow(t, 0, 10);
  assert.equal(tall.h, 50); assert.deepEqual(rowHeights(tall).map(Math.round), [30, 20]);
  assert.deepEqual(evenRows(tall, 0, 1).rows, [25, 25]);
});
test('탭으로 나뉜 글을 표로 읽는다', () => {
  assert.deepEqual(gridFromText('이름\t점수\r\n알지\t"두 줄\n""따옴표"""\r\n').cells.map((c) => c.text), ['이름', '점수', '알지', '두 줄\n"따옴표"']);
  assert.equal(gridFromText('그냥 글\n두 줄'), null);
  assert.equal(gridFromText('a\tb\n\tc').cells[2].text, '');
  assert.equal(gridFromText('"닫지 않음\tb').cells[0].text, '"닫지 않음');
  assert.equal(gridFromText(Array.from({ length: 61 }, () => 'a\tb').join('\n')).over, true);
});
test('합친 칸이 있는 줄들을 자리에 맞춰 놓는다', () => {
  const g = gridOf([[{ text: 'a', rs: 2 }, { text: 'b', cs: 2 }], [{ text: 'c' }, { text: 'd' }]]);
  assert.equal(g.C, 3); assert.deepEqual(g.cells.map((c) => c.text || ''), ['a', 'b', '', '', 'c', 'd']);
  assert.equal(gridOf([[{ text: 'a', cs: 30 }]]).over, true);
  assert.equal(gridOf([[{ text: 'a' }, { text: '', cs: 500 }]]).C, 1);
});
test('복사와 붙여넣기: 글이 그대로 돌아오고, 모자란 줄과 칸은 더한다', () => {
  const t = T(2, 2, { cells: [{ text: 'a\tb"c' }, { text: '둘\n줄' }, { text: '<b>' }, {}] });
  const { text, html } = rangeText(t, wholeTable(t));
  assert.deepEqual(gridFromText(text).cells.map((c) => c.text), ['a\tb"c', '둘\n줄', '<b>', '']);
  assert.ok(html.includes('&lt;b&gt;'));
  const filled = fillCells(T(2, 2), 1, 1, { R: 2, C: 2, cells: [{ text: 'p' }, { text: 'q' }, { text: 'r' }, {}] });
  assert.deepEqual([filled.rows.length, filled.cols.length], [3, 3]); assert.deepEqual(texts(filled), ['0', '1', '', '2', 'p', 'q', '', 'r', '']); valid(filled);
  assert.equal(fillCells(mergeCells(T(3, 3), { r1: 0, c1: 0, r2: 1, c2: 1 }), 1, 1, { R: 1, C: 1, cells: [{ text: 'x' }] }), null);
  assert.equal(fillCells(T(60, 2), 59, 0, { R: 2, C: 1, cells: [{}, {}] }), null);
});
test('꾸밈: 칸에 적거나 표 전체에 적고 칸의 것은 지운다', () => {
  let t = T(2, 2, { hr: true });
  t = styleTable(t, { r1: 0, c1: 0, r2: 0, c2: 0 }, { size: 4, color: '#ff0000', bgc: '#00ff00' });
  assert.deepEqual([t.cells[0].z, t.cells[0].color, t.cells[0].bgc], [2, '#ff0000', '#00ff00']);
  assert.equal(rangeLook(t).size, undefined); assert.equal(rangeLook(t, { r1: 0, c1: 0, r2: 0, c2: 0 }).size, 4);
  assert.equal(rangeLook(t, { r1: 0, c1: 0, r2: 0, c2: 1 }).bold, true);
  t = styleTable(t, null, { color: '#0000ff' });
  assert.deepEqual([t.color, t.cells[0].color], ['#0000ff', undefined]);
  t = styleTable(t, { r1: 0, c1: 0, r2: 0, c2: 0 }, { bgc: '' });
  assert.equal(t.cells[0].bgc, undefined);
  assert.equal(cellLook({ ...t, hbg: '#101010', color: '#1d2433' }, 0, 0, {}).color, '#ffffff');
  const run = setCellText(T(1, 1, { cells: [{ text: 'abcd', runs: [{ s: 2, e: 4, b: true }] }] }), 0, 0, 'Xabcd');
  assert.deepEqual(run.cells[0].runs, [{ s: 3, e: 5, b: true }]);
  assert.equal(patchCells(t, wholeTable(t), { italic: true }).cells[3].italic, true);
  assert.equal(tableSummary(T(2, 2)), '표 2줄 2칸: 0, 1, 2, 3');
});

test('표 조각: 정리해도 같고, 크기를 바꾸면 글자도 함께 바뀐다', () => {
  configure({ aspect: 16 / 9 });
  const it = newTable(sampleTable(3, 4));
  assert.deepEqual(cleanItem(it), it);
  assert.equal(it.hr, true);
  assert.equal(sizeOf(it), it.size);
  const big = scaleItem(it, 1.1);
  assert.ok(Math.abs(big.w / it.w - 1.1) < .01 && Math.abs(big.size / it.size - 1.1) < .01 && Math.abs(big.h / it.h - 1.1) < .01);
  assert.ok(resizeTo(it, 1).size < it.size);
  const [other] = reshapeItems([it], 16 / 9, 1);
  assert.ok(other.size > 0 && other.h > 0 && Math.abs((other.size / other.w) / (it.size / it.w) - 1) < .02);
  const red = restyle(it, 'color', '#ff0000');
  assert.equal(red.color, '#ff0000'); assert.equal(lookValue(red, 'color'), '#ff0000');
  assert.equal(restyle(it, 'bold', true).cells[5].bold, true);
});
test('표가 든 그림을 저장하고 다시 읽어도 같다', () => {
  const table = { ...newTable(mergeCells({ ...T(3, 3), h: 30 }, { r1: 0, c1: 0, r2: 1, c2: 1 })), id: 'etable123456' };
  const rec = cleanRecord({ id: 'd1abcdefgh', name: '표', ratio: '16:9', slides: [{ bg: 'paper', items: [table] }], uploads: [], updatedAt: 1 });
  assert.ok(rec, '기록');
  const { id, ...kept } = rec.slides[0].items[0];
  for (const k of ['cols', 'rows', 'cells', 'size', 'line', 'lc', 'valign']) assert.deepEqual(kept[k], table[k], k);
  assert.deepEqual(migrateRecord(JSON.parse(JSON.stringify(rec))).slides, rec.slides);
});
test('A4: 비율, pt, 작은 글씨', () => {
  const a4 = RATIOS.find((r) => r.id === '210:297');
  configure({ aspect: a4.aspect });
  assert.equal(paperWidth(), 210);
  assert.equal(aspectOf({ ratio: '210:297' }), a4.aspect);
  assert.ok(Math.abs(pointsOf(sizeOfPoints(11)) - 11) < .01);
  const small = resizeTo(newText({ text: '본문' }), sizeOfPoints(11));
  assert.ok(Math.abs(small.size - sizeOfPoints(11)) < .01, String(small.size));
  assert.deepEqual(cleanItem(small), small);
  assert.ok(Math.abs(sizeRange(small).min - sizeOfPoints(8)) < 1e-9);
  const back = cleanItem(resizeTo(small, 6));
  assert.equal(back.layout, undefined, '다시 키우면 표시를 뗀다');
  configure({ aspect: 16 / 9 });
  assert.equal(paperWidth(), 0);
  assert.equal(sizeRange(newText({ text: '본문' })).min, 2.5);
  assert.equal(resizeTo(newText({ text: '본문' }), 1).size, 2.5);
});
test('함께 편집: 줄을 더한 사람과 칸을 고친 사람의 것이 섞여도 표가 깨지지 않는다', () => {
  const t = { id: 'etable123456', t: 'table', ...T(2, 2) }, state = (items) => ({ ratio: '16:9', slides: [{ id: 'pslide123456', items }] });
  const ops = cleanOps(JSON.parse(JSON.stringify(diffState(state([t]), state([setCellText(t, 0, 0, '새 글')])))));
  assert.deepEqual(Object.keys(ops[0].set).sort(), ['cells', 'cols', 'rows']);
  const merged = applyOps(state([insertRows(t, 2)]), ops).state.slides[0].items[0];
  assert.equal(merged.cells.length, merged.rows.length * merged.cols.length);
});
test('찾아 바꾸기가 표 안의 글도 찾는다', () => {
  const slides = [{ items: [{ t: 'table', ...T(1, 3, { cells: [{ text: '학교 학교' }, { text: '집' }, { text: '학교' + 'x'.repeat(998) }] }) }] }];
  assert.equal(findText(slides, { find: '학교' }).total, 3);
  const { slides: next, count, skipped } = replaceText(slides, { find: '학교', replace: '우리 학교' });
  assert.deepEqual([count, skipped, next[0].items[0].cells[0].text], [2, 1, '우리 학교 우리 학교']);
  assert.equal(slides[0].items[0].cells[0].text, '학교 학교');
});
test('가장자리의 줄과 칸을 지우거나 넣어도 바깥 선과 안쪽 선이 뒤바뀌지 않는다', () => {
  // 안쪽 선만 있는 표: 어느 끝을 지워도 바깥 선이 생기지 않는다
  const none = setBorders(T(3, 3), { r1: 0, c1: 0, r2: 2, c2: 2 }, 'outer', 1), inner = setBorders(setBorders(none, wholeTable(none), 'none'), wholeTable(none), 'inner');
  const outside = (t) => { const C = t.cols.length, R = t.rows.length; return [...t.cells.slice(0, C).map((c) => c.bt), ...t.cells.slice((R - 1) * C).map((c) => c.bb), ...t.rows.flatMap((_, r) => [t.cells[r * C].bl, t.cells[r * C + C - 1].br])]; };
  for (const made of [deleteRows(inner, 0), deleteRows(inner, 2), deleteCols(inner, 0), deleteCols(inner, 2), insertRows(inner, 0, 2), insertCols(inner, 0, 2), insertRows(inner, 3), insertCols(inner, 3)]) {
    assert.ok(outside(made).every((v) => v === 0), JSON.stringify(outside(made)));
    valid(made);
  }
  assert.notEqual(insertRows(inner, 0).cells[3].bt, 0, '예전 첫 줄의 윗선은 이제 안쪽 선이다');
  assert.notEqual(insertCols(inner, 0).cells[1].bl, 0);
  // 바깥 선만 있는 표: 끝을 지워도 바깥 선이 남는다
  const outer = setBorders(setBorders(T(3, 3), { r1: 0, c1: 0, r2: 2, c2: 2 }, 'none'), { r1: 0, c1: 0, r2: 2, c2: 2 }, 'outer', 2);
  for (const made of [deleteRows(outer, 0), deleteRows(outer, 2), deleteCols(outer, 0), deleteCols(outer, 2)]) assert.ok(outside(made).every((v) => v === 2), JSON.stringify(outside(made)));
  // 선 없는 한 줄 표에 줄을 넣어도 선이 생기지 않는다
  const bare = setBorders(T(1, 2), { r1: 0, c1: 0, r2: 0, c2: 1 }, 'none');
  assert.ok(insertRows(bare, 1).cells.every((c) => c.bt === 0 && c.bl === 0));
});
test('제목 줄을 껐다 켜도 일부러 준 굵게가 남는다', () => {
  const on = valid(T(2, 2, { hr: true, cells: [{ text: 'a', bold: true }, { text: 'b' }, {}, {}] })), off = cleanTable({ ...on, hr: false });
  assert.equal(cellLook(off, 0, 0).bold, true);
  assert.equal(cellLook(off, 0, 1).bold, false);
});
test('탭이 든 보통 글은 표가 아니다', () => {
  for (const text of ['\t들여 쓴 첫 문장\n\t들여 쓴 둘째 문장', '•\t준비물\n•\t일정', '1.\t신청\n2.\t확인', '가.\t대상\n나.\t기간', '제목\n이름\t점수', '보통 문장\t하나\n탭 없는 문장'])
    assert.equal(pastedTable({ text }).grid, null, JSON.stringify(text));
  assert.equal(pastedTable({ text: '1\t김\n2\t이' }).grid.C, 2, '번호가 붙은 명단은 표다');
  assert.equal(pastedTable({ text: '가\t나', html: '<p>가\t나</p>' }).grid, null, '웹 쪽의 글');
  assert.equal(pastedTable({ text: Array.from({ length: 80 }, () => 'a\tb').join('\n') }).grid, null, '짐작한 표가 너무 크면 글로 넣는다');
});
test('한 칸만 복사하면 따옴표를 붙이지 않는다', () => {
  const t = T(1, 2, { cells: [{ text: '첫 줄\n둘  째' }, { text: 'b' }] });
  assert.equal(rangeText(t, { r1: 0, c1: 0, r2: 0, c2: 0 }).text, '첫 줄\n둘  째');
  assert.match(rangeText(t, wholeTable(t)).text, /^"첫 줄\n둘 {2}째"\tb$/);
  assert.match(rangeText(t, wholeTable(t)).html, /둘&nbsp;&nbsp;째/);
});
test('가져온 A3는 A4로 보지 않는다', () => {
  const A3 = 297 / 420;
  configure({ aspect: A3, sheet: { mm: 297, aspect: A3 } });
  assert.equal(paperWidth(), 0);
  configure({ aspect: 595 / 842, sheet: { mm: 209.9, aspect: 595 / 842 } });
  assert.equal(paperWidth(), 210);
  configure({ aspect: 16 / 9, sheet: null });
  assert.equal(paperWidth(210 / 297), 210);
  assert.equal(isPaper(595 / 842), true);
  assert.equal(isPaper(4 / 3), false);
});
test('A3로 가져온 자료를 온바탕의 A4로 바꾸면 A4가 되고, 되돌리면 다시 A3다', () => {
  const originalSize = { width: 15120000, height: 10692000, unit: 'emu' }, sheet = (size) => sheetOf({ originalSize, size });
  assert.ok(Math.abs(sheet({ ...originalSize }).mm - 420) < 0.01);
  assert.equal(sheet({ width: 297, height: 210, unit: 'px' }), null);
  assert.ok(sheet({ width: 210 * 15120000 / 10692000, height: 210, unit: 'px' }).mm > 400);
});
test('A4 글자 크기는 1pt씩 바뀌고 저장해도 그대로다', () => {
  configure({ aspect: 210 / 297 });
  for (const pt of [8, 11, 17, 23, 41]) assert.equal(Math.round(pointsOf(cleanItem({ ...newText(), text: 'a', size: sizeOfPoints(pt), layout: 'slide', long: true }).size) * 100) / 100, pt);
  configure({ aspect: 16 / 9 });
});
test('문서를 다른 비율로 통째로 맞춰도 작은 글이 커지지 않는다', () => {
  configure({ aspect: 210 / 297 });
  const text = cleanItem({ ...newText(), text: '본문', size: 1.9, w: 80, layout: 'slide', long: true });
  configure({ aspect: 16 / 9 });
  const [made] = reshapeItems([text], 210 / 297, 16 / 9, { fit: true });
  assert.ok(Math.abs(made.size - 1.9 * (210 / 297) / (16 / 9)) < 0.01, String(made.size));
});
test('줄과 칸을 넣고 지워도 선이 어긋나지 않는다: 합친 칸, 선 없는 제목 줄, 굵은 선', () => {
  const box = (r1, c1, r2, c2) => ({ r1, c1, r2, c2 }), bt = (t, r) => t.cells.slice(r * t.cols.length, (r + 1) * t.cols.length).map((c) => c.bt ?? 1);
  // 선 없는 제목 줄 아래에 모든 선: 제목을 지우면 표의 윗선이 남고, 제목 위에 줄을 넣어도 선이 생기지 않는다
  for (const merged of [false, true]) {
    const plain = merged ? mergeCells(T(3, 3), box(0, 0, 0, 2)) : T(3, 3), t = setBorders(setBorders(plain, box(0, 0, 0, 2), 'none'), box(1, 0, 2, 2), 'all');
    assert.deepEqual(bt(deleteRows(t, 0), 0), [1, 1, 1]);
    const up = insertRows(t, 0);
    assert.deepEqual([up.cells[0].bt, up.cells[3].bt], [0, 0]);
    const down = insertRows(t, 1, 1, 0);
    assert.deepEqual([bt(down, 1), bt(down, 2)], [[0, 0, 0], [1, 1, 1]]);
    assert.ok(down.cells.slice(3, 6).every((c) => c.bl === 0));
  }
  const foot = setBorders(setBorders(T(3, 3), box(2, 0, 2, 2), 'none'), box(0, 0, 1, 2), 'all');
  assert.ok(deleteRows(foot, 2).cells.slice(3).every((c) => c.bb === undefined));
  // 합친 제목 줄 + 바깥 선만
  const frame = mergeCells(T(3, 3), box(0, 0, 0, 2)), outer = setBorders(setBorders(frame, wholeTable(frame), 'none'), wholeTable(frame), 'outer'), below = insertRows(outer, 1, 1, 0);
  assert.deepEqual(below.cells.slice(3, 6).map((c) => [c.bl ?? 1, c.bt ?? 1]), [[1, 0], [0, 0], [0, 0]]);
  // 이름표 칸을 세로로 합치고 안쪽 선만: 끝에 줄을 더하면 새 줄 위에 선이 이어진다
  const label = mergeCells(T(3, 2), box(0, 0, 2, 0)), net = setBorders(setBorders(label, wholeTable(label), 'none'), wholeTable(label), 'inner');
  assert.deepEqual(bt(insertRows(net, 3, 1, 2), 3), [1, 1]);
  // 제목 줄 아래의 굵은 선은 제목 줄에 붙어 있고 하나만 있다
  const thick = T(4, 2); for (const c of [2, 3]) thick.cells[c].bt = 3;
  for (const made of [insertRows(thick, 1, 1, 0), insertRows(thick, 1, 1, 1), insertRows(thick, 2, 1, 1)]) assert.deepEqual([1, 2, 3, 4].map((r) => bt(made, r)[0]), [3, 1, 1, 1]);
  // 제목 칸의 굵게는 새 줄에 따라오지 않는다
  const bold = insertRows(T(2, 2, { hr: true, cells: [{ text: 'a', bold: true }, { bold: true }, {}, {}] }), 1, 1, 0);
  assert.equal(bold.cells[2].bold, undefined);
});
test('줄과 칸 바꾸기를 마구 이어도 표가 깨지지 않고, 한 가지 선으로 된 표는 그대로다', () => {
  let seed = 7;
  const rand = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
  for (let round = 0; round < 400; round++) {
    const kind = ['all', 'none', 'h', 'outer', 'inner'][round % 5];
    let t = T(2 + rand(4), 2 + rand(4));
    if (rand(2)) { const r = rand(t.rows.length), c = rand(t.cols.length); t = mergeCells(t, { r1: r, c1: c, r2: rand(t.rows.length - r) + r, c2: rand(t.cols.length - c) + c }) || t; }
    if (kind === 'none' || kind === 'outer' || kind === 'inner') t = setBorders(t, wholeTable(t), 'none');
    if (kind !== 'none' && kind !== 'all') t = setBorders(t, wholeTable(t), kind);
    for (let k = 0; k < 5; k++) {
      const R = t.rows.length, C = t.cols.length, r = rand(R), c = rand(C), below = rand(2);
      t = [() => insertRows(t, r + below, 1 + rand(2), r), () => insertCols(t, c + below, 1 + rand(2), c), () => (R > 2 ? deleteRows(t, r) : t), () => (C > 2 ? deleteCols(t, c) : t)][rand(4)]() || t;
      valid(t);
      if (kind === 'all') assert.ok(t.cells.every((v) => ['bt', 'bb', 'bl', 'br'].every((e) => (v[e] ?? 1) === 1)));
      if (kind === 'none') { const again = setBorders(t, wholeTable(t), 'none'); assert.deepEqual(cleanTable(again), cleanTable(t), `${kind} ${round}`); }
      if (kind === 'outer' || kind === 'inner') { const edge = kind === 'outer' ? 1 : 0, R2 = t.rows.length, C2 = t.cols.length, own = tableOwners(t); for (let q = 0; q < C2; q++) { assert.equal(t.cells[own[q]].bt ?? 1, edge, `${kind} ${round}`); assert.equal(t.cells[own[(R2 - 1) * C2 + q]].bb ?? 1, edge, `${kind} ${round}`); } }
    }
  }
});
test('온바탕에서 복사한 한 칸의 따옴표, 줄여 둔 글의 작게 단추, 틀의 작은 글', () => {
  for (const text of ['①\t첫째\n②\t둘째', '▶\t첫째\n▶\t둘째', '※\t유의']) assert.equal(pastedTable({ text }).grid, null);
  assert.equal(pastedTable({ text: '36.5\t김\n37.1\t이' }).grid.R, 2);
  configure({ aspect: 297 / 210 });
  const tiny = cleanItem({ ...newText(), text: 'a', size: 0.8, layout: 'slide', long: true });
  assert.equal(sizeRange(tiny).min, 0.8);
  assert.ok(scaleItem(tiny, 0.9).size <= 0.8);
  configure({ aspect: 16 / 9 });
});
test('한도의 값', () => assert.deepEqual(TABLE_LIMITS, { rows: 60, cols: 20, cells: 600, text: 1000, total: 20000 }));
test('학생 이름의 표시: 복사한 글의 표시를 읽고, 명렬표 옆에 더한 칸은 이름 자리가 아니다', () => {
  assert.equal(pastedTable({ text: '김나래', html: '<p data-names="1">김나래</p>' }).who, true);
  assert.equal(pastedTable({ text: '김나래', html: '<meta charset="utf-8"><p style="color:red" data-names="1">김나래</p>' }).who, true);
  assert.equal(pastedTable({ text: '김나래', html: '<p>김나래</p>' }).who, undefined);
  assert.equal(pastedTable({ text: '김나래' }).who, undefined);
  const seats = (t) => t.cells.map((c) => (c.seat ? 1 : 0)).join('');
  const list = T(2, 2, { cells: [{ text: '1' }, { text: '김나래', seat: 1 }, { text: '2' }, { text: '강하늘', seat: 1 }] });
  assert.equal(seats(insertCols(list, 2, 1, 1)), '010010');
  assert.equal(seats(insertCols(list, 1, 1, 1)), '001001');
  assert.equal(seats(insertRows(list, 2, 1, 1)), '010101', '줄을 더하면 학생이 는 것이다');
  const room = T(1, 2, { cells: [{ text: '김나래', seat: 1 }, { text: '강하늘', seat: 1 }] });
  assert.equal(seats(insertCols(room, 2, 1, 1)), '111', '자리표는 자리가 는다');
});
