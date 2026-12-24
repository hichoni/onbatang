import {openTool,pickPage} from './open-tool.mjs';
// 증발과 응결 · 함께 등장할 묶음(브라우저): 움직임 칸에서 고르고, 되돌리고, 복사해 붙이고, 온바탕 파일로 옮겨도 남으며
// 발표 · 공유 링크 재생기 · 영상에서 같은 모습으로 움직이는지. 바깥 요청은 없다. MINICAN_PLAYWRIGHT_PATH 가 없으면 건너뛴다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};
const shape = (n, shape, x, y, w, h, color, more = {}) => ({id: 'ewater000' + n, t: 'shape', shape, x, y, w, h, color, ...more});
const water = {id: 'pwater0001', bg: '#122d3e', items: [
  shape(1, 'blob', 18, 72, 26, 14, '#45b6c7'), shape(2, 'dots', 50, 36, 18, 26, '#a0e3e1', {rot: 20}), shape(3, 'drop', 74, 66, 12, 26, '#75d4e4'),
  shape(4, 'drop', 89, 62, 9, 20, '#75d4e4', {rot: 15, fx: true}), shape(5, 'cloud', 82, 26, 24, 22, '#dfe9f2'), shape(6, 'arrow', 33, 54, 12, 8, '#ffd43b', {rot: -40})]};
const text = (id, value, x, y, more = {}) => ({id, t: 'text', text: value, x, y, w: 40, size: 5, color: '#222222', an: 'fade', aw: true, ...more});
const words = {id: 'pgroup0001', bg: '#ffffff', items: [text('egroup0001', '개념 이름', 30, 30), text('egroup0002', '따로 나오는 글', 50, 80), text('egroup0003', '설명 글', 70, 55)]};
const home = (storage, slides) => `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><body class="mc-app"><main id="app"></main><script type="module">
import {startMinican,openSavedDesign,flushSavedDesign} from '/app/app.js';import {newRecord} from '/app/designs.js';import {putDesign,getDesign,listDesigns,setStorageName} from '/app/store.js';
try{for(const k of ['editor','news-0.45','home'])localStorage.setItem('onbatang-tour-seen-v1:'+k,'1');}catch{}
setStorageName('${storage}');window.readSaved=async()=>{const [r]=await listDesigns();await flushSavedDesign(r.id);return getDesign(r.id);};
${slides ? `const seed=newRecord('16:9');seed.name='물의 여행';seed.slides=${JSON.stringify(slides)};await putDesign(seed);` : ''}
await startMinican({storage:'${storage}'});${slides ? 'await openSavedDesign(seed.id);' : ''}window.ready=true;
</script>`;
const stage = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/player.css"><body style="margin:0;background:#000"><main id="stage" style="--ob-player-height:540px"></main><script type="module">window.ready=true;</script>`;

async function setup(t, pages) {
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname;
      if (pages[path]) { res.setHeader('Content-Type', 'text/html'); return res.end(pages[path]); }
      const f = resolve(root, '.' + decodeURIComponent(path));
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
  const origin = `http://127.0.0.1:${server.address().port}`, errors = [];
  const context = await browser.newContext({acceptDownloads: true, viewport: {width: 1366, height: 900}});
  await context.route('**/*', route => /^https?:/.test(route.request().url()) && !route.request().url().startsWith(origin + '/') ? route.abort() : route.continue());
  return {errors, open: async path => {
    const page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(origin + path);
    await page.waitForFunction(() => window.ready);
    return page;
  }};
}
const kinds = page => page.locator('select').filter({has: page.locator('option', {hasText: '조합 효과'})}).first();
const groups = async page => (await page.evaluate(() => window.readSaved())).slides[1].items.map(it => [it.text, it.awGroup || 0]);
const flowing = page => page.evaluate(() => document.getAnimations().filter(a => a.effect?.getTiming().duration === 9400).length);
const seen = page => page.evaluate(() => [...document.querySelectorAll('.cv-show .fe-card')].at(-1).querySelectorAll('.fi-text').length
  && [...[...document.querySelectorAll('.cv-show .fe-card')].at(-1).querySelectorAll('.fi-text')].filter(n => n.style.visibility !== 'hidden').map(n => n.textContent));

