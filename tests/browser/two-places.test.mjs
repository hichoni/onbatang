// 같은 자료를 두 곳에서 열었을 때(app/two-places.js): 창 두 개 · 두 기기. 늦게 저장한 쪽이 다른 쪽을 지우지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {randomBytes} from 'node:crypto';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 150000};
const ID = 'd000000000000000000000a1', AT = 1792900000000;
const make = (text, at = AT) => ({id: ID, schemaVersion: 1, name: '수업 자료', ratio: '16:9', revision: 1, updatedAt: at,
  slides: [{id: 'p1aaaaaaaaaa', bg: 'paper', items: [{id: 'e1aaaaaaaaaa', t: 'text', x: 50, y: 50, w: 60, size: 6, text}]}, {id: 'p2aaaaaaaaaa', bg: 'paper', items: [{id: 'e2aaaaaaaaaa', t: 'text', x: 50, y: 50, w: 60, size: 6, text: '둘째 장'}]}]});
const words = r => r.slides[0].items.map(i => i.text).join('|');
// 계정(/cloud)은 서버에 하나 있고 두 기기가 함께 쓴다. 올릴 때 over(내가 아는 판들)를 서버에서 견준다.
const html = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><body class="mc-app"><main id="app"></main><script type="module">
import {startMinican,openSavedDesign} from '/app/app.js';import {putDesign,getDesign,listDesigns} from '/app/store.js';import {listVersions} from '/app/history.js';
import {markTourSeen,NEWS_KEY} from '/app/tour.js';for(const n of ['home','editor',NEWS_KEY])markTourSeen(n);
const q=new URLSearchParams(location.search),ask=async(path,body)=>{const r=await fetch('/cloud/'+path,{method:'POST',body:JSON.stringify(body||{})});if(r.status===409)throw Object.assign(Error('newer'),{code:'ACCOUNT_NEWER'});if(!r.ok)throw Error('net');return r.json();};
const sync=q.get('acct')?{pull:()=>ask('pull'),stamp:id=>ask('stamp',{id}),load:r=>ask('load',{id:r.id}),push:(record,o)=>ask('push',{record,over:o?.over}),drop:id=>ask('drop',{id})}:null;
window.api={openSavedDesign,putDesign,getDesign,listDesigns,listVersions};
await startMinican({storage:'two-places',...(sync?{sync,resyncGap:0}:{}),...(q.get('embed')?{embed:{done:async()=>{}}}:{})});window.ready=true;</script>`;

async function setup(t) {
  const cloud = new Map(), asked = {stamp: 0, push: 0};
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname;
      if (path === '/p.html') { res.setHeader('Content-Type', 'text/html'); return res.end(html); }
      if (path.startsWith('/cloud/')) {
        let body = ''; for await (const c of req) body += c;
        const what = path.slice(7), data = JSON.parse(body || '{}'), send = v => res.end(JSON.stringify(v));
        if (what in asked) asked[what]++;
        if (what === 'pull') return send({records: [...cloud.values()], deleted: []});
        if (what === 'stamp') return send(cloud.has(data.id) ? {updatedAt: cloud.get(data.id).updatedAt} : null);
        if (what === 'load') return send(cloud.get(data.id));
        if (what === 'drop') { cloud.delete(data.id); return send({}); }
        const there = cloud.get(data.record.id);
        if (data.over && there && !data.over.includes(there.updatedAt)) { res.writeHead(409); return res.end('{}'); }
        cloud.set(data.record.id, data.record); return send({});
      }
      const f = resolve(root, '.' + decodeURIComponent(path));
      if (!f.startsWith(root + sep)) throw Error('path');
      res.setHeader('Content-Type', ({'.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png'})[extname(f)] || 'application/octet-stream');
      res.end(await readFile(f));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  t.after(() => new Promise(done => { server.closeAllConnections?.(); server.close(done); }));
  const {chromium} = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = await chromium.launch({channel: process.env.MINICAN_BROWSER || 'msedge', headless: true});
  t.after(() => browser.close());
  const errors = [], base = `http://127.0.0.1:${server.address().port}/p.html`;
  const device = () => browser.newContext({reducedMotion: 'reduce', viewport: {width: 1366, height: 820}});
  const page = async (ctx, query = '') => {
    const p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(base + query); await p.waitForFunction(() => window.ready);
    return p;
  };
  return {cloud, asked, errors, device, page};
}
const item = p => p.locator('.cv-canvas .fe-stage .fi').first();
const open = async p => { await p.evaluate(id => window.api.openSavedDesign(id), ID); await item(p).waitFor(); };
const shows = (p, text) => p.waitForFunction(w => document.querySelector('.cv-canvas .fe-stage .fi')?.innerText.includes(w), text, {timeout: 9000});
async function type(p, text, {stop = true} = {}) {
  await item(p).dblclick();
  await p.keyboard.press('Control+a'); await p.keyboard.type(text);
  if (stop) await p.keyboard.press('Escape');
}
const stored = (p, id = ID) => p.evaluate(async x => window.api.getDesign(x), id);
const all = p => p.evaluate(async () => (await window.api.listDesigns()).map(r => ({id: r.id, name: r.name, text: r.slides[0].items.map(i => i.text).join('|')})));
const until = async (fn, what) => { for (let i = 0; i < 90; i++) { if (await fn()) return; await new Promise(r => setTimeout(r, 100)); } assert.fail(`기다렸지만 되지 않음: ${what}`); };
const back = p => p.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); });

