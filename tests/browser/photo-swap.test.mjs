// 사진 바꾸기(브라우저): 도구 막대의 자르기 옆에 단추가 있고, 좁은 화면에서도 막대가 넘치지 않는다.
// 배경을 오려 낸 그림 자리에 꽉 찬 사진을 넣으면 배경 제거를 권하고, 누르면 바로 배경 제거가 열린다. MINICAN_PLAYWRIGHT_PATH 가 없으면 건너뛴다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};
const shot = (page, name) => process.env.NEXT_SHOT ? page.screenshot({path: `${process.env.NEXT_SHOT}-${name}.png`}) : null;
const fixture = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><div id="app"></div><div id="toast" class="toast"></div><script type="module">
import {startMinican} from '/app/app.js';import {newRecord} from '/app/designs.js';import {putDesign,setStorageName} from '/app/store.js';import {setupApp} from '/app/setup.js';import {layoutItems,layoutList,settings} from '/src/index.js';
setStorageName('photo-swap');for(const k of ['home','editor','news-0.45'])localStorage.setItem('onbatang-tour-seen-v1:'+k,'1');
if(!sessionStorage.made){setupApp('16:9');const id='deck-meal-cover',r=newRecord('16:9');r.name='사진 바꾸기';await settings().readyLayout?.(layoutItems(id));
r.slides=[{id:'pswap0000001',bg:layoutList().find(l=>l.id===id).bg,items:layoutItems(id)}];await putDesign(r);sessionStorage.made='1';location.reload();}
else{await startMinican({storage:'photo-swap'});window.ready=true;}
</script>`;

async function setup(t, viewport) {
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname;
      if (path === '/fixture.html') { res.setHeader('Content-Type', 'text/html'); return res.end(fixture); }
      const f = resolve(root, '.' + decodeURIComponent(path));
      if (!f.startsWith(root + sep)) throw Error('path');
      res.setHeader('Content-Type', ({'.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.json': 'application/json'})[extname(f)] || 'application/octet-stream');
      res.end(await readFile(f));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  t.after(() => new Promise(done => server.close(done)));
  const {chromium} = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = await chromium.launch({channel: process.env.MINICAN_BROWSER || 'msedge', headless: true});
  t.after(() => browser.close());
  const origin = `http://127.0.0.1:${server.address().port}`, context = await browser.newContext({viewport, reducedMotion: 'reduce'});
  await context.route('**/*', route => /^https?:/.test(route.request().url()) && !route.request().url().startsWith(origin + '/') ? route.abort() : route.continue());
  const page = await context.newPage(), errors = [];
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(origin + '/fixture.html');
  await page.waitForFunction(() => window.ready).catch(e => { throw Error(`${e.message} ${errors}`); });
  await page.locator('.cv-item-open').first().click();
  const photo = page.locator('.cv-canvas .fe-stage .fi-image').first();
  await photo.waitFor();
  const at = await photo.boundingBox();
  await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
  await page.locator('.cv-properties .fe-tb.crop').waitFor({state: 'attached'});
  return {page, errors};
}
let made = 0;
// 시험용 그림: 꽉 찬 사진(jpg) 또는 가운데만 있고 둘레가 비치는 그림(png)
const picture = async (page, clear) => Buffer.from(await page.evaluate(([clear, hue]) => {
  const c = Object.assign(document.createElement('canvas'), {width: 600, height: 400}), g = c.getContext('2d');
  if (!clear) { const sky = g.createLinearGradient(0, 0, 600, 400); sky.addColorStop(0, '#8ec5ff'); sky.addColorStop(1, '#3a7d44'); g.fillStyle = sky; g.fillRect(0, 0, 600, 400); }
  g.fillStyle = `hsl(${hue} 70% 50%)`; g.beginPath(); g.arc(300, 200, 120, 0, 7); g.fill();
  return c.toDataURL(clear ? 'image/png' : 'image/jpeg').split(',')[1];
}, [clear, made += 40]), 'base64');
const PICTURE = '.cv-canvas .fe-stage :is(img.fi-image, .fi-image img)';
const swapTo = async (page, clear) => {
  const buffer = await picture(page, clear), was = await page.locator(PICTURE).first().getAttribute('src');
  const wait = page.waitForEvent('filechooser');
  await page.locator('.cv-properties .fe-tb.swap').click();
  await (await wait).setFiles({name: clear ? 'cut.png' : 'photo.jpg', mimeType: clear ? 'image/png' : 'image/jpeg', buffer});
  await page.waitForFunction(([css, was]) => document.querySelector(css).getAttribute('src') !== was, [PICTURE, was]);
};
const advice = page => page.locator('.cv-properties .fe-cut-ask');

