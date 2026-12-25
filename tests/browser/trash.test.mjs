// 휴지통: 지운 그림은 딸린 영상 · 녹음 · 버전 기록까지 30일 동안 남아 있다가 되살아난다. 여러 파트 자료는 한 묶음으로 오간다.
// 계정에서 지운 그림은 새 이름표로 되살려 다시 맞춰도 지워지지 않고, 담지 못하거나 되살리지 못하면 있던 것이 그대로 남는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile, mkdir} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep, join} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 180000};
// 계정은 같은 출처의 localStorage 로 흉내 낸다: 지운 그림은 지운 때(deleted)를 남긴다.
const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><link rel="stylesheet" href="/app/brand.css"><body class="mc-app"><main id="app"></main><script type="module">
import {startMinican} from '/app/app.js';import {newRecord} from '/app/designs.js';import * as store from '/app/store.js';import * as videos from '/app/videos.js';import * as voices from '/app/voices.js';import * as history from '/app/history.js';import * as trash from '/app/trash.js';
import {markTourSeen,NEWS_KEY} from '/app/tour.js';for(const n of ['home','editor',NEWS_KEY])markTourSeen(n);
const q=new URLSearchParams(location.search);store.setStorageName(q.get('s'));
const cloud=()=>JSON.parse(localStorage.getItem('cloud')||'{"records":{},"deleted":{}}'),keep=v=>localStorage.setItem('cloud',JSON.stringify(v));
const sync=q.get('sync')?{pull:async()=>{const c=cloud();return {records:Object.values(c.records),deleted:Object.entries(c.deleted).map(([id,at])=>({id,at}))};},
 push:async r=>{const c=cloud();c.records[r.id]=JSON.parse(JSON.stringify(r));keep(c);},drop:async id=>{const c=cloud();delete c.records[id];c.deleted[id]=Date.now();keep(c);}}:null;
const text=(id,t)=>({id:'e'+id,t:'text',text:t,x:50,y:50,w:70,size:9});
window.lab={store,videos,voices,history,trash,newRecord,text,cloud,
 // 휴지통의 그림 원본을 읽은 횟수(첫 화면은 읽지 않아야 한다)와, 쓰기를 일부러 실패시키는 곳
 reads:0,failPut:null};
const get=IDBObjectStore.prototype.get,all=IDBObjectStore.prototype.getAll,put=IDBObjectStore.prototype.put;
IDBObjectStore.prototype.get=function(...a){if(this.name==='records')lab.reads++;return get.apply(this,a);};
IDBObjectStore.prototype.getAll=function(...a){if(this.name==='records')lab.reads+=1000;return all.apply(this,a);};
IDBObjectStore.prototype.put=function(...a){if(lab.failPut?.(this.transaction.db.name,this.name,a[1]))throw new DOMException('full','QuotaExceededError');return put.apply(this,a);};
if(q.get('seed'))await (new Function('lab','return ('+decodeURIComponent(q.get('seed'))+')(lab)'))(window.lab);
await startMinican({storage:q.get('s'),sync});window.ready=true;
</script>`;

async function open(t, {seed = null, sync = false, storage = 'trash-test'} = {}) {
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://x').pathname;
      if (path === '/t.html') { res.setHeader('Content-Type', 'text/html'); return res.end(html); }
      const f = resolve(root, '.' + decodeURIComponent(path));
      if (!f.startsWith(root + sep)) throw Error('path');
      res.setHeader('Content-Type', ({'.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json'})[extname(f)] || 'application/octet-stream');
      res.end(await readFile(f));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const pw = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = process.env.MINICAN_BROWSER === 'webkit' ? await pw.webkit.launch() : await pw.chromium.launch({channel: process.env.MINICAN_BROWSER || 'msedge', headless: true});
  const page = await browser.newPage({viewport: {width: 1280, height: 860}, reducedMotion: 'reduce'}), errors = [];
  t.after(async () => { await browser.close(); server.closeAllConnections(); await new Promise(done => server.close(done)); });
  page.setDefaultTimeout(15000); page.on('pageerror', e => errors.push(e.message));
  const base = `http://127.0.0.1:${server.address().port}/t.html?s=${storage}${sync ? '&sync=1' : ''}`;
  const go = async seed => { await page.goto(base + (seed ? '&seed=' + encodeURIComponent(encodeURIComponent(seed.toString())) : '')); await page.waitForFunction(() => window.ready); await page.locator('.cv-mine h2').filter({hasText: '내 그림'}).waitFor(); };
  await go(seed);
  const item = name => page.locator('.cv-mine .cv-item').filter({hasText: name});
  const remove = async name => { const del = item(name).locator('.cv-item-del'); await del.click(); await page.waitForTimeout(60); const armed = await del.innerText(); await del.click(); return armed; };
  const shot = async name => { if (process.env.DEAD_END_SHOTS) { await mkdir(process.env.DEAD_END_SHOTS, {recursive: true}); await page.screenshot({path: join(process.env.DEAD_END_SHOTS, name + '.png')}); } };
  const until = async (read, want, label = '') => { let got; for (let i = 0; i < 80; i++) { got = await read(); if (JSON.stringify(got) === JSON.stringify(want)) return; await page.waitForTimeout(100); } assert.deepEqual(got, want, label); };
  const bin = page.locator('.cv-trash-open');
  const state = () => page.evaluate(async () => ({
    designs: (await lab.store.listCards()).map(r => r.name).sort(), videos: (await lab.videos.listVideos()).map(v => v.key.slice(0, 1) && v.bytes).sort(), voices: (await lab.voices.listVoices()).length,
    trash: (await lab.trash.listTrash()).map(r => `${r.name}:${r.state}`).sort()}));
  return {page, errors, go, item, remove, shot, until, bin, state};
}

