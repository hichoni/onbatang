// 자료가 덮어써지지 않게(app/sync.js): 계정의 것이 내가 아는 판이 아니면 덮지 않고 둘 다 남긴다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeAccount, createPusher, createLedger, twinOf, sameContent, apartOf, follows, ACCOUNT_NEWER } from '../app/sync.js';
import { newDesignId, MAX_NAME } from '../app/designs.js';

const rec = (id, updatedAt, text, name = '수업 자료') => ({ id, schemaVersion: 1, revision: 1, name, ratio: '16:9', slides: [{ id: 'p1aaaaaaaaaa', bg: 'paper', items: [{ id: 'e1aaaaaaaaaa', t: 'text', x: 50, y: 50, w: 80, text }] }], uploads: [], updatedAt });
const words = (r) => r.slides[0].items.map((i) => i.text).join('|');
const ID = newDesignId(1800000000000, 0.3);
function localStore(list) {
  const m = new Map(list.map((r) => [r.id, r]));
  return { m, list: async () => [...m.values()], get: async (id) => m.get(id) || null, put: async (r) => { m.set(r.id, r); return r; }, remove: async (id) => { m.delete(id); } };
}
/** 가짜 계정: over 를 지키는 곳(계정의 것이 그 판들 가운데 하나일 때만 덮는다). */
function account(list = []) {
  const m = new Map(list.map((r) => [r.id, structuredClone(r)])), pushed = [], gone = new Map();
  return { m, pushed, gone,
    pull: async () => ({ records: [...m.values()].map((r) => structuredClone(r)), deleted: [...gone].map(([id, at]) => ({ id, at })) }),
    stamp: async (id) => (gone.has(id) ? { updatedAt: gone.get(id), deleted: true } : m.has(id) ? { updatedAt: m.get(id).updatedAt } : null),
    load: async (r) => structuredClone(r.listed ? m.get(r.id) : r),
    push: async (r, { over } = {}) => {
      const there = m.get(r.id);
      if (over && there && !over.includes(there.updatedAt)) throw Object.assign(Error('newer'), { code: ACCOUNT_NEWER });
      gone.delete(r.id); m.set(r.id, structuredClone(r)); pushed.push([r.id, words(r)]);
    },
    drop: async (id) => { m.delete(id); } };
}
const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); }, m }; };

test('판 장부: 맞춘 판과 올리려던 판을 나눠 기억하고, 새로 고쳐도 남고, 적지 못하는 창에서도 이 창 동안은 기억한다', () => {
  const box = memory(), a = createLedger('here', box);
  assert.equal(a.get(ID), undefined);
  a.settle(ID, 100.4);
  assert.deepEqual(a.get(ID), [100], '서버는 정수로 적는다');
  a.trying(ID, 200);
  assert.deepEqual(a.get(ID), [100, 200]);
  assert.equal(a.base(ID), 100, '올리려던 판은 아직 맞춘 판이 아니다');
  assert.deepEqual(createLedger('here', box).get(ID), [100, 200], '새로 고쳐도 남는다');
  assert.equal(createLedger('other', box).get(ID), undefined, '다른 계정의 저장소와 섞이지 않는다');
  for (let i = 0; i < 90; i++) a.trying(ID, 300 + i);
  assert.ok(a.get(ID).length <= 40 && a.get(ID)[0] === 100 && a.get(ID).includes(389), '끝없이 늘지 않고 맞춘 판은 남는다');
  a.settle(ID, 389);
  assert.deepEqual(a.get(ID), [389]);
  a.forget(ID);
  assert.equal(createLedger('here', box).get(ID), undefined);
  const full = createLedger('full', { getItem: () => null, setItem: () => { throw Error('quota'); }, removeItem: () => {} });
  full.settle(ID, 5);
  assert.deepEqual(full.get(ID), [5]);
  const broken = memory(); broken.setItem('onbatang-account-v1:here:' + ID, '깨진 글');
  assert.equal(createLedger('here', broken).get(ID), undefined);
});