test('도구 막대의 자르기 옆에서 사진을 바꾸고, 오려 낸 그림 자리에 꽉 찬 사진을 넣으면 배경 제거를 권한다', options, async t => {
  const {page, errors} = await setup(t, {width: 1280, height: 820});
  const names = await page.locator('.cv-properties .fe-bar .fe-tb').evaluateAll(list => list.map(b => b.getAttribute('aria-label')));
  assert.equal(names[names.indexOf('이미지 자르기') + 1], '사진 바꾸기');
  await swapTo(page, false);
  await advice(page).waitFor();
  await shot(page, 'photo-advice');
  // 고른 사진을 많이 가리지 않는다
  const [note, piece] = [await page.locator('.cv-properties .fe-pop').boundingBox(), await page.locator('.cv-canvas .fi-image').first().boundingBox()];
  const over = Math.max(0, Math.min(note.x + note.width, piece.x + piece.width) - Math.max(note.x, piece.x)) * Math.max(0, Math.min(note.y + note.height, piece.y + piece.height) - Math.max(note.y, piece.y));
  assert.ok(over < piece.width * piece.height * .3, `the advice covers ${over / piece.width / piece.height}`);
  await advice(page).getByRole('button', {name: '배경 제거', exact: true}).click();
  await page.locator('.cv-properties .fe-cut').waitFor();
  assert.equal(await advice(page).count(), 0);
  await page.locator('.cv-properties .fe-cut').getByRole('button', {name: '취소'}).click();
  // 이제 꽉 찬 사진 자리라 다시 권하지 않는다
  await swapTo(page, false);
  await page.waitForTimeout(400);
  assert.equal(await advice(page).count(), 0);
  // 실행 취소로 오려 낸 그림으로 돌아가, 비치는 그림을 넣으면 권하지 않는다
  await page.keyboard.press('Control+z'); await page.keyboard.press('Control+z');
  const at = await page.locator('.cv-canvas .fi-image').first().boundingBox();
  await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
  await swapTo(page, true);
  await page.waitForTimeout(400);
  assert.equal(await advice(page).count(), 0);
  // 권하는 말은 그냥 닫을 수 있다
  await page.keyboard.press('Control+z');
  await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
  await swapTo(page, false);
  await advice(page).getByRole('button', {name: '그대로 쓰기'}).click();
  assert.equal(await advice(page).count(), 0);
  assert.deepEqual(errors, []);
});

test('좁은 화면에서도 사진 도구 막대가 화면을 넘치지 않는다', options, async t => {
  const {page, errors} = await setup(t, {width: 390, height: 780});
  const wide = () => page.evaluate(() => ({page: document.documentElement.scrollWidth, out: [...document.querySelectorAll('.cv-properties .fe-bar .fe-tb')].filter(b => { const r = b.getBoundingClientRect(); return r.width && getComputedStyle(b).visibility === 'visible' && (r.right > innerWidth + 1 || r.left < -1); }).map(b => b.getAttribute('aria-label'))}));
  // 속성이 접혀 있으면 알림으로 알려 준다
  const photo = await page.locator('.cv-canvas .fi-image').first().boundingBox();
  const wait = page.waitForEvent('filechooser');
  await page.mouse.click(photo.x + photo.width * .6, photo.y + photo.height * .6, {button: 'right'});
  await page.getByRole('menuitem', {name: '사진 바꾸기', exact: true}).click();
  await (await wait).setFiles({name: 'photo.jpg', mimeType: 'image/jpeg', buffer: await picture(page, false)});
  await page.waitForFunction(() => /속성을 누르면/.test(document.querySelector('#toast').textContent));
  await page.keyboard.press('Control+z');
  await page.mouse.click(photo.x + photo.width * .6, photo.y + photo.height * .6);
  await page.locator('.cv-properties-toggle').click();
  await page.locator('.cv-properties .fe-tb.swap').waitFor();
  assert.deepEqual(await wide(), {page: 390, out: []});
  await shot(page, 'photo-narrow');
  await swapTo(page, false);
  await advice(page).waitFor();
  await shot(page, 'photo-narrow-advice');
  assert.deepEqual(await wide(), {page: 390, out: []});
  const box = await advice(page).getByRole('button', {name: '배경 제거', exact: true}).boundingBox();
  assert.ok(box.x >= 0 && box.x + box.width <= 390 && box.y + box.height <= 780, JSON.stringify(box));
  assert.deepEqual(errors, []);
});
