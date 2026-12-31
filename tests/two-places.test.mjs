// 같은 자료를 두 곳에서 열었을 때(app/two-places.js): 저장과 받기의 차례가 어떻게 엇갈려도 저장한 글이 사라지지 않는다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTwoPlaces } from '../app/two-places.js';
import { mergeAccount, createPusher, createLedger, ACCOUNT_NEWER } from '../app/sync.js';
import { newDesignId } from '../app/designs.js';

const ID = newDesignId(1800000000000, 0.3);
const text = (id, words) => ({ id, t: 'text', x: 50, y: 50, w: 80, text: words });
const rec = (one = '하나', two = '둘', updatedAt = 1000) => ({ id: ID, schemaVersion: 1, revision: 1, name: '수업 자료', ratio: '16:9', slides: [{ id: 'p1aaaaaaaaaa', bg: 'paper', items: [text('e1aaaaaaaaaa', one), text('e2aaaaaaaaaa', two)] }], uploads: [], updatedAt });
const words = (r) => r.slides[0].items.map((i) => i.text).join('|');
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const same = (a, b) => (a?.updatedAt || 0) === (b?.updatedAt || 0) && (a?.revision || 0) === (b?.revision || 0);
const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } }; };

/** 이 기기의 저장소 하나(창들이 함께 쓴다). 일은 온 차례대로 하고, 걸리는 시간은 wait 가 정한다. */
function makeDevice(wait = async () => {}, tag = '') {
  const m = new Map(), windows = new Set();
  let last = Promise.resolve();
  const line = (work) => { const job = last.then(wait).then(work); last = job.catch(() => {}); return job; };
  const tell = (from, r, after) => { const note = { id: r.id, updatedAt: r.updatedAt, revision: r.revision, ...(after ? { after: { updatedAt: after.updatedAt, revision: after.revision } } : {}) }; for (const w of windows) if (w !== from) pause(1).then(() => w(note)); };
  const put = (from, r, after) => { const kept = structuredClone(r); m.set(r.id, kept); tell(from, kept, after); return structuredClone(kept); };
  const ledger = createLedger('sim' + tag, memory()), locks = new Map();
  const readable = (id) => { if (m.broken) throw Object.assign(Error('file'), { name: 'NotReadableError' }); return m.get(id); };
  return { m, tag, ledger, full: false,
    /** 창 하나가 쓰는 저장소와 장부. life.dead 가 참이 되면(창이 갑자기 닫혔다) 이미 줄 세운 쓰기만 남고 답은 오지 않는다. */
    window(life = {}) {
      let ear = null;
      const never = new Promise(() => {}), gate = (fn) => (...args) => (life.dead ? never : fn(...args).then((v) => (life.dead ? never : v), (e) => (life.dead ? never : Promise.reject(e))));
      const alone = (id, work) => { const before = locks.get(id) || Promise.resolve(), gone = life.gone || never, job = before.then(() => (life.dead ? never : work())); locks.set(id, Promise.race([job.catch(() => {}), gone])); return job; };
      const calls = {
        getDesign: (id) => line(() => structuredClone(readable(id) || null)), readRaw: (id) => line(() => structuredClone(readable(id))),
        putDesign: (r, after, under) => { const now = structuredClone(r); let before = null; return line(() => { if (full(r)) throw Error('quota'); before = m.get(r.id); return put(ear, now, after); }).then((kept) => { if (under && before && !same(before, after) && !life.dead) under(structuredClone(before)); return kept; }); },
        putDesignIf: (r, basis) => { const now = structuredClone(r); return line(() => { const there = m.broken ? undefined : m.get(r.id); if (basis ? !there || !same(there, basis) : there) return null; if (full(r)) throw Error('quota'); return put(ear, now, basis); }); },
      };
      return { ...Object.fromEntries(Object.entries(calls).map(([k, fn]) => [k, gate(fn)])), ledger: { ...ledger, alone }, gate,
        tellAgain: (r, after) => tell(ear, r, after), onStored: (fn) => { ear = fn; windows.add(fn); return () => windows.delete(fn); } };
    },
    all: () => [...m.values()], line };
  function full(r) { return !!m.full && r.id !== ID; }
}
/** 가짜 계정: 올릴 때 over 를 한 번에 비교하고 덮는다. */
function makeAccount(wait = async () => {}) {
  const m = new Map(); let down = false;
  const go = async (work) => { await wait(); if (down) throw Error('net'); const out = work(); await wait(); if (down) throw Error('답을 못 받음'); return structuredClone(out); };
  return { m, cut: (v) => { down = v; }, sync: {
    pull: () => go(() => ({ records: [...m.values()], deleted: [] })), stamp: (id) => go(() => (m.has(id) ? { updatedAt: m.get(id).updatedAt } : null)), load: (r) => go(() => (r.listed ? m.get(r.id) : r)),
    push: (r, { over } = {}) => { const now = structuredClone(r); return go(() => { const there = m.get(r.id); if (over && there && !over.includes(there.updatedAt)) throw Object.assign(Error('newer'), { code: ACCOUNT_NEWER }); m.set(r.id, now); }); },
    drop: (id) => go(() => { m.delete(id); }) } };
}
let clock = 5000;
/** 자료를 연 창 하나. app.js 의 save 와 같은 차례로 저장한다. */
let made = 0;
/** 고친 때(app.js 의 save 와 같다). 끝자리를 창마다 다르게 해 두 창이 우연히 같은 때를 적는 일은 뺀다(실제로는 같은 밀리초에 저장해야 난다). */
const stampAfter = (last, now, tag) => { const at = now > last ? now : last + 1 + Math.floor(Math.random() * 1000); return at + ((tag - (at % 64)) + 64) % 64; };
function makeWindow(device, { account = null, skew = 0, windows = true, most = Infinity, holdFor } = {}) {
  const tag = made++ % 64;
  let end, stamped = 0; const life = { dead: false, gone: new Promise((r) => { end = r; }) }, store = device.window(life), ledger = store.ledger, kept = [], told = [], swaps = [], logs = [], held = { now: 0, times: 0 };
  const sync = account?.sync;
  if (account) account = { ...account, sync: Object.fromEntries(Object.keys(account.sync).map((k) => [k, store.gate((...args) => sync[k](...args))])) };
  let places = null, pusher = null, ready = true, home = true;
  let O = { id: ID, record: null, persistedRecord: null, slides: null, behind: '', saved: true, dirty: false, closed: false, timer: 0 };
  const host = { current: () => (home ? null : O), free: () => ready && !O.dirty && !O.keeping,
    swap: (_, r, why, logged) => { swaps.push([words(r), why]); logs.push(!!logged); show(r); }, hold: () => { held.now++; held.times++; let on = true; return () => { if (on) { on = false; held.now--; } }; }, sync: () => account?.sync || null, ledger: () => (account ? ledger : null), gap: () => 0,
    mine: () => !!account, queue: (r) => pusher?.queue(r), cancel: (id) => pusher?.cancel(id), holds: (id) => !!pusher?.holds(id),
    sent: async (r) => { if (!pusher) return true; pusher.queue(r); return await pusher.flush(r.id) !== false || (pusher.refused(r.id) ? 'refused' : false); },
    keep: async (r) => { if (device.m.noLog) return false; kept.push(structuredClone(r)); await device.line(() => {}); }, took: () => {}, told: (id, twin, why) => told.push([twin.name, why]) };
  if (account) pusher = createPusher(account.sync, { delay: 2, retry: 8, ledger, clash: (r) => places.clash(r), ready: (r) => places.ready(r), from: (r) => places.from(r), fresh: store.getDesign });
  places = createTwoPlaces(host, { store, windows, again: 40, most, ...(holdFor ? { holdFor } : {}) });
  function show(r) { O.persistedRecord = structuredClone(r); O.record = { ...structuredClone(r) }; O.slides = O.record.slides; O.dirty = false; }
  const save = async () => {
    if (!O.dirty) return true;
    clock += 1 + Math.floor(Math.random() * 400);      // 고치고 쉰 다음에 저장하므로 저장과 저장 사이가 벌어진다
    const record = structuredClone({ ...O.record, revision: ++O.record.revision, slides: O.slides, updatedAt: stamped = stampAfter(Math.max(O.persistedRecord?.updatedAt || 0, stamped), clock + skew, tag) });
    O.dirty = false;
    try { const r = await places.write(O, record); pusher?.queue(r); return true; } catch { O.dirty = true; return false; }
  };
  return { gone: life.gone, get O() { return O; }, get home() { return home; }, places, kept, told, swaps, logs, held, store, pusher, ledger, save, show, busy: (v) => { ready = !v; }, screen: () => words({ slides: O.slides }),
    /** 그림을 연다. gap: 읽은 뒤 화면이 열릴 때까지(화면 전환). */
    open: async (gap = null) => { const r = await store.getDesign(ID); await gap?.(); if (life.dead) return; O = { id: ID, behind: '', saved: true, dirty: false, closed: false, timer: 0 }; home = false; show(r); places.opened(O); },
    leave: async () => { while (O.dirty) { if (!await save()) return false; } await O.putting; if (O.dirty) return false; O.closed = true; home = true; return true; },
    crash: () => { life.dead = true; end(); O.closed = true; places.stop(); }, write: (add, at = 0) => { O.slides[0].items[at].text += add; O.dirty = true; }, set: (value, at = 0) => { O.slides[0].items[at].text = value; O.dirty = true; },
    merge: () => mergeAccount(account.sync, { list: async () => device.all().map((r) => structuredClone(r)), get: store.getDesign, put: (r, basis) => places.take(r, basis), remove: async (id) => { device.m.delete(id); }, ledger }),
    look: () => places.look(O, { force: true }), idle: async () => { for (let i = 0; i < 200 && (O.keeping || pusher?.pending()); i++) await pause(2); await O.putting; },
    close: () => { O.closed = true; places.stop(); } };
}
const slow = (ms) => () => pause(ms);
// 될 때까지 지켜본다(PC가 바쁘면 정해 둔 시간 안에 끝나지 않는다)
const until = async (fn) => { for (let i = 0; i < 1500 && !fn(); i++) await pause(2); assert.ok(fn(), String(fn)); };

