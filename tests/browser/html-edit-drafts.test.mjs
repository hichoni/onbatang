// HTML 고치기의 임시 저장(브라우저): 저장하지 않고 창이 닫혀도 고치던 것이 이 기기에 남아 이어서 할 수 있는지, 지울 때 찌꺼기가 남지 않는지, 저장소가 막혀도 고칠 수 있는지 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {leave, opened, options, pick, retype, save, setup, start, stored} from './html-edit-kit.mjs';

const TROUBLE = '임시 저장 안 됨', rows = page => page.locator('.cv-hx-drafts li');
/** 임시 저장소에 든 것. 아직 만들지 않았으면 null (여기서 먼저 만들면 칸이 없는 저장소가 된다) */
const shelf = (page, name = 'html-edit-html-edit') => page.evaluate(async name => {
  if (!(await indexedDB.databases()).some(d => d.name === name)) return null;
  const db = await new Promise((ok, no) => { const q = indexedDB.open(name); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  try { return await new Promise((ok, no) => { const tx = db.transaction(['files', 'pictures', 'jobs']), out = {files: tx.objectStore('files').getAllKeys(), pictures: tx.objectStore('pictures').getAllKeys(), jobs: tx.objectStore('jobs').getAll()}; tx.oncomplete = () => ok(Object.fromEntries(Object.entries(out).map(([k, q]) => [k, q.result]))); tx.onerror = () => no(tx.error); }); } finally { db.close(); }
}, name);
const sizes = async page => { const s = await shelf(page); return s && [s.files.length, s.pictures.length, s.jobs.length]; };
const until = async (look, want) => { let got; for (let i = 0; i < 60; i++) { got = await look(); if (JSON.stringify(got) === JSON.stringify(want)) return; await new Promise(r => setTimeout(r, 100)); } assert.deepEqual(got, want); };
const noise = page => page.evaluate(() => { const v = Object.assign(document.createElement('canvas'), {width: 400, height: 300}), x = v.getContext('2d'), d = x.createImageData(400, 300); for (let i = 0; i < d.data.length; i++) d.data[i] = i % 4 === 3 ? 255 : Math.random() * 256; x.putImageData(d, 0, 0); return v.toDataURL('image/png'); });

test('저장하지 않고 창이 닫혀도 글과 넣은 그림이 남아 이어서 고치고, 온바탕에 저장하면 지워진다', options, async t => {
  const {page, context, at, doc, errors} = await setup(t), url = page.url(), picture = await noise(page); assert.ok(picture.length > 200000);
  await page.waitForTimeout(800); assert.equal((await shelf(page)).jobs.length, 0, '고치지 않았으면 적지 않는다');
  await retype(page, at, '#title', '고치던 제목');
  await page.locator('.cv-hx-bar input[type=file]').first().setInputFiles({name: '우리 반.png', mimeType: 'image/png', buffer: Buffer.from(picture.split(',')[1], 'base64')});
  await doc.locator('img').waitFor(); await until(() => sizes(page), [1, 1, 1]); await until(async () => (await shelf(page)).jobs[0].count, 2);
  const job = (await shelf(page)).jobs[0]; assert.equal(job.name, '시험 발표.html'); assert.ok(JSON.stringify(job).length < 5000, '큰 그림은 따로 둔다'); assert.equal((await stored(page)).length, 0);
  await page.close();      // 갑자기 닫힌 것처럼 나가기를 묻지 않고 닫는다

  const next = await context.newPage(); next.setDefaultTimeout(15000); next.on('pageerror', e => errors.push(String(e))); await next.goto(url); await next.waitForFunction(() => window.ready);
  await pick(next); await rows(next).waitFor(); assert.match(await rows(next).innerText(), /시험 발표\.html\s+고친 곳 2개, (오늘|어제) 오[전후] \d+:\d\d\s+이어서 하기\s+버리기/);
  await rows(next).getByRole('button', {name: '이어서 하기'}).click();
  const room = await opened(next), title = () => room.doc.locator('#title').textContent(), images = () => room.doc.locator('img').evaluateAll(list => list.map(n => n.src));
  await until(title, '고치던 제목'); assert.ok((await images())[0] === picture, '넣은 그림도 같다'); assert.equal(await next.locator('.cv-hx-list li').count(), 2);
  // 실행 취소 한 번이면 파일을 처음 연 모습이다
  const undo = next.getByRole('button', {name: '실행 취소'}); await undo.click(); await until(title, '처음 제목'); assert.deepEqual([(await images()).length, await undo.isDisabled()], [0, true]); await until(() => sizes(next), [0, 0, 0]);
  await next.getByRole('button', {name: '다시 실행'}).click(); await until(title, '고치던 제목'); await until(() => sizes(next), [1, 1, 1]);
  const html = await save(next); assert.match(html, /고치던 제목/); await until(() => sizes(next), [0, 0, 0]); assert.equal((await stored(next)).length, 1);
  // 이어서 연 것을 또 저장해도 같은 자료에 적힌다
  await retype(next, room.at, '#title', '또 고친 제목'); await until(() => sizes(next), [1, 1, 1]); assert.match(await save(next), /또 고친 제목/);
  assert.equal(await next.locator('.cv-hx-state').innerText(), '저장했어요'); assert.equal((await stored(next)).length, 1); await until(() => sizes(next), [0, 0, 0]);
  // 저장한 뒤에 또 고치면 다시 적고, 저장한 모습으로 돌아오면 지운다
  await room.press('#box'); await next.keyboard.press('ArrowRight'); await until(() => sizes(next), [1, 1, 1]); await undo.click(); await until(() => sizes(next), [0, 0, 0]);
  await leave(next); await pick(next); await next.waitForTimeout(300); assert.equal(await next.locator('.cv-hx-drafts').isVisible(), false); assert.deepEqual(errors, []);
});

test('같은 파일을 다시 열면 이어서 할지 묻고, 내려받기만으로는 지우지 않는다', options, async t => {
  const {page, errors} = await start(t), asked = []; page.on('dialog', d => { asked.push(d.message()); void d.accept(); });
  // 옛 방식(euc-kr)으로 적힌 파일도 이어서 열 때 글자가 깨지지 않아야 한다: B0A1 B3AA = 가나
  const buffer = Buffer.concat([Buffer.from('<!doctype html><html><head><meta charset="euc-kr"><title>x</title></head><body><p id="word" style="font-size:80px;margin:100px">'), Buffer.from([0xB0, 0xA1, 0xB3, 0xAA]), Buffer.from('</p></body></html>')]);
  const give = () => page.locator('[data-html-edit-input]').setInputFiles({name: '옛 발표.html', mimeType: 'text/html', buffer}), ask = page.getByRole('dialog', {name: '고치던 것이 있어요'}), word = room => room.doc.locator('#word').textContent();
  await give(); let room = await opened(page); assert.equal(await word(room), '가나'); await retype(page, room.at, '#word', '바꾼 글');
  await Promise.all([page.waitForEvent('download'), page.getByRole('button', {name: 'HTML 내려받기'}).click()]); await until(() => sizes(page), [1, 0, 1]); await leave(page);
  await give(); await ask.waitFor(); assert.match(await ask.innerText(), /'옛 발표\.html'에서 고친 곳 1개가 이 기기에 남아 있어요/); await page.getByRole('button', {name: '닫기'}).click(); await page.waitForTimeout(200); assert.equal(await page.locator('.cv-hx').count(), 0);
  await give(); await ask.getByRole('button', {name: '이어서 하기'}).click(); room = await opened(page); await until(() => word(room), '바꾼 글'); await leave(page); assert.deepEqual(await sizes(page), [1, 0, 1], '이어서 열었다가 그냥 나가도 남는다');
  await pick(page); await rows(page).getByRole('button', {name: '이어서 하기'}).click(); room = await opened(page); await until(() => word(room), '바꾼 글'); await page.getByRole('button', {name: '실행 취소'}).click(); await until(() => word(room), '가나'); await page.getByRole('button', {name: '다시 실행'}).click(); await until(() => word(room), '바꾼 글'); await leave(page);
  await until(() => sizes(page), [1, 0, 1]); await give(); await ask.getByRole('button', {name: '버리고 처음부터'}).click(); room = await opened(page); assert.deepEqual([await word(room), await sizes(page)], ['가나', [0, 0, 0]]); await leave(page); assert.deepEqual(errors, []);
});

test('다섯 개와 14일까지만 두고, 지울 때 파일과 그림의 찌꺼기를 남기지 않는다', options, async t => {
  const {page, errors} = await start(t), asked = []; page.on('dialog', d => { asked.push(d.message()); void d.accept(); });
  /** 적은 때를 바꾼다: 이름 → 며칠 전 */
  const age = days => page.evaluate(days => new Promise((ok, no) => { const q = indexedDB.open('html-edit-html-edit'); q.onsuccess = () => { const db = q.result, tx = db.transaction('jobs', 'readwrite'), c = tx.objectStore('jobs').openCursor(); c.onsuccess = () => { const at = c.result; if (!at) return; if (at.value.name in days) at.update({...at.value, updated: Date.now() - days[at.value.name] * 864e5}); at.continue(); }; tx.oncomplete = () => { db.close(); ok(); }; tx.onerror = () => no(tx.error); }; }), days);
  const names = () => page.evaluate(async () => (await drafts.listDrafts()).map(d => d.name));
  await page.evaluate(async () => {
    window.drafts = await import('/app/html-edit/drafts.js'); const same = 'data:,' + 'a'.repeat(200001);
    for (let i = 1; i <= 6; i++) await (await drafts.openDraft(`<p>${i}</p>`, `${i}.html`)).write([{id: '1', css: {}, src: same}, {id: '2', css: {}, src: same + i}, {id: '3', css: {}, src: 'data:,작은 그림'}]);
  });
  await age({'1.html': 6, '2.html': 5, '3.html': 4, '4.html': 3, '5.html': 2, '6.html': 1}); assert.deepEqual(await sizes(page), [6, 7, 6]);
  assert.deepEqual(await names(), ['6.html', '5.html', '4.html', '3.html', '2.html']); assert.deepEqual(await sizes(page), [5, 6, 5], '함께 쓰는 그림은 남는다');
  await age({'3.html': 15}); assert.deepEqual(await names(), ['6.html', '5.html', '4.html', '2.html']); assert.deepEqual(await sizes(page), [4, 5, 4]);
  // 다른 창이 치운 뒤에도, 고치던 창이 다시 적으면 파일과 그림이 함께 돌아온다
  assert.deepEqual(await page.evaluate(async () => { const src = 'data:,' + 'b'.repeat(200001), edits = [{id: '1', css: {color: 'red'}, src}], one = await drafts.openDraft('<p>창</p>', '창.html'); await one.write(edits); await drafts.clearDrafts(); await one.write(edits); const back = await one.read(); return [back.count, back.edits[0].src === src, back.edits[0].css.color, 'picture' in back.edits[0], await (await drafts.listDrafts())[0].html()]; }), [1, true, 'red', false, '<p>창</p>']);
  await page.evaluate(async () => { for (let i = 1; i <= 3; i++) await (await drafts.openDraft(`<p>${i}</p>`, `${i}.html`)).write([{id: '1', css: {}, src: 'data:,' + 'c'.repeat(200001) + i}]); });
  // 고르는 창에서 하나씩, 또는 모두 지운다
  await pick(page); await rows(page).first().waitFor(); assert.equal(await rows(page).count(), 4); await page.getByRole('button', {name: '2.html 버리기'}).click(); await until(() => rows(page).count(), 3); assert.deepEqual(await sizes(page), [3, 3, 3]); assert.ok(await page.evaluate(() => !!document.activeElement.closest('.cv-hx-drafts')), '초점이 사라지지 않는다');
  // 여러 개가 있어도 창의 크기에 상관없이 옆으로 넘치지 않고, 넓은 화면에서는 내 파일 고르기까지 한눈에 보인다
  for (const size of [{width: 1280, height: 720}, {width: 768, height: 1024}, {width: 390, height: 844}, {width: 844, height: 390}]) {
    await page.setViewportSize(size); const seen = await page.evaluate(() => { const box = document.querySelector('.modal-panel').getBoundingClientRect(), list = document.querySelector('.cv-hx-drafts').getBoundingClientRect(); return [[...document.querySelectorAll('.cv-hx-drafts,.cv-hx-drafts *')].filter(n => { const r = n.getBoundingClientRect(); return r.left < box.left || r.right > box.right; }).length, list.height > 0, document.querySelector('[data-html-own]').getBoundingClientRect().bottom <= box.bottom]; });
    assert.deepEqual(seen.slice(0, 2), [0, true], JSON.stringify(size)); if (size.width === 1280) assert.equal(seen[2], true);
  }
  await page.getByRole('button', {name: '모두 지우기'}).click(); await page.locator('.cv-hx-drafts').waitFor({state: 'detached'}); assert.deepEqual(await sizes(page), [0, 0, 0]); assert.equal(await page.evaluate(() => document.activeElement.textContent), '내 HTML 파일 고르기'); assert.equal(asked.length, 2); assert.deepEqual(errors, []);
});

test('저장소가 막히거나 모자라도 고치고 저장할 수 있고, 계정이 바뀌면 적지 않는다', options, async t => {
  const before = page => page.addInitScript(() => { const real = IDBFactory.prototype.open; IDBFactory.prototype.open = function (name, ...more) { if (window.shut !== false && /-html-edit$/.test(name)) throw new DOMException('막힘', 'SecurityError'); return real.call(this, name, ...more); }; });
  const {page, at, press, errors} = await setup(t, undefined, undefined, {before}), state = page.locator('.cv-hx-state'), told = async () => (await state.textContent()).includes(TROUBLE);
  await retype(page, at, '#title', '막혀도 고친 제목'); await until(told, true); assert.ok(await state.isVisible());
  assert.match(await save(page), /막혀도 고친 제목/); await press('#box'); await page.keyboard.press('ArrowRight'); await until(told, true);
  // 자리가 생기면 다음에 고칠 때 다시 적고 알림을 거둔다
  await page.evaluate(() => { window.shut = false; }); await page.keyboard.press('ArrowRight'); await until(told, false); await until(() => sizes(page), [1, 0, 1]);
  page.on('dialog', d => void d.accept()); await leave(page);
  const out = await page.evaluate(async () => {
    const {openDraft, followDraft, clearDrafts} = await import('/app/html-edit/drafts.js'), {setStorageName} = await import('/app/store.js'), out = {}; await clearDrafts();
    let edits = [], change, saved; const said = [], room = {edits: () => edits, onChange: fn => { change = fn; }, onSaved: fn => { saved = fn; }, say: text => said.push(text), spare() {}, first: edits}, put = IDBObjectStore.prototype.put, wait = ms => new Promise(r => setTimeout(r, ms));
    const draft = await openDraft('<p>글</p>', '글.html'), stop = followDraft(draft, room), color = async () => (await draft.read())?.edits.map(e => e.css.color).join() ?? null, set = (...list) => { edits = list.map((v, i) => ({id: String(i + 1), css: {color: v}})); change(edits); };
    // 창을 숨기면 0.6초를 기다리지 않고 적는다
    Object.defineProperty(document, 'visibilityState', {configurable: true, get: () => 'hidden'}); set('red'); document.dispatchEvent(new Event('visibilitychange')); out.hidden = await color(); delete document.visibilityState;
    // 잇달아 고치면 마지막 것만, 모아서 한 번 적는다
    let puts = 0; IDBObjectStore.prototype.put = function (...a) { if (this.name === 'jobs') puts++; return put.apply(this, a); }; for (const v of ['a', 'b', 'c']) { set(v); await wait(30); } await wait(1200); out.once = [puts, await color()];
    // 자리가 모자라면 전에 적은 것은 그대로 있다
    IDBObjectStore.prototype.put = function () { this.transaction.abort(); throw new DOMException('가득 참', 'QuotaExceededError'); }; set('blue'); await wait(1200); IDBObjectStore.prototype.put = put; out.full = [said.at(-1), await color()];
    // 저장하면 지우고, 저장하는 사이에 더 고친 것은 남긴다
    saved(edits); await wait(300); out.saved = await color(); const old = edits; set('green'); saved(old); await wait(300); out.more = await color();
    // 저장소 이름이 바뀌면 어느 쪽에도 적지 않고 지우지도 않는다
    setStorageName('other'); set('black'); await wait(1200); saved(edits); await wait(200); stop(); out.other = (await indexedDB.databases()).map(d => d.name).includes('other-html-edit'); setStorageName('html-edit'); out.kept = await color(); return out;
  });
  assert.deepEqual(out, {hidden: 'red', once: [1, 'c'], full: [TROUBLE, 'c'], saved: null, more: 'green', other: false, kept: 'green'}); assert.deepEqual(errors, []);
});

test('큰 그림을 넣자마자 창이 닫혀도, 그림을 재는 사이에 닫혀도 임시로 남는다', options, async t => {
  const {page, context, errors} = await setup(t), url = page.url(), big = Buffer.concat([Buffer.from((await noise(page)).split(',')[1], 'base64'), Buffer.alloc(4 << 20, 7)]);
  await page.locator('.cv-hx-bar input[type=file]').first().setInputFiles({name: '큰 그림.png', mimeType: 'image/png', buffer: big}); await page.waitForFunction(() => [...document.querySelectorAll('.cv-hx-bar button')].some(b => b.textContent === '실행 취소' && !b.disabled)); await page.waitForTimeout(300); await page.goto('about:blank'); await page.close();
  const next = await context.newPage(); await next.goto(url); await next.waitForFunction(() => window.ready); await until(() => sizes(next), [1, 1, 1]);
  const out = await next.evaluate(async () => {
    const {openDraft, followDraft, clearDrafts} = await import('/app/html-edit/drafts.js'), wait = ms => new Promise(r => setTimeout(r, ms)), out = []; await clearDrafts();
    let edits = [], change; const room = {edits: () => edits, onChange: fn => { change = fn; }, onSaved() {}, say() {}, spare() {}, first: edits}, draft = await openDraft('<p>글</p>', '글.html'), real = crypto.subtle.digest.bind(crypto.subtle); followDraft(draft, room);
    const src = 'data:,' + 'a'.repeat(300000), hide = () => { Object.defineProperty(document, 'visibilityState', {configurable: true, get: () => 'hidden'}); document.dispatchEvent(new Event('visibilitychange')); delete document.visibilityState; }, seen = async () => { const d = await draft.read(); return d && [d.edits[0].src === src, d.edits.length]; };
    crypto.subtle.digest = async (...a) => { await wait(1500); return real(...a); };
    edits = [{id: '1', css: {}, src}]; change(edits); await wait(200); hide(); await wait(200); out.push(await seen());      // 그림의 지문을 재는 데 오래 걸리는 기기
    await wait(1500); edits = [...edits, {id: '2', css: {color: 'red'}}]; change(edits); await wait(900); out.push(await seen()); return out;
  });
  assert.deepEqual(out, [[true, 1], [true, 2]]); assert.deepEqual(await sizes(next), [1, 1, 1], '이어서 적어도 그림은 한 번만 담는다'); assert.deepEqual(errors, []);
});

test('로그아웃한 채 고치던 것을 로그인한 저장소로 옮기고, 옮기지 못한 것은 그대로 둔다', options, async t => {
  const {page, errors} = await start(t);
  const out = await page.evaluate(async () => {
    const {openDraft, listDrafts, moveDrafts} = await import('/app/html-edit/drafts.js'), {setStorageName, storageName} = await import('/app/store.js'), src = 'data:,' + 'a'.repeat(200001), out = {}, wait = () => new Promise(r => setTimeout(r, 15));
    const write = async (space, name, ...colors) => { setStorageName(space); await (await openDraft(`<p>${name}</p>`, name)).write([{id: '1', css: {}, src}, ...colors.map((color, i) => ({id: String(i + 2), css: {color}}))]); await wait(); }, list = async space => { setStorageName(space); return (await listDrafts()).map(d => `${d.name} ${d.count}`); };
    await write('mine', '둘 다 새것은 여기.html', 'red', 'blue'); await write('guest', '하나.html'); await write('guest', '둘 다 새것은 여기.html'); await write('mine', '둘 다 새것은 여기.html', 'red', 'blue'); await write('mine', '둘 다 새것은 저기.html'); await write('guest', '둘 다 새것은 저기.html', 'red'); await write('guest', '둘.html', 'green');
    setStorageName('mine'); out.count = await moveDrafts('guest', 'mine'); out.name = storageName(); out.mine = await list('mine'); const one = await (await openDraft('<p>둘.html</p>', '둘.html')).read(); out.same = [one.edits[0].src === src, one.edits[1].css.color, await (await listDrafts())[0].html()]; out.guest = await list('guest');
    out.none = [await moveDrafts('guest', 'mine'), await moveDrafts('nobody', 'mine'), await moveDrafts('mine', 'mine'), (await indexedDB.databases()).some(d => d.name === 'nobody-html-edit')];
    // 자리가 모자라면 옮긴 것만 지운다
    await write('guest', '셋.html'); await write('guest', '넷.html'); const put = IDBObjectStore.prototype.put; let jobs = 0; IDBObjectStore.prototype.put = function (...a) { if (this.name === 'jobs' && ++jobs > 1) { this.transaction.abort(); return null; } return put.apply(this, a); };
    out.full = await moveDrafts('guest', 'mine').then(() => '', e => e.name); IDBObjectStore.prototype.put = put; out.left = [await list('guest'), (await list('mine')).slice(0, 1)]; return out;
  });
  assert.deepEqual(out, {count: 4, name: 'mine', mine: ['둘.html 2', '둘 다 새것은 저기.html 2', '둘 다 새것은 여기.html 3', '하나.html 1'], same: [true, 'green', '<p>둘.html</p>'], guest: [], none: [0, 0, 0, false], full: 'AbortError', left: [['넷.html 1'], ['셋.html 1']]});
  assert.deepEqual(await Promise.all(['mine-html-edit', 'guest-html-edit'].map(async n => { const s = await shelf(page, n); return [s.files.length, s.pictures.length, s.jobs.length]; })), [[5, 1, 5], [1, 1, 1]], '찌꺼기를 남기지 않는다'); assert.deepEqual(errors, []);
});

test('10MB 가 넘는 발표를 적는 동안에도 화면이 멈추지 않는다', options, async t => {
  const {page, errors} = await start(t);
  const took = await page.evaluate(async () => {
    const {openDraft} = await import('/app/html-edit/drafts.js'), html = '<!doctype html><p>큰 발표</p><script>/*' + 'QUJD'.repeat(3 << 20) + '*/</' + 'script>', src = 'data:image/png;base64,' + 'QUJD'.repeat(2 << 20), edits = [{id: '1', css: {}, html: '고친 글'}, {id: '2', css: {}, src}];
    const time = async job => { let last = performance.now(), gap = 0; const from = last, tick = setInterval(() => { const now = performance.now(); gap = Math.max(gap, now - last); last = now; }, 4), out = await job(); await new Promise(r => setTimeout(r, 10)); clearInterval(tick); return [Math.round(performance.now() - from), Math.round(gap), out]; };
    const open = await time(() => openDraft(html, '큰 발표.html')), draft = open[2], first = await time(() => draft.write(edits)), again = await time(() => draft.write([...edits, {id: '3', css: {color: 'red'}}])), read = await time(() => draft.read());
    return {mb: Math.round(html.length / 1048576), open: open.slice(0, 2), first: first.slice(0, 2), again: again.slice(0, 2), read: read.slice(0, 2), same: read[2].edits[1].src === src && read[2].count === 3};
  });
  t.diagnostic('[걸린 시간, 가장 길게 멈춘 시간] ms ' + JSON.stringify(took)); assert.equal(took.mb, 12); assert.ok(took.same);
  for (const step of ['open', 'first', 'again']) assert.ok(took[step][1] < 700, step + ' ' + took[step]); assert.ok(took.again[0] < 1500, '그림과 파일은 다시 쓰지 않는다'); assert.deepEqual(errors, []);
});
