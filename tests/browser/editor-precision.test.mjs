// 정밀 맞춤과 여럿 꾸미기: 맞춤선, 숫자로 적는 자리와 크기, 함께 꾸미기, 긴 글 붙여넣기를 실제 앱에서 본다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile, mkdir} from 'node:fs/promises';
import {resolve, extname, sep} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const repo = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const root = resolve(process.env.MINICAN_HOST_ROOT || repo), base = process.env.MINICAN_HOST_ROOT ? '/minican' : '';
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};
const html = `<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="${base}/src/editor.css"><link rel="stylesheet" href="${base}/app/app.css"><link rel="stylesheet" href="${base}/app/brand.css">
<body class="mc-app"><main id="app"></main><script type="module">
import{startMinican,openSavedDesign,flushSavedDesign}from'${base}/app/app.js';import{newRecord}from'${base}/app/designs.js';import*as store from'${base}/app/store.js';import{markTourSeen,NEWS_KEY}from'${base}/app/tour.js';
store.setStorageName('editor-precision');for(const k of ['home','editor',NEWS_KEY])markTourSeen(k);
const picture=()=>{const c=document.createElement('canvas');c.width=200;c.height=120;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,200,120);x.fillStyle='#c33';x.fillRect(60,30,70,60);return c.toDataURL();};
window.openWith=async items=>{for(const it of items)if(it.url==='sample')it.url=picture();const r=newRecord('16:9');r.name='정밀 맞춤';r.slides=[{id:'pprecision001',bg:'#f6f2e9',items}];await store.putDesign(r);window.designId=r.id;await openSavedDesign(r.id);};
window.saved=async()=>{await flushSavedDesign(window.designId);return (await store.listDesigns()).find(d=>d.id===window.designId).slides[0].items;};
await startMinican({storage:'editor-precision'});window.ready=true;
</script></html>`;
const shape = (n, patch) => ({id: `eprecision${String(n).padStart(3, '0')}`, t: 'shape', shape: 'rect', color: '#d8e8dc', x: 50, y: 50, w: 10, h: 10, ...patch});
const words = (n, patch) => ({id: `eprecision${String(n).padStart(3, '0')}`, t: 'text', text: '글', x: 50, y: 50, w: 20, size: 5, color: '#244c43', ...patch});

async function setup(t, items, viewport = {width: 1440, height: 1000}) {
  const server = createServer(async (req, res) => { try {
    const p = new URL(req.url, 'http://localhost').pathname;
    if (p === '/fixture.html') { res.setHeader('Content-Type', 'text/html;charset=utf-8'); return res.end(html); }
    const f = resolve(root, '.' + decodeURIComponent(p)); if (!f.startsWith(root + sep)) throw Error('path');
    res.setHeader('Content-Type', ({'.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2'})[extname(f)] || 'application/octet-stream'); res.end(await readFile(f));
  } catch { res.writeHead(404); res.end(); } });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const {chromium} = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = await chromium.launch({channel: process.env.MINICAN_BROWSER || 'msedge'});
  const page = await browser.newPage({viewport, reducedMotion: 'reduce'}), errors = [];
  page.setDefaultTimeout(12000); page.on('pageerror', error => errors.push(error.message));
  const origin = `http://127.0.0.1:${server.address().port}`;
  await page.route('**/*', r => r.request().url().startsWith(origin + '/') || /^(data:|blob:|about:)/.test(r.request().url()) ? r.continue() : r.abort());
  const out = resolve(repo, 'work/editor-precision-qa'); await mkdir(out, {recursive: true});
  t.after(async () => { await browser.close(); server.closeAllConnections(); await new Promise(done => server.close(done)); });
  await page.goto(origin + '/fixture.html'); await page.waitForFunction(() => window.ready);
  await page.evaluate(list => window.openWith(list), items);
  const stage = page.locator('.cv-canvas .fe-stage'); await stage.waitFor();
  await page.waitForTimeout(300);
  const at = async (x, y) => { const b = await stage.boundingBox(); return [b.x + b.width * x / 100, b.y + b.height * y / 100]; };
  return {
    page, errors, stage, at, fi: n => page.locator('.cv-canvas .fe-card .fi').nth(n),
    shot: name => page.screenshot({path: resolve(out, `${name}.png`)}),
    saved: () => page.evaluate(() => window.saved()),
    // 장의 % 로 적은 자리에서 자리로 끈다(px: 화면 픽셀로 더 밀 거리). drop 이 거짓이면 놓지 않는다.
    drag: async (from, to, {px = [0, 0], drop = true} = {}) => {
      const a = await at(...from), b = await at(...to);
      await page.mouse.move(...a); await page.mouse.down();
      await page.mouse.move(a[0] + 8, a[1] + 8); await page.mouse.move(b[0] + px[0], b[1] + px[1], {steps: 4});
      if (drop) await page.mouse.up();
    },
    paste: text => page.evaluate(value => { const d = new DataTransfer(); d.setData('text/plain', value); const at = document.activeElement?.isContentEditable ? document.activeElement : document.querySelector('.cv-canvas .fe-stage');
      at.dispatchEvent(new ClipboardEvent('paste', {clipboardData: d, bubbles: true, cancelable: true})); }, text),
    // n 번째 조각이 놓인 상자: 장의 너비 · 높이를 100 으로
    box: n => page.locator('.cv-canvas .fe-card .fi').nth(n).evaluate(node => { const a = node.getBoundingClientRect(), s = node.closest('.fe-stage').getBoundingClientRect();
      return {l: (a.left - s.left) / s.width * 100, r: (a.right - s.left) / s.width * 100, t: (a.top - s.top) / s.height * 100, b: (a.bottom - s.top) / s.height * 100}; }),
    guides: () => page.evaluate(() => ({
      lines: [...document.querySelectorAll('.cv-canvas .fe-line')].map(n => [n.classList.contains('v') ? 'v' : 'h', Math.round(parseFloat(n.style.left && n.classList.contains('v') ? n.style.left : n.style.top) * 100) / 100]),
      gaps: document.querySelectorAll('.cv-canvas .fe-gap').length,
      center: [...document.querySelectorAll('.cv-canvas .fe-guide')].map(n => !n.hidden),
    })),
  };
}
const near = (a, b, e, message = '') => assert.ok(Math.abs(a - b) <= e, `${message} ${a} ≈ ${b}`);

