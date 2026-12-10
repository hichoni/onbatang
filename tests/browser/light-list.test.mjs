// 가벼운 첫 화면(브라우저): 이 기기에 무거운 그림이 여럿 있어도 첫 화면과 계정 맞추기는 그림을 한꺼번에 읽지 않는다.
// 그림은 하나씩 읽어 카드(이름 · 고친 때 · 첫 장)로 줄이고, 열거나 복사하거나 계정에 올릴 때 그 그림만 통째로 읽는다.
// (모든 그림을 한꺼번에 메모리에 올리면 그림이 많은 계정은 아이폰에서 탭이 죽었다.)
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 240000};
const MB = Number(process.env.LIGHT_LIST_MB || 1);   // 사진 · HTML 한 개의 크기(MB). 메모리를 재 볼 때는 크게 준다.
const common = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><body class="mc-app"><main id="app"></main><script type="module">
import {setStorageName,putDesign,getDesign} from '/app/store.js';
import {markTourSeen,NEWS_KEY} from '/app/tour.js';for(const n of ['home','editor',NEWS_KEY])markTourSeen(n);
const q=new URLSearchParams(location.search),storage=q.get('s'),MB=${MB};
const hex=(n,len)=>n.toString(16).padStart(len,'0');`;
const pages = {
  // 이 기기에 무거운 그림을 넣어 둔다: 사진 세 장짜리 그림 6개, 올린 HTML 한 장짜리 2개, 두 파트 PPT 1개.
  '/seed.html': `${common}
setStorageName(storage);
const photo=n=>'data:image/png;base64,'+hex(n,8)+'A'.repeat(Math.round(MB*1e6));
const text=(n,t)=>({id:'e'+hex(n,10),t:'text',x:50,y:20,w:60,size:6,text:t});
let n=0x100;
for(let i=0;i<6;i++){n+=16;
 await putDesign({id:'d'+hex(n,24),schemaVersion:1,name:'사진 그림 '+(i+1),ratio:'16:9',updatedAt:1792900000000+n,
  slides:[0,1,2].map(k=>({id:'p'+hex(n+k,10),bg:'paper',items:[text(n+k,'사진 그림 '+(i+1)+' · '+(k+1)+'쪽'),{id:'e'+hex(n+k+8,10),t:'image',x:50,y:60,w:40,h:40,url:photo(n+k)}]}))});}
for(let i=0;i<2;i++){n+=16;
 await putDesign({id:'d'+hex(n,24),schemaVersion:1,name:'올린 발표 '+(i+1),ratio:'16:9',updatedAt:1792900000000+n,
  slides:[{id:'p'+hex(n,10),bg:'paper',items:[],web:{filename:'발표'+(i+1)+'.html',html:'<!doctype html><title>발표</title><p>'+hex(n,8)+'가'.repeat(Math.round(MB*3e5))+'</p>'}}]});}
for(let i=0;i<2;i++){n+=16;
 await putDesign({id:'d'+hex(n,24),schemaVersion:1,name:'발명 수업 · '+(i+1),ratio:'16:9',updatedAt:1792900000000+n,source:{kind:'pptx'},fileDeck:{id:'fdeck0001',title:'발명 수업',part:i,parts:2},
  slides:[0,1].map(k=>({id:'p'+hex(n+k,10),bg:'paper',items:[text(n+k,'발명 수업 '+(i+1)+'-'+(k+1))]}))});}
window.ready=true;</script>`,
  // 계정은 같은 출처의 localStorage 에 올라온 그림의 이름 · 장 수 · 크기만 적어 흉내 낸다(내용은 두지 않는다).
  '/device.html': `${common}
