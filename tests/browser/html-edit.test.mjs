// HTML 고치기(시험판, 브라우저): HTML 발표를 따로 여는 모드에서 고르고 · 옮기고 · 글과 색을 바꾸고 · 저장한 HTML 이 혼자서도 그 모습인지 본다.
// 스크립트가 만드는 장(원본에 글이 없음)과 줄여 그린 무대(transform scale)도 함께 본다. MINICAN_PLAYWRIGHT_PATH 가 없으면 건너뛴다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};
const deck = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>시험 발표</title><style>
:root{--main:#123456;--bg:#fafafa}body{margin:0;background:var(--bg)}#stage{position:absolute;left:0;top:0;width:1000px;height:560px;transform:scale(1.5);transform-origin:0 0}
h1{position:absolute;left:100px;top:80px;margin:0;color:var(--main);font-size:60px;pointer-events:none}#box{position:absolute;left:100px;top:300px;width:200px;height:100px;background:#e33}
#made{position:absolute;left:500px;top:300px;width:400px}#made p{margin:0;font-size:40px}</style></head>
<body><div id="stage"><h1 id="title">처음 제목</h1><div id="box"></div><div id="made"></div></div>
<script>window.clicks=0;document.addEventListener('click',()=>window.clicks++);
const pages=['첫째 장','둘째 장'];let at=0;const draw=()=>{document.getElementById('made').innerHTML='<p>'+pages[at]+'</p>';dispatchEvent(new Event('onbatang:change'))};
window.onbatangPresentation={getState:()=>({index:at,total:2,title:pages[at],notes:'',cues:[]}),go:i=>{at=i;draw()}};draw();</script></body></html>`;
const fixture = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><link rel="stylesheet" href="/app/brand.css"><body class="mc-app"><main id="app"></main><script type="module">
import {startMinican} from '/app/app.js';import {setStorageName,listDesigns} from '/app/store.js';
setStorageName('html-edit');try{for(const k of ['onbatang-tour-seen-v1:home','onbatang-tour-seen-v1:editor','onbatang-tour-seen-v1:news-0.45'])localStorage.setItem(k,'1');}catch{}
window.records=listDesigns;await startMinican({storage:'html-edit'});window.ready=true;</script>`;

async function setup(t, viewport = {width: 1440, height: 860}) {
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname;
      if (path === '/fixture.html') { res.setHeader('Content-Type', 'text/html'); return res.end(fixture); }
      const f = resolve(root, '.' + decodeURIComponent(path));
      if (!f.startsWith(root + sep)) throw Error('path');
      res.setHeader('Content-Type', ({'.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png'})[extname(f)] || 'application/octet-stream');
      res.end(await readFile(f));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  t.after(() => new Promise(done => server.close(done)));
  const {chromium} = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = await chromium.launch(process.env.MINICAN_CHROMIUM ? {executablePath: process.env.MINICAN_CHROMIUM, headless: true} : {channel: process.env.MINICAN_BROWSER || 'msedge', headless: true});
  t.after(() => browser.close());
  const context = await browser.newContext({viewport}), page = await context.newPage(), errors = [];
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${server.address().port}/fixture.html`);
  await page.waitForFunction(() => window.ready);
  await page.locator('[data-html-edit-input]').setInputFiles({name: '시험 발표.html', mimeType: 'text/html', buffer: Buffer.from(deck)});
  await page.locator('.cv-hx').waitFor();
  await page.locator('.cv-hx-wait').waitFor({state: 'hidden'});
  const doc = page.frames().find(f => f !== page.mainFrame());
  const at = async (selector, frame = doc) => { const b = await page.locator('.cv-hx-frame').boundingBox(), k = b.width / 1920, r = await frame.evaluate(s => { const v = document.querySelector(s).getBoundingClientRect(); return {x: v.left, y: v.top, w: v.width, h: v.height}; }, selector); return {x: b.x + r.x * k, y: b.y + r.y * k, w: r.w * k, h: r.h * k, k}; };
  const press = async selector => { const r = await at(selector); await page.mouse.click(r.x + r.w / 2, r.y + r.h / 2); await page.waitForTimeout(60); };
  return {page, doc, at, press, errors, context};
}
const alone = async (context, html) => { const page = await context.newPage(); await page.setViewportSize({width: 1920, height: 1080}); await page.setContent(html); await page.waitForTimeout(150); return page; };
const stored = page => page.evaluate(async () => (await window.records()).map(r => r.slides[0].web.html));

test('글을 고치고, 끌어 옮기고, 색을 바꾸고, 저장한 HTML 이 혼자서도 같은 모습이다', options, async t => {
  const {page, doc, at, press, errors, context} = await setup(t);
  // 두 번 눌러 글 고치기(발표에서 누를 수 없게 해 둔 제목)
  const title = await at('#title');
  await page.mouse.dblclick(title.x + title.w / 2, title.y + title.h / 2);
  await page.keyboard.type('바꾼 제목'); await page.keyboard.press('Escape');
  assert.equal(await doc.locator('#title').textContent(), '바꾼 제목');
  await page.locator('.cv-hx-panel input[aria-label="크기"]').fill('80'); await page.keyboard.press('Tab');
  await page.waitForFunction(() => true); await page.waitForTimeout(80);
  assert.equal(await doc.locator('#title').evaluate(n => getComputedStyle(n).fontSize), '80px');
  // 줄여 그린 무대 안에서도 끈 만큼 손끝을 따라간다
  const before = await at('#box');
  await page.mouse.move(before.x + 20, before.y + 20); await page.mouse.down(); await page.mouse.move(before.x + 60, before.y + 30); await page.mouse.move(before.x + 107, before.y + 53, {steps: 4}); await page.mouse.up(); await page.waitForTimeout(80);
  const after = await at('#box');
  assert.ok(Math.abs(after.x - before.x - 87) < 4 && Math.abs(after.y - before.y - 33) < 4, JSON.stringify({before, after}));
  // 모서리를 끌면 맞은편이 그 자리에 있다
  await page.mouse.move(after.x + after.w, after.y + after.h); await page.mouse.down(); await page.mouse.move(after.x + after.w * 1.5, after.y + after.h * 1.5, {steps: 4}); await page.mouse.up(); await page.waitForTimeout(80);
  const big = await at('#box');
  assert.ok(Math.abs(big.w / after.w - 1.5) < 0.06, `${big.w / after.w}`); assert.ok(Math.abs(big.x - after.x) < 2 && Math.abs(big.y - after.y) < 2);
  assert.equal(await doc.evaluate(() => window.clicks), 0, '고치는 동안에는 발표의 누르기가 돌지 않는다');
  await page.getByRole('button', {name: '저장', exact: true}).click(); await page.waitForTimeout(400);
  const [html] = await stored(page), shown = await alone(context, html);
  assert.equal(await shown.locator('#title').textContent(), '바꾼 제목');
  assert.equal(await shown.locator('#title').evaluate(n => getComputedStyle(n).fontSize), '80px');
  const box = await shown.locator('#box').boundingBox(); assert.ok(Math.abs(box.x - (big.x - (await page.locator('.cv-hx-frame').boundingBox()).x) / big.k) < 4);
  await shown.locator('#made').click(); assert.equal(await shown.evaluate(() => window.clicks), 1, '저장한 발표는 원래대로 움직인다');
  assert.ok(!/onba-edit-ui|contenteditable/.test(html.replace(/<script id="onba-html-edits-player">[\s\S]*?<\/script>/, '')));
  assert.deepEqual(errors, []);
});

test('스크립트가 만든 장도 고쳐지고, 그 장에서만 보이며, 다시 열어 이어 고친다', options, async t => {
  const {page, doc, at, press, context} = await setup(t);
  assert.equal((await page.locator('.cv-hx-page').textContent()), '1 / 2');
  const p = await at('#made p');
  await page.mouse.dblclick(p.x + 30, p.y + p.h / 2); await page.keyboard.type('새 첫 장'); await page.keyboard.press('Escape');
  await page.getByRole('button', {name: '글 넣기'}).click(); await page.waitForTimeout(120);
  assert.equal(await doc.locator('[data-oe^="n"]').count(), 1);
  await page.getByRole('button', {name: '다음 장'}).click(); await page.waitForTimeout(150);
  assert.equal(await doc.locator('#made p').textContent(), '둘째 장'); assert.equal(await doc.locator('[data-oe^="n"]').count(), 0, '넣은 글은 넣은 장에만 있다');
  await page.getByRole('button', {name: '이전 장'}).click(); await page.waitForTimeout(150);
  assert.equal(await doc.locator('#made p').textContent(), '새 첫 장'); assert.equal(await doc.locator('[data-oe^="n"]').count(), 1);
  // 문서 전체의 색
  await page.mouse.click(5, 850); const main = page.locator('[aria-label="전체 색 main"]');
  await doc.evaluate(() => 0); if (!await main.count()) { await page.locator('.cv-hx-frame').click({position: {x: 1000, y: 20}}); }
  await main.fill('#00aa55'); await page.waitForTimeout(100);
  assert.equal(await doc.locator('#title').evaluate(n => getComputedStyle(n).color), 'rgb(0, 170, 85)');
  await page.getByRole('button', {name: '저장', exact: true}).click(); await page.waitForTimeout(400);
  const [html] = await stored(page), shown = await alone(context, html);
  assert.equal(await shown.locator('#made p').textContent(), '새 첫 장');
  await shown.evaluate(() => window.onbatangPresentation.go(1)); await shown.waitForTimeout(80);
  assert.equal(await shown.locator('#made p').textContent(), '둘째 장'); assert.equal(await shown.locator('[data-oe^="n"]').count(), 0);
  // 다시 열면 고친 곳이 남아 있고, 모두 되돌리면 처음 모습이다
  await page.getByRole('button', {name: '나가기'}).click(); await page.locator('.cv-hx').waitFor({state: 'detached'});
  await page.locator('[data-html-edit-input]').setInputFiles({name: '다시.html', mimeType: 'text/html', buffer: Buffer.from(html)});
  await page.locator('.cv-hx-wait').waitFor({state: 'hidden'});
  assert.equal(await page.locator('.cv-hx-list li').count(), 3);
  for (let i = 0; i < 3; i++) await page.locator('.cv-hx-list .btn').first().click();
  const again = page.frames().find(f => f !== page.mainFrame());
  await page.waitForTimeout(100); assert.equal(await again.locator('#made p').textContent(), '첫째 장'); assert.equal(await again.locator('#title').evaluate(n => getComputedStyle(n).color), 'rgb(18, 52, 86)');
});

test('지우기 · 복제 · 실행 취소와 눌러 보기', options, async t => {
  const {page, doc, at, press} = await setup(t);
  await press('#box'); await page.keyboard.press('Delete'); await page.waitForTimeout(80);
  assert.equal(await doc.locator('#box').isVisible(), false);
  await page.keyboard.press('Control+z'); await page.waitForTimeout(80); assert.equal(await doc.locator('#box').isVisible(), true);
  await press('#box'); await page.keyboard.press('Control+d'); await page.waitForTimeout(100);
  assert.equal(await doc.locator('#stage > [data-oe^="n"]').count(), 1);
  await page.getByRole('button', {name: '눌러 보기'}).click(); await page.waitForTimeout(60); await press('#box');
  assert.equal(await doc.evaluate(() => window.clicks), 1);
  page.once('dialog', d => d.accept()); await page.getByRole('button', {name: '나가기'}).click(); await page.locator('.cv-hx').waitFor({state: 'detached'});
  assert.equal((await stored(page)).length, 0, '저장하지 않고 나가면 내 그림에 남지 않는다');
});
