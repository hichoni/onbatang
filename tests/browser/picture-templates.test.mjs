// 그림이 있는 틀(브라우저): 첫 화면에서 고르면 그림까지 담긴 여덟 장이 열리고, 그림은 자료 안에 저장되어 그림 파일이 없어도 다시 열린다.
// 꾸미는 화면에서 틀을 바꾸면 내 사진이 틀의 그림 자리로 들어가고, 실행 취소로 돌아온다. 그림을 받지 못하면 까닭을 알리고 아무것도 바꾸지 않는다.
import {openTool} from './open-tool.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};
const shot = (page, name) => process.env.NEXT_SHOT ? page.screenshot({path: `${process.env.NEXT_SHOT}-${name}.png`}) : null;

async function setup(t, viewport = {width: 1366, height: 860}) {
  const server = createServer(async (req, res) => {
    try {
      const f = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
      if (!f.startsWith(root + sep)) throw Error('path');
      res.setHeader('Content-Type', ({'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json'})[extname(f)] || 'application/octet-stream');
      res.end(await readFile(f));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  t.after(() => new Promise(done => server.close(done)));
  const {chromium} = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = await chromium.launch({channel: process.env.MINICAN_BROWSER || 'msedge', headless: true});
  t.after(() => browser.close());
  const origin = `http://127.0.0.1:${server.address().port}`, context = await browser.newContext({viewport, reducedMotion: 'reduce', acceptDownloads: true});
  await context.route('**/*', route => /^https?:/.test(route.request().url()) && !route.request().url().startsWith(origin + '/') ? route.abort() : route.continue());
  await context.addInitScript(() => { for (const k of ['home', 'editor', 'news-0.45']) localStorage.setItem('onbatang-tour-seen-v1:' + k, '1'); });
  const page = await context.newPage(), errors = [];
  page.setDefaultTimeout(15000);
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(origin + '/app/index.html');
  await page.locator('.cv-start').first().waitFor();
  return {page, errors, context, origin};
}

const plates = page => page.locator('.cv-canvas .fe-stage img').evaluateAll(list => list.map(img => ({url: img.src.slice(0, 22), seen: img.complete && img.naturalWidth > 0})));
const start = async (page, id) => {
  await page.locator(`.cv-start[data-layout="${id}"]`).click();
  await page.locator('.cv-canvas .fe-stage').waitFor();
  await page.waitForFunction(() => { const list = [...document.querySelectorAll('.cv-canvas .fe-stage img')]; return list.length && list.every(img => img.complete && img.naturalWidth); });
};
const stored = page => page.evaluate(async () => {
  const {listDesigns, getDesign} = await import('/app/store.js');
  const list = await listDesigns(), full = await getDesign(list[0].id);
  return full.slides.map(s => s.items.filter(it => it.t === 'image').map(it => ({url: it.url.slice(0, 22), deco: it.deco, alt: it.alt, w: it.w, h: it.h})));
});

test('a picture template opens with its pictures, keeps them inside the document, and opens again without the picture files', options, async t => {
  const {page, errors, context} = await setup(t);
  await shot(page, 'home');
  await start(page, 'studio-still-cover');
  assert.match(await page.locator('body').innerText(), /1\s*\/\s*8/);
  for (const img of await plates(page)) assert.deepEqual(img, {url: 'data:image/webp;base64', seen: true});
  await shot(page, 'still');
  // 글을 하나 옮겨 저장하게 한다
  // 표지의 제목은 투명한 바탕의 감나무 가지 그림 밑에 있다: 제목을 누르면 그림이 아니라 제목이 잡힌다. 그림을 누르면 그림이 잡힌다
  const stage = await page.locator('.cv-canvas .fe-stage').boundingBox(), press = (x, y, n = 1) => page.mouse.click(stage.x + stage.width * x, stage.y + stage.height * y, {clickCount: n});
  await press(0.12, 0.6);
  await page.locator('.cv-canvas .fi-text.sel', {hasText: '느린'}).waitFor();
  await page.keyboard.press('ArrowRight');
  await press(0.12, 0.6, 2);
  const editing = page.locator('.cv-canvas .fi-text.editing');
  await editing.waitFor();
  assert.match(await editing.innerText(), /느린/);
  // 고치는 동안에는 글이 그림 앞으로 나온다: 글 안을 눌러도 고치기가 끝나지 않는다
  await press(0.2, 0.3);
  await editing.waitFor();
  await page.keyboard.press('Escape');
  await page.waitForFunction(async () => (await (await import('/app/store.js')).listDesigns()).length > 0, null, {polling: 300});
  await page.waitForTimeout(1200);
  const kept = await stored(page);
  assert.equal(kept.length, 8);
  assert.ok(kept.flat().length >= 6, 'the pictures of every page are saved');
  for (const img of kept.flat()) { assert.equal(img.url, 'data:image/webp;base64'); assert.ok(img.alt?.length >= 4); assert.ok(img.deco, JSON.stringify(img)); }
  // 그림 파일이 모두 사라져도 저장한 자료는 그대로 열린다
  await context.route('**/app/plates/*.webp', route => route.abort());
  await page.reload();
  await page.locator('.cv-canvas .fe-stage, .cv-list .cv-item-open').first().waitFor();
  if (!await page.locator('.cv-canvas .fe-stage').count()) await page.locator('.cv-list .cv-item-open').first().click();
  await page.waitForFunction(() => { const list = [...document.querySelectorAll('.cv-canvas .fe-stage img')]; return list.length && list.every(img => img.complete && img.naturalWidth); });
  assert.deepEqual(errors, []);
});

test('changing the template puts my photo in the picture place, and undo brings everything back', options, async t => {
  const {page, errors} = await setup(t);
  await start(page, 'studio-duo-cover');
  const before = await page.locator('.cv-canvas .fe-stage img').count();
  assert.ok(before >= 1);
  // 내 사진(빨간 그림)을 하나 놓는다
  await page.evaluate(async () => {
    const c = Object.assign(document.createElement('canvas'), {width: 400, height: 300}), g = c.getContext('2d');
    g.fillStyle = '#c00'; g.fillRect(0, 0, 400, 300);
    const blob = await new Promise(done => c.toBlob(done, 'image/png')), data = new DataTransfer();
    data.items.add(new File([blob], '내 사진.png', {type: 'image/png'}));
    document.querySelector('.cv-canvas .fe-stage').dispatchEvent(new ClipboardEvent('paste', {clipboardData: data, bubbles: true, cancelable: true}));
  });
  await page.waitForFunction(n => document.querySelectorAll('.cv-canvas .fe-stage img').length === n + 1, before);
  // 내 사진은 가로 400픽셀이다: 어느 자리에 얼마나 크게 놓였나
  const mine = () => page.locator('.cv-canvas .fe-stage img').evaluateAll(list => { const stage = document.querySelector('.cv-canvas .fe-stage').getBoundingClientRect();
    return list.filter(img => img.naturalWidth === 400).map(img => { const b = (img.closest('.fi') || img).getBoundingClientRect(); return Math.round(b.width * b.height / stage.width / stage.height * 100); }); });
  assert.equal((await mine()).length, 1);
  await openTool(page, 'layout');
  await page.locator('[data-template-picker]').click();
  const picker = page.locator('dialog.fe-template-picker');
  await picker.waitFor();
  await shot(page, 'picker');
  await picker.locator('.fe-picker-tile[data-layout="studio-still-cover"]').click();
  await shot(page, 'picker-chosen');
  await picker.getByRole('button', {name: '이 틀로 바꾸기'}).click();
  await picker.waitFor({state: 'detached'});
  await page.waitForFunction(() => /느린/.test(document.querySelector('.cv-canvas .fe-stage').innerText) || document.querySelector('.cv-canvas .fe-stage img')?.naturalWidth);
  await page.waitForTimeout(1500);
  await shot(page, 'changed');
  assert.equal((await mine()).length, 1, 'my photo stays on the page');
  const shown = () => page.evaluate(() => { const img = [...document.querySelectorAll('.cv-canvas .fe-stage img')].find(i => i.naturalWidth === 400), b = img.getBoundingClientRect(), all = document.elementsFromPoint(b.left + b.width / 2, b.top + b.height / 2);
    return all.slice(0, all.indexOf(img)).every(n => !(n.tagName === 'IMG' && n.offsetWidth >= n.parentElement.offsetWidth * 0.98 && !/가지/.test(n.alt))); });
  assert.ok(await shown(), 'not hidden behind the picture that fills the page');
  // 그림 칸이 있는 틀(둘째 장)로 바꾸면 내 사진이 그 칸을 채운다
  await page.locator('[data-template-picker]').click();
  await picker.locator('.fe-picker-tile[data-layout="studio-still-cover"]').click();
  await picker.locator('.fe-picker-page[data-page="studio-still-open"]').click();
  await picker.getByRole('button', {name: '이 틀로 바꾸기'}).click();
  await picker.waitFor({state: 'detached'});
  await page.waitForFunction(() => /천천히/.test(document.querySelector('.cv-canvas .fe-stage').innerText));
  await shot(page, 'slot');
  const [size] = await mine();
  assert.ok(size >= 25 && size <= 40, `my photo fills the picture place: ${size}% of the page`);
  await page.keyboard.press('Control+z');
  assert.ok(await page.evaluate(() => [...document.querySelectorAll('.cv-canvas .fe-stage img')].every(img => img.complete && img.naturalWidth)));
  await page.keyboard.press('Control+z');
  await page.waitForFunction(n => document.querySelectorAll('.cv-canvas .fe-stage img').length === n + 1, before);
  assert.deepEqual(errors, []);
});

test('when the pictures cannot be fetched, it says so and opens nothing', options, async t => {
  const {page, errors, context} = await setup(t);
  await context.route('**/app/plates/*.webp', route => route.abort());
  await page.locator('.cv-start[data-layout="studio-duo-cover"]').click();
  await page.getByText(/그림을 받지 못했어요/).first().waitFor();
  assert.equal(await page.locator('.cv-canvas .fe-stage').count(), 0);
  assert.deepEqual(errors, []);
});

test('a picture template downloads as a PowerPoint file and a PNG with its pictures', options, async t => {
  const {page, errors} = await setup(t);
  await start(page, 'studio-duo-cover');
  // 열기만 하고 아무것도 고치지 않은 채 받는다
  for (const type of ['pptx', 'png']) {
    await page.locator('.cv-down-btn').click();
    await page.locator(`[data-type=${type}]`).click();
    await shot(page, 'download-' + type);
    const [file] = await Promise.all([page.waitForEvent('download', {timeout: 60000}), page.locator('[data-download-save]').click()]);
    const bytes = await readFile(await file.path());
    if (process.env.NEXT_SHOT) await file.saveAs(`${process.env.NEXT_SHOT}-out-${file.suggestedFilename()}`);
    assert.ok(bytes.length > 200000, `${type} ${bytes.length}`);
    if (type === 'pptx') await page.locator('.cv-pptx-export').getByRole('button', {name: '닫기'}).click();
  }
  assert.deepEqual(errors, []);
});

test('a deck with large pictures downloads as picture slides', options, async t => {
  // 흙의 층과 발굴 구덩이 그림은 PNG 로 바꾸면 사진 한 장의 한도(300만 글자)를 넘는다
  const {page, errors} = await setup(t);
  await page.locator('.cv-seg-btn[data-starts=theme]').click();
  await start(page, 'deck-history-cover');
  await page.locator('.cv-down-btn').click();
  await page.locator('[data-type=pptx]').click();
  await page.locator('[data-pptx=image]').click();
  await page.locator('[data-scope=all]').click();
  await page.locator('[data-download-save]').click();
  const box = page.locator('.cv-pptx-export');
  await page.waitForFunction(() => /만들지 못했어요|내려받았어요/.test(document.querySelector('.cv-pptx-export')?.innerText || ''), null, {timeout: 60000});
  assert.match(await box.innerText(), /8장을 PPTX로 내려받았어요/);
  assert.deepEqual(errors, []);
});

test('the design panel fetches only the template pictures in view', options, async t => {
  const {page, errors} = await setup(t), got = new Set();
  page.on('request', r => { const m = /\/plates\/([\w-]+)\.webp/.exec(r.url()); if (m) got.add(m[1]); });
  await start(page, 'studio-duo-cover');
  await openTool(page, 'layout');
  await page.locator('.fe-layout[data-layout^="studio-"]').first().waitFor();
  await page.waitForTimeout(1500);
  const all = await page.locator('.fe-layout img').evaluateAll(list => new Set(list.map(i => i.src)).size);
  assert.ok(all > 100, `그림 ${all}장`);
  assert.ok(got.size < all / 2, `${all}장 가운데 ${got.size}장을 받았다`);
  // 내려가면 그 자리의 그림이 나온다
  const far = page.locator('.fe-layout[data-layout="deck-field-cover"]');
  await far.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => { const list = [...document.querySelectorAll('.fe-layout[data-layout="deck-field-cover"] img')]; return list.length && list.every(i => i.complete && i.naturalWidth); });
  assert.deepEqual(errors, []);
});