import {startMinican} from '/app/app.js';
// 그림 칸을 범위 없이 한꺼번에 읽는 일(getAll)을 센다.
window.getAlls=0;const getAll=IDBObjectStore.prototype.getAll;
IDBObjectStore.prototype.getAll=function(...a){if(this.name==='designs')window.getAlls++;return getAll.apply(this,a);};
window.asked=[];window.pushed=[];
const seen=()=>JSON.parse(localStorage.getItem('fake-cloud:'+storage)||'{}');
const sync={
 pull:async o=>{window.asked.push({listed:o.listed,cards:o.local.every(r=>r.card===true&&r.slides.length<=1&&r.uploads===undefined),
   htmlChars:Math.max(0,...o.local.map(r=>r.slides[0]?.web?.html?.length||0)),ids:o.local.map(r=>r.id)});
  const cloud=seen();return {records:o.local.filter(r=>cloud[r.id]?.updatedAt===r.updatedAt),deleted:[]};},
 push:async r=>{const cloud=seen();cloud[r.id]={updatedAt:r.updatedAt};localStorage.setItem('fake-cloud:'+storage,JSON.stringify(cloud));
  window.pushed.push({name:r.name,card:r.card===true,slides:r.slides.length,chars:JSON.stringify(r).length});},
 drop:async id=>{const cloud=seen();delete cloud[id];localStorage.setItem('fake-cloud:'+storage,JSON.stringify(cloud));},
};
window.stored=async name=>{const all=[];const db=await new Promise((ok,no)=>{const r=indexedDB.open(storage);r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
 const keys=await new Promise(ok=>{const r=db.transaction('designs').objectStore('designs').getAllKeys();r.onsuccess=()=>ok(r.result);});db.close();
 for(const id of keys){const r=await getDesign(id);all.push({name:r.name,slides:r.slides.length,chars:JSON.stringify(r).length});}
 return name?all.filter(r=>r.name===name):all;};
await startMinican({storage,sync});window.ready=true;</script>`,
};

test('the home screen lists a heavy device store as light cards and reads a whole drawing only when it is used', options, async t => {
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://x').pathname;
      if (pages[path]) { res.setHeader('Content-Type', 'text/html'); return res.end(pages[path]); }
      const f = resolve(root, '.' + decodeURIComponent(path));
      if (!f.startsWith(root + sep)) throw Error('path');
      res.setHeader('Content-Type', ({'.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json'})[extname(f)] || 'application/octet-stream');
      res.end(await readFile(f));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  t.after(() => new Promise(done => server.close(done)));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const {chromium, webkit} = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = process.env.MINICAN_BROWSER === 'webkit' ? await webkit.launch()
    : await chromium.launch({channel: process.env.MINICAN_BROWSER || 'msedge', headless: true, args: ['--enable-precise-memory-info']});
  t.after(() => browser.close());
  const page = await (await browser.newContext({viewport: {width: 1280, height: 900}})).newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  const open = async (path) => { await page.goto(origin + path); await page.waitForFunction(() => window.ready, null, {timeout: 120000}); };
  const synced = () => page.locator('.cv-account-text').filter({hasText: '내 계정에 저장돼요'}).waitFor({timeout: 120000});
  const items = () => page.locator('.cv-home .cv-list > .cv-item');
  const home = () => page.waitForFunction(() => document.getElementById('app').dataset.view === 'home');
  const heavy = MB * 1e6;

  // 1. 첫 화면: 아홉 칸(사진 그림 6 · 올린 발표 2 · 두 파트 PPT 한 칸)이 장 수와 함께 뜬다. 그림 칸을 한꺼번에 읽지 않았다.
  await open('/seed.html?s=heavy-a');
  await open('/device.html?s=heavy-a');
  await synced();
  assert.equal(await items().count(), 9);
  assert.equal(await page.locator('.cv-mine h2').innerText(), '내 그림 9개');
  assert.equal(await items().filter({hasText: '사진 그림 3'}).locator('.cv-pages').innerText(), '3장');
  assert.match(await items().filter({hasText: '발명 수업'}).innerText(), /4장[\s\S]*PPT[\s\S]*파트 2개/);
  assert.match(await items().filter({hasText: '올린 발표 1'}).locator('.cv-thumb').innerText(), /발표1\.html/, '올린 HTML 의 작은 그림은 파일 이름으로 그린다');
  assert.equal(await page.evaluate(() => window.getAlls), 0, '그림들을 한꺼번에 읽지 않는다');
  // 계정에는 카드로 견줘 묻고(올린 HTML 원본은 들지 않는다), 이 기기에만 있던 그림은 하나씩 통째로 읽어 올린다.
  const asked = await page.evaluate(() => window.asked);
  assert.equal(asked.length, 1, '이 기기의 목록은 한 번 읽은 것을 계정 맞추기가 그대로 쓴다');
  assert.deepEqual([asked[0].listed, asked[0].cards, asked[0].ids.length], [true, true, 10]);
  assert.ok(asked[0].htmlChars < 100);
  const pushed = await page.evaluate(() => window.pushed);
  assert.equal(pushed.length, 10);
  assert.ok(pushed.every(r => !r.card), '카드를 계정에 올리지 않는다');
  assert.deepEqual(pushed.filter(r => /^사진 그림/.test(r.name)).map(r => r.slides), [3, 3, 3, 3, 3, 3]);
  assert.ok(pushed.filter(r => /^사진 그림/.test(r.name)).every(r => r.chars > 3 * heavy), '사진까지 모두 올라간다');
  assert.ok(pushed.filter(r => /^올린 발표/.test(r.name)).every(r => r.chars > 0.3 * heavy), '올린 HTML 원본도 올라간다');

  // 2. 그림을 열면 모든 장이 있다. 고치고 돌아와도 저장된 그림은 세 장 그대로이고, 첫 화면도 그대로다.
  await items().filter({hasText: '사진 그림 2'}).locator('.cv-item-open').click();
  await page.waitForFunction(() => document.getElementById('app').dataset.view === 'edit');
  assert.equal(await page.locator('.cv-slide-list .cv-slide:not(.add)').count(), 3);
  await page.locator('.cv-slide[data-slide="2"]').click();
  await page.locator('.cv-slide[data-slide="2"][aria-pressed=true]').waitFor();
  await page.locator('.fe-card').filter({hasText: '사진 그림 2 · 3쪽'}).first().waitFor();
  await page.locator('.cv-back').click();
  await home();
  await synced();
  assert.equal(await items().count(), 9);
  const kept = await page.evaluate(() => window.stored('사진 그림 2'));
  assert.equal(kept[0].slides, 3);
  assert.ok(kept[0].chars > 3 * heavy);

  // 3. 올린 HTML 도 원본째로 열린다(카드의 빈 문서로 열리지 않는다).
  await items().filter({hasText: '올린 발표 2'}).locator('.cv-item-open').click();
  await page.waitForFunction(() => document.getElementById('app').dataset.view === 'edit');
  await page.locator('.cv-back').click();
  await home();
  assert.ok((await page.evaluate(() => window.stored('올린 발표 2')))[0].chars > 0.3 * heavy);

  // 4. 복사는 그 그림을 통째로 읽어 만든다.
  await items().filter({hasText: '사진 그림 5'}).getByRole('button', {name: '복사', exact: true}).click();
  await items().filter({hasText: '사진 그림 5 복사'}).waitFor();
  assert.equal(await items().count(), 10);
  const copy = await page.evaluate(() => window.stored('사진 그림 5 복사'));
  assert.deepEqual([copy.length, copy[0].slides], [1, 3]);
  assert.ok(copy[0].chars > 3 * heavy);
  await page.waitForFunction(() => window.pushed.some(r => r.name === '사진 그림 5 복사' && r.slides === 3), null, {timeout: 20000});

  // 5. 지우기(두 번 누르기)는 그 칸만 지운다.
  const del = items().filter({hasText: '사진 그림 6'}).locator('.cv-item-del');
  await del.click();
  await del.click();
  await page.waitForFunction(() => document.querySelectorAll('.cv-home .cv-list > .cv-item').length === 9);
  assert.equal((await page.evaluate(() => window.stored('사진 그림 6'))).length, 0);

  // 6. 다시 열어도 한꺼번에 읽지 않고, 바뀐 것이 없으니 올리지도 않는다.
  await open('/device.html?s=heavy-a');
  await synced();
  assert.equal(await items().count(), 9);
  assert.deepEqual(await page.evaluate(() => [window.getAlls, window.pushed.length, window.asked.length]), [0, 0, 1]);
  if (process.env.LIGHT_LIST_HEAP && process.env.MINICAN_BROWSER !== 'webkit') console.log('heap MB after sync:', await page.evaluate(() => Math.round(performance.memory.usedJSHeapSize / 1048576)));
  assert.deepEqual(errors, []);
});
