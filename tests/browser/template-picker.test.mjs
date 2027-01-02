import {openTool} from './open-tool.mjs';
// 틀 크게 보기(브라우저): 틀 줄의 "크게 보기"가 큰 창을 연다.
// - 종류별 개수, 한 벌짜리 틀은 표지 하나로, 고른 틀은 오른쪽에 내 제목이 들어간 모습으로 크게 보인다.
// - "이 틀로 바꾸기"는 한 번 더 누르게 하지 않고 바로 바꾸며, 실행 취소로 돌아온다. Esc · 바깥 누르기 · × 로 닫으면 아무것도 바뀌지 않는다.
// - 휴대폰 너비에서는 화면 가득 뜨고 단추가 모두 화면 안에 있다.
// MINICAN_PLAYWRIGHT_PATH 가 없으면 건너뛴다. 캡처는 NEXT_SHOT=<경로 앞부분> 을 줄 때만 남긴다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};
const shot = (page, name) => process.env.NEXT_SHOT ? page.screenshot({path: `${process.env.NEXT_SHOT}-${name}.png`}) : null;
const fixture = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><link rel="stylesheet" href="/app/brand.css"><body class="mc-app"><main id="app"></main><script type="module">
import {startMinican} from '/app/app.js';import {newRecord} from '/app/designs.js';import {putDesign,setStorageName} from '/app/store.js';
setStorageName('template-picker');try{localStorage.setItem('onbatang-tour-seen-v1:home','1');localStorage.setItem('onbatang-tour-seen-v1:editor','1');localStorage.setItem('onbatang-tour-seen-v1:news-0.45','1');}catch{}
const a=newRecord('16:9',1,Date.now()-86400000);a.name='가을 소풍';a.slides=[{items:[{id:'etitle00001',t:'text',text:'가을 소풍 안내',x:50,y:30,w:80,size:9,bold:true},{id:'ebody000001',t:'text',text:'10월 20일 금요일에 운동장에 모여요',x:50,y:60,w:80,size:4.5}]}];await putDesign(a);
const b=newRecord('16:9',2,Date.now()-172800000);b.name='빈 장';b.slides=[{items:[]}];await putDesign(b);
await startMinican({storage:'template-picker'});window.ready=true;
</script>`;

async function setup(t, viewport = {width: 1366, height: 800}, name = '가을 소풍') {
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
  await page.locator('.cv-list > .cv-item', {hasText: name}).locator('.cv-item-open').click();
  await page.locator('.cv-canvas .fe-stage').waitFor();
  await page.evaluate(() => document.fonts.ready);
  await openTool(page, 'layout');
  await page.locator('[data-template-picker]').waitFor();
  return {page, errors};
}
test('장의 모양이 달라 없는 틀을 찾으면, 어디에서 시작하는지 알려 준다', options, async t => {
  const {page, errors} = await setup(t);
  const search = page.locator('.fe-template-search').first(), result = page.locator('.fe-note[role="status"]').first();
  await search.fill('사물함');
  assert.match(await result.textContent(), /사물함 이름표.*모양이 달라.*첫 화면의 “학교 문서”/);
  await search.fill('없는낱말입니다');
  assert.match(await result.textContent(), /^맞는 틀이 없어요/);
  await search.fill('사물함');
  await page.locator('[data-template-picker]').click();
  const dialog = page.locator('dialog.fe-template-picker'); await dialog.waitFor();
  await dialog.getByText('모양이 달라', {exact: false}).waitFor();
  assert.deepEqual(errors, []);
});
const stageWords = page => page.locator('.cv-canvas .fe-stage').evaluate(node => node.innerText.replace(/\s+/g, ' ').trim());

test('“크게 보기” opens a large window: kinds with counts, one tile per set, and the chosen template with my title', options, async t => {
  const {page, errors} = await setup(t);
  const opener = page.locator('[data-template-picker]');
  assert.equal((await opener.textContent()).trim(), '크게 보기');
  await opener.click();
  const dialog = page.locator('dialog.fe-template-picker');
  await dialog.waitFor();
  assert.equal(await dialog.evaluate(node => node.open && node.matches(':modal')), true);
  assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('fe-template-search')), true, 'the search field has the focus');
  // 종류와 개수: 전체는 모든 틀의 수
  const kinds = await dialog.locator('.fe-picker-kind[data-kind]').evaluateAll(nodes => nodes.map(n => [n.querySelector('span').textContent, Number(n.querySelector('small').textContent), n.getAttribute('aria-pressed')]));
  assert.deepEqual(kinds.map(k => k[0]), ['전체', '기본 틀', '주제 테마', '행사·연수', '디자인 세트', '단순한 짜임']);
  assert.equal(kinds[0][1], kinds.slice(1).reduce((n, k) => n + k[1], 0));
  assert.ok(kinds[0][1] > 100);
  assert.deepEqual(kinds.filter(k => k[2] === 'true').map(k => k[0]), ['기본 틀'], 'it opens on the kind of the first group');
  // 주제 테마: 표지 · 내용 한 벌이 표지 하나로 보인다
  await dialog.locator('.fe-picker-kind[data-kind="주제 테마"]').click();
  const themes = await dialog.locator('.fe-picker-tile').evaluateAll(nodes => nodes.map(n => ({id: n.dataset.layout, name: n.querySelector('small').textContent, width: Math.round(n.getBoundingClientRect().width)})));
  // 그림이 있는 열 벌(여덟 장)이 맨 앞에 있고, 그 뒤의 아홉 벌은 빈 내용 장까지 아홉 장이다
  assert.deepEqual(themes.slice(0, 11).map(tile => tile.name), ['검은 괘도', '알뜰시장 영수증', '두 바퀴', '햇빛이 그린 잎', '펑! 만화 칸', '말 없는 설명서', '토기와 기와', '얕은 바다', '쌓고 펼치고', '한 끼의 여행', '인터넷 예절']);
  assert.equal(10 * 8 + (themes.length - 10) * 9, kinds[2][1], 'one tile for each set');
  assert.ok(themes.every(tile => !tile.id.endsWith('-page')));
  assert.ok(themes.every(tile => tile.width >= 170), `tiles are about twice the strip thumbnails (94px): ${themes[0].width}px`);
  // 고르면 오른쪽에 크게: 내 제목이 들어가고, 둘로 나뉜 표지 제목은 하나가 된다
  await dialog.locator('.fe-picker-tile[data-layout="tbook"]').click();
  assert.equal(await dialog.locator('.fe-picker-side h3').textContent(), '책과 생각 · 표지');
  const big = dialog.locator('.fe-picker-big');
  const bigWords = await big.evaluate(node => node.innerText.replace(/\s+/g, ' '));
  assert.match(bigWords, /가을 소풍 안내/);
  assert.doesNotMatch(bigWords, /책과 함께 떠나는|생각 여행/);
  assert.ok((await big.boundingBox()).width >= 300, 'a large preview');
  assert.equal(await dialog.locator('.fe-picker-keep').textContent(), '쓴 제목과 사진은 남아요. 바꾼 뒤에도 실행 취소로 되돌릴 수 있어요.');
  const pages = await dialog.locator('.fe-picker-page small').allTextContents();
  assert.deepEqual([pages.length, pages[0], pages.at(-1)], [9, '표지', '빈 내용 장']);
  assert.equal(await dialog.locator('.fe-picker-apply').textContent(), '이 틀로 바꾸기');
  await shot(page, 'picker-desktop');
  // 같은 벌의 다른 장
  await dialog.locator('.fe-picker-page[data-page="tbook-page"]').click();
  assert.equal(await dialog.locator('.fe-picker-side h3').textContent(), '책과 생각 · 빈 내용 장');
  assert.equal(await dialog.locator('.fe-picker-tile.on').getAttribute('data-layout'), 'tbook-page', 'the tile of the set follows the chosen page');
  // 묶음을 고르면 그 벌의 장이 모두 보인다
  await dialog.locator('.fe-picker-kind[data-group="책과 생각"]').click();
  assert.deepEqual(await dialog.locator('.fe-picker-tile small').allTextContents(), pages);
  await dialog.locator('.fe-picker-kind[data-group="책과 생각"]').click();
  assert.equal(await dialog.locator('.fe-picker-tile').count(), themes.length);
  // 찾기: 종류 안에서 낱말로 거른다. 없으면 없다고 알린다
  await dialog.locator('.fe-picker-kind[data-kind=""]').click();
  await dialog.locator('.fe-template-search').fill('체육');
  const found = await dialog.locator('.fe-picker-tile').count();
  assert.ok(found > 0 && found < 20, `${found} templates for 체육`);
  assert.match(await dialog.locator('.fe-picker-count').textContent(), new RegExp(`^${kinds[0][1]}개 가운데 ${found}개$`));
  await dialog.locator('.fe-template-search').fill('없는낱말없는낱말');
  assert.equal(await dialog.locator('.fe-picker-tile').count(), 0);
  assert.match(await dialog.locator('.fe-picker-grid').textContent(), /맞는 틀이 없어요/);
  // 어느 종류를 보고 있든 낱말을 적으면 모든 종류에서 찾고, 낱말을 지우면 보던 종류로 돌아온다
  await dialog.locator('.fe-template-search').fill('');
  await dialog.locator('.fe-picker-kind[data-kind="단순한 짜임"]').click();
  await dialog.locator('.fe-template-search').fill('체육');
  assert.equal(await dialog.locator('.fe-picker-tile').count(), found);
  assert.equal(await dialog.locator('.fe-picker-kind[data-kind=""]').getAttribute('aria-pressed'), 'true');
  await dialog.locator('.fe-template-search').fill('');
  assert.equal(await dialog.locator('.fe-picker-kind[data-kind="단순한 짜임"]').getAttribute('aria-pressed'), 'true');
  // 닫기: Esc · 바깥 · × 어느 것으로 닫아도 장은 그대로이고, 초점은 "크게 보기"로 돌아온다
  // (찾는 낱말이 있을 때의 Esc 는 브라우저가 먼저 낱말을 지운다)
  const before = await stageWords(page);
  await dialog.locator('.fe-template-search').fill('');
  await page.keyboard.press('Escape');
  await dialog.waitFor({state: 'detached'});
  assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute('data-template-picker')), true);
  await opener.click();
  await dialog.waitFor();
  await page.mouse.click(8, 8);
  await dialog.waitFor({state: 'detached'});
  await opener.click();
  await dialog.locator('.fe-picker-x').click();
  await dialog.waitFor({state: 'detached'});
  assert.equal(await stageWords(page), before);
  assert.deepEqual(errors, []);
});

test('“이 틀로 바꾸기” replaces the page at once with the title kept, and undo brings the old page back', options, async t => {
  const {page, errors} = await setup(t);
  await page.locator('[data-template-picker]').click();
  const dialog = page.locator('dialog.fe-template-picker');
  await dialog.waitFor();
  await dialog.locator('.fe-picker-kind[data-kind="주제 테마"]').click();
  await dialog.locator('.fe-picker-tile[data-layout="tai"]').click();
  await dialog.locator('.fe-picker-apply').click();
  await dialog.waitFor({state: 'detached'});
  await page.getByText('틀로 바꿨어요. 쓴 제목은 옮겨 두었어요. 실행 취소로 되돌릴 수 있어요.').waitFor();
  assert.equal(await page.locator('.fe-arm-note').count(), 0, 'no second press is asked for');
  const after = await stageWords(page);
  assert.equal(after.split('가을 소풍 안내').length - 1, 1, after);
  assert.doesNotMatch(after, /AI와 함께|배우는 정보|운동장에 모여요/, after);
  assert.match(after, /발표하는 사람/);
  await page.keyboard.press('Control+z');
  await page.waitForFunction(() => /운동장에 모여요/.test(document.querySelector('.cv-canvas .fe-stage').innerText));
  // 두 번 누르면 바로 바꾼다
  await page.locator('[data-template-picker]').click();
  await dialog.waitFor();
  await dialog.locator('.fe-picker-kind[data-kind="단순한 짜임"]').click();
  await dialog.locator('.fe-picker-tile[data-layout="band"]').dblclick();
  await dialog.waitFor({state: 'detached'});
  assert.match(await stageWords(page), /가을 소풍 안내.*알리고 싶은 내용을 써요/);
  assert.deepEqual(errors, []);
});

test('on an empty page the window says the template can be edited freely', options, async t => {
  const {page, errors} = await setup(t, {width: 1366, height: 800}, '빈 장');
  await page.locator('[data-template-picker]').click();
  const dialog = page.locator('dialog.fe-template-picker');
  await dialog.waitFor();
  assert.equal(await dialog.locator('.fe-picker-keep').textContent(), '모든 글과 도형을 직접 고칠 수 있어요.');
  assert.equal(await dialog.locator('.fe-picker-apply').textContent(), '이 틀 쓰기');
  await dialog.locator('.fe-picker-apply').click();
  await dialog.waitFor({state: 'detached'});
  assert.ok((await stageWords(page)).length > 0);
  assert.deepEqual(errors, []);
});

test('on a phone the window fills the screen and every control stays on it', options, async t => {
  const {page, errors} = await setup(t, {width: 390, height: 844});
  await page.locator('[data-template-picker]').scrollIntoViewIfNeeded();
  await page.locator('[data-template-picker]').click();
  const dialog = page.locator('dialog.fe-template-picker');
  await dialog.waitFor();
  // 글자판이 뜨지 않게 찾기 칸이 아니라 고른 틀에 초점이 있다. 처음 고른 기본 틀은 한 벌이라 "같은 벌의 장"이 네 장 보인다
  assert.equal(await page.evaluate(() => document.activeElement?.classList.contains('fe-picker-tile')), true);
  assert.doesNotMatch(await dialog.locator('.fe-picker-side').innerText(), /null|undefined/);
  assert.equal(await dialog.locator('.fe-picker-page').count(), 8);
  for (const [width, height] of [[390, 844], [360, 640], [320, 568]]) {
    await page.setViewportSize({width, height});
    const seen = await dialog.evaluate(node => {
      const box = el => { const r = el.getBoundingClientRect(); return {left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom)}; };
      return {
        dialog: box(node), wide: node.scrollWidth - node.clientWidth,
        keys: [...node.querySelectorAll('.fe-picker-x, .fe-picker-apply, .fe-picker-close, .fe-template-search')].map(el => ({name: el.className, ...box(el)})),
        grid: box(node.querySelector('.fe-picker-grid')), tile: box(node.querySelector('.fe-picker-tile')),
      };
    });
    assert.deepEqual([seen.dialog.left, seen.dialog.top, seen.dialog.right, seen.dialog.bottom], [0, 0, width, height], `${width}px: fills the screen`);
    assert.ok(seen.wide <= 0, `${width}px: no sideways scroll`);
    for (const key of seen.keys) assert.ok(key.left >= 0 && key.right <= width && key.top >= 0 && key.bottom <= height, `${width}×${height}: ${key.name} at ${key.left}–${key.right} × ${key.top}–${key.bottom}`);
    assert.ok(seen.grid.bottom - seen.grid.top >= 150, `${width}×${height}: the grid keeps ${seen.grid.bottom - seen.grid.top}px`);
    assert.ok(seen.tile.right - seen.tile.left >= 130, `${width}px: tiles are ${seen.tile.right - seen.tile.left}px wide`);
    if (width === 390) await shot(page, 'picker-phone');
  }
  // 한 벌이 아닌 틀에는 "같은 벌의 장" 칸이 없다
  await dialog.locator('.fe-picker-kind[data-kind="단순한 짜임"]').click();
  await dialog.locator('.fe-picker-tile').first().click();
  assert.equal(await dialog.locator('.fe-picker-pages').count(), 0);
  assert.deepEqual(errors, []);
});