test('dragging snaps to other pieces with a line, Alt keeps it free, and the lines go away', options, async t => {
  const q = await setup(t, [shape(1, {x: 25, y: 20}), shape(2, {x: 60, y: 60}), shape(3, {x: 80, y: 85, lock: true})]);
  await q.drag([60, 60], [25, 60], {px: [4, 0], drop: false});
  assert.deepEqual((await q.guides()).lines.map(l => l[0] + l[1]), ['v20', 'v25', 'v30']);
  await q.shot('move-guides');
  await q.page.mouse.up();
  assert.deepEqual(await q.guides(), {lines: [], gaps: 0, center: [false, false]});
  near((await q.saved())[1].x, 25, .001, 'aligned');
  await q.page.keyboard.press('Control+z');
  near((await q.saved())[1].x, 60, .001, 'one undo');
  await q.page.keyboard.down('Alt');
  await q.drag([60, 60], [25, 60], {px: [4, 0], drop: false});
  assert.deepEqual((await q.guides()).lines, []);
  await q.page.mouse.up(); await q.page.keyboard.up('Alt');
  assert.ok((await q.saved())[1].x > 25.1, 'Alt left it where it was dropped');
  // A locked piece is still something to line up with.
  await q.page.keyboard.press('Control+z');
  await q.drag([60, 60], [60, 85], {px: [0, -4]});
  near((await q.saved())[1].y, 85, .001);
  assert.deepEqual(q.errors, []);
});

