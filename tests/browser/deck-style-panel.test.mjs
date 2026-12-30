// 모양 한 번에 바꾸기와 내 틀: 꾸미는 화면에서 모든 장에 색과 글꼴과 로고를 입히고, 한 번에 되돌리고, 저장해 두었다가 다시 쓴다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 240000};
const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><link rel="stylesheet" href="/app/brand.css"><body class="mc-app"><div id="app"></div><div id="toast" class="toast"></div><script type="module">
import {startMinican} from '/app/app.js';import {ONBATANG_FONTS} from '/app/fonts.js';import {listDesigns} from '/app/store.js';import {markTourSeen,NEWS_KEY} from '/app/tour.js';for(const n of ['home','editor',NEWS_KEY])markTourSeen(n);
window.saved=()=>listDesigns();
await startMinican({storage:'style-test',fonts:ONBATANG_FONTS,titleFont:'do-hyeon'});window.ready=true;
</script>`;
const LOGO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><circle cx="60" cy="60" r="56" fill="#0b6b3a"/><rect x="34" y="50" width="52" height="20" fill="#f2b705"/></svg>';

async function open(t, viewport = {width: 1280, height: 860}) {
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
  const page = await browser.newPage({viewport, reducedMotion: 'reduce'}), errors = [];
  t.after(async () => { await browser.close(); server.closeAllConnections(); await new Promise(done => server.close(done)); });
  page.setDefaultTimeout(60000); page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/t.html`);
  await page.waitForFunction(() => window.ready);
  return {page, errors};
}
const start = async page => {
  await page.locator('[data-starts="theme"]').first().click();
  await page.locator('#onba-template-list [data-layout]').first().click();
  await page.locator('.fe-stage .fi').first().waitFor();
};
// 디자인 묶음을 열면 틀 칸이 나온다. 이미 열려 있으면 그대로 쓴다.
const shelf = async page => { if (!await page.locator('[data-deck-style]').count()) await page.locator('[data-tool-group="design"]').click(); await page.locator('[data-deck-style]').waitFor(); };
const openStyle = async page => { await shelf(page); await page.locator('[data-deck-style]').click(); await page.locator('.cv-style-box').waitFor(); };
const stored = async page => {
  await page.waitForFunction(() => !/꾸미는 중/.test(document.querySelector('.cv-status')?.textContent || ''));
  return page.evaluate(async () => (await window.saved())[0].slides.map(s => ({bg: s.bg, items: s.items.map(({t, color, font, alt, x, y}) => ({t, color, font, alt, x, y}))})));
};

