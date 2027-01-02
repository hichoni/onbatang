// QR 코드 한 바퀴(브라우저): 꾸미기 칸 → 주소를 붙이면 바로 보임 → Enter 로 넣기 → 두 번 눌러 고치기 → 되돌리기 → 다시 열어도 주소가 남음.
// 그린 그림의 칸이 만든 칸과 같은지, 크기를 바꿔도 정사각형인지, 틀을 바꿔도 제자리인지, 좁은 화면에서 넘치지 않는지도 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep} from 'node:path';
import {openTool} from './open-tool.mjs';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 180000};
const html = `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><link rel="stylesheet" href="/app/brand.css"><body class="onbatang"><div id="app"></div><script type="module">
import {startMinican} from '/app/app.js';import {newRecord} from '/app/designs.js';import {putDesign,getDesign,setStorageName} from '/app/store.js';import {markTourSeen,NEWS_KEY} from '/app/tour.js';
for(const n of ['home','editor',NEWS_KEY])markTourSeen(n);setStorageName('qr-fixture');
const c=document.createElement('canvas');c.width=40;c.height=30;const g=c.getContext('2d');g.fillStyle='#1c7ed6';g.fillRect(0,0,40,30);
if(!localStorage.getItem('qr-seed')){const seed=newRecord('16:9');seed.name='QR 검수';seed.slides=[{id:'pqrcode0001',bg:'#ffffff',items:[
 {id:'etexta0001',t:'text',text:'학부모 공개 수업 안내',x:35,y:20,w:50,size:5,color:'#1d2433'},
 {id:'ephoto0001',t:'image',url:c.toDataURL('image/png'),x:30,y:60,w:30,h:40,mask:'circle'}]}];await putDesign(seed);localStorage.setItem('qr-seed',seed.id);}
window.saved=()=>getDesign(localStorage.getItem('qr-seed'));
// 저장된 그림의 칸을 만든 칸과 견준다(칸의 가운데 점과 둘레 여백).
window.sameCells=async(url,text,color)=>{const {qrCells}=await import('/src/qr.js'),i=new Image();i.src=url;await i.decode();const k=document.createElement('canvas');k.width=i.naturalWidth;k.height=i.naturalHeight;const q=k.getContext('2d');q.drawImage(i,0,0);
 const {n,dark}=qrCells(text),px=k.width/(n+8),hex=(x,y)=>'#'+[...q.getImageData(x,y,1,1).data].slice(0,3).map(v=>v.toString(16).padStart(2,'0')).join('');let same=Number.isInteger(px)&&k.width===k.height&&k.width<=800;
 for(let r=-4;r<n+4;r++)for(let c=-4;c<n+4;c++)if(hex((c+4.5)*px,(r+4.5)*px)!==(r>=0&&c>=0&&r<n&&c<n&&dark(r,c)?color:'#ffffff'))same=false;return same;};
await startMinican({storage:'qr-fixture'});window.ready=true;
</script></html>`;