test('equal gaps, moving several pieces together and lining up while the page is enlarged', options, async t => {
  const q = await setup(t, [shape(1, {x: 15, y: 40}), shape(2, {x: 75, y: 40}), shape(3, {x: 40, y: 75}), shape(4, {x: 58, y: 75, h: 6})]);
  await q.drag([40, 75], [45, 40], {px: [3, 2], drop: false});
  assert.equal((await q.guides()).gaps, 2);
  assert.deepEqual(await q.page.evaluate(() => ['.fe-grow-box', '.fe-left', '.fe-wide'].map(c => getComputedStyle(document.querySelector('.cv-canvas ' + c)).visibility)), ['hidden', 'hidden', 'hidden'], 'nothing covers the gap marks');
  await q.shot('equal-gaps');
  await q.page.mouse.up();
  assert.equal(await q.page.evaluate(() => getComputedStyle(document.querySelector('.cv-canvas .fe-wide')).visibility), 'visible');
  let items = await q.saved(); near(items[2].x, 45, .001); near(items[2].y, 40, .001);
  await q.page.keyboard.press('Control+z');
  // Two together: their shared left edge meets the first piece's left edge.
  await q.page.keyboard.press('Escape');
  await q.fi(2).click(); await q.fi(3).click({modifiers: ['Shift']});
  await q.drag([40, 75], [15, 75], {px: [4, 0]});
  items = await q.saved(); near(items[2].x, 15, .001); near(items[3].x, 33, .001, 'the distance between them stays');
  await q.page.keyboard.press('Control+z'); await q.page.keyboard.press('Escape');
  // Enlarged: the same six pixels are a smaller share of the page.
  const size = () => q.page.evaluate(() => document.querySelector('.cv-canvas .fe-stage').getBoundingClientRect().width), fit = await size();
  await q.fi(2).click(); await q.page.keyboard.press('Control+Equal'); await q.page.keyboard.press('Control+Equal');      // 고른 조각을 가운데에 두고 커진다
  await q.page.waitForFunction(w => document.querySelector('.cv-canvas .fe-stage').getBoundingClientRect().width > w * 1.4, fit);
  const width = await size() / fit;
  assert.ok(width > 1.4, `enlarged ${width}`);
  await q.drag([40, 75], [15, 75], {px: [4, 0]});
  near((await q.saved())[2].x, 15, .001, 'lined up while enlarged');
  await q.page.keyboard.press('Control+z');
  await q.drag([40, 75], [15, 75], {px: [9, 0]});
  assert.ok((await q.saved())[2].x > 15.2, 'nine pixels away is free');
  assert.deepEqual(q.errors, []);
});

test('resizing meets another edge from every side handle and keeps the far side', options, async t => {
  const q = await setup(t, [shape(1, {x: 80, y: 20, w: 10, h: 10}), shape(2, {x: 50, y: 60, w: 20, h: 20})]);
  const pull = async (cls, dx, dy) => {
    await q.fi(1).click();
    const b = await q.page.locator(`.cv-canvas .fe-h.fe-${cls}`).boundingBox(), s = await q.stage.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
    await q.page.mouse.move(x, y); await q.page.mouse.down(); await q.page.mouse.move(x + 6 * Math.sign(dx), y + 6 * Math.sign(dy));
    await q.page.mouse.move(x + dx * s.width / 100, y + dy * s.height / 100, {steps: 4});
    const seen = await q.guides(); if (cls === 'wide') await q.shot('resize-guides');
    await q.page.mouse.up(); return seen;
  };
  assert.ok((await pull('wide', 15.3, 0)).lines.some(l => l[0] === 'v' && l[1] === 75), 'the caught edge shows a line');
  let it = (await q.saved())[1]; near(it.x + it.w / 2, 75, .06); near(it.x - it.w / 2, 40, .06);
  await q.page.keyboard.press('Control+z');
  await pull('left', -10, 0); it = (await q.saved())[1]; near(it.x + it.w / 2, 60, .06, 'the right side stays'); near(it.w, 30, .4);
  await q.page.keyboard.press('Control+z');
  await pull('top', 0, -25.4); it = (await q.saved())[1]; near(it.y + it.h / 2, 70, .06, 'the bottom stays'); near(it.y - it.h / 2, 25, .06);
  // The same while the page is enlarged, also when it grows in the middle of the pull.
  await q.page.keyboard.press('Control+z');
  const grow = k => q.page.evaluate(by => { const s = document.querySelector('.cv-canvas .fe-stage'), w = s.getBoundingClientRect().width; s.style.width = s.style.maxWidth = `${w * by}px`; s.style.flex = 'none'; s.style.maxHeight = 'none'; }, k);
  await grow(1.2);
  assert.ok((await pull('wide', 15.3, 0)).lines.some(l => l[0] === 'v' && l[1] === 75));
  it = (await q.saved())[1]; near(it.x + it.w / 2, 75, .06); near(it.x - it.w / 2, 40, .06);
  await q.page.keyboard.press('Control+z'); await q.fi(1).click();
  const b = await q.page.locator('.cv-canvas .fe-h.fe-wide').boundingBox();
  await q.page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await q.page.mouse.down(); await q.page.mouse.move(b.x + 20, b.y + 5);
  await grow(1.1); await q.page.mouse.move(...await q.at(75.3, 60), {steps: 3}); await q.page.mouse.up();
  it = (await q.saved())[1]; near(it.x + it.w / 2, 75, .06, 'caught after growing'); near(it.x - it.w / 2, 40, .06, 'the far side stays');
  assert.deepEqual(q.errors, []);
});

