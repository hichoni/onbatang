// 목록 먼저(브라우저): 계정이 이 기기에 없는 그림을 목록으로만 알려 주면 첫 화면은 내용을 받지 않고 칸부터 보여 준다.
// 칸을 고르면 그 자료의 파트만 내려받아 열고, 다른 자료는 계정에 그대로 둔다. 계정 칸에서 바로 지울 수도 있다.
// 목록 먼저를 모르는 계정(예전 방식)은 전처럼 모두 받는다. 계정은 같은 출처의 localStorage 로 흉내 낸다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 180000};
const cloud = `import {listDesigns} from '/app/store.js';
export const read=()=>JSON.parse(localStorage.getItem('fake-cloud')||'{}'),write=v=>localStorage.setItem('fake-cloud',JSON.stringify(v));
// listed: 목록 먼저를 아는 계정. 이 기기에 없는 그림은 이름표와 이름만 주고, 내용은 load 가 준다.
export function fakeSync({listed=false,delay=0}={}){
 window.pushed=[];window.loads=[];window.covers=0;window.asked=[];
 const wait=()=>delay?new Promise(ok=>setTimeout(ok,delay)):null;
 return {pull:async o=>{window.asked.push(o||null);const all=Object.values(read());
   if(!listed||!o?.listed)return {records:all,deleted:[]};
   const here=new Set((await listDesigns()).map(r=>r.id));
   return {records:all.filter(r=>here.has(r.id)),deleted:[],
    listed:all.filter(r=>!here.has(r.id)).map(r=>({id:r.id,updatedAt:r.updatedAt,name:r.name,listed:true,ratio:r.ratio,source:r.source,fileDeck:r.fileDeck}))};},
  push:async r=>{const c=read();c[r.id]=JSON.parse(JSON.stringify(r));write(c);window.pushed.push(r.id);},
  drop:async id=>{const c=read();delete c[id];write(c);},
  load:async r=>{await wait();window.loads.push(r.id);if(!r.listed)return r;const full=read()[r.id];if(!full)throw Error('gone');return full;},
  ...(listed?{cover:async r=>{window.covers++;return read()[r.id]?.slides[0]||null;}}:{})};
}
export function parts(title,n,at,deck){
 return Array.from({length:n},(_,i)=>({id:'d'+(at+i).toString(16).padStart(24,'0'),schemaVersion:1,name:n>1?title+' · '+(i+1):title,ratio:'16:9',
  ...(deck?{fileDeck:{id:deck,title,part:i,parts:n}}:{}),
  slides:[{id:'p'+(at+i).toString(16).padStart(10,'0'),bg:'paper',items:[{id:'e'+(at+i).toString(16).padStart(10,'0'),t:'text',x:50,y:50,w:60,size:6,text:title+' '+(i+1)}]}],updatedAt:1792900000000+at+i}));
}`;
const head = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><body class="mc-app"><main id="app"></main><script type="module">
import {startMinican} from '/app/app.js';import {fakeSync,parts,write} from '/cloud.js';
import {markTourSeen,NEWS_KEY} from '/app/tour.js';for(const n of ['home','editor',NEWS_KEY])markTourSeen(n);
const q=new URLSearchParams(location.search),storage=q.get('s');`;
const pages = {
  '/cloud.js': cloud,
  // 계정에 세 파트 자료 하나와 그림 하나가 올라가 있다(다른 기기에서 올린 것).
  '/seed.html': `${head}
write(Object.fromEntries([...parts('발명 수업',3,0x1000,'fdeck0001'),...parts('가을 소풍',1,0x2000)].map(r=>[r.id,r])));window.ready=true;</script>`,
  '/device.html': `${head}
