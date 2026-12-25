// 여는 화면이 끝없이 돌지 않는다(app/index.html): 시작 파일을 못 받거나 시작하다 멈추면 까닭과 '다시 시도'를 보여 준다.
// 느린 망에서는 알리지 않고 기다린다. 원래 파일로 연 온바탕과 Firebase 배포본처럼 묶은 온바탕(tools/bundle-app.mjs)이 같다.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile, mkdir} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep, join} from 'node:path';
import {unzipSync} from 'fflate';
import {bundleApp} from '../../tools/bundle-app.mjs';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 180000};
const types = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2'};

// rule(경로): 'fail' 이면 404, 약속이면 그것이 풀릴 때까지 답하지 않고, 숫자이면 그만큼(ms) 늦게, 글이면 그 내용을 준다.
async function setup(t, overlay = new Map()) {
  let rule = () => null;
  const server = createServer(async (req, res) => {
    try {
      let path = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (path.endsWith('/')) path += 'index.html';
      const file = resolve(root, '.' + path); if (!file.startsWith(root + sep)) throw Error('path');
      const what = rule(path);
      if (what === 'fail') throw Error('blocked');
      if (what?.then) await what;
      if (typeof what === 'number') await new Promise(done => setTimeout(done, what));
      const body = typeof what === 'string' ? what : overlay.get(path.slice(1)) ?? await readFile(file);
      res.writeHead(200, {'content-type': types[extname(path)] || 'application/octet-stream', 'cache-control': 'no-store'}); res.end(body);
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const pw = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = process.env.MINICAN_BROWSER === 'webkit' ? await pw.webkit.launch() : await pw.chromium.launch({channel: process.env.MINICAN_BROWSER || 'msedge', headless: true});
  t.after(async () => { await browser.close(); server.closeAllConnections(); await new Promise(done => server.close(done)); });
  const origin = `http://127.0.0.1:${server.address().port}`;
  const visit = async ({clock = false} = {}) => {
    const context = await browser.newContext({viewport: {width: 1100, height: 720}});
    await context.addInitScript(() => { try { for (const k of ['editor', 'home', 'news-0.45']) localStorage.setItem('onbatang-tour-seen-v1:' + k, '1'); } catch { /* 저장 못 하는 창 */ } });
    await context.route('**/*', route => route.request().url().startsWith(origin) || /^(about|data|blob):/.test(route.request().url()) ? route.continue() : route.abort());
    const page = await context.newPage(); page.setDefaultTimeout(30000);
    if (clock) await page.clock.install();
    return page;
  };
  const shot = async (page, name) => { if (process.env.DEAD_END_SHOTS) { await mkdir(process.env.DEAD_END_SHOTS, {recursive: true}); await page.screenshot({path: join(process.env.DEAD_END_SHOTS, name + '.png')}); } };
  return {url: origin + '/app/', visit, shot, set: next => { rule = next; }};
}
const trouble = page => page.locator('.onba-splash-trouble');
const ready = async page => { await page.locator('.cv-hero .cv-new-btn').waitFor(); await page.locator('#onba-splash').waitFor({state: 'detached'}); assert.equal(await trouble(page).count(), 0); };

async function failsThenRetries({visit, shot, set, url}, blocked, name) {
  const page = await visit();
  set(path => path === blocked ? 'fail' : null);
  await page.goto(url, {waitUntil: 'commit'});
  await trouble(page).waitFor();
  assert.match(await trouble(page).innerText(), /온바탕을 열지 못했어요[\s\S]*이 기기에 저장된 그림은 그대로 있어요\.[\s\S]*다시 시도/);
  assert.equal(await trouble(page).getAttribute('role'), 'alert');
  await page.waitForTimeout(600);
  await shot(page, `load-failure-${name}`);
  assert.equal(await page.locator('#onba-splash').isVisible(), true, '빈 화면으로 걷히지 않는다');
  // 연결이 돌아온 뒤 다시 시도하면 그대로 열린다
  set(() => null);
  await trouble(page).getByRole('button', {name: '다시 시도'}).click();
  await ready(page);
  await page.context().close();
}

test('원래 파일: 시작 파일 하나를 못 받아도, 받은 파일이 서로 맞지 않아도, 시작하다 멈춰도 알리고 다시 시도한다', options, async t => {
  const lab = await setup(t);
  await failsThenRetries(lab, '/app/standalone.js', 'entry');
  await failsThenRetries(lab, '/app/store.js', 'deep');            // 깊이 있는 모듈
  for (const [name, path, text] of [['mismatch', '/app/fonts.js', 'export const OLD_FONTS = [];'], ['throws', '/app/standalone.js', 'export async function startOnbatang() { throw new Error("start failed"); }']]) {
    const page = await lab.visit();
    lab.set(p => p === path ? text : null);
    await page.goto(lab.url, {waitUntil: 'commit'});
    await trouble(page).waitFor();
    assert.match(await trouble(page).innerText(), /온바탕을 열지 못했어요/, name);
    await page.context().close();
  }
});

test('느린 망에서는 알리지 않고, 45초 동안 아무것도 들어오지 않을 때만 알린다. 그 뒤에 다 받으면 그대로 열린다', options, async t => {
  const {visit, set, url, shot} = await setup(t);
  let page = await visit();
  set(path => /\.js$/.test(path) ? 120 : null);
  await page.goto(url, {waitUntil: 'commit'});
  let seen = 0;
  const looking = (async () => { while (!page.isClosed() && !(await page.locator('.cv-hero').count())) { seen += await trouble(page).count(); await page.waitForTimeout(100); } })();
  await ready(page); await looking;
  assert.equal(seen, 0);
  await page.context().close();
  // 파일 하나가 끝내 오지 않는다
  page = await visit({clock: true});
  let release; const held = new Promise(done => { release = done; });
  set(path => path === '/app/fonts.js' ? held : null);
  await page.goto(url, {waitUntil: 'commit'});
  await page.waitForFunction(() => window.onbaBoot);
  await page.waitForTimeout(1500);
  await page.clock.runFor(30000);
  assert.equal(await trouble(page).count(), 0, '30초까지는 기다린다');
  await page.clock.runFor(25000);
  await trouble(page).waitFor();
  assert.match(await trouble(page).innerText(), /여는 데 오래 걸리고 있어요[\s\S]*조금 더 기다리거나 다시 시도해 주세요/);
  await shot(page, 'load-slow');
  release();
  await ready(page);
  await page.context().close();
});

test('뒤에 가려진 탭에서 다 열린 뒤에는 오래 걸린다고 알리지 않는다', options, async t => {
  const {visit, url} = await setup(t), page = await visit();
  // 뒤 탭 흉내: 화면을 그리는 차례(requestAnimationFrame)가 오지 않는다. 다 열린 뒤 시계만 1분 넘긴다.
  await page.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window), held = []; let hold = true, add = 0;
    window.requestAnimationFrame = f => hold ? held.push(f) : raf(f);
    window.wake = () => { hold = false; for (const f of held.splice(0)) raf(f); };
    const now = performance.now.bind(performance); performance.now = () => now() + add; window.later = () => { add += 60000; };
  });
  await page.goto(url); await page.locator('.cv-hero .cv-new-btn').waitFor({state: 'attached'}); await page.waitForTimeout(2500);
  await page.evaluate(() => window.later()); await page.waitForTimeout(2500);
  assert.equal(await trouble(page).count(), 0);
  await page.evaluate(() => window.wake()); await ready(page);
  await page.context().close();
});

