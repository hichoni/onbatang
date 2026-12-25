// 숫자로 적는 자리와 크기(src/resize.js), 여럿 꾸미기와 긴 글(src/model.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import {frameOf, setFrame} from '../src/resize.js';
import {canLook, cleanDesign, cleanItem, duplicateItem, pasteItem, restyle, roomyText, sharedLook, splitText, textLimit, newText, configure, moveItem, clampShift, alignItem, scaleItems} from '../src/model.js';
import {validatePageInput, newId} from '../src/document.js';
import {newRecord, migrateRecord} from '../app/designs.js';

const shape = patch => cleanItem({t: 'shape', shape: 'rect', x: 50, y: 50, w: 20, h: 30, color: '#334455', ...patch});
const text = patch => cleanItem({t: 'text', text: '글', x: 50, y: 50, w: 40, size: 5, color: '#123456', align: 'c', ...patch});
const sizeOf = it => ({w: it.w, h: it.h});

test('numbers show the top left corner, and typing a size keeps that corner', () => {
  const item = shape();
  assert.deepEqual(frameOf(item, sizeOf(item)), {x: 40, y: 35, w: 20, h: 30, rot: 0, autoHeight: false});
  let next = setFrame(item, 'x', 10, sizeOf(item)); assert.equal(next.x, 20); assert.equal(next.y, 50);
  next = setFrame(item, 'w', 25.5, sizeOf(item));
  assert.equal(next.w, 25.5); assert.equal(frameOf(next, sizeOf(next)).x, 40); assert.equal(next.y, 50);
  next = setFrame(item, 'h', 10, sizeOf(item));
  assert.deepEqual([next.h, frameOf(next, sizeOf(next)).y, next.x], [10, 35, 50]);
  assert.equal(setFrame(item, 'rot', 88, sizeOf(item)).rot, 88, 'a typed angle is kept as typed');
  assert.equal(setFrame(item, 'rot', 270, sizeOf(item)).rot, -90);
  assert.equal(setFrame(item, 'rot', -45, sizeOf(item)).rot, -45);
});

test('typed numbers respect the limits, fixed ratios, natural text height and locks', () => {
  const item = shape();
  assert.equal(setFrame(item, 'w', 999, sizeOf(item)).w, 140);
  assert.equal(setFrame(item, 'w', -5, sizeOf(item)).w, 2);
  assert.equal(setFrame(item, 'x', 500, sizeOf(item)).x, 100);
  assert.equal(setFrame(item, 'w', NaN, sizeOf(item)), item);
  assert.equal(setFrame(shape({lock: true}), 'w', 5, {w: 20, h: 30}).w, 20);
  const emoji = cleanItem({t: 'emoji', ch: '🐱', x: 50, y: 50, w: 20}), size = {w: 24, h: 40};
  const big = setFrame(emoji, 'h', 80, size);
  assert.equal(big.w, 40, 'an emoji grows as a whole'); assert.equal(big.x - 24, 50 - 12);
  const words = text();
  assert.equal(setFrame(words, 'h', 50, {w: 40, h: 10}), words, 'the text decides its own height');
  const wrapped = setFrame(words, 'w', 20, {w: 40, h: 10}, it => ({w: it.w, h: 20}));
  assert.deepEqual([wrapped.w, wrapped.x, wrapped.y], [20, 40, 55], 'the top left stays while the text wraps taller');
  assert.ok(frameOf(words, {w: 40, h: 10}).autoHeight);
});

test('styling several pieces changes only what each one supports', () => {
  const photo = cleanItem({t: 'image', url: 'data:image/png;base64,AAAA', x: 50, y: 50, w: 20, h: 20});
  const list = [text(), shape(), photo, shape({line: 1.2, lc: '#aa0000', hollow: true}), text({lock: true})];
  assert.deepEqual(list.map(it => canLook(it, 'color')), [true, true, false, true, false]);
  assert.deepEqual(list.map(it => canLook(it, 'op')), [true, true, true, true, false]);
  const red = list.map(it => restyle(it, 'color', '#ff0000'));
  assert.equal(red[0].color, '#ff0000'); assert.equal(red[1].color, '#ff0000');
  assert.equal(red[2], photo); assert.equal(red[4], list[4]);
  assert.deepEqual([red[3].lc, red[3].hollow, red[3].color], ['#ff0000', true, list[3].color], 'an outline-only shape changes its outline');
  assert.equal(restyle(red[0], 'color', '#ff0000'), red[0], 'nothing to do returns the same piece');
  assert.equal(restyle(photo, 'size', 5), photo);
});

test('relative and exact sizes, mixed values, imported fonts and partly styled words', () => {
  const a = text({size: 5}), b = text({size: 8, bold: true});
  assert.deepEqual([a, b].map(it => restyle(it, 'size', v => v + 1).size), [6, 9]);
  assert.equal(restyle(text({size: 30}), 'size', v => v + 1).size, 30);
  assert.equal(restyle(a, 'size', 0.5).size, 2.5);
  assert.deepEqual(sharedLook([a, b, shape()], 'size'), {count: 2, value: undefined, mixed: true});
  assert.deepEqual(sharedLook([a, a, shape()], 'size'), {count: 2, value: 5, mixed: false});
  assert.equal(sharedLook([a, b], 'bold').mixed, true);
  const imported = cleanItem({...text(), layout: 'slide', typeface: 'Arial'});
  assert.equal(sharedLook([imported], 'font').value, 'Arial');
  assert.equal(restyle(imported, 'font', 'gothic').typeface, undefined);
  const partly = text({text: '가나다라', runs: [{s: 0, e: 2, b: true, c: '#00ff00'}]});
  const plain = restyle(partly, 'color', '#ff0000');
  assert.deepEqual(plain.runs, [{s: 0, e: 2, b: true}]);
});