test('사본을 남기는 저장이 끝나기 전에 또 저장해도 마지막에 쓴 글이 남는다', async () => {
  const device = makeDevice(slow(4)), a = makeWindow(device), b = makeWindow(device);
  device.m.set(ID, rec()); await a.open(); await b.open();
  a.busy(true); a.write(' a1'); b.write(' b1', 1); await b.save(); await pause(8);
  assert.equal(a.O.behind, 'window');
  const first = a.save(); a.write(' a2'); const second = a.save();
  assert.deepEqual(await Promise.all([first, second]), [true, true]);
  assert.equal(words(device.m.get(ID)), '하나 a1 a2|둘');
  assert.equal(words(a.O.persistedRecord), '하나 a1 a2|둘');
  assert.deepEqual(device.all().map(words).sort(), ['하나 a1 a2|둘', '하나|둘 b1'].sort());
  a.close(); b.close();
});

test('사본을 남길 자리가 없으면, 이어서 온 저장도 다른 창의 글을 덮지 않는다', async () => {
  const device = makeDevice(slow(3)), a = makeWindow(device), b = makeWindow(device);
  device.m.set(ID, rec()); await a.open(); await b.open();
  a.busy(true); a.write(' a1'); b.write(' b1', 1); await b.save(); await pause(8);
  device.m.full = true;
  const first = a.save(); a.write(' a2'); const second = a.save();
  assert.deepEqual(await Promise.all([first, second]), [false, false]);
  assert.equal(words(device.m.get(ID)), '하나|둘 b1');
  assert.ok(a.O.dirty && a.O.behind, '저장하지 못한 것으로 남아 있다');
  device.m.full = false;
  assert.equal(await a.save(), true);
  assert.deepEqual(device.all().map(words).sort(), ['하나 a1 a2|둘', '하나|둘 b1'].sort());
  a.close(); b.close();
});