test('typing numbers moves, sizes and turns one piece, one undo each', options, async t => {
  const q = await setup(t, [shape(1, {x: 50, y: 50, w: 20, h: 20}), words(2, {text: '줄이 바뀌는 조금 긴 글이에요', x: 30, y: 20, w: 40, align: 'l'})]);
  await q.fi(0).click();
  await q.page.locator('.cv-properties .fe-tools').getByRole('button', {name: /^위치/}).click();
  const field = key => q.page.locator(`.fe-frame-input[data-frame="${key}"]`);
  assert.deepEqual(await Promise.all(['x', 'y', 'w', 'h', 'rot'].map(k => field(k).inputValue())), ['40', '40', '20', '20', '0']);
  await q.shot('number-fields');
  await field('x').fill('10'); await field('x').press('Tab');
  assert.equal(await q.page.evaluate(() => document.activeElement.dataset.frame), 'y', 'Tab goes on to the next number');
  await field('w').fill('30'); await field('w').press('Enter');
  let it = (await q.saved())[0]; assert.deepEqual([it.x, it.w, it.y], [25, 30, 50]);
  await field('rot').fill('88'); await field('rot').press('Enter');
  assert.equal((await q.saved())[0].rot, 88);
  await field('rot').press('Control+z'); assert.equal((await q.saved())[0].rot || 0, 0);
  // Undo lets go of the piece, as everywhere in the editor: pick it again to go on.
  const reopen = async () => { await q.fi(0).click(); await q.page.locator('.cv-properties .fe-tools').getByRole('button', {name: /^위치/}).click(); };
  await reopen();
  await field('w').press('Control+z'); assert.equal((await q.saved())[0].w, 20);
  await reopen();
  await field('h').press('ArrowUp'); await field('h').press('Shift+ArrowUp');
  assert.equal((await q.saved())[0].h, 31);
  await field('h').fill('아무거나'); await field('h').press('Enter');
  assert.equal(await field('h').inputValue(), '31', 'something that is not a number is put back');
  await field('w').fill('999'); await field('w').press('Enter');
  assert.equal(await field('w').inputValue(), '140', 'the limit is shown');
  // A half typed number is kept for the piece it was typed for.
  await field('w').fill('12'); await q.fi(1).click();
  const items = await q.saved(); assert.equal(items[0].w, 12); assert.equal(items[1].w, 40);
  if (!(await field('h').count())) await q.page.locator('.cv-properties .fe-tools').getByRole('button', {name: /^위치/}).click();
  assert.equal(await field('h').isDisabled(), true, 'a text box decides its own height');
  const top = await field('y').inputValue(), left = await field('x').inputValue();
  await field('w').fill('15'); await field('w').press('Enter');
  assert.deepEqual([await field('x').inputValue(), await field('y').inputValue()], [left, top], 'the top left stays while the words wrap');
  assert.deepEqual(q.errors, []);
});

test('several pieces are styled together, only where it fits, and undone in one step', options, async t => {
  const q = await setup(t, [words(1, {x: 20, y: 20, size: 5}), words(2, {x: 50, y: 20, size: 8, bold: true}), shape(3, {x: 80, y: 20}), words(4, {x: 20, y: 80, lock: true}),
    {id: 'eprecision005', t: 'emoji', ch: '🐱', x: 50, y: 70, w: 12}]);
  await q.stage.focus(); await q.page.keyboard.press('Control+a');
  const bar = q.page.locator('.cv-properties .fe-tools');
  assert.doesNotMatch(await bar.innerText(), /null/);
  assert.equal(await bar.locator('.fe-size-exact').inputValue(), '');
  assert.equal(await bar.getByRole('button', {name: '굵게', exact: true}).getAttribute('aria-pressed'), 'mixed');
  await q.shot('many-bar');
  const plain = list => list.map(({t, color, size, bold, op, x, y, w}) => ({t, color, size, bold: !!bold, op: op ?? 100, x, y, w}));
  const before = await q.saved();
  await bar.getByRole('button', {name: '글자 모두 크게'}).click();
  let items = await q.saved(); assert.deepEqual(items.map(i => i.size), [6, 9, undefined, 5, undefined]);
  await bar.locator('.fe-size-exact').fill('7'); await bar.locator('.fe-size-exact').press('Enter');
  items = await q.saved(); assert.deepEqual(items.map(i => i.size), [7, 7, undefined, 5, undefined]);
  await q.page.keyboard.press('Control+z'); await q.page.keyboard.press('Control+z');
  assert.deepEqual(plain(await q.saved()), plain(before), 'two changes, two undos');
  await q.stage.focus(); await q.page.keyboard.press('Control+a');
  await bar.getByRole('button', {name: '함께 색 바꾸기'}).click();
  await q.shot('many-color');
  await q.page.locator('.cv-properties .fe-pop .fe-sw').nth(3).click();
  items = await q.saved(); assert.equal(items[0].color, items[2].color); assert.notEqual(items[0].color, before[0].color);
  assert.equal(items[3].color, before[3].color, 'a locked piece is left alone');
  await bar.getByRole('button', {name: '투명도'}).click();
  const slider = q.page.locator('.cv-properties .fe-pop input[type=range]');
  await slider.focus(); await slider.press('ArrowLeft'); await slider.press('ArrowLeft');
  items = await q.saved(); assert.deepEqual(items.map(i => i.op ?? 100), [90, 90, 90, 100, 90]);
  await q.stage.focus(); await q.page.keyboard.press('Control+a'); await q.page.keyboard.press('Control+b');
  items = await q.saved(); assert.deepEqual([items[0].bold, items[1].bold], [true, true]);
  assert.equal(await bar.getByRole('button', {name: '굵게', exact: true}).getAttribute('aria-pressed'), 'true');
  assert.deepEqual(q.errors, []);
});