test('창 두 개: 한쪽에서 고치면 가만히 있던 창이 그것을 받고, 이어서 고쳐도 먼저 고친 글이 남는다', options, async t => {
  const {errors, device, page} = await setup(t), ctx = await device();
  const a = await page(ctx);
  await a.evaluate(r => window.api.putDesign(r), make('처음 글'));
  const b = await page(ctx);
  await open(a); await open(b);
  await b.locator('.cv-strip .cv-slide').nth(1).click();                    // 두 번째 창은 둘째 장을 보고 있다
  await a.bringToFront(); await type(a, '창 하나에서 고친 글');
  await until(async () => words(await stored(a)) === '창 하나에서 고친 글', '첫 창의 저장');
  await b.waitForFunction(() => document.querySelector('.cv-status').textContent.includes('다른 창에서 고친 것을 받았어요'));
  assert.equal(await b.locator('.cv-strip .cv-slide.on').getAttribute('data-slide'), '1', '보던 장을 그대로 본다');
  await b.locator('.cv-strip .cv-slide').first().click();
  await shows(b, '창 하나에서 고친 글');
  await b.bringToFront(); await type(b, '창 하나에서 고친 글에 이어 쓴 글');
  await until(async () => words(await stored(b)) === '창 하나에서 고친 글에 이어 쓴 글', '둘째 창의 저장');
  await shows(a, '이어 쓴 글');
  assert.equal((await all(a)).length, 1, '사본이 생기지 않는다');
  assert.deepEqual(errors, []);
});

test('창 두 개에서 함께 고치면 둘 다 남고, 계속 고쳐도 사본은 하나다', options, async t => {
  const {errors, device, page} = await setup(t), ctx = await device();
  const a = await page(ctx);
  await a.evaluate(r => window.api.putDesign(r), make('처음 글'));
  const b = await page(ctx);
  await open(a); await open(b);
  await b.bringToFront(); await type(b, '둘째 창의 글', {stop: false});       // 둘째 창은 아직 글을 쓰는 중
  await a.bringToFront(); await type(a, '첫 창의 글');
  await until(async () => (await all(a)).length === 2, '사본');
  const rows = await all(a);
  assert.deepEqual(rows.map(r => r.text).sort(), ['둘째 창의 글', '첫 창의 글'].sort());
  assert.ok(rows.some(r => r.name === '수업 자료 (다른 창 것)'), JSON.stringify(rows));
  const told = await Promise.any([a, b].map(async p => { await p.locator('.cv-notice:not([hidden])').waitFor({timeout: 8000}); return p; }));
  assert.match(await told.locator('.cv-notice').innerText(), /다른 창에서도 이 자료를 고쳤어요[\s\S]*수업 자료 \(다른 창 것\)/);
  // 알림에서 사본을 바로 열어 본다
  await told.locator('[data-twin-open]').click();
  await told.waitForFunction(() => document.querySelector('.cv-document-name input')?.value === '수업 자료 (다른 창 것)');
  assert.deepEqual(errors, []);
});