test('choose both in the motion panel, undo, copy and paste, move them in a file and present them', options, async t => {
  const {open, errors} = await setup(t, {'/a.html': home('water-a', [water, words]), '/b.html': home('water-b', null)});
  const page = await open('/a.html');

  // 증발과 응결: 웅덩이 · 점무늬 · 물방울이 있는 장에서만 고를 수 있다.
  await openTool(page, 'motion');
  await kinds(page).selectOption({label: '조합 효과'});
  await page.locator('[data-group="combo"] .fe-mo[data-motion="waterphase"]').click();
  await page.waitForFunction(() => document.getAnimations().some(a => a.effect?.getTiming().duration === 9400));
  await pickPage(page, '.cv-slide[data-slide="1"]');
  await page.locator('.cv-canvas .fe-stage .fi-text', {hasText: '개념 이름'}).waitFor();
  await openTool(page, 'motion');
  await kinds(page).selectOption({label: '조합 효과'});
  assert.equal(await page.locator('[data-group="combo"] .fe-mo[data-motion="waterphase"]').count(), 0, 'a slide without the pieces does not offer it');
  assert.equal((await page.evaluate(() => window.readSaved())).slides[0].pa, 'waterphase');

  // 함께 등장할 묶음: 두 글을 같은 묶음으로. 되돌리기 · 다시 하기.
  const join = async name => {
    const shelf = page.getByRole('button', {name: '도구 칸 닫기', exact: true});
    if (await shelf.isVisible()) await shelf.click();
    await page.locator('.cv-canvas .fe-stage .fi-text', {hasText: name}).click();
    await openTool(page, 'motion');
    await kinds(page).selectOption({label: `고른 조각 · 텍스트: ${name}`});
    await page.getByLabel('함께 등장할 묶음').selectOption('3');
  };
  await join('개념 이름'); await join('설명 글');
  assert.deepEqual(await groups(page), [['개념 이름', 3], ['따로 나오는 글', 0], ['설명 글', 3]]);
  await kinds(page).selectOption({label: '재생 차례'});
  assert.deepEqual(await page.locator('.fe-timeline .fe-tl-step').allTextContents(), ['누름 1', '누름 1', '누름 2']);
  await page.getByRole('button', {name: '도구 칸 닫기', exact: true}).click();
  await page.keyboard.press('Control+z');
  assert.deepEqual((await groups(page)).at(-1), ['설명 글', 0]);
  await page.keyboard.press('Control+Shift+z');
  assert.deepEqual((await groups(page)).at(-1), ['설명 글', 3]);

  // 복사해 붙인 글도 같은 묶음이다. 되돌려 지운다.
  await page.locator('.cv-canvas .fe-stage .fi-text', {hasText: '설명 글'}).click();
  await page.keyboard.press('Control+c'); await page.keyboard.press('Control+v');
  await page.waitForFunction(() => document.querySelectorAll('.cv-canvas .fe-stage .fi-text').length === 4);
  assert.deepEqual((await groups(page)).at(-1), ['설명 글', 3]);
  await page.keyboard.press('Control+z');
  assert.equal((await groups(page)).length, 3);

  // 온바탕 파일로 다른 기기(빈 저장소)에 옮겨도 그대로 남는다.
  await page.locator('.cv-down-btn').click();
  await page.locator('.cv-down-format[data-type=onbatang]').click();
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('[data-download-save]').click()]);
  const other = await open('/b.html');
  if (!await other.locator('[data-onbatang-file-open]').isVisible()) await other.locator('[data-home-menu=import] > summary').click();
  const [chooser] = await Promise.all([other.waitForEvent('filechooser'), other.locator('[data-onbatang-file-open]').click()]);
  await chooser.setFiles(await download.path());
  await other.waitForFunction(() => document.querySelector('input.cv-name')?.value === '물의 여행');
  assert.deepEqual(await groups(other), [['개념 이름', 3], ['따로 나오는 글', 0], ['설명 글', 3]]);
  assert.equal((await other.evaluate(() => window.readSaved())).slides[0].pa, 'waterphase');

  // 그 기기의 발표: 물이 움직이고, 다음 장에서는 한 번 눌러 두 글이 함께 나온다.
  await other.locator('.cv-show-btn').click(); await other.locator('.cv-show').waitFor();
  await other.waitForFunction(() => document.querySelector('.cv-show svg circle')?.getAnimations().length);
  assert.ok(await flowing(other) >= 20, 'sixteen drops of water, the pool, the drops and the cloud');
  await other.keyboard.press('ArrowRight');
  await other.waitForFunction(() => document.querySelector('.cv-show-count')?.textContent === '2 / 2');
  await other.waitForTimeout(500);
  assert.deepEqual(await seen(other), []);
  await other.keyboard.press('ArrowRight');
  assert.deepEqual(await seen(other), ['개념 이름', '설명 글']);
  await other.keyboard.press('ArrowRight');
  assert.deepEqual(await seen(other), ['개념 이름', '따로 나오는 글', '설명 글']);
  assert.deepEqual(errors, []);
});