test('long pasted text arrives whole, and too much text is refused rather than cut', options, async t => {
  const q = await setup(t, [shape(1, {x: 90, y: 90, w: 5, h: 5})]);
  const {paste} = q;
  const long = '봄이 오면 학교 앞 나무에 새잎이 돋아요. '.repeat(30).trim();
  await paste(long);
  let items = await q.saved(); assert.equal(items.length, 2); assert.equal(items[1].text, long);
  const seen = await q.fi(1).evaluate(n => { const a = n.getBoundingClientRect(), s = n.closest('.fe-stage').getBoundingClientRect(); return [a.top - s.top, s.bottom - a.bottom]; });
  assert.ok(seen.every(v => v >= -1), `fits on the page ${seen}`);
  await q.page.waitForTimeout(1200); await q.shot('long-paste');
  await q.page.keyboard.press('Control+z'); assert.equal((await q.saved()).length, 1);
  const huge = Array.from({length: 60}, (_, i) => `${i + 1}번째 문단. ${'글자를 하나도 버리지 않아요. '.repeat(8).trim()}`).join('\n');
  await paste(huge);
  await q.page.locator('text=넣지 않았어요').first().waitFor();
  assert.equal((await q.saved()).length, 1, 'more than one page can show is not piled up');
  // Inside a box being edited: refused whole, nothing half pasted.
  await paste('짧은 글'); await q.fi(1).dblclick();
  await paste('가'.repeat(5000));
  await q.page.locator('text=복사한 글은 그대로 있으니').first().waitFor();
  await q.page.keyboard.press('Escape');
  assert.equal((await q.saved())[1].text, '짧은 글');
  await paste('가'.repeat(170 * 4096)); assert.equal((await q.saved()).length, 2, 'nothing is inserted when it cannot all fit');
  assert.deepEqual(q.errors, []);
});