const media = async lab => {
  const make = async (name, id, video, voice) => {
    const r = lab.newRecord('16:9'); r.name = name; r.id = id;
    r.slides = [{id: 'p' + id, bg: '#ffcc00', items: [lab.text(id, name)], ...(video ? {video: {src: video, dur: 5}} : {}), ...(voice ? {voice: {src: voice, at: 0, ms: 1000}} : {})}];
    await lab.store.putDesign(r); await lab.history.addVersion(r, 'open'); return r;
  };
  const own = await lab.videos.saveVideo({blob: new Blob(['11111']), design: 'dspring0001', seconds: 1}), shared = await lab.videos.saveVideo({blob: new Blob(['2222222']), design: 'dspring0001', seconds: 1});
  const voice = await lab.voices.saveVoice({blob: new Blob(['aaa']), design: 'dspring0001', seconds: 1});
  const first = await make('봄 소풍', 'dspring0001', own, voice);
  first.slides.push({id: 'pshared0001', bg: 'paper', items: [], video: {src: shared, dur: 5}}); await lab.store.putDesign(first);
  await make('여름 캠프', 'dsummer0001', shared, '');
};

test('지운 그림은 딸린 것까지 휴지통에 남았다가 그대로 되살아나고, 완전히 지우면 다른 그림이 쓰지 않는 것만 함께 지운다', options, async t => {
  const {page, errors, go, item, remove, shot, until, bin, state} = await open(t, {seed: media});
  assert.equal(await bin.isVisible(), false, '비어 있으면 단추가 없다');
  assert.match(await remove('봄 소풍'), /한 번 더 눌러 휴지통으로/);
  await item('봄 소풍').waitFor({state: 'detached'});
  await page.locator('#toast.show').filter({hasText: '휴지통으로 옮겼어요. 30일 안에 되살릴 수 있어요.'}).waitFor();
  assert.equal((await bin.innerText()).trim(), '휴지통 1개');
  await shot('trash-home');
  const kept = {designs: ['여름 캠프'], videos: [5, 7], voices: 1, trash: ['봄 소풍:moved']};
  await until(state, kept);
  // 다시 켜도 그대로이고(버전 기록 정리에도 남는다), 첫 화면은 담긴 그림의 내용을 읽지 않는다
  await go(); await bin.waitFor();
  await page.waitForTimeout(500);
  await until(state, kept);
  assert.equal(await page.evaluate(() => lab.reads), 0);
  assert.equal(await page.evaluate(async () => (await lab.history.listVersions('dspring0001')).length), 1);

  // 휴지통 창
  await bin.click();
  const row = page.locator('.cv-trash-item');
  await row.locator('.fe-card').waitFor();
  assert.match(await row.innerText(), /봄 소풍[\s\S]*2장[\s\S]*오늘 지움[\s\S]*30일 남음/);
  await shot('trash-panel');
  // 되돌릴 수 없는 일은 한 번 더 묻고, 초점은 그만두기에 있다
  await row.locator('[data-trash-purge]').click();
  await row.getByText('완전히 지울까요? 되살릴 수 없어요.').waitFor();
  assert.equal(await page.evaluate(() => document.activeElement.dataset.trashNo), '');
  await shot('trash-ask');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement.dataset.trashPurge), '', '그만두면 누르던 단추로 돌아온다');
  await until(state, kept);
  // 되살리기: 이름표까지 그대로
  await row.locator('[data-trash-restore]').click();
  await page.locator('.cv-trash-status').filter({hasText: "'봄 소풍' 그림을 되살렸어요."}).waitFor();
  await page.locator('.cv-trash-none').waitFor();
  await page.keyboard.press('Escape'); await page.locator('.cv-trash').waitFor({state: 'detached'});
  assert.equal(await item('봄 소풍').getAttribute('data-id'), 'dspring0001');
  assert.equal(await bin.isVisible(), false);
  await until(state, {designs: ['봄 소풍', '여름 캠프'], videos: [5, 7], voices: 1, trash: []});
  assert.equal(await page.evaluate(async () => (await lab.history.listVersions('dspring0001')).length), 1);
  // 다른 그림을 꾸미고 나와도(딸린 영상 정리) 휴지통 그림의 영상은 남는다
  await remove('봄 소풍'); await item('봄 소풍').waitFor({state: 'detached'});
  await item('여름 캠프').locator('.cv-item-open').click(); await page.locator('.cv-name').waitFor();
  await page.getByRole('button', {name: '내 그림', exact: false}).first().click(); await item('여름 캠프').waitFor();
  await until(state, kept);

  // 완전히 지우기: 여름 캠프가 쓰는 영상(7바이트)은 남긴다
  await bin.click(); await row.locator('[data-trash-purge]').click(); await row.locator('[data-trash-yes]').click();
  await page.locator('.cv-trash-status').filter({hasText: '완전히 지웠어요.'}).waitFor();
  await until(state, {designs: ['여름 캠프'], videos: [7], voices: 0, trash: []});
  assert.equal(await page.evaluate(async () => (await lab.history.listVersions('dspring0001')).length), 0);
  assert.equal(await page.evaluate(async () => (await lab.history.listVersions('dsummer0001')).length > 0), true);
  await page.locator('.modal-close').click();
  assert.deepEqual(errors, []);
});