test('the shared-link player and the video show the same motion', options, async t => {
  const {open, errors} = await setup(t, {'/stage.html': stage});
  const page = await open('/stage.html');
  const slides = [{...water, pa: 'waterphase'}, {...words, items: words.items.map((it, i) => i === 1 ? it : {...it, awGroup: 4})}];
  const played = await page.evaluate(async slides => {
    const {mountPlayer} = await import('/app/player.js');
    const left = [], player = mountPlayer(document.getElementById('stage'), {slides, aspect: 16 / 9, onChange: c => left.push([c.at, c.left])});
    await new Promise(r => setTimeout(r, 100));
    const flowing = document.getAnimations().filter(a => a.effect?.getTiming().duration === 9400).length;
    player.go(1); player.next(); player.next();
    const out = {flowing, left: left.slice(-3), more: player.next()};
    player.destroy();
    return out;
  }, slides);
  assert.ok(played.flowing >= 20);
  assert.deepEqual(played.left, [[1, 2], [1, 1], [1, 0]], 'the pair counts as one press');
  assert.equal(played.more, false);

  // 영상: 발표 화면의 움직임을 같은 때에 멈춰 놓고 견준다(물빛 · 기울기 · 뒤집기 · 화살표까지).
  await page.evaluate(async slides => {
    const {createFilm} = await import('/src/video.js'), {designView} = await import('/src/render.js'), {playDesign} = await import('/src/motion.js'), {cleanDesign, configure} = await import('/src/model.js');
    configure({aspect: 16 / 9});
    const design = cleanDesign(slides[0]), host = document.getElementById('stage');
    host.style.cssText = 'width:960px;height:540px'; const card = designView(design); card.style.setProperty('--fe-card-radius', '0'); host.replaceChildren(card); playDesign(card, design);
    window.film = createFilm(slides, {width: 960, height: 540}); await window.film.ready(0); await window.film.ready(1);
  }, slides);
  await page.setViewportSize({width: 960, height: 540});
  for (const ms of [0, 1500, 5500, 7500, 9400]) {
    await page.evaluate(ms => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = ms; } }, ms);
    const live = (await page.screenshot()).toString('base64');
    const far = await page.evaluate(async ({ms, live}) => {
      const {film} = window; film.draw(0, film.plan.slides[0].water.start + ms);
      const c = new OffscreenCanvas(960, 540), g = c.getContext('2d');
      g.drawImage(await createImageBitmap(await (await fetch('data:image/png;base64,' + live)).blob()), 0, 0);
      const a = g.getImageData(0, 0, 960, 540).data, b = film.canvas.getContext('2d').getImageData(0, 0, 960, 540).data;
      let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) > 40) n++;
      return n / (960 * 540);
    }, {ms, live});
    assert.ok(far < 0.004, `the frame at ${ms}ms looks like the show (${far})`);
  }
  const film = await page.evaluate(() => { const [w, g] = window.film.plan.slides; window.film.close(); return {ms: w.ms, moves: g.moves.map(m => [m.i, m.start])}; });
  assert.ok(film.ms >= 10900, 'the slide stays until the water has gathered');
  assert.equal(film.moves[0][1], film.moves[1][1]); assert.deepEqual(film.moves.map(([i]) => i), [0, 2, 1]);
  assert.deepEqual(errors, []);
});