test('두 기기: 열어 둔 채로 돌아오면 다른 기기에서 고친 것을 먼저 받는다', options, async t => {
  const {cloud, asked, errors, device, page} = await setup(t);
  cloud.set(ID, make('처음 글'));
  const school = await page(await device(), '?acct=1'), home = await page(await device(), '?acct=1');
  await open(school); await open(home);
  await type(home, '집에서 밤새 고친 글');
  await until(() => words(cloud.get(ID)) === '집에서 밤새 고친 글', '집에서 올리기');
  const before = asked.stamp;
  await school.waitForTimeout(1200);
  assert.equal(asked.stamp, before, '가만히 있는 동안에는 계정에 묻지 않는다');
  await back(school);
  await shows(school, '집에서 밤새 고친 글');
  assert.ok((await school.evaluate(async id => (await window.api.listVersions(id)).map(v => v.reason), ID)).length >= 1);
  await type(school, '집에서 밤새 고친 글과 학교에서 더한 글');
  await until(() => words(cloud.get(ID)).endsWith('학교에서 더한 글'), '학교에서 올리기');
  assert.equal(cloud.size, 1, '사본이 생기지 않는다');
  assert.deepEqual(errors, []);
});

test('두 기기: 돌아왔다는 신호가 없어 옛 화면에서 바로 고쳐도 집에서 고친 글이 사본으로 두 곳에 남는다', options, async t => {
  const {cloud, errors, device, page} = await setup(t);
  cloud.set(ID, make('처음 글'));
  const school = await page(await device(), '?acct=1'), home = await page(await device(), '?acct=1');
  await open(school); await open(home);
  await type(home, '집에서 밤새 고친 글');
  await until(() => words(cloud.get(ID)) === '집에서 밤새 고친 글', '집에서 올리기');
  await school.waitForTimeout(500);
  await type(school, '학교에서 고친 글');
  await until(() => cloud.size === 2 && words(cloud.get(ID)) === '학교에서 고친 글', '학교에서 올리기와 사본');
  const twin = [...cloud.values()].find(r => r.id !== ID);
  assert.equal(words(twin), '집에서 밤새 고친 글');
  assert.equal(twin.name, '수업 자료 (다른 기기 것)');
  assert.deepEqual((await all(school)).map(r => r.text).sort(), ['집에서 밤새 고친 글', '학교에서 고친 글'].sort());
  await school.locator('.cv-notice:not([hidden])').waitFor();
  // 계속 고쳐도 사본은 늘지 않는다
  await type(school, '학교에서 또 고친 글');
  await until(() => words(cloud.get(ID)) === '학교에서 또 고친 글', '이어서 올리기');
  assert.equal(cloud.size, 2);
  // 집에서 다시 열어도 아무것도 사라지지 않는다
  await home.reload(); await home.waitForFunction(() => window.ready);
  // 받는 차례는 정해져 있지 않다(사본이 먼저 올 수 있다). 다 받은 모습을 본다.
  await until(async () => (await all(home)).map(r => r.text).sort().join() === ['집에서 밤새 고친 글', '학교에서 또 고친 글'].sort().join(), '집에서 받기');
  await home.waitForTimeout(600);
  assert.equal((await all(home)).length, 2);
  assert.deepEqual(errors, []);
});

test('두 기기: 계정에 올리지 못한 채 닫았어도 다음에 맞출 때 어느 쪽도 사라지지 않는다', options, async t => {
  const {cloud, errors, device, page} = await setup(t);
  cloud.set(ID, make('처음 글'));
  const ctx = await device(), school = await page(ctx, '?acct=1'), home = await page(await device(), '?acct=1');
  await open(school); await open(home);
  await ctx.setOffline(true);                                                // 학교 인터넷이 끊겼다
  await type(school, '올리지 못한 학교 글');
  await school.waitForFunction(() => document.querySelector('.cv-status').textContent.includes('올리지 못했어요'), null, {timeout: 9000});
  await type(home, '집에서 고친 글');
  await until(() => words(cloud.get(ID)) === '집에서 고친 글', '집에서 올리기');
  await school.close(); await ctx.setOffline(false);
  const next = await page(ctx, '?acct=1');
  await until(async () => cloud.size === 2 && (await all(next)).length === 2, '사본');
  assert.deepEqual([...cloud.values()].map(words).sort(), ['올리지 못한 학교 글', '집에서 고친 글'].sort());
  assert.equal(words(cloud.get(ID)), '집에서 고친 글', '늦게 고친 것이 그 자리를 지킨다');
  assert.deepEqual(errors, []);
});

