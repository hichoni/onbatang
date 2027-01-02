// 같이 고치기(app/co-edit.js): 차이 구하기 · 끼워 넣기 · 큰 것 나눠 보내기 · 여럿이 동시에 고쳐도 모두 같은 그림이 되는지.
import test from 'node:test';
import assert from 'node:assert/strict';
import { diffState, applyOps, cleanOps, skipPending, stateHash, createWire, createCoSession, cleanName, coCode, newCoCode, shareSlide } from '../app/co-edit.js';

const text = (id, extra = {}) => ({ id, t: 'text', text: '글', x: 50, y: 50, w: 40, size: 5, ...extra });
const deck = () => ({
  ratio: '16:9', size: { width: 16, height: 9, unit: 'px' },
  slides: [
    { id: 'p1', bg: '#fff', items: [text('a'), text('b', { y: 70 })] },
    { id: 'p2', bg: '#000', items: [text('c')], notes: '노트', voice: { src: 'avoice0001', at: 0, ms: 2000 } },
  ],
});
const clone = (v) => structuredClone(v);

test('the difference between two drawings, applied to the first, gives the second', () => {
  const before = deck();
  const after = clone(before);
  after.slides[0].items[0].x = 20;                       // 옮기기
  delete after.slides[0].items[1].size;                  // 칸 지우기
  after.slides[0].items.push(text('d', { text: '새 글' })); // 넣기
  after.slides[0].items.reverse();                       // 차례
  after.slides[1].items = [];                            // 지우기
  after.slides[1].bg = '#123456';
  delete after.slides[1].notes;
  after.slides.unshift({ id: 'p3', bg: '#eee', items: [text('e')] });   // 새 장
  after.ratio = '4:3'; after.size = { width: 4, height: 3, unit: 'px' };
  const ops = diffState(before, after);
  assert.deepEqual(new Set(ops.map((o) => o.o)), new Set(['ratio', 'slide', 'set', 'add', 'item', 'del', 'order', 'slides']));
  const item = ops.find((o) => o.o === 'item' && o.i === 'a');
  assert.deepEqual(item.set, { x: 20 }, 'only the changed field goes');
  const { state, changed, slides, ratio } = applyOps(before, ops);
  assert.deepEqual(state, after);
  assert.ok(slides && ratio);
  assert.deepEqual([...changed.get('p1').added], ['d']);
  assert.ok(changed.get('p1').order);
  assert.deepEqual([...changed.get('p2').fields].sort(), ['bg', 'notes']);
  assert.deepEqual(before, deck(), 'the old state is not touched');
  assert.deepEqual(diffState(after, clone(after)), [], 'nothing changed, nothing to send');
});

test('the recorded voice stays on this device', () => {
  const before = deck();
  const after = clone(before);
  after.slides[1].voice = { src: 'avoice0002', at: 1, ms: 3000 };
  assert.deepEqual(diffState(before, after), []);
  assert.equal(shareSlide(before.slides[1]).voice, undefined);
  const theirs = applyOps(before, [{ o: 'set', s: 'p2', set: { voice: { src: 'x' }, bg: '#fff' } }, { o: 'slide', s: 'p2', d: { bg: '#fff', items: [] } }]).state;
  assert.deepEqual(theirs.slides[1].voice, before.slides[1].voice, 'my recording is kept when someone replaces the slide');
  assert.equal(stateHash(before), stateHash(after), 'the fingerprint ignores it too');
});

test('a reorder keeps what someone else added meanwhile, and removal is explicit', () => {
  const s = deck();
  const out = applyOps(s, [{ o: 'add', s: 'p1', i: 'x', d: text('x') }, { o: 'order', s: 'p1', ids: ['b', 'a'] }, { o: 'slides', ids: ['p2'] }]).state;
  assert.deepEqual(out.slides[1].items.map((it) => it.id), ['b', 'a', 'x']);
  assert.deepEqual(out.slides.map((d) => d.id), ['p2', 'p1'], 'an unlisted slide stays');
  const gone = applyOps(s, [{ o: 'drop', s: 'p1' }, { o: 'item', s: 'p1', i: 'a', set: { x: 1 } }, { o: 'item', s: 'p2', i: 'nope', set: { x: 1 } }]).state;
  assert.deepEqual(gone.slides.map((d) => d.id), ['p2'], 'changes to missing things are skipped');
});