test('30일이 지난 것은 켤 때 딸린 것까지 지우고, 지금 비우기는 한 번 더 물은 뒤 모두 지운다', options, async t => {
  const {page, errors, go, item, remove, until, bin, state} = await open(t, {seed: media, storage: 'trash-old'});
  await remove('봄 소풍'); await item('봄 소풍').waitFor({state: 'detached'});
  await until(state, {designs: ['여름 캠프'], videos: [5, 7], voices: 1, trash: ['봄 소풍:moved']});
  await page.evaluate(() => new Promise((ok, no) => { const q = indexedDB.open('trash-old-trash'); q.onsuccess = () => { const tx = q.result.transaction('items', 'readwrite'), s = tx.objectStore('items'), g = s.getAll(); g.onsuccess = () => s.put({...g.result[0], deletedAt: Date.now() - 31 * 864e5}); tx.oncomplete = () => { q.result.close(); ok(); }; tx.onerror = no; }; }));
  await go();
  await until(state, {designs: ['여름 캠프'], videos: [7], voices: 0, trash: []});
  assert.equal(await bin.isVisible(), false);
  // 남은 그림도 지워 목록이 비어도 휴지통 단추는 보인다
  await remove('여름 캠프'); await item('여름 캠프').waitFor({state: 'detached'});
  await page.locator('.cv-empty').waitFor(); await bin.click();
  await page.locator('[data-trash-empty]').click();
  await page.getByText('1개를 완전히 지울까요? 되살릴 수 없어요.').waitFor();
  await page.locator('.cv-trash-head [data-trash-yes]').click();
  await until(state, {designs: [], videos: [], voices: 0, trash: []});
  await page.locator('.cv-trash-none').waitFor();
  assert.deepEqual(errors, []);
});

const deck = async lab => {
  const video = await lab.videos.saveVideo({blob: new Blob(['99999']), design: 'ddeck00002', seconds: 1});
  const order = ['pdeck000021', 'pdeck000011', 'pdeck000031'];
  for (const n of [1, 2, 3]) {
    const r = lab.newRecord('16:9'); r.id = 'ddeck0000' + n; r.name = '발명 수업 · ' + n; r.fileDeck = {id: 'fdeck00001', title: '발명 수업', part: n - 1, parts: 3, pageOrder: order};
    r.slides = [{id: `pdeck0000${n}1`, bg: 'paper', items: [lab.text('deck0000' + n, '파트 ' + n)], ...(n === 2 ? {video: {src: video, dur: 5}} : {})}];
    await lab.store.putDesign(r); await lab.history.addVersion(r, 'open');
  }
};