test('모든 장의 색과 글꼴이 바뀌고 로고가 들어가며, 실행 취소 한 번으로 돌아온다', options, async t => {
  const {page, errors} = await open(t);
  await start(page);
  // 자료를 저장되게 만든다
  const before = await page.evaluate(() => document.querySelector('.fe-stage .fe-card, .fe-stage')?.outerHTML.length);
  assert.ok(before);
  await openStyle(page);
  assert.equal(await page.locator('[data-style-apply=all]').isDisabled(), true, '아무것도 고르지 않으면 입힐 수 없다');
  await page.locator('.cv-style-set').nth(2).click();
  await page.locator('[data-style-font=titleFont]').selectOption('jua');
  await page.locator('[data-style-font=bodyFont]').selectOption('gowun-dodum');
  await page.locator('[data-style-logo]').setInputFiles({name: 'logo.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(LOGO)});
  await page.locator('[data-style-logo-on]').waitFor();
  await page.waitForFunction(() => /장이 바뀌어요/.test(document.querySelector('.cv-style-status').textContent));
  await page.locator('[data-style-apply=all]').click();
  await page.locator('.cv-style-box').waitFor({state: 'detached'});
  const after = await stored(page);
  assert.ok(after.length >= 5);
  for (const slide of after) assert.equal(slide.items.filter(it => it.alt === '우리 학교 로고').length, 1, '장마다 로고가 하나');
  const fonts = new Set(after.flatMap(s => s.items.filter(it => it.t === 'text').map(it => it.font)));
  assert.deepEqual([...fonts].sort(), ['gowun-dodum', 'jua']);
  await page.keyboard.press('Control+z');
  await page.waitForFunction(async () => (await window.saved())[0].slides.every(s => !s.items.some(it => it.alt === '우리 학교 로고')));
  const back = await stored(page);
  assert.ok(back.flatMap(s => s.items).every(it => it.font !== 'jua' || it.t !== 'text'), '글꼴도 돌아온다');
  assert.deepEqual(errors, []);
});

test('저장한 우리 학교를 새로 고친 뒤 다시 입히고, 이 장만 바꿀 수 있다', options, async t => {
  const {page, errors} = await open(t);
  await start(page);
  await openStyle(page);
  await page.locator('[data-style-logo]').setInputFiles({name: 'logo.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(LOGO)});
  await page.locator('[data-logo-colors]').click();
  await page.waitForFunction(() => document.querySelector('[data-style-main]').value === '#0b6b3a');
  await page.locator('.cv-style-save input').fill('우리초');
  await page.locator('[data-style-save]').click();
  await page.locator('.cv-style-kit', {hasText: '우리초'}).waitFor();
  await page.reload(); await page.waitForFunction(() => window.ready);
  await start(page);
  await openStyle(page);
  await page.locator('.cv-style-kit', {hasText: '우리초'}).click();
  await page.waitForFunction(() => /장이 바뀌어요/.test(document.querySelector('.cv-style-status').textContent));
  await page.locator('[data-style-apply=one]').click();
  await page.locator('.cv-style-box').waitFor({state: 'detached'});
  const slides = await stored(page);
  assert.deepEqual(slides.map(s => s.items.filter(it => it.alt === '우리 학교 로고').length), slides.map((_, i) => (i === 0 ? 1 : 0)));
  // 크게 보고 있는 장에 입힌다(꾸미던 장이 아니라)
  await openStyle(page);
  await page.locator('.cv-style-kit', {hasText: '우리초'}).click();
  await page.locator('.cv-style-thumb').nth(2).click();
  await page.waitForFunction(() => /장이 바뀌어요/.test(document.querySelector('.cv-style-status').textContent));
  assert.equal(await page.locator('[data-style-apply=one]').textContent(), '3번째 장만');
  await page.locator('[data-style-apply=one]').click();
  await page.locator('.cv-style-box').waitFor({state: 'detached'});
  assert.deepEqual((await stored(page)).map(s => s.items.filter(it => it.alt === '우리 학교 로고').length), slides.map((_, i) => (i === 0 || i === 2 ? 1 : 0)));
  await openStyle(page);
  await page.locator('.cv-style-kit', {hasText: '우리초'}).click();
  await page.locator('[data-style-drop]').click(); await page.locator('[data-style-drop]').click();
  await page.locator('.cv-style-kit', {hasText: '우리초'}).waitFor({state: 'detached'});
  assert.deepEqual(errors, []);
});

test('자료를 내 틀로 저장하고, 첫 화면에서 그 틀로 새 자료를 시작한다', options, async t => {
  const {page, errors} = await open(t);
  await start(page);
  const pages = await page.locator('.cv-slide:not(.add)').count();
  await shelf(page);
  await page.locator('[data-my-templates]').click();
  await page.getByRole('button', {name: '자료 전체를 내 틀로'}).click();
  await page.waitForFunction(() => /장/.test(document.querySelector('.modal-panel')?.textContent || ''));
  await page.waitForTimeout(400);
  await page.reload(); await page.waitForFunction(() => window.ready);
  await page.locator('[data-starts="mine"]').click();
  await page.locator('[data-my-template]').first().click();
  await page.locator('.fe-stage .fi').first().waitFor();
  assert.equal(await page.locator('.cv-slide:not(.add)').count(), pages);
  assert.deepEqual(errors, []);
});

test('휴대폰 너비에서도 창 안에서 고르고 입힐 수 있다', options, async t => {
  const {page, errors} = await open(t, {width: 390, height: 780});
  await start(page);
  await openStyle(page);
  const wide = await page.evaluate(() => document.querySelector('.modal-panel').getBoundingClientRect().right <= innerWidth && document.querySelector('.cv-style-box').scrollWidth <= document.querySelector('.cv-style-box').clientWidth + 1);
  assert.equal(wide, true, '옆으로 넘치지 않는다');
  await page.locator('.cv-style-set').nth(1).click();
  const apply = page.locator('[data-style-apply=all]');
  await page.waitForFunction(() => !document.querySelector('[data-style-apply=all]').disabled);
  const box = await apply.boundingBox();
  assert.ok(box.y + box.height <= 780, '입히기 단추가 화면 안에 있다');
  await apply.click();
  await page.locator('.cv-style-box').waitFor({state: 'detached'});
  assert.deepEqual(errors, []);
});

test('바탕색만 바꾸면 다른 색은 끼어들지 않고, 고른 뒤에도 Esc 로 닫힌다', options, async t => {
  const {page, errors} = await open(t);
  await start(page);
  await openStyle(page);
  const set = page.locator('.cv-style-set').nth(3);
  await set.click();
  if (process.env.MINICAN_BROWSER !== 'webkit') assert.equal(await set.evaluate(node => node === document.activeElement || document.activeElement === document.querySelectorAll('.cv-style-set')[3]), true, '누른 단추에 초점이 남는다');
  await page.locator('.cv-style-set').first().click();
  const main = await page.locator('[data-style-main]').inputValue();
  await page.getByText('밝은 바탕도 바꾸기').click();
  assert.equal(await page.locator('[data-style-main]').inputValue(), main);
  assert.equal(await page.locator('.cv-style-custom').getByText('바탕색', {exact: true}).count(), 1, '바탕색 고르기가 나온다');
  await page.locator('.cv-style-see .btn').click();
  await page.locator('.cv-style-set').nth(1).click();
  await page.waitForFunction(() => document.querySelector('.cv-style-see .btn').textContent === '바꾸기 전 보기');
  await page.keyboard.press('Escape');
  await page.locator('.cv-style-box').waitFor({state: 'detached'});
  assert.deepEqual(errors, []);
});

test('원형 차트의 옅은 조각에는 짙은 글로, 진한 조각에는 흰 글로 비율을 적는다', options, async t => {
  const {page} = await open(t);
  const inks = await page.evaluate(async () => {
    const {chartView} = await import('/src/chart.js');
    const node = chartView({t: 'chart', kind: 'pie', labels: ['가', '나'], series: [{name: '', values: [50, 50]}], colors: ['#f6e27a', '#1f3a8a']});
    document.body.append(node);
    return [...node.querySelectorAll('.fc-pie-val')].map(n => getComputedStyle(n).fill);
  });
  assert.deepEqual(inks, ['rgb(39, 63, 58)', 'rgb(255, 255, 255)']);
});

test('글꼴을 받는 동안 창을 닫으면 입히지 않는다', options, async t => {
  const {page, errors} = await open(t);
  await start(page);
  await openStyle(page);
  let asked = 0;
  await page.route(/\.woff2?($|\?)/, async route => { asked++; await new Promise(done => setTimeout(done, 1500)); await route.continue().catch(() => {}); });
  await page.locator('[data-style-font=titleFont]').selectOption('nanum-brush');
  await page.locator('[data-style-apply=all]').click();
  await page.keyboard.press('Escape');
  await page.locator('.cv-style-box').waitFor({state: 'detached'});
  await page.waitForTimeout(3500);
  assert.ok(asked > 0, '글꼴을 받았다');
  assert.equal(await page.evaluate(() => document.querySelector('.fe-stage').innerHTML.includes('Nanum Brush')), false);
  assert.equal(await page.evaluate(() => /모양을 바꿨어요/.test(document.querySelector('#toast').textContent)), false);
  assert.deepEqual(errors, []);
});

test('로고를 넣은 장의 틀을 바꿔도 로고가 맨 위에 남는다', options, async t => {
  const {page, errors} = await open(t);
  await start(page);
  await openStyle(page);
  await page.locator('[data-style-logo]').setInputFiles({name: 'logo.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(LOGO)});
  await page.locator('[data-style-logo-on]').waitFor();
  await page.waitForFunction(() => /장이 바뀌어요/.test(document.querySelector('.cv-style-status').textContent));
  await page.locator('[data-style-apply=all]').click();
  await page.locator('.cv-style-box').waitFor({state: 'detached'});
  await shelf(page);
  const card = page.locator('.fe-shelf-templates [data-layout]').nth(4);
  await card.click();
  await page.waitForTimeout(500);
  if (!/틀로 바꿨어요/.test(await page.locator('body').textContent())) await card.click();
  await page.waitForFunction(() => /틀로 바꿨어요/.test(document.body.textContent));
  const [first] = await stored(page);
  assert.equal(first.items.at(-1).alt, '우리 학교 로고');
  assert.equal(first.items.filter(it => it.alt === '우리 학교 로고').length, 1);
  assert.deepEqual(errors, []);
});

test('글꼴 창이 떠 있을 때의 글쇠는 글꼴 창의 것이다: Esc 는 글꼴 창만 닫고, 고르던 색은 남는다', options, async t => {
  const {page, errors} = await open(t); await start(page); await openStyle(page);
  await page.locator('.cv-style-set').nth(2).click(); const main = await page.locator('[data-style-main]').inputValue(), win = page.locator('.fe-fontwin');
  await page.locator('.cv-style-font .fe-fontopen').first().click(); await win.waitFor();
  await page.getByRole('searchbox', {name: '글꼴 찾기'}).focus(); await page.keyboard.press('Tab'); assert.ok(await page.evaluate(() => document.activeElement.matches('.fe-fontwin button')), 'Tab 으로 창 안을 옮겨 간다');
  await page.keyboard.press('Escape'); await win.waitFor({state: 'detached'});
  assert.equal(await page.locator('.cv-style-box').count(), 1); assert.equal(await page.locator('[data-style-main]').inputValue(), main);
  await page.keyboard.press('Escape'); await page.locator('.cv-style-box').waitFor({state: 'detached'});
  assert.deepEqual(errors, []);
});