test('따로 남기는 사본: 이름에 어디 것인지 적고, 길어도 이름 한도를 넘지 않으며, 새 이름표를 갖는다', () => {
  const twin = twinOf(rec(ID, 500, '집 글', '가'.repeat(30)), '다른 기기 것');
  assert.notEqual(twin.id, ID);
  assert.ok(twin.name.length <= MAX_NAME && twin.name.endsWith(' (다른 기기 것)'), twin.name);
  assert.equal(words(twin), '집 글');
  assert.equal(twin.updatedAt, 500, '고친 때는 그대로');
  assert.ok(sameContent(rec(ID, 1, '같은 글'), { ...rec(ID, 2, '같은 글'), revision: 9 }), '고친 때와 차례 번호는 내용이 아니다');
  assert.ok(!sameContent(rec(ID, 1, '같은 글'), rec(ID, 1, '다른 글')));
  assert.ok(!sameContent(rec(ID, 1, '같은 글', '이름 하나'), rec(ID, 1, '같은 글', '이름 둘')));
});

test('맞추기: 이 기기에서 고치지 않았으면 계정의 것을 받고, 계정이 그대로면 이 기기의 것을 올린다(시계가 틀려도)', async () => {
  // 이 기기의 시계가 빨라 고친 때가 더 늦게 적혀 있어도, 고친 쪽은 계정이다.
  let ledger = createLedger('a', memory()); ledger.settle(ID, 900);
  let store = localStore([rec(ID, 900, '처음 글')]), cloud = account([rec(ID, 400, '집에서 고친 글')]);
  await mergeAccount(cloud, { ...store, ledger });
  assert.equal(words(store.m.get(ID)), '집에서 고친 글');
  assert.deepEqual(cloud.pushed, []);
  assert.equal(ledger.base(ID), 400);
  assert.equal(store.m.size, 1, '사본이 생기지 않는다');
  ledger = createLedger('b', memory()); ledger.settle(ID, 900);
  store = localStore([rec(ID, 400, '여기서 고친 글')]); cloud = account([rec(ID, 900, '처음 글')]);
  await mergeAccount(cloud, { ...store, ledger });
  assert.deepEqual(cloud.pushed, [[ID, '여기서 고친 글']]);
  assert.equal(ledger.base(ID), 400);
  assert.equal(store.m.size, 1);
});

test('맞추기: 양쪽에서 고쳤으면 늦게 고친 것이 이름을 지키고 다른 것은 사본으로 두 곳에 남는다', async () => {
  for (const [mine, theirs, keeps, label] of [[500, 700, '집 글', '이 기기 것'], [700, 500, '학교 글', '다른 기기 것']]) {
    const ledger = createLedger('c', memory()); ledger.settle(ID, 100);
    const store = localStore([rec(ID, mine, '학교 글')]), cloud = account([rec(ID, theirs, '집 글')]), told = [];
    await mergeAccount(cloud, { ...store, ledger, aside: (twin, how) => told.push([twin.name, how]) });
    assert.equal(words(store.m.get(ID)), keeps);
    assert.equal(words(cloud.m.get(ID)), keeps);
    const other = [...store.m.values()].find((r) => r.id !== ID);
    assert.equal(words(other), keeps === '집 글' ? '학교 글' : '집 글');
    assert.equal(other.name, `수업 자료 (${label})`);
    assert.equal(words(cloud.m.get(other.id)), words(other), '사본도 계정에 올라간다');
    assert.equal(told.length, 1);
    // 다시 맞춰도 사본이 또 생기지 않는다
    await mergeAccount(cloud, { ...store, ledger });
    assert.equal(store.m.size, 2);
    assert.equal(cloud.m.size, 2);
  }
});