// 저장한 것을 되풀이해 묻는다(page.waitForFunction 은 비동기 조건을 기다리지 않는다).
async function until(page, check, arg) {
  for (const end = Date.now() + 15000; ; await new Promise(done => setTimeout(done, 100))) {
    if (await page.evaluate(check, arg)) return;
    assert.ok(Date.now() < end, String(check));
  }
}
// 글꼴과 모양이 늦게 오면 장이 움직인다: 자리가 멈춘 뒤에 누른다.
async function steady(page) {
  for (let was = '', same = 0; same < 4; await page.waitForTimeout(100)) { const now = JSON.stringify(await page.locator('.cv-canvas .fe-stage').boundingBox()); same = now === was ? same + 1 : 0; was = now; }
}
async function setup(t, more = {}) {
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://x').pathname;
      if (path === '/t.html') { res.setHeader('Content-Type', 'text/html'); return res.end(html); }
      const f = resolve(root, '.' + decodeURIComponent(path));
      if (!f.startsWith(root + sep)) throw Error('path');
      res.setHeader('Content-Type', ({'.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.webp': 'image/webp'})[extname(f)] || 'application/octet-stream');
      res.end(await readFile(f));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const pw = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = process.env.MINICAN_BROWSER === 'webkit' ? await pw.webkit.launch() : await pw.chromium.launch({channel: process.env.MINICAN_BROWSER || 'msedge', headless: true});
  t.after(async () => { await browser.close(); server.closeAllConnections(); await new Promise(done => server.close(done)); });
  const origin = `http://127.0.0.1:${server.address().port}`, external = [], errors = [], asked = [];
  const context = await browser.newContext({viewport: {width: 1280, height: 860}, reducedMotion: 'reduce', ...more});
  await context.route('**/*', route => /^https?:/.test(route.request().url()) && !route.request().url().startsWith(origin + '/') ? (external.push(route.request().url()), route.abort()) : (asked.push(route.request().url()), route.continue()));
  const page = await context.newPage();
  page.setDefaultTimeout(20000); page.on('pageerror', e => errors.push(e.message));
  const go = async () => { await page.goto(origin + '/t.html'); await page.waitForFunction(() => window.ready); await page.locator('.cv-item .cv-thumb').first().click(); await page.locator('.cv-canvas .fe-stage').waitFor(); await steady(page); };
  await go();
  return {page, go, external, errors, asked};
}
const items = page => page.evaluate(async () => (await window.saved()).slides[0].items);
const codes = async page => (await items(page)).filter(it => it.qr);
const card = page => page.locator('.cv-canvas .fe-card .fi');
const center = async loc => { const b = await loc.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
async function openDialog(page, gesture = 'click') {
  await openTool(page, 'element', gesture);
  const kinds = page.locator('.fe-shelf-select');
  if (await kinds.count()) await kinds.selectOption({label: 'QR 코드'});
  await page.locator('[data-add-qr]')[gesture]();
  const dialog = page.locator('.fe-qr-dlg'); await dialog.waitFor();
  return dialog;
}
const square = (it, aspect = 16 / 9) => assert.ok(Math.abs(it.w * aspect / it.h - 1) < 0.015, `정사각형: ${it.w} × ${it.h}`);

test('주소를 붙여 넣고, 두 번 눌러 고치고, 되돌리고, 다시 열어도 주소가 남는다', options, async t => {
  const {page, go, external, errors, asked} = await setup(t);
  assert.ok(!asked.some(url => /\/src\/(?:qr|vendor\/)/.test(url)), 'QR 을 만드는 코드는 창을 처음 열 때 받는다');
  const dialog = await openDialog(page), address = dialog.locator('[data-qr-text]'), apply = dialog.locator('[data-qr-apply]');
  assert.equal(await apply.isDisabled(), true, '빈 주소로는 넣지 못한다');
  await address.fill('example.com/survey/2027');
  await dialog.locator('.fe-qr-preview img').waitFor();
  await dialog.getByText('앞에 https:// 를 붙여 담아요', {exact: false}).waitFor();
  assert.equal(await dialog.locator('.fe-qr-warns p').count(), 0);
  await address.press('Enter');
  await dialog.waitFor({state: 'detached'});
  await until(page, async () => (await window.saved()).slides[0].items.length === 3);
  const [first] = await codes(page);
  assert.deepEqual([first.t, first.qr, first.qc, first.alt, first.mask, first.h], ['image', 'https://example.com/survey/2027', '#111111', 'QR 코드: https://example.com/survey/2027', 'none', 24]);
  square(first);
  assert.ok(first.x + first.w / 2 < 100 && first.x > 80 && first.y + first.h / 2 < 100 && first.y > 75, '장의 오른쪽 아래');
  assert.equal(await page.evaluate(([url, text]) => window.sameCells(url, text, '#111111'), [first.url, first.qr]), true, '그림의 칸이 만든 칸과 같다');
  // 도구 막대: 읽히지 않게 만드는 것은 없고 QR 고치기가 있다
  const bar = page.locator('.fe-tools');
  await bar.getByRole('button', {name: 'QR 고치기', exact: true}).waitFor();
  for (const name of ['이미지 자르기', '사진 바꾸기', '배경 제거', '모양', '뒤집기', '배경으로 깔기']) assert.equal(await bar.getByRole('button', {name, exact: true}).count(), 0, name);
  // 오른쪽 메뉴도 같다
  await page.mouse.click(...await center(card(page).nth(2)), {button: 'right'});
  await page.locator('.fe-menu').waitFor();
  const menu = await page.locator('.fe-menu .fe-mi-name').allTextContents();
  assert.ok(menu.includes('QR 고치기'), menu.join());
  for (const name of ['자르기', '사진 바꾸기', '클립보드 그림으로 바꾸기', '바탕으로 깔기', '좌우 뒤집기']) assert.ok(!menu.includes(name), name);
  await page.keyboard.press('Escape');
  // 두 번 누르면 주소가 든 창이 열린다. 고치면 자리와 크기는 그대로이고 그림만 바뀐다
  await page.mouse.dblclick(...await center(card(page).nth(2)));
  await dialog.waitFor();
  assert.equal(await address.inputValue(), 'https://example.com/survey/2027');
  await address.fill('https://example.com/map');
  await dialog.locator('[data-qr-color="#1d3a8a"]').click();
  assert.equal(await dialog.locator('[data-qr-color="#1d3a8a"]').getAttribute('aria-pressed'), 'true');
  await apply.click();
  await dialog.waitFor({state: 'detached'});
  await until(page, async () => (await window.saved()).slides[0].items[2]?.qr === 'https://example.com/map');
  const [edited] = await codes(page);
  assert.deepEqual([edited.qc, edited.alt, edited.x, edited.y, edited.w, edited.h, edited.id], ['#1d3a8a', 'QR 코드: https://example.com/map', first.x, first.y, first.w, first.h, first.id]);
  assert.equal(await page.evaluate(([url, text]) => window.sameCells(url, text, '#1d3a8a'), [edited.url, edited.qr]), true);
  // 한 번에 되돌리고 다시 한다
  await page.keyboard.press('Control+z');
  await until(page, async () => (await window.saved()).slides[0].items[2]?.qr === 'https://example.com/survey/2027');
  await page.keyboard.press('Control+y');
  await until(page, async () => (await window.saved()).slides[0].items[2]?.qr === 'https://example.com/map');
  // Enter 로 열고 Esc 로 닫으면 그대로다
  await page.mouse.click(...await center(card(page).nth(2)));
  await page.keyboard.press('Enter');
  await dialog.waitFor();
  await address.fill('https://example.com/other');
  await page.keyboard.press('Escape');
  await dialog.waitFor({state: 'detached'});
  // 모서리를 비스듬히 끌어도 정사각형이다
  const [x, y] = await center(page.locator('.fe-sel [data-h="scale"][data-corner="nw"]'));
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 120, y - 30, {steps: 6}); await page.mouse.up();
  await until(page, async (w) => (await window.saved()).slides[0].items[2].w > w + 1, edited.w);
  const [bigger] = await codes(page);
  square(bigger); assert.equal(bigger.qr, 'https://example.com/map');
  // 다시 열어도 주소와 색이 남고, 올린 파일 목록에는 사진만 있다
  await go();
  await page.mouse.dblclick(...await center(card(page).nth(2)));
  await dialog.waitFor();
  assert.equal(await address.inputValue(), 'https://example.com/map');
  assert.equal(await dialog.locator('[data-qr-color="#1d3a8a"]').getAttribute('aria-pressed'), 'true');
  await dialog.getByRole('button', {name: '닫기', exact: true}).click();
  const record = await page.evaluate(() => window.saved()), photo = record.slides[0].items[1];
  assert.deepEqual(record.uploads, [photo.url]);
  await openTool(page, 'upload');
  await page.locator('.fe-files-count').waitFor();
  assert.equal(await page.locator('.fe-files-count').textContent(), '1/20');
  assert.deepEqual(external, []); assert.deepEqual(errors, []);
});

