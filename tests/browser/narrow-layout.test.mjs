import {openTool} from './open-tool.mjs';
// 좁은 화면에서 잘리지 않는지(브라우저):
// - 대문: 휴대폰 너비에서 시작 단추가 화면 밖으로 나가지 않고, 가로로 밀리지 않으며, 틀 종류 이름이 글자마다 꺾이지 않는다.
// - 발표: 아래 막대의 단추(앞 장 … 끝내기)가 화면 너비와 상관없이 모두 화면 안에 있다.
// - 틀 바꾸기 안내("한 번 더 눌러요")가 옆으로 미는 틀 줄에 잘리지 않고 다 보인다.
// MINICAN_PLAYWRIGHT_PATH 가 없으면 건너뛴다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};
const shot = (page, name) => process.env.NARROW_SHOT ? page.screenshot({path: `${process.env.NARROW_SHOT}-${name}.png`}) : null;
const fixture = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><link rel="stylesheet" href="/app/brand.css"><body class="mc-app"><main id="app"></main><script type="module">
import {startMinican} from '/app/app.js';import {newRecord} from '/app/designs.js';import {putDesign,setStorageName} from '/app/store.js';
setStorageName('narrow-layout');try{localStorage.setItem('onbatang-tour-seen-v1:home','1');localStorage.setItem('onbatang-tour-seen-v1:editor','1');localStorage.setItem('onbatang-tour-seen-v1:news-0.45','1');}catch{}
const a=newRecord('16:9',1,Date.now()-86400000);a.name='가을 소풍';a.slides=[{items:[{id:'etxt0000001',t:'text',text:'가을',x:50,y:50,w:50,size:6}]},{items:[]}];await putDesign(a);
await startMinican({storage:'narrow-layout'});window.ready=true;
</script>`;

async function setup(t, viewport) {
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
  const origin = `http://127.0.0.1:${server.address().port}`;
  const context = await browser.newContext({viewport});
  await context.route('**/*', route => /^https?:/.test(route.request().url()) && !route.request().url().startsWith(origin + '/') ? route.abort() : route.continue());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto(origin + '/fixture.html');
  await page.waitForFunction(() => window.ready);
  await page.locator('.cv-list .cv-item').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  return {page, errors};
}

test('the phone home keeps every start action on screen and never scrolls sideways', options, async t => {
  const {page, errors} = await setup(t, {width: 375, height: 812});
  for (const width of [320, 360, 375, 390, 430, 520]) {
    await page.setViewportSize({width, height: 812});
    const seen = await page.evaluate(() => {
      const box = el => { const r = el.getBoundingClientRect(); return {left: Math.round(r.left), right: Math.round(r.right), height: Math.round(r.height)}; };
      const shown = el => el.getClientRects().length > 0;
      const starts = [...document.querySelectorAll('.cv-start-paths > .btn, .cv-start-paths > .cv-home-menu > summary')].filter(shown);
      return {
        page: document.documentElement.scrollWidth, view: document.documentElement.clientWidth,
        starts: starts.map(el => ({name: (el.getAttribute('aria-label') || el.textContent).trim(), ...box(el), inner: el.scrollWidth - el.clientWidth})),
        kinds: [...document.querySelectorAll('.cv-seg-btn')].map(el => ({name: el.textContent.trim(), ...box(el)})),
      };
    });
    assert.ok(seen.page <= seen.view, `${width}px: the home page is ${seen.page}px wide in a ${seen.view}px screen`);
    assert.ok(seen.starts.length >= 4, 'new, story, import and more');
    for (const start of seen.starts) {
      assert.ok(start.left >= 0 && start.right <= width, `${width}px: "${start.name}" spans ${start.left}–${start.right}`);
      assert.ok(start.inner <= 1, `${width}px: the label of "${start.name}" spills out of its button by ${start.inner}px`);
    }
    for (const kind of seen.kinds) {
      assert.ok(kind.height <= 44, `${width}px: "${kind.name}" wraps to ${kind.height}px tall`);
      assert.ok(kind.left >= 0 && kind.right <= width, `${width}px: "${kind.name}" spans ${kind.left}–${kind.right}`);
    }
    if (width === 320 || width === 375) await shot(page, `home-${width}`);
  }
  // 틀 종류는 모두 누를 수 있다(가려지거나 화면 밖에 있지 않다)
  await page.setViewportSize({width: 320, height: 812});
  for (const kind of ['theme', 'occasion', 'collection', 'studio']) {
    const button = page.locator(`.cv-seg-btn[data-starts="${kind}"]`);
    if (!await button.count()) continue;
    await button.scrollIntoViewIfNeeded();
    await button.click();
    assert.equal(await page.locator('.cv-seg-btn.on').getAttribute('data-starts'), kind);
  }
  assert.deepEqual(errors, []);
});