test('맞추기: 올리다 만 판이 있어도 그 글을 잃지 않는다(올렸는지 모르는 판은 맞춘 판이 아니다)', async () => {
  const ledger = createLedger('d', memory()); ledger.settle(ID, 100); ledger.trying(ID, 300);
  const store = localStore([rec(ID, 300, '올리지 못한 글')]), cloud = account([rec(ID, 500, '집 글')]);
  await mergeAccount(cloud, { ...store, ledger });
  assert.deepEqual([...store.m.values()].map(words).sort(), ['올리지 못한 글', '집 글'].sort());
  // 실은 올라갔던 것이면(답만 못 받음) 내 판이므로 다툼이 아니다
  const again = createLedger('e', memory()); again.settle(ID, 100); again.trying(ID, 300);
  const mine = localStore([rec(ID, 400, '더 고친 글')]), there = account([rec(ID, 300, '올라갔던 글')]);
  await mergeAccount(there, { ...mine, ledger: again });
  assert.equal(mine.m.size, 1);
  assert.equal(words(there.m.get(ID)), '더 고친 글');
});

test('맞추기: 내용이 같으면 사본을 만들지 않고, 판을 모르는 옛 자료는 예전 규칙(늦게 고친 쪽)을 따른다', async () => {
  const ledger = createLedger('f', memory()); ledger.settle(ID, 100);
  let store = localStore([rec(ID, 500, '같은 글')]), cloud = account([rec(ID, 700, '같은 글')]);
  await mergeAccount(cloud, { ...store, ledger });
  assert.equal(store.m.size, 1);
  assert.equal(store.m.get(ID).updatedAt, 700);
  const none = createLedger('g', memory());
  store = localStore([rec(ID, 500, '학교 글')]); cloud = account([rec(ID, 700, '집 글')]);
  await mergeAccount(cloud, { ...store, ledger: none });
  assert.equal(store.m.size, 1);
  assert.equal(words(store.m.get(ID)), '집 글');
  assert.equal(none.base(ID), 700, '이제부터는 안다');
});

test('맞추기: 판을 묻는 길(stamp)이 없는 곳에서는 사본을 만들지 않는다(한 작품만 맡는 받은함 등)', async () => {
  const ledger = createLedger('h', memory()); ledger.settle(ID, 100);
  const store = localStore([rec(ID, 500, '학교 글')]), cloud = account([rec(ID, 700, '집 글')]);
  delete cloud.stamp;
  await mergeAccount(cloud, { ...store, ledger });
  assert.equal(store.m.size, 1);
  assert.equal(cloud.m.size, 1);
  assert.equal(words(store.m.get(ID)), '집 글');
});

test('맞추기: 사본을 적지 못하면 어느 쪽도 덮지 않는다', async () => {
  for (const [mine, theirs] of [[500, 700], [700, 500]]) {
    const ledger = createLedger('i', memory()); ledger.settle(ID, 100);
    const store = localStore([rec(ID, mine, '학교 글')]), cloud = account([rec(ID, theirs, '집 글')]);
    const put = async (r) => { if (r.id !== ID) throw Error('quota'); return store.put(r); };
    await assert.rejects(mergeAccount(cloud, { ...store, put, ledger }));
    assert.equal(words(store.m.get(ID)), '학교 글');
    assert.equal(words(cloud.m.get(ID)), '집 글');
  }
});

test('올리기: 계정에 모르는 판이 있으면 먼저 따로 남기게 한 뒤에 올린다', async () => {
  const cloud = account([rec(ID, 700, '집 글')]), ledger = createLedger('j', memory()), steps = [];
  ledger.settle(ID, 100);
  const p = createPusher(cloud, { delay: 10000, retry: 10000, ledger, onDone: (id, ok) => steps.push(ok), clash: async (record) => { steps.push('clash:' + words(record)); ledger.settle(ID, 700); } });
  p.queue(rec(ID, 900, '학교 글'));
  assert.equal(await p.flush(ID), true);
  assert.deepEqual(steps, ['clash:학교 글', true]);
  assert.equal(words(cloud.m.get(ID)), '학교 글');
  assert.deepEqual(ledger.get(ID), [900]);
});

