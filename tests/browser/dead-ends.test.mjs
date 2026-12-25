// 막다른 길 없애기(브라우저): 모양을 바꿨다 되돌린 그림의 이름표, 세로 자료의 인쇄와 '여백 없이 꽉 차게'.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile, mkdir} from 'node:fs/promises';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {resolve, extname, sep, join} from 'node:path';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const options = {skip: !process.env.MINICAN_PLAYWRIGHT_PATH, timeout: 120000};
const html = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/src/editor.css"><link rel="stylesheet" href="/app/app.css"><link rel="stylesheet" href="/app/brand.css"><body class="mc-app"><main id="app"></main><script type="module">
import {startMinican} from '/app/app.js';import {newRecord} from '/app/designs.js';import * as store from '/app/store.js';
import {markTourSeen,NEWS_KEY} from '/app/tour.js';for(const n of ['home','editor',NEWS_KEY])markTourSeen(n);
store.setStorageName('dead-ends');
if(!(await store.listDesigns()).length){const r=newRecord('4:5');r.name='세로 안내문';r.slides=(location.search?[0]:[0,1]).map(i=>({id:'pdeadend000'+i,bg:'#286f62',items:[{id:'edeadend000'+i,t:'text',text:'안내 '+(i+1),x:50,y:50,w:80,size:10,color:'#ffffff'}]}));await store.putDesign(r);}
window.saved=async()=>(await store.listDesigns())[0];
// 인쇄 창 대신 인쇄할 문서를 잡아 둔다
const open=HTMLIFrameElement.prototype;const doc=Object.getOwnPropertyDescriptor(open,'contentWindow');
Object.defineProperty(open,'contentWindow',{configurable:true,get(){const w=doc.get.call(this);if(w&&this.classList.contains('cv-print-frame'))w.print=()=>{window.printed=w.document.documentElement.outerHTML;w.dispatchEvent(new Event('afterprint'));};return w;}});
await startMinican({storage:'dead-ends'});window.ready=true;
</script>`;

async function setup(t, query = '') {
  const server = createServer(async (req, res) => {
    try {
      const path = new URL(req.url, 'http://x').pathname;
      if (path === '/d.html') { res.setHeader('Content-Type', 'text/html'); return res.end(html); }
      const f = resolve(root, '.' + decodeURIComponent(path));
      if (!f.startsWith(root + sep)) throw Error('path');
      res.setHeader('Content-Type', ({'.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json'})[extname(f)] || 'application/octet-stream');
      res.end(await readFile(f));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(done => server.listen(0, '127.0.0.1', done));
  const {chromium} = await import(pathToFileURL(process.env.MINICAN_PLAYWRIGHT_PATH).href);
  const browser = await chromium.launch({channel: process.env.MINICAN_BROWSER || 'msedge', headless: true});
  t.after(async () => { await browser.close(); server.closeAllConnections(); await new Promise(done => server.close(done)); });
  const page = await browser.newPage({viewport: {width: 1280, height: 860}, reducedMotion: 'reduce'}), errors = [];
  page.setDefaultTimeout(15000); page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/d.html${query}`); await page.waitForFunction(() => window.ready);
  const shot = async name => { if (process.env.DEAD_END_SHOTS) { await mkdir(process.env.DEAD_END_SHOTS, {recursive: true}); await page.screenshot({path: join(process.env.DEAD_END_SHOTS, name + '.png')}); } };
  return {page, errors, shot};
}

test('모양을 바꿨다가 실행 취소해도 내 그림에 본디 모양 이름이 나온다', options, async t => {
  const {page, errors} = await setup(t, '?one');
  const label = () => page.locator('.cv-item .cv-item-when span').first().textContent();
  const before = await label();
  assert.notEqual(before, '원본 비율');
  await page.locator('.cv-item-open').click(); await page.locator('.cv-name').waitFor();
  await page.getByLabel('문서 메뉴', {exact: true}).click();
  await page.locator('.cv-shape[data-ratio="16:9"]').click();
  if (await page.locator('.cv-fit').count()) await page.locator('.cv-fit[data-fit=keep]').click();
  await page.waitForTimeout(700);
  assert.equal(await page.evaluate(async () => (await window.saved()).ratio), '16:9');
  await page.keyboard.press('Escape');
  await page.locator('.fe-tb.undo').click(); await page.waitForTimeout(900);
  assert.deepEqual(await page.evaluate(async () => { const r = await window.saved(); return [r.ratio, r.size.width / r.size.height]; }), ['4:5', 0.8]);
  await page.getByRole('button', {name: '내 그림', exact: false}).first().click(); await page.locator('.cv-item').waitFor();
  assert.equal(await label(), before);
  assert.deepEqual(errors, []);
});

test('세로 자료는 세로 종이로 인쇄하고, 여백 없이 꽉 차게는 테두리와 쪽 번호를 뺀다', options, async t => {
  const {page, errors, shot} = await setup(t);
  await page.locator('.cv-item-open').click(); await page.locator('.cv-name').waitFor();
  const print = async edge => {
    await page.evaluate(() => { window.printed = null; });
    await page.locator('.cv-down-btn').click(); await page.locator('[data-type=pdf]').click();
    assert.equal(await page.locator('[data-print-edge="margin"]').getAttribute('aria-pressed'), 'true', '여백 두기가 처음 값');
    if (edge) {
      const chip = page.locator(`[data-print-edge="${edge}"]`); await chip.focus(); await page.keyboard.press('Enter');
      assert.equal(await page.evaluate(() => document.activeElement?.dataset.printEdge), edge, '고른 단추에 초점이 남는다');
      await chip.scrollIntoViewIfNeeded(); await shot('print-full-option');
      assert.match(await page.locator('.cv-down-summary').textContent(), /꽉 차게/);
      await page.locator('[data-print-layout="h2"]').click(); assert.equal(await page.locator('[data-print-edge]').count(), 0, '한 장씩에서만 고른다'); await page.locator('[data-print-layout="slides"]').click();
    }
    await page.locator('[data-download-save]').click(); await page.waitForFunction(() => window.printed);
    return page.evaluate(() => window.printed);
  };
  const plain = await print();
  assert.match(plain, /size: A4 portrait; margin: 10mm/);
  assert.equal(plain.match(/<figcaption/g).length, 2);
  const full = await print('full');
  assert.match(full, /size: A4 portrait; margin: 0;/);
  assert.doesNotMatch(full, /<figcaption/);
  assert.equal(full.match(/<section/g).length, 2);
  assert.deepEqual(errors, []);
});