test('사본을 남긴 뒤 저쪽이 이쪽 것을 받아 이어 쓰면, 다음 사본은 앞의 사본을 덮지 않는다', async () => {
  const device = makeDevice(), a = makeWindow(device), b = makeWindow(device);
  device.m.set(ID, rec()); await a.open(); await b.open();
  a.write(' a1'); b.write(' b1', 1); b.busy(true); await b.save(); await pause(3); await a.save();        // 사본: b1
  b.busy(false); await pause(90);
  assert.equal(b.screen(), '하나 a1|둘', '가만히 있던 저쪽은 이쪽 것을 받았다');
  a.busy(true); a.write(' a2'); b.write(' b2', 1); await b.save(); await pause(3); await a.save();
  assert.deepEqual(device.all().map(words).sort(), ['하나 a1 a2|둘', '하나|둘 b1', '하나 a1|둘 b2'].sort());
  a.close(); b.close();
});

test('두 창이 계속 함께 고치는 동안에는 사본이 창마다 하나를 넘지 않는다', async () => {
  const device = makeDevice(), a = makeWindow(device), b = makeWindow(device);
  device.m.set(ID, rec()); await a.open(); await b.open();
  a.busy(true); b.busy(true);
  for (let i = 0; i < 12; i++) { a.write(` a${i}`); b.write(` b${i}`, 1); await b.save(); await pause(3); await a.save(); await pause(3); }
  assert.ok(device.m.size <= 3, `자료 ${device.m.size}개`);
  const all = device.all().map(words).join('\n');
  for (let i = 0; i < 12; i++) assert.ok(all.includes(` a${i}`) && all.includes(` b${i}`), i);
  a.close(); b.close();
});

test('이 창에서 저장한 글이 없는 판으로 저장소가 바뀌면, 화면을 바꾸기 전에 이 창의 것을 사본으로 남긴다', async () => {
  const device = makeDevice(), a = makeWindow(device), other = device.window();
  device.m.set(ID, rec()); await a.open();
  a.write(' a1'); await a.save();
  await other.putDesign({ ...rec('하나', '둘 옛것에서 고침', 9000), revision: 1 });        // 옛 판에서 고쳐 그냥 적는 길
  await pause(220);
  assert.equal(a.screen(), '하나|둘 옛것에서 고침');
  assert.deepEqual(device.all().map((r) => [r.name, words(r)]).sort(), [['수업 자료 (이 창 것)', '하나 a1|둘'], ['수업 자료', '하나|둘 옛것에서 고침']]);
  assert.deepEqual(a.told, [['수업 자료 (이 창 것)', 'own']]);
  // 남길 자리가 없으면 화면을 바꾸지 않는다
  a.write(' a2'); await a.save(); device.m.full = true;
  await other.putDesign({ ...rec('하나', '둘 또', 9900), revision: 1 }); await pause(220);
  assert.equal(a.screen(), '하나 a2|둘 옛것에서 고침');
  a.close();
});

test('두 창이 거의 함께 저장하고 한 창이 곧바로 또 저장해도 다른 창의 글이 남는다', async () => {
  const device = makeDevice(slow(2)), a = makeWindow(device), b = makeWindow(device);
  device.m.set(ID, rec()); await a.open(); await b.open();
  a.write(' a1'); b.write(' b1', 1);
  const jobs = [a.save(), b.save()]; a.write(' a2'); jobs.push(a.save());
  await Promise.all(jobs); await pause(150);
  assert.equal(words(device.m.get(ID)), '하나 a1 a2|둘');
  assert.equal(b.screen(), '하나 a1 a2|둘');
  const left = device.all().map(words);
  assert.ok(left.includes('하나|둘 b1') && left.length <= 3, left.join('\n'));      // 덮은 창이 a1 도 남겼을 수 있다
  a.close(); b.close();
});

test('들여 쓰는 화면에서는 다른 탭이 원본을 다시 적어도 화면을 바꾸지 않는다', async () => {
  const device = makeDevice(), a = makeWindow(device, { windows: false }), other = device.window();
  device.m.set(ID, rec()); await a.open();
  a.write(' 고친 것'); await a.save();
  await other.putDesign(rec('하나', '둘', 9000)); await pause(20); await a.look(); await pause(20);
  assert.equal(a.screen(), '하나 고친 것|둘');
  a.close();
});

