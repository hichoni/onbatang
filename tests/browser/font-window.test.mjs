// 글꼴 고르는 창: 이름이 그 글꼴의 모양으로 보이고, 종류로 가르고, 찾고, 글자판으로도 고른다. 창 안의 글쇠가 장의 조각에 닿지 않는다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};
const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><link rel="stylesheet" href="/app/brand.css"><body class="mc-app"><div id="app"></div><script type="module">
import {startMinican} from '/app/app.js';import {ONBATANG_FONTS} from '/app/fonts.js';import {markTourSeen,NEWS_KEY} from '/app/tour.js';for(const n of ['home','editor',NEWS_KEY])markTourSeen(n);
await startMinican({storage:'font-window-test',fonts:ONBATANG_FONTS,titleFont:'do-hyeon'});window.ready=true;
</script>`;

async function open(t, viewport, finger = viewport.width < 600) {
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
  const browser = await (pw.chromium || pw.default.chromium).launch({channel: process.env.MINICAN_BROWSER || 'msedge'});
  t.after(async () => { await browser.close(); await new Promise(done => { server.close(done); server.closeAllConnections(); }); });
  const page = await browser.newPage({viewport, hasTouch: finger}), errors = [];
  page.setDefaultTimeout(20000); page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/t.html`); await page.waitForFunction(() => window.ready);
  await page.locator('.cv-start[data-layout="studio-poster-cover"]').click();
  const words = page.locator('.cv-canvas .fe-stage .fi-text').filter({hasText: '수업'}).first();
  await words.waitFor(); await words.click();
  if (viewport.width < 600) await page.getByRole('button', {name: '속성'}).first().click();
  const font = page.locator('.cv-tools select.fe-font, .cv-properties select.fe-font').first(); await font.waitFor();
  return {page, errors, font, words, win: page.locator('.fe-fontwin'), row: id => page.locator(`.fe-fontrow[data-font="${id}"]`), pieces: () => page.locator('.cv-canvas .fe-stage .fi').count(),
    face: () => words.evaluate(n => getComputedStyle(n).fontFamily)};
}

test('누르면 모양이 보이는 창이 뜨고, 고르면 글의 글꼴이 바뀌고, 한 번에 되돌아간다', options, async t => {
  const {page, errors, font, win, row, face} = await open(t, {width: 1280, height: 800}), before = await face();
  await page.locator('.fe-fontopen').first().click(); await win.waitFor();
  await row('nanum-brush').locator('.fe-fontname svg path').waitFor({state: 'attached'});
  const shown = await page.locator('.fe-fontrow').evaluateAll(l => l.map(n => [n.dataset.font, !!n.querySelector('.fe-fontname svg path')?.getAttribute('d')]));
  assert.deepEqual(shown.map(v => v[0]), await font.evaluate(n => [...n.options].map(o => o.value)), '고를 수 있는 것이 모두 나온다');
  assert.deepEqual(shown.filter(v => !v[1]).map(v => v[0]), ['gothic'], '기본 글꼴 말고는 모두 제 모양으로 보인다');
  const box = await win.boundingBox(); assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= 1280 && box.y + box.height <= 800, '창이 화면 안에 있다');
  await page.locator('.fe-fontkind', {hasText: '손글씨'}).click();
  assert.equal(await row('nanum-pen').count(), 1); assert.equal(await row('do-hyeon').count(), 0, '다른 종류는 빠진다');
  await row('nanum-pen').click(); await win.waitFor({state: 'detached'});
  assert.equal(await font.inputValue(), 'nanum-pen'); assert.match(await face(), /mc-nanum-pen/);
  assert.ok(await font.evaluate(n => n === document.activeElement), '창이 닫히면 누른 칸으로 돌아온다');
  await page.locator('.fe-fontopen').first().click();
  await page.locator('.fe-fontkind', {hasText: '최근'}).click(); assert.deepEqual(await page.locator('.fe-fontrow').evaluateAll(l => l.map(n => n.dataset.font)), ['nanum-pen']);
  await page.locator('.fe-fontclose').click(); await win.waitFor({state: 'detached'});
  await page.getByRole('button', {name: '실행 취소'}).first().click(); await page.waitForTimeout(300); assert.equal(await face(), before, '한 번에 처음 글꼴로 돌아간다');
  assert.deepEqual(errors, []);
});

