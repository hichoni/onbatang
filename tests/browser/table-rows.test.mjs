// 표에 줄을 더할 때(브라우저): 장을 넘치면 글자와 줄 높이가 함께 줄어 장 안에 들고, 줄을 지우면 처음 크기까지 다시 커진다.
// 읽기 어려울 만큼 작아지기 전에 멈추고 알려 준다. 사람이 글자 크기를 바꾸면 그 크기를 따른다. MINICAN_PLAYWRIGHT_PATH 가 없으면 건너뛴다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep} from 'node:path';
import {openTool} from './open-tool.mjs';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};
const shot = (page, name) => process.env.NEXT_SHOT ? page.screenshot({path: `${process.env.NEXT_SHOT}-${name}.png`}) : null;
const types = {'.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2'};

async function setup(t, viewport = {width: 1280, height: 820}) {
  const server = createServer(async (req, res) => {
    try {
      let path = new URL(req.url, 'http://localhost').pathname;
      if (path.endsWith('/')) path += 'index.html';
      const f = resolve(root, '.' + decodeURIComponent(path));
      if (!f.startsWith(root + sep)) throw Error('path');
      res.setHeader('Content-Type', types[extname(f)] || 'application/octet-stream');
      res.end(await readFile(f));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  t.after(() => new Promise(done => server.close(done)));
  const {chromium} = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = await chromium.launch({channel: process.env.MINICAN_BROWSER || 'msedge', headless: true});
  t.after(() => browser.close());
  const origin = `http://127.0.0.1:${server.address().port}`, context = await browser.newContext({viewport, reducedMotion: 'reduce'});
  await context.addInitScript(() => { try { for (const k of ['editor', 'home', 'news-0.45']) localStorage.setItem('onbatang-tour-seen-v1:' + k, '1'); } catch { /* 처음 여는 빈 화면 */ } });
  await context.route('**/*', route => (route.request().url().startsWith(origin + '/') ? route.continue() : route.abort()));
  const page = await context.newPage(), errors = [];
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(origin + '/app/');
  await page.locator('.cv-hero .cv-new-btn').click();
  await openTool(page, 'element');
  await page.getByLabel('꾸미기 종류').selectOption('표');
  await page.locator('[data-add-table="4x3"]').click();
  return {page, errors};
}
// 표의 줄 수, 글자 크기(장 너비의 %), 줄마다의 높이(장 높이의 %), 위아래 끝(%)
const look = page => page.evaluate(() => {
  const stage = document.querySelector('.cv-canvas .fe-stage').getBoundingClientRect(), node = [...document.querySelectorAll('.cv-canvas .fi-table')].pop(), box = node.firstElementChild.getBoundingClientRect();
  const pct = v => v / stage.height * 100;
  return {rows: node.querySelectorAll('tr').length, size: parseFloat(getComputedStyle(node.querySelector('td, th')).fontSize) / stage.width * 100, top: pct(box.top - stage.top), bottom: pct(box.bottom - stage.top),
    tall: [...node.querySelectorAll('tr')].map(r => pct(r.getBoundingClientRect().height))};
});
const near = (a, b, by, message) => assert.ok(Math.abs(a - b) <= by, `${message}: ${a} / ${b}`);
const note = page => page.evaluate(() => { const box = document.querySelector('#toast'); return box?.classList.contains('show') ? box.textContent : ''; });
const add = async (page, n = 1) => { for (let i = 0; i < n; i++) await page.locator('.cv-canvas .fe-tbar [data-table-quick="row"]').click(); };
const menu = async (page, name) => { await page.locator('.cv-canvas .fe-tbar [data-table-quick="more"]').click(); await page.getByRole('menuitem', {name, exact: true}).click(); };

test('줄을 더해 장을 넘치면 글자와 줄 높이가 함께 줄고, 지우면 처음 크기로 돌아온다', options, async t => {
  const {page, errors} = await setup(t);
  await page.keyboard.type('요일');
  const was = await look(page);
  // 자리가 남아 있는 동안에는 아무것도 줄지 않는다
  await add(page);
  const roomy = await look(page);
  near(roomy.size, was.size, .001, 'no shrinking while there is room');
  near(roomy.tall[0], was.tall[0], .1, 'rows keep their height while there is room');
  let now = roomy, steps = 0;
  while (now.size >= was.size - .001 && steps++ < 12) { await add(page); now = await look(page); assert.ok(now.bottom <= 100, `row ${now.rows} ends at ${now.bottom}`); }
  assert.ok(now.size < was.size, 'the type shrinks once the table would leave the page');
  near(now.tall[0] / was.tall[0], now.size / was.size, .03, 'rows and type shrink together');
  near(now.top, was.top, .2, 'the top edge stays');
  assert.equal(await note(page), '');
  await shot(page, 'table-rows');
  // 실행 취소 한 번이면 줄과 크기가 함께 돌아온다
  await page.keyboard.press('Control+z');
  const back = await look(page);
  assert.equal(back.rows, now.rows - 1);
  near(back.size, was.size, .001, 'undo brings the size back with the row');
  await page.keyboard.press('Control+y');
  near((await look(page)).size, now.size, .001, 'redo');
  // 저장한 뒤 다시 열어 줄을 지워도 처음 크기로 돌아온다
  await page.locator('.cv-status.ok').waitFor();
  await page.reload();
  await page.locator('.cv-item-open, .cv-canvas .fi-table').first().waitFor();
  if (await page.locator('.cv-item-open').count()) await page.locator('.cv-item-open').first().click();
  await page.locator('.cv-canvas .fi-table').first().waitFor();
  near((await look(page)).size, now.size, .001, 'opens as it was saved');
  const cell = page.locator('.cv-canvas .fi-table [data-r="2"][data-c="1"]');
  await cell.click(); await cell.click();
  await menu(page, '줄 지우기');
  await menu(page, '줄 지우기');
  const less = await look(page);
  assert.equal(less.rows, now.rows - 2);
  near(less.size, was.size, .001, 'back to the first size, no bigger');
  near(less.tall[0], was.tall[0], .15, 'rows are back too');
  assert.deepEqual(errors, []);
});

test('읽기 어려울 만큼 작아지기 전에 멈추고 알려 주며, 사람이 바꾼 크기는 따른다', options, async t => {
  const {page, errors} = await setup(t);
  const was = await look(page);
  let now = was;
  while (now.bottom <= 100 && now.rows < 30) { await add(page); now = await look(page); }
  assert.ok(now.size >= 1.5, `stops at a size people can read: ${now.size}`);
  assert.match(await note(page), /다음 장에 옮겨/);
  // 글자를 직접 키우면 그 뒤로는 그 크기에서 시작한다
  for (let i = 0; i < 6; i++) await menu(page, '줄 지우기');
  const free = await look(page);
  assert.ok(free.size > now.size && free.bottom <= 100, `${free.size} ${free.bottom}`);
  await page.keyboard.press('Escape');
  await page.locator('.cv-properties .fe-tb.smaller').click();
  const mine = await look(page);
  assert.ok(mine.size < free.size);
  await page.locator('.cv-canvas .fi-table [data-r="2"][data-c="1"]').click();
  await menu(page, '줄 지우기');
  near((await look(page)).size, mine.size, .001, 'a size people chose is kept');
  assert.deepEqual(errors, []);
});