test('다른 기기 것을 받아 적는 사이에 저장한 글은 덮이지 않는다', async () => {
  for (const way of ['look', 'merge']) {
    const account = makeAccount(), device = makeDevice(slow(5), way), a = makeWindow(device, { account });
    device.m.set(ID, rec()); account.m.set(ID, rec('하나 집', '둘', 3000)); device.ledger.settle(ID, 1000);
    await a.open();
    const job = a[way]();
    await pause(way === 'look' ? 9 : 12);
    a.write(' 방금', 1); const saved = a.save();
    await Promise.all([job, saved]); await pause(20); await a.idle(); await a.merge(); await a.idle();
    const here = device.all().map(words), there = [...account.m.values()].map(words);
    for (const list of [here, there]) assert.ok(list.some((w) => w.includes('방금')) && list.some((w) => w.includes('집')), `${way}: ${JSON.stringify(list)}`);
    a.close();
  }
});

test('퀴즈 넣기 같은 창을 열어 둔 동안에는 계정의 것을 받지 않고, 닫은 다음에 받는다', async () => {
  const account = makeAccount(), device = makeDevice(slow(1), 'busy'), a = makeWindow(device, { account });
  device.m.set(ID, rec()); account.m.set(ID, rec('하나 집', '둘', 3000)); device.ledger.settle(ID, 1000);
  await a.open(); a.busy(true);
  await a.look(); await pause(90);
  assert.equal(words(device.m.get(ID)), '하나|둘', '그 창이 기대는 판을 저장소에서 바꾸지 않는다'); assert.deepEqual(a.swaps, []);
  a.busy(false); await pause(120);
  assert.equal(words(device.m.get(ID)), '하나 집|둘'); assert.deepEqual(a.swaps, [['하나 집|둘', 'device']]);
  a.close();
});

test('받는 데 오래 걸려 화면을 풀어 준 사이에 퀴즈 넣기 같은 창을 열었으면, 다 받아도 적지 않고 닫은 다음에 받는다', async () => {
  const account = makeAccount(), device = makeDevice(slow(1), 'late'), a = makeWindow(device, { account, holdFor: 25 }), load = account.sync.load;
  device.m.set(ID, rec()); account.m.set(ID, rec('하나 집', '둘', 3000)); device.ledger.settle(ID, 1000);
  let arrive = null; account.sync.load = async (r) => { await new Promise((done) => { arrive = done; }); return load(r); };
  await a.open(); const look = a.look();
  await until(() => arrive && a.held.times === 1 && !a.held.now);            // 오래 걸리면 화면을 풀어 준다
  a.busy(true); arrive(); arrive = null; await look;
  assert.equal(words(device.m.get(ID)), '하나|둘', '그 창이 기대는 판을 저장소에서 바꾸지 않는다'); assert.deepEqual(a.swaps, []);
  a.busy(false); await until(() => arrive && a.held.times === 2 && !a.held.now); arrive();
  await until(() => a.swaps.length);
  assert.equal(words(device.m.get(ID)), '하나 집|둘'); assert.deepEqual(a.swaps, [['하나 집|둘', 'device']]);
  assert.deepEqual(a.held, { now: 0, times: 3 }, '적는 동안에는 다시 멈춰 두고, 끝나면 푼다');
  a.close();
});

test('어디에서 이어진 것인지 모르는 판이 들어와 바꿔 끼울 때, 이 창에서 저장한 글은 사본이나 버전 기록에 남는다', async () => {
  for (const [revision, twin] of [[2, true], [40, false]]) {       // 다른 PC 에서 센 번호라 이 창의 것보다 클 수도 작을 수도 있다
    const device = makeDevice(slow(1)), a = makeWindow(device), other = device.window();
    device.m.set(ID, rec()); await a.open(); a.write(' 이 창의 글'); await a.save(); a.write(' 또', 1); await a.save();
    await other.putDesign({ ...rec('가져온 글', '둘', 900000), revision });
    await until(() => a.screen() === '가져온 글|둘');
    assert.equal(device.all().some((r) => words(r) === '하나 이 창의 글|둘 또'), twin);
    assert.equal(a.kept.some((r) => words(r) === '하나 이 창의 글|둘 또'), !twin, '버전 기록');
    a.close();
  }
});

test('어디에서 이어진 것인지 모르는 판이 들어왔는데 버전 기록에 남기지 못하면 사본으로 남기고, 사본도 남기지 못하면 화면을 바꾸지 않는다', async () => {
  for (const full of [false, true]) {
    const device = makeDevice(slow(1)), a = makeWindow(device), other = device.window(), warn = console.warn;
    device.m.set(ID, rec()); await a.open(); a.write(' 이 창의 글'); await a.save();
    let failed = 0; device.m.noLog = true; device.m.full = full; console.warn = () => { failed++; };
    await other.putDesign({ ...rec('가져온 글', '둘', 900000), revision: 40 });
    await until(() => (full ? failed : a.screen() === '가져온 글|둘')); console.warn = warn;          // full: 사본을 남기려다 하지 못했다
    assert.equal(a.screen(), full ? '하나 이 창의 글|둘' : '가져온 글|둘');
    assert.equal(device.all().some((r) => words(r) === '하나 이 창의 글|둘'), !full);
    a.close();
  }
});

