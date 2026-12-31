// 같은 자료를 두 곳에서 열었을 때(app/two-places.js): 창 두 개 · 두 기기. 늦게 저장한 쪽이 다른 쪽을 지우지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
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
