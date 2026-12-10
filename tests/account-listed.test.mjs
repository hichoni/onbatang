// 목록 먼저(app/sync.js · app/designs.js): 계정이 이 기기에 없는 그림을 목록으로만 알려 주면 내용은 받지 않고,
// 첫 화면이 고른 그림만 내려받는다. 계정이 내용째로 주는 예전 방식은 그대로다(tests/minican-sync.test.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeAccount, takeListed } from '../app/sync.js';
import { newDesignId, cleanListed, cloudEntries } from '../app/designs.js';

const rec = (id, updatedAt, name = '그림') => ({ id, name, ratio: '1:1', slides: [{ bg: 'paper', items: [{ t: 'text', x: 50, y: 50, w: 80, text: name }] }], uploads: [], updatedAt });
const row = (id, updatedAt, name = '그림', more = {}) => ({ id, updatedAt, name, listed: true, ...more });
const ids = (n, at = 1800000000000) => Array.from({ length: n }, (_, i) => newDesignId(at + i, (i + 1) / 20));
function localStore(list) {
  const m = new Map(list.map((r) => [r.id, r]));
  return { m, list: async () => [...m.values()], put: async (r) => { m.set(r.id, r); return r; }, remove: async (id) => { m.delete(id); } };
}

test('목록으로만 온 그림은 이 기기에 없으면 받지 않고 알려만 준다. 이 기기 것은 다시 올리지도 않는다', async () => {
  const [a, b, c, d] = ids(4);
  const store = localStore([rec(a, 100, '이 기기 것'), rec(b, 100, '계정이 새것')]);
  const loaded = [], sent = [], asked = [], told = [];
  const sync = {
    pull: async (options) => { asked.push(options); return { records: [rec(a, 100)], listed: [row(b, 200, '계정 판'), row(c, 300, '계정에만 1'), row(d, 400, '계정에만 2')], deleted: [] }; },
    load: async (r) => { loaded.push(r.id); return rec(r.id, r.updatedAt, r.name); },
    push: async (r) => { sent.push(r.id); }, drop: async () => {},
  };
  const out = await mergeAccount(sync, { ...store, cloud: (rows) => told.push(rows.map((r) => r.id)) });
  assert.equal(asked.length, 1);
  assert.equal(asked[0].listed, true, '목록 먼저를 아는 곳인지 물어본다');
  assert.deepEqual(asked[0].local.map((r) => r.id), [a, b], '이 기기의 목록도 넘겨 준다(계정 쪽이 이 기기의 그림을 또 읽지 않게)');
  assert.deepEqual(loaded, [b], '이 기기에 있던 그림이 계정에서 더 새로우면 받는다');
  assert.equal(store.m.get(b).name, '계정 판');
  assert.deepEqual([store.m.has(c), store.m.has(d)], [false, false], '이 기기에 없는 그림은 받지 않는다');
  assert.deepEqual(out.cloud.map((r) => r.id), [c, d]);
  assert.deepEqual(told, [[c, d]]);
  assert.deepEqual([out.got, out.sent, out.removed], [1, 0, 0]);
  assert.deepEqual(sent, []);
});

test('목록으로만 온 그림도 계정에 있는 것이다: 다른 기기에서 지운 표시보다 앞서고, 이 기기가 더 새것이면 올린다', async () => {
  const [a, b] = ids(2, 1800000001000);
  const store = localStore([rec(a, 100), rec(b, 900, '이 기기가 새것')]);
  const sent = [], told = [];
  const out = await mergeAccount({
    pull: async () => ({ records: [], listed: [row(a, 100), row(b, 500)], deleted: [{ id: a, at: 400 }] }),
    load: async () => { throw Error('받지 않아야 한다'); }, push: async (r) => { sent.push(r.id); }, drop: async () => {},
  }, { ...store, cloud: (rows) => told.push(rows.length) });
  assert.ok(store.m.has(a), '계정 목록에 있는 그림은 지우지 않는다');
  assert.deepEqual(sent, [b]);
  assert.deepEqual([out.got, out.sent, out.removed, out.cloud], [0, 1, 0, undefined]);
  assert.deepEqual(told, [0], '받지 않고 둔 것이 없으면 빈 목록으로 알린다(전에 보이던 칸을 치운다)');
});

test('같은 그림이 내용째로도 왔으면 그쪽을 쓰고, 계정이 받지 않는 종류와 모양이 이상한 것은 뺀다', async () => {
  const [a, b, c] = ids(3, 1800000002000);
  const store = localStore([]);
  const out = await mergeAccount({
    accepts: (r) => r.source?.kind !== 'pptx',
    pull: async () => ({ records: [rec(a, 100)], listed: [row(a, 100), row(b, 100, 'PPT', { source: { kind: 'pptx' } }), row(c, 100), row('bad', 1), row(c, 100), { id: c }], deleted: [] }),
    load: async (r) => r, push: async () => {}, drop: async () => {},
  }, store);
  assert.deepEqual(out.cloud.map((r) => r.id), [c]);
  assert.ok(store.m.has(a));
});