test('계정에서 받을 때 버전 기록에 남기지 못하면: 맞춘 적이 있는 그림은 그냥 받되 남겼다고 하지 않고, 맞춘 적이 없으면 사본으로 남긴다', async () => {
  for (const noLog of [false, true]) {
    const account = makeAccount(), device = makeDevice(slow(1), `known${noLog}`), a = makeWindow(device, { account });
    device.m.set(ID, rec()); account.m.set(ID, rec()); await a.merge(); await a.open();
    account.m.set(ID, rec('하나 집', '둘', 3000)); device.m.noLog = noLog; await a.look();
    assert.deepEqual([a.swaps, a.logs, a.told, device.m.size], [[['하나 집|둘', 'device']], [!noLog], [], 1]); a.close();
  }
  for (const noLog of [false, true]) {
    const account = makeAccount(), device = makeDevice(slow(1), `first${noLog}`), a = makeWindow(device, { account });
    device.m.set(ID, rec('이 기기에서만 고친 글', '둘', 2000)); account.m.set(ID, rec('다른 기기 글', '둘', 5000)); device.m.noLog = noLog;
    await a.merge();
    assert.equal(words(device.m.get(ID)), '다른 기기 글|둘');
    assert.deepEqual(device.all().filter((r) => r.id !== ID).map((r) => `${r.name}: ${words(r)}`), noLog ? ['수업 자료 (이 기기 것): 이 기기에서만 고친 글|둘'] : []);
    assert.deepEqual(a.told.map(([, why]) => why), noLog ? ['here'] : []); a.close();
    // 사본도 남길 자리가 없으면 받지 않는다
    if (!noLog) continue;
    const tight = makeDevice(slow(1), 'tight'), b = makeWindow(tight, { account });
    tight.m.set(ID, rec('이 기기에서만 고친 글', '둘', 2000)); tight.m.noLog = tight.m.full = true;
    await assert.rejects(b.merge()); assert.equal(words(tight.m.get(ID)), '이 기기에서만 고친 글|둘'); b.close();
  }
});

test('이름만 고친 창의 자료가 출처를 모르는 판으로 바뀌면, 고친 이름은 사본에 남는다(버전 기록은 이름을 되돌리지 못한다)', async () => {
  const device = makeDevice(slow(1)), a = makeWindow(device), other = device.window();
  device.m.set(ID, rec()); await a.open(); a.O.record.name = '새 제목'; a.O.dirty = true; await a.save();
  await other.putDesign({ ...rec('하나', '둘', 900000), revision: 40 });
  await until(() => a.swaps.length);
  assert.ok(device.all().some((r) => r.name === '새 제목 (이 창 것)')); assert.deepEqual(a.logs, [false]); a.close();
});

test('다른 것으로 덮기 전에: 기록에 남기고, 못 하면 사본으로, 그것도 못 하면 오류를 낸다. 내용이 같으면 막지 않는다', async () => {
  const device = makeDevice(slow(1)), a = makeWindow(device), mine = rec('이 기기 글'), by = rec('파일 글');
  device.m.set(ID, mine);
  assert.equal(await a.places.saveBefore(mine, by), true); assert.equal(a.kept.length, 1); assert.equal(device.m.size, 1);
  device.m.noLog = device.m.full = true;
  await assert.rejects(a.places.saveBefore(mine, by)); assert.equal(await a.places.saveBefore(mine, structuredClone(mine)), false);
  device.m.full = false;
  assert.equal(await a.places.saveBefore(mine, by), false);
  assert.deepEqual(device.all().map((r) => `${r.name}: ${words(r)}`), ['수업 자료: 이 기기 글|둘', '수업 자료 (바꾸기 전 것): 이 기기 글|둘']); a.close();
});

test('고른 것으로 바꿔 적는 사이에 계정이나 다른 창의 것이 들어오면 그것도 남기고 덮는다', async () => {
  const device = makeDevice(slow(1)), a = makeWindow(device), other = device.window(), mine = rec('이 기기 글'), by = rec('파일 글', '둘', 9000);
  device.m.set(ID, mine);
  const { putDesignIf } = a.store; let late = false;
  a.store.putDesignIf = async (r, basis) => { if (!late) { late = true; await other.putDesign(rec('집에서 고친 글', '둘', 8000)); } return putDesignIf(r, basis); };
  await a.places.replace(by, 'file');
  assert.equal(words(device.m.get(ID)), '파일 글|둘'); assert.deepEqual(a.kept.map(words), ['이 기기 글|둘', '집에서 고친 글|둘']); assert.equal(device.m.size, 1);
  // 없던 것이면 그냥 적고, 저장소의 파일이 망가져 읽을 수 없으면 되살린다
  device.m.clear(); await a.places.replace(by); assert.equal(words(device.m.get(ID)), '파일 글|둘'); assert.equal(a.kept.length, 2);
  device.m.broken = true; await a.places.replace(rec('파일로 되살린 글', '둘', 9500)); device.m.broken = false; assert.equal(words(device.m.get(ID)), '파일로 되살린 글|둘'); a.close();
});

test('다른 기기에서 이름만 바꾼 자료를 새 판을 처음 쓰는 날(장부가 없다) 받을 때 필요 없는 사본을 만들지 않는다', async () => {
  const account = makeAccount(), device = makeDevice(slow(1), 'name'), a = makeWindow(device, { account });
  device.m.set(ID, rec('하나', '둘', 2000)); account.m.set(ID, { ...rec('하나', '둘', 5000), name: '집에서 고친 제목' }); await a.merge();
  assert.deepEqual(device.all().map((r) => r.name), ['집에서 고친 제목']); assert.deepEqual([a.kept.length, a.told], [1, []]); a.close();
});