await startMinican({storage,sync:fakeSync({listed:q.get('listed')==='1',delay:Number(q.get('delay')||0)})});window.ready=true;</script>`,
};

test('an account that lists first shows its drawings at once, downloads only the picked deck, and can delete a listed drawing', options, async t => {
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://x').pathname;
      if (pages[path]) { res.setHeader('Content-Type', path.endsWith('.js') ? 'text/javascript' : 'text/html'); return res.end(pages[path]); }
      const f = resolve(root, '.' + decodeURIComponent(path));
      if (!f.startsWith(root + sep)) throw Error('path');
      res.setHeader('Content-Type', ({'.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json'})[extname(f)] || 'application/octet-stream');
      res.end(await readFile(f));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  t.after(() => new Promise(done => server.close(done)));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const {chromium} = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = await chromium.launch({channel: process.env.MINICAN_BROWSER || 'msedge', headless: true});
  t.after(() => browser.close());
  const page = await (await browser.newContext({viewport: {width: 1280, height: 900}})).newPage();
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  const open = async (path) => { await page.goto(origin + path); await page.waitForFunction(() => window.ready); };
  const synced = () => page.locator('.cv-account-text').filter({hasText: '내 계정에 저장돼요'}).waitFor();
  const listed = () => page.locator('.cv-home .cv-cloud');
  const local = () => page.locator('.cv-home .cv-item:not(.cv-cloud)');
  const inCloud = () => page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('fake-cloud') || '{}')).map(r => r.name).sort());

  // 1. 새 기기: 내용을 받지 않고 계정의 두 자료를 칸으로 보여 준다(세 파트는 한 칸).
  await open('/seed.html?s=x');
  await open('/device.html?s=first-b&listed=1&delay=300');
  await synced();
  assert.deepEqual(await page.evaluate(() => window.asked.map(o => ({listed: o.listed, local: o.local.length}))), [{listed: true, local: 0}]);
  assert.deepEqual(await page.evaluate(() => window.loads), [], '목록을 보여 줄 때는 내용을 받지 않는다');
  assert.equal(await listed().count(), 2);
  assert.equal(await local().count(), 0);
  assert.equal(await page.locator('.cv-mine h2').innerText(), '내 그림 2개');
  assert.match(await page.locator('.cv-account-text').innerText(), /누르면 내려받아요/);
  const deck = listed().filter({hasText: '발명 수업'});
  assert.match(await deck.innerText(), /계정에 있어요[\s\S]*PPT[\s\S]*발명 수업[\s\S]*파트 3개[\s\S]*받아서 열기/);
  assert.doesNotMatch(await deck.innerText(), /발명 수업 · 1/);
  // 작은 그림은 계정이 주는 첫 장으로 채워진다(자료마다 한 번).
  await page.waitForFunction(() => document.querySelectorAll('.cv-home .cv-cloud .cv-thumb .fe-card').length === 2);
  assert.equal(await page.evaluate(() => window.covers), 2);
  if (process.env.LISTED_SHOT) await page.locator('.cv-mine').screenshot({path: process.env.LISTED_SHOT});   // 계정 칸의 모양을 눈으로 볼 때

  // 2. 고르면 그 자료의 파트만 받아서 연다. 받는 동안 몇 개째인지 보인다.
  await deck.locator('.cv-item-open').click();
  await page.waitForFunction(() => [...document.querySelectorAll('.cv-cloud .cv-item-open')].some(b => /받는 중 \d\/3/.test(b.textContent)));
  await page.waitForFunction(() => document.getElementById('app').dataset.view === 'edit', null, {timeout: 20000});
  assert.equal((await page.evaluate(() => window.loads)).length, 3);
  await page.locator('.cv-back').click();
  await page.waitForFunction(() => document.getElementById('app').dataset.view === 'home');
  await page.locator('.cv-home .cv-deck:not(.cv-cloud)').filter({hasText: '발명 수업'}).waitFor();
  assert.match(await page.locator('.cv-home .cv-deck:not(.cv-cloud)').innerText(), /3장[\s\S]*파트 3개/);
  assert.equal(await listed().count(), 1);
  assert.match(await listed().innerText(), /가을 소풍/);
  assert.deepEqual(await page.evaluate(() => window.pushed), [], '받은 것을 계정에 다시 올리지 않는다');

  // 3. 다시 열면 받은 자료는 이 기기에서 바로 뜨고, 받지 않은 것만 계정 칸으로 남는다.
  await open('/device.html?s=first-b&listed=1');
  await synced();
  assert.deepEqual(await page.evaluate(() => window.loads), []);
  assert.equal(await page.locator('.cv-home .cv-deck:not(.cv-cloud)').count(), 1);
  assert.equal(await listed().count(), 1);

  // 4. 계정 칸에서 지우면(두 번 누르기) 받지 않고도 계정에서 지워진다. 이 기기의 자료는 그대로다.
  const del = listed().locator('.cv-item-del');
  await del.click();
  assert.match(await del.innerText(), /한 번 더 누르면 지워져요/);
  await del.click();
  await page.waitForFunction(() => !document.querySelector('.cv-home .cv-cloud'));
  assert.deepEqual(await inCloud(), ['발명 수업 · 1', '발명 수업 · 2', '발명 수업 · 3']);
  assert.equal(await page.locator('.cv-home .cv-deck:not(.cv-cloud)').count(), 1);
  assert.doesNotMatch(await page.locator('.cv-account-text').innerText(), /누르면 내려받아요/);

  // 5. 목록 먼저를 모르는 계정은 전처럼 모두 받는다(계정 칸이 없다).
  await open('/device.html?s=first-c');
  await synced();
  assert.equal((await page.evaluate(() => window.loads)).length, 3);
  await page.locator('.cv-home .cv-deck').waitFor();
  assert.equal(await listed().count(), 0);
  assert.deepEqual(errors, []);
});
