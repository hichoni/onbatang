import {openTool} from './open-tool.mjs';
// GBE-AI Lab 계정으로 이어 쓰기(브라우저): 집 컴퓨터에서 그림을 계정에 올리고, 다른(빈) 컴퓨터에서 가져온다.
// GBE-AI Lab 연결 창은 다른 주소(localhost)의 시험용 창이 맡는다(계정 보관은 그 서버의 메모리). 바깥 요청은 없다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};
const app = (connectUrl) => `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><body class="mc-app"><main id="app"></main><script type="module">
import {startMinican} from '/app/app.js';
try{localStorage.setItem('onbatang-tour-seen-v1:editor','1');localStorage.setItem('onbatang-tour-seen-v1:news-0.45','1');localStorage.setItem('onbatang-tour-seen-v1:home','1');}catch{}
await startMinican({storage:'bridge-fixture',accountBridge:{url:${JSON.stringify(connectUrl)}}});window.ready=true;
</script>`;
// 시험용 GBE-AI Lab 연결 창: 허락을 누르면 ready, list · get · put 은 서버 메모리의 계정 보관함을 쓴다.
const connect = `<!doctype html><meta charset="utf-8"><title>GBE-AI Lab 계정 연결(시험)</title><button id="ok">허락하고 온바탕에 연결</button><script>
const p=new URLSearchParams(location.hash.slice(1)),origin=p.get('origin'),channel=p.get('channel');
const call=async(path,body)=>(await fetch(path,{method:'POST',body:JSON.stringify(body)})).json();
document.getElementById('ok').onclick=()=>opener.postMessage({type:'onbatang-account',channel,event:'ready'},origin);
addEventListener('message',async e=>{const d=e.data;if(e.origin!==origin||e.source!==opener||d?.type!=='onbatang-account'||d.channel!==channel)return;
 const result=await call('/account/'+d.action,d);opener.postMessage({type:'onbatang-account',channel,request:d.request,event:'result',result},origin);});
</script>`;