test('적용하기 전인 창(차트 고치기)이 열려 있으면 화면을 바꾸지 않고, 닫은 다음에 받는다', options, async t => {
  const {errors, device, page} = await setup(t), ctx = await device();
  const a = await page(ctx), chart = make('처음 글');
  chart.slides[0].items.push({id: 'e9aaaaaaaaaa', t: 'chart', x: 50, y: 75, w: 40, h: 30, kind: 'bar', labels: ['가', '나'], series: [{name: '값', values: [1, 2]}]});
  await a.evaluate(r => window.api.putDesign(r), chart);
  const b = await page(ctx);
  await open(a); await open(b);
  await b.bringToFront(); await b.locator('.cv-canvas .fe-stage .fi').nth(1).dblclick();
  await b.locator('dialog.fe-chart-dlg[open]').waitFor();
  await a.bringToFront(); await type(a, '첫 창의 글');
  await until(async () => words(await stored(a)).startsWith('첫 창의 글'), '첫 창의 저장');
  await b.waitForTimeout(1200);
  assert.equal(await b.locator('.cv-canvas .fe-stage .fi').first().innerText(), '처음 글', '창이 열린 동안에는 그대로다');
  await b.bringToFront(); await b.keyboard.press('Escape');
  await b.locator('dialog.fe-chart-dlg[open]').waitFor({state: 'detached'}).catch(() => {});
  await shows(b, '첫 창의 글');
  assert.deepEqual(errors, []);
});

test('고치자마자 내 그림으로 나가도, 사본을 남겼다는 알림을 첫 화면에서 본다', options, async t => {
  const {errors, device, page} = await setup(t), ctx = await device();
  const a = await page(ctx);
  await a.evaluate(r => window.api.putDesign(r), make('처음 글'));
  const b = await page(ctx);
  await open(a); await open(b);
  await b.bringToFront(); await type(b, '둘째 창의 글', {stop: false});       // 글을 쓰는 중이라 다른 창의 것으로 바꾸지 않는다
  await until(async () => words(await stored(b)) === '둘째 창의 글', '둘째 창의 저장');
  await a.evaluate(async id => { const r = await window.api.getDesign(id); r.slides[0].items[0].text = '첫 창의 글'; r.revision += 1; r.updatedAt += 1000; await window.api.putDesign(r); }, ID);
  await b.waitForTimeout(300);
  await b.keyboard.type(' 더'); await b.locator('.cv-back').first().click();
  await b.waitForFunction(() => document.querySelector('#toast.show')?.textContent.includes('수업 자료 (다른 창 것)'));
  assert.deepEqual((await all(b)).map(r => r.text).sort(), ['둘째 창의 글 더', '첫 창의 글'].sort());
  assert.deepEqual(errors, []);
});

// 사본을 남기는 저장은 읽고 견준 뒤에 적으므로, 그사이에 창이 사라질 수 있다. 저장이 저장소를 읽기 시작하는 바로 그때 새로 고친다.
const PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const photo = (id, size) => ({id, t: 'image', x: 50, y: 50, w: 40, h: 40, url: 'data:image/png;base64,' + Buffer.concat([Buffer.from(PNG, 'base64'), randomBytes(size)]).toString('base64')});
for (const [name, size, photos] of [['보통 크기면 묻지 않고 되살린다', 600000, 1], ['임시본을 남길 수 없게 크면 닫기 전에 묻는다', 900000, 6]]) test(`다른 창의 것을 사본으로 남기는 저장이 끝나기 전에 창을 닫아도 글이 그냥 사라지지 않는다: ${name}`, options, async t => {
  const {errors, device, page} = await setup(t), ctx = await device(), a = await page(ctx), big = make('처음 글'), asked = [];
  big.slides[1].items.push(...Array.from({length: photos}, (_, i) => photo(`e8aaaaaaaaa${i}`, size)));
  await a.evaluate(r => window.api.putDesign(r), big);
  const b = await page(ctx);
  a.on('dialog', async d => { asked.push(d.type()); await d.accept(); });
  await open(a); await open(b);
  await a.bringToFront(); await type(a, '첫 창의 글', {stop: false});          // 글을 쓰는 중이라 다른 창의 것으로 바꾸지 않는다
  await until(async () => words(await stored(a)) === '첫 창의 글', '첫 창의 저장');
  await b.evaluate(async id => { const r = await window.api.getDesign(id); r.slides[0].items[0].text = '둘째 창의 글'; r.revision += 1; r.updatedAt += 1000; await window.api.putDesign(r); }, ID);
  await a.waitForTimeout(400);
  await a.evaluate(() => { const get = IDBObjectStore.prototype.get; IDBObjectStore.prototype.get = function (...x) { if (this.name === 'designs') { IDBObjectStore.prototype.get = get; setTimeout(() => location.reload(), 0); } return get.apply(this, x); }; window.old = true; });
  await a.keyboard.type(' 마지막에 쓴 글');
  await a.waitForFunction(() => window.ready && !window.old, null, {timeout: 20000});
  const rows = await all(b);
  assert.ok(rows.some(r => r.text === '둘째 창의 글'), JSON.stringify(rows));
  if (photos > 1) assert.deepEqual(asked, ['beforeunload']);
  else { assert.deepEqual(asked, []); assert.ok(rows.some(r => r.text === '첫 창의 글 마지막에 쓴 글'), JSON.stringify(rows)); }
  assert.equal(await b.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('onbatang-draft')).length), 0);
  assert.deepEqual(errors, []);
});