test('long text stays whole through saving, reopening and copying, and short boxes are untouched', () => {
  const long = '가나다라 '.repeat(200).trim(), short = text();
  assert.equal(roomyText(short, '짧은 글'), short);
  const item = {...roomyText(short, long), text: long, id: newId()};
  assert.equal(textLimit(item), 4096); assert.equal(item.hangingPunct, false); assert.equal(item.long, true);
  assert.equal(cleanDesign({bg: '#ffffff', items: [item]}).items[0].text, long);
  const record = newRecord('16:9');
  record.slides[0].items = [cleanItem(item)];
  const again = migrateRecord(JSON.parse(JSON.stringify(migrateRecord(record)))).slides[0].items[0];
  assert.deepEqual([again.text, again.layout, again.hangingPunct, again.long], [long, 'slide', false, true]);
  assert.equal(duplicateItem([cleanItem(item)], 0).text, long);
  assert.equal(newText(long, roomyText({size: 5}, long)).text, long);
});

test('splitting very long text loses no letters and prefers paragraph ends', () => {
  const paragraph = '선생님이 붙여 넣은 긴 글입니다. '.repeat(20).trim(), all = Array.from({length: 30}, () => paragraph).join('\n');
  const parts = splitText(all, 4096);
  assert.ok(parts.length > 1 && parts.every(p => p.length <= 4096));
  assert.equal(parts.join('\n'), all);
  assert.equal(splitText('가'.repeat(9000)).join(''), '가'.repeat(9000));
  assert.deepEqual(splitText('짧은 글'), ['짧은 글']);
  assert.ok(splitText('😀'.repeat(3000)).every(p => !/[\ud800-\udbff]$/.test(p)), 'an emoji is never cut in half');
});

test('one long box does not let ordinary pieces grow past what the page may hold without it', () => {
  configure({maxItems: 40, maxPhotos: 10});
  const long = cleanItem({...roomyText(text(), '가'.repeat(500)), text: '가'.repeat(500), id: newId()});
  const list = [long, ...Array.from({length: 40}, () => shape({id: newId()}))];
  assert.equal(duplicateItem(list, 1), null);
  assert.equal(pasteItem(list, shape()), null);
  assert.equal(duplicateItem(list, 0), null, 'a long box counts as an ordinary piece: it becomes one again when it is shortened');
  assert.ok(duplicateItem(list.slice(0, 40), 0) === null && duplicateItem(list.slice(0, 39), 0));
  validatePageInput({items: list.slice(1)});
});

test('an app that lowered the text limit keeps it: long text is split, never marked', () => {
  configure({maxText: 10});
  try {
    const long = '가나다라마바사 아자차카타파하', item = text();
    assert.equal(roomyText(item, long), item);
    const parts = splitText(long);
    assert.ok(parts.every(p => p.length <= 10)); assert.equal(parts.join(' '), long);
  } finally { configure({maxText: 120}); }
});

test('a long box is an ordinary box again once its text is short, imported text never changes', () => {
  const long = '가'.repeat(300), item = cleanItem({...roomyText(text({w: 60, size: 5, bold: true}), long), text: long, id: newId()});
  const short = cleanItem({...item, text: '가'.repeat(119)}, {keepSpaces: true});
  assert.deepEqual([short.layout, short.long, short.hangingPunct, short.bold, short.w], [undefined, undefined, undefined, true, 60]);
  assert.equal(cleanItem({...item, y: 178, text: '짧다'}).layout, 'slide', 'not while an ordinary box could not stay in the same place');
  assert.equal(cleanItem({...item, size: 2, text: '짧다'}).size, 2);
  const imported = cleanItem({...text(), layout: 'slide', text: '가져온 글'});
  assert.deepEqual([imported.layout, imported.long], ['slide', undefined]);
  assert.equal(cleanItem({...text(), long: true}).long, undefined, 'the mark means nothing without the layout');
});

test('a box taller than the page can be moved until its beginning or its end shows, others keep their centre on the page', () => {
  const long = cleanItem({...roomyText(text(), '가'.repeat(3000)), text: '가'.repeat(3000), y: 179, id: newId()}), move = (it, y, tall) => moveItem(it, it.x, y, {snap: false, tall}).item.y;
  assert.equal(move(long, 179, 350), 179); assert.equal(move(long, 900, 350), 185); assert.equal(move(long, -900, 350), -85);
  assert.equal(move(long, 179, 60), 100); assert.equal(move(text(), 179, 350), 100);
  assert.deepEqual(clampShift([long, text({y: 50})], 0, 80, [350, 10]), [0, 6]);
  assert.deepEqual(clampShift([long, text({y: 50})], 0, -80, [350, 10]), [0, -50]);
  assert.equal(alignItem(long, 'top', 40, 175).y, 175); assert.equal(alignItem(text(), 'top', 40, 175).y, 100);
  assert.ok(scaleItems([long], 1.1, 50, 4).items[0].y > 179);
});