test('여러 파트 자료는 한 묶음으로 옮겨지고, 계정에서 지운 것은 새 이름표로 되살아나 다시 맞춰도 남는다', options, async t => {
  const {page, errors, go, item, remove, shot, until, bin} = await open(t, {seed: deck, sync: true, storage: 'trash-deck'});
  const account = () => page.evaluate(() => { const c = lab.cloud(); return {live: Object.values(c.records).map(r => r.name).sort(), gone: Object.keys(c.deleted).sort()}; });
  await until(account, {live: ['발명 수업 · 1', '발명 수업 · 2', '발명 수업 · 3'], gone: []});
  assert.match(await remove('발명 수업'), /파트 3개 모두 휴지통으로\?/);
  await item('발명 수업').waitFor({state: 'detached'});
  await page.locator('#toast.show').filter({hasText: '계정에서는 지웠어요.'}).waitFor();
  assert.equal((await bin.innerText()).trim(), '휴지통 1개');
  await until(account, {live: [], gone: ['ddeck00001', 'ddeck00002', 'ddeck00003']});

  await bin.click();
  await page.getByText('되살리면 계정에도 다시 저장돼요.', {exact: false}).waitFor();
  // 되살리다 저장 공간이 모자라면: 적던 것을 거두고 휴지통에 그대로 둔다
  await page.evaluate(() => { let n = 0; lab.failPut = (db, name) => db === 'trash-deck' && name === 'designs' && ++n === 2; });
  await page.locator('[data-trash-restore]').click();
  await page.locator('.cv-trash-status').filter({hasText: '되살리지 못했어요. 휴지통에 그대로 있어요.'}).waitFor();
  assert.deepEqual(await page.evaluate(async () => [(await lab.store.designIds()).length, (await lab.trash.listTrash()).length]), [0, 1]);
  await page.evaluate(() => { lab.failPut = null; });
  await page.locator('[data-trash-restore]').click();
  await page.locator('.cv-trash-status').filter({hasText: '되살렸어요'}).waitFor();
  await page.locator('.modal-close').click();
  const card = item('발명 수업'); await card.waitFor();
  assert.match(await card.innerText(), /파트 3개/);
  await shot('trash-deck-restored');
  await until(async () => (await account()).live, ['발명 수업 · 1', '발명 수업 · 2', '발명 수업 · 3'], '계정에도 다시 올라간다');
  const restored = await page.evaluate(async () => {
    const list = (await lab.store.listDesigns()).sort((a, b) => a.name.localeCompare(b.name));
    return {ids: list.map(r => r.id), decks: list.map(r => r.fileDeck), pages: list.map(r => r.slides[0].id), owner: (await lab.videos.listVideos()).map(v => v.design), versions: await Promise.all(list.map(async r => (await lab.history.listVersions(r.id)).length)), old: (await lab.history.listVersions('ddeck00001')).length};
  });
  assert.equal(restored.ids.some(id => id.startsWith('ddeck0000')), false, '지웠다는 표시가 남은 이름표는 다시 쓰지 않는다');
  assert.equal(new Set(restored.decks.map(d => d.id)).size, 1);
  assert.deepEqual(restored.decks.map(d => [d.part, d.parts, d.title]), [[0, 3, '발명 수업'], [1, 3, '발명 수업'], [2, 3, '발명 수업']]);
  assert.deepEqual(restored.decks[0].pageOrder, ['pdeck000021', 'pdeck000011', 'pdeck000031']);
  assert.deepEqual(restored.pages, ['pdeck000011', 'pdeck000021', 'pdeck000031']);
  assert.deepEqual(restored.owner, [restored.ids[1]], '영상의 임자도 새 이름표를 따라간다');
  assert.deepEqual([...restored.versions, restored.old], [1, 1, 1, 0]);
  // 새로 고쳐 계정과 다시 맞춰도 그대로다
  await go(); await page.waitForTimeout(600);
  assert.deepEqual(await page.evaluate(async () => (await lab.store.designIds()).sort()), [...restored.ids].sort());
  await item('발명 수업').waitFor();
  // 다시 지우면 되살린 묶음이 다시 한 줄로 담긴다
  await remove('발명 수업'); await item('발명 수업').waitFor({state: 'detached'});
  assert.equal((await bin.innerText()).trim(), '휴지통 1개');
  assert.deepEqual(errors, []);
});