test('home → GBE-AI Lab 계정에 올리기, then an empty computer takes it from the account and opens it', options, async t => {
  const account = new Map();
  const gai = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://x').pathname;
    if (path === '/onbatang-account-connect.html') { res.setHeader('Content-Type', 'text/html'); return res.end(connect); }
    const chunks = []; for await (const c of req) chunks.push(c);
    const body = chunks.length ? JSON.parse(Buffer.concat(chunks)) : {};
    res.setHeader('Content-Type', 'application/json');
    if (path === '/account/list') return res.end(JSON.stringify([...account.values()].map(r => ({id: r.id, name: r.name, updatedAt: r.updatedAt, slides: r.slides.length, ppt: r.source?.kind === 'pptx', first: r.slides[0], size: r.size}))));
    if (path === '/account/get') return res.end(JSON.stringify(body.ids.map(id => account.get(id)).filter(Boolean)));
    if (path === '/account/put') { for (const r of body.records) account.set(r.id, r); return res.end(JSON.stringify({saved: body.records.map(r => r.id), failed: []})); }
    res.writeHead(404); res.end();
  });
  await new Promise(done => gai.listen(0, '127.0.0.1', done));
  t.after(() => new Promise(done => gai.close(done)));
  const connectUrl = `http://localhost:${gai.address().port}/onbatang-account-connect.html`;
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://x').pathname;
      if (path === '/fixture.html') { res.setHeader('Content-Type', 'text/html'); return res.end(app(connectUrl)); }
      const f = resolve(root, '.' + decodeURIComponent(path));
      if (!f.startsWith(root + sep)) throw Error('path');
      res.setHeader('Content-Type', ({'.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2'})[extname(f)] || 'application/octet-stream');
      res.end(await readFile(f));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  t.after(() => new Promise(done => server.close(done)));
  const {chromium} = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = await chromium.launch({channel: process.env.MINICAN_BROWSER || 'msedge', headless: true});
  t.after(() => browser.close());
  const errors = [];
  async function computer() {
    const context = await browser.newContext({viewport: {width: 1280, height: 860}});
    const page = await context.newPage(); page.setDefaultTimeout(20000); page.on('pageerror', e => errors.push(e.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/fixture.html`);
    await page.waitForFunction(() => window.ready);
    return {context, page};
  }
  async function link({context, page}) {
    await page.locator('[data-home-menu=more] > summary').click();
 await page.locator('[data-account-bridge]').click();
    const [popup] = await Promise.all([context.waitForEvent('page'), page.getByRole('button', {name: 'GBE-AI Lab 계정 연결', exact: true}).click()]);
    await popup.getByRole('button', {name: '허락하고 온바탕에 연결'}).click();
    await page.getByText('GBE-AI Lab 계정에 연결했어요.', {exact: true}).waitFor();
    return popup;
  }
  // 집: 그림을 하나 만들고(제목 하나) 첫 화면으로 돌아와 계정에 올린다.
  const home = await computer();
  await home.page.locator('.cv-hero .cv-new-btn').click();
  if (!await home.page.locator('.fe-textadd.title').isVisible()) await openTool(home.page,'text');
  await home.page.locator('.fe-textadd.title').click();
  await home.page.locator('.cv-back').click();
  await home.page.locator('.cv-mine').waitFor();
  const homePopup = await link(home);
  await home.page.getByRole('button', {name: '고른 1개 계정에 올리기', exact: true}).click();
  await home.page.getByText(/1개를 GBE-AI Lab 계정에 올렸어요/).waitFor();
  assert.equal(account.size, 1);
  const [stored] = account.values();
  assert.equal(stored.slides[0].items.filter(it => it.t === 'text').length, 1);
  await home.page.getByRole('button', {name: '다 했어요 · 연결 끊기', exact: true}).click();
  await home.page.waitForFunction(() => true);
  for (let i = 0; i < 50 && !homePopup.isClosed(); i++) await new Promise(r => setTimeout(r, 100));
  assert.equal(homePopup.isClosed(), true, 'done closes the GBE-AI Lab window');
  // 계정에는 다른 컴퓨터에서 올린 세 파트짜리 PPT 도 있다(한 칸으로 묶여 보여야 한다).
  const deckParts = await home.page.evaluate(async () => {
    const {migrateRecord} = await import('/app/designs.js'), sha = 'b'.repeat(64), asset = 'a' + sha.slice(0, 24), src = {kind: 'pptx', sourceDocumentId: 's' + sha.slice(0, 24), assetId: asset, filename: '캠프.pptx', sha256: sha};
    return [1, 2, 3].map((n) => migrateRecord({id: 'd' + String(n).repeat(24).slice(0, 24), schemaVersion: 1, revision: 0, name: `캠프 자료 · ${n}`, size: {width: 1280, height: 720, unit: 'px'}, source: src, assetRefs: [asset],
      assets: [{id: asset, kind: 'source', mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', sha256: sha}],
      slides: Array.from({length: n === 3 ? 2 : 1}, (_, k) => ({id: 'p' + n + 'x' + k + '0000000', bg: '#ffffff', items: [{id: 'e' + n + 'x' + k + '0000000', t: 'text', text: `파트 ${n}`, x: 50, y: 50, w: 60, size: 6}]}))}));
  });
  for (const r of deckParts) account.set(r.id, {...r, updatedAt: Date.now()});
  // 학교(빈 컴퓨터): 계정에서 가져와 첫 화면에 보이고 연다.
  const school = await computer();
  assert.equal(await school.page.locator('.cv-card, [data-design]').count(), 0);
  await link(school);
  const list = school.page.getByRole('list', {name: '가져올 그림'});
  assert.equal(await list.locator('li').count(), 2, 'the three PPT parts are one card');
  assert.match(await list.locator('li', {hasText: '캠프 자료'}).innerText(), /PPT[\s\S]*4장 · 파트 3개/);
  assert.equal(await list.locator('.cv-bridge-cover .fe-card').count(), 2, 'every card shows its first slide');
  assert.equal(await list.locator('input[type=checkbox]:checked').count(), 2, 'new drawings are picked by default');
  if (process.env.BRIDGE_SHOT) await school.page.screenshot({path: process.env.BRIDGE_SHOT});
  await school.page.getByRole('button', {name: '고른 2개 이 기기로 가져오기', exact: true}).click();
  await school.page.getByText(/4개를 이 기기로 가져왔어요/).waitFor();
  assert.equal(await list.locator('input[type=checkbox]:disabled').count(), 2, 'after taking it, the device copy is the same');
  await school.page.getByRole('button', {name: '다 했어요 · 연결 끊기', exact: true}).click();
  const stored2 = await school.page.evaluate(async () => (await import('/app/store.js')).listDesigns());
  assert.deepEqual(stored2.map(r => r.id).sort(), [stored.id, ...deckParts.map(r => r.id)].sort());
  // 가져온 PPT 는 첫 화면에서 한 칸이고, 열면 모든 쪽(4쪽)이 이어진다.
  await school.page.locator('.cv-deck .cv-item-open').click();
  await school.page.waitForFunction(() => document.querySelectorAll('[data-material-page]').length === 4);
  // 계정에서 모두 고친 뒤 다시 가져온다. 하나(파트 2)를 이 기기에 적지 못해도 나머지는 가져오고, 덮기 전 모습은 버전 기록에 남는다.
  await school.page.locator('.cv-back').click();
  await school.page.locator('.cv-mine').waitFor();
  const text = (r) => r.slides[0].items[0].text, old = new Map((await school.page.evaluate(async () => (await import('/app/store.js')).listDesigns())).map(r => [r.id, text(r)]));
  for (const [id, r] of account) account.set(id, {...structuredClone(r), updatedAt: Date.now() + 60000, slides: r.slides.map((s, i) => i ? s : {...s, items: s.items.map((it, k) => k ? it : {...it, text: `${it.text} 고침`})})});
  await link(school);
  await school.page.evaluate(() => { for (const how of ['put', 'add']) { const real = IDBObjectStore.prototype[how]; IDBObjectStore.prototype[how] = function (value, ...more) { if (JSON.stringify(value)?.includes('파트 2')) queueMicrotask(() => this.transaction.abort()); return real.call(this, value, ...more); }; } });      // 자리가 모자라면 적던 것이 도중에 물러난다
  await school.page.getByRole('button', {name: '고른 2개 이 기기로 가져오기', exact: true}).click();
  await school.page.getByText('3개를 가져왔고 1개는 못 가져왔어요: 캠프 자료 · 2. 저장 공간을 비우고 다시 해 주세요.', {exact: true}).waitFor();
  const after = await school.page.evaluate(async () => { const {listVersions, readVersion} = await import('/app/history.js'); return Promise.all((await (await import('/app/store.js')).listDesigns()).map(async r => ({id: r.id, name: r.name, text: r.slides[0].items[0].text, kept: (await Promise.all((await listVersions(r.id)).map(v => readVersion(v.key)))).map(v => v.record.slides[0].items[0].text)}))); });
  assert.equal(after.length, 4, '사본은 생기지 않는다');
  for (const r of after) {
    assert.equal(r.text, r.name === '캠프 자료 · 2' ? '파트 2' : `${old.get(r.id)} 고침`);
    if (r.name !== '캠프 자료 · 2') assert.ok(r.kept.includes(old.get(r.id)), `${r.name}: ${r.kept}`);
  }
  assert.deepEqual(errors, []);
});