test('only well-formed changes are taken from others', () => {
  const ops = cleanOps([null, 'x', { o: 'evil' }, { o: 'item', s: 'p1', i: '../../a', set: { x: 1 } }, { o: 'item', s: 'p1', i: 'a', set: { x: 1 }, unset: ['y', 5] },
    { o: 'slides', ids: ['p1', 'bad id!', 'p2'] }, { o: 'add', s: 'p1', i: 'z', d: [] }, { o: 'set', s: 'p1', set: 'no' }]);
  assert.deepEqual(ops, [{ o: 'item', s: 'p1', i: 'a', set: { x: 1 }, unset: ['y'] }, { o: 'slides', ids: ['p1', 'p2'] }, { o: 'set', s: 'p1', set: undefined, unset: undefined }]);
  assert.equal(cleanOps(Array.from({ length: 5000 }, () => ({ o: 'drop', s: 'p1' }))).length, 2000);
  assert.equal(cleanName('  철수\u0000​ 영희  '), '철수 영희');
  assert.equal(cleanName('가'.repeat(30)).length, 16);
  assert.equal(coCode(newCoCode().toUpperCase()).length, 40);
  assert.equal(coCode('abc'), '');
});

test('my unconfirmed change wins over a concurrent one on the same field only', () => {
  const pending = new Map([['i:p1:a:x', 1], ['o:p1', 1]]);
  const out = skipPending([{ o: 'item', s: 'p1', i: 'a', set: { x: 9, y: 9 } }, { o: 'order', s: 'p1', ids: [] }, { o: 'item', s: 'p1', i: 'b', set: { x: 9 } }], pending);
  assert.deepEqual(out, [{ o: 'item', s: 'p1', i: 'a', set: { y: 9 }, unset: [] }, { o: 'item', s: 'p1', i: 'b', set: { x: 9 } }]);
  assert.equal(skipPending(out, new Map()), out, 'nothing waiting: everything goes');
});

// 통로 흉내: 보낸 것은 다른 모두에게 간다(나에게는 오지 않는다). 보내는 사람마다 차례는 지키고, 늦게 오기도 한다.
function bus() {
  const ends = new Set();
  return {
    join() {
      const fns = new Set();
      const lines = new Map();       // 받는 사람마다 한 줄(보낸 차례대로 간다)
      const me = {
        deliver: (m) => { for (const fn of fns) fn(structuredClone(m)); },
        send(m) {
          const copy = structuredClone(m);
          for (const other of ends) if (other !== me) {
            lines.set(other, (lines.get(other) || Promise.resolve()).then(() => wait(Math.random() * 8)).then(() => { if (ends.has(other)) other.deliver(copy); }));
          }
        },
        on(fn) { fns.add(fn); return () => fns.delete(fn); },
        close() { ends.delete(me); },
      };
      ends.add(me);
      return me;
    },
  };
}
function fakeDoc(state = null) {
  const doc = {
    state,
    words: true,
    read: () => clone(doc.state),
    ready: () => true,
    apply(ops) { doc.state = applyOps(doc.state, ops).state; },
    async open(s) { await new Promise((r) => setTimeout(r, 15)); doc.state = clone(s); },
    replace(s) { doc.state = clone(s); },
    info: () => ({ name: '모둠 그림' }),
  };
  return doc;
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (ok, ms = 4000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(20)) if (ok()) return; assert.fail('timed out'); };
const fast = { delay: 5, beat: 60, helloEvery: 30, joinMs: 3000 };