test('어디에서 이어진 것인지 모르는 판(가져온 자료)으로 바뀌면, 바뀌기 전 모습을 기록에 남기고 알려 준다', options, async t => {
  const {errors, device, page} = await setup(t), ctx = await device(), a = await page(ctx);
  await a.evaluate(r => window.api.putDesign(r), make('처음 글'));
  const b = await page(ctx);
  await open(a); await type(a, '첫 창에서 저장한 글');
  await until(async () => words(await stored(a)) === '첫 창에서 저장한 글', '첫 창의 저장');
  await b.evaluate(r => window.api.putDesign(r), {...make('다른 PC에서 가져온 글', Date.now() + 1000), revision: 40});
  await shows(a, '다른 PC에서 가져온 글');
  await a.waitForFunction(() => document.querySelector('#toast.show')?.textContent.includes('받기 전 모습은 "기록"에 있어요'));
  assert.ok(await a.evaluate(async id => { const {listVersions, readVersion} = await import('/app/history.js'); for (const v of await listVersions(id)) if (JSON.stringify(await readVersion(v.key)).includes('첫 창에서 저장한 글')) return true; return false; }, ID));
  assert.deepEqual(errors, []);
});

test('그림 설명처럼 칸을 벗어날 때 적히는 글을 쓰는 중에는 화면을 바꾸지 않아, 쓰던 설명과 다른 창의 글이 모두 남는다', options, async t => {
  const {errors, device, page} = await setup(t), ctx = await device(), a = await page(ctx), drawn = make('처음 글');
  drawn.slides[0].items.push({...photo('e9aaaaaaaaaa', 0), x: 25, y: 25, w: 25, h: 25});
  await a.evaluate(r => window.api.putDesign(r), drawn);
  const b = await page(ctx);
  await open(a); await open(b);
  const box = a.locator('textarea.fe-alt-input'), describe = async () => { await a.bringToFront(); await a.locator('.cv-canvas .fe-stage .fi').nth(1).click(); await a.getByRole('button', {name: /설명/}).first().click(); await box.click(); };
  await describe(); await type(b, '먼저 고친 글');
  await shows(a, '먼저 고친 글');                                             // 커서만 두고 쓰지 않았으면 다른 창의 것을 바로 받는다
  await describe(); await a.keyboard.type('운동장에서 줄넘기를 하는 학생들');
  await type(b, '둘째 창의 글');
  await until(async () => words(await stored(b)).startsWith('둘째 창의 글'), '둘째 창의 저장');
  await a.waitForTimeout(1200);
  assert.equal(await box.inputValue(), '운동장에서 줄넘기를 하는 학생들');
  await a.bringToFront(); await box.press('Enter');
  await until(async () => (await all(a)).length === 2, '사본');
  const saved = await a.evaluate(async () => (await window.api.listDesigns()).map(r => JSON.stringify(r.slides)));
  assert.ok(saved.some(s => s.includes('운동장에서 줄넘기를 하는 학생들'))); assert.ok(saved.some(s => s.includes('둘째 창의 글')));
  assert.deepEqual(errors, []);
});

test('두 기기: 이 판을 처음 쓰는 날(장부가 없다) 예전 판으로 되돌려도 집에서 고친 글이 사본으로 남는다', options, async t => {
  const {cloud, errors, device, page} = await setup(t);
  cloud.set(ID, make('처음 글'));
  const ctx = await device(), a = await page(ctx, '?acct=1');
  await until(async () => (await all(a)).length === 1, '첫 맞추기');
  await open(a); await type(a, '학교에서 어제 고친 글');
  await until(() => words(cloud.get(ID)) === '학교에서 어제 고친 글', '학교에서 올리기');
  await a.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('onbatang-account-v1')).forEach(k => localStorage.removeItem(k)));
  cloud.set(ID, {...make('집에서 고친 글', Date.now() + 1), revision: 9});
  await a.getByLabel('문서 메뉴', {exact: true}).click(); await a.locator('[data-history]').click();
  await a.locator('.cv-history-row').last().click();
  await a.locator('[data-history-restore]:not([disabled])').click();
  await until(() => cloud.size === 2 && words(cloud.get(ID)) === '처음 글', '되돌린 것과 사본 올리기');
  assert.equal([...cloud.values()].filter(r => r.id !== ID).map(r => `${r.name}: ${words(r)}`).join(), '수업 자료 (다른 기기 것): 집에서 고친 글');
  assert.deepEqual(errors, []);
});

