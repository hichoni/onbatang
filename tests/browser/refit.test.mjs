// 그림의 모양을 바꿀 때 '틀에 맞게 다시 놓기'(브라우저): 첫째로 권하고, 고친 글을 새 자리로 옮기고, 실행 취소로 모든 장이 한 번에 돌아온다.
// 캡처는 NEXT_SHOT=<경로 앞부분> 을 줄 때만 남긴다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 90000};
const shot = (page, name) => process.env.NEXT_SHOT ? page.screenshot({path: `${process.env.NEXT_SHOT}-${name}.png`}) : null;

async function setup(t, viewport) {
  const server = createServer(async (req, res) => {
    try {
      const f = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
      if (!f.startsWith(root + sep)) throw Error('path');
      res.setHeader('Content-Type', ({'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json'})[extname(f)] || 'application/octet-stream');
      res.end(await readFile(f));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  t.after(() => { server.closeAllConnections(); return new Promise(done => server.close(done)); });
  const {chromium} = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = await chromium.launch({channel: process.env.MINICAN_BROWSER || 'msedge', headless: true});
  t.after(() => browser.close());
  const origin = `http://127.0.0.1:${server.address().port}`, context = await browser.newContext({viewport, reducedMotion: 'reduce'});
  await context.route('**/*', route => /^https?:/.test(route.request().url()) && !route.request().url().startsWith(origin + '/') ? route.abort() : route.continue());
  await context.addInitScript(() => { for (const k of ['home', 'editor', 'news-0.45']) localStorage.setItem('onbatang-tour-seen-v1:' + k, '1'); });
  const page = await context.newPage(), errors = [];
  page.setDefaultTimeout(15000); page.on('pageerror', e => errors.push(String(e)));
  await page.goto(origin + '/app/index.html');
  await page.locator('.cv-start').first().waitFor();
  return {page, errors};
}
const openDeck = async (page, id, tab = 'theme') => {
  await page.locator(`.cv-seg-btn[data-starts=${tab}]`).click();
  await page.locator(`.cv-start[data-layout="${id}"]`).click();
  await page.locator('.cv-canvas .fe-stage').waitFor();
};
const until = async (page, want) => page.waitForFunction(v => { const b = document.querySelector('.cv-canvas .fe-card').getBoundingClientRect(); return Math.abs(b.width / b.height / v - 1) < 0.02; }, want);
const words = page => page.locator('.cv-canvas .fi-text').allInnerTexts();
// 새 모양으로 처음부터 연 틀의 글이 놓인 자리(장 너비의 비율)
const places = page => page.evaluate(() => { const card = document.querySelector('.cv-canvas .fe-card').getBoundingClientRect(); return [...document.querySelectorAll('.cv-canvas .fi-text')].map(n => { const b = n.getBoundingClientRect(); return [b.x - card.x, b.y - card.y, b.width].map(v => Math.round(v / card.width * 200) / 2); }); });
const pick = (page, ratio) => page.evaluate(id => document.querySelector(`.cv-shape[data-ratio="${id}"]`).click(), ratio);

test('changing the shape of a template deck first offers to lay it out again, keeps what was written, and one undo brings every page back', options, async t => {
  const {page, errors} = await setup(t, {width: 1280, height: 820});
  await openDeck(page, 'deck-solid-cover');
  const title = page.locator('.cv-canvas .fi-text').filter({hasText: '입체도형'}).first(), box = await title.boundingBox();
  await page.mouse.dblclick(box.x + Math.min(40, box.width / 2), box.y + box.height / 3);
  await page.keyboard.press('Control+a');
  await page.keyboard.type('우리 반 도형');
  await page.keyboard.press('Escape');
  const before = await words(page), was = await places(page);
  assert.ok(before.some(v => v.includes('우리 반 도형')), before.join('/'));
  await pick(page, '1:1');
  assert.deepEqual(await page.locator('.cv-fit b').allTextContents(), ['틀에 맞게 다시 놓기', '통째로 맞추기', '크기는 그대로']);
  await shot(page, 'ask');
  await page.locator('[data-fit=layout]').click();
  await until(page, 1);
  await page.waitForFunction(() => { const list = [...document.querySelectorAll('.cv-canvas .fe-card img')]; return list.every(img => img.src.startsWith('data:image/') && img.naturalWidth); });
  assert.ok((await words(page)).some(v => v.includes('우리 반 도형')));
  await shot(page, 'square');
  // 다른 장도 새 모양의 틀 그대로다
  await page.locator('.cv-slide').nth(5).click();
  const got = await places(page);
  const plan = await page.evaluate(async () => { const {layoutItems} = await import('/src/model.js'), {SHARED_LAYOUTS, deckOf} = await import('/app/layouts.js'); return layoutItems(deckOf(SHARED_LAYOUTS.find(l => l.id === 'deck-solid-cover'))[5].id).filter(it => it.t === 'text').map(it => [it.x - it.w / 2, it.w]); });
  assert.equal(got.length, plan.length);
  got.forEach(([x, , w], i) => assert.ok(Math.abs(x - plan[i][0]) < 1.5 && Math.abs(w - plan[i][1]) < 1.5, JSON.stringify([got, plan])));
  await page.keyboard.press('Control+z');
  await until(page, 16 / 9);
  assert.match(await page.locator('.cv-shape.on').getAttribute('data-ratio'), /^16:9$/);
  assert.deepEqual([await words(page), await places(page)], [before, was]);
  // 모양을 바꾸기 전에 고친 것도 이어서 되돌린다
  await page.keyboard.press('Control+z');
  assert.ok(!(await words(page)).some(v => v.includes('우리 반 도형')));
  await page.keyboard.press('Control+y');
  await page.keyboard.press('Control+y');
  await until(page, 1);
  assert.deepEqual(errors, []);
});

test('on a phone the three choices fit the screen, and nothing changes while the pictures of the new shape cannot be fetched', options, async t => {
  const {page, errors} = await setup(t, {width: 390, height: 780});
  await openDeck(page, 'deck-solid-cover');
  await pick(page, '9:16');
  const boxes = await page.locator('.cv-fit').evaluateAll(list => list.map(n => { const b = n.getBoundingClientRect(); return [b.left, b.right, b.top, b.bottom, n.scrollWidth - n.clientWidth]; }));
  assert.equal(boxes.length, 3);
  for (const [i, [left, right, top, , extra]] of boxes.entries()) assert.ok(left >= 0 && right <= 390 && extra <= 1 && (!i || top >= boxes[i - 1][3]), JSON.stringify(boxes));
  assert.ok(boxes[2][3] <= 780, `마지막 것까지 한눈에 보인다 ${boxes[2][3]}`);
  await shot(page, 'phone-ask');
  // 새 모양의 틀 그림을 받지 못하면 바꾸지 않고 알린다
  await page.context().route('**/app/plates/**/*.webp', route => route.abort());
  await page.locator('[data-fit=layout]').click();
  await page.getByText('틀의 그림을 받지 못했어요').waitFor();
  await page.context().unroute('**/app/plates/**/*.webp');
  assert.match(await page.locator('.cv-shape.on').getAttribute('data-ratio'), /^16:9$/);
  await page.locator('[data-fit=layout]').click();
  await until(page, 9 / 16);
  await shot(page, 'phone-tall');
  assert.deepEqual(errors, []);
});

test('모양을 이어서 바꾸면 처음 자료에서 다시 놓고, 처음 모양을 다시 고르면 처음 그대로 돌아온다', options, async t => {
  const {page, errors} = await setup(t, {width: 1280, height: 820});
  await openDeck(page, 'deck-field-cover', 'occasion');
  const write = async (old, text) => { const box = await page.locator('.cv-canvas .fi-text', {hasText: old}).first().boundingBox(); await page.mouse.dblclick(box.x + box.width * (old === '운동회' ? .3 : .8), box.y + box.height / 2); await page.keyboard.press('Control+a'); await page.keyboard.type(text); await page.keyboard.press('Escape'); };
  await write('운동회', '가을 체육대회'); await write('푸른들초등학교', '2027년 10월 8일 금요일 오전 9시 30분 온누리초등학교 운동장과 체육관');
  const look = async () => [await words(page), await places(page)], to = async (ratio, want) => { await pick(page, ratio); await page.locator('[data-fit=layout]').click(); await until(page, want); await page.evaluate(() => document.fonts.ready); return look(); };
  const first = await look(), tall = await to('9:16', 9 / 16);
  await page.keyboard.press('Control+z'); await until(page, 16 / 9); assert.deepEqual(await look(), first);
  await to('1:1', 1); await to('297:210', 297 / 210);
  // 다른 장을 보고 와도 고친 것이 없으면 같다
  await page.locator('.cv-slide').nth(3).click(); await page.locator('.cv-slide').nth(0).click();
  assert.deepEqual(await to('9:16', 9 / 16), tall); await shot(page, 'chain');
  await pick(page, '16:9'); await until(page, 16 / 9); assert.equal(await page.locator('.cv-fit').count(), 0, '처음 모양은 묻지 않는다'); assert.deepEqual(await look(), first);
  // 되돌리기와 다시 하기를 거친 뒤에도 처음 모습을 안다
  await page.keyboard.press('Control+z'); await until(page, 9 / 16); assert.deepEqual(await look(), tall);
  await page.keyboard.press('Control+z'); await until(page, 297 / 210);
  await pick(page, '16:9'); await until(page, 16 / 9); assert.deepEqual(await look(), first);
  // 바꾼 뒤에 고친 글은 지킨다
  await to('9:16', 9 / 16); await write('온누리초등학교', '운동장에서 만나요');
  await pick(page, '16:9'); await page.locator('[data-fit=layout]').click(); await until(page, 16 / 9);
  assert.ok((await words(page)).some(v => v.includes('운동장에서 만나요'))); assert.ok((await words(page)).some(v => v.includes('가을 체육대회')));
  assert.deepEqual(errors, []);
});