test('버전 기록이 고장 나 있어도, 두 창에서 이어 고치는 동안 사본이 저장할 때마다 늘지 않는다', async () => {
  const count = async (noLog) => {
    const device = makeDevice(slow(1)), a = makeWindow(device, { most: 3 }), b = makeWindow(device, { most: 3 });
    device.m.set(ID, rec()); device.m.noLog = noLog; await a.open(); await b.open(); a.busy(true); b.busy(true);
    for (let i = 0; i < 8; i++) { a.write(` a${i}`); await a.save(); await a.idle(); b.write(` b${i}`, 1); await b.save(); await b.idle(); await pause(4); }
    a.close(); b.close(); return device.m.size;
  };
  assert.equal(await count(true), await count(false));
});

test('장부가 없는 그림을 예전 판으로 되돌려 적어도(저장을 거치지 않는 고침) 다른 기기의 것을 덮지 않는다', async () => {
  const account = makeAccount(), device = makeDevice(slow(1), 'back'), a = makeWindow(device, { account });
  device.m.set(ID, rec()); account.m.set(ID, rec('하나 집', '둘', 3000)); await a.open();
  const saved = await a.store.putDesign({ ...rec('되돌린 글', '둘', 700000), revision: 9 }, a.O.persistedRecord); a.places.remember(saved, a.O.persistedRecord); a.show(saved);
  a.pusher.queue(saved); await a.idle(); await pause(20);
  assert.equal(words(account.m.get(ID)), '되돌린 글|둘');
  assert.deepEqual([...account.m.values()].map(words).sort(), ['되돌린 글|둘', '하나 집|둘'].sort()); assert.equal(device.m.size, 2);
  a.close();
});

test('계정에만 있던 자료를 예전 파일에서 열어도(받은 때로 적는다) 계정에 있던 더 새것은 사본으로 남고, 같은 판이면 사본이 없다', async () => {
  for (const [there, size] of [[2000, 2], [1000, 1]]) {
    const account = makeAccount(), device = makeDevice(slow(1), 'file' + there), a = makeWindow(device, { account });
    account.m.set(ID, rec(there === 1000 ? '하나' : '화요일 글', '둘', there));
    const saved = await a.store.putDesign(rec('하나', '둘', 9000));
    a.ledger.trying(ID, saved.updatedAt, 1000);                     // app.js 의 openOnbatangFile: 파일에 적힌 때까지가 이어 쓴 판이다
    a.pusher.queue(saved); await a.idle(); await pause(20);
    assert.equal(account.m.get(ID).updatedAt, 9000); assert.equal(account.m.size, size, `계정의 판 ${there}`);
    a.close();
  }
});

test('첫 화면을 보던 창이 계정에서 받아 적는 순간 다른 창이 저장해도, 받은 것은 사본으로 남고 계정도 덮이지 않는다', async () => {
  for (let ms = 0; ms < 60; ms += 4) {
    const account = makeAccount(), device = makeDevice(slow(4), 'home' + ms), a = makeWindow(device, { account }), home = makeWindow(device, { account });
    device.m.set(ID, rec()); account.m.set(ID, rec('하나 집', '둘', 3000)); device.ledger.settle(ID, 1000);
    await a.open();
    const job = home.merge(); await pause(ms); a.write(' 학교', 1); await a.save(); await job; await pause(100); await a.idle(); await home.merge();
    for (const list of [device.all(), [...account.m.values()]]) { const all = list.map(words).join('\n'); assert.ok(all.includes('집') && all.includes('학교'), `${ms}: ${all}`); }
    a.close(); home.close();
  }
});

test('읽고 화면을 여는 사이에 계정의 것이 들어오면, 열자마자 그것으로 바꿔 끼운다', async () => {
  const account = makeAccount(), device = makeDevice(slow(1), 'gap'), a = makeWindow(device, { account });
  device.m.set(ID, rec()); account.m.set(ID, rec('하나 집', '둘', 3000)); device.ledger.settle(ID, 1000);
  await a.open(() => a.merge());                     // 화면이 바뀌는 사이에 맞추기가 끝난다
  assert.equal(a.screen(), '하나|둘'); await pause(60); assert.equal(a.screen(), '하나 집|둘');
  // 다른 창의 저장도 같다
  await a.leave(); const b = makeWindow(device, { account }); await b.open();
  await a.open(async () => { b.write(' b', 1); await b.save(); await pause(5); });
  await pause(60); assert.equal(a.screen(), '하나 집|둘 b'); a.close(); b.close();
});

test('저장하고 곧바로 나간 창의 글을 다른 창이 모르고 덮고 닫혀도, 나간 창이 사본으로 남긴다', async () => {
  const device = makeDevice(), a = makeWindow(device), b = makeWindow(device);
  device.m.set(ID, rec()); await a.open(); await b.open();
  a.write(' a1'); b.write(' b1', 1);
  const first = a.save(), second = b.save(); await first; b.crash(); await a.leave(); void second;      // b 의 저장은 적히지만 덮은 것을 남길 틈이 없다
  await until(() => device.m.size === 2);
  assert.deepEqual(device.all().map(words).sort(), ['하나 a1|둘', '하나|둘 b1'].sort()); a.close();
});

