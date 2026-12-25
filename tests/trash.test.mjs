// 휴지통(app/trash.js)의 판단: 남은 날, 켤 때 치울 것, 되살릴 이름표, 목록에 보일 것. 담고 꺼내는 일은 tests/browser/trash.test.mjs 가 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {TRASH_DAYS, daysLeft, isExpired, trashRow, shownRows, sweepPlan, restoreIds} from '../app/trash.js';
import {newRecord, cardOf, createdOf, isDesignId, newDesignId} from '../app/designs.js';

const DAY = 864e5, now = Date.UTC(2026, 11, 25, 3);
const row = (key, state, ago, ids = ['d' + key + '000000']) => ({key, state, deletedAt: now - ago, parts: ids.map(id => ({id}))});

test('한 번 지운 것이 한 줄: 파트를 함께 지우면 묶음으로, 영상과 녹음 열쇠는 겹치지 않게 적는다', () => {
  const one = {...cardOf(newRecord('16:9')), name: '봄 소풍', videos: ['v1'], voices: []};
  const single = trashRow([one], {now, rand: 0.5});
  assert.equal(single.state, 'writing');
  assert.equal(single.name, '봄 소풍');
  assert.equal(single.deck, null);
  assert.equal(single.synced, false);
  const parts = [1, 2].map(n => ({...cardOf(newRecord('16:9')), id: 'dpart00000' + n, name: `수업 · ${n}`, pages: 3, videos: ['v1', 'v' + n], voices: ['a1']}));
  const deck = trashRow(parts, {now, name: '수업', synced: true, deck: {title: '수업', pageOrder: ['p2', 'p1']}});
  assert.equal(deck.pages, 6);
  assert.deepEqual(deck.videos, ['v1', 'v2']);
  assert.deepEqual(deck.voices, ['a1']);
  assert.deepEqual(deck.deck, {title: '수업', pageOrder: ['p2', 'p1']});
  assert.deepEqual(deck.parts.map(p => p.id), ['dpart000001', 'dpart000002']);
  assert.equal(JSON.stringify(deck).includes('slides'), false, '줄에는 그림의 내용이 없다');
});

test('30일을 두고, 기기의 시계가 뒤로 가도 30일을 넘겨 적지 않는다', () => {
  assert.equal(daysLeft({deletedAt: now}, now), TRASH_DAYS);
  assert.equal(daysLeft({deletedAt: now - 1.5 * DAY}, now), 29);
  assert.equal(daysLeft({deletedAt: now - 29.5 * DAY}, now), 1);
  assert.equal(daysLeft({deletedAt: now + 5 * DAY}, now), TRASH_DAYS);
  assert.equal(isExpired({deletedAt: now - 30 * DAY}, now), false);
  assert.equal(isExpired({deletedAt: now - 30 * DAY - 1}, now), true);
});

test('옮기다 멈춘 것: 내 그림에 원본이 있으면 사본만 치우고, 원본이 없으면 휴지통에 남긴다', () => {
  const live = ['dlive0000'];
  const rows = [
    row('a', 'moved', DAY), row('b', 'moved', 31 * DAY),
    row('c', 'writing', DAY), row('d', 'writing', 60e3),                   // 방금 시작한 것은 다른 창이 옮기는 중일 수 있다
    row('e', 'kept', DAY, live), row('f', 'kept', 60e3, live), row('g', 'kept', DAY),
    row('h', 'moved', DAY, live),                                          // 계정에서 같은 그림을 다시 받았다: 휴지통의 것도 그대로 둔다
  ];
  const plan = sweepPlan(rows, live, now), keys = list => list.map(r => r.key);
  assert.deepEqual(keys(plan.purge), ['b']);
  assert.deepEqual(keys(plan.drop), ['c', 'e']);
  assert.deepEqual(keys(plan.settle), ['g']);
  assert.deepEqual(keys(shownRows(rows, live, now)), ['a', 'g', 'h']);
});

test('되살릴 이름표: 그대로 쓰되, 계정에서 지웠거나 같은 이름표가 있으면 모두 새로 만들고 만든 때를 물려준다', () => {
  const made = Date.UTC(2026, 4, 5), parts = [{id: newDesignId(made, 0.1)}, {id: newDesignId(made + 1, 0.2)}];
  assert.deepEqual(restoreIds(parts, []), parts.map(p => p.id));
  for (const ids of [restoreIds(parts, [], true), restoreIds(parts, [parts[1].id])]) {
    assert.equal(new Set([...ids, ...parts.map(p => p.id)]).size, 4);
    assert.ok(ids.every(isDesignId));
    assert.deepEqual(ids.map(id => createdOf({id})), [made, made + 1]);
  }
  // 우연히 같은 이름표가 나오면 다시 뽑는다
  const picks = [parts[0].id, 'dnew00001', 'dnew00001', 'dnew00002'];
  assert.deepEqual(restoreIds(parts, parts.map(p => p.id), true, () => picks.shift()), ['dnew00001', 'dnew00002']);
  const old = restoreIds([{id: 'd' + 'f'.repeat(24)}], [], true)[0];     // 가져온 PPT 파트처럼 만든 때를 알 수 없는 이름표
  assert.ok(isDesignId(old) && createdOf({id: old}) > Date.UTC(2026, 0, 1) - 1);
});
