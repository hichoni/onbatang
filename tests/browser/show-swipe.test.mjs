// 휴대폰 발표에서 밀어 넘기기(app/show-tools.js): 진짜 손가락처럼 터치 신호를 보낸다(CDP). 만들어 낸 pointer 이벤트로는
// 브라우저가 화면 끌기로 가져가 pointercancel 을 보내는 일이 재현되지 않아, 넘어가지 않는 것을 놓쳤다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir, mkdtemp, readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep, join} from 'node:path';
import {createHtmlLesson} from '../../app/html-lesson.js';
import {newPixelActivity} from '../../src/pixel-art.js';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};
const fixture = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><body class="mc-app"><main id="app"></main><script type="module">
import {startMinican} from '/app/app.js';import {newRecord} from '/app/designs.js';import {putDesign,setStorageName} from '/app/store.js';import {newPixelActivity} from '/src/pixel-art.js';
import {markTourSeen,NEWS_KEY} from '/app/tour.js';for(const n of ['home','editor',NEWS_KEY])markTourSeen(n);
setStorageName('show-swipe');
const r=newRecord('16:9');r.name='밀기';r.slides=[1,2,3,4].map(n=>({items:[{id:'etext0000'+n,t:'text',text:n+'장',x:50,y:40,w:60,size:6}],...(n===3?{activity:newPixelActivity()}:{})}));
const words=(n,effect)=>({items:[{id:'etext1000'+n,t:'text',text:'점 관찰\\n픽셀 연결\\n그림 완성',x:50,y:50,w:80,size:5,...(effect?{effect}:{})}]});
if(location.search==='?panels')r.slides=[words(1),words(2,{id:'beatintro',reveal:'step',when:'press'}),words(3,{id:'beatintro',observe:true,when:'press'}),words(4)];
await putDesign(r);await startMinican({storage:'show-swipe'});window.ready=true;
</script>`;

async function phone(t) {
  const {chromium} = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = await chromium.launch({channel: process.env.MINICAN_BROWSER || 'msedge', headless: true});
  t.after(() => browser.close());
  const context = await browser.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, reducedMotion: 'reduce'});
  // 아이폰처럼: 요소 전체 화면이 없어 발표 중에도 두 손가락으로 확대할 수 있다(전체 화면에서는 브라우저가 확대를 막는다)
  await context.addInitScript(() => { delete Element.prototype.requestFullscreen; delete Element.prototype.webkitRequestFullscreen; });
  const page = await context.newPage(), errors = [], cdp = await context.newCDPSession(page);
  page.on('pageerror', e => errors.push(e.message));
  const finger = (type, points) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: points.map(([x, y], id) => ({x, y, id}))});
  const drag = async (from, to, steps = 8) => {
    await finger('touchStart', [from]);
    for (let k = 1; k <= steps; k++) { await finger('touchMove', [[from[0] + (to[0] - from[0]) * k / steps, from[1] + (to[1] - from[1]) * k / steps]]); await page.waitForTimeout(12); }
    await finger('touchEnd', []);
    await page.waitForTimeout(550);
  };
  const zoom = async pageScaleFactor => { await cdp.send('Emulation.setPageScaleFactor', {pageScaleFactor}); await page.waitForTimeout(250); };
  return {page, errors, drag, finger, zoom};
}

/** 저장소의 파일과 시험 화면을 주는 서버. */
async function serve(t) {
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://localhost').pathname;
      if (path === '/outer.html') { res.setHeader('Content-Type', 'text/html'); return res.end('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><iframe src="/fixture.html" allow="fullscreen" style="position:fixed;inset:0;width:100%;height:100%;border:0"></iframe>'); }
      if (path === '/fixture.html') { res.setHeader('Content-Type', 'text/html'); return res.end(fixture); }
      const f = resolve(root, '.' + decodeURIComponent(path));
      if (!f.startsWith(root + sep)) throw Error('path');
      res.setHeader('Content-Type', ({'.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.png': 'image/png'})[extname(f)] || 'application/octet-stream');
      res.end(await readFile(f));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  t.after(() => new Promise(done => { server.closeAllConnections?.(); server.close(done); }));
  return `http://127.0.0.1:${server.address().port}`;
}