test('긴 목록의 아래쪽에서 지우거나 되살려도 결과가 보이고, 초점은 그 자리의 줄에 남는다', options, async t => {
  const {page, errors, bin, shot} = await open(t, {storage: 'trash-long', seed: async lab => {
    for (let i = 0; i < 14; i++) { const r = lab.newRecord('16:9'); r.name = '자료 ' + i; r.id = 'dlong000' + String(i).padStart(2, '0'); r.slides = [{id: 'plong000' + String(i).padStart(2, '0'), bg: 'paper', items: [lab.text('long00' + String(i).padStart(2, '0'), '장')]}]; await lab.store.putDesign(r); await lab.trash.moveToTrash([r]); }
  }});
  await page.setViewportSize({width: 1366, height: 768});
  await bin.click(); await page.locator('.cv-trash-item').nth(13).waitFor({state: 'attached'});
  const names = () => page.locator('.cv-trash-info > b').allTextContents();
  const seen = () => page.locator('.cv-trash-status').evaluate(n => { const r = n.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === n; });
  const at = () => page.evaluate(() => document.activeElement.querySelector?.('.cv-trash-info > b')?.textContent || document.activeElement.className);
  const row = page.locator('.cv-trash-item').nth(8), first = await names();
  await row.scrollIntoViewIfNeeded(); await row.locator('[data-trash-purge]').click(); await page.locator('[data-trash-yes]').click();
  await page.locator('.cv-trash-status').filter({hasText: '완전히 지웠어요.'}).waitFor(); await page.locator('.cv-trash-item').nth(13).waitFor({state: 'detached'});
  assert.equal(await at(), first[9]); assert.equal(await seen(), true);
  await shot('trash-long');
  await page.keyboard.press('Enter'); await page.waitForTimeout(300);
  assert.equal((await names()).length, 13, '한 번 더 눌러도 다른 그림은 그대로다');
  await page.locator('.cv-trash-item').nth(12).locator('[data-trash-restore]').click();
  await page.locator('.cv-trash-status').filter({hasText: `'${first[13]}' 그림을 되살렸어요.`}).waitFor(); await page.locator('.cv-trash-item').nth(12).waitFor({state: 'detached'});
  assert.equal(await at(), first[12]); assert.equal(await seen(), true);
  assert.deepEqual(errors, []);
});

test('휴지통에 담지 못하면 그림은 그대로 두고 물어본 뒤에만 완전히 지운다', options, async t => {
  const {page, errors, item, remove, shot, until, state} = await open(t, {seed: media, storage: 'trash-full'});
  await page.evaluate(() => { lab.failPut = (db, name) => db === 'trash-full-trash' && name === 'records'; });
  await remove('봄 소풍');
  const ask = page.getByRole('alertdialog', {name: '휴지통에 담지 못했어요'});
  await ask.waitFor(); await shot('trash-full');
  const before = {designs: ['봄 소풍', '여름 캠프'], videos: [5, 7], voices: 1, trash: []};
  await until(state, before);
  await ask.getByRole('button', {name: '그만두기'}).click();
  await until(state, before);
  assert.equal(await item('봄 소풍').locator('.cv-item-open').isEnabled(), true);
  await page.waitForTimeout(4200);                     // 한 번 더 누르기의 물음이 풀릴 때까지
  await remove('봄 소풍'); await ask.getByRole('button', {name: '완전히 지우기'}).click();
  await until(state, {designs: ['여름 캠프'], videos: [7], voices: 0, trash: []});
  await item('봄 소풍').waitFor({state: 'detached'});
  assert.deepEqual(errors, []);
});

test('묶음에서 한 파트만 지웠다 되살려도 묶음에 다시 들어가고, 좁은 화면에서도 휴지통 창이 넘치지 않는다', options, async t => {
  const {page, errors, item, shot, bin} = await open(t, {seed: deck, sync: true, storage: 'trash-part'});
  await item('발명 수업').locator('.cv-deck-parts').click();
  const part = page.locator('.cv-deck-open .cv-item').filter({hasText: '발명 수업 · 2'});
  const del = part.locator('.cv-item-del'); await del.click(); await del.click();
  await bin.waitFor();
  assert.match(await item('발명 수업').first().innerText(), /파트 2개/);
  await page.setViewportSize({width: 375, height: 720});
  await bin.click(); await page.locator('.cv-trash-item .fe-card').waitFor();
  await shot('trash-phone');
  assert.equal(await page.locator('.modal-panel').evaluate(n => n.scrollWidth <= n.clientWidth + 1), true);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
  await page.locator('[data-trash-restore]').click();
  await page.locator('.cv-trash-none').waitFor(); await page.locator('.modal-close').click();
  assert.match(await item('발명 수업').first().innerText(), /파트 3개/);
  assert.deepEqual(errors, []);
});