test('둘째 QR 은 나란히 놓이고, 글과 틀과 스타일을 바꿔도 QR 은 그대로다', options, async t => {
  const {page, errors} = await setup(t);
  // 글을 고르고 고치는 중에 만들어도 그 글은 그대로다
  await page.mouse.dblclick(...await center(card(page).nth(0)));
  await page.keyboard.press('Control+a');
  for (const [n, text] of [[3, 'https://example.com/one'], [4, 'https://example.com/two']]) {
    const dialog = await openDialog(page);
    await dialog.locator('[data-qr-text]').fill(text);
    await dialog.locator('[data-qr-apply]').click();
    await dialog.waitFor({state: 'detached'});
    await until(page, async n => (await window.saved()).slides[0].items.length === n, n);
  }
  const all = await items(page), [one, two] = all.filter(it => it.qr);
  assert.equal(all[0].text, '학부모 공개 수업 안내');
  assert.ok(one.x - two.x > one.w && one.y === two.y, `겹치지 않는다: ${one.x} ${two.x}`);
  // 동그란 사진의 스타일을 입혀도 QR 은 네모 그대로다
  await page.mouse.click(...await center(card(page).nth(1)), {button: 'right'});
  await page.locator('.fe-menu .fe-mi').filter({hasText: '스타일 복사'}).click();
  await page.mouse.click(...await center(card(page).nth(2)), {button: 'right'});
  await page.locator('.fe-menu .fe-mi').filter({hasText: '스타일 붙여넣기'}).click();
  await page.waitForTimeout(300);
  assert.equal((await codes(page))[0].mask, 'none');
  // 사진 자리가 있는 틀로 바꾸면 사진은 그 자리로 들어가고 QR 은 제자리에 남는다
  await openTool(page, 'layout');
  const tile = page.locator('.fe-layout[data-layout="studio-paper-fridays"]');
  for (const fold of await page.locator('.fe-layoutset:not([open]) > summary').all()) if (!await tile.isVisible()) await fold.click();
  await tile.scrollIntoViewIfNeeded(); await tile.click(); await tile.click();
  await until(page, async url => (await window.saved()).slides[0].items.some(it => it.url === url && it.w !== 30), all[1].url);      // 사진은 틀의 사진 자리로
  const after = await items(page), kept = after.filter(it => it.qr);
  assert.deepEqual(kept.map(({qr, x, y, w, h, mask, crop}) => ({qr, x, y, w, h, mask, crop})), [one, two].map(({qr, x, y, w, h}) => ({qr, x, y, w, h, mask: 'none', crop: undefined})));
  assert.deepEqual(after.slice(-2).map(it => it.qr), [one.qr, two.qr], '틀의 그림 위에 보인다');
  assert.deepEqual(errors, []);
});