test('묶은 배포본도 같다', options, async t => {
  const zip = unzipSync(new Uint8Array(execFileSync('git', ['archive', '--format=zip', 'HEAD', 'index.html', 'app', 'src'], {cwd: root, maxBuffer: 64 * 1024 * 1024})));
  // 아직 커밋하지 않은 것까지 묶는다
  const listed = execFileSync('git', ['ls-files', '-co', '--exclude-standard', 'index.html', 'app', 'src'], {cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024}).split('\n').filter(Boolean);
  const files = {...zip}; for (const name of listed) if (/\.(js|mjs|html|css|json)$/.test(name)) files[name] = new Uint8Array(await readFile(resolve(root, name)));
  const made = await bundleApp(files, {version: 'test'});
  const lab = await setup(t, new Map([['app/index.html', made.page], ...Object.entries(made.outputs)]));
  assert.match(made.page, /window\.onbaBoot/);
  await failsThenRetries(lab, '/app/index.bundle.js', 'bundle');
  // 시작 파일이 곧바로 부르는 조각(나중에 부르는 조각은 못 받아도 첫 화면은 열린다)
  await failsThenRetries(lab, '/app/' + /from"\.\/(chunk-\w+\.js)"/.exec(made.outputs['app/index.bundle.js'])[1], 'chunk');
});