test('every show bar button stays on screen at any width', options, async t => {
  const {page, errors} = await setup(t, {width: 1024, height: 768});
  await page.locator('.cv-list > .cv-item', {hasText: '가을 소풍'}).locator('.cv-item-open').click();
  await page.locator('.cv-canvas .fe-stage').waitFor();
  await page.locator('.cv-show-btn').click();
  await page.locator('.cv-show').waitFor();
  await page.keyboard.press('KeyM');   // 막대를 늘 보이게
  for (const [width, height] of [[1024, 768], [961, 700], [1100, 700], [1199, 800], [1280, 720], [1920, 1080], [768, 1024], [390, 844]]) {
    await page.setViewportSize({width, height});
    const seen = await page.evaluate(() => {
      const bar = document.querySelector('.cv-show-bar');
      const keys = [...bar.querySelectorAll('button')].filter(el => el.getClientRects().length > 0);
      const r = bar.getBoundingClientRect();
      return {
        bar: {left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom)},
        keys: keys.map(el => { const k = el.getBoundingClientRect(); return {name: (el.getAttribute('aria-label') || el.title || el.textContent).trim(), left: Math.round(k.left), right: Math.round(k.right), top: Math.round(k.top), bottom: Math.round(k.bottom)}; }),
      };
    });
    assert.ok(seen.keys.length >= 6);
    for (const key of seen.keys) {
      assert.ok(key.left >= 0 && key.right <= width && key.top >= 0 && key.bottom <= height, `${width}px: "${key.name}" is at ${key.left}–${key.right} × ${key.top}–${key.bottom}`);
    }
    assert.ok(Math.abs((seen.bar.left + seen.bar.right) / 2 - width / 2) <= 2, `${width}px: the bar is centred (${seen.bar.left}–${seen.bar.right})`);
    if (process.env.NARROW_SHOT && (width === 1024 || width === 1920)) { await page.waitForTimeout(600); await shot(page, `show-${width}`); }
  }
  // 넓은 화면과 노트북 너비(1280 · 1366px)에서는 한 줄이다. 단추가 하나 더 있어도(녹음 · 리모컨이 켜진 발표) 한 줄에 들어갈 만큼 남는다:
  // 두 줄로 접히면 윗줄이 장면 위의 단추(시네마 "다음 구절")에 가린다.
  for (const [width, height] of [[1920, 1080], [1366, 768], [1280, 720]]) {
    await page.setViewportSize({width, height});
    const row = await page.evaluate(() => {
      const bar = document.querySelector('.cv-show-bar'), keys = [...bar.querySelectorAll('button')].filter(el => el.getClientRects().length > 0);
      return {tops: [...new Set(keys.map(el => Math.round(el.getBoundingClientRect().top + el.getBoundingClientRect().height / 2)))], width: Math.round(bar.getBoundingClientRect().width)};
    });
    assert.equal(row.tops.length, 1, `${width}px: one row`);
    assert.ok(row.width <= width - 16 - 110, `${width}px: the bar (${row.width}px) leaves room for one more button`);
  }
  assert.deepEqual(errors, []);
});

test('the “press once more” note of a template is fully visible, wherever its group sits in the shelf', options, async t => {
  const {page, errors} = await setup(t, {width: 1024, height: 768});
  await page.locator('.cv-list > .cv-item', {hasText: '가을 소풍'}).locator('.cv-item-open').click();
  await page.locator('.cv-canvas .fe-stage').waitFor();
  await openTool(page, 'layout');
  await page.locator('.fe-shelf-templates').waitFor();
  // 세로로 내려 보는 도구 칸에서 보이는 것 가운데 맨 아래 틀을 고른다(안내가 뜨는 자리와 가장 가깝다)
  const pick = await page.evaluate(() => {
    const shelf = document.querySelector('.fe-tabbody').getBoundingClientRect();
    const tile = [...document.querySelectorAll('.fe-shelf-templates .fe-layout')].filter(el => {
      const r = el.getBoundingClientRect();
      return r.top >= shelf.top && r.bottom <= shelf.bottom - 4;
    }).pop();
    const r = tile.getBoundingClientRect();
    return {id: tile.dataset.layout, x: r.left + r.width / 2, y: r.top + r.height / 2};
  });
  await page.mouse.click(pick.x, pick.y);
  const note = page.locator('.fe-arm-note');
  await note.waitFor();
  const seen = await page.evaluate(() => {
    const note = document.querySelector('.fe-arm-note');
    const range = document.createRange(); range.selectNodeContents(note);
    const text = range.getBoundingClientRect();
    let clip = {left: 0, right: innerWidth};
    for (let node = note.parentElement; node; node = node.parentElement) {
      if (!/auto|scroll|hidden|clip/.test(getComputedStyle(node).overflowX)) continue;
      const r = node.getBoundingClientRect();
      if (!r.width) continue;   // display: contents
      clip = {left: Math.max(clip.left, r.left), right: Math.min(clip.right, r.right)};
    }
    const tile = document.querySelector('.fe-layout.armed').getBoundingClientRect();
    return {text: {left: text.left, right: text.right, top: text.top, bottom: text.bottom}, shelf: document.querySelector('.fe-tabbody').getBoundingClientRect().toJSON(), clip, tile: {x: tile.left + tile.width / 2, y: tile.top + tile.height / 2}};
  });
  assert.ok(seen.text.left >= seen.clip.left - 1 && seen.text.right <= seen.clip.right + 1, `the note text spans ${Math.round(seen.text.left)}–${Math.round(seen.text.right)} inside ${Math.round(seen.clip.left)}–${Math.round(seen.clip.right)}`);
  assert.ok(seen.text.top >= seen.shelf.top && seen.text.bottom <= seen.shelf.bottom, 'the note is inside the visible part of the shelf');
  await shot(page, 'template-note');
  // 같은 자리를 한 번 더 누르면 그 틀로 바뀐다(안내가 누른 틀을 밀어내지 않는다)
  assert.ok(Math.abs(seen.tile.x - pick.x) < 2 && Math.abs(seen.tile.y - pick.y) < 2, 'the armed template stays under the pointer');
  await page.mouse.click(pick.x, pick.y);
  await page.locator('.fe-arm-note').waitFor({state: 'detached'});
  assert.equal(await page.locator('.fe-layout.armed').count(), 0);
  assert.deepEqual(errors, []);
});