test('auto-advance lets the water finish, going back shows it finished, and a video enters it like the show', options, async t => {
  const press = text('eword00001', '물이 모였어요', 50, 12, {color: '#ffffff'});
  const {open, errors} = await setup(t, {'/a.html': home('water-c', [{...water, pa: 'waterphase', items: [...water.items, press]}, words]), '/stage.html': stage});
  const page = await open('/a.html');
  await page.locator('.cv-show-btn').click(); await page.locator('.cv-show').waitFor();
  await page.waitForFunction(() => document.querySelector('.cv-show svg circle')?.getAnimations().length);
  const state = () => page.evaluate(() => ({water: document.querySelector('.cv-show svg circle').getAnimations()[0]?.playState, text: [...document.querySelectorAll('.cv-show .fi-text')].at(-1).style.visibility !== 'hidden', at: document.querySelector('.cv-show-count').textContent}));
  await page.keyboard.press('a');
  await page.waitForTimeout(8500);
  assert.deepEqual(await state(), {water: 'running', text: false, at: '1 / 2'}, 'the press waits for the water');
  await page.waitForFunction(() => [...document.querySelectorAll('.cv-show .fi-text')].at(-1).style.visibility !== 'hidden', null, {timeout: 4000});
  assert.equal((await state()).water, 'finished');
  await page.keyboard.press('a');
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => document.querySelector('.cv-show-count').textContent === '2 / 2');
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(() => document.querySelector('.cv-show-count').textContent === '1 / 2');
  await page.waitForTimeout(400);
  assert.deepEqual(await state(), {water: 'finished', text: true, at: '1 / 2'}, 'everything is already out');

  // 같은 장을 복제해 물을 움직이게 하고 이어 움직이기로 넘어가면, 옮겨 오는 동안 점무늬와 물방울은 아직 보이지 않는다.
  const film = await open('/stage.html');
  const spots = await film.evaluate(async water => {
    const {createFilm} = await import('/src/video.js'), {configure} = await import('/src/model.js');
    configure({aspect: 16 / 9});
    const film = createFilm([water, {...water, id: 'pwater0002', pa: 'waterphase', tr: 'move'}], {width: 960, height: 540});
    await film.ready(0); await film.ready(1);
    const pick = (x, y) => [...film.canvas.getContext('2d').getImageData(960 * x, 540 * y, 1, 1).data].slice(0, 3);
    const {turn} = film.plan.slides[1]; film.draw(0, 0); const before = pick(.74, .7);
    film.draw(1, turn.ms / 2); const during = pick(.74, .7), pool = pick(.18, .74); film.draw(1, Infinity); const after = pick(.74, .7);
    film.close();
    return {pairs: turn.pairs.length, before, during, pool, after};
  }, water);
  assert.equal(spots.pairs, 6);
  assert.deepEqual(spots.during, [18, 45, 62], 'the drop has not formed yet');
  for (const shown of [spots.before, spots.after, spots.pool]) assert.notDeepEqual(shown, [18, 45, 62]);
  assert.deepEqual(errors, []);
});
