// 저절로 맞춘 제목을 다른 기능과 섞어 쓰기(브라우저): 모양 바꾸기, 글꼴과 색 묶음, 내 틀, 다시 열기, 그림으로 내려받기.
// 어느 것을 거쳐도 제목은 새 자리에 맞고, 짧게 고치면 그 자리의 원래 크기로 돌아온다. 틀의 글꼴이 그대로 보이게 실제 첫 화면에서 연다.
// 캡처는 NEXT_SHOT=<경로 앞부분> 을 줄 때만 남긴다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};
const shot = (page, name) => process.env.NEXT_SHOT ? page.screenshot({path: `${process.env.NEXT_SHOT}-${name}.png`}) : null;
const LONG = '도형의 넓이와 부피';

async function setup(t, viewport = {width: 1280, height: 820}) {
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
  const home = async () => { await page.goto(origin + '/app/index.html'); await page.locator('.cv-start').first().waitFor(); };
  await home();
  return {page, errors, home};
}
const openDeck = async (page, id, tab = 'theme') => {
  await page.locator(`.cv-seg-btn[data-starts=${tab}]`).click();
  await page.locator(`.cv-start[data-layout="${id}"]`).click();
  await page.locator('.cv-canvas .fe-stage .fi-text').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
};
// 가장 크던 글(제목)의 크기와 자리, 장 밖으로 나갔는지, 어느 글을 덮는지
const look = page => page.evaluate(async () => {
  await document.fonts.ready;
  const card = document.querySelector('.cv-canvas .fe-stage .fe-card, .cv-canvas .fe-card'), box = card.getBoundingClientRect(), nodes = [...card.querySelectorAll('.fi-text')];
  const lines = node => { const size = parseFloat(getComputedStyle(node).fontSize), range = document.createRange(), walk = document.createTreeWalker(node, 4), out = [];
    for (let at = walk.nextNode(); at; at = walk.nextNode()) for (const hit of at.data.matchAll(/\S+/g)) { range.setStart(at, hit.index); range.setEnd(at, hit.index + hit[0].length); for (const r of range.getClientRects()) { const mid = (r.top + r.bottom) / 2; out.push({l: r.left, r: r.right, t: mid - size * .4, b: mid + size * .4}); } }
    return out; };
  const title = nodes.find(n => n.textContent === window.words) || nodes.sort((a, b) => parseFloat(getComputedStyle(b).fontSize) - parseFloat(getComputedStyle(a).fontSize))[0], mine = lines(title);
  return {text: title.innerText, size: Math.round(parseFloat(title.style.fontSize) * 1000) / 1000, x: (mine[0].l + mine[0].r) / 2, y: (mine[0].t + mine[0].b) / 2,
    out: mine.some(a => a.l < box.left - 1 || a.r > box.right + 1 || a.t < box.top - 1 || a.b > box.bottom + 1),
    covers: nodes.filter(n => n !== title && lines(n).some(b => mine.some(a => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t))).map(n => n.textContent.slice(0, 12))};
});
const edit = async (page, words) => {
  const at = await look(page);
  await page.mouse.dblclick(at.x, at.y);
  await page.locator('.cv-canvas .fi-text.editing').waitFor();
  await page.keyboard.press('Control+a');
  await page.keyboard.type(words);
  await page.keyboard.press('Escape');
  await page.evaluate(v => { window.words = v; }, words);
  return look(page);
};
const well = (now, words, name) => { assert.equal(now.text, words, name); assert.equal(now.out, false, `${name} ${JSON.stringify(now)}`); assert.deepEqual(now.covers, [], name); };
// 지금 틀에서 제목이 차지하는 원래 크기
const planned = (page, id) => page.evaluate(async id => { const {layoutItems} = await import('/src/model.js'); return Math.max(...layoutItems(id).filter(it => it.room).map(it => it.size)); }, id);
const until = (page, want) => page.waitForFunction(v => { const b = document.querySelector('.cv-canvas .fe-card').getBoundingClientRect(); return Math.abs(b.width / b.height / v - 1) < .02; }, want);
const reshape = async (page, ratio, want) => {
  await page.evaluate(id => document.querySelector(`.cv-shape[data-ratio="${id}"]`).click(), ratio);
  await page.locator('[data-fit=layout]').click();
  await until(page, want);
  await page.evaluate(() => document.fonts.ready);
};
const settled = page => page.waitForFunction(() => !/꾸미는 중/.test(document.querySelector('.cv-status')?.textContent || ''));

