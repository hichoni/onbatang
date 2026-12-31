// 이 기기에 저장하지 못했을 때(app/app.js): 닫기 전에 묻고, 지금 화면을 온바탕 파일로 받아 둘 수 있고, 자리가 나면 다시 저장한다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};
const ID = 'd000000000000000000000a1';
const html = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><body class="mc-app"><main id="app"></main><script type="module">
import {startMinican,openSavedDesign} from '/app/app.js';import {putDesign,getDesign} from '/app/store.js';
import {markTourSeen,NEWS_KEY} from '/app/tour.js';for(const n of ['home','editor',NEWS_KEY])markTourSeen(n);
const slow=new URLSearchParams(location.search).get('acct');window.pushed=[];
const sync=slow?{pull:async()=>({records:[],deleted:[]}),push:async r=>{await new Promise(done=>{window.arrive=done;});window.pushed.push(r.id);},drop:async()=>{}}:null;
window.api={openSavedDesign,putDesign,getDesign};window.asked=0;
if(navigator.storage)navigator.storage.persist=async()=>{window.asked++;return true;};
await startMinican({storage:'save-fail',...(sync?{sync,syncDelay:500}:{})});window.ready=true;</script>`;
const record = {id: ID, schemaVersion: 1, name: '수업 자료', ratio: '16:9', revision: 1, updatedAt: 1792900000000, slides: [{id: 'p1aaaaaaaaaa', bg: 'paper', items: [{id: 'e1aaaaaaaaaa', t: 'text', x: 50, y: 50, w: 60, size: 6, text: '처음 글'}]}]};

async function setup(t, query = '') {
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname;
      if (path === '/p.html') { res.setHeader('Content-Type', 'text/html'); return res.end(html); }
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
  const page = await (await browser.newContext({acceptDownloads: true, reducedMotion: 'reduce', viewport: {width: 1366, height: 820}})).newPage(), errors = [], asked = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('dialog', async d => { asked.push(d.type()); await d.accept(); });
  await page.goto(`http://127.0.0.1:${server.address().port}/p.html${query}`); await page.waitForFunction(() => window.ready);
  await page.evaluate(r => window.api.putDesign(r), record);
  await page.evaluate(id => window.api.openSavedDesign(id), ID);
  const type = async text => { await page.locator('.cv-canvas .fe-stage .fi').first().dblclick(); await page.keyboard.press('Control+a'); await page.keyboard.type(text); await page.keyboard.press('Escape'); };
  const stored = () => page.evaluate(async id => (await window.api.getDesign(id)).slides[0].items[0].text, ID);
  return {page, errors, asked, type, stored};
}
// 저장 공간이 찬 것처럼: 저장소와 임시본 모두 적지 못한다
const fill = page => page.evaluate(() => {
  const put = window.realPut = IDBObjectStore.prototype.put, set = window.realSet = Storage.prototype.setItem;
  IDBObjectStore.prototype.put = function () { this.transaction.abort(); throw new DOMException('full', 'QuotaExceededError'); };
  Storage.prototype.setItem = function (k, v) { if (k.startsWith('onbatang-draft')) throw new DOMException('full', 'QuotaExceededError'); return set.call(this, k, v); };
  void put;
});