test('three people editing at once all end up with the same drawing', async (t) => {
  const b = bus();
  const hostDoc = fakeDoc(deck());
  const host = createCoSession({ role: 'host', wire: createWire(b.join(), { me: 'host00000001', max: 300, rate: 400 }), me: { id: 'host00000001', name: '선생님' }, doc: hostDoc, ...fast });
  const docs = [fakeDoc(), fakeDoc()];
  const opened = [];
  const guests = docs.map((doc, k) => createCoSession({ role: 'guest', wire: createWire(b.join(), { me: `guest0000000${k}`, max: 300, rate: 400 }), me: { id: `guest0000000${k}`, name: `친구${k}` }, doc: { ...doc, read: doc.read, apply: doc.apply, open: async (s, info) => { opened.push(info.name); await doc.open(s); }, replace: doc.replace, ready: doc.ready }, ...fast }));
  t.after(() => { host.close(); guests.forEach((g) => g.close()); });
  await until(() => guests.every((g) => g.live()));
  assert.deepEqual(opened, ['모둠 그림', '모둠 그림']);
  assert.equal(host.peers().length, 3);
  assert.deepEqual(docs[0].state, clone({ ...hostDoc.state, slides: hostDoc.state.slides.map(shareSlide) }), 'the guest got the drawing (without the voice)');

  // 동시에: 셋이 같은 요소의 같은 칸 · 다른 칸 · 새 요소 · 새 장 · 장의 차례
  const edit = (doc, session, fn) => { fn(doc.state); session.changed(); };
  edit(hostDoc, host, (s) => { s.slides[0].items[0].x = 11; s.slides[1].bg = '#111111'; });
  edit(docs[0], guests[0], (s) => { s.slides[0].items[0].x = 22; s.slides[0].items[0].text = '친구0'; s.slides[0].items.push(text('g0', { text: '사진처럼 큰 '.repeat(80) })); });
  edit(docs[1], guests[1], (s) => { s.slides[0].items[1].y = 33; s.slides.push({ id: 'p9', bg: '#999', items: [text('g1')] }); s.slides.reverse(); });
  for (let round = 0; round < 6; round++) {
    await wait(Math.random() * 15);
    const k = round % 3;
    const [doc, session] = k === 2 ? [hostDoc, host] : [docs[k], guests[k]];
    edit(doc, session, (s) => { const d = s.slides[round % s.slides.length]; if (d.items[0]) d.items[0].w = 10 + round; });
  }
  const shared = () => stateHash(hostDoc.state);
  await until(() => docs.every((d) => stateHash(d.state) === shared()), 6000);
  assert.ok(hostDoc.state.slides.some((d) => d.id === 'p9'), 'the new slide is everywhere');
  assert.ok(hostDoc.state.slides.flatMap((d) => d.items).some((it) => it.id === 'g0'), 'the big item came through in pieces');
  assert.equal(hostDoc.state.slides.find((d) => d.id === 'p2').voice.src, 'avoice0001', 'the host keeps the voice');
  const a = hostDoc.state.slides.find((d) => d.id === 'p1').items.find((it) => it.id === 'a');
  assert.equal(a.text, '친구0');

  // 고른 것 나누기 → 다른 사람에게는 잠긴다
  guests[0].select('p1', 'a');
  await until(() => host.lockedBy('p1', 'a')?.name === '친구0' && guests[1].lockedBy('p1', 'a')?.name === '친구0');
  assert.equal(guests[0].lockedBy('p1', 'a'), null, 'not locked for myself');

  // 나가기 · 끝내기
  const ended = [];
  guests[1].close();
  await until(() => host.peers().length === 2);
  const g0 = guests[0];
  const done = new Promise((r) => { const t = setInterval(() => { if (!g0.live()) { clearInterval(t); r(); } }, 10); });
  host.close();
  await done;
  ended.push('ok');
  assert.deepEqual(ended, ['ok']);
});

test('a guest that missed a change asks again and catches up', async () => {
  const b = bus();
  const hostDoc = fakeDoc(deck());
  const host = createCoSession({ role: 'host', wire: createWire(b.join(), { me: 'host00000001' }), me: { id: 'host00000001', name: '선생님' }, doc: hostDoc, ...fast });
  const doc = fakeDoc();
  const end = b.join();
  let drop = false;
  const lossy = { send: (m) => end.send(m), on: (fn) => end.on((m) => { if (drop && m.k === 'commit') return; fn(m); }), close: () => end.close() };
  const guest = createCoSession({ role: 'guest', wire: createWire(lossy, { me: 'guest0000001' }), me: { id: 'guest0000001', name: '친구' }, doc, ...fast });
  await until(() => guest.live());
  drop = true;
  hostDoc.state.slides[0].bg = '#abcdef'; host.changed();
  await wait(40);
  drop = false;
  hostDoc.state.slides[0].items[0].x = 5; host.changed();
  await until(() => stateHash(doc.state) === stateHash(hostDoc.state));
  assert.equal(doc.state.slides[0].bg, '#abcdef');
  host.close(); guest.close();
});