test('a long list is laid out side by side, and text longer than the page starts at its top', options, async t => {
  const q = await setup(t, [], {width: 1366, height: 768});
  const list = Array.from({length: 80}, (_, i) => `${i + 1}. 활동 안내`).join('\n');
  await q.paste(list);
  let items = await q.saved(); assert.ok(items.length > 1 && items.length <= 5, `${items.length} boxes`);
  assert.equal(items.map(i => i.text).join('\n'), list);
  assert.equal(new Set(items.map(i => i.size)).size, 1);
  const boxes = await Promise.all(items.map((_, n) => q.box(n)));
  boxes.forEach((b, n) => { assert.ok(b.l >= 0 && b.r <= 100 && b.t >= 0 && b.b <= 100, JSON.stringify(b)); if (n) assert.ok(b.l >= boxes[n - 1].r, 'no box covers another'); });
  await q.page.waitForTimeout(500); await q.shot('long-list');
  await q.page.keyboard.press('Control+z'); assert.equal((await q.saved()).length, 0, 'one undo');
  // A short class list has fewer than 120 letters but more lines than the page can show at the usual size.
  const names = Array.from({length: 24}, (_, i) => `학생${i + 1}`).join('\n'); await q.paste(names);
  items = await q.saved(); assert.equal(items.map(i => i.text).join('\n'), names);
  for (const n of items.keys()) { const b = await q.box(n); assert.ok(b.t >= 0 && b.b <= 100, JSON.stringify(b)); }
  await q.page.keyboard.press('Control+z');
  const prose = '선생님이 붙여 넣은 긴 글이에요. '.repeat(Math.floor(4096 / 19)).trim(); assert.ok(prose.length > 4000 && prose.length <= 4096);
  await q.paste(prose);
  items = await q.saved(); assert.equal(items.length, 1); assert.equal(items[0].text, prose);
  let b = await q.box(0); near(b.t, 4, 1, 'the beginning shows'); assert.ok(b.b > 150);
  await q.page.locator('text=장 밖으로 넘쳐요').first().waitFor();
  await q.page.waitForTimeout(300); await q.shot('long-prose');
  // A new letter size or width changes the number of lines: the beginning stays.
  const knob = await q.page.locator('.cv-canvas .fe-sel .fe-scale.ne').boundingBox(), kx = knob.x + knob.width / 2, ky = knob.y + knob.height / 2;
  await q.page.mouse.move(kx, ky); await q.page.mouse.down(); await q.page.mouse.move(kx - 10, ky); await q.page.mouse.move(kx - 200, ky, {steps: 4}); await q.page.mouse.up();
  b = await q.box(0); near(b.t, 4, 1, 'narrower'); assert.ok(b.r < 80, JSON.stringify(b));
  await q.page.keyboard.press('Control+z'); await q.fi(0).click({position: {x: 40, y: 20}});
  const small = q.page.locator('.cv-properties .fe-size'); await small.getByRole('button').first().click();
  b = await q.box(0); near(b.t, 4, 1, 'smaller letters');
  await q.page.keyboard.press('Control+z'); await q.fi(0).click({position: {x: 40, y: 20}});
  // Touching it keeps it where it is, it can be pulled up to its end, and cutting it down leaves the top on the page.
  await q.stage.focus(); await q.page.keyboard.press('ArrowRight'); b = await q.box(0); near(b.t, 4, 1, 'an arrow key does not pull it off the page');
  for (let i = 0; i < 6; i++) await q.drag([50, 90], [50, 10], {px: [0, 0]});
  b = await q.box(0); assert.ok(b.b >= 85 && b.b <= 100, `the end can be reached ${JSON.stringify(b)}`);
  for (let i = 0; i < 6; i++) await q.drag([50, 10], [50, 90]);
  b = await q.box(0); assert.ok(b.t >= 0 && b.t <= 15, `and the beginning again ${JSON.stringify(b)}`); const top = b.t;
  await q.fi(0).evaluate(n => n.closest('.fe-stage').focus()); await q.page.keyboard.press('Enter');
  await q.page.keyboard.insertText('첫 줄만 남겼어요'); await q.page.keyboard.press('Escape');
  b = await q.box(0); near(b.t, top, 1.5, 'the shortened box stays where its beginning was');
  assert.deepEqual(q.errors, []);
});

test('long text pasted into a box shrinks to the page, and at the pointer it stays on the page', options, async t => {
  const q = await setup(t, [words(1, {x: 50, y: 30, w: 80, size: 7, text: '제목'})], {width: 1366, height: 768});
  await q.fi(0).dblclick(); await q.page.keyboard.press('Control+End');
  const long = '봄이 오면 학교 앞 나무에 새잎이 돋아요. '.repeat(20).trim();
  await q.paste(long);
  await q.page.locator('text=글자를 줄였어요').first().waitFor();
  let b = await q.box(0); assert.ok(b.t >= 0 && b.b <= 100, JSON.stringify(b));
  await q.page.keyboard.press('End'); await q.page.keyboard.type('!'); await q.page.keyboard.press('Escape');
  assert.equal((await q.saved())[0].text.replace('!', ''), '제목' + long);
  b = await q.box(0); assert.ok(b.t >= 0 && b.b <= 100, JSON.stringify(b)); await q.shot('paste-in-box');
  await q.page.keyboard.press('Control+z'); const it = (await q.saved())[0]; assert.deepEqual([it.text, it.size, it.y], ['제목', 7, 30], 'one undo');
  await q.page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await q.page.evaluate(v => navigator.clipboard.writeText(v), long.slice(0, 300).trim());
  await q.page.mouse.click(...await q.at(12, 88), {button: 'right'});
  await q.page.getByText('붙여넣기', {exact: false}).first().click(); await q.fi(1).waitFor();
  b = await q.box(1); assert.ok(b.l >= -.1 && b.t >= -.1 && b.r <= 100.1 && b.b <= 100.1, JSON.stringify(b));
  assert.deepEqual(q.errors, []);
});

