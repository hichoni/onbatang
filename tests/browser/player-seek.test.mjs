// 재생기(app/player.js)의 자리 적기 · 자리로 가기: mark() 가 장 · 걸음 · 열린 모습을 적고, seek() 가 그 자리로 간다.
// seek() 는 장 안 걸음만 넘긴다(넘길 것이 모자라도 다음 장으로 가지 않는다). 함께 보기(GBE-AI Lab 보기 링크)가 쓴다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};
const slides = [
  {id: 'pseek00001', bg: '#ffffff', items: [
    {id: 'eseek00001', t: 'text', text: '첫 장', x: 50, y: 25, w: 60, size: 8},
    {id: 'eseek00002', t: 'text', text: '하나', x: 50, y: 55, w: 60, size: 5, aw: true},
    {id: 'eseek00003', t: 'text', text: '둘', x: 50, y: 80, w: 60, size: 5, aw: true}]},
  {id: 'pseek00002', bg: '#fff4e6', tr: 'slide', items: [{id: 'eseek00004', t: 'text', text: '둘째 장', x: 50, y: 50, w: 60, size: 8}]},
  {id: 'pseek00003', bg: '#e7f5ff', items: [{id: 'eseek00005', t: 'text', text: '셋째 장', x: 50, y: 50, w: 60, size: 8}]},
  // 구절 공개(하나씩) + 눌러 나오는 글
  {id: 'pseek00004', bg: '#ffffff', items: [
    {id: 'eseek00006', t: 'text', text: '점 관찰\n픽셀 연결\n그림 완성', x: 50, y: 40, w: 80, size: 5, color: '#24634e',
      effect: {id: 'beatintro', reveal: 'step', when: 'press', sceneTracks: [{key: 'phrase1', start: 400, duration: 200}, {key: 'phrase2', start: 0, duration: 200}, {key: 'phrase3', start: 800, duration: 200}]}},
    {id: 'eseek00007', t: 'text', text: '정답', x: 50, y: 85, w: 60, size: 5, aw: true}]},
];
const html = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/player.css">
<body style="margin:0;background:#222"><main id="stage" style="--ob-player-height:600px"></main><script type="module">
import {mountPlayer} from '/app/player.js';
window.changes=[];window.player=mountPlayer(document.getElementById('stage'),{slides:${JSON.stringify(slides)},aspect:16/9,onChange:c=>window.changes.push(c)});window.ready=true;
</script>`;

async function open(t) {
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://x').pathname;
      if (path === '/fixture.html') { res.setHeader('Content-Type', 'text/html'); return res.end(html); }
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
  const page = await browser.newPage({viewport: {width: 1100, height: 700}});
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/fixture.html`);
  await page.waitForFunction(() => window.ready);
  return {
    page, errors,
    mark: () => page.evaluate(() => window.player.mark()),
    left: () => page.evaluate(() => window.changes.at(-1).left),
    seek: place => page.evaluate(p => window.player.seek(p), place),
  };
}

test('mark: counts the steps taken inside a slide and whether the slide opened settled', options, async t => {
  const {page, errors, mark, left} = await open(t);
  assert.deepEqual(await mark(), {at: 0, still: false, steps: 0});
  assert.equal(await left(), 2);
  await page.evaluate(() => window.player.next());
  assert.deepEqual(await mark(), {at: 0, still: false, steps: 1}, 'one reveal is one step and the slide stays');
  assert.equal(await left(), 1);
  await page.evaluate(() => { window.player.next(); window.player.next(); });
  assert.deepEqual(await mark(), {at: 1, still: false, steps: 0}, 'turning the slide starts the count again');
  await page.evaluate(() => window.player.prev());
  assert.deepEqual(await mark(), {at: 0, still: true, steps: 0}, 'coming back opens the slide settled');
  await page.evaluate(() => window.player.go(2));
  assert.deepEqual(await mark(), {at: 2, still: false, steps: 0});
  await page.evaluate(() => window.player.go(0));
  assert.deepEqual(await mark(), {at: 0, still: true, steps: 0});
  assert.deepEqual(errors, []);
});