test('줄어든 제목은 모양을 바꾸면 새 자리에 맞고, 다시 고쳐도 그 자리를 따르며, 되돌리고 다시 열어도 같다', options, async t => {
  const {page, errors, home} = await setup(t);
  await openDeck(page, 'deck-sea-cover');
  const small = await edit(page, LONG), wide = await planned(page, 'deck-sea-cover');
  well(small, LONG, '16:9'); assert.ok(small.size < wide * .7, `${small.size} ${wide}`);
  await reshape(page, '9:16', 9 / 16);
  const tall = await planned(page, 'deck-sea-cover'), moved = await look(page);
  well(moved, LONG, '9:16'); await shot(page, 'tall');
  // 처음부터 이 모양에서 쓴 제목과 같은 크기다
  assert.equal((await edit(page, '봄')).size, tall, '짧게 고치면 새 틀의 크기다');
  assert.equal((await edit(page, LONG)).size, moved.size);
  for (let n = 0; n < 3; n++) await page.keyboard.press('Control+z');
  await until(page, 16 / 9);
  assert.equal((await look(page)).size, small.size, '되돌리면 처음 모양에서 맞춘 크기다');
  // 저장해 다시 열기
  await settled(page); await home();
  await page.locator('.cv-list .cv-item').first().click();
  await page.locator('.cv-canvas .fe-stage .fi-text').first().waitFor();
  await page.evaluate(v => { window.words = v; }, LONG);
  assert.equal((await look(page)).size, small.size);
  assert.equal((await edit(page, '봄')).size, wide);
  assert.deepEqual(errors, []);
});

test('제목 글꼴과 색 묶음을 바꾼 뒤 고친 제목도 자리에 맞고, 내 틀로 저장해 다시 써도 원래 크기를 안다', options, async t => {
  const {page, errors, home} = await setup(t);
  await openDeck(page, 'studio-blueprint-cover', 'studio');
  const first = await edit(page, LONG);
  if (!await page.locator('[data-deck-style]').count()) await page.locator('[data-tool-group="design"]').click();
  await page.locator('[data-deck-style]').click(); await page.locator('.cv-style-box').waitFor();
  await page.locator('.cv-style-set').nth(2).click();
  await page.locator('.cv-style-font select').first().selectOption('gowun-batang');
  await page.locator('[data-style-apply=all]').click();
  await page.locator('.cv-style-box').waitFor({state: 'detached'});
  // 더 넓은 글꼴이면 저절로 더 줄어 옆의 글을 덮지 않는다
  const dressed = await look(page);
  well(dressed, LONG, '글꼴'); assert.ok(dressed.size < first.size, `${dressed.size} ${first.size}`); await shot(page, 'font');
  for (const words of ['학부모 총회 안내', '가을 체육대회']) well(await edit(page, words), words, `글꼴 뒤 ${words}`);
  const last = await look(page), size = await planned(page, 'studio-blueprint-cover');
  // 내 틀로 저장했다가 새 자료로 연다
  await page.evaluate(() => [...document.querySelectorAll('[data-my-templates]')][0]?.click());
  if (!await page.locator('[data-mt-save=page]').count()) { const canvas = await page.locator('.cv-canvas').boundingBox(), card = await page.locator('.cv-canvas .fe-stage').boundingBox(); await page.mouse.click((canvas.x + card.x) / 2, card.y + card.height / 2, {button: 'right'}); await page.locator('.fe-menu .fe-mi', {hasText: '내 틀'}).first().click(); }
  await page.locator('[data-mt-save=page]').click();
  await page.locator('.cv-mt-card.fresh').waitFor();
  await page.keyboard.press('Escape'); await settled(page); await home();
  await page.locator('.cv-seg-btn[data-starts=mine]').click();
  await page.locator('.cv-start[data-my-template]').first().click();
  await page.locator('.cv-canvas .fe-stage .fi-text').first().waitFor();
  await page.evaluate(v => { window.words = v; }, '가을 체육대회');
  assert.equal((await look(page)).size, last.size, '저장할 때의 모습 그대로다');
  assert.equal((await edit(page, '봄')).size, size, '틀의 원래 크기를 안다');
  well(await edit(page, LONG), LONG, '내 틀');
  assert.deepEqual(errors, []);
});