test('passing 120 letters does not change how the words look, and going back leaves an ordinary box', options, async t => {
  const q = await setup(t, [words(1, {x: 50, y: 25, w: 80, size: 4, text: '가'.repeat(119)}), words(2, {x: 50, y: 70, w: 80, size: 4, bold: true, text: '나'.repeat(119), runs: [{s: 0, e: 3, b: false}]}),
    words(3, {x: 50, y: 95, w: 40, size: 3, layout: 'slide', text: '가져온 글'})]);
  const weight = n => q.fi(n).evaluate(e => [e, ...e.querySelectorAll('.fi-run')].map(k => getComputedStyle(k).fontWeight));
  const before = [await weight(0), await weight(1)]; assert.deepEqual(before, [['500'], ['900', '500']]); assert.deepEqual(await weight(2), ['400']);
  for (const n of [0, 1]) {
    await q.fi(n).dblclick(); await q.page.keyboard.press('Control+End'); await q.page.keyboard.type('더 쓴 글');
    assert.deepEqual(await weight(n), before[n], 'while typing'); await q.page.keyboard.press('Escape');
    assert.deepEqual(await weight(n), before[n], 'after typing');
    let it = (await q.saved())[n]; assert.deepEqual([it.text.length, it.layout, it.long], [124, 'slide', true]);
    await q.page.keyboard.press('Escape'); await q.fi(n).dblclick(); await q.page.keyboard.press('Control+End');
    for (let i = 0; i < 6; i++) await q.page.keyboard.press('Backspace');
    await q.page.keyboard.press('Escape');
    it = (await q.saved())[n]; assert.deepEqual([it.text.length, it.layout, it.long, it.hangingPunct], [118, undefined, undefined, undefined]);
    assert.deepEqual(await weight(n), before[n]); await q.page.keyboard.press('Escape');
  }
  assert.deepEqual(q.errors, []);
});

test('composing Korean at the limit never pushes out words written before', options, async t => {
  const start = '시작이에요. ' + '가'.repeat(4076) + '끝이에요.'; assert.equal(start.length, 4088);
  const q = await setup(t, [words(1, {x: 50, y: 50, w: 90, size: 1, layout: 'slide', long: true, hangingPunct: false, text: start})]);
  const ime = await q.page.context().newCDPSession(q.page);
  const compose = async word => { for (let i = 1; i <= word.length; i++) await ime.send('Input.imeSetComposition', {text: word.slice(0, i), selectionStart: i, selectionEnd: i}); await ime.send('Input.insertText', {text: word}); };
  await q.fi(0).dblclick(); await q.page.keyboard.press('Control+Home');
  for (const word of ['안녕', '하세요', '선생님', '반가워요']) await compose(word);
  await q.page.locator('text=4,096자까지').first().waitFor();
  const shown = await q.fi(0).innerText(); assert.equal(shown.length, 4096);
  assert.ok(shown.startsWith('안녕하세요선생님') && shown.endsWith(start), 'only the letters over the limit are left out');
  await q.page.keyboard.press('Escape');
  assert.equal((await q.saved())[0].text, shown, 'what was on screen is what is saved');
  assert.deepEqual(q.errors, []);
});

test('typing past the usual length keeps every letter, on the page and after saving', options, async t => {
  const q = await setup(t, [words(1, {w: 60, text: '시작'})]);
  await q.fi(0).dblclick(); await q.page.keyboard.press('End');
  const more = '가나다라마바사아자차'.repeat(16);
  await q.page.keyboard.insertText(more.slice(0, 80)); await q.page.keyboard.insertText(more.slice(80)); await q.page.keyboard.press('Escape');
  const it = (await q.saved())[0];
  assert.equal(it.text, '시작' + more); assert.equal(it.layout, 'slide');
  assert.equal(await q.fi(0).innerText(), it.text);
  assert.deepEqual(q.errors, []);
});

test('background removal sliders have room to be dragged', options, async t => {
  const q = await setup(t, [{id: 'eprecision001', t: 'image', url: 'sample', x: 50, y: 50, w: 40, h: 40}]);
  await q.fi(0).click();
  await q.page.locator('.cv-properties').getByRole('button', {name: '배경 제거', exact: true}).click();
  await q.page.locator('.fe-cut-side input[type=range]').first().waitFor();
  const single = q.page.locator('.fe-cut-side').getByRole('button', {name: /단색/}); if (await single.count()) await single.first().click();
  await q.page.waitForTimeout(300);
  const widths = await q.page.locator('.fe-cut-side input[type=range]').evaluateAll(list => list.map(n => Math.round(n.getBoundingClientRect().width)));
  await q.shot('cut-sliders');
  assert.ok(widths.length >= 2 && widths.every(w => w >= 100), `slider widths ${widths}`);
  assert.deepEqual(q.errors, []);
});