test('이름과 느낌으로 찾고, 글자판으로 고르고, 창 안의 지우기 글쇠가 조각을 지우지 않는다', options, async t => {
  const {page, errors, font, win, row, pieces} = await open(t, {width: 1280, height: 800}), many = await pieces();
  await font.focus(); await page.keyboard.press('Enter'); await win.waitFor();
  await page.keyboard.press('Delete'); assert.equal(await pieces(), many, '창 안의 Delete 는 조각에 닿지 않는다');
  const find = page.getByRole('searchbox', {name: '글꼴 찾기'});
  await find.fill('nanum brush'); assert.deepEqual(await page.locator('.fe-fontrow').evaluateAll(l => l.map(n => n.dataset.font)), ['nanum-brush'], 'PPT 에서 쓰는 이름으로도 찾는다');
  await find.fill('없는글꼴이름'); assert.match(await page.locator('.fe-fontcount').innerText(), /찾는 글꼴이 없어요/);
  await page.keyboard.press('Escape'); await win.waitFor({state: 'detached'}); assert.equal(await pieces(), many);
  await font.focus(); await page.keyboard.press('Enter'); await win.waitFor();
  await page.keyboard.press('ArrowDown'); assert.equal(await page.evaluate(() => document.activeElement.dataset.font), 'pretendard');
  await page.keyboard.press('Enter'); await win.waitFor({state: 'detached'}); assert.equal(await font.inputValue(), 'pretendard');
  await page.locator('.fe-fontopen').first().click(); await find.fill('붓글씨'); assert.ok(await page.locator('.fe-fontrow').count() >= 3); assert.equal(await row('east-sea-dokdo').count(), 1);
  await page.mouse.click(1200, 400); await win.waitFor({state: 'detached'}); assert.equal(await pieces(), many, '바깥을 누르면 닫히기만 한다');
  // 거두어들인 글꼴(hidden)은 창에 나오지 않고, 지금 그 글꼴을 쓰는 글에서는 나온다
  const kept = await page.evaluate(async () => {
    const {openFontWindow} = await import('/src/font-window.js'), pick = document.createElement('select'), list = [{id: 'jua', name: '주아'}, {id: 'old-jua', name: '옛 주아', hidden: true}];
    pick.append(...list.map(f => new Option(f.name, f.id))); document.body.append(pick);
    const seen = (now) => { pick.value = now; const w = openFontWindow(pick, list), ids = [...w.querySelectorAll('.fe-fontrow')].map(n => n.dataset.font); w.close(); return ids; };
    const out = [seen('jua'), seen('old-jua')]; pick.remove(); return out;
  });
  assert.deepEqual(kept, [['jua'], ['jua', 'old-jua']]);
  // 표는 자간이 0 이라, 끄지 않으면 (c), -> 가 다른 기호로 합쳐져 보인다
  assert.equal(await page.evaluate(() => { const n = document.createElement('div'); n.className = 'fi-table'; document.body.append(n); const v = getComputedStyle(n).fontVariantLigatures; n.remove(); return v; }), 'none');
  assert.deepEqual(errors, []);
});

test('글자 크기를 적다가 바로 글꼴 칸을 눌러도 창이 뜨고, 적은 크기와 고른 글꼴이 다 들어간다', options, async t => {
  const {page, errors, words, win, row, face} = await open(t, {width: 1280, height: 800}), size = () => words.evaluate(n => parseFloat(getComputedStyle(n).fontSize));
  await page.keyboard.down('Shift'); await page.locator('.cv-canvas .fe-stage .fi-text').filter({hasNotText: '수업'}).first().click(); await page.keyboard.up('Shift');
  const exact = page.locator('.fe-size-exact'), before = await size(); await exact.click(); await page.keyboard.press('Control+a'); await page.keyboard.type('5');
  // 사람처럼 누르고 조금 뒤에 뗀다. 칸을 떠나며 크기가 들어가도 누르던 단추가 사라지지 않아야 한다
  const b = await page.locator('.fe-fontopen').first().boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.waitForTimeout(120); await page.mouse.up();
  await win.waitFor(); await row('jua').click(); await win.waitFor({state: 'detached'}); await page.waitForTimeout(300);
  assert.match(await face(), /mc-jua/); assert.equal(await exact.inputValue(), '5'); assert.notEqual(await size(), before);
  assert.deepEqual(errors, []);
});