test('맞춘 제목은 작은 화면에서도 큰 그림에서도 같은 낱말에서 줄이 바뀐다', options, async t => {
  const {page, errors} = await setup(t);
  const wrong = await page.evaluate(async list => {
    const {layoutItems, configure} = await import('/src/model.js'), {ratioOf} = await import('/app/designs.js'), {fitRooms} = await import('/src/text-fit.js'), {itemView, paintCard} = await import('/src/render.js'), {loadFonts} = await import('/app/deck-fit.js'), wrong = [];
    // 줄마다의 낱말. 카드의 너비 W 는 그림으로 내려받을 때의 너비다
    const lines = (it, W, aspect) => {
      const card = paintCard(document.createElement('div'), 'paper'), node = itemView({...it, rot: 0}), range = document.createRange(), walk = document.createTreeWalker(node, 4), out = []; let top = null;
      card.className = 'fe-card'; card.style.cssText = `position:fixed;left:-20000px;top:0;width:${W}px;height:${W / aspect}px`; card.append(node); document.body.append(card);
      for (let at = walk.nextNode(); at; at = walk.nextNode()) for (const hit of at.data.matchAll(/\S+/g)) { range.setStart(at, hit.index); range.setEnd(at, hit.index + 1); const y = range.getBoundingClientRect().top; if (top === null || y > top + W / 500) out.push([]); top = y; out.at(-1).push(hit[0]); }
      card.remove(); return out.map(words => words.join(' ')).join('|');
    };
    for (const [id, ratio, words] of list) {
      const {aspect} = ratioOf(ratio); configure({aspect});
      const items = layoutItems(id), at = items.reduce((a, it, i) => it.room && (a < 0 || it.size > items[a].size) ? i : a, -1); await loadFonts([items[at].font]);
      const next = items.map((it, i) => i === at ? {...it, text: words} : it), it = fitRooms(next, aspect, v => v === next[at])[at], seen = [737, 960, 1280, 1920].map(W => lines(it, W, aspect));
      if (new Set(seen).size > 1) wrong.push([id, ratio, ...seen]);
    }
    return wrong;
  }, [['cover', '1:1', LONG], ['cover', '9:16', LONG], ['studio-news-count', '1:1', LONG], ['studio-bento-vote', '1:1', '가을 체육대회'], ['studio-block-cover', '16:9', LONG], ['studio-jogakbo-feel', '210:297', '학부모 총회 안내'], ['deck-sea-cover', '16:9', LONG]]);
  assert.deepEqual(wrong, []);
  assert.deepEqual(errors, []);
});

// 제목의 글자 가운데 앞에 놓인 것에 가려 보이지 않는 비율: 제목만 두 색으로 칠해 달라지는 점을, 맨 앞으로 꺼냈을 때와 견준다
async function hidden(page) {
  const box = await page.locator('.cv-canvas .fe-card').boundingBox(), title = await page.evaluate(() => [...document.querySelectorAll('.cv-canvas .fi-text')].findIndex(n => n.textContent === window.words));
  const shots = [];
  for (const [color, front] of [['#f00', 1], ['#0f0', 1], ['#f00', 0], ['#0f0', 0]]) {
    await page.evaluate(([i, color, front]) => { const n = document.querySelectorAll('.cv-canvas .fi-text')[i]; n.style.color = color; n.style.zIndex = front ? 999 : ''; }, [title, color, front]);
    shots.push((await page.screenshot({clip: box})).toString('base64'));
  }
  return page.evaluate(async list => {
    const [a, b, c, d] = await Promise.all(list.map(async v => { const img = new Image(); img.src = 'data:image/png;base64,' + v; await img.decode(); const x = Object.assign(document.createElement('canvas'), {width: img.width, height: img.height}).getContext('2d'); x.drawImage(img, 0, 0); return x.getImageData(0, 0, img.width, img.height).data; }));
    let all = 0, seen = 0;
    for (let i = 0; i < a.length; i += 4) { const ink = Math.abs(a[i] - b[i]); if (ink < 60) continue; all += ink; seen += Math.min(ink, Math.abs(c[i] - d[i])); }
    return 1 - seen / all;
  }, shots);
}
test('장을 덮는 그림이 제목 앞에 있으면 제목이 그림에 묻히지 않는 크기로 줄어든다', options, async t => {
  const {page, errors, home} = await setup(t);
  for (const [id, words] of [['deck-farewell-cover', '가을 체육대회'], ['deck-field-cover', '우리 고장의 문화유산 답사 보고서']]) {
    await openDeck(page, id, 'occasion');
    well(await edit(page, words), words, id);
    const part = await hidden(page); await shot(page, id);
    assert.ok(part < .08, `${id} ${part}`);
    await settled(page); await home();
  }
  assert.deepEqual(errors, []);
});