test('고른 그림 받기: 파트를 load 로 완성해 이 기기에 적고, 받은 수를 알린다. 하나라도 못 받으면 오류로 끝나고 받은 것은 남는다', async () => {
  const [a, b, c] = ids(3, 1800000003000);
  const store = localStore([]), steps = [];
  const sync = { load: async (r) => rec(r.id, r.updatedAt, r.name) };
  const saved = await takeListed(sync, store, [row(a, 10, '수업 · 1'), row(b, 11, '수업 · 2')], (done, total) => steps.push(`${done}/${total}`));
  assert.deepEqual(saved.map((r) => r.name), ['수업 · 1', '수업 · 2']);
  assert.deepEqual(steps, ['1/2', '2/2']);
  assert.deepEqual([...store.m.keys()].sort(), [a, b].sort());
  await assert.rejects(takeListed({ load: async (r) => (r.id === c ? Promise.reject(Error('끊김')) : rec(r.id, 1)) }, store, [row(c, 1)]), /끊김/);
  await assert.rejects(takeListed({ load: async () => ({}) }, store, [row(c, 1)]), /받지 못했어요/);
  await assert.rejects(takeListed({ load: async () => rec(a, 1) }, store, [row(c, 1)]), /받지 못했어요/, '다른 그림을 주면 적지 않는다');
  assert.equal(store.m.has(c), false);
});

test('목록 기록 정리: 칸을 그리는 데 쓰는 것만 남기고, 이름표나 고친 때가 이상하면 버린다', () => {
  const [a] = ids(1, 1800000004000);
  const deck = { id: 'fabc123', title: '발명 수업', part: 1, parts: 3 };
  assert.deepEqual(cleanListed({ id: a, updatedAt: 5, name: '  발명   수업 · 2 ', size: { width: 1280, height: 720, unit: 'px' }, source: { kind: 'pptx', filename: 'x.pptx' }, fileDeck: deck, slides: [{}], extra: 1 }),
    { id: a, listed: true, name: '발명 수업 · 2', updatedAt: 5, ratio: '1280:720', size: { width: 1280, height: 720, unit: 'px' }, source: { kind: 'pptx' }, fileDeck: deck });
  assert.deepEqual(cleanListed({ id: a, updatedAt: 5, ratio: '4:5', source: { kind: 'something' }, size: { width: -1 }, fileDeck: { id: 'x' } }),
    { id: a, listed: true, name: '이름 없는 그림', updatedAt: 5, ratio: '4:5', source: { kind: 'local' } });
  for (const bad of [null, {}, { id: 'nope', updatedAt: 5 }, { id: a }, { id: a, updatedAt: -1 }, { id: a, updatedAt: '5' }]) assert.equal(cleanListed(bad), null);
  assert.equal(cleanListed({ id: a, updatedAt: 0 }).updatedAt, 0, '고친 때가 0 인 옛 기록도 목록에 남는다');
});

test('계정에만 있는 그림의 칸: 같은 묶음의 파트와 이름이 같은 PPT 파트는 한 칸, 나머지는 하나씩', () => {
  const [a, b, c, d, e, f, g, h] = ids(8, 1800000005000);
  const deck = (part, parts = 2, title = '발명대회 지도') => ({ id: 'fdeck01', title, part, parts });
  const rows = [
    cleanListed(row(b, 20, '지도 이야기 · 2', { fileDeck: deck(1) })), cleanListed(row(a, 30, '지도 이야기 · 1', { fileDeck: deck(0) })),
    cleanListed(row(c, 40, '과학 · 1', { source: { kind: 'pptx' } })), cleanListed(row(d, 10, '과학 · 2', { source: { kind: 'pptx' } })),
    cleanListed(row(e, 50, '손그림 · 1')), cleanListed(row(f, 60, '손그림 · 2')),
    cleanListed(row(g, 70, '혼자 온 파트 · 3', { source: { kind: 'pdf' } })), cleanListed(row(h, 80, '묶음 하나만', { fileDeck: { id: 'fdeck02', part: 0, parts: 2 } })),
  ];
  const out = cloudEntries(rows);
  assert.deepEqual(out.map((x) => [x.key, x.name, x.rows.map((r) => r.id), x.ppt, x.updatedAt, x.createdAt]), [
    ['c:f:fdeck01', '발명대회 지도', [a, b], true, 30, 20],
    ['c:p:과학', '과학', [c, d], true, 40, 10],
    [`c:${e}`, '손그림 · 1', [e], false, 50, 50],
    [`c:${f}`, '손그림 · 2', [f], false, 60, 60],
    [`c:${g}`, '혼자 온 파트 · 3', [g], true, 70, 70],
    [`c:${h}`, '묶음 하나만', [h], false, 80, 80],
  ]);
  assert.ok(out.every((x) => x.cloud === true));
  // 같은 파트 번호가 겹치면(사본) 묶지 않는다
  const twice = cloudEntries([cleanListed(row(a, 1, '과학 · 1', { source: { kind: 'pptx' } })), cleanListed(row(b, 2, '과학 · 1', { source: { kind: 'pptx' } }))]);
  assert.deepEqual(twice.map((x) => x.rows.length), [1, 1]);
  assert.deepEqual(cloudEntries([]), []);
});