test('a guest with no host gives up with a clear message', async () => {
  const b = bus();
  let message = '';
  const guest = createCoSession({ role: 'guest', wire: createWire(b.join(), { me: 'guest0000001' }), me: { id: 'guest0000001', name: '친구' }, doc: fakeDoc(), on: { error: (m) => { message = m; } }, ...fast, joinMs: 100 });
  await until(() => message);
  assert.match(message, /시작한 사람의 화면이 열려 있는지/);
  assert.equal(guest.live(), false);
});

test('the wire splits a big message and joins it again in order', async () => {
  const b = bus();
  const [x, y] = [b.join(), b.join()];
  const a = createWire(x, { me: 'aaaa', max: 100, rate: 1000 });
  const c = createWire(y, { me: 'cccc', max: 100, rate: 1000 });
  const got = [];
  const seen = [];
  c.on((m) => got.push(m));
  c.progress((p) => seen.push(p.got));
  a.send({ k: 'full', to: 'cccc', data: '가'.repeat(950) });
  a.send({ k: 'here', slide: 'p1' });
  await until(() => got.length === 2);
  assert.equal(got[0].data.length, 950);
  assert.equal(got[0].from, 'aaaa');
  assert.equal(got[1].k, 'here');
  assert.ok(seen.length >= 9 && seen.at(-1) === seen.length);
  const other = createWire(b.join(), { me: 'dddd', max: 100, rate: 1000 });
  const theirs = [];
  other.on((m) => theirs.push(m));
  a.send({ k: 'full', to: 'cccc', data: 'x'.repeat(500) });
  await until(() => got.length === 3);
  assert.equal(theirs.length, 0, 'pieces meant for someone else are not kept');
  a.close(); c.close(); other.close();
});

test('each side learns whether everyone else can open a table', async () => {
  const pair = async (strip) => {
    const b = bus();
    const host = createCoSession({ role: 'host', wire: createWire(b.join(), { me: 'host00000001' }), me: { id: 'host00000001', name: '선생님' }, doc: fakeDoc(deck()), ...fast });
    const end = b.join();
    // 옛 판은 caps 를 보내지 않는다
    const line = strip ? { send: (m) => { const { caps, ...old } = m; end.send(old); }, on: (fn) => end.on(fn), close: () => end.close() } : end;
    const guest = createCoSession({ role: 'guest', wire: createWire(line, { me: 'guest0000001' }), me: { id: 'guest0000001', name: '친구' }, doc: fakeDoc(), ...fast });
    await until(() => guest.live() && host.peers().length === 2);
    const out = [host.lacks('table'), guest.lacks('table')];
    host.close(); guest.close();
    return out;
  };
  assert.deepEqual(await pair(false), [false, false]);
  assert.equal((await pair(true))[0], true, 'someone with an older version is here');
  // 새 판 손님도, 옛 판 손님이 함께 있는 것을 시작한 사람에게서 듣는다
  const b = bus(), open = (role, id, strip) => {
    const end = b.join(), line = strip ? { send: (m) => { const { caps, ...old } = m; end.send(old); }, on: (fn) => end.on(fn), close: () => end.close() } : end;
    return createCoSession({ role, wire: createWire(line, { me: id }), me: { id, name: id.slice(0, 5) }, doc: fakeDoc(...(role === 'host' ? [deck()] : [])), ...fast });
  };
  const host = open('host', 'host00000001'), fresh = open('guest', 'guest0000001');
  await until(() => fresh.live() && host.peers().length === 2);
  assert.equal(fresh.lacks('table'), false);
  const old = open('guest', 'guest0000002', true);
  await until(() => old.live() && fresh.peers().length === 3);
  assert.equal(fresh.lacks('table'), true, 'another guest has an older version');
  old.close();
  await until(() => fresh.peers().length === 2);
  assert.equal(fresh.lacks('table'), false);
  for (const s of [host, fresh]) s.close();
});
test('a mixed-version session does not download the drawing again and again, and the paper size travels with it', async () => {
  const run = async (strip) => {
    const b = bus(), end = b.join(), big = { ...deck(), originalSize: { width: 1191, height: 842, unit: 'pt' } }, hashes = [];
    const line = { send: (m) => { const { caps, ...old } = m; end.send(strip ? old : m); }, on: (fn) => end.on((m) => { if (JSON.stringify(m).includes('hash')) hashes.push(1); fn(m); }), close: () => end.close() };
    const host = createCoSession({ role: 'host', wire: createWire(b.join(), { me: 'host00000001' }), me: { id: 'host00000001', name: 'a' }, doc: fakeDoc(big), ...fast });
    const doc = fakeDoc(), guest = createCoSession({ role: 'guest', wire: createWire(line, { me: 'guest0000001' }), me: { id: 'guest0000001', name: 'b' }, doc, ...fast });
    await until(() => guest.live() && host.peers().length === 2);
    host.ping();
    await new Promise((done) => setTimeout(done, 80));
    const got = doc.read().originalSize;
    host.close(); guest.close();
    return { hashes: hashes.length, got };
  };
  assert.equal((await run(true)).hashes, 0);
  const same = await run(false);
  assert.ok(same.hashes > 0);
  assert.deepEqual(same.got, { width: 1191, height: 842, unit: 'pt' });
  assert.deepEqual(applyOps({ ...deck(), originalSize: { width: 1 } }, []).state.originalSize, { width: 1 });
});