test('seek: goes to a marked place, reopens a slide to step back, and never turns the slide', options, async t => {
  const {page, errors, mark, left, seek} = await open(t);
  await page.evaluate(() => window.player.go(2));
  // 다른 장 + 걸음
  assert.equal(await seek({at: 0, still: false, steps: 1}), true);
  assert.deepEqual(await mark(), {at: 0, still: false, steps: 1});
  assert.equal(await left(), 1, 'one of the two reveals is out');
  // 같은 장에서 앞으로: 장을 다시 열지 않는다
  await page.evaluate(() => { window.card = document.querySelector('#stage > .fe-card:last-child'); });
  await seek({at: 0, still: false, steps: 2});
  assert.deepEqual(await mark(), {at: 0, still: false, steps: 2});
  assert.equal(await left(), 0);
  assert.equal(await page.evaluate(() => window.card === document.querySelector('#stage > .fe-card:last-child')), true, 'stepping forward keeps the card');
  // 같은 장에서 뒤로: 다시 열어 맞춘다
  await seek({at: 0, still: false, steps: 1});
  assert.deepEqual(await mark(), {at: 0, still: false, steps: 1});
  assert.equal(await left(), 1, 'the slide was reopened with one reveal out');
  // 모두 나온 채로
  await seek({at: 0, still: true, steps: 0});
  assert.deepEqual(await mark(), {at: 0, still: true, steps: 0});
  assert.equal(await left(), 0);
  // 넘길 것이 모자란 기기: 다음 장으로 가지 않는다
  await seek({at: 1, still: false, steps: 5});
  assert.deepEqual(await mark(), {at: 1, still: false, steps: 0}, 'missing steps never turn the slide');
  // 다음 장으로 한 칸: 전환 효과를 살린다
  await seek({at: 0, still: false, steps: 2});
  await seek({at: 1, still: false, steps: 0});
  assert.equal(await page.evaluate(() => document.querySelectorAll('#stage > .fe-card').length), 2, 'one slide forward plays its transition');
  // 연달아: 마지막 것만
  await page.evaluate(() => { window.player.seek({at: 2, still: false, steps: 0}); window.player.seek({at: 0, still: false, steps: 1}); });
  assert.deepEqual(await mark(), {at: 0, still: false, steps: 1});
  await page.waitForTimeout(900);
  assert.equal(await page.evaluate(() => document.querySelectorAll('#stage > .fe-card').length), 1);
  assert.match(await page.locator('#stage').innerText(), /첫 장/);
  // 범위를 벗어난 자리
  for (const bad of [{at: -1}, {at: 99}, {at: 1.5}, {at: 'x'}, null, {}]) assert.equal(await seek(bad), false);
  assert.deepEqual(await mark(), {at: 0, still: false, steps: 1});
  // next · prev 는 그대로
  await page.evaluate(() => window.player.next());
  assert.deepEqual(await mark(), {at: 0, still: false, steps: 2});
  await page.evaluate(() => window.player.next());
  assert.deepEqual(await mark(), {at: 1, still: false, steps: 0});
  assert.deepEqual(errors, []);
});

test('panels: an open phrase panel is marked by its place, not counted as steps, and seek opens it at that phrase', options, async t => {
  const {page, errors, mark, left, seek} = await open(t);
  const step = () => page.evaluate(() => document.querySelector('#stage [data-cinema-steps]')?.dataset.step ?? null);
  await page.evaluate(() => window.player.go(3));
  assert.deepEqual(await mark(), {at: 3, still: false, steps: 0});
  // next(): 기다리던 구절 공개를 연다. 판은 걸음으로 세지 않고 자리로 적는다.
  await page.evaluate(() => window.player.next());
  assert.deepEqual(await mark(), {at: 3, still: false, steps: 0, panel: [0, 1]});
  // 판 안의 단추 · 키보드로 넘긴 것도 알린다(player.next 를 거치지 않는다).
  await page.waitForFunction(() => document.querySelector('#stage [data-cinema-steps]').dataset.busy === 'false');
  const before = await page.evaluate(() => window.changes.length);
  await page.evaluate(() => document.querySelector('#stage .cs-next').click());
  await page.waitForFunction(n => window.changes.length > n, before);
  assert.deepEqual(await mark(), {at: 3, still: false, steps: 0, panel: [0, 2]});
  // 다른 장에서 한 번에: 재생 중인 구절을 완성하느라 걸음을 잃지 않는다(늦게 온 사람).
  await page.evaluate(() => window.player.go(0));
  assert.equal(await seek({at: 3, still: false, steps: 0, panel: [0, 3]}), true);
  assert.equal(await step(), '3');
  assert.deepEqual(await mark(), {at: 3, still: false, steps: 0, panel: [0, 3]});
  assert.equal(await left(), 1, 'the click reveal has not come out');
  // 뒤로 · 닫기
  await seek({at: 3, still: false, steps: 0, panel: [0, 1]});
  assert.equal(await step(), '1');
  await seek({at: 3, still: false, steps: 0});
  assert.equal(await step(), null, 'no panel in the place closes the open one');
  assert.deepEqual(await mark(), {at: 3, still: false, steps: 0});
  // 판을 닫은 뒤의 next(): 이제 눌러 나오는 글 = 한 걸음
  await page.evaluate(() => window.player.next());
  assert.deepEqual(await mark(), {at: 3, still: false, steps: 1});
  // 걸음만 있는 자리는 판을 열지 않는다(발표자가 직접 눌러 연 판의 단계가 요소를 먼저 꺼내지 않는다).
  await page.evaluate(() => window.player.go(0));
  await seek({at: 3, still: false, steps: 1});
  assert.equal(await step(), null);
  assert.equal(await left(), 0);
  // 틀린 판 자리는 없는 것으로
  for (const panel of [[99, 1], [0], 'x', [0, -1], [1.5, 1]]) assert.equal(await seek({at: 3, still: false, steps: 1, panel}), true);
  assert.equal(await step(), null);
  assert.deepEqual(await mark(), {at: 3, still: false, steps: 1});
  assert.deepEqual(errors, []);
});