test('올리기: 따로 남기지 못하면 계정의 것을 덮지 않고, 다음에 다시 한다', async () => {
  const cloud = account([rec(ID, 700, '집 글')]), ledger = createLedger('k', memory()); ledger.settle(ID, 100);
  let fail = true;
  const p = createPusher(cloud, { delay: 10000, retry: 5, ledger, clash: async () => { if (fail) { fail = false; throw Error('net'); } ledger.settle(ID, 700); } });
  p.queue(rec(ID, 900, '학교 글'));
  assert.equal(await p.flush(ID), false);
  assert.equal(words(cloud.m.get(ID)), '집 글');
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(words(cloud.m.get(ID)), '학교 글');
});

// ---------- 아래는 차례가 어긋나는 때 ----------
/** 조건 있게 적는 이 기기의 저장소(app/store.js 의 putDesignIf 와 같은 약속): 저장소의 것이 basis 그대로일 때만 적고, 아니면 null. */
function strict(list) {
  const store = localStore(list);
  return { ...store, put: async (r, basis = null) => {
    const now = store.m.get(r.id);
    if (now ? !basis || now.updatedAt !== basis.updatedAt || now.revision !== basis.revision : !!basis) return null;
    store.m.set(r.id, r); return r;
  } };
}

test('다른 기기에서 지운 자료에 올리지 못한 글이 있으면, 다시 올리기가 한 번 실패해도 그 글이 남는다', async () => {
  const ledger = createLedger('m1', memory()); ledger.settle(ID, 100);
  const store = localStore([rec(ID, 500, '올리지 못한 글')]), cloud = account();
  cloud.gone.set(ID, 700);
  const push = cloud.push; cloud.push = async () => { throw Error('net'); };
  await assert.rejects(mergeAccount(cloud, { ...store, ledger }));
  cloud.push = push;
  const out = await mergeAccount(cloud, { ...store, ledger });
  assert.equal(out.removed, 0);
  assert.equal(words(cloud.m.get(ID)), '올리지 못한 글');
});

test('맞추기: 받아 적는 사이에 이 창에서 저장했으면 덮지 않고, 다음에 맞출 때 둘 다 남긴다', async () => {
  const ledger = createLedger('m2', memory()); ledger.settle(ID, 100);
  const store = strict([rec(ID, 100, '처음 글')]), cloud = account([rec(ID, 700, '집 글')]);
  let once = true;
  const put = async (r, basis) => { if (once && r.id === ID) { once = false; store.m.set(ID, { ...rec(ID, 600, '방금 쓴 글'), revision: 2 }); } return store.put(r, basis); };
  await mergeAccount(cloud, { ...store, put, ledger });
  assert.equal(words(store.m.get(ID)), '방금 쓴 글');
  assert.equal(ledger.base(ID), 100, '적지 못했으니 맞춘 것이 아니다');
  await mergeAccount(cloud, { ...store, ledger });
  assert.deepEqual([...store.m.values()].map(words).sort(), ['방금 쓴 글', '집 글'].sort());
  assert.deepEqual([...cloud.m.values()].map(words).sort(), ['방금 쓴 글', '집 글'].sort());
});

test('올리기: 실패한 옛 일감이 그사이 올라간 새 판을 덮지 않는다', async () => {
  const cloud = account([rec(ID, 100, '처음 글')]), ledger = createLedger('m3', memory()); ledger.settle(ID, 100);
  let fail; const push = cloud.push;
  cloud.push = async (r, o) => { if (words(r) === '글 하나') { await new Promise((_, no) => { fail = () => no(Error('net')); }); } return push(r, o); };
  const p = createPusher(cloud, { delay: 1, retry: 15, ledger });
  p.queue(rec(ID, 200, '글 하나'));
  await new Promise((r) => setTimeout(r, 12));
  p.queue(rec(ID, 300, '글 둘'));
  await new Promise((r) => setTimeout(r, 12));
  const push1 = fail; cloud.push = push; push1();
  await new Promise((r) => setTimeout(r, 80));
  assert.deepEqual(cloud.pushed.map((x) => x[1]), ['글 둘']);
  assert.equal(words(cloud.m.get(ID)), '글 둘');
});