test('시작한 사람이 이름 표시나 QR 주소를 모르는 옛 판이면 지문을 견주지 않는다: 견주면 들어온 사람의 것이 지워진다', async () => {
  const run = async (old) => {
    const b = bus(), end = b.join(), asked = [];
    const line = { send: (m) => { if (JSON.stringify(m).includes('"sync"')) asked.push(1); end.send(m); }, on: (fn) => end.on((m) => { const s = JSON.stringify(m).replace(/"hash":"[^"]*"/, '"hash":"other"'); fn(JSON.parse(old ? s.replace(/,"who","qr","seat"\]/g, ']') : s)); }), close: () => end.close() };
    const host = createCoSession({ role: 'host', wire: createWire(b.join(), { me: 'host00000001' }), me: { id: 'host00000001', name: 'a' }, doc: fakeDoc(deck()), ...fast });
    const guest = createCoSession({ role: 'guest', wire: createWire(line, { me: 'guest0000001' }), me: { id: 'guest0000001', name: 'b' }, doc: fakeDoc(), ...fast });
    await until(() => guest.live() && host.peers().length === 2);
    host.ping(); await new Promise((done) => setTimeout(done, 80)); host.ping(); await new Promise((done) => setTimeout(done, 80));
    host.close(); guest.close();
    return asked.length;
  };
  assert.equal(await run(true), 0);
  assert.ok(await run(false) > 0, '같은 판이면 지문이 다를 때 다시 받는다');
});

test('옛 판이 함께 있어도 차트의 글자 크게가 꺼지지 않는다: 그 칸을 모르는 사람이 보낸 지우기는 넘긴다', async () => {
  const b = bus(), start = deck();
  start.slides[0].items.push({ id: 'chart0000001', t: 'chart', x: 50, y: 50, w: 60, h: 40, kind: 'bar', labels: ['가'], series: [{ name: '수', values: [1] }], big: true, colors: ['#d83a1e'] });
  const book = fakeDoc(start), chart = () => book.read().slides[0].items.find((it) => it.id === 'chart0000001');
  const host = createCoSession({ role: 'host', wire: createWire(b.join(), { me: 'host00000001' }), me: { id: 'host00000001', name: '선생님' }, doc: book, ...fast });
  const raw = createWire(b.join(), { me: 'guest0000001' });
  const send = (caps, n, set) => { raw.send({ k: 'hello', name: '친구', ...(caps ? { caps } : {}) }); raw.send({ k: 'op', n, name: '친구', ops: [{ o: 'item', s: start.slides[0].id, i: 'chart0000001', set, unset: ['big'] }] }); };
  send(['table', 'size3'], 1, { x: 40 });
  await until(() => chart().x === 40);
  assert.equal(chart().big, true);
  send(['table', 'size3', 'bigchart'], 2, { x: 30 });
  await until(() => chart().x === 30);
  assert.equal('big' in chart(), false, 'someone who knows the setting can turn it off');
  const recolor = (caps, n, x) => { raw.send({ k: 'hello', name: '친구', caps }); raw.send({ k: 'op', n, name: '친구', ops: [{ o: 'item', s: start.slides[0].id, i: 'chart0000001', set: { x }, unset: ['colors'] }] }); };
  recolor(['table', 'size3', 'bigchart'], 3, 42);
  await until(() => chart().x === 42);
  assert.deepEqual(chart().colors, ['#d83a1e'], 'a version that does not know own colors cannot drop them');
  recolor(['table', 'size3', 'bigchart', 'chartcolors'], 4, 44);
  await until(() => chart().x === 44);
  assert.equal('colors' in chart(), false);
  host.close();
});

test('이름 표시를 모르는 옛 판이 표를 고쳐도 표시가 남는다: 글이 같은 칸과 자리표의 자리', async () => {
  const b = bus(), start = deck(), cells = [{ text: '김나래', who: true }, { text: '강하늘', who: true }, { text: '문가온', seat: 1 }, { text: '비고' }];
  start.slides[0].items.push({ id: 'table0000001', t: 'table', x: 50, y: 50, w: 60, h: 40, size: 3, cols: [1, 1], rows: [1, 1], cells });
  const book = fakeDoc(start), table = () => book.read().slides[0].items.find((it) => it.id === 'table0000001');
  const host = createCoSession({ role: 'host', wire: createWire(b.join(), { me: 'host00000001' }), me: { id: 'host00000001', name: '선생님' }, doc: book, ...fast });
  const raw = createWire(b.join(), { me: 'guest0000001' }), marks = () => table().cells.map((c) => [c.text || '', !!c.who, !!c.seat]);
  const send = (caps, n, set) => { raw.send({ k: 'hello', name: '친구', caps }); raw.send({ k: 'op', n, name: '친구', ops: [{ o: 'item', s: start.slides[0].id, i: 'table0000001', set }] }); };
  send(['table'], 1, { x: 41, cells: [{ text: '김나래' }, { text: '새 글' }, { text: '박지우' }, { text: '비고' }] });
  await until(() => table().x === 41);
  assert.deepEqual(marks(), [['김나래', true, false], ['새 글', false, false], ['박지우', false, true], ['비고', false, false]]);
  send(['table'], 2, { x: 42, cols: [1, 1, 1], cells: [{}, { text: '김나래' }, { text: '새 글' }, {}, { text: '박지우' }, { text: '비고' }] });
  await until(() => table().x === 42);
  assert.deepEqual(marks().filter(([, who, seat]) => who || seat), [['김나래', true, false], ['박지우', false, true]], '칸이 늘어도 글로 찾는다');
  send(['table', 'who', 'seat'], 3, { x: 43, cols: [1, 1], cells: [{ text: '김나래' }, {}, {}, {}] });
  await until(() => table().x === 43);
  assert.equal(table().cells.some((c) => c.who || c.seat), false, '아는 판이 지운 것은 지운 것이다');
  host.close();
});

test('a change to more than 2,000 pieces at once reaches everyone whole', async (t) => {
  const b = bus(), big = { ratio: '16:9', slides: Array.from({ length: 60 }, (_, s) => ({ id: `s${s}`, bg: '#fff', items: Array.from({ length: 38 }, (_, i) => text(`i${s}x${i}`)) })) };
  const hostDoc = fakeDoc(big), doc = fakeDoc();
  const host = createCoSession({ role: 'host', wire: createWire(b.join(), { me: 'host00000001', rate: 4000 }), me: { id: 'host00000001', name: '선생님' }, doc: hostDoc, ...fast, beat: 1500 });
  const guest = createCoSession({ role: 'guest', wire: createWire(b.join(), { me: 'guest0000001', rate: 4000 }), me: { id: 'guest0000001', name: '친구' }, doc, ...fast, beat: 1500 });
  t.after(() => { host.close(); guest.close(); });
  await until(() => guest.live(), 20000);
  const count = (d, color) => d.state.slides.reduce((n, s) => n + s.items.filter((it) => it.color === color).length, 0);
  for (const s of doc.state.slides) for (const it of s.items) it.color = '#123456';
  guest.changed();
  await until(() => count(hostDoc, '#123456') === 60 * 38, 20000);
  for (const s of hostDoc.state.slides) for (const it of s.items) it.color = '#654321';
  host.changed();
  await until(() => count(doc, '#654321') === 60 * 38, 20000);
  assert.equal(stateHash(doc.state), stateHash(hostDoc.state));
});
test('시작한 사람이 사진처럼 큰 것을 넣고 바로 닫아도, 마지막으로 고친 것과 끝났다는 알림이 모두 간다', async (t) => {
  const b = bus(), hostDoc = fakeDoc(deck()), doc = fakeDoc(), ended = [];
  const host = createCoSession({ role: 'host', wire: createWire(b.join(), { me: 'host00000001', max: 300, rate: 50 }), me: { id: 'host00000001', name: '선생님' }, doc: hostDoc, ...fast, beat: 5000 });
  const guest = createCoSession({ role: 'guest', wire: createWire(b.join(), { me: 'guest00000001', max: 300, rate: 400 }), me: { id: 'guest00000001', name: '친구' }, doc, ...fast, beat: 5000, on: { end: (reason) => ended.push(reason) } });
  t.after(() => { host.close(); guest.close(); });
  await until(() => guest.live());
  hostDoc.state.slides[0].items.push(text('big', { text: '가'.repeat(12000) })); host.changed();
  host.close();
  await until(() => ended.length > 0, 8000);
  assert.deepEqual(ended, ['host']);
  assert.equal(doc.state.slides.find((d) => d.id === 'p1').items.some((it) => it.id === 'big'), true);
});
test('그림을 여는 사이에 시작한 사람이 끝내면, 받은 것을 다 끼운 뒤에 끝났다고 알린다', async (t) => {
  const b = bus(), hostDoc = fakeDoc(deck()), doc = fakeDoc(), log = [], open = doc.open;
  doc.open = async (...args) => { log.push('open'); await new Promise((done) => setTimeout(done, 150)); await open(...args); log.push('opened'); };
  const host = createCoSession({ role: 'host', wire: createWire(b.join(), { me: 'host00000001' }), me: { id: 'host00000001', name: '선생님' }, doc: hostDoc, ...fast, beat: 5000 });
  const guest = createCoSession({ role: 'guest', wire: createWire(b.join(), { me: 'guest0000001' }), me: { id: 'guest0000001', name: '친구' }, doc, ...fast, beat: 5000, on: { end: (reason) => log.push(reason) } });
  t.after(() => { host.close(); guest.close(); });
  await until(() => log.includes('open'));
  hostDoc.state.slides[0].items.push(text('late', { text: '마지막' })); host.changed(); host.close();
  await until(() => log.includes('host'), 5000);
  assert.deepEqual(log, ['open', 'opened', 'host']);
  assert.equal(doc.state.slides.find((d) => d.id === 'p1').items.some((it) => it.id === 'late'), true);
  assert.equal(guest.live(), false);
});
test('도형에 글을 쓰거나 지우면 칸을 모두 보낸다(모양을 모르는 예전 판에서도 도형이 남는다)', () => {
  const star = { id: 'a', t: 'shape', shape: 'star', x: 50, y: 50, w: 30, h: 12, color: '#1c7ed6', line: 0.8, lc: '#ff0000' }, worded = { ...star, t: 'text', text: '약속', bgc: '#1c7ed6', color: '#ffffff', size: 4 };
  const of = (item) => ({ ratio: '16:9', size: null, slides: [{ id: 'p1', bg: '#fff', items: [item] }] }), { id, ...rest } = star;
  const [op] = diffState(of(worded), of(star)); assert.deepEqual(op.set, rest); assert.deepEqual([...op.unset].sort(), ['bgc', 'size', 'text']);
  const old = { id: 'a', t: 'text', text: '약속', x: 50, y: 50, w: 30, bgc: '#1c7ed6', color: '#ffffff', size: 4 };      // 예전 판이 정리해 둔 모습
  assert.deepEqual(applyOps(of(old), [op]).state.slides[0].items[0], star);
  assert.deepEqual(diffState(of(star), of({ ...star, x: 40 }))[0].set, { x: 40 });
});
test('배포 전에 열어 둔 창이 이 파일만 새로 받으면, 도형 글을 모른다고 알린다', () => {
  const caps = (words) => { const sent = [], session = createCoSession({ role: 'guest', wire: { send: (m) => sent.push(m), on: () => () => {}, close() {} }, me: { id: 'guest0000001', name: '친구' }, doc: { ...fakeDoc(), words }, ...fast }); session.close(); return sent.find((m) => m.k === 'hello').caps; };
  const fresh = ['shapetext', 'list', 'foot', 'go']; assert.ok(fresh.every((c) => caps(true).includes(c))); assert.deepEqual(caps(undefined), caps(true).filter((c) => !fresh.includes(c)));
});
