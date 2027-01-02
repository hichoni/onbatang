// 첫 화면의 틀(브라우저): 테마를 누르면 내용 장까지 한 벌이 열리고, 포스터·현수막 칸의 틀은 그 모양의 한 장으로 열린다.
// 현수막은 인쇄소에 맡길 큰 그림(긴 쪽 9,600픽셀)으로 받을 수 있다. 캡처는 NEXT_SHOT=<경로 앞부분> 을 줄 때만 남긴다.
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

async function setup(t, viewport) {
  const server = createServer(async (req, res) => {
    try {
      const f = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
      if (!f.startsWith(root + sep)) throw Error('path');
      res.setHeader('Content-Type', ({'.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png', '.json': 'application/json'})[extname(f)] || 'application/octet-stream');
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
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(origin + '/app/index.html');
  await page.locator('.cv-start').first().waitFor();
  return {page, errors};
}
const tab = (page, id) => page.locator(`.cv-seg-btn[data-starts=${id}]`).click();

test('a theme opens as a whole presentation, not only its cover', options, async t => {
  const {page, errors} = await setup(t, {width: 1366, height: 860});
  await tab(page, 'theme');
  const cover = page.locator('.cv-start[data-layout="tearth"]');
  assert.match(await cover.innerText(), /지구 지키기 8장/);
  await shot(page, 'home-theme');
  await cover.click();
  await page.locator('.cv-canvas .fe-stage').waitFor();
  assert.match(await page.locator('body').innerText(), /1\s*\/\s*8/);
  await shot(page, 'theme-open');
  assert.deepEqual(errors, []);
});

test('the picture decks for school events come first, open whole with their pictures, and are found by what they are for', options, async t => {
  const {page, errors} = await setup(t, {width: 1366, height: 860});
  await tab(page, 'occasion');
  assert.deepEqual((await page.locator('.cv-start b').allTextContents()).slice(0, 11), ['개봉박두 8장', '우리 학교 노선도 8장', '전시실 한 벽 8장', '간판 골목 8장', '곧 출발합니다 8장', '겨울 뜨개 8장', '마지막 종례 8장', '수업 나눔 날 8장', '운동장 한 바퀴 8장', '첫 모임 8장', '행사 표지']);
  await page.locator('.cv-start[data-layout="deck-field-cover"]').click();
  await page.locator('.cv-canvas .fe-stage').waitFor();
  assert.match(await page.locator('body').innerText(), /1\s*\/\s*8/);
  // 그림은 자료 안에 담긴다
  await page.waitForFunction(() => { const list = [...document.querySelectorAll('.cv-canvas .fe-stage img')]; return list.length && list.every(img => img.src.startsWith('data:image/webp') && img.naturalWidth); });
  await openTool(page, 'layout');
  await page.locator('[data-template-picker]').click();
  const picker = page.locator('dialog.fe-template-picker'), found = [];
  await picker.waitFor();
  for (const word of ['졸업', '공개수업', '운동회', '학부모', '역사', '바다', '도형', '급식']) {
    await picker.locator('.fe-template-search').fill(word);
    found.push(await picker.locator('.fe-picker-tile[data-layout^="deck-"] small').allTextContents());
  }
  assert.deepEqual(found, [['마지막 종례'], ['수업 나눔 날'], ['운동장 한 바퀴'], ['첫 모임'], ['토기와 기와'], ['얕은 바다'], ['쌓고 펼치고'], ['한 끼의 여행']]);
  assert.deepEqual(errors, []);
});

test('on a phone, where the page list is folded, the number of pages is told', options, async t => {
  const {page, errors} = await setup(t, {width: 390, height: 844});
  await page.locator('.cv-start[data-layout="studio-poster-cover"]').click();
  await page.locator('.cv-canvas .fe-stage').waitFor();
  await page.getByText('8장이 들어 있어요. 장 목록에서 모두 볼 수 있어요.').waitFor();
  await shot(page, 'phone');
  assert.deepEqual(errors, []);
});

test('posters and banners have their own tab with blank sheets, open in their own shape, and a banner downloads as a large picture', options, async t => {
  const {page, errors} = await setup(t, {width: 1366, height: 860});
  await tab(page, 'poster');
  for (const name of ['빈 현수막 500×90', '빈 현수막 300×90', '빈 세로 배너 60×180']) await page.getByText(name).waitFor();
  assert.equal(await page.locator('.cv-start[data-layout^="print-"]').count(), 24);
  await shot(page, 'home-poster');
  await page.locator('.cv-start[data-layout="print-banner-entrance"]').click();
  await page.locator('.cv-canvas .fe-stage').waitFor();
  const box = await page.locator('.cv-canvas .fe-card').first().boundingBox();
  assert.ok(Math.abs(box.width / box.height - 500 / 90) < 0.06, `${box.width}x${box.height}`);
  await shot(page, 'banner-open');
  // 꾸미는 화면의 틀 칸에는 같은 모양의 현수막 틀만 나온다
  await openTool(page, 'layout');
  await page.locator('[data-template-picker]').click();
  const picker = page.locator('dialog.fe-template-picker');
  await picker.waitFor();
  assert.equal(await picker.locator('.fe-picker-tile').count(), 6);
  await shot(page, 'banner-picker');
  await page.keyboard.press('Escape');
  await picker.waitFor({state: 'detached'});
  await page.locator('.cv-down-btn').click();
  await page.locator('[data-type=png]').click();
  await page.locator('[data-size=banner]').click();
  await shot(page, 'banner-download');
  const [file] = await Promise.all([page.waitForEvent('download', {timeout: 60000}), page.locator('[data-download-save]').click()]);
  const png = await readFile(await file.path());
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [9600, 1728]);
  if (process.env.NEXT_SHOT) await file.saveAs(`${process.env.NEXT_SHOT}-banner.png`);
  assert.deepEqual(errors, []);
});

test('an ordinary page turned into a banner really becomes one, comes back with undo, and a page with no banner template still offers templates', options, async t => {
  const {page, errors} = await setup(t, {width: 1366, height: 860});
  await tab(page, 'occasion');
  await page.locator('.cv-start[data-layout="occasion-event-opening"]').click();
  await page.locator('.cv-canvas .fe-stage').waitFor();
  const shape = async () => { const b = await page.locator('.cv-canvas .fe-card').first().boundingBox(); return b.width / b.height; };
  const until = async want => { for (let i = 0; i < 50; i++) { if (Math.abs(await shape() / want - 1) < 0.02) return; await page.waitForTimeout(100); } assert.fail(`${await shape()} is not ${want}`); };
  await until(16 / 9);
  await page.evaluate(() => document.querySelector('[data-ratio="500:90"]').click());
  await page.locator('[data-fit=fit]').click();
  await until(500 / 90);
  await shot(page, 'to-banner');
  await page.keyboard.press('Control+z');
  await until(16 / 9);
  await page.keyboard.press('Control+y');
  await until(500 / 90);
  // 맞는 현수막 틀이 없는 길쭉한 장(가져온 자료)에서는 다른 틀을 그대로 보여 준다
  await page.evaluate(async () => { (await import('/src/model.js')).configure({aspect: 3.6}); });
  await openTool(page, 'layout');
  await page.locator('[data-template-picker]').click();
  await page.locator('dialog.fe-template-picker .fe-picker-tile').first().waitFor();
  const tiles = await page.locator('dialog.fe-template-picker .fe-picker-tile').count();
  assert.ok(tiles > 20, String(tiles));
  assert.deepEqual(errors, []);
});

test('school documents can be narrowed to one group, and the choice is kept while the home page redraws', options, async t => {
  const {page, errors} = await setup(t, {width: 1366, height: 860});
  assert.equal(await page.locator('.cv-start-groups').count(), 0, '다른 칸에는 묶음 고르기가 없다');
  await tab(page, 'paper');
  const tiles = page.locator('#onba-template-list .cv-start'), all = await tiles.count(), groups = page.locator('.cv-start-group');
  const names = await groups.allTextContents();
  assert.equal(names[0], '모두');
  for (const name of ['통신문과 안내문', '학습지', '서식']) assert.ok(names.includes(name), name);
  // 빈 종이 두 장은 "모두"에만 있다
  let sum = 2;
  for (const name of names.slice(1)) {
    await groups.filter({hasText: new RegExp(`^${name}$`)}).click();
    assert.equal(await page.locator('.cv-start-group.on').innerText(), name);
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), name, '다시 그려도 누른 단추에 초점이 남는다');
    assert.equal(await page.locator('#onba-template-list [data-blank-paper]').count(), 0);
    assert.equal(await page.locator('#onba-template-list').evaluate(n => n.scrollLeft), 0);
    sum += await tiles.count();
  }
  assert.equal(sum, all, '모든 틀이 어느 한 묶음에 들어 있다');
  await shot(page, 'home-paper-group');
  await tab(page, 'poster');
  assert.equal(await page.locator('.cv-start-groups').count(), 0);
  await tab(page, 'paper');
  assert.equal(await page.locator('.cv-start-group.on').innerText(), names.at(-1), '다른 칸에 다녀와도 고른 묶음이 그대로다');
  await page.setViewportSize({width: 390, height: 780});
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '좁은 화면에서 옆으로 넘치지 않는다');
  await shot(page, 'home-paper-group-phone');
  assert.deepEqual(errors, []);
});
