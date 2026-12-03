import {openTool} from './open-tool.mjs';
// 처음 쓰는 사람이 막히던 두 곳(브라우저):
// - 틀을 바꿀 때 이미 쓴 제목이 새 틀의 제목 자리로 옮겨 가고, 안내와 알림이 그렇게 말하며, 실행 취소로 돌아온다.
// - 둘러보기는 저절로 넘어가지 않는다. "다음"으로 넘기고, "저절로 넘기기"를 켜면 전처럼 5초마다 넘어간다.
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
setStorageName('title-tour');try{localStorage.setItem('onbatang-tour-seen-v1:home','1');localStorage.setItem('onbatang-tour-seen-v1:editor','1');localStorage.setItem('onbatang-tour-seen-v1:news-0.45','1');}catch{}
const a=newRecord('16:9',1,Date.now()-86400000);a.name='가을 소풍';a.slides=[{items:[{id:'etitle00001',t:'text',text:'가을 소풍 안내',x:50,y:30,w:80,size:9,bold:true},{id:'ebody000001',t:'text',text:'10월 20일 금요일에 운동장에 모여요',x:50,y:60,w:80,size:4.5},{id:'eshape00001',t:'shape',shape:'rect',x:50,y:85,w:30,h:4,color:'#286f62'}]}];await putDesign(a);
await startMinican({storage:'title-tour'});window.ready=true;
</script>`;

async function setup(t, viewport = {width: 1280, height: 800}) {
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

test('a template keeps the title already written: the note says so, the new page shows it once, and undo brings the old page back', options, async t => {
  const {page, errors} = await setup(t);
  await page.locator('.cv-list > .cv-item', {hasText: '가을 소풍'}).locator('.cv-item-open').click();
  const stage = page.locator('.cv-canvas .fe-stage');
  await stage.waitFor();
  const words = () => stage.evaluate(node => [...node.querySelectorAll('.fe-text, [data-t="text"]')].map(n => n.textContent.trim()).filter(Boolean).join(' | ') || node.innerText.trim());
  assert.match(await words(), /가을 소풍 안내/);
  assert.match(await words(), /운동장에 모여요/);
  await openTool(page, 'layout');
  await page.locator('.fe-shelf-templates, .fe-layouts').first().waitFor();
  // 제목이 두 조각으로 나뉜 주제 표지: 쓴 제목은 첫 조각에 들어가고 둘째 조각은 사라진다
  const tile = page.locator('.fe-layout[data-layout="tbook"]');
  await tile.scrollIntoViewIfNeeded();
  await tile.click();
  const note = page.locator('.fe-arm-note');
  await note.waitFor();
  assert.equal(await note.textContent(), '꾸며 둔 글과 조각이 틀로 바뀌어요(쓴 제목과 사진은 남아요). 바꾸려면 한 번 더 눌러요.');
  await shot(page, 'title-armed');
  await page.locator('.fe-layout[data-layout="tbook"]').click();
  await note.waitFor({state: 'detached'});
  await page.getByText('틀로 바꿨어요. 쓴 제목은 옮겨 두었어요. 실행 취소로 되돌릴 수 있어요.').waitFor();
  const after = await words();
  assert.equal(after.split('가을 소풍 안내').length - 1, 1, after);
  assert.doesNotMatch(after, /책과 함께 떠나는|생각 여행|운동장에 모여요/, after);
  assert.match(after, /발표하는 사람/, 'the rest of the template is there');
  await shot(page, 'title-carried');
  // 실행 취소: 쓰던 장 그대로
  await page.keyboard.press('Control+z');
  await page.waitForFunction(() => /운동장에 모여요/.test(document.querySelector('.cv-canvas .fe-stage').innerText));
  assert.doesNotMatch(await words(), /발표하는 사람/);
  // 안내 글만 있는 장에서는 옮길 제목이 없다고 말한다(사진만 남는다)
  await page.keyboard.press('Control+y');
  await page.waitForFunction(() => /발표하는 사람/.test(document.querySelector('.cv-canvas .fe-stage').innerText));
  assert.deepEqual(errors, []);
});

test('the tour waits for the reader: it moves on “다음”, and only runs by itself after “저절로 넘기기”', options, async t => {
  const {page, errors} = await setup(t);
  await page.locator('.cv-home-menu[data-home-menu="more"] > summary').click();
  await page.locator('.cv-tour-btn').first().click();
  const card = page.locator('.onba-tour');
  await card.waitFor();
  const step = () => card.locator('.onba-tour-top span').textContent();
  assert.match(await step(), /^온바탕 둘러보기 · 1 \/ 3$/);
  // 5초가 지나도 그대로다
  await page.waitForTimeout(6500);
  assert.match(await step(), / 1 \/ 3$/, 'it does not move on by itself');
  assert.equal(await card.evaluate(node => node.classList.contains('playing') || node.classList.contains('timed')), false);
  assert.equal(await card.locator('.onba-tour-glasswrap').isVisible(), false, 'no hourglass while the reader turns the steps');
  assert.equal(await card.locator('[data-timer]').textContent(), '');
  assert.equal(await card.locator('[data-auto]').textContent(), '▶ 저절로 넘기기');
  assert.equal(await card.locator('[data-auto]').getAttribute('aria-pressed'), 'false');
  assert.equal(await card.locator('[data-hint]').textContent(), '비춘 곳은 그대로 눌러 볼 수 있어요');
  // 지금 단계의 줄은 다 차 있다
  const bar = await card.locator('.onba-tour-steps i.now').evaluate(node => { const a = node.getBoundingClientRect(), b = getComputedStyle(node, '::after').transform; return {width: a.width, transform: b}; });
  assert.ok(bar.transform === 'none' || bar.transform === 'matrix(1, 0, 0, 1, 0, 0)', bar.transform);
  await shot(page, 'tour-manual');
  // 다음 · 이전(글쇠)
  await card.getByRole('button', {name: '다음 →'}).click();
  await page.waitForFunction(() => / 2 \/ 3$/.test(document.querySelector('.onba-tour-top span').textContent));
  await card.focus();
  await page.keyboard.press('ArrowLeft');
  await page.waitForFunction(() => / 1 \/ 3$/.test(document.querySelector('.onba-tour-top span').textContent));
  await page.waitForTimeout(5600);
  assert.match(await step(), / 1 \/ 3$/, 'still waiting after moving back');
  // 저절로 넘기기: 전처럼 모래시계가 돌고 5초 뒤 넘어간다
  await card.locator('[data-auto]').click();
  assert.equal(await card.evaluate(node => node.classList.contains('playing') && node.classList.contains('timed')), true);
  assert.equal(await card.locator('.onba-tour-glasswrap').isVisible(), true);
  assert.match(await card.locator('[data-timer]').textContent(), /^\d초 뒤 다음$/);
  assert.equal(await card.locator('[data-auto]').textContent(), 'Ⅱ 멈추기');
  assert.equal(await card.locator('[data-hint]').textContent(), '한 단계에 5초 · 화면을 만지면 잠시 멈춰요');
  await page.waitForFunction(() => / 2 \/ 3$/.test(document.querySelector('.onba-tour-top span').textContent), null, {timeout: 9000});
  await shot(page, 'tour-auto');
  // 화면을 만지면 멈춘다
  const box = await card.boundingBox();
  await page.mouse.click(box.x > 200 ? 40 : box.x + box.width + 60, box.y > 200 ? 40 : box.y + box.height + 40);
  assert.equal(await card.locator('[data-timer]').textContent(), '잠시 멈춤');
  assert.equal(await card.locator('[data-auto]').textContent(), '▶ 이어 보기');
  await page.waitForTimeout(5600);
  assert.match(await step(), / 2 \/ 3$/, 'paused');
  // 처음부터: 저절로 넘기기를 켜 둔 채로 다시 시작한다
  await card.getByRole('button', {name: '처음부터 다시 보기'}).click();
  await page.waitForFunction(() => / 1 \/ 3$/.test(document.querySelector('.onba-tour-top span').textContent));
  assert.equal(await card.evaluate(node => node.classList.contains('playing')), true);
  await card.locator('.onba-tour-x').click();
  assert.equal(await page.locator('.onba-tour').count(), 0);
  assert.deepEqual(errors, []);
});