for (const inside of [false, true]) test(`phone show${inside ? ' inside another page' : ''}: swiping left goes on, right goes back, up and down does nothing, the last slide stays`, options, async t => {
  const address = await serve(t);
  const {page, errors, drag, finger, zoom} = await phone(t);
  await page.goto(`${address}/${inside ? 'outer' : 'fixture'}.html`);
  const view = inside ? page.frames().find(f => f.url().endsWith('/fixture.html')) || await page.waitForEvent('framenavigated', {predicate: f => f.url().endsWith('/fixture.html')}) : page;
  await view.waitForFunction(() => window.ready);
  await view.locator('.cv-list .cv-item .cv-thumb').first().click();
  await view.locator('.cv-canvas .fe-stage').waitFor();
  await view.locator('.cv-show-btn').click();
  await view.locator('.cv-show').waitFor();
  await page.waitForTimeout(500);
  const at = () => view.locator('.cv-show-count').textContent();
  assert.match(await at(), /^1 \//);
  await drag([320, 420], [60, 430]);
  assert.match(await at(), /^2 \//, '왼쪽으로 밀면 다음 장');
  await drag([60, 420], [330, 410]);
  assert.match(await at(), /^1 \//, '오른쪽으로 밀면 앞 장');
  await drag([200, 600], [205, 250]);
  assert.match(await at(), /^1 \//, '위로 민 것은 넘기기가 아니다');
  // 두 손가락으로 벌리는 것은 확대다
  await finger('touchStart', [[180, 420], [210, 420]]);
  for (let k = 1; k <= 8; k++) { await finger('touchMove', [[180 - k * 3, 420], [210 + k * 3, 420]]); await page.waitForTimeout(12); }
  await finger('touchEnd', []); await page.waitForTimeout(400);
  assert.match(await at(), /^1 \//, '두 손가락으로 벌린 것은 넘기기가 아니다');
  // 확대해서 보는 동안에는 한 손가락 끌기가 화면을 움직이는 것이지 넘기기가 아니다
  await zoom(1.6);
  assert.equal(await view.locator('.cv-show').evaluate(n => n.style.touchAction), 'auto');
  await drag([320, 420], [60, 420]);
  assert.match(await at(), /^1 \//, '확대한 채 옆으로 끌어도 장이 넘어가지 않는다');
  await zoom(1);
  assert.equal(await view.locator('.cv-show').evaluate(n => n.style.touchAction), 'pan-y pinch-zoom');
  await page.touchscreen.tap(195, 420); await page.waitForTimeout(500);
  assert.match(await at(), /^2 \//, '톡 누르면 다음 장');
  await drag([320, 420], [60, 420]);
  assert.match(await at(), /^3 \//);
  // 활동 장: 안에서 위아래로 끌면 활동이 움직이고 쪽은 그대로다
  const activity = view.locator('.cv-show-activity'); await activity.waitFor();
  const room = await activity.evaluate(n => n.scrollHeight - n.clientHeight);
  assert.ok(room > 20, `활동 장이 화면보다 길어 스크롤이 생긴다(${room})`); {
    const box = await activity.boundingBox();
    await drag([box.x + 8, box.y + box.height * .8], [box.x + 8, box.y + box.height * .3]);
    assert.ok(await activity.evaluate(n => n.scrollTop) > 0, '활동은 그대로 움직인다');
  }
  assert.match(await at(), /^3 \//);
  await view.getByRole('button', {name: '다음 장', exact: true}).last().click(); await page.waitForTimeout(400);
  assert.match(await at(), /^4 \//);
  await drag([320, 420], [60, 420]);
  assert.match(await at(), /^4 \//);
  assert.equal(await view.locator('.cv-show').count(), 1, '마지막 장에서 더 밀어도 발표가 끝나지 않는다');
  // 글만 적히고 발표 화면 뒤에 가려져 있던 적이 있다: 그 자리에 맨 위로 보이는 것이 알림인지 본다
  assert.equal(await view.evaluate(() => { const box = document.querySelector('#toast.show'), r = box.getBoundingClientRect(); box.style.pointerEvents = 'auto'; const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); box.style.pointerEvents = ''; return top?.id + ':' + box.textContent; }), 'toast:마지막 장이에요.');
  const clear = await view.evaluate(() => { const a = document.querySelector('#toast').getBoundingClientRect(), b = document.querySelector('.cv-show-bar').getBoundingClientRect(); return b.top - a.bottom; });
  assert.ok(clear >= 0, `알림이 발표 막대를 가리지 않는다(${clear})`);
  assert.deepEqual(errors, []);
});

test('phone show: a panel that covers the slide (phrases one by one, observation) also goes on when swiped', options, async t => {
  const address = await serve(t), {page, errors, drag} = await phone(t);
  await page.goto(`${address}/fixture.html?panels`); await page.waitForFunction(() => window.ready);
  await page.locator('.cv-list .cv-item .cv-thumb').first().click(); await page.locator('.cv-canvas .fe-stage').waitFor();
  await page.locator('.cv-show-btn').click(); await page.locator('.cv-show').waitFor(); await page.waitForTimeout(500);
  const left = async () => { await drag([330, 420], [60, 420]); await page.waitForTimeout(500); }, right = async () => { await drag([60, 420], [330, 420]); await page.waitForTimeout(500); };
  const at = async () => [(await page.locator('.cv-show-count').textContent()).trim()[0], await page.evaluate(() => document.querySelector('[data-cinema-steps]')?.dataset.step ?? '')];
  await left(); assert.deepEqual(await at(), ['2', '']);
  await left(); assert.deepEqual(await at(), ['2', '1'], '한 번 밀면 첫 구절');
  await left(); assert.deepEqual(await at(), ['2', '2'], '판이 열린 뒤에도 다음 구절로 넘어간다');
  await left(); assert.deepEqual(await at(), ['2', '3']);
  await right(); assert.equal((await at())[0], '2'); assert.equal(await page.locator('.cv-show').count(), 1, '오른쪽으로 밀어도 브라우저가 앞서 보던 쪽으로 돌아가지 않는다');
  const next = page.getByRole('button', {name: '다음 장', exact: true}).last();
  for (let n = 0; n < 8 && (await at())[0] !== '3'; n++) { await next.click(); await page.waitForTimeout(500); }
  await page.locator('.cv-show [data-effect-trigger]').first().tap(); await page.locator('[data-effect-observation]').waitFor(); await page.waitForTimeout(500);
  const study = () => page.locator('[data-effect-observation]').first().innerText(), before = await study();
  await left(); assert.notEqual(await study().catch(() => ''), before, '관찰대도 다음으로 넘어간다');
  assert.deepEqual(errors, []);
});

test('downloaded HTML lesson: swiping moves one page, also after the show was started twice', options, async t => {
  const {page, errors, drag} = await phone(t);
  const image = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF1sAAAAASUVORK5CYII=';
  const dir = join(root, 'work'); await mkdir(dir, {recursive: true});
  const path = join(await mkdtemp(join(dir, 'show-swipe-test-')), 'lesson.html');
  const pages = ['a', 'b', 'c', 'd'].map(n => ({id: `ppage${n}12345`, image, aspect: 16 / 9}));
  await writeFile(path, Buffer.from(await createHtmlLesson({title: '수업', pages}).arrayBuffer()));
  await page.goto(pathToFileURL(path).href);
  const start = page.locator('.lesson-present'), end = page.locator('.lesson-show-bar button', {hasText: '끝내기'});
  await start.click(); await page.locator('.lesson-show').waitFor(); await page.waitForTimeout(300);
  await end.click(); await page.locator('.lesson-show').waitFor({state: 'detached'}).catch(() => {});
  assert.equal(await page.locator('.lesson-show').count(), 0);
  assert.equal(await page.evaluate(() => [...document.querySelectorAll('*')].some(n => n.style?.touchAction || n.style?.getPropertyValue('--show-touch'))), false, '발표가 끝나면 손가락 설정을 돌려놓는다');
  await start.click(); await page.locator('.lesson-show').waitFor(); await page.waitForTimeout(300);
  const at = () => page.locator('.lesson-show-count').textContent();
  assert.match(await at(), /^1 \//);
  await drag([320, 420], [60, 420]);
  assert.match(await at(), /^2 \//, '한 번 밀면 한 쪽만');
  await drag([60, 420], [320, 420]);
  assert.match(await at(), /^1 \//);
  assert.deepEqual(errors, []);
});