test('저장하지 못하면 닫기 전에 묻고, 지금 화면을 온바탕 파일로 받고, 자리가 나면 다시 저장한다', options, async t => {
  const {page, errors, asked, type, stored} = await setup(t);
  await type('저장된 글');
  await page.waitForFunction(() => document.querySelector('.cv-status').textContent.includes('저장했어요'));
  assert.equal(await page.evaluate(() => window.asked), 1, '자료를 지우지 말아 달라고 한 번만 부탁한다');
  assert.equal(await page.locator('.cv-alert [data-save-file]').isVisible(), false);
  await fill(page);
  await type('자리가 없을 때 고친 글');
  await page.locator('.cv-alert [data-save-file]').waitFor();
  assert.match(await page.locator('.cv-alert').first().innerText(), /저장하지 못했어요/);
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('[data-save-file]').click()]);
  assert.match(download.suggestedFilename(), /수업 자료.*\.onbatang$/);
  const bytes = await readFile(await download.path());
  // 파일 안에 저장되지 않은 지금 글이 들어 있다
  const text = await page.evaluate(async list => { const {readOnbatang} = await import('/app/onbatang-file.js'); const got = await readOnbatang(new Blob([new Uint8Array(list)])); return JSON.stringify(got.records || got); }, [...bytes]);
  assert.match(text, /자리가 없을 때 고친 글/);
  // 파일에는 마지막으로 저장한 판에 이어 쓴 것이라고 적는다(지금 때를 적으면 그사이 다른 기기에서 고친 것까지 앞의 것으로 본다)
  assert.equal(JSON.parse(text)[0].updatedAt, await page.evaluate(async id => (await window.api.getDesign(id)).updatedAt, ID) + 1);
  assert.equal(await stored(), '저장된 글', '저장소에는 아직 예전 글이 있다');
  // 저절로 걸린 저장이 도는 동안 눌러도, 저장하지 못했으면 저장했다고 하지 않는다
  await page.evaluate(() => { const got = window.said = [], seen = new MutationObserver(() => got.push(document.getElementById('toast')?.textContent)); seen.observe(document.body, {subtree: true, childList: true, characterData: true}); });
  await page.evaluate(() => { const button = document.querySelector('[data-save-again]'); button.click(); button.click(); });
  await page.waitForFunction(() => window.said.some(s => s?.includes('아직 저장하지 못했어요')));
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => window.said.some(s => s?.includes('이제 저장했어요'))), false);
  // 자리가 나면 다시 저장한다
  await page.evaluate(() => { IDBObjectStore.prototype.put = window.realPut; Storage.prototype.setItem = window.realSet; });
  await page.locator('[data-save-again]').click();
  await page.waitForFunction(() => document.querySelector('.cv-alert').hidden);
  assert.equal(await stored(), '자리가 없을 때 고친 글');
  assert.deepEqual(asked, []);
  // 다시 자리가 없을 때 새로 고치면 묻는다
  await fill(page); await type('또 고친 글');
  await page.locator('.cv-alert [data-save-file]').waitFor();
  await page.reload(); await page.waitForFunction(() => window.ready);
  assert.deepEqual(asked, ['beforeunload']);
  assert.deepEqual(errors, []);
});

test('잘 저장되고 있으면 묻지 않고, 고친 직후에 새로 고쳐도 글이 남는다', options, async t => {
  const {page, errors, asked, type, stored} = await setup(t);
  await type('방금 고친 글');
  await page.reload(); await page.waitForFunction(() => window.ready);
  assert.equal(await stored(), '방금 고친 글');
  assert.deepEqual(asked, []);
  assert.deepEqual(errors, []);
});

test('브라우저가 저장소와의 연결을 끊어도(사이트 자료를 지웠다) 다음 저장은 된다', options, async t => {
  const {page, errors, type, stored} = await setup(t), wire = await page.context().newCDPSession(page);
  await wire.send('Storage.clearDataForOrigin', {origin: new URL(page.url()).origin, storageTypes: 'indexeddb'});
  await page.waitForTimeout(400);
  await type('끊긴 뒤에 쓴 글');
  await page.waitForFunction(() => document.querySelector('.cv-status').textContent.includes('저장했어요'));
  assert.equal(await stored(), '끊긴 뒤에 쓴 글');
  assert.deepEqual(errors, []);
});

test('계정에 올리는 중이면 묻고, 다 올렸으면 묻지 않는다', options, async t => {
  const {page, asked, type} = await setup(t, '?acct=1');
  await type('올리는 중인 글');
  await page.waitForFunction(() => window.arrive);
  await page.evaluate(() => { window.arrive(); });
  await page.waitForFunction(() => document.querySelector('.cv-status').textContent === '계정에 저장했어요');
  await page.evaluate(() => { window.arrive = null; });
  await type('또 올리는 글');
  await page.waitForFunction(() => window.arrive);
  await page.reload(); await page.waitForFunction(() => window.ready);
  assert.deepEqual(asked, ['beforeunload']);
});