test('판 장부: 처음 올리다 답을 받지 못한 자료도 다른 기기에서 고친 것을 덮지 않는다', async () => {
  const ledger = createLedger('m4', memory()), cloud = account(), push = cloud.push;
  cloud.push = async (r, o) => { await push(r, o); throw Error('답을 못 받음'); };
  const p = createPusher(cloud, { delay: 1, retry: 100000, ledger, clash: async () => { throw Error('다른 기기 것이 있다'); } });
  p.queue(rec(ID, 200, '새 글'));
  assert.equal(await p.flush(ID), false);
  cloud.push = push;
  cloud.m.set(ID, rec(ID, 400, '집에서 이어 쓴 글'));
  p.queue(rec(ID, 500, '새 글에 이어 쓴 글'));
  assert.equal(await p.flush(ID), false);
  assert.equal(words(cloud.m.get(ID)), '집에서 이어 쓴 글');
  assert.equal(ledger.base(ID), 0, '맞춘 판이 아직 없다');
  p.cancel(ID);
});

test('맞추기: 판을 모르는 옛 자료를 올리다 실패해도 다음에 사본이 생기지 않는다', async () => {
  const ledger = createLedger('m5', memory()), store = localStore([rec(ID, 900, '여기서 고친 글')]), cloud = account([rec(ID, 400, '처음 글')]);
  const push = cloud.push; cloud.push = async () => { throw Error('net'); };
  await assert.rejects(mergeAccount(cloud, { ...store, ledger }));
  cloud.push = push;
  await mergeAccount(cloud, { ...store, ledger });
  assert.equal(store.m.size, 1);
  assert.equal(words(cloud.m.get(ID)), '여기서 고친 글');
});

test('맞추기: 목록을 받는 사이에 새 판을 올렸으면 옛 목록으로 되돌리지 않는다', async () => {
  for (const when of ['pull', 'load']) {
    const ledger = createLedger('m6' + when, memory()); ledger.settle(ID, 100);
    const store = strict([rec(ID, 100, '처음 글')]), cloud = account([rec(ID, 100, '처음 글')]);
    if (when === 'load') cloud.m.set(ID, rec(ID, 300, '집 글'));
    const slip = async () => {                              // 그사이 이 창에서 고쳐 올렸다
      const mine = { ...rec(ID, 500, '방금 올린 글'), revision: 2 };
      store.m.set(ID, mine); cloud.m.set(ID, structuredClone(mine)); ledger.settle(ID, 500);
    };
    const old = cloud[when]; cloud[when] = async (x) => { const got = await old(x); await slip(); return got; };
    await mergeAccount(cloud, { ...store, ledger });
    assert.equal(words(store.m.get(ID)), '방금 올린 글', when);
    assert.equal(words(cloud.m.get(ID)), '방금 올린 글', when);
    assert.equal(ledger.base(ID), 500);
    assert.equal(store.m.size, 1);
  }
});

test('맞추기: 받은 것을 적지 못하는 동안 여러 번 맞춰도 사본은 하나다', async () => {
  const ledger = createLedger('m7', memory()); ledger.settle(ID, 100);
  const store = localStore([rec(ID, 500, '학교 글')]), cloud = account([rec(ID, 700, '집 글')]);
  const put = async (r) => { if (r.id === ID) throw Error('quota'); return store.put(r); };
  for (let i = 0; i < 4; i++) await assert.rejects(mergeAccount(cloud, { ...store, put, ledger }));
  assert.equal(store.m.size, 2);
  await mergeAccount(cloud, { ...store, ledger });
  assert.deepEqual([...store.m.values()].map(words).sort(), ['집 글', '학교 글'].sort());
});

