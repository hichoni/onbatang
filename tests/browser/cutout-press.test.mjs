// 글상자의 빈 자리 밑에 보이는 그림 누르기(src/editor.js 의 itemAt). 제목의 글상자가 넓어 오려 낸 그림 위까지 뻗어 있어도,
// 보이는 그림을 누르면 그림이, 글자를 누르면 글이 골라진다. 글상자를 통째로 받친 사진 위에서는 글이 없는 쪽을 눌러도 글이 골라진다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 90000};
// 1장: 오려 낸 그림(가운데 절반만 칠해져 있다) 위로 넓은 제목. 2장: 장을 채운 사진 위의 제목. 3장: 1장과 같지만 그림을 잠갔다
const html = `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><link rel="stylesheet" href="/app/brand.css"><body class="mc-app"><main id="app"></main><script type="module">
import{startMinican}from'/app/app.js';import{newRecord}from'/app/designs.js';import*as store from'/app/store.js';import{markTourSeen,NEWS_KEY}from'/app/tour.js';
store.setStorageName('cutout-press');for(const k of ['home','editor',NEWS_KEY])markTourSeen(k);
const paint=(w,h,x,y,ww,hh)=>{const c=Object.assign(document.createElement('canvas'),{width:w,height:h}),g=c.getContext('2d');g.fillStyle='#e07a2f';g.fillRect(x,y,ww,hh);return c.toDataURL()};
const cut=paint(200,200,50,50,100,100),photo=paint(320,180,0,0,320,180),r=newRecord('16:9');r.name='누름 시험';
const title=n=>({id:'epresstitle'+n,t:'text',text:'식단 짜기',align:'l',x:45,y:30,w:80,size:9,color:'#143d27'}),carrot=n=>({id:'epresscarro'+n,t:'image',url:cut,alt:'당근',x:70,y:34,w:30,h:53.3});
r.slides=[{id:'ppressone000',bg:'#dbe6ae',items:[carrot(1),title(1)]},{id:'ppresstwo000',bg:'#dbe6ae',items:[{id:'epressphoto0',t:'image',url:photo,alt:'사진',x:50,y:50,w:100,h:100},title(2)]},{id:'ppressthree0',bg:'#dbe6ae',items:[{...carrot(3),lock:true},title(3)]}];
await store.putDesign(r);await startMinican({storage:'cutout-press'});window.ready=true;
</script></html>`;

async function open(t, context) {
  const server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      if (path === '/fixture.html') { res.setHeader('Content-Type', 'text/html; charset=utf-8'); return res.end(html); }
      const f = resolve(root, '.' + path);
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
  const page = await (await browser.newContext({...context, reducedMotion: 'reduce'})).newPage(), errors = [];
  page.setDefaultTimeout(12000);
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${server.address().port}/fixture.html`);
  await page.waitForFunction(() => window.ready);
  await page.getByRole('button', {name: '누름 시험 열기', exact: true}).click();
  await page.locator('.cv-canvas .fe-stage').waitFor();
  await page.evaluate(() => document.fonts.ready);
  // 장의 한 점(%)을 누르고, 골라진 조각의 이름을 돌려준다
  const press = async (x, y) => {
    await page.waitForTimeout(420);                     // 두 번 누르기로 이어지지 않게
    const b = await page.locator('.cv-canvas .fe-stage').boundingBox(), spot = [b.x + b.width * x / 100, b.y + b.height * y / 100];
    if (context.hasTouch) await page.touchscreen.tap(...spot); else await page.mouse.click(...spot);
    return page.evaluate(() => { const n = document.querySelector('.cv-canvas .fe-stage .fi.sel'); return n ? n.alt || n.textContent : ''; });
  };
  const turn = async n => { await page.locator(`.cv-slide[data-slide="${n}"]`).dispatchEvent('click'); await page.waitForTimeout(300); };
  return {page, errors, press, turn};
}

for (const [how, context] of [['mouse', {viewport: {width: 1280, height: 820}}], ['touch', {viewport: {width: 390, height: 780}, hasTouch: true, isMobile: true}]]) {
  test(`${how}: a cut-out seen through the empty side of a text frame can be picked, and the words still pick the text`, options, async t => {
    const {page, errors, press, turn} = await open(t, context);
    // 칠해진 곳은 가로 62.5~77.5%, 세로 21~47%. 글상자는 가로 5~85%, 세로 30% 둘레이고 글자는 왼쪽에 있다. 손가락으로 같은 것을 거듭 누르면 자르기나 글쓰기가 열리므로 번갈아 누른다
    assert.equal(await press(70, 30), '당근');
    assert.equal(await press(12, 30), '식단 짜기', '글자');
    assert.equal(await press(66, 33), '당근', '글을 고른 채 눌러도');
    assert.equal(await press(20, 85), '', '빈 곳');
    assert.equal(await press(45, 30), '식단 짜기', '글상자의 빈 자리인데 밑에 그림이 없다');
    assert.equal(await press(20, 85), '');
    assert.equal(await press(57, 30), '식단 짜기', '그림의 비치는 곳');
    if (how === 'mouse') {
      // 고른 글은 그림이 보이는 자리를 잡고 끌어도 글이 움직인다
      const b = await page.locator('.cv-canvas .fe-stage').boundingBox(), left = () => page.locator('.cv-canvas .fi-text').evaluate(n => n.style.left), was = await left();
      await page.mouse.move(b.x + b.width * .7, b.y + b.height * .3); await page.mouse.down();
      await page.mouse.move(b.x + b.width * .74, b.y + b.height * .34, {steps: 5}); await page.mouse.up();
      assert.notEqual(await left(), was);
      await page.locator('.cv-canvas .fi-text.sel').waitFor();
    }
    await turn(1);
    assert.equal(await press(70, 30), '식단 짜기', '장을 채운 사진 위의 글상자');
    assert.equal(await press(70, 80), '사진');
    await turn(2);
    assert.equal(await press(70, 30), '식단 짜기', '잠근 그림');
    assert.deepEqual(errors, []);
  });
}