test('휴대폰에서는 아래에 붙은 넓은 창으로 뜬다', options, async t => {
  const {page, errors, font, win, row} = await open(t, {width: 390, height: 780});
  await page.locator('.fe-fontopen:visible').first().tap(); await win.waitFor(); await page.waitForTimeout(300);
  const box = await win.boundingBox(); assert.equal(Math.round(box.width), 390); assert.equal(Math.round(box.y + box.height), 780);
  const small = await page.locator('.fe-fontrow').evaluateAll(l => l.filter(n => n.getBoundingClientRect().height < 44).length); assert.equal(small, 0, '손가락으로 누를 만한 크기');
  await row('jua').scrollIntoViewIfNeeded(); await row('jua').tap(); await win.waitFor({state: 'detached'}); assert.equal(await font.inputValue(), 'jua');
  assert.deepEqual(errors, []);
});

test('한글을 맞추는 동안에는 목록이 비지 않고, 없는 이름이면 조금 뒤에 없다고 알린다', options, async t => {
  if ((process.env.MINICAN_BROWSER || 'msedge') === 'webkit') return t.skip('한글 조합 신호를 흉내 낼 수 없다');
  const {page, errors, win} = await open(t, {width: 1280, height: 800}), rows = () => page.locator('.fe-fontrow').count(), note = () => page.locator('.fe-fontcount').innerText();
  await page.locator('.fe-fontopen').first().click(); await win.waitFor(); await page.getByRole('searchbox', {name: '글꼴 찾기'}).focus();
  const ime = await page.context().newCDPSession(page), type = async text => { await ime.send('Input.imeSetComposition', {text, selectionStart: text.length, selectionEnd: text.length}); return rows(); };
  for (const text of ['ㄴ', '나', '난', '나누', '나눔']) assert.ok(await type(text) > 0, `'${text}'까지 쳤을 때`);
  await ime.send('Input.insertText', {text: '나눔'}); assert.ok(await rows() >= 3);
  await type('나눔뷁'); await page.waitForFunction(() => /찾는 글꼴이 없어요/.test(document.querySelector('.fe-fontcount').textContent)); assert.equal(await rows(), 0);
  const [find, count] = [await page.locator('.fe-fontkinds').boundingBox(), await page.locator('.fe-fontcount').boundingBox()]; assert.ok(count.y - find.y - find.height < 12, `안내가 바로 아래에 온다: ${await note()}`);
  assert.deepEqual(errors, []);
});

test('손가락: 글자 크기를 적다가 바로 글꼴 칸을 눌러도 창이 뜨고, 창 바깥을 톡 쳐도 밑의 단추가 눌리지 않는다', options, async t => {
  const {page, errors, words, win} = await open(t, {width: 1180, height: 820}, true), weight = () => words.evaluate(n => getComputedStyle(n).fontWeight);
  await page.keyboard.down('Shift'); await page.locator('.cv-canvas .fe-stage .fi-text').filter({hasNotText: '수업'}).first().click(); await page.keyboard.up('Shift');
  const exact = page.locator('.fe-size-exact'); await exact.click(); await page.keyboard.press('Control+a'); await page.keyboard.type('5');
  await page.locator('.fe-fontopen').first().tap(); await win.waitFor(); assert.equal(await exact.inputValue(), '5');
  // 밑에 있는 '굵게' 단추 자리를 친다
  const before = await weight(), b = await page.evaluate(() => { const w = document.querySelector('.fe-fontwin').getBoundingClientRect(); for (const n of document.querySelectorAll('.cv-tools button')) { const r = n.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; if (/굵게/.test(n.title + n.ariaLabel) && r.width && (x < w.x || x > w.right || y < w.y || y > w.bottom)) return {x, y}; } return null; });
  assert.ok(b, "'굵게' 단추가 창에 가리지 않는다"); await page.touchscreen.tap(b.x, b.y); await win.waitFor({state: 'detached'}); await page.waitForTimeout(500);
  assert.equal(await weight(), before, '창만 닫힌다'); await page.touchscreen.tap(b.x, b.y); await page.waitForTimeout(500); assert.notEqual(await weight(), before, '다시 치면 눌린다');
  assert.deepEqual(errors, []);
});
