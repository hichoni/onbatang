// 틀의 큰 글에 적어 두는 자리(room): 글을 고치면 이 자리에 맞춰 크기를 정한다(src/text-fit.js). 크기를 재는 것은 브라우저 시험이 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { autoSized, calmSize, carryTitle, cleanDesign, cleanItem, layoutItems, layoutList, moveItem, reshapeItems, scaleItem } from '../src/model.js';
import { cleanRecord, newRecord } from '../app/designs.js';
import { setupApp } from '../app/setup.js';

// 한 글자씩 내려 쓴 세로 제목은 줄이 많아도 제목이다
const upright = (text) => text.split('\n').every((line) => line.trim().length <= 1);
const texts = (items) => items.filter((it) => it.t === 'text');

test('틀의 제목에는 원래 자리가 적히고, 본문과 긴 글에는 적히지 않는다', () => {
  for (const ratio of ['16:9', '1:1', '210:297', '500:90']) {
    setupApp(ratio);
    for (const layout of layoutList()) {
      const list = texts(layoutItems(layout.id)), most = Math.max(0, ...list.map((it) => it.size));
      for (const it of list) {
        if (it.room) {
          assert.deepEqual(it.room, { text: it.text, font: it.font, size: it.size, w: it.w, nowSize: it.size, nowW: it.w }, layout.id);
          assert.ok(it.size === most || it.size >= calmSize() * 1.5, `${layout.id} ${it.text}`);
          assert.ok(it.text.length <= 40 && (it.text.split('\n').length <= 3 || upright(it.text)), `${layout.id} ${it.text}`);
        }
      }
      const title = list.filter((it) => it.size === most && it.text.length <= 40 && (it.text.split('\n').length <= 3 || upright(it.text)));
      assert.ok(title.every(autoSized), `${layout.id} ${ratio}`);
    }
  }
  setupApp('16:9');
});

test('사람이 크기나 너비를 바꾸면 다시 맞추지 않고, 옮기거나 저장했다 열어도 표는 그대로다', () => {
  setupApp('16:9');
  const title = texts(layoutItems('deck-sea-cover')).find((it) => it.room);
  assert.ok(autoSized(title));
  assert.ok(autoSized(moveItem(title, 40, 40, { snap: false }).item));
  assert.ok(autoSized(cleanItem({ ...title, text: '가을 체육대회', color: '#ff0000' })));
  assert.ok(autoSized(cleanDesign(JSON.parse(JSON.stringify({ items: [title] }))).items[0]));
  const record = { ...newRecord('16:9'), slides: [{ items: [title] }] };
  assert.deepEqual(cleanRecord(JSON.parse(JSON.stringify(record))).slides[0].items[0].room, title.room, '저장한 자료에도 남는다');
  assert.ok(!autoSized(cleanItem({ ...title, size: 12 })));
  assert.ok(!autoSized(cleanItem({ ...title, w: 60 })));
  assert.ok(!autoSized(scaleItem(title, .8)));
});

test('전에 만든 자료에는 자리가 생기지 않고, 어긋난 표는 버린다', () => {
  const old = { t: 'text', text: '가을 소풍', x: 50, y: 50, w: 80, size: 9 };
  assert.ok(!('room' in cleanItem(old)));
  for (const room of [null, 1, {}, { text: '', size: 9, w: 80, nowSize: 9, nowW: 80 }, { text: '가'.repeat(41), size: 9, w: 80, nowSize: 9, nowW: 80 }, { text: '제목', size: '9', w: 80, nowSize: 9, nowW: 80 }, { text: '제목', size: 9, w: 80, nowSize: Infinity, nowW: 80 }])
    assert.ok(!('room' in cleanItem({ ...old, room })), JSON.stringify(room));
  assert.deepEqual(cleanItem({ ...old, room: { text: '제목', size: 12, w: 80, nowSize: 9, nowW: 80, more: 1 } }).room, { text: '제목', size: 12, w: 80, nowSize: 9, nowW: 80 });
  // 틀의 글꼴도 함께 적는다. 글꼴 이름이 아닌 것은 버린다
  assert.equal(cleanItem({ ...old, room: { text: '제목', font: 'jua', size: 12, w: 80, nowSize: 9, nowW: 80 } }).room.font, 'jua');
  assert.ok(!('font' in cleanItem({ ...old, room: { text: '제목', font: '"><b>', size: 12, w: 80, nowSize: 9, nowW: 80 } }).room));
});

test('장의 모양을 바꾸며 통째로 줄이면 자리도 함께 줄고, 틀을 바꿔도 새 틀의 자리를 따른다', () => {
  setupApp('16:9');
  const items = layoutItems('deck-meal-cover'), title = items.find((it) => it.room);
  setupApp('1:1');
  const small = reshapeItems(items, 16 / 9, 1, { fit: true }).find((it) => it.room), wide = reshapeItems([small], 1, 16 / 9, { fit: true })[0];
  assert.ok(autoSized(small) && autoSized(wide));
  assert.ok(wide.size < title.size && Math.abs(wide.room.size - wide.size) < .01 && Math.abs(wide.room.w - wide.w) < .1);
  setupApp('16:9');
  // 둘로 나뉜 제목에 옮기면 빠진 조각의 자리까지 쓴다
  const written = [{ t: 'text', text: '도형의 넓이와 부피', x: 50, y: 50, w: 80, size: 9 }], fresh = layoutItems('tbook');
  const { items: moved, title: words } = carryTitle(written, fresh), slot = moved.find((it) => it.text === words);
  assert.equal(fresh.length - moved.length, 1);
  assert.equal(slot.room.text.split('\n').length, 2);
  assert.ok(autoSized(slot) && slot.y > fresh.find((it) => it.x === slot.x && it.size === slot.size).y);
});

test('저절로 줄인 표도 처음 크기를 적어 두고 저장하며, 크기를 바꾸면 따르지 않는다', () => {
  setupApp('16:9');
  const room = { size: 3, w: 80, nowSize: 2.2, nowW: 80 };
  const table = cleanItem({ t: 'table', x: 50, y: 50, w: 80, h: 60, size: 2.2, cols: [1, 1], rows: [1, 1], cells: [{ text: '이름' }, {}, {}, {}], room });
  assert.deepEqual(table.room, room);
  assert.ok(autoSized(table) && !autoSized(scaleItem(table, .8)));
  const record = { ...newRecord('16:9'), slides: [{ items: [table] }] };
  assert.deepEqual(cleanRecord(JSON.parse(JSON.stringify(record))).slides[0].items[0].room, room);
  assert.ok(!('room' in cleanItem({ ...table, room: { size: 3 } })));
  assert.ok(!('room' in cleanItem({ t: 'shape', shape: 'rect', x: 50, y: 50, w: 20, h: 20, room })));
});