test('맞추기: 다른 기기 것을 사본으로 남길 때는 사본부터 올린다(본래 자료를 올리면 사본이 쓰는 파일이 치워질 수 있다)', async () => {
  const ledger = createLedger('m8', memory()); ledger.settle(ID, 100);
  const store = localStore([rec(ID, 700, '학교 글')]), cloud = account([rec(ID, 500, '집 글')]);
  await mergeAccount(cloud, { ...store, ledger });
  assert.deepEqual(cloud.pushed.map((x) => x[1]), ['집 글', '학교 글']);
});

test('사본을 고쳐 써도 되는지: 사본에서 이어 쓴 것만 그렇다고 한다', () => {
  const two = (a, b) => { const r = rec(ID, 1, a); r.slides[0].items.push({ id: 'e2aaaaaaaaaa', t: 'text', x: 1, y: 1, w: 9, text: b }); return r; };
  const theirs = two('저쪽 글', '둘'), mine = two('이쪽 글', '둘'), apart = apartOf(theirs, mine);
  assert.equal(apart.length, 1, '다른 것만 기억한다');
  assert.ok(follows(two('저쪽 글에 더 씀', '둘'), apart));
  assert.ok(follows(two('저쪽 글', '둘에 더 씀'), apart));
  assert.ok(!follows(two('이쪽 글에 더 씀', '둘'), apart), '이쪽 것을 받은 다음에 이어 쓴 것이다');
  assert.ok(!follows(two('이쪽 글', '둘에 더 씀'), apart));
  const onlyMine = apartOf(two('저쪽 글', '둘'), two('', '둘'));
  assert.ok(follows(two('저쪽에서 쓴 긴 글을 이어서', '둘'), apartOf(two('저쪽에서 쓴 긴 그', '둘'), two('', '둘'))), '쓰는 중에 마지막 한 자가 바뀌는 것은 이어 쓴 것이다');
  assert.ok(!follows(two('저기 글', '둘'), onlyMine), '앞의 글이 남아 있지 않으면 새로 남긴다');
  assert.ok(!follows(two('전혀 다른 것', '둘'), apartOf(two('가', '둘'), two('나', '둘'))), '알 수 없으면 새로 남긴다');
});

test('같은 그림을 올리는 일은 창끼리 하나씩 하고, 닫힌 창이 쥐고 있거나 너무 오래 걸리면 기다리지 않는다', { skip: typeof globalThis.navigator?.locks?.request !== 'function' }, async () => {
  const box = { getItem: () => null, setItem() {}, removeItem() {} }, ways = { ask: 50, silent: 4, wait: 900 }, a = createLedger('locks', box, ways), b = createLedger('locks', box, ways), log = [];
  const nap = (ms) => new Promise((r) => setTimeout(r, ms));
  let free; const hold = () => { const job = a.alone(ID, () => new Promise((r) => { log.push('a'); free = r; })); return job; };
  const first = hold(); await nap(30);
  const second = b.alone(ID, async () => { log.push('b'); return 'b'; });
  await nap(450); assert.deepEqual(log, ['a'], '살아 있는 창이 쥐고 있으면 기다린다');
  free('끝'); assert.equal(await first, '끝'); assert.equal(await second, 'b');
  await assert.rejects(b.alone(ID, async () => { throw Error('일하다 난 오류'); }), /일하다 난 오류/);
  // 살아 있어도 너무 오래 걸린다
  const long = hold(); await nap(30); let at = Date.now();
  assert.equal(await b.alone(ID, async () => '기다리지 않음'), '기다리지 않음'); assert.ok(Date.now() - at >= 850, `${Date.now() - at}`); free(); await long;
  // 닫힌 창이 쥐고 있다: 대답이 없다
  let drop; const dead = navigator.locks.request(`onbatang-account-v1:locks:${ID}`, () => new Promise((r) => { drop = r; })); await nap(30); at = Date.now();
  assert.equal(await b.alone(ID, async () => '먼저 한다'), '먼저 한다'); assert.ok(Date.now() - at < 700, `${Date.now() - at}`); drop(); await dead;
});