test('a piece a colleague is holding is left alone when several are styled, and their change keeps the selection', options, async t => {
  const q = await setup(t, []);
  await q.page.evaluate(async base => {
    const {createEditor} = await import(base + '/src/editor.js');
    document.body.className = ''; document.body.innerHTML = '<div class="room" style="position:fixed;left:0;top:0;width:800px"></div><div class="tools" style="position:fixed;right:0;top:0;width:400px;height:100%;overflow:auto"></div>';
    const editor = window.solo = createEditor({lockedBy: it => window.held === it.id ? '친구' : ''}); document.querySelector('.room').append(editor.stage); document.querySelector('.tools').append(editor.toolbar);
    const item = (n, x) => ({id: 'esolopiece00' + n, t: 'shape', shape: 'rect', x, y: 50, w: 12, h: 12, color: '#111111'});
    editor.setDesign({bg: '#ffffff', items: [item(1, 20), item(2, 50), item(3, 80)]});
  }, base);
  const stage = q.page.locator('.room .fe-stage'), colors = () => q.page.evaluate(() => window.solo.getDesign().items.map(i => i.color));
  await stage.focus(); await q.page.keyboard.press('Control+a');
  await q.page.evaluate(() => { window.held = 'esolopiece002'; });
  await q.page.locator('.tools').getByRole('button', {name: '함께 색 바꾸기'}).click();
  await q.page.locator('.tools .fe-pop .fe-sw').nth(3).click();
  let now = await colors(); assert.equal(now[1], '#111111'); assert.equal(now[0], now[2]); assert.notEqual(now[0], '#111111');
  // The colleague moves their piece: my selection of the other two stays.
  await q.page.evaluate(() => {
    const d = structuredClone(window.solo.getDesign()); d.items[1].y = 20;
    window.solo.merge(d, {items: new Map([['esolopiece002', d.items[1]]])});
  });
  assert.match(await q.page.locator('.tools .fe-count').innerText(), /2개/);
  await q.page.locator('.tools .fe-pop .fe-sw').nth(5).click();
  now = await colors(); assert.equal(now[0], now[2]); assert.equal(now[1], '#111111');
  assert.equal(await q.page.evaluate(() => window.solo.getDesign().items[1].y), 20);
  assert.deepEqual(q.errors, []);
});

test('the shared styling bar fits a narrow screen', options, async t => {
  const q = await setup(t, [words(1, {x: 20, y: 20}), words(2, {x: 50, y: 20, size: 8}), shape(3, {x: 80, y: 20})], {width: 390, height: 844});
  await q.stage.focus(); await q.page.keyboard.press('Control+a');
  await q.page.locator('.cv-properties-toggle').click();
  await q.page.locator('.cv-properties .fe-size-exact').waitFor();
  await q.page.waitForTimeout(400); await q.shot('many-bar-390');
  const wide = await q.page.locator('.cv-properties .fe-tools').evaluate(n => [...n.querySelectorAll('button,select,input')].filter(k => k.getBoundingClientRect().width).every(k => k.getBoundingClientRect().right <= innerWidth + 1));
  assert.ok(wide, 'every control is inside the screen');
  assert.equal(await q.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.deepEqual(q.errors, []);
});

test('dragging stays smooth with 160 pieces on the page', options, async t => {
  const many = Array.from({length: 160}, (_, i) => shape(i, {layout: 'slide', x: 4 + (i % 16) * 6.1, y: 5 + Math.floor(i / 16) * 9.6, w: 4, h: 6}));
  const q = await setup(t, many);
  const start = await q.at(many[70].x, many[70].y);
  await q.page.mouse.move(...start); await q.page.mouse.down(); await q.page.mouse.move(start[0] + 8, start[1] + 8);
  const cost = await q.page.evaluate(async ([x, y]) => {
    const stage = document.querySelector('.cv-canvas .fe-stage'), times = [];
    for (let i = 0; i < 120; i++) {
      const began = performance.now();
      stage.dispatchEvent(new PointerEvent('pointermove', {bubbles: true, pointerId: 1, clientX: x + 10 + i, clientY: y + 10 + i / 2}));
      stage.getBoundingClientRect(); times.push(performance.now() - began);
      if (i % 10 === 0) await new Promise(requestAnimationFrame);
    }
    times.sort((a, b) => a - b); return {median: times[60], p95: times[114]};
  }, start);
  await q.page.mouse.up();
  t.diagnostic(`move cost ms ${JSON.stringify(cost)}`);
  assert.ok(cost.median < 16, `median ${cost.median}`);
  assert.notEqual((await q.saved())[70].x, many[70].x, 'the piece really moved');
  assert.deepEqual(q.errors, []);
});