test('다른 창의 것이 와 있는데 저장소의 파일이 망가져 읽을 수 없어도, 이 창의 글은 저장된다', async () => {
  const device = makeDevice(slow(2)), a = makeWindow(device), b = makeWindow(device);
  device.m.set(ID, rec()); await a.open(); await b.open();
  a.busy(true); a.write(' a1'); b.write(' b1', 1); await b.save(); await pause(8);
  assert.equal(a.O.behind, 'window');
  device.m.broken = true;
  assert.equal(await a.save(), true);
  device.m.broken = false;
  assert.equal(words(device.m.get(ID)), '하나 a1|둘');
  a.close(); b.close();
});

test('덮은 것을 사본으로 남길 자리가 없으면 저장 실패로 알리고, 자리가 나면 남긴다', async () => {
  const device = makeDevice(), a = makeWindow(device), b = makeWindow(device);
  device.m.set(ID, rec()); await a.open(); await b.open(); device.m.full = true;
  a.write(' a1'); b.write(' b1', 1); const jobs = [a.save(), b.save()];
  assert.deepEqual(await Promise.all(jobs), [true, false]); assert.ok(b.O.dirty); a.crash();
  assert.equal(await b.save(), false); device.m.full = false; assert.equal(await b.save(), true);
  assert.deepEqual(device.all().map(words).sort(), ['하나 a1|둘', '하나|둘 b1'].sort()); b.close();
});

test('장부가 없던 그림(이 판을 처음 쓰는 날): 첫 맞추기가 끝나기 전에 고쳐도 다른 기기의 것을 덮지 않고, 내가 올렸던 판이면 사본을 만들지 않는다', async () => {
  for (const way of ['올리기', '맞추기']) {
    const account = makeAccount(), device = makeDevice(slow(3), 'day' + way), a = makeWindow(device, { account });
    device.m.set(ID, rec()); account.m.set(ID, rec('하나 집', '둘', 3000)); await a.open();
    const job = way === '맞추기' ? a.merge() : null; if (job) await pause(6);
    a.write(' 학교', 1); await a.save(); await job; await a.idle(); await a.merge(); await a.idle();
    assert.deepEqual([...account.m.values()].map(words).sort(), ['하나 집|둘', '하나|둘 학교'].sort(), way); a.close();
  }
  const account = makeAccount(), device = makeDevice(undefined, 'mine'), a = makeWindow(device, { account });
  device.m.set(ID, rec()); account.m.set(ID, rec()); await a.open();
  account.cut(true); for (let i = 0; i < 50; i++) { a.write(`${i}`, 1); await a.save(); await a.idle(); }      // 끊긴 채 여러 번
  account.cut(false); a.write('!', 1); await a.save(); await a.idle(); await a.merge();
  assert.equal(account.m.size, 1); assert.equal(device.m.size, 1); assert.ok(words(account.m.get(ID)).endsWith('49!')); a.close();
});

test('계정이 사본을 받아 주지 않으면(자료 수가 찼다) 본래 자료는 올린다', async () => {
  const account = makeAccount(), device = makeDevice(undefined, 'refuse'), a = makeWindow(device, { account }), push = account.sync.push;
  device.m.set(ID, rec()); account.m.set(ID, rec('하나 집', '둘', 3000)); device.ledger.settle(ID, 1000);
  account.sync.push = (r, o) => (r.id !== ID ? Promise.reject(Object.assign(Error('limit'), { refused: true })) : push(r, o));
  await a.open(); a.write(' 학교', 1); await a.save(); await a.idle();
  assert.equal(words(account.m.get(ID)), '하나|둘 학교'); assert.deepEqual(device.all().map(words).sort(), ['하나 집|둘', '하나|둘 학교'].sort()); a.close();
});

test('두 기기가 같은 칸을 계속 옮기거나 고쳐 써도 사본이 끝없이 늘지 않고, 앞의 모습은 버전 기록에 남는다', async () => {
  for (const way of ['옮기기', '고쳐 쓰기']) {
    const account = makeAccount(), school = makeDevice(undefined, 'ps' + way), home = makeDevice(undefined, 'ph' + way), a = makeWindow(school, { account, most: 3 }), b = makeWindow(home, { account, most: 3 });
    for (const d of [school, home]) { d.m.set(ID, rec()); d.ledger.settle(ID, 1000); } account.m.set(ID, rec()); await a.open(); await b.open();
    for (let i = 0; i < 12; i++) {
      a.write(` a${i}`); await a.save(); await a.idle();
      if (way === '옮기기') { b.O.slides[0].items[1].x = i; b.O.dirty = true; } else b.set(`둘째 글 ${i * 7919}`, 1);
      await b.save(); await b.idle();
    }
    assert.ok(account.m.size <= (way === '옮기기' ? 3 : 7), `${way}: ${account.m.size}`);
    if (way === '고쳐 쓰기') { const all = [...school.all(), ...home.all(), ...a.kept, ...b.kept].map(words).join('\n'); for (let i = 0; i < 12; i++) assert.ok(all.includes(`둘째 글 ${i * 7919}`), i); }
    a.close(); b.close();
  }
});

test('사본을 가리는 사이에 지운 자료는 계정에 되살아나지 않는다', async () => {
  const account = makeAccount(), device = makeDevice(undefined, 'del'), a = makeWindow(device, { account }), load = account.sync.load;
  device.m.set(ID, rec()); account.m.set(ID, rec('하나 집', '둘', 3000)); device.ledger.settle(ID, 1000); await a.open();
  account.sync.load = async (r) => { const got = await load(r); device.m.delete(ID); account.m.delete(ID); return got; };
  a.write(' 학교', 1); await a.save(); await a.idle();
  assert.equal(account.m.has(ID), false); a.close();
});