const openFile = (page, record) => page.evaluate(async r => {
  const {packOnbatang} = await import('/app/onbatang-file.js'), input = document.querySelector('[data-onbatang-file-input]'), dt = new DataTransfer();
  dt.items.add(new File([await packOnbatang({title: r.name, records: [r], app: 'test'})], '월요일.onbatang')); input.files = dt.files; input.dispatchEvent(new Event('change', {bubbles: true}));
}, record);
test('첫 화면을 띄워 둔 사이에 다른 탭에서 저장한 자료를 그 탭에서 파일로 열면, 묻고 나서 바꾸고 바꾸기 전 글은 기록에 남는다', options, async t => {
  const {errors, device, page} = await setup(t), ctx = await device(), a = await page(ctx), b = await page(ctx);
  await b.evaluate(r => window.api.putDesign(r), make('다른 탭에서 쓴 글', AT + 5000));                  // a 의 첫 화면 목록에는 없다
  await openFile(a, make('월요일 파일의 글'));
  await a.locator('[data-file-choice=replace]').click();
  await shows(a, '월요일 파일의 글');
  await a.waitForFunction(() => document.querySelector('#toast.show')?.textContent.includes('바꾸기 전 내용은 "기록"에 있어요'));
  const kept = await a.evaluate(async id => { const {listVersions, readVersion} = await import('/app/history.js'); const v = (await listVersions(id)).find(x => x.reason === 'file'); return v && (await readVersion(v.key)).record.slides[0].items[0].text; }, ID);
  assert.equal(kept, '다른 탭에서 쓴 글'); assert.equal((await all(a)).length, 1);
  assert.deepEqual(errors, []);
});

test('두 기기: 계정에 더 새것이 있는 자료를 예전 온바탕 파일에서 열어도, 계정에 있던 것은 사본으로 남는다', options, async t => {
  const {cloud, errors, device, page} = await setup(t), a = await page(await device(), '?acct=1');
  cloud.set(ID, make('화요일에 집에서 고친 글', AT + 86400000));                  // 이 기기는 아직 모르는 자료다
  await openFile(a, make('월요일 파일의 글'));
  await shows(a, '월요일 파일의 글');
  await until(() => cloud.size === 2 && words(cloud.get(ID)) === '월요일 파일의 글', '파일의 것과 사본 올리기');
  assert.equal([...cloud.values()].filter(r => r.id !== ID).map(r => `${r.name}: ${words(r)}`).join(), '수업 자료 (다른 기기 것): 화요일에 집에서 고친 글');
  assert.deepEqual(errors, []);
});

test('들여 쓰는 화면을 두 탭에 열어도, 뒤에 연 탭이 앞 탭에서 고치던 것을 원본으로 바꾸지 않는다', options, async t => {
  const {errors, device, page} = await setup(t), ctx = await device();
  const a = await page(ctx, '?embed=1');
  await a.evaluate(r => window.api.putDesign(r), make('원본 글'));
  await open(a); await type(a, '앞 탭에서 고친 글');
  await until(async () => words(await stored(a)) === '앞 탭에서 고친 글', '앞 탭의 저장');
  const b = await page(ctx, '?embed=1');
  await b.evaluate(r => window.api.putDesign(r), make('원본 글', Date.now() + 5000));      // embed-host.js 가 여는 순간에 하는 일
  await open(b); await back(a); await a.waitForTimeout(1200);
  assert.equal(await item(a).innerText(), '앞 탭에서 고친 글');
  await type(a, '앞 탭에서 이어 쓴 글');
  await until(async () => words(await stored(a)) === '앞 탭에서 이어 쓴 글', '이어서 저장');
  assert.equal((await all(a)).length, 1, '들여 쓰는 화면에는 사본을 만들지 않는다');
  assert.deepEqual(errors, []);
});