test('좁은 화면: 창이 넘치지 않고, 옅은 색과 긴 주소와 7일 링크를 알린다', options, async t => {
  const {page, errors} = await setup(t, {viewport: {width: 390, height: 780}, hasTouch: true});
  const dialog = await openDialog(page, 'tap'), warns = dialog.locator('.fe-qr-warns p');
  await dialog.locator('[data-qr-text]').fill('https://example.com/c/0123456789ab?' + 'id=abcdef&'.repeat(28));
  await dialog.locator('[data-qr-own]').evaluate(n => { n.value = '#ffb020'; n.dispatchEvent(new Event('input', {bubbles: true})); });
  assert.deepEqual((await warns.allTextContents()).map(s => s.slice(0, 7)), ['색이 옅어 읽', '주소가 길어 ', '7일 링크는 ']);
  assert.match(await warns.last().textContent(), /오래 쓸 안내문에는 끄기 전까지 열리는 주소를 넣어 주세요/);
  assert.match(await dialog.locator('.fe-qr-side > .fe-note').last().textContent(), /^인쇄할 때 한 변이/);
  const fits = () => dialog.evaluate(d => { const main = d.querySelector('.fe-qr-main'), b = d.getBoundingClientRect(), go = d.querySelector('[data-qr-apply]').getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && go.bottom <= innerHeight && main.scrollWidth <= main.clientWidth && document.documentElement.scrollWidth <= innerWidth; });
  assert.equal(await fits(), true);
  await dialog.locator('[data-qr-text]').fill('5학년 2반 준비물: 색연필, 가위');
  await dialog.locator('[data-qr-color="#0b5d3b"]').tap();
  assert.equal(await warns.count(), 0);
  await dialog.getByText('글을 그대로 담아요', {exact: false}).waitFor();
  await dialog.locator('[data-qr-text]').fill('https://example.com/' + 'x'.repeat(600));
  await dialog.getByText('너무 길어서 담을 수 없어요', {exact: false}).waitFor();
  assert.equal(await dialog.locator('[data-qr-apply]').isDisabled(), true);
  assert.equal(await fits(), true);
  await dialog.locator('[data-qr-text]').fill('5학년 2반 준비물: 색연필, 가위');
  await dialog.locator('[data-qr-apply]').tap();
  await dialog.waitFor({state: 'detached'});
  await until(page, async () => (await window.saved()).slides[0].items.at(-1).qr === '5학년 2반 준비물: 색연필, 가위');
  const [it] = await codes(page);
  square(it); assert.equal(it.qc, '#0b5d3b');
  assert.deepEqual(errors, []);
});