test('사본을 계정에 올리지 못하면 본래 자료도 올리지 않는다(사본이 쓰는 파일이 먼저 치워지지 않게)', async () => {
  const account = makeAccount(), device = makeDevice(), a = makeWindow(device, { account });
  device.m.set(ID, rec()); account.m.set(ID, rec('하나 집', '둘', 3000)); device.ledger.settle(ID, 1000);
  await a.open();
  const push = account.sync.push; let block = true;
  account.sync.push = (r, o) => (block && r.id !== ID ? Promise.reject(Error('net')) : push(r, o));
  a.write(' 학교', 1); await a.save(); await a.idle();
  assert.equal(words(account.m.get(ID)), '하나 집|둘');
  block = false;
  a.write('!', 1); await a.save(); await a.idle();
  assert.deepEqual([...account.m.values()].map(words).sort(), ['하나 집|둘', '하나|둘 학교!'].sort());
  assert.equal(device.m.size, 2, '사본이 또 생기지 않는다');
  a.close();
});

// 아무 차례로나 고치고 · 저장하고 · 맞추고 · 받고 · 끊긴다. 저장한 글 조각은 끝나고 이 기기나 계정의 어느 자료에든 있어야 한다.
function dice(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// 글 조각: 앞이나 뒤가 서로 겹치지 않게 아무 글자 여섯(<1.1> 과 <1.11> 은 이어 쓴 글과 구별되지 않는다)
const mark = (n) => { let x = Math.imul(n + 1, 2654435761) >>> 0, out = ''; for (let i = 0; i < 6; i++) { out += String.fromCharCode(97 + x % 26); x = Math.floor(x / 26); } return `<${out}>`; };
const AT_ONCE = Number(process.env.AT_ONCE || 20);
async function wander(seed) {
  const roll = dice(seed), wait = async () => { const n = Math.floor(roll() * 4); for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };
  const account = makeAccount(wait), school = makeDevice(wait, 's' + seed), home = makeDevice(wait, 'h' + seed), start = rec();
  for (const d of [school, home]) { d.m.set(ID, structuredClone(start)); d.ledger.settle(ID, start.updatedAt); }
  account.m.set(ID, structuredClone(start));
  const skew = roll() < 0.3 ? 5000 : 0, make = (d) => Object.assign(makeWindow(d, { account, skew: d === home ? skew : 0 }), { at: d });
  const all = [make(school), make(school), make(home), make(school), make(home)];      // 뒤의 둘은 첫 화면에서 시작한다
  for (const w of all.slice(0, 3)) await w.open();
  const saved = [], jobs = [], log = [], crashed = new Set(); let n = 0;
  for (let i = 0; i < 34; i++) {
    const k = Math.floor(roll() * all.length), w = all[k], what = roll();
    if (w.home && what < 0.7) { log.push(`${k} 열기`); await w.open(wait); }
    else if (what < 0.5) {
      const token = mark(n++); w.write(token, roll() < 0.5 ? 0 : 1); log.push(`${k} 쓰기 ${token}`);
      const job = w.save().then((ok) => { if (ok) saved.push(token); }); jobs.push(Promise.race([job, w.gone]));
      if (roll() < 0.6) await Promise.race([job, w.gone]);
    } else if (what < 0.62) { log.push(`${k} 돌아옴`); jobs.push(Promise.race([w.look().catch(() => {}), w.gone])); }
    else if (what < 0.74) { log.push(`${k} 맞추기`); jobs.push(Promise.race([w.merge().catch(() => {}), w.gone])); }
    else if (what < 0.8) { log.push(`${k} 나가기`); await w.leave(); }
    else if (what < 0.83 && !crashed.has(w.at)) { crashed.add(w.at); log.push(`${k} 갑자기 닫힘`); w.crash(); all[k] = make(w.at); }
    else if (what < 0.89) { const cut = roll() < 0.5; log.push(cut ? '끊김' : '이어짐'); account.cut(cut); }
    else { log.push('쉼'); await pause(Math.floor(roll() * 12)); }
    await wait();
  }
  account.cut(false);
  await Promise.all(jobs); await pause(90);
  for (const w of all) if (!w.home) { await w.save(); await w.idle(); }
  await pause(150);
  for (let i = 0; i < 5; i++) for (const w of [all[0], all[2]]) { await w.merge(); await w.idle(); await pause(6); }
  const lists = { 계정: [...account.m.values()], 학교: school.all(), 집: home.all() };
  for (const w of all) w.close();
  for (const [where, list] of Object.entries(lists)) {
    const text = list.map(words).join('\n');
    for (const token of saved) assert.ok(text.includes(token), `씨 ${seed}: ${where}에 ${token} 이 없다\n${text}\n${log.join('\n')}`);
  }
  return account.m.size;
}
test('아무 차례로나 고치고 저장하고 맞추고 끊겨도, 저장한 글은 모든 기기와 계정에 남는다', async () => {
  const from = Number(process.env.SEED_FROM || 1), count = Number(process.env.SEEDS || 60), warn = console.warn;
  console.warn = () => {};
  try { let most = 0; for (let seed = from; seed < from + count; seed += AT_ONCE) most = Math.max(most, ...await Promise.all(Array.from({ length: Math.min(AT_ONCE, from + count - seed) }, (_, i) => wander(seed + i)))); if (process.env.SEEDS) console.log('가장 많은 자료 수', most); }
  finally { console.warn = warn; }
});
