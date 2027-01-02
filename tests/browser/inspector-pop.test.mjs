// 속성 줄에서 펼치는 칸(색 팔레트 · 테두리 · 모서리 · 위치 …)은 누른 단추 바로 아래에 뜨고, 화면 밖으로 나가거나 고른 조각을 덮지 않는다.
// 줄에 다 들어가지 않는 단추는 '더 보기'로 편다. 무엇을 고르거나 펴도 장은 움직이지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};
const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><body class="mc-app"><main id="app"></main><script type="module">
import {startMinican} from '/app/app.js';import {newRecord} from '/app/designs.js';import {putDesign,setStorageName} from '/app/store.js';
setStorageName('inspector-pop');
const seed=newRecord('16:9');seed.name='팝업 검수';
seed.slides=[{id:'ppop0000001',bg:'#ffffff',items:[
 {id:'etexta0001',t:'text',text:'첫째 글',x:30,y:25,w:40,size:5,color:'#1d2433'},
 {id:'eshape0001',t:'shape',shape:'rect',x:70,y:60,w:20,h:20,color:'#1c7ed6'}]}];
await putDesign(seed);
await startMinican({storage:'inspector-pop'});window.ready=true;
</script>`;

test('a property popup opens right under the button that was pressed and is scrolled into view', options, async t => {
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname;
      if (path === '/fixture.html') { res.setHeader('Content-Type', 'text/html'); return res.end(html); }
      const f = resolve(root, '.' + decodeURIComponent(path));
      if (!f.startsWith(root + sep)) throw Error('path');
      res.setHeader('Content-Type', ({'.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png'})[extname(f)] || 'application/octet-stream');
      res.end(await readFile(f));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  t.after(() => new Promise(done => server.close(done)));
  const {chromium} = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = await chromium.launch({channel: process.env.MINICAN_BROWSER || 'msedge', headless: true});
  t.after(() => browser.close());
  // 흔한 노트북 화면: 전에는 팔레트의 대부분이 화면 아래로 나갔다
  const context = await browser.newContext({reducedMotion: 'reduce', viewport: {width: 1366, height: 768}});
  await context.addInitScript(() => { try { for (const k of ['editor', 'home', 'news-0.45']) localStorage.setItem('onbatang-tour-seen-v1:' + k, '1'); } catch {} });
  const page = await context.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/fixture.html`);
  await page.waitForFunction(() => window.ready);
  await page.locator('.cv-item .cv-thumb').first().click();
  await page.locator('.cv-canvas .fe-stage .fi').first().waitFor();
  const item = i => page.locator('.cv-canvas .fe-stage .fi').nth(i);
  const place = () => page.evaluate(() => {
    const on = document.querySelector('.cv-properties .fe-bar .fe-tb.has-pop.on'), pop = document.querySelector('.cv-properties .fe-pop:not([hidden])');
    if (!on || !pop) return null;
    const box = n => { const r = n.getBoundingClientRect(); return {x: r.left, y: r.top, right: r.right, bottom: r.bottom, w: r.width, h: r.height}; };
    const b = box(on), p = box(pop), sel = [...document.querySelectorAll('.cv-canvas .fe-sel')].find(n => !n.hidden), s = sel && box(sel);
    const cover = s?.w ? Math.max(0, Math.min(s.right, p.right) - Math.max(s.x, p.x)) * Math.max(0, Math.min(s.bottom, p.bottom) - Math.max(s.y, p.y)) / (s.w * s.h) : 0;
    return {button: b.x, gap: Math.round(p.y - b.bottom), under: p.x < b.right && p.right > b.x, cover, pop: p, canvas: box(document.querySelector('.cv-canvas')), long: pop.scrollHeight > pop.clientHeight + 1};
  });
  const stage = () => page.locator('.cv-canvas .fe-stage').boundingBox();
  const more = page.getByRole('button', {name: '속성 더 보기', exact: true});
  const open = async name => { await page.locator('.cv-properties .fe-bar .fe-tb.has-pop:visible', {hasText: name}).first().click(); await page.waitForTimeout(150); return place(); };
  const good = (at, what) => {
    assert.ok(at, what + ' is open');
    assert.ok(at.gap >= 0 && at.gap <= 20, `${what} starts right under the bar (gap ${at.gap}px)`);
    assert.ok(at.pop.x >= at.canvas.x && at.pop.right <= at.canvas.right && at.pop.bottom <= at.canvas.bottom, `${what} stays over the canvas ${JSON.stringify(at)}`);
    assert.ok(at.cover <= .4, `${what} leaves the picked piece in view (${at.cover})`);
  };
  const still = await stage();

  await item(1).click();
  let at = await open('채우기');
  good(at, 'the fill popup');
  assert.equal(at.under, true, 'it hangs from its own button');
  assert.ok(Math.abs(at.pop.x - at.button) <= 1, `and starts at its left edge (${at.pop.x} / ${at.button})`);
  assert.equal(await page.locator('.cv-properties .fe-pop [class*="swatch"]').first().isVisible(), true, 'colour chips are on screen');
  at = await open('위치');
  good(at, 'the position popup');
  // 정렬이나 겹치는 차례를 이어 눌러도 칸은 그 자리에 있다(누르던 단추가 달아나지 않게)
  const pops = page.locator('.cv-properties .fe-pop');
  await pops.evaluate(n => { n.scrollTop = n.scrollHeight; });
  const held = await pops.evaluate(n => [n.getBoundingClientRect().left, n.scrollTop]);
  for (const name of ['왼쪽', '오른쪽', '뒤로', '앞으로']) {
    await pops.getByRole('button', {name, exact: true}).first().evaluate(n => n.click()); await page.waitForTimeout(100);
    assert.deepEqual(await pops.evaluate(n => [n.getBoundingClientRect().left, n.scrollTop]), held, `the popup holds still after ${name}`);
  }
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('.cv-properties .fe-pop:not([hidden])').count(), 0, 'Escape closes the popup');
  // 팔레트에서 색을 눌러도(막대를 다시 그려도) 그 자리에 그대로
  const before = await open('채우기');
  await page.locator('.cv-properties .fe-pop button[title="#e03131"], .cv-properties .fe-pop [aria-label*="빨강"]').first().click();
  await page.waitForTimeout(150);
  const kept = (await place()).pop;
  assert.deepEqual([kept.x, kept.y], [before.pop.x, before.pop.y], 'picking a colour keeps the palette in place');
  await page.keyboard.press('Escape');

  await item(0).click();
  await page.locator('.cv-properties .fe-bar .fe-tb.has-pop[aria-label="글자 색"], .cv-properties .fe-bar .fe-tb.has-pop[title*="글자 색"]').first().click();
  await page.waitForTimeout(150);
  good(await place(), 'the text colour palette');
  // 아주 긴 칸(효과)은 안에서 내려 본다. 내려 둔 자리는 값을 바꿔도 풀리지 않는다
  at = await open('효과');
  good(at, 'the effects popup');
  assert.equal(at.long, true, 'the effects popup scrolls inside');
  await page.locator('.cv-properties .fe-pop').evaluate(n => { n.scrollTop = 120; });
  await page.setViewportSize({width: 1360, height: 768}); await page.waitForTimeout(150);
  assert.equal(await page.locator('.cv-properties .fe-pop').evaluate(n => n.scrollTop), 120);
  await page.setViewportSize({width: 1366, height: 768});
  await page.keyboard.press('Escape');

  await page.locator('.cv-canvas').click({position: {x: 5, y: 5}});
  good(await open('바탕색'), 'the page background popup');
  await page.keyboard.press('Escape');
  assert.deepEqual(await stage(), still, 'picking and opening never moves the page');

  // 흔한 노트북 너비에서는 단추를 감추지 않는다. 자리가 모자라면 뒤쪽 단추의 이름만 줄인다(그림과 aria-label 은 남는다)
  for (const i of [0, 1]) {
    await item(i).click();
    assert.equal(await more.isVisible(), false, 'nothing is folded at 1366');
    for (const name of ['링크', '위치', '선 잇기', '복제', '삭제']) assert.equal(await page.locator('.cv-properties').getByRole('button', {name, exact: true}).isVisible(), true, `${name} is in the row`);
  }
  await item(0).click();
  assert.equal(await page.locator('.cv-properties .fe-slim .fe-lbl').first().isVisible(), false);

  // 좁은 창: 넘친 단추는 '더 보기'로 편다. 감춘 동안에는 글쇠로도 가지 않는다
  for (const width of [900, 994]) {
    await page.setViewportSize({width, height: 768}); await page.waitForTimeout(150);
    const fixed = await stage();
    await item(0).click();
    assert.equal(await more.isVisible(), true, `more at ${width}`);
    const hidden = page.locator('.cv-properties .fe-off');
    assert.ok(await hidden.count() > 0);
    assert.equal(await hidden.first().isVisible(), false);
    assert.equal(await page.locator('.cv-properties').getByRole('button', {name: '삭제', exact: true}).count(), 0, 'a hidden tool is not reachable');
    const row = await page.locator('.cv-properties .fe-bar').evaluate(n => { const box = n.getBoundingClientRect(); return [...n.querySelectorAll('button,select')].filter(b => !b.closest('.fe-off') && b.getClientRects().length).every(b => { const r = b.getBoundingClientRect(); return r.left >= box.left - 1 && r.right <= box.right + 1 && r.bottom <= box.bottom + 1; }); });
    assert.equal(row, true, 'every tool in the row is whole');
    await more.focus(); await page.keyboard.press('Enter');
    assert.equal(await page.locator('.cv-properties').getByRole('button', {name: '삭제', exact: true}).isVisible(), true);
    assert.equal(await page.getByRole('button', {name: '속성 접기', exact: true}).getAttribute('aria-expanded'), 'true');
    good(await open('위치'), 'a popup from the unfolded row');
    // 더 보기에 초점이 있어도 Esc 로 접는다
    await page.keyboard.press('Escape'); await page.keyboard.press('Escape');
    await more.click(); await page.keyboard.press('Escape'); assert.equal(await more.isVisible(), true, 'Escape folds the row from its own button');
    await more.click(); await open('위치');
    // Esc: 칸 먼저, 다음에 펴 둔 줄, 마지막에 고른 것
    await page.locator('.cv-canvas .fe-stage').focus();
    await page.keyboard.press('Escape'); assert.equal(await page.locator('.cv-properties .fe-pop:not([hidden])').count(), 0);
    await page.keyboard.press('Escape'); assert.equal(await more.isVisible(), true);
    assert.equal(await page.locator('.cv-canvas .fe-sel').isVisible(), true);
    await item(1).click(); await page.locator('.cv-canvas').click({position: {x: 5, y: 5}});
    assert.deepEqual(await stage(), fixed, `the page holds still at ${width}`);
  }
  assert.deepEqual(errors, []);
});
